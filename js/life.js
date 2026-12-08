// js/life.js: harder + decaying affection (9 levels), stress / fatigue, academic stats with limit breaks, class timetable
// Load AFTER js/systems.js
(() => {
  const { $, S, clamp } = G, t = (...a) => G.t(...a), L = () => G.settings.lang;
  const r1 = n => Math.round(n * 10) / 10;
  const ACAD = ['math', 'english', 'science', 'history', 'arts'];
  const CAPPED = ['charm', 'wit', 'grit', 'craft', ...ACAD]; // these stats stop at BASE_CAP until a Limit Break quest is cleared
  const BASE_CAP = 5, DAYCAP = 3;

  // ---------- state ----------
  S.affRaw ??= S.affection; S.stress ??= 12; S.fatigue ??= 10; S.cap ||= {}; S.met ||= {}; S.jealous ??= 0; S.route ??= null;
  S.neglect ??= 0; S.touch ??= 0; S.decayDay ??= S.day; S.affDay ||= { day: S.day, gain: 0 }; S.stLast ||= null; S.classMin ||= 0;
  S.exams ||= []; S.lbCount ||= {}; S.limitShown ||= {}; S.flags ||= {};
  ACAD.forEach(k => { S.xp[k] ||= 0; });

  // ---------- strings ----------
  Object.assign(G.STR.en, {
    st_math: 'Math', st_english: 'English', st_science: 'Science', st_history: 'History', st_arts: 'Arts',
    stress: 'Stress', fatigue: 'Fatigue', lvl_stress: ['Calm', 'Okay', 'Tense', 'Stressed', 'Burnout'], lvl_fatigue: ['Rested', 'Fine', 'Tired', 'Drained', 'Exhausted'],
    limit_hit: (n, c) => `${n} hit its limit (Lv.${c}). Find a mentor for a Limit Break trial!`, limit_broke: n => `LIMIT BREAK! ${n} cap raised to 10`,
    decay: n => `Yui feels a little more distant... (-${n} affection)`, slow: 'Yui is taking her time...', next_skip: 'Wait for school to end',
    aff_up: n => `+${r1(n) || 0.1} affection`, aff_down: n => `${r1(n)} affection`, sleep_short: 'You barely slept. Fatigue is piling up.', sleep_ok: 'You slept well.',
    class_now: s => `Class: ${s}`, no_change: 'You can only change clothes at home or in the school washroom.', stage_max: 'MAX'
  });
  Object.assign(G.STR.ja, {
    st_math: '数学', st_english: '英語', st_science: '理科', st_history: '歴史', st_arts: '美術',
    stress: 'ストレス', fatigue: '疲労', lvl_stress: ['穏やか', 'ふつう', '緊張', 'ストレス大', '限界'], lvl_fatigue: ['元気', 'まあまあ', 'お疲れ', 'ぐったり', '倒れそう'],
    limit_hit: (n, c) => `${n}が限界(Lv.${c})に到達！師匠を探して限界突破に挑もう`, limit_broke: n => `限界突破！${n}の上限が10に`,
    decay: n => `ユイが少し遠くなった気がする…（好感度-${n}）`, slow: 'ユイが考え中…', next_skip: '学校が終わるまで待つ',
    aff_up: n => `好感度+${r1(n) || 0.1}`, aff_down: n => `好感度${r1(n)}`, sleep_short: '寝不足だ。疲れが溜まっていく。', sleep_ok: 'ぐっすり眠れた。',
    class_now: s => `授業: ${s}`, no_change: '着替えは自宅か学校のお手洗いでだけできます。', stage_max: 'MAX'
  });

  // ---------- affection: 9 levels, slower gains, daily soft cap, decay ----------
  const STAGES = [
    { at: 0, en: 'Stranger', ja: '他人' }, { at: 3, en: 'Acquaintance', ja: '知り合い' }, { at: 6, en: 'Classmate', ja: 'クラスメイト' },
    { at: 10, en: 'Friend', ja: '友達' }, { at: 15, en: 'Close friend', ja: '親友' }, { at: 21, en: 'Secret crush', ja: '秘めた想い' },
    { at: 28, en: 'Smitten', ja: '特別な人' }, { at: 36, en: 'Devoted', ja: '深い絆' }, { at: 45, en: 'Inseparable', ja: 'かけがえのない人' }];
  const GAIN = [1, 1, .9, .8, .7, .6, .5, .45, .4];
  G.AFF_MAX = 50; G.STAGES = STAGES; G.STAGE_STARTS = STAGES.map(s => s.at);
  G.stageIdx = a => { let i = 0; STAGES.forEach((s, k) => { if (a >= s.at) i = k; }); return i; };
  G.STR.en.stage = STAGES.map(s => s.en); G.STR.ja.stage = STAGES.map(s => s.ja);
  G.STAGE_BRIEF = [
    'You barely notice the player. Cold, dismissive, one-line answers, as if they were a nuisance. A rare flicker of curiosity gets crushed at once.',
    'You barely know the player. Guarded, curt, a bit dismissive. Tiny cracks of curiosity that you cover up immediately.',
    'You are getting used to the player. You still snap, but you ask small questions and pretend it is only to fill the silence.',
    'You consider the player a friend but will never say so. You tease, get flustered by compliments, and bring up things they told you before.',
    'You care a lot. Embarrassed easily, your harsh words are clearly softer. You slip and say sweet things, then panic.',
    'You have a crush and are panicking about it. You get jealous easily, over-react to small things, and deny it all while your actions give you away.',
    'You are deeply fond of the player but still tsundere. Vulnerable moments happen, then you retreat into denial.',
    'You are openly devoted in small ways: you save them seats, remember everything, worry about them. The tsundere shell is mostly a joke you both share.',
    'You trust the player completely. You can say "I like you" out loud, with a blush, then immediately threaten them for hearing it.'];

  G.statusMult = () => ({ gain: (S.stress >= 85 ? .7 : S.stress >= 60 ? .85 : 1) * (S.fatigue >= 85 ? .8 : S.fatigue >= 65 ? .9 : 1), neg: S.stress >= 60 ? 1.25 : 1 });
  G.rollBonus = () => (S.stress >= 85 ? -.1 : S.stress >= 60 ? -.05 : 0) + (S.fatigue >= 85 ? -.1 : S.fatigue >= 65 ? -.05 : 0) + (S.stress < 25 && S.fatigue < 30 ? .03 : 0);
  G.addAff = (d, o = {}) => {
    if (S.talk) return 0;
    S.touch = S.day;
    const si = G.stageIdx(S.affection), m = G.statusMult(); let g = d;
    if (d > 0) {
      g = d * GAIN[si] * m.gain * (S.route === 'haruki' ? .5 : 1);
      if (!o.free) {
        const ad = S.affDay.day === S.day ? S.affDay : (S.affDay = { day: S.day, gain: 0 }), room = Math.max(0, DAYCAP + Math.floor(si / 2) - ad.gain);
        if (g > room) g = room + (g - room) * .25;
        ad.gain += g;
      }
      S.jealous = clamp(S.jealous - g * .3, 0, 10);
    } else if (d < 0) g = d * m.neg;
    S.affRaw = clamp((S.affRaw ?? S.affection) + g, 0, G.AFF_MAX);
    S.affection = Math.floor(S.affRaw + 1e-6);
    return g;
  };
  G.jealous = n => { S.jealous = clamp((S.jealous || 0) + n, 0, 10); };

  function dailyDecay() {
    let lost = 0;
    while (S.decayDay < S.day) {
      const d = S.decayDay++, touched = S.touch === d;
      S.neglect = touched ? 0 : S.neglect + 1; S.jealous = clamp(S.jealous - .3, 0, 10);
      if (touched || S.affRaw <= 0) continue;
      const si = G.stageIdx(S.affRaw), floor = STAGES[S.neglect >= 4 ? Math.max(0, si - 1) : si].at;
      const amt = (.3 + .1 * si) * (1 + .35 * Math.min(S.neglect - 1, 4)) * (S.jealous >= 6 ? 1.4 : 1), before = S.affRaw;
      S.affRaw = Math.max(floor, S.affRaw - amt); lost += before - S.affRaw;
    }
    S.affection = Math.floor(S.affRaw + 1e-6);
    if (lost >= .1) G.toast(t('decay', r1(lost)), 3200);
  }

  // ---------- stats: caps + limit breaks ----------
  const lv0 = G.level, raw = st => Math.floor(Math.sqrt((S.xp[st] || 0) / 3));
  G.STATS.push(...ACAD);
  Object.assign(G.POOLS, { math: ['quiz', 'memory'], english: ['scramble', 'memory'], science: ['quiz', 'timing'], history: ['memory', 'quiz'], arts: ['timing', 'aim'] });
  G.ACAD = ACAD; G.CAPPED = CAPPED; G.rawLevel = raw;
  G.capOf = st => (CAPPED.includes(st) ? (S.cap[st] || BASE_CAP) : 10);
  G.atLimit = st => CAPPED.includes(st) && G.capOf(st) < 10 && raw(st) >= G.capOf(st);
  G.level = st => { if (!CAPPED.includes(st)) return lv0(st); const rl = Math.min(10, raw(st)); return Math.min(G.capOf(st), rl) + Math.max(0, lv0(st) - rl); };
  const addXp0 = G.addXp;
  G.addXp = (st, n) => {
    if (!CAPPED.includes(st)) return addXp0(st, n);
    const cap = G.capOf(st), room = 3 * (cap + 1) ** 2 - 1 - (S.xp[st] || 0); // XP freezes just below the next level
    if (room > 0) addXp0(st, Math.min(n, room));
    if (G.atLimit(st) && !S.limitShown[st]) { S.limitShown[st] = 1; G.toast(t('limit_hit', t('st_' + st), cap), 3600); G.sfx('sparkle'); }
  };
  G.breakLimit = st => { S.cap[st] = 10; S.limitShown[st] = 0; G.save(); G.toast(t('limit_broke', t('st_' + st)), 3600); G.sfx('sparkle'); G.petalBurst(30); };

  const TT = [['math', 'english'], ['science', 'history'], ['english', 'math'], ['history', 'science'], ['math', 'arts']]; // Mon-Fri: [morning, afternoon]
  G.subjectNow = () => { const d = (S.day - 1) % 7; if (d > 4) return null; return TT[d][G.story.slot().id === 'pm' ? 1 : 0]; };
  G.weakest = () => ACAD.slice().sort((a, b) => (S.xp[a] || 0) - (S.xp[b] || 0))[0];
  G.homeworkSubject = () => ((S.day - 1) % 7 > 4 ? G.weakest() : TT[(S.day - 1) % 7][0]);

  // ---------- stress / fatigue ----------
  G.addStatus = (k, n) => { S[k] = clamp((S[k] || 0) + n, 0, 100); if (G.sideRefresh) G.sideRefresh(); };
  G.statusName = k => t('lvl_' + k)[S[k] < 25 ? 0 : S[k] < 50 ? 1 : S[k] < 75 ? 2 : S[k] < 90 ? 3 : 4];
  function accrue(dm) {
    const sl = G.story.slot().id, cls = sl === 'am' || sl === 'pm', home = ['evening', 'night', 'wake', 'wwake'].includes(sl);
    S.fatigue = clamp(S.fatigue + dm * (cls ? .065 : .05), 0, 100);
    S.stress = clamp(S.stress + dm * (cls ? .025 : home ? -.04 : 0), 0, 100);
    if (cls) { // sitting in class trains the subject on the timetable
      S.classMin += dm;
      while (S.classMin >= 30) { S.classMin -= 30; const s = G.subjectNow(); if (s) G.addXp(s, S.fatigue >= 70 ? 1 : 2); }
    }
  }
  function tick() {
    const last = S.stLast || (S.stLast = { day: S.day, minute: S.minute, ev: false });
    if (S.eventRun || last.ev) { last.ev = !!S.eventRun; last.day = S.day; last.minute = S.minute; return; } // event scenes jump the clock around: ignore them
    if (S.day > last.day) {
      const hrs = clamp((1440 - last.minute) / 60 + 7 - (S.flags.rough === last.day ? 3 : 0), 2, 11);
      S.fatigue = clamp(S.fatigue - hrs * 9, 0, 100); S.stress = clamp(S.stress - (hrs >= 7 ? 10 : 3), 0, 100); S.classMin = 0;
      dailyDecay();
      if (hrs < 6) G.toast(t('sleep_short'), 2400);
    } else if (S.minute > last.minute) accrue(Math.min(300, S.minute - last.minute));
    last.day = S.day; last.minute = S.minute;
  }
  G.on('scene', tick);

  // wrap the chance roll (stress / fatigue change the odds) and training (tired = slower gains)
  const roll0 = G.rollAction;
  G.rollAction = (stat, o = {}) => roll0(stat, { ...o, bonus: (o.bonus || 0) + G.rollBonus() }).then(res => { G.addStatus('stress', res.tier === 'corny' ? 3 : res.tier === 'great' ? -2 : 1); G.addStatus('fatigue', 1.5); return res; });
  G.train = async (stat, label) => {
    const m = await G.playMini(G.POOLS[stat] || G.POOLS.wit, label), f = S.fatigue >= 85 ? .5 : S.fatigue >= 65 ? .75 : 1, gain = Math.max(1, Math.round((3 + m * 7) * f));
    G.addXp(stat, gain);
    const q = S.quests['lb_' + stat]; // a started Limit Break quest counts trainings
    if (q && q.stage === 0) { S.lbCount[stat] = (S.lbCount[stat] || 0) + 1; if (S.lbCount[stat] >= 3) { S.quests['lb_' + stat] = { stage: 1, day: S.day }; G.toast(t('quest_up', G.QUESTS['lb_' + stat].title[L()]), 2800); } }
    return { m, gain };
  };
  const tr0 = G.track;
  G.track = (k, n) => { if (k === 'shift') { G.addStatus('fatigue', 9); G.addStatus('stress', 5); } return tr0 && tr0(k, n); };

  // ---------- prompt additions ----------
  const pe1 = G.promptExtra;
  G.promptExtra = c => {
    let out = pe1 ? pe1(c) : ''; const bits = [];
    if (S.stress >= 75) bits.push('the player is visibly stressed: tense, short-tempered, jumpy'); else if (S.stress >= 55) bits.push('the player seems a bit tense');
    if (S.fatigue >= 80) bits.push('the player is exhausted: dark circles, yawning, drifting off mid-sentence'); else if (S.fatigue >= 60) bits.push('the player looks tired');
    if (bits.length) out += `\nPLAYER CONDITION: ${bits.join('; ')}. Whoever talks to them notices and reacts in character (Yui hides worry behind scolding).`;
    if (!S.talk && S.neglect >= 2) out += `\nNEGLECT: the player has barely spoken to Yui for ${S.neglect} days. She is cold and hurt, pretends she did not notice, and her jabs have an edge.`;
    if (!S.talk && S.flags.haruki_met) out += `\nRIVAL: Haruki Aoyama, the player's loud childhood friend, keeps hanging around the player. Yui's jealousy is ${r1(S.jealous)}/10: at 3+ she makes sarcastic remarks about Haruki, at 6+ she sulks, snaps or tests the player. Never let her admit it is jealousy.${S.route === 'haruki' ? ' The player is now with Haruki: Yui is hurt and trying to act normal.' : ''}`;
    if (S.talk === 'haruki') out += `\nHARUKI CONTEXT: bond with the player ${r1(S.rel.haruki || 0)}/10. She knows Yui is jealous (${r1(S.jealous)}/10) and teases about it, but never cruelly.${S.route === 'haruki' ? ' She and the player are a couple now: affectionate, bold, a little shy about it.' : ''}`;
    return out;
  };

  // ---------- milestone CGs for 8 levels (replaces the 4-CG version in extras.js) ----------
  const CG = [null,
    { loc: 'classroom', hour: 12, en: "Hmph. So you remembered my name. ...Don't let it go to your head.", ja: 'ふん。名前、覚えてたんだ。…調子に乗らないでよね。' },
    { loc: 'classroom', hour: 16, en: "...Fine. You can sit next to me. Just don't talk too much.", ja: '…いいわ。隣に座っても。ただし、しゃべりすぎないでよね。' },
    { loc: 'rooftop', hour: 12, en: "Hey... thanks for always showing up. D-don't make it weird.", ja: 'ねえ…いつも来てくれてありがと。へ、変な空気にしないでよね。' },
    { loc: 'park', hour: 17, en: 'I saved you a seat. Obviously it was empty anyway!', ja: '席、取っといてあげた。どうせ空いてたけど！' },
    { loc: 'shrine', hour: 19, en: "I wrote your name on an ema. NO I DIDN'T. Forget you saw that!", ja: '絵馬にあんたの名前書いて…ないから！見なかったことにして！' },
    { loc: 'rooftop', hour: 18, en: "If I said I was happy right now, would you laugh? ...Don't answer.", ja: '今、幸せって言ったら笑う？…答えなくていいから。' },
    { loc: 'riverside', hour: 18, en: "If you ever leave, I'll be really mad. ...And really sad. Don't tell anyone I said that.", ja: 'もしいなくなったら、すごく怒るから。…それと、すごく悲しい。誰にも言わないでよ。' },
    { loc: 'rooftop', hour: 21, en: "I like you. There, I said it. ...You're not allowed to make a face.", ja: 'あんたが好き。…言ったから。変な顔したら許さないからね。' }];
  G.showCG = (idx, replay) => {
    const cg = CG[idx]; if (!cg) return;
    const el = document.createElement('div'); el.className = 'overlay cg'; el.tabIndex = 0;
    el.innerHTML = `<div class="cg-frame"><div class="cg-art"><div class="env-px"></div><img src="assets/main-character.png" alt=""></div><h3>${t('stage')[idx]}${replay ? '' : ' · ' + t('cg_unlock')}</h3><p>${cg[L()]}</p><small>${t('cg_tap')}</small></div>`;
    G.game.appendChild(el); G.pixelMount($('.env-px', el)).set(cg.loc, cg.hour); el.focus(); G.sfx('sparkle'); G.voice('soft'); G.petalBurst(replay ? 12 : 40);
    el.addEventListener('click', () => el.remove()); el.addEventListener('keydown', () => el.remove());
  };
  if (!S.cgMig) { S.cgMig = 1; S.cgs = [...new Set(S.cgs.map(i => ({ 1: 2, 2: 3, 3: 4, 4: 6 })[i] || i))]; } // old 5-level saves -> new level numbers

  // ---------- rebalance old content for the 0-50 scale ----------
  G.EVENTS.forEach(e => { e.min = Math.round(e.min * 1.45); });   // main story events: confession lands at "Smitten"
  G.RANDOM_EVENTS.forEach(e => { if (e.aff && e.aff[1] >= 20) e.aff[1] = G.AFF_MAX; });
  const roof = G.EVENTS.find(e => e.id === 'rooftop'); if (roof) roof.done = () => { S.route = S.route || 'yui'; };

  // real-world absence also cools things down a little (never below the current level's start)
  if (S.awayDays > 0 && S.awayApplied !== S.lastLogin) {
    S.awayApplied = S.lastLogin; const si = G.stageIdx(S.affRaw);
    S.affRaw = Math.max(STAGES[si].at, S.affRaw - Math.min(S.awayDays, 5) * (.25 + .05 * si)); S.affection = Math.floor(S.affRaw + 1e-6);
  }
  S.affection = Math.floor(S.affRaw + 1e-6);
  G.save(); G.renderState();
})();
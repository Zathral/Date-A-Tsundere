// js/arc3.js: Season 2 · Ch.8 Class 2-B Presents…, Ch.9 Straight A's, Ch.10 Second Half, plus the world unlocks they grant
// Load AFTER js/arc2.js and BEFORE js/panel.js
(() => {
  const { S, clamp } = G, L = () => G.settings.lang, t = (...a) => G.t(...a);
  const T = (en, ja) => ({ en, ja });
  const C = (at, en, ja, options) => ({ at, ask: T(en, ja), options });
  const O = (vibe, en, ja, note, delta = 1, x = {}) => ({ en, ja, note, delta, xp: { [vibe]: 3 }, ...x });
  const EV = o => ({ rep: false, force: true, arc: true, at: 'turn', reward: { gems: 5, coins: 5 }, ...o });
  const goal = (en, ja, test, hEn, hJa) => ({ en, ja, test, hint: T(hEn, hJa) });
  const have = id => S.eventsDone.includes(id), F = k => !!S.arcF[k];
  const next = id => have(id) && S.day > S.evtLast[id];
  const inCh = k => () => S.ch === k && G.chapterOpen();
  const trust = n => { S.trust = clamp(S.trust + n, 0, 10); G.save(); G.sideRefresh?.(); };
  const chain = id => () => { S.arcF.chain = id; };
  const CHAINED = { at: [] };
  const ONLY = n => ` Voice everyone except ${n} in narration only, never in <s>.`, OTHERS = ONLY('Yui');

  Object.assign(G.STR.en, {
    loc_festival: 'Festival grounds', loc_stage: 'School auditorium', loc_nightmarket: 'Night Market', loc_councilroom: 'Student council room', loc_infirmary: 'Infirmary', loc_court: 'Basketball court',
    after_council: 'Visit the student council room', after_court: 'Watch basketball practice',
    unl_nightmarket: 'Night Market (town map)', unl_mei: 'Mei, class rep (school + her ramen stall)', unl_happi: 'Festival Happi outfit',
    unl_councilroom: 'Student council room', unl_infirmary: 'Infirmary: rest and recover', unl_aizawa: 'Ms. Aizawa, school nurse', unl_studycircle: 'Study circle with Haruka (double XP)',
    unl_court: 'Basketball court', unl_danno: 'Coach Danno'
  });
  Object.assign(G.STR.ja, {
    loc_festival: '文化祭の会場', loc_stage: '体育館ステージ', loc_nightmarket: 'ナイトマーケット', loc_councilroom: '生徒会室', loc_infirmary: '保健室', loc_court: 'バスケコート',
    after_council: '生徒会室に寄る', after_court: 'バスケの練習を見に行く',
    unl_nightmarket: 'ナイトマーケット（町の地図）', unl_mei: 'メイ（学校と屋台）', unl_happi: '祭りの法被',
    unl_councilroom: '生徒会室', unl_infirmary: '保健室で回復', unl_aizawa: '保健のアイザワ先生', unl_studycircle: 'ハルカと勉強会（経験値2倍）',
    unl_court: 'バスケコート', unl_danno: 'ダンノ監督'
  });

  // ---------- pixel scenes ----------
  G.SCENES ||= {};
  Object.assign(G.SCENES, {
    festival: h => { const { r, glow, sky, cloud, petals, f, night } = h;
      sky(0, 100); cloud(30, 18); r(0, 100, 200, 69, night ? '#3a3a63' : '#d8cfb0');
      for (let i = 0; i < 4; i++) { const x = 8 + i * 48; r(x, 78, 40, 36, ['#ff9ac8', '#7cc4ff', '#ffd36e', '#8ad69a'][i]); r(x, 74, 40, 6, '#fff'); r(x + 4, 96, 32, 18, '#8a5a3c'); }
      r(0, 50, 200, 1, '#555'); for (let i = 0; i < 13; i++) { const x = i * 16 + Math.round(Math.sin(f / 18 + i)); r(x, 52 + (i % 2) * 3, 7, 9, ['#ff5a5a', '#ffd36e', '#fff'][i % 3]); if (night) glow(x + 3, 58, 7, '#ff8a5c', .25); }
      petals(); },
    stage: h => { const { r, glow, f } = h;
      r(0, 0, 200, 169, '#2a1f3a'); r(0, 110, 200, 59, '#6a4529'); r(0, 108, 200, 4, '#8a5a3c');
      r(10, 10, 20, 100, '#8a1f3a'); r(170, 10, 20, 100, '#8a1f3a'); r(30, 10, 140, 12, '#a82a4a');
      r(70, 50, 60, 54, '#9ab8e8'); r(62, 40, 76, 12, '#b9d0f0'); r(80, 30, 40, 10, '#d8e4fa');
      glow(100, 20, 70, '#ffd36e', .14 + .04 * Math.sin(f / 8)); for (let i = 0; i < 24; i++) r(i * 9 + 4, 150 + (i % 2) * 6, 6, 8, '#1a1428'); },
    councilroom: h => { const { r, win, glow, steam, night } = h;
      r(0, 0, 200, 169, night ? '#4a466e' : '#efe6d6'); win(130, 20, 52, 44); r(0, 118, 200, 51, '#b98a52');
      r(14, 70, 100, 8, '#8a5a3c'); r(20, 78, 6, 40, '#6a4529'); r(102, 78, 6, 40, '#6a4529');
      for (let i = 0; i < 6; i++) r(24 + i * 14, 62 - (i % 3) * 3, 10, 8 + (i % 3), ['#fff', '#fff3c4', '#ffd0e8'][i % 3]);
      r(80, 58, 7, 12, '#eee'); steam(83, 56); r(12, 12, 60, 36, '#2f5a49'); glow(100, 50, 40, '#ffd36e', night ? .12 : .03); },
    infirmary: h => { const { r, win, night } = h;
      r(0, 0, 200, 169, night ? '#5a6a8a' : '#eef6fb'); r(0, 116, 200, 53, '#dfe8ee'); win(130, 22, 50, 40);
      r(10, 80, 70, 34, '#fff'); r(10, 74, 70, 8, '#9ad0ff'); r(14, 66, 24, 10, '#fff'); r(86, 90, 3, 26, '#aaa');
      r(150, 80, 30, 40, '#fff'); r(163, 86, 4, 12, '#e0457b'); r(159, 90, 12, 4, '#e0457b'); },
    court: h => { const { r, win, night } = h;
      r(0, 0, 200, 169, night ? '#262a44' : '#e6d9b8'); r(0, 112, 200, 57, '#c98c4f'); for (let i = 0; i < 9; i++) r(0, 114 + i * 6, 200, 1, '#b5793c');
      r(0, 140, 200, 2, '#fff'); r(90, 112, 20, 2, '#fff'); win(20, 14, 40, 26); win(140, 14, 40, 26);
      r(96, 50, 2, 62, '#777'); r(80, 42, 34, 24, '#fff'); r(88, 52, 18, 10, '#d6402b'); r(94, 62, 6, 1, '#fff'); r(140, 128, 8, 8, '#e0802b'); }
  });
  G.SCENES.nightmarket = G.SCENES.festival;

  // ---------- new people ----------
  Object.assign(G.CAST, {
    mei: { en: 'Mei', ja: 'メイ',
      brief: 'Mei Tachibana, 17, class representative. BOSSY OVERACHIEVER type: crisp, over-organised, running on caffeine and spite, blunt rather than shy. Under pressure she bends rules, then owns it with action instead of apology. Her family runs a quietly struggling ramen stall at the night market. NOT a tsundere: she says exactly what she thinks.',
      voice: { en: 'clipped, organised, sarcastic ("numbers first, feelings later")', ja: 'きびきびした委員長口調（〜でしょ、まず数字、いい？）' },
      react: { great: 'Mei blinks, then really smiles, and writes the player a free-bowl voucher on the back of a receipt.', flustered: 'Mei tucks her hair behind her ear, pretends that was not charming, and adds a line to her to-do list.', corny: 'Mei stares for one full second and then loudly assigns the player a chore.' } },
    aizawa: { en: 'Ms. Aizawa', ja: 'アイザワ先生',
      brief: 'Ms. Aizawa, 31, school nurse and counselor, a former ER nurse. TIRED, DRY, KIND: black coffee from a lab beaker, blunt about bodies and burnout, never preachy, deadpan jokes, quietly protective of every student who walks in. NOT a tsundere.',
      voice: { en: 'dry, unhurried, plain-spoken ("sit", "breathe", "coffee?")', ja: '気だるげで率直な口調（座って、息して、コーヒー飲む？）' },
      react: { great: 'Aizawa lowers her mug and gives the rarest thing in the building: an unguarded smile.', flustered: 'Aizawa raises one eyebrow and says that was almost a good decision.', corny: 'Aizawa sighs, hands over a bottle of water, and says nothing, which is worse.' } },
    danno: { en: 'Coach Danno', ja: 'ダンノ監督',
      brief: 'Coach Danno, 38, basketball coach. OLD-SCHOOL AND BRUSQUE: blew out his own knee at 21 and never got a second chance, so he sincerely believes pain tolerance is how kids from nowhere get out; he thinks handing out painkillers is loyalty, not harm. Funny, loud, not a cartoon villain. NOT a tsundere.',
      voice: { en: 'gruff, barking, sports clichés that are not quite jokes', ja: '体育会系の怒鳴り口調（〜だろ、根性だ）' },
      react: { great: 'Danno goes quiet and, for once, does not have a cliché ready.', flustered: 'Danno barks a laugh, then eyes the player like a new recruit.', corny: 'Danno snorts and hands the player a broom.' } }
  });
  G.PROFILE_EXTRA = {
    mei: { role: T('Class representative', 'クラス委員長'), age: 17, bio: T('Bossy, over-organised, running on caffeine. Bends rules under pressure, then makes up for it with action. Her family runs a struggling ramen stall at the night market.', '仕切り屋でカフェイン漬けの委員長。追い詰められると規則を曲げるが、行動で埋め合わせる。実家は夜市の苦しいラーメン屋台。'), likes: T('Spreadsheets, ticket counts, free refills', '表計算、チケットの集計、おかわり自由'), dislikes: T('Wasted budget, being called bossy', '無駄遣い、「仕切り屋」と呼ばれること') },
    aizawa: { role: T('School nurse and counselor', '保健の先生・カウンセラー'), age: 31, bio: T('A former ER nurse with dry humour and a lab beaker for a coffee mug. Says "I am fine" is a symptom.', '元救急看護師。ビーカーでコーヒーを飲む。「大丈夫」は症状だと思っている。'), likes: T('Black coffee, quiet infirmaries', 'ブラックコーヒー、静かな保健室'), dislikes: T('Heroics, "I am fine"', '無理、「大丈夫」') },
    danno: { role: T('Basketball coach', 'バスケ部の顧問'), age: 38, bio: T('Blew out his knee at 21 and never got a second chance. Believes pain is the price of getting out.', '21歳で膝を壊し、二度目のチャンスはなかった。痛みは這い上がる代償だと信じている。'), likes: T('Winning, old game tapes', '勝利、古い試合のビデオ'), dislikes: T('Excuses, soft kids', '言い訳、軟弱さ') }
  };
  Object.assign(G.music.TRACKS, { sports: {}, resolve: {} });
  Object.assign(G.music.LOC, { councilroom: 'soft', infirmary: 'soft', court: 'sports', nightmarket: 'festival', festival: 'festival', stage: 'soft' });
  G.ITEMS.push({ id: 'goldfish', r: 'N', banner: 'prize', en: 'Goldfish', ja: '金魚', tag: 'a goldfish in a water-filled bag from the night market' },
               { id: 'fmask', r: 'R', banner: 'prize', en: 'Fox Mask', ja: 'きつねのお面', tag: 'a hand-painted fox mask from the night market' });
  if (G.OUTFITS) G.OUTFITS.happi = { en: 'Festival Happi Coat', ja: '祭りの法被', bonus: { playful: 1, grit: 1 }, tag: 'a bright festival happi coat', yui: 'She says it looks ridiculous, then quietly asks if she can try it on.' };

  // ---------- schedules ----------
  const w0 = G.where;
  G.where = id => {
    const h = Math.floor(S.minute / 60), we = G.weekend();
    if (id === 'mei' && G.has('mei')) return we ? (h >= 14 && h < 20 ? 'nightmarket' : null) : (h >= 12 && h < 13 ? 'cafeteria' : (h >= 9 && h < 16 ? 'classroom' : null));
    if (id === 'aizawa' && G.has('aizawa')) return !we && h >= 8 && h < 17 ? 'infirmary' : null;
    if (id === 'danno' && G.has('danno')) return !we ? (h >= 15 && h < 19 ? 'court' : null) : (h >= 10 && h < 13 ? 'court' : null);
    if (id === 'kaito' && G.has('court') && S.flags.kaito_met) return !we ? (h >= 15 && h < 18 ? 'court' : null) : (h >= 10 && h < 13 ? 'court' : null);
    if (id === 'haruka' && G.has('councilroom') && !we) { if (h >= 12 && h < 13) return 'councilroom'; if (h >= 15 && h < 18) return S.day % 2 ? 'councilroom' : 'library'; }
    return w0(id);
  };
  const pa0 = G.peopleAt;
  G.peopleAt = loc => { const l = pa0(loc), x = ['mei', 'aizawa', 'danno'].filter(id => !l.includes(id) && G.where(id) === loc); return x.length ? [...l, ...x] : l; };

  // ---------- unlock engine: G.has(key) is true once granted; apply() builds the place / action / outfit ----------
  const addPlace = (id, zone, def) => { G.PLACES[id] = def; if (!G.ZONES[zone].includes(id)) G.ZONES[zone].push(id); if (zone === 'school' && G.SCHOOL_AREA && !G.SCHOOL_AREA.includes(id)) G.SCHOOL_AREA.push(id); };
  const addChoice = (kind, opt) => { const a = G.CHOICES && G.CHOICES[kind]; if (a && !a.some(o => o.k === opt.k)) a.splice(Math.min(2, a.length), 0, opt); };
  const sceneAct = (a, prompt) => { G.story.update(); G.story.director(prompt); };   // helper kept tiny on purpose
  async function scoop() {
    if (G.story.busy()) return G.toast(t('busy'));
    S.coins -= 8; const m = await G.playMini(['aim', 'timing'], t('loc_nightmarket')), id = m >= .85 ? 'fmask' : m >= .35 ? 'goldfish' : null;
    if (id) S.inventory[id] = (S.inventory[id] || 0) + 1;
    S.minute = Math.min(1439, S.minute + 25); G.save(); G.renderState(); G.sfx(id ? 'chime' : 'pop');
    sceneAct(null, `The player tries goldfish scooping at the night market${id ? ` and wins ${id === 'fmask' ? 'a painted fox mask' : 'a goldfish'}` : ' and the paper scoop tears instantly'}. Narrate it. (25 minutes pass.)`);
  }
  async function studyWithHaruka() {
    if (G.story.busy()) return G.toast(t('busy'));
    const st = G.weakest(), r = await G.train(st, t('unl_studycircle')); G.addXp(st, r.gain);       // bonus = the same XP again
    S.minute = Math.min(1439, S.minute + 60); G.applyAct({ fx: { fatigue: 4, stress: -2 } }); G.save(); G.renderState();
    sceneAct(null, `The player studies with Haruka in the council room; she annotates their weakest subject (${st}) in neat red pen and, once, almost smiles. Narrate the session. (60 minutes pass.)`);
  }
  function chatAizawa() {
    if (G.story.busy()) return G.toast(t('busy'));
    S.talk = 'aizawa'; S.minute = Math.min(1439, S.minute + 30); G.applyAct({ fx: { stress: -18, fatigue: -3 } }); G.save(); G.renderState();
    sceneAct(null, 'The player sits down with the school nurse, Ms. Aizawa, who pours black coffee into a lab beaker and listens. Narrate the visit; Aizawa speaks.');
  }
  const UNL = {
    nightmarket: () => { addPlace('nightmarket', 'town', { open: [14, 21], acts: [
      { min: 25, cost: 8, en: 'Goldfish scooping (8)', ja: '金魚すくい (8)', custom: scoop },
      { min: 30, cost: 12, en: 'Share takoyaki (12)', ja: 'たこ焼きを食べる (12)', prompt: 'The player eats takoyaki under the lantern strings at the night market. Narrate it.', fx: { stress: -6, fatigue: -2 } },
      { min: 90, pay: [22, 36], need: 'mei', en: `Work at Mei's ramen stall (90 min)`, ja: 'メイのラーメン屋台を手伝う（90分）', prompt: `The player works a shift at Mei's family ramen stall, with Mei barking orders. Narrate it.`, fx: { fatigue: 7, stress: 2 } }] }); },
    happi: () => { if (G.OUTFITS && !S.wardrobe.includes('happi')) S.wardrobe.push('happi'); },
    councilroom: () => { addPlace('councilroom', 'school', { open: [7, 19], acts: [
      { min: 90, pay: [18, 30], en: 'Council paperwork (90 min)', ja: '生徒会の書類仕事（90分）', prompt: 'The player helps with student council paperwork in the council room. Narrate the stacks of forms and the quiet.', fx: { fatigue: 5, stress: 1 } },
      { min: 20, en: 'Make tea for the council (20 min)', ja: '生徒会のお茶を淹れる（20分）', prompt: 'The player brews tea in the council room kettle. Narrate the steam and whoever is there.', fx: { stress: -6 } }] });
      addChoice('after', { loc: 'councilroom', k: 'after_council', unl: 'councilroom' }); },
    studycircle: () => { const p = G.PLACES.councilroom; if (p && !p.acts.some(a => a.id === 'circle')) p.acts.push({ id: 'circle', need: 'haruka', min: 60, custom: studyWithHaruka, get en() { return `Study circle with Haruka (1h, double XP) · ${G.STR.en['st_' + G.weakest()]}`; }, get ja() { return `ハルカと勉強会（1時間・経験値2倍）· ${G.STR.ja['st_' + G.weakest()]}`; } }); },
    infirmary: () => { addPlace('infirmary', 'school', { open: [8, 17], acts: [
      { min: 45, en: 'Rest in the infirmary (45 min)', ja: '保健室で休む（45分）', prompt: 'The player lies down behind the infirmary curtain and rests. Narrate the quiet and the smell of antiseptic.', fx: { fatigue: -22, stress: -6 } },
      { min: 30, need: 'aizawa', en: 'Coffee with Ms. Aizawa (30 min)', ja: 'アイザワ先生とコーヒー（30分）', custom: chatAizawa }] }); },
    court: () => { addPlace('court', 'school', { open: [7, 19], acts: [
      { train: 'grit', min: 40, en: 'Shoot hoops (40 min) · Grit', ja: 'シュート練習（40分）· 根性', prompt: 'The player shoots hoops alone in the gym. Narrate the rhythm of the ball.', fx: { fatigue: 7, stress: -8 } },
      { train: 'grit', need: 'kaito', min: 50, en: 'One-on-one with Kaito (50 min) · Grit', ja: 'カイトと1on1（50分）· 根性', prompt: 'The player plays a friendly one-on-one against Kaito and his easy grin. Narrate the game.', fx: { fatigue: 9, stress: -6 } }] });
      addChoice('after', { loc: 'court', k: 'after_court', unl: 'court' }); }
  };
  const applied = {}, applyOne = k => { if (applied[k] || !S.unl[k] || !UNL[k]) return; applied[k] = 1; UNL[k](); };
  const grant = keys => { keys.forEach((k, i) => { if (S.unl[k]) return; S.unl[k] = 1; applyOne(k); setTimeout(() => G.toast(t('arc_unlock', t('unl_' + k)), 3000), 1800 + i * 3200); }); G.save(); G.sideRefresh?.(); };
  G.on('scene', () => Object.keys(UNL).forEach(applyOne));
  Object.keys(UNL).forEach(applyOne);

  // ---------- chapters ----------
  G.CHAPTERS.push(
    { id: 'fest', title: T('Ch.8 · Class 2-B Presents…', '第8章 2年B組、開演！'), need: T('Affection 18+, three days after Ch.7', '好感度18以上・第7章の3日後以降'),
      gate: () => S.affection >= 18 && S.day >= S.chDay + 3, unlock: [], goals: [
        goal('Vote on the festival attraction', '文化祭の出し物を決める', () => have('arc_fest_vote'), 'Keep going to class. Homeroom will be a war.', '授業に出よう。ホームルームは戦場になる。'),
        goal('Survive rehearsal', 'リハーサルを乗り切る', () => have('arc_fest_prep'), 'Rehearsal is after school, the day after the vote.', '投票の翌日の放課後。'),
        goal('Festival day', '文化祭当日', () => have('arc_fest_day'), 'It starts on the next weekend morning.', '次の休日の朝から。'),
        goal('Curtain up', '開演', () => have('arc_fest_stage'), 'Continues straight from the festival floor.', '会場の続きで始まる。')] },
    { id: 'council', title: T("Ch.9 · Straight A's", '第9章 優等生'), need: T('Affection 20+, three days after Ch.8', '好感度20以上・第8章の3日後以降'),
      gate: () => S.affection >= 20 && S.day >= S.chDay + 3, unlock: [], goals: [
        goal('Answer the council summons', '生徒会室に呼ばれる', () => have('arc_haru_council'), 'Haruka calls you in at lunch.', '昼休みにハルカが呼ぶ。'),
        goal('The night in the council room', '生徒会室の夜', () => have('arc_haru_night'), 'After school, the day after.', '翌日の放課後。'),
        goal('The infirmary', '保健室', () => have('arc_haru_nurse'), 'The morning after that.', 'その翌朝。'),
        goal('Handover', '引き継ぎ', () => have('arc_haru_plan'), 'Continues straight from the infirmary.', '保健室の続き。')] },
    { id: 'knee', title: T('Ch.10 · Second Half', '第10章 後半戦'), need: T('Affection 22+, three days after Ch.9', '好感度22以上・第9章の3日後以降'),
      gate: () => S.affection >= 22 && S.day >= S.chDay + 3, unlock: [], goals: [
        goal('Cheer at the Winter Cup', 'ウィンターカップを応援する', () => have('arc_kaito_cup'), 'After school, on a school day.', '平日の放課後。'),
        goal('Free throws at dusk', '夕暮れのフリースロー', () => have('arc_kaito_secret'), 'After school, the day after the cup.', 'カップの翌日の放課後。'),
        goal("Coach's office", 'コーチの部屋', () => have('arc_kaito_coach'), 'After school, the day after.', '翌日の放課後。'),
        goal('The semifinal', '準決勝', () => have('arc_kaito_final'), 'Continues straight from the coach.', 'コーチの部屋の続き。')] }
  );

  // =====================================================================  Ch.8  Class 2-B Presents…
  const fest = [
    EV({ id: 'arc_fest_vote', slots: ['am', 'lunch', 'pm'], we: false, when: inCh(7), mus: 'comedy', title: T('The Vote', '出し物会議'),
      setup: `Homeroom. The typhoon damage halved every class's festival budget, and Mei Tachibana (class rep, 17, bossy, running on caffeine and spite) runs the vote. The class cannot agree: Ren campaigns for a "sumo cafe", Haruki for a "dating-sim cafe", Haruka submits a forty-page proposal for a historical reenactment. Mei breaks the deadlock by decree: a maid-haunted-house cafe with a short gender-swapped Cinderella play twice a day. Roles are drawn from a jar: Yui is Cinderella (she objects loudly), the player is the Prince, and Mei's face during the draw is far too innocent. Comedy first.${OTHERS}`,
      beats: [`The vote collapses into lobbying: Ren and Haruki wave campaign signs, Haruka objects on procedural grounds, Mei bangs the lectern with a ruler.`, `The jar is drawn. Yui is Cinderella; the player is the Prince. Yui goes pale and agrees in the voice of someone volunteering for a firing squad.`],
      cues: { 1: { gag: 'bonk', word: T('SUMO CAFE!?', '相撲カフェ！？') }, 2: { gag: 'dun', word: T('CINDERELLA!?', 'シンデレラ！？') } },
      choices: [C(0, 'Thirty classmates stare at the slip in your hand.', '三十人のクラスメイトがあなたの手の紙を見つめる。', [
        O('chill', 'Accept the role gracefully', '潔く役を受ける', 'The player accepted the role of Prince gracefully, which made Yui glare harder.'),
        O('playful', 'Demand a recount', '再抽選を要求する', 'The player demanded a recount and was refused by Mei with a full, rehearsed speech.'),
        O('nonchalant', 'Pocket the slip without a word', '何も言わず紙をポケットへ', 'The player pocketed the slip without a word.', 0)])],
      fact: 'Class 2-B will run a maid haunted-house cafe and a Cinderella play; Yui is Cinderella and the player is the Prince.' }),

    EV({ id: 'arc_fest_prep', at: 'start', slots: ['after'], we: false, loc: 'stage', time: 1020, when: () => inCh(7)() && next('arc_fest_vote'), mus: 'comedy', title: T('Rehearsal Disaster', 'リハーサル大惨事'),
      setup: `After school in the auditorium. Mei runs the first rehearsal with a stopwatch and the expression of someone whose building is on fire. The cardboard castle collapses on Ren (Guard #3). Yui, in a pumpkin-carriage costume over her gym clothes, gets stuck when the zipper jams, and the player has to free her while she hisses that this never happened (pure slapstick; she is fully dressed underneath). Her stage fright from the class presentation is back: she recites her lines in a flat monotone. Backstage Mei, arguing with Ren about ticket sales, lets slip that the lottery was rigged: the budget is half what it should be, the vice-principal says any class that cannot cover costs loses its slot, and "an Ice Queen Cinderella sells tickets". She looks exhausted and not sorry.${OTHERS}`,
      beats: [`The zipper is finally freed in a burst of cardboard dust; Yui emerges furious, hair wild with static, and refuses to meet anyone's eyes.`, `Backstage, Mei and the player speak quietly while the stage lights hum. Yui is back on stage, rehearsing a line to the empty seats.`],
      cues: { 0: { gag: 'crash', word: T('CRASH!', 'ガシャーン！') }, 1: { gag: 'boing', word: T('ZIIIP-', 'ジィー…') } },
      choices: [C(1, 'Mei is counting ticket stubs with shaking hands. Yui is out of earshot.', 'メイは震える手でチケットを数えている。ユイには聞こえない距離。', [
        O('grit', 'Confront Mei, quietly', '静かにメイを問い詰める', 'The player quietly confronted Mei about the rigged lottery; she did not deny it and did not apologise, but her hands stopped moving.', 1, { fx: () => { S.arcF.mei_confronted = 1; } }),
        O('chill', 'Let it go: she is clearly drowning', '見逃す。彼女は限界のようだ', 'The player let it go because Mei was clearly drowning.', 1, { fx: () => { S.arcF.mei_spared = 1; } }),
        O('playful', 'Tell Yui the lottery was rigged', 'ユイにくじが仕組まれていたと話す', `The player told Yui the lottery was rigged. Yui went still, said "I knew that jar looked weird", and said she would do it anyway, out of spite.`, 0, { fx: () => { S.arcF.yui_knows_rig = 1; trust(-1); } })])],
      fact: 'The festival role lottery was rigged by Mei to put Yui on the poster and save the class budget.' }),

    EV({ id: 'arc_fest_day', at: 'start', slots: ['wam'], we: true, yui: false, loc: 'festival', time: 600, when: () => inCh(7)() && next('arc_fest_prep'), mus: 'festival', done: chain('arc_fest_stage'), title: T('Festival Day', '文化祭当日'),
      setup: () => `Festival day. Class 2-B's Maid Haunted House Cafe is open: Haruki in a ridiculous witch hat runs the door, Ren is a zombie waiter who scares paying customers away, Haruka patrols as floor supervisor with a clipboard, and Mei counts every crepe aloud: 200 by three o'clock or the class loses its slot. ${S.rank >= 2 ? `The player's cafe experience makes them the only person who can work the crepe pan.` : 'The player is conscripted to the crepe pan and is terrible at it.'} Rival class 2-A's escape room next door keeps poaching Ren's zombies. Yui, already in costume, keeps glancing at the school gate: her mother promised, for the first time in two years, to come to the play.${OTHERS}`,
      beats: [`The crepe rush: orders everywhere, the batter bucket tips, Mei's counting gets faster and higher-pitched.`, `Yui's eyes are on the gate again. She says her mother is "probably just late" and asks, too casually, whether the player has seen anyone.`, `Showtime approaches. Backstage is cold and quiet, and the gate stays empty.`],
      cues: { 1: { gag: 'crash', word: T('SPLAT!', 'ベチャッ！') }, 2: { mus: 'soft' }, 3: { mus: 'silence', fade: 1 } },
      choices: [C(2, 'Yui asks quietly: "Did you see her? ...Anyone at the gate?"', 'ユイが小声で聞く。「見た？…校門に、誰か来てた？」', [
        O('chill', 'Tell her the truth: "Not yet"', '「まだ来てない」と正直に言う', 'The player told Yui the truth: nobody had come yet.', 1, { fx: () => { S.arcF.fest_truth = 1; } }),
        O('nonchalant', 'Lie: "She texted me, she is running late"', '「遅れるって連絡があった」と嘘をつく', 'The player lied and said her mother had texted that she was running late.', 1, { fx: () => { S.arcF.fest_lie = 1; } }),
        O('grit', 'Step out and call Daichi', 'ダイチに電話をかけに行く', `The player stepped out and called Daichi, who said nothing for a second and then said "I'm coming".`, 1, { fx: () => { S.arcF.called_daichi = 1; } })])],
      fact: `Yui's mother had promised to come to the festival play.` }),

    EV({ id: 'arc_fest_stage', ...CHAINED, loc: 'stage', time: 840, mus: 'soft', title: T('Curtain Up', '開演'),
      tiers: { great: `The player's ad-lib turns the freeze into gold: the audience roars and Yui, rescued, delivers the rest of the play brilliantly.`, flustered: 'A long, awful silence; then Yui recovers on her own, halting but true, and the applause is earned.', corny: 'The ad-lib is so bad the audience groans, and Yui snaps out of her freeze purely to glare at the player; the glare becomes her best acting of the day.' },
      tierNames: { great: T('Standing ovation', '大喝采'), flustered: T('Rough but real', '粗削りでも本物'), corny: T('The glare', '睨み返し') },
      setup: () => `The Cinderella play, first show: the auditorium is packed because Mei put Yui's face on every poster. Yui, in a borrowed ball gown, stands in the wings white-knuckled. ${F('fest_lie') ? 'She keeps glancing at an empty third-row seat, believing the lie that her mother is running late.' : F('fest_truth') ? 'She knows the third-row seat is empty and has decided to act anyway, jaw set.' : ''} ${F('called_daichi') || F('daichi_lantern') || F('told_yui') ? 'In the back row Daichi has slipped in wearing a clean shirt, holding a bouquet far too big to be casual.' : ''} On her first line Yui freezes completely and the silence stretches. The player, as the Prince, must rescue the scene live. ${F('fest_lie') ? `During the campfire later, Yui's phone buzzes with her mother's text (shift ran over) and she realises the player lied: hurt and quiet, but she understands why and says she would rather have had the truth.` : ''}${OTHERS}`,
      beats: [`The play resumes according to the OUTCOME decided by the game: the audience's reaction, Yui's face, the cardboard castle wobbling in the background.`, `Curtain call. Yui bows, scans the third row once, and then does not look for her mother again.`],
      cues: { 0: { gag: 'dun', word: T('...', '…') }, 1: { gag: 'crash', word: T('WOBBLE', 'ぐらぐら'), mus: 'festival' }, 2: { mus: 'soft' } },
      choices: [
        C(0, 'Yui has frozen. Three hundred people are waiting. You are the Prince.', 'ユイが固まった。三百人が待っている。あなたは王子だ。', [
          O('playful', 'Ad-lib a joke line', 'アドリブでギャグを入れる', 'The player ad-libbed a joke line to unfreeze the scene.', 1, { stat: 'wit', base: .2 }),
          O('chill', 'Step beside her and give her her own line', '隣に立って彼女の台詞を言う', 'The player stepped beside Yui and quietly gave her her own line.', 1, { stat: 'charm', base: .25 }),
          O('nonchalant', 'Hold out your hand and wait', '黙って手を差し出して待つ', 'The player held out a hand and waited, in character, as long as it took.', 2, { fx: () => { S.arcF.waited = 1; } })]),
        C(2, 'The circle forms round the campfire. Mei stands outside it, counting coins.', 'キャンプファイヤーの輪ができる。メイは輪の外で小銭を数えている。', [
          O('chill', 'Pull Mei into the circle', 'メイを輪に引き入れる', 'The player pulled Mei into the dance circle; she protested for ten seconds and then did the steps perfectly.', 2, { fx: () => G.npcRel('mei', 3) }),
          O('playful', 'Hand her the crepe flipper as a crown', 'クレープのヘラを王冠代わりに渡す', 'The player handed Mei the crepe flipper as a mock crown: "Queen of ticket sales".', 1, { fx: () => G.npcRel('mei', 2) }),
          O('nonchalant', 'Leave her to it', 'そっとしておく', 'The player left Mei counting coins.', 0)])],
      done: () => { if (F('fest_lie')) trust(-1); if (F('fest_truth') || F('called_daichi')) trust(1); G.jealous(-1); grant(['nightmarket', 'mei', 'happi']); },
      reward: { gems: 40, coins: 30 }, fact: 'Yui performed as Cinderella at the culture festival and got through her stage fright.' })
  ];

  // =====================================================================  Ch.9  Straight A's  (Haruka-led)
  const council = [
    EV({ id: 'arc_haru_council', at: ['start', 'turn'], slots: ['lunch'], we: false, npc: 'haruka', yui: false, loc: 'councilroom', time: 765, when: inCh(8), mus: 'comedy', title: T('The Vending Machine Crisis', '自販機危機'),
      setup: `Lunch break. Haruka summons the player to the student council room and asks for a volunteer assistant in the tone of someone requesting a kidney: the council lost two members after the typhoon reprimand went on her record. Ren, acting treasurer, has spent the entire budget on a new vending machine, and a "vending machine war" with the sports club is escalating (they move it at night). Comedy: Ren's spreadsheet is printed in Comic Sans; Haruka's minutes run to forty-one numbered clauses. Underneath: Haruka signs the same form three times, her tea sits cold, her lunch is untouched, and there are three empty energy-drink cans in the cabinet. She says "I am fine" in a perfect monotone. Haruka speaks in <s>.${ONLY('Haruka')}`,
      beats: [`Ren presents the budget (spent) with a flourish; Haruka pinches the bridge of her nose and writes "Ren" in the minutes with an underline.`, `Mid-sentence, Haruka's eyes close for two full seconds. She jerks awake and says she was "resting her eyes".`],
      cues: { 1: { gag: 'dun', word: T('COMIC SANS', 'コミックサンズ') }, 2: { mus: 'soft' } },
      choices: [C(0, 'Haruka slides a volunteer form across the table.', 'ハルカがボランティア用紙を差し出す。', [
        O('chill', 'Volunteer, no questions', '質問せずに名乗り出る', 'The player volunteered without asking questions.'),
        O('playful', 'Negotiate payment in snacks', 'お菓子で報酬を交渉する', 'The player negotiated payment in snacks; Haruka wrote it down as clause 42.'),
        O('nonchalant', 'Ask when she last slept', '最後に寝たのはいつか聞く', `The player asked when she last slept; Haruka said "Tuesday", then "...I meant last night".`, 1, { fx: () => { S.arcF.haruka_asked = 1; } })])],
      done: () => { S.met.haruka = 1; grant(['councilroom']); }, fact: 'Haruka recruited the player as student council assistant after the council lost two members.' }),

    EV({ id: 'arc_haru_night', at: 'start', slots: ['after'], we: false, npc: 'haruka', yui: false, loc: 'councilroom', time: 1230, when: () => inCh(8)() && next('arc_haru_council'), mus: 'silence', title: T('Twenty-Thirty', '二十時三十分'),
      tiers: { great: 'Haruka looks at the player for a long moment and agrees, shakily, to see the school nurse herself in the morning.', flustered: 'Haruka will not go to the nurse, but she does not tell the player to leave either.', corny: 'Haruka flinches as if struck, says "I should not have let you see", and shuts down.' },
      tierNames: { great: T('She agrees', '承諾'), flustered: T('Not yet', 'まだ'), corny: T('She shuts down', '拒絶') },
      setup: `It is 20:30. The player goes back to the council room for a forgotten notebook and finds the lights on and Haruka on the floor between stacks of forms, hyperventilating, hands shaking, unable to speak in full sentences: a real panic attack, described physically (tight chest, tingling hands, narrowed vision, a torn form crushed in her fist). A half-empty strip of caffeine tablets sits beside three empty energy-drink cans. She has barely slept in nine days; the typhoon reprimand voided her university recommendation unless the council finishes the year flawless; her parents expect Tokyo U or nothing; she believes that if she stops, everything collapses. No jokes. Raw but never melodramatic. She begs the player not to tell anyone. Haruka speaks in <s>, in fragments at first.${ONLY('Haruka')}`,
      beats: [`Stabilising: the attack easing, the player's voice the only fixed point, Haruka counting breaths aloud, ashamed.`, `The truth in pieces: nine days, the recommendation, her parents' voices, the sound of the council room clock.`],
      cues: { 3: { mus: 'sad' } },
      choices: [
        C(0, 'She is on the floor, gripping a torn form.', '彼女は床にうずくまり、破れた紙を握りしめている。', [
          O('chill', 'Sit beside her and coach her breathing', '隣に座って呼吸を整えさせる', 'The player sat beside Haruka and coached her breathing, slow and steady.', 2, { xp: { chill: 4 } }),
          O('nonchalant', 'Say nothing, hand her a bottle of water', '何も言わず水を渡す', 'The player handed her a bottle of water and said nothing.', 1),
          O('grit', 'Take the forms away from her', '書類を取り上げる', 'The player gently but firmly took the forms out of her hands.', 1)]),
        C(2, 'Haruka looks up. "Please. Promise me you will not tell anyone."', 'ハルカが顔を上げる。「お願い、誰にも言わないと約束して」', [
          O('chill', 'Promise to keep it secret', '秘密にすると約束する', 'The player promised to keep it secret.', 1, { fx: () => { S.arcF.haru_path = 'secret'; } }),
          O('chill', 'Persuade her to see the nurse tomorrow', '明日、保健室に行くよう説得する', 'The player tried to persuade her to see the nurse tomorrow, offering to walk her there.', 1, { stat: 'charm', base: .25, fx: res => { S.arcF.haru_path = res && res.tier === 'great' ? 'self' : 'secret'; } }),
          O('grit', 'Say you cannot promise, and fetch a teacher', '約束できないと言って先生を呼びに行く', 'The player said they could not promise that and went to find a teacher; Haruka said nothing at all.', 0, { fx: () => { S.arcF.haru_path = 'told'; G.npcRel('haruka', -2); } })])],
      done: () => { G.addStatus('stress', 6); G.npcRel('haruka', 1); }, fact: 'The player found Haruka in a panic attack in the council room at night.' }),

    EV({ id: 'arc_haru_nurse', at: 'start', slots: ['am'], we: false, npc: 'aizawa', yui: false, loc: 'infirmary', time: 600, when: () => inCh(8)() && next('arc_haru_night'), mus: 'soft', title: T('The Infirmary', '保健室'),
      setup: () => `The school infirmary. Ms. Aizawa (31, school nurse and counselor, a former ER nurse; tired, dry, kind, drinks black coffee from a lab beaker) meets the player at the door. ${{ secret: 'Haruka collapsed at morning assembly in front of the entire school and is asleep behind the curtain; Aizawa knows the player knew something and is not angry, only blunt.', told: 'Haruka was taken in by a teacher last night and woke up furious that the player did not keep their word; she will not look at the player.', self: 'Haruka came in on her own at 7am with the player beside her; Aizawa already has a care plan and a mug of tea waiting.' }[S.arcF.haru_path || 'secret']} Aizawa explains burnout plainly (no lecture, no diagnosis theatre), says kids always believe telling is betrayal when sometimes it is delivery, and offers the infirmary as a standing refuge to the player too. Aizawa speaks in <s>; Haruka only in narration.${ONLY('Ms. Aizawa')}`,
      beats: [`Aizawa describes what Haruka's body has been doing for nine days and what recovery looks like (boring, long, mostly sleep).`, `Haruka wakes. Her first words are about the council schedule. Aizawa takes the clipboard out of her hands without comment.`],
      cues: { 2: { gag: 'boing', word: T('CLIPBOARD!', 'バインダー！') } },
      choices: [C(1, 'Aizawa raises an eyebrow: "Want five minutes with her?"', 'アイザワが眉を上げる。「五分だけ、会う？」', [
        O('chill', 'Sit with Haruka in silence', '黙ってハルカの隣に座る', 'The player sat with Haruka in silence for five minutes.', 2, { fx: () => G.npcRel('haruka', 1) }),
        O('grit', 'Say you would do it again', '「もう一度でも同じことをする」と言う', 'The player said they would do it again, and meant it.'),
        O('nonchalant', 'Ask Aizawa what Haruka needs', 'ハルカに必要なことを聞く', 'The player asked Aizawa what Haruka actually needed.')])],
      done: () => { chain('arc_haru_plan')(); S.met.aizawa = 1; G.addStatus('stress', -10); grant(['infirmary', 'aizawa']); },
      fact: `The school nurse Ms. Aizawa took over Haruka's care and offered the infirmary as a refuge.` }),

    EV({ id: 'arc_haru_plan', ...CHAINED, npc: 'haruka', loc: 'rooftop', time: 1065, mus: 'soft', title: T('Handover', '引き継ぎ'),
      setup: () => `Sunset on the school rooftop. Haruka, pale, in a borrowed infirmary cardigan, is calmer than the player has ever seen her. She has made decisions: she hands most of the council workload to Haruki (vice-president, to everyone's horror) and Ren (actually competent with a spreadsheet when it is not about vending machines), and she will call her parents tonight about the Tokyo U expectations. She asks the player to stand beside her when she calls. ${S.arcF.haru_path === 'told' ? 'She is still stiff with the player for breaking her trust, but she asked anyway.' : ''} The call (her mother's voice tinny through the phone): silence, then her father saying "we will talk on Sunday". No miracle, only a door that is no longer locked. She thanks the player and gives them the council room key. Haruka speaks in <s>; her parents only as tinny voices in narration.${ONLY('Haruka')}`,
      beats: [`The call: dialling, the player at her side, her formal voice cracking, her father's flat answer.`, `After: silence on the rooftop. She laughs once, then asks for the player's honest opinion of the vending machine.`],
      cues: { 1: { mus: 'silence', fade: .8 }, 3: { gag: 'crash', word: T('GYAH!', 'ドタッ！'), mus: 'resolve' } },
      choices: [C(1, 'Her thumb hovers over the call button.', '彼女の親指が発信ボタンの上で止まっている。', [
        O('chill', 'Hold her free hand while she dials', '空いた手を握ってあげる', 'The player held her free hand while she dialled.', 2),
        O('nonchalant', 'Stand there and say nothing', '隣に立って何も言わない', 'The player stood beside her and said nothing.', 1),
        O('grit', 'Tell her you are right here', '「ここにいる」と伝える', 'The player told her: "I am right here."', 2)])],
      done: () => { grant(['studycircle']); G.npcRel('haruka', 3); G.addStatus('stress', -12); },
      reward: { gems: 40, coins: 20 }, fact: 'Haruka handed over council duties, called her parents about the pressure, and gave the player a council room key.' })
  ];

  // =====================================================================  Ch.10  Second Half
  const knee = [
    EV({ id: 'arc_kaito_cup', at: 'start', slots: ['after'], we: false, loc: 'court', time: 1020, when: inCh(9), mus: 'sports', title: T('Winter Cup', 'ウィンターカップ'),
      setup: `The inter-school Winter Cup preliminary in the school gym. Class 2-B has formed an unofficial cheer squad: Ren on a snare drum, Haruki with a megaphone, homemade banners (one misspells Kaito as "KATIO", which instantly becomes a chant). Yui is conscripted to hold a banner and refuses to wave it, raising it like a flag of surrender. Kaito leads his team to the final seconds and wins at the buzzer. He lands wrong: the player half-hears a sound and sees his face for a fraction of a second before the smile arrives. Yui is already moving, an ice pack already in her hand (it was already in her bag). Comedy first, then a cold stinger.${OTHERS}`,
      beats: [`Cheer squad chaos: the KATIO chant takes over the bleachers; Haruka quietly tries to correct the banner and is drowned out.`, `The buzzer-beater: Kaito leaps, scores, lands. A sound under the cheering. His smile arrives half a second late.`],
      cues: { 1: { gag: 'bonk', word: T('KA-TI-O!', 'カ・ティ・オ！') }, 2: { gag: 'thud', mus: 'silence', fade: .6, word: T('…', '…') } },
      choices: [C(0, 'Ren thrusts a banner and a pom-pom into your hands.', 'レンがバナーとポンポンを押し付けてくる。', [
        O('playful', 'Wave it with maximum enthusiasm', '全力で振る', 'The player waved the banner with maximum enthusiasm.'),
        O('chill', 'Hold the banner steady for Yui', 'ユイの横でバナーを支える', 'The player held the banner steady beside Yui so she did not have to wave.'),
        O('nonchalant', 'Hide behind the banner', 'バナーの陰に隠れる', 'The player hid behind the banner.', 0)])],
      done: () => { S.arcF.saw_knee = 1; }, fact: `Kaito landed badly after the winning basket; Yui was already holding an ice pack.` }),

    EV({ id: 'arc_kaito_secret', at: 'start', slots: ['after'], we: false, npc: 'kaito', yui: false, loc: 'court', time: 1110, when: () => inCh(9)() && next('arc_kaito_cup'), mus: 'sports', title: T('Free Throws at Dusk', '夕暮れのフリースロー'),
      setup: () => `Dusk in the empty gym. Kaito shoots free throws alone, shirt dark with sweat, a compression brace barely hidden under his sweatpants. He asks the player to sit and tells it straight: a torn ligament, weeks old${F('kaito_knee') ? ' (it began the night of the beach rescue and he never told anyone)' : ''}, treated with unlabelled painkillers from Coach Danno's first-aid box. Scouts come to Saturday's semifinal and a sports scholarship is his only way into university; his family cannot afford one otherwise. Yui found out by accident in the stairwell and has been icing the knee in secret, and hates keeping it, so the closeness the player has been misreading is guilt and care. Kaito is honest, scared and charming, not a villain: he shows the swollen, yellow-bruised knee without drama and asks the player to keep quiet. Kaito speaks in <s>.${ONLY('Kaito')}`,
      beats: [`He keeps shooting while he talks; the ball clanks off the rim more often than it drops, and he does not look at the player.`, `He rolls up the sweatpants: the knee swollen and mottled yellow-purple. He hands over the unlabelled pill bottle like a confession.`],
      cues: { 1: { mus: 'silence', fade: .8 }, 3: { mus: 'sad' } },
      choices: [C(1, 'Kaito holds out a fist. "Promise?"', 'カイトが拳を差し出す。「約束してくれる？」', [
        O('chill', 'Promise to keep quiet, for now', '今は黙っていると約束する', 'The player promised to keep quiet for now.', 1, { fx: () => { S.arcF.kaito_promised = 1; G.npcRel('kaito', 1); } }),
        O('grit', `Refuse: "You're going to wreck it"`, '断る。「壊れちゃうよ」', `The player refused: "You're going to wreck it."`, 0, { fx: () => { S.arcF.kaito_refused = 1; } }),
        O('nonchalant', 'Offer a deal: he sees a nurse this week, or you tell', '取引：今週保健室へ行くか、さもなくば話す', 'The player offered a deal: he sees a nurse this week, or the player tells.', 1, { fx: () => { S.arcF.kaito_deal = 1; G.npcRel('kaito', 1); } })])],
      done: () => { G.jealous(-4); }, fact: 'Kaito is playing on a torn ligament; Yui has been icing it in secret.' }),

    EV({ id: 'arc_kaito_coach', at: 'start', slots: ['after'], we: false, npc: 'danno', yui: false, loc: 'court', time: 1050, when: () => inCh(9)() && next('arc_kaito_secret'), mus: 'tension', done: chain('arc_kaito_final'), title: T(`Coach's Office`, 'コーチの部屋'),
      tiers: { great: 'Danno goes quiet, then admits he is doing to Kaito exactly what was done to him; he benches Kaito for the semifinal himself and says he will tell the scout the truth.', flustered: 'A shouting match; Danno benches Kaito out of spite and the player becomes the villain of the story.', corny: `Danno laughs, throws the player out, and doubles Kaito's drills.` },
      tierNames: { great: T('He listens', '耳を傾ける'), flustered: T('Shouting match', '怒鳴り合い'), corny: T('Thrown out', '追い出される') },
      setup: () => `The coach's cramped office behind the court: trophies, a taped-up whiteboard, a framed photo of a twenty-one-year-old Danno in a pro jersey. Coach Danno (38) blew out his own knee at 21 and never got a second chance; he sincerely believes pain tolerance is how kids from nowhere get out, and thinks handing out painkillers is loyalty, not harm. He is brusque and funny, not a cartoon villain. The player confronts him about Kaito's knee. ${F('kaito_promised') ? 'The player is breaking a promise to Kaito by being here.' : F('kaito_refused') ? 'Kaito knows the player never agreed to stay silent.' : 'Kaito agreed to a deal and the deadline has passed.'} Danno speaks in <s>.${ONLY('Coach Danno')}`,
      beats: [`Danno opens with a joke that is not a joke, then listens badly.`, `The result of the player's choice plays out, with Danno's old photo on the wall behind him.`],
      cues: { 2: { mus: 'silence', fade: .8 } },
      choices: [C(0, 'Danno leans back, arms folded. "Well? Talk."', 'ダンノが腕を組んで椅子にもたれる。「で？話してみろ」', [
        O('grit', 'Confront him directly', '真正面から問い詰める', 'The player confronted Coach Danno directly.', 0, { stat: 'grit', base: .2, fx: res => { S.arcF.knee_path = 'coach'; S.arcF.coach_tier = res ? res.tier : 'flustered'; } }),
        O('chill', 'Bring it to the council: a formal complaint', '生徒会へ正式に訴える', `The player took it to the student council. Haruka arrived in her sash with a stamped complaint form and an expression like a closing door; slow, but binding.`, 1, { fx: () => { S.arcF.knee_path = 'council'; G.npcRel('haruka', 1); } }),
        O('nonchalant', 'Go through Ms. Aizawa: medical authority', 'アイザワ先生を通す：医療上の権限', `The player went through Ms. Aizawa, who can bench a player on medical grounds. Danno was furious, and Kaito felt betrayed.`, 0, { fx: () => { S.arcF.knee_path = 'nurse'; G.npcRel('kaito', -2); } })])],
      fact: `The player confronted Coach Danno about Kaito's knee.` }),

    EV({ id: 'arc_kaito_final', ...CHAINED, loc: 'court', time: 840, mus: 'sports', title: T('Semifinal', '準決勝'),
      setup: () => {
        const p = S.arcF.knee_path || 'nurse', ct = S.arcF.coach_tier;
        const out = p === 'coach' && ct === 'great' ? `Kaito plays limited minutes under Ms. Aizawa's supervision with Danno quiet on the bench; the team loses by two, the scout stays after the buzzer and talks to Danno, and nobody knows yet what it means.`
          : p === 'council' ? `Haruka's formal complaint, stamped and filed, forces Kaito onto the bench and puts Coach Danno under review; the team loses by two; Kaito sits beside the complaint form, silent, and the scout writes something on a clipboard.`
          : p === 'coach' && ct === 'flustered' ? `Danno, stung, benches Kaito out of spite and lets the team lose sulkily; Kaito sits with his head down and the player is the one everyone blames.`
          : p === 'coach' ? `Danno doubles Kaito's drills and plays him the whole game: Kaito scores thirty-one, the team wins, and in the final seconds the knee gives completely: a scream, a collapse, the whole gym going silent. He is carried out and an ambulance is called; the scout's business card is left on the floor. Real, frightening, no heroics; surgery follows.`
          : `Ms. Aizawa medically benches Kaito at the door; the team loses by two without him; Kaito watches in street clothes with the brace on, furious and then in tears, and the scout leaves early without a word.`;
        return `Saturday, the semifinal, packed bleachers. The cheer squad has fixed the banner to "KAITO" but the chant is still "KATIO". ${out} Afterwards Yui finally tells the player everything: she found Kaito's secret in the stairwell, promised, iced the knee every day and hated keeping it. She asks, too casually, whether the player thought she was... and cannot finish the sentence.${OTHERS}`;
      },
      beats: [`The game as described above, physical and specific, with Yui gripping the bleacher rail and the chant fading or breaking.`, `Afterwards at the gym doors, Yui's confession, quiet and shaky.`],
      cues: { 0: { gag: 'bonk', word: T('KAITO!', 'カイト！') }, 1: { mus: 'danger' }, 2: { mus: 'silence', fade: .8 }, 3: { mus: 'resolve' } },
      choices: [C(1, 'Yui is twisting an empty ice-pack bag in both hands.', 'ユイは空の保冷バッグを両手でねじっている。', [
        O('chill', 'Admit you were jealous', '嫉妬していたと認める', 'The player admitted they had been jealous.', 2, { fx: () => trust(1) }),
        O('playful', 'Tease her for being a secret softie', '「実は優しいんだね」とからかう', 'The player teased Yui for being a secret softie; she hit them with the ice-pack bag.', 1),
        O('nonchalant', 'Say nothing and take the bag from her', '何も言わず袋を受け取る', 'The player said nothing and gently took the bag from her hands.', 1)])],
      done: () => { if (S.rival) S.rival.lead = 0; G.jealous(-6); G.npcRel('kaito', 3); trust(1); grant(['court', 'danno']); },
      reward: { gems: 40, coins: 20 }, fact: 'Kaito and the player faced the knee injury together; the rivalry became a friendship.' })
  ];

  G.RANDOM_EVENTS.push(...fest, ...council, ...knee);
})();
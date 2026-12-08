// js/arc.js: story chapters (romcom arcs), trust meter, the "Crossed Wires" misunderstanding, slow feature unlocks
// Load AFTER js/content.js and BEFORE js/panel.js
(() => {
  const { S, clamp } = G, L = () => G.settings.lang, t = (...a) => G.t(...a);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const T = (en, ja) => ({ en, ja });
  const C = (at, en, ja, options) => ({ at, ask: T(en, ja), options });
  const O = (vibe, en, ja, note, delta = 1, x = {}) => ({ en, ja, note, delta, xp: { [vibe]: 3 }, ...x });
  const dyn = (o, k, fn) => Object.defineProperty(o, k, { get: fn, enumerable: true, configurable: true }); // value read when the option is picked
  const EV = o => ({ rep: false, force: true, arc: true, at: 'turn', reward: { gems: 5, coins: 5 }, ...o });

  // ---------- state ----------
  S.ch ??= 0; S.chDay ??= 0; S.trust ??= 5; S.unl ||= {}; S.arcF ||= {};
  if (!S.arcInit) { S.arcInit = 1; if (S.day > 4 || S.affection >= 4) S.unl.phone = 1; }   // old saves keep texting
  const F = k => !!S.arcF[k];
  const have = id => S.eventsDone.includes(id);
  const since = (k, n = 1) => S.arcF[k] != null && S.day >= S.arcF[k] + n;
  const next = id => have(id) && S.day > S.evtLast[id];                       // the day after an event
  const npcHere = id => G.where(id) === S.loc;
  const qs = id => (S.quests[id] ||= { stage: -1, day: 0 });
  G.setTrust = v => { S.trust = clamp(Math.round((Number(v) || 0) * 10) / 10, 0, 10); G.save(); G.sideRefresh?.(); };
  G.addTrust = n => G.setTrust((Number(S.trust) || 0) + n);
  S.trust = clamp(Number(S.trust) || 0, 0, 10);   // repairs saves that already overflowed (the 25/10)
  const tr = G.addTrust;
  const leads = () => ['l_mika', 'l_slip', 'l_ren', 'l_haruki'].filter(F).length;
  G.has = k => !!S.unl[k];

  Object.assign(G.STR.en, {
    arc_open: n => `New chapter: ${n}`, arc_clear: n => `Chapter cleared: ${n}  +30 gems`, arc_unlock: n => `Unlocked: ${n}`,
    arc_need: 'Needs', arc_next: 'Next chapter', arc_done: 'Season 1 cleared. More story soon!', arc_trust: 'Trust',
    arc_cold: 'Yui will not even look at you right now. Fix things first.', arc_cold_gift: 'She would not take it right now.',
    arc_rooftop: 'Not yet. Clear the story chapters first.', arc_fail: 'It did not land. She walks off into the rain...',
    unl_phone: 'Text Yui at night', unl_walkhome: 'Walk Yui home after school', unl_stayover: "Stay over at Yui's place", unl_confession: 'Rooftop confession',
    night_stay: "Ask to stay over at Yui's", after_walk: 'Walk Yui home', next_strayed: 'Head to school',
    drift_toast: 'The bell rang without you. Morning classes skipped.', map_early: 'Class starts at 08:30. If you are still out by then, you will skip it.',
    loc_yui_home: "Yui's house"
  });
  Object.assign(G.STR.ja, {
    arc_open: n => `新章: ${n}`, arc_clear: n => `章クリア: ${n}  ジェム+30`, arc_unlock: n => `解放: ${n}`,
    arc_need: '条件', arc_next: '次の章', arc_done: 'シーズン1クリア！続きはお楽しみに', arc_trust: '信頼',
    arc_cold: 'ユイは今、あなたの顔も見てくれない。まずは誤解を解こう。', arc_cold_gift: '今は受け取ってくれない。',
    arc_rooftop: 'まだ早い。先にストーリーの章をクリアしよう。', arc_fail: '届かなかった…彼女は雨の中へ歩き去った。',
    unl_phone: '夜にユイへメッセージ', unl_walkhome: '放課後にユイと一緒に帰る', unl_stayover: 'ユイの家に泊まる', unl_confession: '屋上の告白',
    night_stay: 'ユイの家に泊めてもらう', after_walk: 'ユイと一緒に帰る', next_strayed: '学校へ向かう',
    drift_toast: 'ベルはあなた抜きで鳴った。午前の授業はサボり扱いに。', map_early: '授業は8:30から。それまでに戻らないとサボりになるよ。',
    loc_yui_home: 'ユイの家'
  });

  // ---------- chapters ----------
  const goal = (en, ja, test, hEn, hJa, p) => ({ en, ja, test, hint: T(hEn, hJa), p });
  G.CHAPTERS = [
    { id: 'partners', title: T('Ch.1 · Assigned Seats', '第1章 くじ引きの席'), need: T('Affection 2+, Day 3+', '好感度2以上・3日目以降'),
      gate: () => S.affection >= 2 && S.day >= 3, unlock: ['phone'], goals: [
        goal('Get paired with Yui for a class project', 'ユイと課題のペアになる', () => have('arc_proj1'), 'Keep going to class. The teacher will draw names soon.', '授業に出ていれば、先生がそのうちくじを引く。'),
        goal('Work on the project at the library', '図書室で課題を進める', () => have('arc_proj2'), 'The day after, Yui drags you to the library after school.', '翌日の放課後、ユイが図書室へ引っ張っていく。'),
        goal('Present it to the class', 'クラスで発表する', () => have('arc_proj3'), 'Presentation is the morning after the library.', '発表は図書室の翌朝。')] },
    { id: 'cast', title: T('Ch.2 · Everyone Has Opinions', '第2章 みんな一言ある'), need: T('Affection 4+, a day after Ch.1', '好感度4以上・第1章の翌日以降'),
      gate: () => S.affection >= 4 && S.day > S.chDay, unlock: ['walkhome'], goals: [
        goal('Meet Haruki, your loud childhood friend', '騒がしい幼なじみ、ハルキに会う', () => have('haruki_intro'), 'She barges in on a school morning or at lunch.', '登校中や昼休みに突然やってくる。'),
        goal('Meet Mika at Cafe Komorebi', 'カフェ木漏れ日でミカに会う', () => !!S.met.mika, 'Open the map after school (the cafe opens at 10:00).', '放課後に地図を開こう（カフェは10時から）。'),
        goal('Run into Ren at the park after school', '放課後の公園でレンに会う', () => !!S.met.ren, 'Ren hangs out at the park on weekday evenings.', '平日の夕方、レンは公園にいる。')] },
    { id: 'wires', title: T('Ch.3 · Crossed Wires', '第3章 すれ違い'), need: T("Affection 8+, two days after Ch.2 (not on Haruki's route)", '好感度8以上・第2章の2日後以降（ハルキルート以外）'),
      gate: () => S.affection >= 8 && S.day >= S.chDay + 2 && S.route !== 'haruki', unlock: ['stayover'], goals: [
        goal('Find out why Yui is ignoring you', 'ユイに無視される理由を知る', () => have('arc_bet'), 'Keep going to school. Something is about to happen at lunch.', '学校に通い続けよう。昼休みに何かが起こる。'),
        goal('Gather proof and allies', '証拠と味方を集める', () => leads() >= 2, 'Ask around: Mika (cafe), Haruka (library). Ren and Haruki will find you at school.', 'ミカ（カフェ）やハルカ（図書室）に聞こう。レンとハルキは学校で向こうから来る。', () => [Math.min(2, leads()), 2]),
        goal('Learn where Yui goes to be alone', 'ユイが一人になる場所を知る', () => F('l_tip'), 'Granny Sato on the shopping street hears everything.', '商店街のサトウばあちゃんは何でも知っている。'),
        goal('Win back her trust at the park at sunset', '夕暮れの公園で信頼を取り戻す', () => F('trust_restored'), 'Go to the park after school at sunset (if it fails, try again tomorrow).', '夕方、放課後に公園へ（失敗したら翌日もう一度）。'),
        goal('Have a normal day with Yui again', 'ユイとまた普通の一日を過ごす', () => have('arc_after'), 'Go to school the next morning.', '翌朝、学校へ行こう。')] },
    { id: 'open', title: T('Ch.4 · Open Doors', '第4章 開かれた扉'), need: T('Chapter 3 cleared', '第3章クリア後'),
      gate: () => S.day > S.chDay, unlock: ['confession'], goals: [
        goal("Stay over at Yui's place", 'ユイの家に泊まる', () => !!S.arcF.stayed, 'Night menu → "Ask to stay over" (needs affection 10+, trust 6+).', '夜のメニューの「泊めてもらう」（好感度10以上・信頼6以上）。'),
        goal('Throw Yui a surprise birthday', 'ユイにサプライズ誕生日を開く', () => qs('bday').stage >= 3, 'It starts when Yui lets her birthday slip at school.', '学校でユイが誕生日をうっかり口にしたら始まる。')] }
  ];
  G.chapterOpen = () => { const c = G.CHAPTERS[S.ch]; return !!c && (!c.gate || c.gate()); };
  const inCh = k => () => S.ch === k && G.chapterOpen();
  const live = k => S.ch > k || (S.ch === k && G.chapterOpen());

  const unlock = k => { if (S.unl[k]) return; S.unl[k] = 1; G.save(); setTimeout(() => G.toast(t('arc_unlock', t('unl_' + k)), 3600), 1800); };
  function clear(c) {
    S.ch++; S.chDay = S.day; S.gems += 30; (c.unlock || []).forEach(unlock);
    G.addFact(`Story chapter cleared: ${c.title.en}.`);
    G.toast(t('arc_clear', c.title[L()]), 3600); G.sfx('sparkle'); G.petalBurst(30); G.save(); G.renderState(); G.sideRefresh?.();
  }
  function check() {
    if (S.eventRun) return;
    if (S.arcF.cold) S.dailyAsked = S.day;                                   // no cheerful daily question mid cold-war
    const c = G.CHAPTERS[S.ch]; if (!c || !G.chapterOpen()) return;
    if (S.arcShown !== S.ch) { S.arcShown = S.ch; G.toast(t('arc_open', c.title[L()]), 3600); G.sfx('chime'); G.save(); }
    if (c.goals.every(g => g.test())) clear(c);
  }
  G.on('scene', check);

  const hintNow = () => { const c = G.CHAPTERS[S.ch]; if (!c || !G.chapterOpen()) return ''; const g = c.goals.find(x => !x.test()); return g ? g.hint[L()] : ''; };
  const qh0 = G.questHint;
  G.questHint = () => (S.arcF.cold ? hintNow() : ((qh0 && qh0()) || hintNow()));
  G.arcPanel = () => {
    const c = G.CHAPTERS[S.ch];
    if (!c) return `<div class="tag">${esc(t('arc_done'))}</div>`;
    if (!G.chapterOpen()) return `<div class="quest"><b>📖 ${esc(t('arc_next'))}: ${esc(c.title[L()])}</b><div class="sm">${esc(t('arc_need'))}: ${esc(c.need[L()])}</div></div>`;
    const rows = c.goals.map(g => { const ok = g.test(), p = !ok && g.p ? g.p() : null; return `<div class="goal${ok ? ' ok' : ''}">${ok ? '✓' : '☐'} ${esc(g[L()])}${p ? ` (${p[0]}/${p[1]})` : ''}</div>`; }).join('');
    const h = hintNow();
    return `<div class="quest"><b>📖 ${esc(c.title[L()])}</b>${rows}${h ? `<div class="sm">💡 ${esc(h)}</div>` : ''}</div>`;
  };
  G.trustHtml = () => {
    if (!(S.ch >= 2 || S.arcF.cold)) return '';
    const v = clamp(Math.round(Number(S.trust) || 0), 0, 10);
    return `<div class="kv"><b>🤝 ${esc(t('arc_trust'))}</b><span>${v}/10</span></div><div class="sbar teal"><i style="width:${v * 10}%"></i></div>`;
  };

  // ---------- gate the older content behind chapters / the cold war ----------
  const R = G.RANDOM_EVENTS;
  const LIVE = { haruki_intro: 1, rival_intro: 1, q_charm_offer: 1, q_arcade_offer: 1, q_books_offer: 1, q_mochi_offer: 3, q_bday_slip: 3 };
  R.forEach(e => {
    const w = e.when, lock = LIVE[e.id], block = !e.arc && (e.yui !== false || e.phone || e.id === 'haruki_fork'), ph = !!e.phone;
    if (lock == null && !block && !ph) return;
    e.when = () => (lock == null || live(lock)) && !(block && S.arcF.cold) && (!ph || G.has('phone')) && (!w || w());
  });
  const addAff0 = G.addAff; G.addAff = (d, o) => addAff0(S.arcF.cold && !S.talk && d > 0 ? 0 : d, o);   // no grinding affection while she is hurt
  const ag0 = G.agenda; if (ag0) G.agenda = () => (S.arcF.cold ? '' : ag0());
  const sne = G.startNextEvent;
  G.startNextEvent = () => {
    if (S.arcF.cold) return G.toast(t('arc_cold'));
    const ev = G.nextEvent();
    if (ev && ev.id === 'rooftop' && S.route !== 'haruki' && S.ch < 4) return G.toast(t('arc_rooftop'));
    return sne();
  };

  // ---------- trust shapes how she talks ----------
  const proofList = () => [F('l_slip') && `Haruka's recovered bet slip (the real stake was ramen, nothing about Yui)`, F('l_ren') && `Ren's public apology`, F('l_haruki') && `Haruki's testimony`, F('l_mika') && `Mika's advice`].filter(Boolean).join('; ') || 'nothing but their own word';
  const TB = [
    `Wounded and guarded: no teasing, short sharp answers, avoids eye contact.`,
    `Normal tsundere: sharp tongue, flustered denials, small slips of warmth.`,
    `Noticeably softer: fewer insults, openly caring more often, uses the player's name now and then, still blushes and denies.`,
    `Deep trust: opens up about her own worries, asks for comfort in her own roundabout way, her insults are clearly affectionate.`];
  const pe0 = G.promptExtra;
  G.promptExtra = c => {
    let out = pe0 ? pe0(c) : '';
    if (S.talk) {
      if (S.arcF.cold) out += `\nGOSSIP: Yui and the player are in a falling-out after Ren's loud dare in class. This character only knows rumours; they react in their own style and may nudge the player, but never solve it for them.`;
    } else {
      out += `\nTRUST: ${S.trust}/10. ${TB[S.trust < 3 ? 0 : S.trust < 6 ? 1 : S.trust < 9 ? 2 : 3]}`;
      if (S.arcF.cold) out += `\nCOLD WAR (overrides her usual teasing): Yui believes the player treated her like a joke or a punishment after she overheard Ren's loud dare in class. She is hurt, proud and shut down: clipped answers, no eye contact, ignores teasing, refuses gifts, does not accept a plain "sorry". She still notices small sincere gestures and visibly wavers, but does not forgive yet and never explains everything until a proper confrontation. Proof the player has so far: ${proofList()}. Her affection does not rise during this arc.`;
    }
    if (S.arcF.stayDay === S.day && ['wake', 'wwake'].includes(G.story.slot().id)) out += `\nOVERRIDE: the player slept over at Yui's house last night. Yui IS present this morning, in her own home.`;
    return out;
  };

  // ---------- climax helpers ----------
  const mend = trust => { S.arcF.cold = false; S.arcF.trust_restored = S.day; delete S.arcF.retry; S.trust = trust; S.gems += 40; S.coins += 30; G.jealous(-10); G.save(); G.renderState(); G.sideRefresh?.(); };
  const climaxFx = res => { if (!res || res.tier === 'corny') { S.arcF.retry = S.day; S.trust = 2; G.toast(t('arc_fail'), 3000); } else mend(res.tier === 'great' ? 9 : 7); };
  const proofBonus = () => Math.min(.35, leads() * .09 + (F('l_tip') ? .04 : 0) - (S.arcF.pushy ? .05 : 0));
  const CL = (vibe, en, ja, note, stat, base, extra = () => 0) => {
    const o = O(vibe, en, ja, note, 0, { stat, fx: climaxFx });
    o.base = base;                                              // plain number, read when the option is picked
    dyn(o, 'bonus', () => proofBonus() + extra());              // evidence + situational bonus, read at pick time
    return o;
  };

  // ---------- Ch.1: the class project ----------
  const EVENTS = [
    EV({ id: 'arc_proj1', at: ['start', 'turn'], slots: ['am', 'pm'], we: false, when: inCh(0), title: T('Assigned Seats', '席替えと課題'),
      setup: `The teacher announces a three-day group project about the town's old festival and pairs the player with Yui by drawing names from a jar. Yui objects loudly and, when overruled, sits down stiffly and slides her chair one centimetre away. Secretly she is relieved: a partner who might actually pull their weight.`,
      beats: ['Yui lays down ground rules in a clipped list: no slacking, no jokes, no touching her notes.', 'The bell rings. She says they will start after school at the library, and only because the teacher said so.'],
      choices: [C(0, 'Yui stares at the jar like it betrayed her.', 'ユイはくじの瓶を裏切り者のように睨んでいる。', [
        O('chill', 'Promise to pull your weight', 'ちゃんと頑張ると約束する', 'The player calmly promised to pull their weight.', 1),
        O('playful', '"Lucky me, I got the smart one."', '「頭のいい子と組めてラッキー」', 'The player joked that they got the smart one.', 1, { stat: 'charm' }),
        O('nonchalant', 'Shrug and open your notebook', '肩をすくめてノートを開く', 'The player shrugged and opened their notebook.', 0)])],
      fact: 'The teacher paired the player with Yui for a three-day group project.' }),
    EV({ id: 'arc_proj2', at: ['start', 'turn'], slots: ['after'], we: false, loc: 'library', cost: 50, when: () => inCh(0)() && next('arc_proj1'), title: T('Library Partners', '図書室の二人'),
      setup: `After school Yui marches the player to the library, claims the best table and buries it in old festival records. She leads: assigns tasks, corrects the player's handwriting, and goes quiet when the player says something she did not expect. Mood: stiff but warming up.`,
      beats: ['They find an old photo of the festival; Yui stares at it a beat too long before hiding it in the pile.', 'Closing time. She pretends the project is the only reason she stayed this late.'],
      choices: [C(0, 'A mountain of old festival records.', '古い祭りの記録が山積みだ。', [
        O('chill', 'Split the stack evenly', '資料を半分ずつ分ける', 'The player split the stack evenly with Yui.', 1),
        O('nonchalant', 'Dig out the dusty photo archive', '埃まみれの写真アーカイブを探す', 'The player dug out a dusty photo archive.', 1, { stat: 'wit' }),
        O('playful', 'Draw a mascot on the poster draft', 'ポスター案にマスコットを描く', 'The player drew a mascot on the poster draft.', 1, { stat: 'craft' })])] }),
    EV({ id: 'arc_proj3', at: 'start', slots: ['am'], we: false, when: () => inCh(0)() && next('arc_proj2'), title: T('Presentation Day', '発表の日'),
      setup: `Presentation day. Yui freezes at the front of the class (stage fright she would never admit). The player has seconds to cover. Afterwards she is quietly grateful and, to coordinate the next group task, scribbles her number on a sticky note: "for project purposes ONLY".`,
      beats: ['The class waits. Yui grips her notes so hard the paper crumples.', 'Back at their desks she slides the sticky note across without looking at the player.'],
      choices: [C(0, 'Yui is not breathing. Thirty faces wait.', 'ユイは息をしていない。三十人の視線が待っている。', [
        O('chill', 'Step up beside her and start for her', '隣に立って代わりに話し始める', 'The player stepped up beside Yui and started the presentation for her.', 2),
        O('playful', 'Make a joke to loosen the room', '冗談で空気を和らげる', 'The player made a joke to loosen the room.', 1, { stat: 'charm' }),
        O('nonchalant', 'Quietly hand her the notes and nod', '黙ってメモを渡してうなずく', 'The player quietly handed her the notes and nodded.', 1)])],
      fact: 'Yui froze while presenting; the player covered, and she gave them her number.' }),

    // ---------- Ch.3: Crossed Wires ----------
    EV({ id: 'arc_bet', at: ['start', 'turn'], slots: ['lunch', 'pm'], we: false, npc: 'ren', loc: 'classroom', reward: { gems: 0, coins: 0 }, when: () => inCh(2)() && !!S.met.ren, title: T('A Loud Bet', '大声の賭け'),
      setup: `At lunch Ren climbs onto a desk and shouts across the whole classroom: he bets he can beat the player's arcade high score by Friday, and the LOSER has to ask "the ice queen" (Yui) to the festival in front of everyone, as a punishment, hahaha. The class howls. Yui sits at her desk within earshot, and only catches that half: she goes very still. Show Yui ONLY in narration, never in <s>. Ren speaks in <s>.`,
      beats: ['Ren keeps riffing for cheering classmates; in the corner of your eye Yui snaps her book shut.', 'The door clicks. Ren finally notices the empty seat and the unopened bento. "...Oh no. Was that her?"'],
      choices: [C(0, 'Ren points across the room: "Well? You in?"', 'レンが教室の向こうから指さす。「どうする？乗る？」', [
        O('chill', 'Refuse: "I am not making her a punishment."', '断る。「彼女を罰ゲームにしたくない」', 'The player firmly refused the dare.', 0, { fx: () => { S.arcF.bet_owned = 0; } }),
        O('playful', 'Laugh and shake on it', '笑って握手してしまう', 'The player laughed and shook on the dare without thinking.', 0, { fx: () => { S.arcF.bet_owned = 1; } }),
        O('nonchalant', 'Wave it off, say nothing', '手を振って流す', 'The player waved it off without answering.', 0, { fx: () => { S.arcF.bet_owned = 0; } })])],
      done: () => { S.arcF.cold = true; S.arcF.start = S.day; S.trust = 1; },
      fact: 'Ren loudly dared the player to ask Yui out as a punishment; Yui overheard half of it and walked out.' }),
    EV({ id: 'arc_cold1', at: 'start', slots: ['commute'], we: false, reward: { gems: 0, coins: 0 }, when: () => F('cold') && since('start', 1), title: T('The Silent Treatment', '無視される朝'),
      setup: `Yui walks to school ahead of the player and speeds up when she hears them. When caught she gives one-word answers and will not explain beyond "you know what you said". She is hurt, not furious: her voice cracks once. Never let her explain the dare fully; she shuts down.`,
      beats: ['Yui walks faster, then stops abruptly at the crossing without turning around.', 'The light turns green. She crosses without looking back.'],
      choices: [C(0, 'She will not turn around.', '彼女は振り向こうとしない。', [
        O('chill', 'Ask what is wrong, gently', 'そっと理由を尋ねる', 'The player gently asked what was wrong.', 0),
        O('playful', 'Joke to lighten it', '冗談で和ませようとする', 'The player tried to lighten the mood with a joke, which landed badly.', 0, { fx: () => { S.arcF.pushy = 1; tr(-1); } }),
        O('nonchalant', 'Give her space: "I am here when you want to talk."', '距離を置く。「話したくなったらいつでも」', 'The player gave her space and said they would be there when she wanted to talk.', 0, { fx: () => tr(1) })])] }),
    EV({ id: 'arc_l_mika', at: 'arrive', where: 'cafe', npc: 'mika', yui: false, when: () => F('cold') && since('start', 1) && npcHere('mika'), title: T('Mika Notices', 'ミカは気づいていた'),
      setup: `Yui has not come to the cafe for days and Mika noticed instantly. She slides a drink over and asks what happened, big-sister direct. She listens to the whole story, then gives practical advice: do not chase Yui and do not explain to a closed door; gather the people who were actually there and let them speak; be patient.`,
      beats: ['Mika wipes the same spot on the counter, nodding, and asks one sharp question about exactly what was said.', 'She lists who could back the player up, and warns them not to turn the apology into a performance.'],
      choices: [C(0, 'Mika leans on the counter. "Start from the beginning, kiddo."', 'ミカがカウンターにもたれる。「最初から話してごらん」', [
        O('chill', 'Tell her everything honestly', '正直に全部話す', 'The player told Mika everything honestly.', 0),
        O('playful', 'Pretend it is "a friend\'s" problem', '「友達の話」ということにする', 'The player pretended it was a friend\'s problem; Mika saw through it instantly.', 0),
        O('nonchalant', 'Drink in silence until she asks', '黙って飲んで、聞かれるのを待つ', 'The player drank in silence until Mika asked.', 0)])],
      done: () => { S.arcF.l_mika = true; } }),
    EV({ id: 'arc_l_slip', at: 'arrive', where: 'library', npc: 'haruka', yui: false, cost: 70, when: () => F('cold') && since('start', 2) && npcHere('haruka'), title: T('The Lost-and-Found Slip', '落とし物の紙切れ'),
      setup: `Haruka, calm as ever, has noticed the rumour and the empty seat beside the player. She produces a crumpled slip from the council lost-and-found, found behind the arcade poster stand: a bet in Ren's handwriting, signed by Ren and the player. The real terms: "Loser buys ramen." Nothing about Yui. She lends it on one condition: an hour of council paperwork.`,
      beats: ['Haruka lays the slip on the table and straightens it with two fingers, as if it were a legal document.', 'She says she dislikes seeing a misunderstanding left to rot, and slides over a stack of forms.'],
      choices: [C(0, 'Haruka folds her hands. "One hour. Deal?"', 'ハルカが手を組む。「一時間。どう？」', [
        O('chill', 'Accept and do the paperwork', '引き受けて書類を片づける', 'The player accepted and did an hour of paperwork.', 0),
        O('nonchalant', 'Say you will owe her one', '貸し一つ、と言う', 'The player said they would owe her one.', 0),
        O('playful', 'Salute: "Yes, Madam President."', '敬礼して「了解、会長」', 'The player saluted and said yes, madam president.', 0)])],
      done: () => { S.arcF.l_slip = true; } }),
    EV({ id: 'arc_l_ren', at: ['start', 'turn'], slots: ['lunch'], we: false, npc: 'ren', loc: 'classroom', when: () => F('cold') && since('start', 3), title: T("Ren's Apology Tour", 'レンの謝罪行脚'),
      setup: `Ren has been quiet and weirdly serious for days. At lunch he drags the player aside, admits the "ice queen" dare was a joke he invented for the crowd (the real stake was ramen) and that he saw Yui's face when she left. He insists on apologising to the whole class and wants the player there for support. Ren is loud even when guilty. Yui sits at her desk within earshot, pretending to read; show her only in narration.`,
      beats: ['Ren climbs onto a chair and delivers a spectacularly sincere, spectacularly embarrassing apology; the class goes quiet.', 'Yui does not look up, but her page has not turned in five minutes and her ears are red.'],
      choices: [C(0, 'Ren swallows and holds out a crumpled speech.', 'レンは唾を飲み込み、しわくちゃの原稿を差し出す。', [
        O('chill', 'Coach him to say it plainly', '飾らず言うようコーチする', 'The player coached Ren to apologise plainly and sincerely.', 0, { fx: () => tr(1) }),
        O('playful', 'Let him go full dramatic', '思いきりドラマチックにやらせる', 'The player let Ren go full dramatic; the class loved it and Yui visibly cringed.', 0),
        O('nonchalant', 'Stand beside him and say nothing', '黙って隣に立つ', 'The player stood silently beside Ren while he apologised.', 0, { fx: () => tr(1) })])],
      done: () => { S.arcF.l_ren = true; } }),

    EV({ id: 'arc_l_haruki', at: ['start', 'turn'], slots: ['lunch', 'pm'], we: false, npc: 'haruki', when: () => F('cold') && since('start', 2) && !!S.flags.haruki_met, title: T("Haruki's Testimony", 'ハルキの証言'),
      setup: `Haruki flops onto the player's desk and admits she already cornered Yui at the vending machines to say the dare was a dumb joke. Yui only said "of course YOU would say that" and walked off: Haruki is the last person Yui will believe on this, and Haruki knows it and feels bad. She offers to testify again, loudly, or to stay out of it. Haruki talks in <s>. Voice Yui in narration only, never in <s>.`,
      beats: ['Haruki acts out the vending-machine scene with voices, then drops the act and admits it stung.', 'She flicks the player on the forehead: whatever they choose, the last step has to be theirs.'],
      choices: [C(0, 'Haruki props her chin on her fist. "So? Backup or hands off?"', 'ハルキが頬杖をつく。「で、助太刀？それとも手出し無用？」', [
        O('chill', 'Thank her, but say you need to do this yourself', 'お礼を言って、自分でやると伝える', 'The player thanked Haruki but said they needed to fix this themselves.', 0, { fx: () => { tr(1); G.jealous(-1); } }),
        O('playful', 'Let her announce the truth to the whole class', 'クラス全員に真実を叫んでもらう', 'The player let Haruki announce the truth to the whole class at full volume.', 0, { fx: () => { tr(-1); G.jealous(1.5); } }),
        O('nonchalant', 'Ask her to repeat exactly what Yui said', 'ユイの言葉を一言一句教えてもらう', 'The player asked Haruki to repeat word for word what Yui had said.', 0, { fx: () => G.addFact('Yui told Haruki she only wanted one honest word from the player.') })])],
      done: () => { S.arcF.l_haruki = true; } }),

    EV({ id: 'arc_l_tip', at: 'arrive', where: 'shopping', npc: 'sato', yui: false, when: () => F('cold') && since('start', 2) && npcHere('sato'), title: T("Granny Sato's Weather Report", 'サトウばあちゃんの天気予報'),
      setup: `Granny Sato pretends to be busy rearranging taiyaki, then announces, to nobody in particular, that she walks past the park at dusk every day and that a certain girl in a school uniform has sat on the old swing until the lamps come on all week, not eating anything. She will say it exactly once and deny it afterwards.`,
      beats: ['Sato keeps stacking taiyaki, a sentence at a time, never looking at the player.', 'She wraps a taiyaki "by mistake" and pushes it across the counter.'],
      choices: [C(0, 'Sato still has not looked at you.', 'サトウばあちゃんはまだこちらを見ない。', [
        O('chill', 'Say thank you and buy the taiyaki (15 coins)', 'お礼を言ってたい焼きを買う（15コイン）', 'The player thanked Granny Sato and bought the taiyaki.', 0, { coins: -15, fx: () => tr(1) }),
        O('grit', 'Carry her crates before leaving', '帰る前に木箱を運ぶ', 'The player carried Granny Sato’s crates before leaving.', 0, { min: 30 }),
        O('playful', 'Tell her she is the best detective in town', '「町一番の名探偵だね」と言う', 'The player told Granny Sato she was the best detective in town.', 0, { stat: 'charm' })])],
      done: () => { S.arcF.l_tip = true; } }),

    // ----- climax: needs 2+ leads and Sato's tip. If it fails, trust drops to 2 and the same scene reruns the next day. -----
    EV({ id: 'arc_climax', rep: true, cd: 1, at: 'arrive', where: 'park', slots: ['after'], we: false, loc: 'park', time: 1065, weather: 'rain', reward: { gems: 0, coins: 0 },
      when: () => F('cold') && leads() >= 2 && F('l_tip') && (!S.arcF.retry || S.day > S.arcF.retry), title: T('Rain on the Swing', '雨のブランコ'),
      setup: () => `Rain at dusk. Yui sits alone on the old swing under a cheap clear umbrella, exactly where Granny Sato said she would be, pretending not to see the player. This is the CLIMAX of the falling-out. What the player has gathered: ${proofList()}. Yui is hurt, proud and soaked at the edges; let her finally say out loud what she heard and how it felt to be treated like a punishment, and let the proof land one piece at a time. Raw but wholesome: no insult-fest, a shy forgiveness at most. The OUTCOME is decided by the game: follow it exactly.`,
      beats: ['Yui finally says what she heard and how it felt, voice breaking, rain drumming on the umbrella.', 'The player lays out what they know. She waits, arms wrapped around herself, for the last word.'],
      choices: [C(1, 'Rain drums on her umbrella. She has not told you to leave.', '雨が傘を叩く。彼女は「帰れ」とは言わない。', [
        CL('chill', 'Tell her the truth, all of it', '全部、正直に話す', 'The player told Yui the whole truth about the bet, including their own part in it.', 'charm', .18, () => (S.arcF.bet_owned ? .08 : 0)),
        CL('nonchalant', 'Hold out the slip: "Read it. Then decide."', '紙切れを差し出す。「読んで、それから決めて」', 'The player held out the lost-and-found slip and asked her to read it, then decide.', 'wit', .2, () => (F('l_slip') ? .1 : -.1)),
        CL('playful', 'Shout over the rain that you are an idiot', '雨に負けない声で「自分はバカだ」と叫ぶ', 'The player shouted over the rain that they were an idiot and that she was never a punishment, she was the point.', 'grit', .12, () => (F('l_haruki') ? .08 : 0))])],
      fact: 'The player went to the park in the rain to talk to Yui after the misunderstanding.' }),

    EV({ id: 'arc_after', at: 'start', slots: ['commute'], we: false, reward: { gems: 10, coins: 10 }, when: () => inCh(2)() && F('trust_restored') && S.day > S.arcF.trust_restored, title: T('Back to Normal (Almost)', '元通り（ほとんど）'),
      setup: () => `The morning after the rain. Yui waits at the crossing instead of walking ahead, holding two cans of strawberry milk and claiming one is a "misprint". She is a little embarrassed and a little softer, and tries to act normal: the insults are back, but gentler. Trust is now ${S.trust}/10. Somewhere in the chat she mentions that her family keeps a spare futon in the guest room, "if you ever miss the last train or something, not that I am inviting you", then looks away.`,
      beats: ['Yui hands over a milk without eye contact and, for once, walks at the player\'s pace.', 'At the gate she blurts the futon line, then bolts inside before the player can answer.'],
      choices: [C(0, 'She holds out a strawberry milk without looking at you.', '彼女は目を合わせずにいちごミルクを差し出す。', [
        O('chill', 'Take it and say thank you', '受け取ってお礼を言う', 'The player took the milk and thanked her warmly.', 1),
        O('playful', '"Is this a peace offering?"', '「仲直りの印？」', 'The player teased her by asking if the milk was a peace offering.', 1, { stat: 'wit' }),
        O('nonchalant', 'Take it and say nothing, just smile', '黙って受け取り、微笑む', 'The player took the milk and just smiled.', 1)])],
      done: () => { S.arcF.after = S.day; },
      fact: 'After the misunderstanding was cleared up, Yui mentioned a spare futon at her place.' }),

    // ----- Ch.4: stay over at Yui's. Only started from the night menu, so at:[] keeps the random scheduler away. -----
    EV({ id: 'arc_stay', rep: true, at: [], loc: 'yui_home', time: 1350, title: T('A Spare Futon', '予備のお布団'),
      setup: () => `The player asks to stay over (the last train is long gone). Yui grumbles that it is a terrible idea and then opens the door anyway. Trust ${S.trust}/10: ${S.trust >= 8 ? 'she is visibly softer than usual and keeps forgetting to be harsh' : 'she is guarded but trying'}. She lays a spare futon on her bedroom floor with a dozen strict rules (an invisible line down the room, no peeking, lights out at 22:30). Her older brother Daichi leers from the hallway: voice him in narration only. In the dark she asks small honest questions she would never ask in daylight. Wholesome: separate futons, talking, a held hand at most.`,
      beats: ['Yui recites her rules while Daichi hovers in the hallway with a smug grin.', 'Lights out. In the dark she asks a small, honest question she would never ask in daylight.'],
      choices: [C(1, 'The ceiling is dark. Her futon is thirty centimetres away.', '天井は暗い。彼女のお布団は三十センチ先。', [
        O('chill', 'Answer her question honestly', '正直に答える', 'The player answered her late-night question honestly.', 2),
        O('playful', 'Tease her about the invisible line', '見えない線のことをからかう', 'The player teased her about the invisible line down the middle of the room.', 1, { stat: 'charm' }),
        O('nonchalant', 'Say nothing, just listen to her breathe', '黙って彼女の寝息を聞く', 'The player stayed quiet and just listened.', 1)])],
      done: () => { S.arcF.stayed = S.day; const er = S.eventRun; if (er && er.saved) er.saved.loc = 'yui_home'; },   // you stay at her place afterwards
      fact: "The player stayed over at Yui's place on a spare futon." })
  ];
  R.push(...EVENTS);

  // ---------- night / after-school menu locks ----------
  Object.assign(G.STR.en, { arc_cold_short: 'She is not talking to you', arc_stay_cd: 'Not again so soon' });
  Object.assign(G.STR.ja, { arc_cold_short: '口をきいてくれない', arc_stay_cd: '続けては頼めない' });
  G.optLock = o => {
    if (S.arcF.cold && (o.act === 'walk' || o.act === 'stay')) return t('arc_cold_short');
    if (o.act !== 'stay') return '';
    if (S.affection < 10) return t('locked_aff', 10);
    if (S.trust < 6) return `${t('arc_trust')} 6+`;
    if (S.evtLast.arc_stay && S.day - S.evtLast.arc_stay < 3) return t('arc_stay_cd');
    return '';
  };
  G.stayOver = () => G.startEvent(R.find(e => e.id === 'arc_stay'));
})();
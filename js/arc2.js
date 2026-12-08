// js/arc2.js: Season 2 · Ch.5 Salt & Sunscreen, Ch.6 Lanterns, Ch.7 Typhoon Night
// Load AFTER js/audio2.js and BEFORE js/panel.js
(() => {
  const { S, clamp } = G, L = () => G.settings.lang, t = (...a) => G.t(...a);
  const T = (en, ja) => ({ en, ja });
  const C = (at, en, ja, options) => ({ at, ask: T(en, ja), options });
  const O = (vibe, en, ja, note, delta = 1, x = {}) => ({ en, ja, note, delta, xp: { [vibe]: 3 }, ...x });
  const EV = o => ({ rep: false, force: true, arc: true, at: 'turn', reward: { gems: 5, coins: 5 }, ...o });
  const goal = (en, ja, test, hEn, hJa) => ({ en, ja, test, hint: T(hEn, hJa) });
  const dyn = (o, k, fn) => Object.defineProperty(o, k, { get: fn, enumerable: true, configurable: true });
  const have = id => S.eventsDone.includes(id), F = k => !!S.arcF[k];
  const next = id => have(id) && S.day > S.evtLast[id];
  const inCh = k => () => S.ch === k && G.chapterOpen();
  const npcHere = id => G.where(id) === S.loc;
  const trust = n => { S.trust = clamp(S.trust + n, 0, 10); G.save(); G.sideRefresh?.(); };
  const chain = id => () => { S.arcF.chain = id; };
  const CHAINED = { at: [] };                       // only started by chain(), never by the scheduler
  const OTHERS = ' Voice everyone except Yui in narration only, never in <s>.';

  Object.assign(G.STR.en, { loc_beach: 'Seaside beach', loc_grave: 'Temple graveyard', loc_gym: 'School gym (shelter)', loc_storeroom: 'Equipment store' });
  Object.assign(G.STR.ja, { loc_beach: '海辺のビーチ', loc_grave: 'お寺の墓地', loc_gym: '体育館（避難所）', loc_storeroom: '体育倉庫' });

  // ---------- pixel scenes for the new places ----------
  G.SCENES ||= {};
  Object.assign(G.SCENES, {
    beach: h => { const { r, disc, sky, cloud, f, p, night } = h;
      sky(0, 96); cloud(30, 16); cloud(130, 30); if (p === 'day' || p === 'sunset') disc(150, p === 'sunset' ? 84 : 26, 11, p === 'sunset' ? '#ffd36e' : '#fff3c4');
      r(0, 96, 200, 28, night ? '#16306b' : '#3aa6e8');
      for (let i = 0; i < 18; i++) r((i * 23 + f * (.4 + (i % 3) * .15)) % 200, 100 + (i % 5) * 5, 6, 1, night ? '#6f86d8' : '#fff');
      r(0, 122, 200, 47, night ? '#8a7f9c' : '#f0d9a8'); r(0, 120, 200, 3, night ? '#c9d2ff' : '#fff');
      r(30, 100, 2, 34, '#8a5a3c'); r(110, 100, 2, 34, '#8a5a3c'); r(32, 104, 78, 10, 'rgba(255,255,255,.55)');
      r(150, 118, 2, 30, '#8a5a3c'); r(138, 112, 26, 7, '#ff55ad'); r(142, 108, 18, 5, '#ff92cf'); },
    grave: h => { const { r, glow, sky, cloud, tree, f, night } = h;
      sky(0, 100); cloud(40, 22); r(0, 100, 200, 69, night ? '#2e4a45' : '#7aa88a'); r(0, 142, 200, 27, '#8d8a96');
      for (let i = 0; i < 5; i++) { const x = 14 + i * 38, y = 92 + (i % 2) * 10; r(x, y, 14, 30, '#b9b9c6'); r(x - 1, y - 2, 16, 3, '#9d9dab'); r(x + 6, y + 8, 2, 12, '#6c6c7a'); }
      r(96, 122, 8, 12, '#d9d9e2'); for (let i = 0; i < 3; i++) { r(97 + i * 3, 112, 1, 10, '#c0402b'); r(97 + i * 3, 109 - ((f / 3 + i * 4) % 14), 1, 2, 'rgba(255,255,255,.7)'); }
      glow(100, 112, 14, '#ffb07a', .12 + .03 * Math.sin(f / 9)); tree(180, 128, 1.2); tree(18, 126, 1); },
    gym: h => { const { r, glow, win, f, night } = h;
      r(0, 0, 200, 169, night ? '#262a44' : '#d8c9a3'); r(0, 118, 200, 51, '#b98a52'); for (let i = 0; i < 8; i++) r(0, 120 + i * 7, 200, 1, '#9c7240');
      win(16, 18, 40, 30); win(144, 18, 40, 30); r(70, 10, 60, 24, '#3a3f66'); r(78, 14, 44, 16, '#cfd6ff');
      for (let i = 0; i < 5; i++) r(14 + i * 36, 128 + (i % 2) * 8, 28, 12, ['#ff9ac8', '#7cc4ff', '#ffd36e', '#8ad69a', '#b39bff'][i]);
      r(94, 98, 12, 4, '#2a1f55'); glow(100, 96, 50, '#ffd36e', .1 + .04 * Math.sin(f / 7)); },
    storeroom: h => { const { r, disc, glow, f } = h;
      r(0, 0, 200, 169, '#2a2635'); r(0, 132, 200, 37, '#3a3446'); r(10, 36, 52, 96, '#4a4256'); for (let i = 0; i < 4; i++) r(12, 44 + i * 22, 48, 3, '#6a6080');
      r(138, 92, 50, 40, '#5a7ec9'); r(142, 78, 42, 14, '#7a9ee9'); [0, 1, 2].forEach(i => disc(76 + i * 14, 124, 6, ['#ff9ac8', '#ffd36e', '#fff'][i]));
      r(92, 10, 16, 3, '#aab4ff'); glow(100, 70, 36, '#ffd36e', .05 + .03 * Math.sin(f / 9)); }
  });

  // ---------- chain runner: starts the next scene of a set-piece a moment after the last one ----------
  let chainTimer = 0;
  G.on('scene', () => {
    const id = S.arcF.chain;
    if (!id || chainTimer || S.eventRun || G.story.busy()) return;
    chainTimer = setTimeout(() => {
      chainTimer = 0;
      if (S.eventRun || G.story.busy()) return;                       // retried on the next scene refresh
      const ev = G.RANDOM_EVENTS.find(e => e.id === id); S.arcF.chain = null; G.save();
      if (ev) G.startEvent(ev);
    }, 1200);
  });

  // events with their own `tiers` / `tierNames` describe roll outcomes themselves (the defaults are Yui reacting to a line)
  const tn0 = G.tierNote;
  G.tierNote = tier => { const ev = G.curEvent(); return ev && ev.tiers ? ev.tiers[tier] : tn0(tier); };
  const cl0 = G.chanceLine;
  G.chanceLine = res => {
    const ev = G.curEvent(); if (!ev || !ev.tierNames) return cl0(res);
    const pc = n => Math.round(n * 100), p = res.parts;
    return t('chance_line', ev.tierNames[res.tier][L()], pc(res.p), pc(p.base), pc(p.game), pc(p.stat), pc(p.bonus));
  };

  // ---------- chapters ----------
  G.CHAPTERS.push(
    { id: 'camp', title: T('Ch.5 · Salt & Sunscreen', '第5章 塩と日焼け止め'), need: T('Affection 12+, two days after Ch.4', '好感度12以上・第4章の2日後以降'),
      gate: () => S.affection >= 12 && S.day >= S.chDay + 2, unlock: [], goals: [
        goal('Sign up for the council summer camp', '生徒会の夏合宿に申し込む', () => have('arc_camp_brief'), 'Keep going to class. Haruka will post the notice.', '授業に出ていれば、ハルカが告知を貼る。'),
        goal('Survive camp day one', '合宿一日目を乗り切る', () => have('arc_camp_day'), 'Camp starts on the next weekend morning.', '合宿は次の休日の朝から。'),
        goal('The night swim', '夜の海', () => have('arc_camp_rip'), 'Continues straight from camp day.', '合宿初日の続きで始まる。'),
        goal('Talk on the sea wall', '防波堤で話す', () => have('arc_camp_wall'), 'Continues straight from the night swim.', '夜の海のすぐ後に続く。')] },
    { id: 'obon', title: T('Ch.6 · Lanterns', '第6章 灯籠'), need: T('Affection 14+, three days after Ch.5', '好感度14以上・第5章の3日後以降'),
      gate: () => S.affection >= 14 && S.day >= S.chDay + 3, unlock: [], goals: [
        goal("Granny Sato's Obon rehearsal", 'サトウばあちゃんの盆踊りの稽古', () => have('arc_obon_prep'), 'Open the map after school and visit the Shopping street.', '放課後に地図を開いて商店街へ。'),
        goal('Find out what Mika is hiding', 'ミカが隠していることを知る', () => have('arc_obon_mika'), 'Visit Cafe Komorebi the next day.', '翌日、カフェ木漏れ日へ。'),
        goal('Obon eve at the shrine', 'お盆の前夜、神社で', () => have('arc_obon_fight'), 'Starts after school, the day after the cafe.', 'カフェの翌日の放課後に始まる。'),
        goal('Float a lantern', '灯籠を流す', () => have('arc_obon_lanterns'), 'Continues straight from the shrine.', '神社のすぐ後に続く。')] },
    { id: 'typhoon', title: T('Ch.7 · Typhoon Night', '第7章 台風の夜'), need: T('Affection 16+, three days after Ch.6', '好感度16以上・第6章の3日後以降'),
      gate: () => S.affection >= 16 && S.day >= S.chDay + 3, unlock: [], goals: [
        goal('Get stranded at school', '学校に足止めされる', () => have('arc_ty_warning'), 'Keep going to afternoon classes.', '午後の授業に出よう。'),
        goal('Survive the blackout', '停電を乗り切る', () => have('arc_ty_dark'), 'Continues straight from the warning.', '警報のすぐ後に続く。'),
        goal('The missing first-year', '行方不明の一年生', () => have('arc_ty_missing'), 'Continues straight from the blackout.', '停電のすぐ後に続く。'),
        goal('Dawn after the storm', '嵐のあとの夜明け', () => have('arc_ty_dawn'), 'Continues straight from the search.', '捜索のすぐ後に続く。')] }
  );

  // =====================================================================  Ch.5  Salt & Sunscreen
  const near = o => dyn(o, 'bonus', () => (F('near_ren') ? .1 : 0));
  const rescue = res => {
    S.arcF.rescue = res ? res.tier : 'flustered'; G.addStatus('stress', 10); G.addStatus('fatigue', 12);
    if (S.arcF.rescue === 'corny' && S.flags.kaito_met) S.arcF.kaito_knee = 1;           // seeds a later Kaito chapter
    G.queueCue({ mus: 'danger', gag: 'crash', word: T('SPLASH!!', 'ザバァッ！') });
  };
  const camp = [
    EV({ id: 'arc_camp_brief', slots: ['am', 'lunch', 'pm'], we: false, when: inCh(4), mus: 'comedy', title: T('The Camp Notice', '合宿のお知らせ'),
      setup: `Haruka (student council president, 18, deadpan) pins up a notice for a three-day summer camp at a seaside lodge, "voluntary" the way taxes are voluntary, and hands out a 14-clause rule sheet (clause 9: no splashing the president). Haruki signs everyone up before anyone can object. Ren is hyped but changes the subject whenever swimming comes up (he is a weak swimmer and ashamed of it). Yui insists she is only going because Haruka asked. Comedy first, with one small seed of unease: Ren laughs a beat too long.${OTHERS}`,
      beats: [`Haruka reads the rules aloud in a perfectly level voice; the class slowly realises she is serious about clause 11 (lights out at 22:00, "sleep is a lifestyle").`, `Haruki drapes herself over the player and Yui, planning the trip. Ren cracks a joke about the ocean that does not quite land and glances at the window.`],
      cues: { 1: { gag: 'dun', word: T('14 RULES!?', '全14条！？') } },
      choices: [C(0, 'Haruka holds out the rule sheet. "Sign here."', 'ハルカがルール表を差し出す。「ここに署名を」', [
        O('chill', 'Sign without reading', '読まずに署名する', 'The player signed without reading; Haruka noted that this was clause 14 in action.'),
        O('playful', 'Try to negotiate clause 9', '第9条の交渉を試みる', 'The player tried to negotiate clause 9 (no splashing the president), which Haruka treated as an act of war.'),
        O('nonchalant', 'Quietly ask Ren if the ocean is okay', '海は平気かとレンにそっと聞く', 'The player quietly asked Ren whether he was fine with the ocean; Ren deflected with a loud joke but his smile slipped for a second.', 1, { fx: () => { S.arcF.ren_seed = 1; } })])],
      done: () => { S.met.haruka = 1; }, fact: 'Haruka invited the group to a three-day council summer camp at the seaside.' }),

    EV({ id: 'arc_camp_day', at: 'start', slots: ['wam'], we: true, yui: false, loc: 'beach', time: 840, when: () => inCh(4)() && next('arc_camp_brief'), mus: 'beach', done: chain('arc_camp_night'),
      title: T('Camp Day One', '合宿一日目'),
      tiers: { great: 'The play lands perfectly: the whole beach cheers, sand flies, and even Yui forgets to look bored for a second.', flustered: 'The play half-works and turns into a laughing scramble.', corny: 'The play backfires spectacularly: the ball takes out the parasol and Yui emerges furious and covered in sand.' },
      tierNames: { great: T('Ace!', 'エース！'), flustered: T('Scramble', 'ドタバタ'), corny: T('Parasol down', 'パラソル崩壊') },
      setup: () => `First afternoon of the council camp on a bright, windy beach. Everyone wears club T-shirts and rash guards: sunburn and sand, nothing more. Haruka runs the schedule like a drill sergeant, Haruki has invented beach-volleyball house rules that favour whoever she is teamed with, Ren is a one-man hype machine who will not go deeper than his knees, and Yui sulks under a parasol ("I do not do sports") until she is dragged into the game. ${S.flags.kaito_met ? 'Kaito drops by as a guest player and is cheerfully outplayed.' : ''} Pure romcom energy.${OTHERS}`,
      beats: [`Volleyball chaos: Haruki's rules change mid-rally, Haruka keeps a scoreboard, and Yui smacks the ball into the player's face by accident and refuses to apologise.`, `Blindfolded watermelon splitting: Ren is spun round and walks straight at the player; Haruki cheers for the wrong person.`, `Evening: everyone is sunburnt in absurd stripes. Haruka announces tonight's test of courage at the shrine behind the lodge, with partners drawn from a box.`],
      cues: { 1: { gag: 'boing', word: T('BOING!', 'ボヨン！') }, 2: { gag: 'crash', word: T('SMASH!', 'パカーン！') }, 3: { mus: 'soft' } },
      choices: [
        C(0, 'The serve is yours. Everyone is watching.', 'サーブはあなたの番。みんなが見ている。', [
          O('grit', 'Go for a power serve', '全力でサーブを打つ', 'The player went for a power serve.', 1, { stat: 'grit' }),
          O('playful', 'Fake the serve, then lob it softly', 'フェイントから山なりサーブ', 'The player faked the serve and lobbed it softly.', 1, { stat: 'wit' }),
          O('chill', 'Hand the serve to Yui', 'サーブをユイに譲る', 'The player handed the serve to Yui, who pretended not to care and aced it.')]),
        C(1, 'Blindfold on. Someone is spinning you.', '目隠しをされてぐるぐる回される。', [
          O('playful', 'Swing at the loudest cheering', '一番大きい声援に向かって振る', 'The player swung at the loudest cheering, which was Haruki; she dodged and Ren took the hit.'),
          O('chill', 'Shout directions at Ren: "Left! Your OTHER left!"', 'レンに「左！反対の左！」と叫ぶ', 'The player shouted directions at Ren, who obeyed in exactly the wrong way.'),
          O('nonchalant', 'Hand the stick to Yui', '棒をユイに渡す', 'The player handed the stick to Yui, who split the watermelon in one clean strike and glared at anyone who looked impressed.', 1)])] }),

    EV({ id: 'arc_camp_night', ...CHAINED, yui: false, loc: 'shrine', time: 1230, mus: 'shrine', done: chain('arc_camp_rip'), title: T('Test of Courage', '肝試し'),
      setup: `Night on the shrine path behind the lodge. Haruka's pair draw puts the player with Yui (she insists it was rigged; it was, by Haruki). The test: walk the dark path, take a paper charm from the stone lantern at the end, walk back. Ren and Haruki jump out in bedsheets. Yui narrates her own bravery out loud, getting louder as it gets darker. Afterwards everyone watches fireworks on the beach, and Ren lingers, then announces a "night swim, because why not?" in a voice a little too high.${OTHERS}`,
      beats: [`On the path: Yui lists reasons she is not scared, each one less convincing than the last. A paper charm sways on the lantern ahead.`, `A stray cat yowls from the bushes. Yui launches herself onto the player's arm and shrieks; the cat sits there, unimpressed.`, `Fireworks on the beach. Yui stops talking mid-sentence to watch them, her hand still on the player's sleeve. Then Ren announces the night swim.`],
      cues: { 2: { gag: 'boing', word: T('NYAAA!', 'ニャーッ！') }, 3: { mus: 'festival' }, 4: { mus: 'night' } },
      choices: [
        C(2, 'Yui is clamped to your arm. The cat has gone.', 'ユイが腕にしがみついている。猫はもう行ってしまった。', [
          O('chill', 'Offer your hand for the walk back', '帰り道、手を差し出す', 'The player offered Yui a hand for the walk back and she took it without a word.', 2),
          O('playful', 'Meow at her from behind', '後ろから猫の鳴き真似をする', 'The player meowed at her from behind on purpose; Yui screamed, then chased the player the whole way back.', 0, { fx: () => G.queueCue({ gag: 'slip', word: T('DASH!', 'ダッ！') }) }),
          O('nonchalant', 'Walk on as if nothing happened', '何事もなかったように歩く', 'The player walked on as if nothing had happened; Yui stayed glued to their sleeve all the way.')]),
        C(3, 'Ren jogs toward the dark water, waving.', 'レンが暗い海へ手を振りながら走っていく。', [
          O('chill', 'Tell him to wait until morning', '朝まで待てと止める', 'The player told Ren to wait until morning; he laughed it off.', 1, { fx: () => { S.arcF.ren_warned = 1; } }),
          O('grit', 'Follow him down to the sand', '砂浜まで付いていく', 'The player followed Ren down to the sand and stayed within shouting distance.', 1, { fx: () => { S.arcF.near_ren = 1; } }),
          O('nonchalant', 'Let him go. He is fine', '行かせる。大丈夫だろう', 'The player let Ren go.', 0)])] }),

    EV({ id: 'arc_camp_rip', ...CHAINED, yui: false, loc: 'beach', time: 1320, mus: 'tension', done: chain('arc_camp_wall'), title: T('Rip Current', '離岸流'),
      tiers: {
        great: `THE RESCUE WORKS: the player reaches Ren in time, keeps him afloat, and with a float on a line and Haruki's help gets him to the sand. Ren is conscious and coughing, everyone is shaking, nobody is hurt.`,
        flustered: `THE RESCUE ALMOST FAILS: Ren goes under twice and is hauled out barely conscious, throwing up seawater; Haruki is exhausted and has torn her palm open on the pier ladder. Everyone survives, but it was close.`,
        corny: `THE RESCUE GOES BADLY: the current drags a second swimmer (Haruki) under too. Ren is pulled out not breathing; Haruka performs rescue breaths and chest compressions exactly as the first-aid course taught until he coughs up water; Haruki has to be carried out. An ambulance is called. Real fear, no humour, no heroics.` },
      tierNames: { great: T('Saved', '救出成功'), flustered: T('Close call', '間一髪'), corny: T('Nearly lost', '最悪の事態') },
      setup: () => `Late night on the dark beach. Ren went into the water alone for a "quick swim", too far, and the current has taken him: his laughing has become shouting, then a thin, panicked splashing. Everyone is running down the sand: Haruki is already sprinting for the water, Haruka is screaming for the lifebuoy at the lodge, Yui is frozen with both hands over her mouth. ${S.flags.kaito_met ? 'Kaito is there too, a strong swimmer.' : ''} This is real danger, described plainly and vividly: cold black water, salt in the throat, the awful sound of someone going under. No jokes. The player has seconds.${OTHERS}`,
      beats: [`The rescue as it actually happens, following the OUTCOME decided by the game. Physical, frightening, fast; no clean heroics.`, `On the sand: everyone breathing hard, coughing, shaking. The adrenaline turns into shaking and silence. Haruka does what the first-aid course taught her; Yui kneels in the wet sand with her jacket over Ren.`],
      cues: { 0: { gag: 'dun', word: T('REN!!', 'レン！！') }, 2: { mus: 'silence', fade: .8 } },
      choices: [C(0, `Ren's head slips under the black water again. You have seconds.`, 'レンの頭がまた黒い水に沈む。時間がない。', [
        near(O('grit', 'Swim out after him', '泳いで追いかける', 'The player threw themselves into the surf and swam straight for Ren.', 0, { stat: 'grit', base: .15, fx: rescue })),
        near(O('chill', 'Grab a float and swim parallel to shore', '浮き輪を掴んで岸と平行に泳ぐ', 'The player grabbed a float, remembered you swim sideways out of a rip current, and went in smart.', 0, { stat: 'wit', base: .2, fx: rescue })),
        near(O('chill', '★ Take command: human chain and float line', '★ 指揮を執る：人間の鎖と浮き輪', 'The player took command: a human chain from the pier, a float on a line, everyone shouting Ren\'s name.', 0, { stat: 'grit', base: .3, req: { stat: 'chill', lv: 2 }, xp: { chill: 4 }, fx: rescue }))])],
      done: () => { G.addFact('Ren nearly drowned in a rip current at the summer camp; the player was part of the rescue.'); } }),

    EV({ id: 'arc_camp_wall', ...CHAINED, yui: false, loc: 'beach', time: 1430, mus: 'silence', title: T('The Sea Wall', '防波堤'),
      setup: () => `Near midnight. ${{ great: 'Ren is wrapped in blankets in the lodge, loud and embarrassed.', flustered: 'Ren is wrapped in blankets and shaking, and Haruki is being checked over by Haruka.', corny: 'An ambulance has taken Ren and Haruki to hospital; its lights are still visible along the coast road and Haruka is giving statements.' }[S.arcF.rescue || 'flustered']} The player sits alone on the sea wall, hands shaking too hard to hold a cup. Yui finds them. Her tsundere shell is nowhere: she sits, wraps her jacket over the player's shoulders and for once insults nobody. She admits she froze on the sand and hates that she did, says she knows what "too late" looks like (her grandmother), and stops there. Quiet, tender, honest. A held hand at most.${OTHERS}`,
      beats: [`Yui says nothing for a long time, then claims the cold is the only reason her teeth are chattering.`, `She says the word "grandmother", stops, and changes the subject much too fast.`],
      cues: { 1: { mus: 'soft' } },
      choices: [C(1, 'The tide is going out. Yui has not let go of your sleeve.', '潮が引いていく。ユイは袖を離さない。', [
        O('chill', 'Admit you were terrified', '正直に怖かったと言う', 'The player admitted they were terrified, out loud, for the first time.', 2, { fx: () => trust(1) }),
        O('nonchalant', 'Say you are fine', '「大丈夫」と言い張る', 'The player said they were fine, badly.', 0),
        O('chill', 'Ask about her grandmother', 'おばあちゃんのことを聞く', 'The player gently asked about the grandmother she had just mentioned.', 1, { fx: () => { S.arcF.asked_gran = 1; } })])],
      done: () => { trust(1); }, reward: { gems: 25, coins: 10 }, fact: 'After the camp rescue, Yui sat with the player on the sea wall and nearly mentioned her grandmother.' })
  ];

  // =====================================================================  Ch.6  Lanterns
  const obon = [
    EV({ id: 'arc_obon_prep', at: 'arrive', where: 'shopping', yui: false, when: inCh(5), mus: 'obon', title: T('Bon Odori Rehearsal', '盆踊りの稽古'),
      setup: () => `Obon season. Granny Sato has conscripted the neighbourhood to rehearse the shopping street's bon-odori dance, and she conscripts the player on sight, along with Yui (who "just happened to be buying ramune")${S.flags.haruki_met ? ' and Haruki, who ties Yui into a borrowed yukata and cinches the obi so tight Yui cannot bend or sit' : ''}. Comedy: the player is hopeless at the steps, Yui is secretly graceful and furious at being caught enjoying it, Sato whacks ankles with her fan. Keep the gag about stiff clothes and nothing more. Then Sato mentions, offhand, that Yui's grandmother used to lead this very dance, and the mood drops: Yui goes quiet and finds an excuse to leave.${OTHERS}`,
      beats: [`Sato demonstrates the steps with terrifying precision; the player's attempt is a tragedy.`, `Yui, stiff as a board in the yukata, tries to sit down, cannot, and takes it out on everyone.`],
      cues: { 1: { gag: 'slip', word: T('SLIP!', 'ズルッ！') }, 2: { gag: 'thud', word: T('GYU~!', 'ギュッ！') }, 3: { mus: 'silence', fade: .8 } },
      choices: [C(0, `Sato points her fan at you: "Step. Step. Turn. ...Again."`, 'サトウばあちゃんが扇子を向ける。「足、足、回る。…もう一回」', [
        O('playful', 'Commit with total confidence', '自信満々に踊りきる', 'The player danced with total confidence and no rhythm.', 1, { stat: 'charm' }),
        O('chill', 'Ask Yui to show you', 'ユイに教えてもらう', 'The player asked Yui to show them the steps; she did, secretly delighted.'),
        O('nonchalant', 'Hide behind a lantern pole', '提灯の柱の陰に隠れる', 'The player hid behind a lantern pole; Sato found them anyway.', 0)])],
      done: () => { S.arcF.obon_seed = 1; }, fact: `Granny Sato said Yui's grandmother used to lead the Obon dance; Yui left upset.` }),

    EV({ id: 'arc_obon_mika', at: 'arrive', where: 'cafe', npc: 'mika', yui: false, when: () => inCh(5)() && next('arc_obon_prep') && npcHere('mika'), mus: 'cafe', title: T('Closing Shift', '閉店後の話'),
      setup: `Mika wipes down the counter at closing, then tells the player something she has sworn to keep quiet: Yui's older brother Daichi dropped out of university in the spring, works Mika's closing shift plus a night delivery job, and is paying off the hospital bills from their grandmother's long illness. Yui thinks he is lazy and has been shutting him out; he has never told her, because he was not home when their grandmother died and believes he has no right to ask forgiveness. Mika is angry about it and keeps the secret anyway. She does not tell the player what to do. Warm, grown-up, honest.`,
      beats: [`Mika slides a coffee over and tells it in short, tired sentences, not looking up from the counter.`, `She says Yui has come in twice this month to pick fights with her brother over the counter, and Daichi just takes it.`],
      cues: { 1: { mus: 'sad' } },
      choices: [C(0, 'Mika waits. The cafe is very quiet.', '店は静かで、ミカは待っている。', [
        O('chill', 'Promise to keep it secret', '秘密にすると約束する', `The player promised Mika to keep Daichi's secret.`, 1, { fx: () => { S.arcF.knows_daichi = 1; S.arcF.keep_secret = 1; } }),
        O('grit', 'Say Yui deserves to know', 'ユイは知るべきだと言う', 'The player said Yui deserves to know, and Mika did not argue.', 0, { fx: () => { S.arcF.knows_daichi = 1; S.arcF.will_tell = 1; } }),
        O('nonchalant', 'Ask what Daichi wants', 'ダイチは何を望んでいるのか聞く', `The player asked what Daichi himself wants; Mika admitted he wants Yui to be able to hate him and still be okay.`, 1, { fx: () => { S.arcF.knows_daichi = 1; } })])],
      fact: `Mika told the player that Daichi quit university to pay off their grandmother's hospital bills; Yui does not know.` }),

    EV({ id: 'arc_obon_fight', at: 'start', slots: ['after'], we: false, loc: 'shrine', time: 1110, when: () => inCh(5)() && next('arc_obon_mika'), mus: 'shrine', done: chain('arc_obon_lanterns'),
      title: T('Obon Eve', 'お盆の前夜'), reward: { gems: 0, coins: 0 },
      setup: () => `Obon eve. After school Yui goes up to the hilltop shrine to buy lanterns, "only for the neighbours", and the player tags along. Her brother Daichi is waiting at the bottom of the steps in a delivery uniform that smells of fryer oil, holding a paper bag of her grandmother's favourite sweets. She snaps. This is a raw argument: she accuses him of being useless, of abandoning the family, of "playing at being an adult", and finally screams that he was not even there when it mattered. He takes it without defending himself. ${F('will_tell') ? 'The player believes Yui deserves the truth.' : F('keep_secret') ? 'The player promised Mika to stay silent and has to watch this happen.' : 'The player has to decide whether to step in.'} Harsh words and tears allowed; no cartoon villain, because both of them are right and both are hurting.${OTHERS}`,
      beats: [`Yui's voice breaks the quiet and birds scatter from the camphor tree. Daichi stands with the paper bag and says nothing.`, `She says the unforgivable line. Daichi flinches, tells her quietly he is sorry, and walks down the steps.`],
      cues: { 1: { gag: 'thud', mus: 'silence', fade: .6 } },
      choices: [C(0, 'Yui is shaking. Daichi has not moved.', 'ユイは震えている。ダイチは動かない。', [
        O('grit', 'Step between them and tell Yui the truth', '間に立ってユイに真実を話す', 'The player stepped between them and told Yui why Daichi really works nights.', 0, { fx: () => { S.arcF.told_yui = 1; G.npcRel('mika', -1); G.addStatus('stress', 6); } }),
        O('chill', 'Hold Yui back and say nothing', 'ユイを抑えて何も言わない', 'The player held Yui back and said nothing, and Daichi walked away.', 0, { fx: () => { S.arcF.silent = 1; G.addStatus('stress', 4); } }),
        O('nonchalant', 'Go after Daichi', 'ダイチを追いかける', `The player went after Daichi, who pressed the bag of sweets into their hands and begged them not to tell Yui.`, 0, { fx: () => { S.arcF.followed = 1; } })])],
      fact: 'Yui and her brother Daichi had a brutal fight on the shrine steps on Obon eve.' }),

    EV({ id: 'arc_obon_lanterns', ...CHAINED, loc: 'grave', time: 1110, mus: 'silence', title: T('Lanterns', '灯籠'),
      setup: () => `Dusk at the temple graveyard. ${F('told_yui') ? 'Yui walked away from the argument furious and shaken: she knows the truth about Daichi and does not know what to do with it, and she is angry at the player for being the one who said it.' : F('followed') ? 'The player is holding the bag of sweets that Daichi pressed on them.' : 'Yui is red-eyed and steady, having decided she will do this alone, and she has not told the player to leave.'} She has not visited her grandmother's grave in three years. She lights the incense with shaking hands and talks to the stone as if it might answer. Her grandmother died during a typhoon blackout and Daichi was not there; Yui has never said what that night was like. Raw, honest, tender. Then lantern-floating at the riverside.${OTHERS}`,
      beats: [`Yui kneels and cleans the stone with a handkerchief, apologising to it for staying away.`, `At the river the lanterns are lit one by one. Yui asks the player to write one with her, for her grandmother.`],
      cues: { 2: { mus: 'lanterns' } },
      choices: [C(1, 'Yui holds out a blank paper lantern and a brush.', 'ユイが白紙の灯籠と筆を差し出す。', [
        O('chill', 'Write one for her grandmother, together', 'おばあちゃんのために一緒に書く', 'The player wrote a lantern for her grandmother together with Yui and floated it.', 2, { loc: 'riverside', min: 20, fx: () => trust(1) }),
        O('grit', `Write one for Daichi as well`, 'ダイチの分も書く', `The player wrote a second lantern with Daichi's name on it, and Yui did not stop them.`, 2, { loc: 'riverside', min: 20, fx: () => { S.arcF.daichi_lantern = 1; trust(2); } }),
        O('nonchalant', 'Stay on the bank and let her do it alone', '岸に残して一人でやらせる', 'The player stayed on the bank and let Yui float the lantern alone.', 1, { loc: 'riverside', min: 20 })])],
      done: () => { trust(1); }, reward: { gems: 30, coins: 15 }, fact: `Yui visited her grandmother's grave for the first time in three years, on Obon.` })
  ];

  // =====================================================================  Ch.7  Typhoon Night
  const ty = [
    EV({ id: 'arc_ty_warning', at: ['start', 'turn'], slots: ['pm'], we: false, when: inCh(6), loc: 'gym', time: 1050, weather: 'rain', mus: 'comedy', done: chain('arc_ty_dark'),
      title: T('Typhoon Warning', '台風警報'),
      setup: `A typhoon is arriving hours earlier than forecast: trains suspended, roads closing, and the school keeps everyone who cannot get home in the gym overnight. Haruka turns into a disaster commander with a laminated binder; Ren raids the vending machines and arrives with forty cups of instant noodles in a bucket; Haruki treats it as a sleepover. Yui says she can walk home, then admits nobody is home anyway (her brother works nights, her mother works two jobs) and stays, very casually. The first thunder rattles the gym windows and Yui goes rigid, then claims she was stretching.${OTHERS}`,
      beats: [`Haruka runs roll call from the binder; Ren hands out noodles with ceremonial gravity; Haruki builds a blanket fort.`, `Thunder rattles the windows, the lights flicker, and Yui insists she is fine in a voice that is not.`],
      cues: { 1: { gag: 'boing', word: T('THE BINDER', '防災マニュアル') }, 2: { gag: 'boom', mus: 'storm', word: T('KA-BOOM', 'ゴロゴロ…') } },
      choices: [C(0, 'Haruka assigns duties from the binder.', 'ハルカがマニュアルから役割を割り振る。', [
        O('grit', 'Haul sleeping mats from the storage loft', '倉庫のマットを運ぶ', 'The player hauled sleeping mats from the storage loft.', 1),
        O('chill', 'Sit with Yui by the window', 'ユイの隣の窓際に座る', 'The player sat with Yui by the window, saying nothing about the thunder.', 1),
        O('playful', 'Turn the noodle bucket into a game show', 'カップ麺バケツをクイズ番組にする', 'The player turned the noodle bucket into a game show.', 1, { stat: 'charm' })])],
      fact: 'A typhoon stranded the group overnight in the school gym.' }),

    EV({ id: 'arc_ty_dark', ...CHAINED, loc: 'gym', time: 1230, weather: 'rain', mus: 'storm', done: chain('arc_ty_missing'), title: T('Blackout', '停電'),
      setup: `The power dies and the gym goes pitch black except for phone screens and Haruki's flashlight under her chin. Ren tells the worst ghost story ever told, ending on a thunderclap and a chorus of screams. Haruka, unruffled, needs two people to fetch spare blankets from the equipment store. Whoever goes, it ends up being the player and Yui, and the door jams behind them. In the dark Yui breaks: her grandmother died during a typhoon blackout, Yui was fourteen and alone with her, the phone was dead, and she held her hand until morning. Daichi was away at university. She has never told anyone. Quiet, slow, devastating, with no jokes after the jam.${OTHERS}`,
      beats: [`The storeroom door slams and jams: a comic beat of rattling, kicking and muffled shouting for Ren.`, `In the dark, thunder cracks directly overhead. Yui stops pretending and tells it, in pieces.`],
      cues: { 1: { gag: 'dun', word: T('GACHA!', 'ガチャン！') }, 2: { gag: 'boom', mus: 'silence', fade: .6 }, 3: { mus: 'sad' } },
      choices: [
        C(0, 'Haruka needs two people for the blankets. Haruki is already pointing at you.', 'ハルカは毛布を取る二人を探している。ハルキはもうあなたを指さしている。', [
          O('chill', 'Volunteer, with Yui', 'ユイと一緒に名乗り出る', 'The player volunteered with Yui.', 1, { loc: 'storeroom', min: 10 }),
          O('playful', 'Get volunteered by Haruki', 'ハルキに勝手に指名される', 'The player was volunteered by Haruki, loudly.', 1, { loc: 'storeroom', min: 10 }),
          O('grit', 'Race Yui to the storeroom', 'ユイと倉庫まで競走する', 'The player raced Yui to the storeroom and lost.', 1, { loc: 'storeroom', min: 10 })]),
        C(2, 'Yui has gone quiet in the dark. Her breathing is shaky.', '暗闇でユイが静かになった。呼吸が震えている。', [
          O('chill', 'Sit beside her without a word', '何も言わず隣に座る', 'The player sat beside Yui without saying anything.', 2, { fx: () => trust(1) }),
          O('nonchalant', 'Tell her about something that scared you', '自分が怖かったことを話す', 'The player told Yui about something that once scared them.', 1),
          O('grit', 'Take her hand, if she lets you', '許してくれるなら手を握る', 'The player took Yui\'s hand, slowly, so she could pull away. She did not.', 2, { fx: () => trust(1) })])],
      fact: 'Yui told the player that her grandmother died during a typhoon blackout while she was alone with her.' }),

    EV({ id: 'arc_ty_missing', ...CHAINED, loc: 'gym', time: 1410, weather: 'rain', mus: 'tension', done: chain('arc_ty_dawn'), title: T('Missing', '行方不明'),
      tiers: {
        great: `They cross the flooded yard side by side, check the clubhouse (empty) and come back to find Nao asleep in the nurse's office. Both are soaked and shaking but unhurt: the whole risk was for nothing and the laughter is half hysteria.`,
        flustered: `Ren slices his forearm open on a broken window while they check the clubhouse (empty); the player ties it off with a shirt. They come back to find Nao asleep in the nurse's office, annoyed at the noise.`,
        corny: `A snapped power line spits sparks across the yard; the player slips into a drainage ditch and Ren hauls them out, tearing his shoulder. Both come back soaked and bleeding to find Nao asleep in the nurse's office. A near-miss that proved nothing.` },
      tierNames: { great: T('Unharmed', '無傷'), flustered: T('Cut open', '負傷'), corny: T('Near miss', '危機一髪') },
      setup: `Near midnight Haruka counts heads and comes up one short: a first-year named Nao, last seen heading to the clubhouse for her phone charger. The teachers are out dealing with a flooded road and a downed power line, phones are dead, and the radio only crackles. Ren is already lacing up his shoes. Haruka stands in front of the door and refuses to let anyone out: "I will not lose two." Haruki is torn. It is a genuine dilemma with no villain: protocol and recklessness are both defensible. (Truth for the director: Nao fell asleep in the nurse's office and was never in danger.)${OTHERS}`,
      beats: [`The argument at the door, hushed and vicious: Ren says she is fourteen minutes away from drowning in a ditch, Haruka says he is not the only person who cares.`, `The result of the player's choice plays out, and the truth comes out: Nao was safe the entire time. The vice-principal arrives at the end of it all, and Haruka quietly takes the blame.`],
      cues: { 1: { gag: 'boom', word: T('!!', '！！') }, 2: { mus: 'silence' } },
      choices: [C(0, 'Ren is lacing his shoes. Haruka is blocking the door.', 'レンは靴紐を結んでいる。ハルカがドアを塞いでいる。', [
        O('grit', 'Go out with Ren', 'レンと外へ出る', 'The player went out into the storm with Ren.', 1, { stat: 'grit', base: .25, fx: () => { S.arcF.ty = 'out'; G.addStatus('stress', 8); } }),
        O('chill', 'Search the building with Haruka', 'ハルカと校舎内を探す', `The player backed Haruka and searched the building room by room. Ren, who could not wait, slipped out of the side door alone. Nao is found asleep in the nurse's office after twenty minutes; Ren returns soaked, grinning, his forearm laid open on a broken window.`, 1, { fx: () => { S.arcF.ty = 'inside'; } }),
        O('nonchalant', 'Block the door yourself', '自分でドアを塞ぐ', `The player blocked the door with their own body. Ren shoved past in anger, said something he would not take back, and went out alone. Nao is found asleep in the nurse's office; Ren returns hurt and will not look at the player.`, -1, { fx: () => { S.arcF.ty = 'block'; G.npcRel('ren', -2); } })])],
      fact: `The group searched for a first-year during the typhoon; she turned out to be asleep in the nurse's office.` }),

    EV({ id: 'arc_ty_dawn', ...CHAINED, loc: 'school_gate', time: 330, weather: 'clear', mus: 'silence', title: T('After the Storm', '嵐のあと'),
      setup: () => `Dawn after the typhoon. Snapped branches, flooded gutters, a washed-pink sky. Haruka has been up all night writing a statement and has taken the reprimand on herself; Ren sleeps with fresh stitches${S.arcF.ty === 'block' ? ' and still will not speak to the player' : ''}; Haruki is asleep on his shoulder. Yui and the player sit on the gym steps waiting for the first train. Yui finishes the story of her grandmother's last night, and says what she never said: that she should have been braver, and that she is tired of holding her breath. Gentle, honest, no jokes. Dawn light, a held hand at most.${OTHERS}`,
      beats: [`Yui watches the sun come up over the wreckage and tells the rest of that night in a voice that has stopped shaking.`, `She says, without looking at the player, that she is glad it was them in the dark.`],
      cues: { 1: { mus: 'soft' } },
      choices: [C(1, 'The first train horn sounds in the distance.', '遠くで始発の汽笛が鳴る。', [
        O('chill', 'Tell her it was never her fault', '「君のせいじゃない」と伝える', 'The player told Yui it was never her fault.', 2, { fx: () => trust(1) }),
        O('nonchalant', 'Say nothing and let her lean on you', '何も言わず寄りかからせる', 'The player said nothing and let her lean.', 2),
        O('playful', 'Tell her she was braver than Ren', '「レンよりずっと勇敢だった」と言う', 'The player told Yui she was braver than Ren in the dark, and she laughed for the first time that night.', 1)])],
      done: () => { trust(2); S.arcF.ty_done = S.day; }, reward: { gems: 40, coins: 20 }, fact: 'After the typhoon night, Yui told the player the whole story of her grandmother and let herself lean on them.' })
  ];

  G.RANDOM_EVENTS.push(...camp, ...obon, ...ty);
})();
// js/content.js: Haruki + jealousy, new quests, status events, exams, mentors / Limit Break trials
// Load AFTER js/world2.js
(() => {
  const { S, clamp } = G, L = () => G.settings.lang;
  const T = (en, ja) => ({ en, ja });
  const C = (at, en, ja, options) => ({ at, ask: T(en, ja), options });
  const O = (vibe, en, ja, note, delta = 1, x = {}) => ({ en, ja, note, delta, xp: { [vibe]: 3 }, ...x });
  const E = o => ({ rep: true, at: 'turn', ...o });
  const qs = id => (S.quests[id] ||= { stage: -1, day: 0 });
  const Q = (id, n) => ({ quest: [id, n] });
  const npcHere = id => G.where(id) === S.loc;
  const R = G.RANDOM_EVENTS, AFF = n => [n, G.AFF_MAX], SCHOOL = ['am', 'lunch', 'pm', 'after'];
  const met = () => !!S.flags.haruki_met, bond = () => S.rel.haruki || 0, jl = n => () => G.jealous(n), st = (k, n) => () => G.addStatus(k, n);
  const HNOTE = ' Haruki talks in <s>. Voice Yui in narration only, never in <s>.';

  Object.assign(G.QUESTS, {
    capsule: { title: T("Haruki's Time Capsule", 'ハルキのタイムカプセル'), hints: [
      T('Dig under the big tree at the Hilltop shrine, where you two buried a tin box as kids.', '丘の神社の大きな木の下を掘ろう。子どもの頃に缶の箱を埋めた場所だ。'),
      T('The box is locked. Granny Sato (Shopping street) fixes old locks. Bring 20 coins or muscle.', '箱に鍵がかかっている。商店街のサトウばあちゃんに頼もう（20コインか力仕事）。'),
      T('Open the box with Haruki at the riverside, late afternoon or later.', '夕方以降、河川敷でハルキと一緒に箱を開けよう。')] },
    mochi: { title: T("Mochi the Stray Cat", '野良猫のモチ'), hints: [
      T("Buy proper cat food at Granny Sato's shop (12 coins).", 'サトウばあちゃんの店でちゃんとしたキャットフードを買おう（12コイン）。'),
      T('Bring the food to the park with Yui.', 'ユイと一緒に公園へエサを届けよう。'),
      T("Mochi's paw is hurt. Take her to Mika at Cafe Komorebi.", 'モチが足を怪我した。カフェ木漏れ日のミカのところへ連れていこう。'),
      T('Visit the cafe with Yui and see how Mochi is doing.', 'ユイとカフェへ行って、モチの様子を見よう。')] }
  });

  // ---------- manual "star" events with Haruki (pursue her on purpose) ----------
  G.NPC_EVENTS.push(
    { id: 'haruki_hangout', npc: 'haruki', rel: 1.5, title: T("Haruki's Hangout", 'ハルキと寄り道'),
      setup: 'Haruki drags the player on an aimless wander: street food, a claw machine she is terrible at, bad jokes, and a long silly detour home. She is relaxed and affectionate in the way only an old friend can be.',
      beats: ['Haruki hands the player half of everything she buys and narrates their childhood like a nature documentary.', 'A quiet pause: she watches the player a beat too long, then laughs it off.', 'She links arms for the walk home and says it feels like old times, but better.'],
      choice: { at: 1, ask: { en: 'Haruki holds out a skewer: "Open up!"', ja: 'ハルキが串を差し出す。「あーん！」' }, options: [
        { en: 'Take the bite', ja: '素直に食べる', note: 'The player took the bite and played along.', delta: 1 },
        { en: 'Steal the whole skewer', ja: '串ごと奪う', stat: 'wit', note: 'The player stole the whole skewer.', delta: 1 }] } },
    { id: 'haruki_walk', npc: 'haruki', rel: 4, title: T('Late Walk Home', '遅い帰り道'),
      setup: 'Evening. Haruki walks the player the long way home under the streetlights, quieter than usual. She asks half-joking questions that are not really jokes: what the player wants after graduation, whether they ever think about the old days.',
      beats: ['Streetlights flicker on one by one; Haruki swings her bag and avoids the real question.', 'She admits she is scared that growing up means growing apart.', 'At the corner she hugs the player quickly, then sprints off yelling that it did not count.'],
      choice: { at: 1, ask: { en: 'She asks: "You will not drift away, right?"', ja: '「いなくならないよね？」と聞かれた。' }, options: [
        { en: 'Promise you will not', ja: '約束する', note: 'The player promised sincerely not to drift away.', delta: 2 },
        { en: 'Tease her for being sentimental', ja: 'しんみりしすぎだとからかう', note: 'The player teased her for getting sentimental.', delta: 0 }] } },
    { id: 'haruki_dare', npc: 'haruki', rel: 6.5, title: T("Haruki's Dare", 'ハルキの挑戦状'),
      setup: 'Haruki issues a dare: whoever blinks first in a staring contest has to tell the other something they have never said. The game turns oddly serious. Keep it sweet and emotionally charged, not sexual.',
      beats: ['The staring contest starts with giggles and slowly goes quiet.', 'Someone blinks. The confession is small, honest and a little too close to the truth.', 'Neither of them can quite look at the other for the rest of the walk.'],
      choice: { at: 1, ask: { en: 'Your eyes are watering. Hers are not.', ja: '目が潤んできた。彼女は平気そう。' }, options: [
        { en: 'Hold out', ja: '粘る', stat: 'grit', note: 'The player refused to blink.', delta: 1 },
        { en: 'Blink on purpose and confess first', ja: 'わざと瞬きして先に打ち明ける', note: 'The player blinked on purpose and confessed something honest first.', delta: 2 }] } }
  );

  R.push(
    // ===== Haruki =====
    E({ id: 'haruki_intro', rep: false, at: ['start', 'turn'], slots: ['commute', 'am', 'lunch', 'pm'], we: false, force: true, npc: 'haruki', when: () => !met(), title: T('Someone Barges In', '突然の来訪者'),
      setup: "Haruki Aoyama, the player's loud, sunny childhood friend from next door (same class, friends since they were five), throws an arm around the player's neck from behind and announces she is done being ignored. She uses an embarrassing childhood nickname, steals something small (a snack, a pen) and starts planning their day. Yui is within earshot and clearly notices." + HNOTE,
      beats: ['Haruki rattles off embarrassing childhood stories while the player tries to shut her up; Yui watches with a flat, unreadable look.', 'Haruki lets go, promises to "borrow" the player at lunch from now on, and winks at Yui in passing.'],
      choices: [C(0, 'An arm hooks around your neck. You know that grip.', '首に腕が回る。この力加減、知ってる。', [
        O('chill', 'Laugh and bump her shoulder', '笑って肩をぶつけ返す', 'The player laughed and bumped her shoulder back, easy and familiar.'),
        O('playful', 'Shout her embarrassing nickname back', '恥ずかしいあだ名で呼び返す', 'The player shouted her embarrassing childhood nickname back.', 1, { stat: 'wit' }),
        O('nonchalant', 'Pretend you have never seen her', '知らない人のふりをする', 'The player pretended not to know her. She was NOT fooled.', 0)])],
      done: () => { S.flags.haruki_met = S.day; }, fact: "Haruki Aoyama, the player's childhood friend from next door, is in their class and loves barging into their day." }),

    E({ id: 'haruki_commute', at: 'start', slots: ['commute'], we: false, cd: 4, npc: 'haruki', when: met, title: T('Walking Buddy', '登校コンビ'),
      setup: "On the walk to school Haruki appears from a side street, hooks her arm through the player's and chatters nonstop. Ahead on the same road Yui is walking alone and glances back at the two of them. Haruki spots Yui and cheerfully waves her over." + HNOTE,
      beats: ['Haruki keeps the banter going; Yui slows down so they catch up, stiff, pretending to read her phone.', 'At the gate Haruki peels off with a loud goodbye. Yui mutters something under her breath.'],
      choices: [C(0, 'Haruki shouts: "Yui-chan! Walk with us!"', 'ハルキが叫ぶ。「ユイちゃん、一緒に行こ！」', [
        O('chill', 'Make room so all three walk together', '三人で歩けるよう場所を空ける', 'The player made room so all three walked together.', 1, { fx: jl(-.6) }),
        O('playful', 'Race Haruki to the crossing', 'ハルキと横断歩道まで競争', 'The player raced Haruki to the crossing and left Yui behind.', 1, { stat: 'grit', fx: jl(1) }),
        O('nonchalant', 'Stay out of it', '二人に任せる', 'The player stayed out of it and let the two girls sort it out.', 0, { fx: jl(.5) })])] }),

    E({ id: 'haruki_lunch', slots: ['lunch'], we: false, cd: 5, npc: 'haruki', when: met, title: T('Lunch Raid', '弁当強奪'),
      setup: "At lunch Haruki crashes into the player's seat, steals half the food and demands the player feed her the rest. At the next desk Yui eats her own bento in stiff silence, listening to every word." + HNOTE,
      beats: ['Haruki turns the lunch into a one-girl show; Yui pretends to read a textbook upside down.', 'Haruki leans over and loudly "informs" Yui that the player used to cry at thunderstorms.'],
      choices: [C(0, 'Haruki holds out chopsticks. Yui is two desks away.', 'ハルキが箸を差し出す。ユイは二つ隣の席。', [
        O('playful', 'Play along: "Ahh~"', 'ノリで「あーん」に応じる', 'The player played along with the feeding bit.', 1, { stat: 'charm', fx: jl(1.5) }),
        O('chill', 'Invite Yui to share the food too', 'ユイも誘って皆で分ける', 'The player invited Yui to join and share the food.', 1, { fx: jl(-1) }),
        O('nonchalant', 'Take your lunch back', 'お弁当を取り返す', 'The player took the lunch back deadpan.', 0)])] }),

    E({ id: 'haruki_homework', slots: ['pm', 'after'], we: false, cd: 5, npc: 'haruki', when: met, title: T('Copy Cat', '宿題写し'),
      setup: 'Haruki drops into the next seat, announces she "forgot" to do the homework again and puts on the most pathetic puppy eyes imaginable. She is actually clever, just lazy, and goes quiet and attentive if someone really explains things to her.' + HNOTE,
      beats: ['Haruki copies with elaborate gratitude and zero shame.', 'She mentions, off-hand, that she only ever does her best when it is the player explaining.'],
      choices: [C(0, 'Her notebook is already open next to yours.', 'ハルキのノートはもう隣に広げられている。', [
        O('chill', 'Actually teach her', 'ちゃんと教える', 'The player patiently explained the problems instead of handing over answers.', 1, { xp: { chill: 3, math: 4 } }),
        O('nonchalant', 'Let her copy, charge a snack', '写させる代わりにお菓子を要求', 'The player let her copy in exchange for a snack.', 0, { fx: st('stress', -2) }),
        O('grit', 'Refuse. She does it herself', '断って自力でやらせる', 'The player refused and made her do it herself.', 1, { xp: { grit: 3, english: 3 } })])] }),

    E({ id: 'haruki_memory', rep: false, at: 'arrive', where: 'park', yui: false, npc: 'haruki', when: () => met() && bond() >= 2 && npcHere('haruki') && qs('capsule').stage === -1,
      title: T('The Swing Set', 'ブランコの約束'),
      setup: "Haruki sits on the old park swings where she and the player played as kids. She suddenly remembers the tin box they buried under the big tree at the hilltop shrine on the day they turned ten, with a promise to open it when they were seventeen. She is half joking, half desperate to see whether the player remembers too.",
      beats: ['Haruki pumps the swing higher and higher, laughing, then goes quiet and drags her feet to a stop.', 'She asks if the player still has their half of the promise note.'],
      choices: [C(0, 'The swing creaks the same way it did ten years ago.', 'ブランコのきしむ音は十年前と同じだ。', [
        O('chill', '"Let us dig it up. Together."', '「一緒に掘りに行こう」', 'The player proposed digging up the time capsule together.', 2, Q('capsule', 0)),
        O('playful', '"I buried it with a bribe in it."', '「賄賂も一緒に埋めたはず」', 'The player joked that they buried a bribe in the box too.', 1, { stat: 'wit', ...Q('capsule', 0) }),
        O('nonchalant', '"Do not remember." (You do)', '「覚えてないな」（本当は覚えてる）', 'The player claimed not to remember, badly.', 0, Q('capsule', 0))])],
      fact: 'Haruki and the player buried a tin time capsule under the big tree at the hilltop shrine when they were ten.' }),

    // --- capsule quest ---
    E({ id: 'q_cap_dig', at: 'arrive', where: 'shrine', yui: false, force: true, rep: false, when: () => qs('capsule').stage === 0, title: T('Under the Big Tree', '大木の根もと'),
      setup: 'At the hilltop shrine the player finds the big tree from the old promise and digs between the roots until a rusty tin box with a faded sticker appears. It is locked with a tiny padlock that crumbles when pulled.',
      beats: ['The shovel clinks on metal. Dirt, roots, a rusty corner.', 'The box is heavy and rattles. A tiny padlock, rusted shut.'],
      choices: [C(0, 'The caretaker watches you dig, broom in hand.', '宮司さんがほうきを持ってこちらを見ている。', [
        O('grit', 'Dig it out by hand', '素手で掘り出す', 'The player dug the box out with bare hands.', 1, { stat: 'grit', min: 30, ...Q('capsule', 1) }),
        O('chill', 'Borrow the caretaker\'s trowel', '宮司さんにスコップを借りる', 'The player politely borrowed the caretaker\'s trowel.', 1, { min: 20, ...Q('capsule', 1) })])] }),
    E({ id: 'q_cap_key', at: 'arrive', where: 'shopping', npc: 'sato', yui: false, force: true, rep: false, when: () => qs('capsule').stage === 1 && npcHere('sato'), title: T('A Lock Older Than You', '古い鍵'),
      setup: 'Granny Sato takes one look at the rusty tin box and sucks her teeth. She can open it, because she has opened worse, but she wants payment or elbow grease, and a story about what is inside.',
      beats: ['Sato squints at the padlock and mutters about the quality of children\'s locks.', 'The lock pops. She presses the box back into the player\'s hands and tells them to take good care of whatever is inside.'],
      choices: [C(0, 'Sato holds out one wrinkled hand.', 'サトウばあちゃんがしわしわの手を出している。', [
        O('chill', 'Pay her 20 coins', '20コイン払う', 'The player paid Granny Sato 20 coins.', 1, { coins: -20, ...Q('capsule', 2) }),
        O('grit', 'Work it off: carry crates for an hour', '代わりに木箱運びを一時間', 'The player carried crates for an hour to pay for the lock.', 1, { min: 60, stat: 'grit', ...Q('capsule', 2) })])] }),
    E({ id: 'q_cap_open', at: 'arrive', where: 'riverside', npc: 'haruki', yui: false, force: true, rep: false, reward: { gems: 40, coins: 30 },
      when: () => qs('capsule').stage === 2 && npcHere('haruki') && Math.floor(S.minute / 60) >= 16, done: () => { S.flags.capsule = S.day; }, title: T('Seventeen', '十七歳の約束'),
      setup: 'At the riverside in the late light, Haruki and the player open the tin box: crayon drawings, a dented toy ring, two bad friendship bracelets and a folded promise note in a ten-year-old\'s handwriting. Haruki reads the note out loud and her voice cracks halfway. This is a big emotional moment: wholesome, warm, a little heartbreaking. A hug is fine.',
      beats: ['The box opens. Haruki laughs at the drawings until her eyes get wet.', 'The note says they will always be together, whatever that meant to ten-year-olds. Neither of them dares to explain it out loud.'],
      choices: [C(0, 'Haruki holds the note out between you two.', 'ハルキがメモを二人の間に差し出す。', [
        O('chill', 'Hug her and say it still holds', '抱きしめて「今でも本気だよ」と言う', 'The player hugged her and said the promise still held.', 2, { fx: jl(1.5) }),
        O('playful', 'Put the toy ring on her finger as a joke', 'オモチャの指輪を冗談ではめる', 'The player slid the toy ring onto her finger as a joke that landed a little too close.', 1, { stat: 'charm', fx: jl(2) }),
        O('nonchalant', 'Take a photo of the box and smile', '箱を写真に撮って微笑む', 'The player quietly photographed the box and smiled.', 1)])],
      fact: 'The player and Haruki opened their childhood time capsule at the riverside.' }),

    // --- jealousy / rivalry with Yui ---
    E({ id: 'yui_jealous_1', rep: false, slots: SCHOOL, we: false, aff: AFF(6), when: () => met() && S.jealous >= 2, title: T('"Who Is That Girl?"', '「あの子、誰？」'),
      setup: "Yui corners the player in a quiet spot and, far too casually, asks what the deal is with the loud girl who keeps hanging off them. She insists she is only asking because it is distracting for the whole class. Her ears are red.",
      beats: ['Yui picks at her sleeve and avoids eye contact while pretending this is a trivial question.', 'She says "whatever" three times and does not go away.'],
      choices: [C(0, 'Yui crosses her arms and waits.', 'ユイは腕を組んで返事を待っている。', [
        O('chill', 'Explain: childhood friend, nothing more', '幼なじみで、それ以上じゃないと説明する', 'The player calmly explained Haruki is just a childhood friend.', 1, { fx: jl(-1.5) }),
        O('playful', '"Are you jealous?"', '「もしかして、妬いてる？」', 'The player teased Yui by asking if she was jealous.', 1, { stat: 'charm', fx: jl(1) }),
        O('nonchalant', '"Not your business."', '「ユイには関係ないでしょ」', 'The player told Yui it was none of her business.', -1, { fx: jl(1.5) })])],
      fact: 'Yui asked, too casually, about Haruki.' }),
    E({ id: 'yui_jealous_2', rep: false, slots: SCHOOL, we: false, aff: AFF(8), when: () => S.eventsDone.includes('yui_jealous_1') && S.jealous >= 5, title: T('Crack in the Shell', '殻のひび'),
      setup: "Yui finally snaps. She says something sharp and unfair about the player always running around after Haruki, her voice shaking, and then looks horrified at herself. This is a raw, emotional argument: swearing and harsh words are allowed, but nothing sexual. It ends with her either storming off or quietly crying.",
      beats: ['Yui lets loose, then realizes people are staring and drops her voice to something worse: smaller.', 'She wipes her face with her sleeve and says she is fine, it was nothing, forget it.'],
      choices: [C(0, 'Yui is trembling. The classroom has gone quiet.', 'ユイの肩が震えている。教室は静まり返った。', [
        O('chill', 'Apologize sincerely and stay', '心から謝ってその場に残る', 'The player apologized sincerely and did not leave.', 2, { fx: () => { G.jealous(-3); G.addStatus('stress', 4); } }),
        O('grit', 'Say she is being unfair, calmly', '落ち着いて「それは不公平だ」と言う', 'The player calmly said she was being unfair.', 0, { fx: () => { G.jealous(-1); G.addStatus('stress', 8); } }),
        O('nonchalant', 'Walk away to let it cool', 'その場を離れて頭を冷やす', 'The player walked away to let things cool.', -2, { fx: () => { G.jealous(1); G.addStatus('stress', 6); } })])],
      fact: 'Yui exploded in jealousy over Haruki, then cried it off.' }),
    E({ id: 'haruki_clash', slots: ['lunch', 'after'], we: false, cd: 6, aff: AFF(8), duo: true, when: () => met() && S.jealous >= 3 && S.route !== 'haruki', title: T('Seat Wars', '席取り戦争'),
      setup: "Yui and Haruki both try to sit next to the player, and the whole thing turns into a loud, petty cold war about who gets the window seat, whose bento looks better and who knows the player better. Both are visible on screen. Yui speaks in <s>; voice Haruki in narration only, never in <s>.",
      beats: ['Haruki blows Yui a cheerful kiss for the third time. Yui swears she is not bothered, in a very bothered voice.', 'A truce is declared: the loser of rock-paper-scissors has to buy the player a drink.'],
      choices: [C(0, 'Two girls. One chair. Zero chill.', '女の子二人に椅子ひとつ。余裕はゼロ。', [
        O('chill', 'Split the seat: sit between them', '二人の間に座る', 'The player sat between them to end the fight.', 1, { fx: jl(-.5) }),
        O('playful', 'Referee a rock-paper-scissors tournament', 'じゃんけん大会の審判をする', 'The player refereed a rock-paper-scissors tournament.', 1, { stat: 'wit', fx: () => { G.jealous(.5); G.npcRel('haruki', 1); } }),
        O('nonchalant', 'Take the window seat for yourself', '自分が窓際の席を取る', 'The player took the window seat themselves.', 0, { fx: st('stress', -3) })])] }),
    E({ id: 'haruki_fork', at: ['start', 'turn'], slots: ['after', 'evening'], force: true, cd: 4, npc: 'haruki', yui: false, loc: 'riverside', time: 1065, reward: { gems: 40, coins: 30 },
      when: () => met() && !S.route && !S.flags.fork_done && bond() >= 7.5 && S.day >= 12, title: T('Haruki Says It', 'ハルキの告白'),
      setup: "At the riverside in the sunset Haruki stops joking. She tells the player she has liked them for years, that she is terrified of ruining the friendship and more terrified of never trying. She does not demand an answer fast, but she wants an honest one. This is a major emotional beat: sincere, trembling, a hand-hold or hug is fine. Keep it non-sexual." + HNOTE,
      beats: ['Haruki stares at the water, hands in her sleeves, voice small for once.', 'She finally looks up. Whatever the player says next, this will change things.'],
      choices: [C(0, 'The sunset turns the water gold. She is waiting.', '夕日が川面を金色に染める。彼女は待っている。', [
        { en: 'Say yes and take her hand', ja: '「うん」と答えて手を握る', xp: { charm: 3 }, delta: 2, note: 'The player said yes and took her hand. Haruki cries and laughs at once.', flag: 'haruki_route', fx: () => { S.route = 'haruki'; S.flags.fork_done = S.day; if (!S.eventsDone.includes('rooftop')) S.eventsDone.push('rooftop'); G.jealous(3); } },
        { en: 'Ask for time to think', ja: '少し時間をください、と頼む', xp: { chill: 3 }, delta: 0, note: 'The player asked for time to think. Haruki nods bravely and says she can wait, but not forever.' },
        { en: 'Gently turn her down', ja: 'やさしく断る', xp: { chill: 3 }, delta: -1, note: 'The player gently turned her down. Haruki forces a smile and says they are still best friends.', fx: () => { S.flags.fork_done = S.day; S.flags.haruki_friend = 1; S.rel.haruki = Math.min(S.rel.haruki || 0, 6); G.jealous(-3); } }])],
      fact: 'Haruki confessed to the player at the riverside at sunset.' }),
    E({ id: 'haruki_date', slots: ['wam', 'wpm', 'after', 'evening'], cd: 3, npc: 'haruki', yui: false, loc: 'shopping', when: () => S.route === 'haruki', title: T('Date with Haruki', 'ハルキとデート'),
      setup: 'A date with Haruki: she planned every stop in a ridiculous notebook and is secretly nervous about every one. She is bold, teasing, affectionate and keeps giving the date a score out of ten. Keep it sweet and non-sexual: hand-holding, leaning on shoulders, an occasional kiss on the cheek.' + HNOTE,
      beats: ['Stop one: snacks. Haruki feeds the player something she insists they must try.', 'Stop two: a photo booth. Haruki makes the player pose for a ridiculous couple shot.', 'The end of the day: Haruki rates the date and asks for a rematch.'],
      choices: [C(1, 'Haruki shows you her notebook: Stop 3 says "SURPRISE".', 'ハルキがノートを見せる。３番目には「サプライズ」と書いてある。', [
        O('chill', 'Say you love her planning', '計画が最高だと褒める', 'The player sincerely praised her planning.', 2),
        O('playful', 'Add a surprise of your own', '自分からもサプライズを足す', 'The player added a surprise stop of their own.', 1, { stat: 'charm', coins: -10 }),
        O('nonchalant', 'Let her lead and enjoy it', '彼女に任せて楽しむ', 'The player let her lead and just enjoyed the day.', 1, { fx: st('stress', -8) })])] }),
    E({ id: 'haruki_ending', rep: false, at: ['start', 'turn'], slots: ['after', 'evening'], force: true, npc: 'haruki', yui: false, loc: 'park', time: 1110, reward: { gems: 80, coins: 50 },
      when: () => S.route === 'haruki' && bond() >= 9.5 && S.day > (S.flags.fork_done || 0) + 3, done: () => { S.flags.haruki_end = S.day; }, title: T('Swing Set Promise', 'ブランコの誓い'),
      setup: 'At dusk the player and Haruki sit on the old park swings, where it all started. Haruki, calm for once, says she has stopped being afraid. She talks about the future, the two of them still being the same two kids on these swings, and renews the old promise on purpose this time. This is the Haruki route ending scene: warm, sincere, emotional. Keep it non-sexual: an embrace and a brief, tender kiss are the limit.' + HNOTE,
      beats: ['Haruki lists everything she wants to do with the player, from silly to serious.', 'She asks the player to say the promise out loud, and means it this time.'],
      choices: [C(0, 'The swing chains creak. She holds out her pinky.', 'ブランコの鎖がきしむ。彼女が小指を差し出す。', [
        O('chill', 'Hook your pinky and promise', '小指を絡めて約束する', 'The player hooked their pinky around hers and promised.', 2),
        O('playful', 'Promise, then push her swing', '約束してから、ブランコを押す', 'The player promised, then pushed her swing as high as it would go.', 2)])],
      fact: 'The player and Haruki renewed their childhood promise on the swings.' }),
    E({ id: 'yui_heartbreak', rep: false, slots: SCHOOL, we: false, force: true, aff: AFF(4), when: () => S.route === 'haruki' && S.day > (S.flags.fork_done || 0), title: T("Yui's Silence", 'ユイの沈黙'),
      setup: "Yui has heard that the player is with Haruki. She is unnaturally calm, polite and cold, which is far worse than her usual snapping. She says she is happy for them in a flat voice and tries to leave. Hurt and pride fight in her face. Raw emotion is fine, nothing sexual.",
      beats: ['Yui picks up her bag and says it does not matter, in a tone that says it does.', 'At the door she pauses, says something almost kind, and leaves.'],
      choices: [C(0, 'Yui will not look at you.', 'ユイはこちらを見ようとしない。', [
        O('chill', 'Tell her she matters as a friend', '友達として大切だと伝える', 'The player told her she mattered as a friend, honestly.', 1, { fx: st('stress', 4) }),
        O('nonchalant', 'Let her go', '黙って行かせる', 'The player let her walk away.', 0, { fx: st('stress', 7) })])],
      fact: 'Yui took the news about Haruki in cold silence.' }),

    // ===== Yui: Mochi the cat =====
    E({ id: 'q_mochi_offer', at: 'arrive', where: 'park', rep: false, aff: AFF(6), when: () => qs('mochi').stage === -1 && !!S.evtLast.stray_cat, title: T('Mochi', 'モチ'),
      setup: "Yui is at the park again with the stray cat, but this time the cat is thinner and she has been crying a little. She confesses the cat has a name, Mochi, that she is scared the winter will be rough, and that proper food costs more pocket money than she has. She is not asking for help. She is absolutely asking for help.",
      beats: ['Yui lets the cat sniff her fingers and speaks in a voice she would never use at school.', 'She says nothing, which is her way of asking.'],
      choices: [C(0, 'Mochi looks at you. Yui looks at the ground.', 'モチがこちらを見ている。ユイは地面を見ている。', [
        O('chill', 'Offer to help look after Mochi', 'モチの世話を手伝うと申し出る', 'The player offered to help look after Mochi.', 2, Q('mochi', 0)),
        O('playful', '"A cat named Mochi? Cute."', '「モチ？かわいい名前」', 'The player teased her for the cute name, then offered help.', 1, { stat: 'charm', ...Q('mochi', 0) }),
        O('nonchalant', 'Shrug. "It is a cat."', '「ただの猫でしょ」', 'The player shrugged it off.', -1)])],
      fact: 'Yui named the stray cat Mochi and worries about it.' }),
    E({ id: 'q_mochi_food', at: 'arrive', where: 'shopping', npc: 'sato', yui: false, force: true, rep: false, when: () => qs('mochi').stage === 0 && npcHere('sato'), title: T('Cat Food Economics', '猫缶の値段'),
      setup: 'Granny Sato spots the player eyeing the cat food and demands to know who the lucky cat is. She sells decent food but wants gossip and good manners.',
      beats: ['Sato grumbles about prices, then slips an extra can into the bag when she thinks the player is not looking.'],
      choices: [C(0, 'A pyramid of cat food cans. Sato eyes you.', '猫缶のピラミッド。サトウばあちゃんがこちらを睨む。', [
        O('chill', 'Buy it (12 coins)', '買う（12コイン）', 'The player bought proper cat food for 12 coins.', 1, { coins: -12, ...Q('mochi', 1) }),
        O('playful', 'Haggle', '値切る', 'The player haggled shamelessly with Granny Sato.', 1, { stat: 'charm', coins: -8, ...Q('mochi', 1) })])] }),
    E({ id: 'q_mochi_feed', at: 'arrive', where: 'park', force: true, rep: false, aff: AFF(6), when: () => qs('mochi').stage === 1, title: T('Mochi Eats', 'モチのごはん'),
      setup: 'The player and Yui feed Mochi proper food. The cat inhales it and rubs against Yui for the first time. Then the player notices Mochi favouring a hind paw: a splinter-sized thorn or a small gash.',
      beats: ['Yui is smiling in a way she would deny under oath.', 'She notices the paw too and goes pale with worry.'],
      choices: [C(0, 'Mochi limps. Yui panics quietly.', 'モチが足を引きずる。ユイは静かに動揺している。', [
        O('chill', 'Wrap Mochi in your jacket', '上着でモチを包む', 'The player wrapped Mochi carefully in their jacket.', 1, Q('mochi', 2)),
        O('grit', 'Carry Mochi straight to Cafe Komorebi', 'そのままカフェまで運ぶ', 'The player carried Mochi at a run.', 1, { stat: 'grit', ...Q('mochi', 2) })])] }),
    E({ id: 'q_mochi_cafe', at: 'arrive', where: 'cafe', npc: 'mika', force: true, rep: false, when: () => qs('mochi').stage === 2 && npcHere('mika'), title: T('Cafe Triage', 'カフェの応急処置'),
      setup: "Mika takes one look at the trembling bundle, rolls up her sleeves and calls a friend who is a vet. In the meantime she cleans and wraps the little paw with the player's help. She does not tell the player what to do. She asks what they think the cat needs.",
      beats: ['Mika\'s hands are quick and calm; the cafe goes still.', 'Mochi is going to be fine. Mika grins and tells the player to come back tomorrow.'],
      choices: [C(0, 'Mika holds out clean gauze.', 'ミカが清潔なガーゼを差し出す。', [
        O('craft', 'Do the bandage yourself', '自分で包帯を巻く', 'The player bandaged the paw themselves under Mika\'s guidance.', 1, { stat: 'craft', ...Q('mochi', 3) }),
        O('chill', 'Pay for the vet call (25 coins)', '獣医さんへの電話代を払う（25コイン）', 'The player paid for the vet call.', 1, { coins: -25, ...Q('mochi', 3) })])] }),
    E({ id: 'q_mochi_home', at: 'arrive', where: 'cafe', npc: 'mika', force: true, rep: false, reward: { gems: 40, coins: 30 }, when: () => qs('mochi').stage === 3 && npcHere('mika') && S.day > qs('mochi').day, done: () => { qs('mochi').stage = 4; },
      title: T('A Home for Mochi', 'モチの居場所'),
      setup: 'Mika announces that Mochi may live at Cafe Komorebi as the official cafe cat, with the condition that Yui must come visit every week and fill the water bowl. Yui is speechless, then furious that her eyes are wet, then tackles the cat with a hug. A big wholesome, emotional moment.',
      beats: ['Mochi is asleep on a cushion in the sunniest window.', 'Yui crouches next to her and murmurs a thank you meant for everyone and nobody.'],
      choices: [C(0, 'Yui looks up at you for a beat too long.', 'ユイが少し長すぎるくらいこちらを見上げる。', [
        O('chill', 'Say Mochi chose well', '「モチは見る目があるね」と言う', 'The player said Mochi chose well.', 2),
        O('playful', 'Say Yui has a cat-person aura', '「猫っぽいのはユイの方だよ」と言う', 'The player said Yui is the real cat.', 1, { stat: 'wit' })])],
      fact: 'Mochi the stray cat now lives at Cafe Komorebi thanks to Yui and the player.' }),

    // ===== other Yui events =====
    E({ id: 'yui_brother', at: 'arrive', where: 'shopping', rep: false, aff: AFF(12), title: T('Big Brother Inspection', '兄の査定'),
      setup: "Yui's older brother Daichi (22, university student, a tease) bumps into them on the shopping street and subjects the player to a friendly but merciless interrogation: grades, hobbies, intentions. Yui dies of embarrassment. Voice Daichi in narration only, never in <s>.",
      beats: ['Daichi circles the player like a detective while Yui tries to drag him away by the sleeve.', 'He leaves with a nod of grudging approval and a loud remark about how Yui has been talking about the player at home.'],
      choices: [C(0, 'Daichi folds his arms. "So. Intentions?"', 'ダイチが腕を組む。「で、どういうつもり？」', [
        O('chill', 'Answer honestly and politely', '正直に礼儀正しく答える', 'The player answered honestly and politely.', 2),
        O('playful', 'Answer with absurd confidence', '根拠のない自信で答える', 'The player answered with absurd confidence.', 1, { stat: 'wit' }),
        O('nonchalant', '"We are just classmates."', '「ただのクラスメイトです」', 'The player claimed they are just classmates.', -1)])],
      fact: "Yui's brother Daichi interrogated the player." }),
    E({ id: 'yui_study_night', at: 'start', slots: ['night'], phone: true, yui: false, aff: AFF(9), cd: 4, title: T('Midnight Cram Call', '深夜の勉強電話'),
      setup: 'It is late. Yui calls (not texts) claiming she needs a study partner, then spends the first minutes complaining about everything but the topic. She is actually good at explaining and quietly makes the player feel smarter.',
      beats: ['Yui walks the player through a hard topic in her bossy way, with tea slurps in the background.', 'She yawns, denies it, and says "five more minutes".'],
      choices: [C(0, 'Your phone rings. Her name on the screen.', '携帯が鳴る。画面にはユイの名前。', [
        O('chill', 'Study seriously with her', '真面目に一緒に勉強する', 'The player studied properly with Yui.', 1, { min: 40, fx: () => { G.addXp(G.weakest(), 6); G.addStatus('fatigue', 3); } }),
        O('playful', 'Turn it into a quiz battle', 'クイズ対決にする', 'The player turned it into a quiz battle.', 1, { min: 40, stat: 'wit', fx: () => G.addXp(G.weakest(), 4) }),
        O('nonchalant', 'Fall asleep on the call', '通話しながら寝落ちする', 'The player fell asleep on the call.', 0, { fx: () => { G.addStatus('fatigue', -6); G.addStatus('stress', -4); } })])],
      fact: 'Yui calls the player late at night to study together.' }),
    E({ id: 'yui_notices_tired', slots: SCHOOL, we: false, aff: AFF(4), cd: 4, when: () => S.fatigue >= 60 || S.stress >= 60, title: T('"You Look Terrible"', '「ひどい顔してる」'),
      setup: "Yui notices the player looks worn out and, in a very Yui way, scolds them for it: you are making the whole class uncomfortable, idiot. She shoves a carton of strawberry milk at them and glares until they take it.",
      beats: ['Yui lists reasons the player is useless in this state, each one sounding more like worry.', 'She sits closer than necessary and "accidentally" stays for the rest of the break.'],
      choices: [C(0, 'The strawberry milk is already in your hand.', 'いちごミルクはもう手の中にある。', [
        O('chill', 'Accept it and say thanks', '受け取ってお礼を言う', 'The player accepted the milk and thanked her.', 1, { fx: () => { G.addStatus('stress', -8); G.addStatus('fatigue', -6); } }),
        O('nonchalant', '"I am fine."', '「大丈夫だよ」と言い張る', 'The player insisted they were fine, badly.', 0, { fx: st('stress', 3) }),
        O('playful', 'Joke that she is being sweet', '「優しいじゃん」とからかう', 'The player teased that she was being sweet.', 1, { stat: 'charm', fx: st('stress', -4) })])] }),

    // ===== body & mind =====
    E({ id: 'doze_off', slots: ['am', 'pm'], we: false, cd: 2, w: 3, when: () => S.fatigue >= 75, title: T('Nodding Off', '居眠り'),
      setup: 'The player falls asleep in class. The teacher notices and calls their name in the middle of a very sleepy sentence. Yui is next to them, half amused, half alarmed.',
      beats: ['The teacher\'s chalk stops. The whole class turns around.', 'Yui whispers that the player owes her for this.'],
      choices: [C(0, 'The teacher is staring at you. Silence.', '先生がこちらを見ている。静寂。', [
        O('chill', 'Apologize honestly', '正直に謝る', 'The player apologized honestly.', 0, { fx: () => { G.addStatus('stress', 3); G.addStatus('fatigue', -5); } }),
        O('playful', 'Bluff your way out', 'ごまかす', 'The player bluffed their way out.', 0, { stat: 'wit', fx: res => { if (res && res.tier === 'corny') G.addStatus('stress', 5); } }),
        O('grit', 'Take the lecture, then power through', '説教を受けて踏ん張る', 'The player took the lecture and powered through.', 1, { fx: st('fatigue', 3) })])] }),
    E({ id: 'snap', we: false, slots: SCHOOL, cd: 3, w: 3, when: () => S.stress >= 75, title: T('Snapping Point', '限界の一言'),
      setup: 'Stress finally leaks out of the player. A tiny provocation lights it up: the player snaps at whoever is nearest, harsher than intended. Silence follows. Harsh words are allowed; nothing sexual.',
      beats: ['The words land like a dropped plate. Everyone stops.', 'The other person is hurt and trying not to show it.'],
      choices: [C(0, 'You said it. You cannot unsay it.', '言ってしまった。もう取り消せない。', [
        O('chill', 'Apologize right away', 'すぐに謝る', 'The player apologized right away and meant it.', 0, { fx: st('stress', -6) }),
        O('grit', 'Bottle it up and keep going', '押し殺して続ける', 'The player bottled it back up.', -1, { fx: st('stress', 5) }),
        O('nonchalant', 'Storm out and cool down', '飛び出して頭を冷やす', 'The player stormed out and cooled down alone.', -1, { min: 30, fx: st('stress', -12) })])] }),
    E({ id: 'collapse', at: ['start', 'turn', 'arrive'], yui: false, force: true, cd: 1, cost: 150, when: () => S.stress >= 100 || S.fatigue >= 100, title: T('Blackout', 'ブラックアウト'),
      setup: 'Exhaustion or stress finally wins and the player blacks out. They wake hours later, tended to by whoever was nearby (the nurse at school, family at home, a friend in town). The caretaker scolds the player kindly about overdoing it.',
      beats: ['The world tilts. Darkness. A ceiling that is not where it should be.', 'Someone presses a cup of warm tea into the player\'s hand and tells them to rest for real this time.'],
      choices: [C(0, 'The ceiling slowly comes into focus.', '天井がゆっくり焦点を結ぶ。', [
        O('chill', 'Promise to rest properly', 'ちゃんと休むと約束する', 'The player promised to rest properly.', 0),
        O('nonchalant', 'Insist it was nothing', '「何でもない」と言い張る', 'The player insisted it was nothing.', 0)])],
      done: () => { S.stress = Math.min(S.stress, 50); S.fatigue = Math.min(S.fatigue, 45); S.flags.collapsed = (S.flags.collapsed || 0) + 1; } }),

    // ===== exams (every 2 weeks, Wednesday): result comes from the four academic stats =====
    E({ id: 'exam_day', at: ['start', 'turn'], slots: ['am'], we: false, force: true, cd: 12, reward: { gems: 0, coins: 0 }, when: () => S.day >= 10 && (S.day - 10) % 14 === 0, title: T('Term Exam', '定期試験'),
      setup: 'Term exam day (math, English, science, history). The class sits in absolute silence. Yui chews her pen two seats away. The game decides the final grade from the player\'s studying and condition; narrate the papers being handed back after the choice.',
      beats: ['Papers land face-down. Pens click. The clock is loud.', 'Results day: the teacher hands back the papers one by one.'],
      choices: [C(0, 'The paper lands on your desk.', '答案用紙が机に配られる。', [
        { en: 'Answer carefully', ja: '慎重に解く', xp: { chill: 3 }, delta: 0, get note() { return examNote(4, 0, 'The player answered carefully.'); }, fx: () => examReward() },
        { en: 'Trust your gut', ja: '直感で解く', xp: { playful: 3 }, delta: 0, get note() { return examNote(Math.random() * 14 - 7, 0, 'The player trusted their gut.'); }, fx: () => examReward() },
        { en: 'Peek at Yui\'s paper (risky)', ja: 'ユイの答案を覗く（危険）', xp: { nonchalant: 3 }, delta: 0, get note() { return examNote(12, .4, 'The player peeked at Yui\'s paper.'); }, fx: () => examReward() }])] }),

    // ===== town life =====
    E({ id: 'mika_advice', at: 'arrive', where: 'cafe', npc: 'mika', yui: false, cd: 4, title: T("Mika's Counter Therapy", 'ミカのカウンター相談'),
      setup: 'Mika slides the player a drink and, with her big-sister radar, asks how things are going. She listens properly and gives advice that is honest, a little blunt and unexpectedly wise.',
      beats: ['Mika wipes the same spot on the counter for five minutes while the player talks.', 'She gives one sentence of advice and a refill.'],
      choices: [C(0, 'Mika leans on the counter. "Well? Talk, kiddo."', 'ミカがカウンターにもたれる。「ほら、話してごらん」', [
        O('chill', 'Vent honestly', '正直に愚痴る', 'The player vented honestly to Mika.', 1, { coins: -4, fx: () => { G.addStatus('stress', -14); } }),
        O('playful', 'Ask for relationship advice', '恋愛相談をする', 'The player asked Mika for relationship advice.', 1, { stat: 'charm', fx: st('stress', -6) }),
        O('nonchalant', 'Just drink the coffee in silence', '黙ってコーヒーを飲む', 'The player drank the coffee in silence and Mika let them.', 0, { fx: () => { G.addStatus('stress', -8); G.addStatus('fatigue', -4); } })])] }),
    E({ id: 'haruka_group', at: 'arrive', where: 'library', npc: 'haruka', yui: false, cd: 5, title: T("Haruka's Study Circle", 'ハルカの勉強会'),
      setup: 'Haruka is running a small silent study circle and politely offers the player a seat. She writes the weakest subject of the player on a sticky note, as if she had been watching.',
      beats: ['Hours of silence, rustling pages and the occasional dry joke.', 'Haruka passes the player a neatly annotated summary.'],
      choices: [C(0, 'Haruka taps an empty chair.', 'ハルカが空いた椅子を軽く叩く。', [
        O('chill', 'Join and study seriously', '参加して真剣に勉強する', 'The player joined Haruka\'s circle and studied seriously.', 1, { min: 60, fx: () => { G.addXp(G.weakest(), 6); G.addStatus('fatigue', 5); } }),
        O('nonchalant', 'Just borrow her notes', 'ノートだけ借りる', 'The player just borrowed her notes.', 0, { fx: () => G.addXp(G.weakest(), 2) })])] }),
    E({ id: 'ren_bet', at: 'arrive', where: 'park', npc: 'ren', yui: false, cd: 4, title: T("Ren's Bet", 'レンの賭け'),
      setup: 'Ren shouts a bet across the park: ten coins says the player cannot beat his lap time around the pond. Everything is a competition and he cheers equally loud for winner and loser.',
      beats: ['Ren stretches theatrically and counts down at triple speed.', 'He hands over the stakes with a big grin either way.'],
      choices: [C(0, 'Ren holds out a stopwatch.', 'レンがストップウォッチを突き出す。', [
        O('grit', 'Take the bet (10 coins)', '賭けに乗る（10コイン）', 'The player took the bet and ran.', 1, { stat: 'grit', coins: -10, min: 30, fx: res => { if (res && res.tier === 'great') S.coins += 25; G.addStatus('fatigue', 6); } }),
        O('nonchalant', 'Decline and referee', '断って審判をやる', 'The player declined and refereed.', 0)])] })
  );

  // ----- exam helpers -----
  const gradeOf = s => (s >= 72 ? 'A' : s >= 56 ? 'B' : s >= 40 ? 'C' : s >= 25 ? 'D' : 'F');
  function examNote(mod, risk, what) {
    const avg = ['math', 'english', 'science', 'history'].reduce((a, k) => a + G.level(k), 0) / 4, pen = (S.fatigue >= 70 ? 6 : 0) + (S.stress >= 70 ? 6 : 0);
    const caught = Math.random() < risk, final = clamp(avg * 8 + 14 + (Math.random() * 10 - 5) - pen + mod - (caught ? 30 : 0), 0, 100);
    S.examTmp = { day: S.day, final, caught };
    return `${what} EXAM RESULT decided by the game, follow it exactly: grade ${gradeOf(final)} (${Math.round(final)}/100).${caught ? ' The player was CAUGHT cheating: embarrassment, a teacher\'s glare, and Yui is furious.' : ''} Narrate the papers being handed back in this reply.`;
  }
  function examReward() {
    const ex = S.examTmp; if (!ex) return; const g = gradeOf(ex.final), REW = { A: [40, 30, -15], B: [25, 20, -8], C: [12, 10, 0], D: [5, 0, 8], F: [0, 0, 18] }[g];
    S.gems += REW[0]; S.coins += REW[1]; G.addStatus('stress', REW[2] + (ex.caught ? 10 : 0)); S.exams.push({ day: S.day, g }); S.exams = S.exams.slice(-8);
    G.toast(`Exam: ${g}  +${REW[0]} gems, +${REW[1]} coins`, 3200); if (ex.caught) G.affect(-1); G.save(); G.renderState();
  }

  // ---------- mentors and Limit Break trials (one quest per capped stat) ----------
  const LB = {
    math: { npc: 'haruka', at: 'library', s1: 'Haruka slides a brutal problem set across the library table: only people who finish it get her recommendation to the regional Math Olympiad.', s2: 'Haruka proctors a timed mock Olympiad paper in the dead-silent library.' },
    wit: { npc: 'haruka', at: 'library', s1: 'Haruka sets up a chessboard and a debate topic and says real wit means winning with both.', s2: 'Haruka plays chess against the player while arguing the opposite side of a debate.' },
    english: { npc: 'mika', at: 'cafe', s1: 'Mika announces a group of foreign tourists is coming and challenges the player to run the counter in English only for an afternoon.', s2: 'The tourists arrive: the player runs the English-only counter under Mika\'s eye.' },
    craft: { npc: 'mika', at: 'cafe', s1: 'Mika wants to see the player bake a whole cake alone from scratch, no recipe card.', s2: 'The player bakes a full cake alone while Mika watches with folded arms.' },
    science: { npc: 'ren', at: 'park', s1: 'Ren has a ridiculous plan: build a bottle rocket that really flies, with real physics.', s2: 'Launch day: the bottle rocket on the park field, Ren holding the stopwatch.' },
    grit: { npc: 'ren', at: 'park', s1: 'Ren challenges the player to run ten laps of the pond without stopping.', s2: 'Ten laps of the pond; Ren runs alongside shouting encouragement.' },
    history: { npc: 'sato', at: 'shopping', s1: 'Granny Sato quizzes the player on the true history of the shopping street: names, dates, scandals. Only an expert passes.', s2: 'Sato\'s final oral exam on the shopping street\'s history, with a crowd of curious shopkeepers.' },
    arts: { npc: 'haruki', at: 'riverside', s1: 'Haruki dares the player to enter the riverside live-drawing contest with her.', s2: 'The live-drawing contest at the riverside: one hour, one canvas, a small crowd.' },
    charm: { npc: 'haruki', at: 'park', s1: 'Haruki says charm is a skill and challenges the player to make five strangers smile in ten minutes.', s2: 'Five strangers, ten minutes: Haruki keeps score and heckles from a bench.' }
  };
  Object.entries(LB).forEach(([stat, d]) => {
    const id = 'lb_' + stat, en = G.STR.en['st_' + stat], ja = G.STR.ja['st_' + stat], who = G.CAST[d.npc], place = d.at;
    const title = T(`Limit Break: ${en}`, `限界突破: ${ja}`);
    G.QUESTS[id] = { title, hints: [
      T(`Train ${en} 3 more times, then return to ${who.en} at ${G.STR.en['loc_' + place]}.`, `${ja}をあと3回鍛えてから、${G.STR.ja['loc_' + place]}の${who.ja}のところへ。`),
      T(`Take ${who.en}'s ${en} trial at ${G.STR.en['loc_' + place]}.`, `${G.STR.ja['loc_' + place]}で${who.ja}の${ja}の試練に挑もう。`)] };
    G.LB_INFO = G.LB_INFO || {}; G.LB_INFO[stat] = { npc: d.npc, place };
    R.push(
      E({ id: id + '_start', at: 'arrive', where: place, npc: d.npc, yui: false, force: true, cd: 2, when: () => G.atLimit(stat) && qs(id).stage === -1 && npcHere(d.npc), title,
        setup: `${d.s1} The player's ${en} has hit its natural limit and ${who.en} offers a Limit Break trial: train a bit more first, then come back to be tested. Make it feel like a mentor moment.`,
        beats: ['The mentor explains what the trial will demand, with a challenge in their eyes.', 'They tell the player to train up first and return when ready.'],
        choices: [C(0, `${who.en} looks at you like they have been waiting for this.`, `${who.ja}は待っていたかのような目でこちらを見ている。`, [
          O('grit', 'Accept the trial', '試練を受ける', `The player accepted the ${en} trial.`, 1, Q(id, 0)),
          O('nonchalant', 'Not yet', 'まだ早い', 'The player said they were not ready yet.', 0, { end: true })])] }),
      E({ id: id + '_trial', at: 'arrive', where: place, npc: d.npc, yui: false, force: true, cd: 1, when: () => qs(id).stage === 1 && npcHere(d.npc), title,
        setup: `${d.s2} The outcome is decided by the game (follow it exactly). A great result means a genuine Limit Break moment; otherwise the mentor says what is still missing.`,
        beats: ['The trial begins; the mentor watches without blinking.', 'The mentor delivers the verdict.'],
        choices: [C(0, 'The trial is about to start.', '試練が始まる。', [
          O('grit', 'Face the trial (minigame)', '試練に挑む（ミニゲーム）', `The player faced the ${en} trial.`, 1, { stat, base: .1, fx: res => {
            if (res && res.tier === 'great') { S.quests[id] = { stage: 2, day: S.day }; G.breakLimit(stat); G.addFact(`The player broke their ${en} limit in ${who.en}'s trial.`); } else G.addStatus('stress', 6); } }),
          O('nonchalant', 'Not ready, train more first', 'まだ準備不足', 'The player asked to postpone the trial.', 0, { end: true })])] }));
  });
})();
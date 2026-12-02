// js/world2.js: free-roam map (zones, more places), clothing spots, Haruki (cast, schedule, sprite)
// Load AFTER js/life.js
(() => {
  const { $, $$, S, clamp } = G, t = (...a) => G.t(...a), L = () => G.settings.lang;
  const el = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const P = G.PLACES, nm = k => G.STR[L()]['st_' + k];

  Object.assign(G.STR.en, {
    loc_washroom: 'School washroom', loc_home: 'Living room', zone_home: 'Home', zone_school: 'School', zone_town: 'Town',
    map_here: 'you are here', map_locked: 'locked', class_leave: 'You are in class. Skip it first if you really want to leave.', map_btn2: 'Map', map_busy: 'Wait for the story to finish first.'
  });
  Object.assign(G.STR.ja, {
    loc_washroom: '学校のお手洗い', loc_home: 'リビング', zone_home: '自宅', zone_school: '学校', zone_town: '町',
    map_here: '現在地', map_locked: '未解放', class_leave: '授業中です。本当に出たいなら先にサボってね。', map_btn2: '地図', map_busy: '物語が終わるまで待ってね。'
  });

  // ---------- more places and things to do there ----------
  const hw = () => G.homeworkSubject();
  const homework = { get train() { return hw(); }, min: 60, get en() { return `Do homework (1h) · ${G.STR.en['st_' + hw()]}`; }, get ja() { return `宿題をする（1時間）· ${G.STR.ja['st_' + hw()]}`; },
    prompt: 'The player does homework and fights the urge to check their phone. Narrate the session.', fx: { fatigue: 4, stress: 2 } };
  P.bedroom.acts.push(homework,
    { min: 45, en: 'Take a nap (45 min)', ja: '仮眠をとる（45分）', prompt: 'The player lies down for a short nap and drifts off. Narrate falling asleep and waking up groggy.', fx: { fatigue: -16, stress: -4 } },
    { min: 30, en: 'Take a long bath (30 min)', ja: 'ゆっくりお風呂（30分）', prompt: 'The player soaks in a hot bath and lets the day drain away. Narrate it.', fx: { stress: -14, fatigue: -3 } });
  P.home = { open: [0, 24], acts: [
    { min: 45, en: 'Watch TV (45 min)', ja: 'テレビを見る（45分）', prompt: 'The player slouches on the sofa and watches TV. Narrate the lazy show.', fx: { stress: -9, fatigue: 1 } },
    { min: 40, pay: [8, 14], en: 'Do chores for pocket money (40 min)', ja: 'お手伝いでお小遣い（40分）', prompt: 'The player does chores around the house for pocket money. Narrate it.', fx: { fatigue: 4, stress: 1 } }] };
  P.school_gate = { open: [6, 21], acts: [] };
  P.classroom = { open: [7, 19], acts: [{ get train() { return hw(); }, min: 50, get en() { return `Study at your desk (50 min) · ${G.STR.en['st_' + hw()]}`; }, get ja() { return `自分の席で勉強（50分）· ${G.STR.ja['st_' + hw()]}`; },
    prompt: 'The player studies at their desk in the quiet classroom after the others left. Narrate the session.', fx: { fatigue: 4, stress: 2 } }] };
  P.cafeteria = { open: [8, 17], acts: [{ min: 25, cost: 10, en: 'Buy lunch (10)', ja: 'お昼を買う (10)', prompt: 'The player buys lunch at the cafeteria and eats it among the noise. Narrate it.', fx: { fatigue: -4, stress: -4 } }] };
  P.rooftop = { open: [8, 19], lock: () => S.affection >= 6, lockText: () => 'Aff 6+', acts: [{ train: 'chill', min: 30, en: 'Stare at the sky (30 min) · Chill', ja: '空を眺める（30分）· まったり', prompt: 'The player lies on the rooftop and watches the clouds. Narrate the calm.', fx: { stress: -12, fatigue: -2 } }] };
  P.washroom = { open: [7, 19], acts: [{ min: 10, en: 'Freshen up (10 min)', ja: '身だしなみを整える（10分）', prompt: 'The player splashes water on their face and fixes their hair in the mirror. Narrate the quiet moment.', fx: { stress: -4 } }] };
  [['math', 'Study maths'], ['english', 'Study English'], ['science', 'Study science'], ['history', 'Study history']].forEach(([k, label]) => P.library.acts.push({ train: k, min: 60, en: `${label} (1h) · ${G.STR.en['st_' + k]}`, ja: `${G.STR.ja['st_' + k]}を勉強（1時間）`, prompt: `The player studies ${k} at a quiet library desk. Narrate the session.`, fx: { fatigue: 6, stress: 3 } }));
  P.riverside.acts.push({ train: 'arts', min: 50, en: 'Sketch the river (50 min) · Arts', ja: '川をスケッチ（50分）· 美術', prompt: 'The player sketches the river and the bridge in a notebook. Narrate the drawing.', fx: { fatigue: 3, stress: -6 } });

  // what each activity does to stress / fatigue (acts may also carry their own fx)
  const FX = [[/Take a walk/, { stress: -8 }], [/Skip stones/, { stress: -7 }], [/Pray/, { stress: -6 }], [/Draw a fortune/, { stress: -3 }], [/meditation/, { stress: -12, fatigue: -3 }],
    [/jellyfish/, { stress: -12 }], [/Goof around/, { stress: -8, fatigue: 3 }], [/Jog laps/, { fatigue: 10, stress: -5 }], [/Order a drink/, { stress: -4, fatigue: -3 }], [/Bake cookies/, { stress: -2, fatigue: 4 }],
    [/poker face/, { stress: -1, fatigue: 2 }], [/Photo booth/, { stress: -8, fatigue: 2 }], [/Rhythm cabinet/, { stress: -4, fatigue: 6 }]];
  G.applyAct = a => {
    let f = a.fx;
    if (!f) { f = {}; const en = String(a.en || ''); for (const [re, v] of FX) if (re.test(en)) { f = v; break; } if (a.train && f.fatigue == null) f = { ...f, fatigue: 5 }; if (a.pay && f.fatigue == null) f = { ...f, fatigue: Math.round((a.min || 60) / 12), stress: 2 }; }
    if (f.stress) G.addStatus('stress', f.stress); if (f.fatigue) G.addStatus('fatigue', f.fatigue);
  };

  // ---------- free-roam map ----------
  const ZONES = { school: ['school_gate', 'classroom', 'cafeteria', 'rooftop', 'washroom', 'library'], town: ['shopping', 'cafe', 'park', 'riverside', 'shrine', 'arcade', 'bookstore', 'aquarium'], home: ['bedroom', 'home'] };
  const zoneOf = id => Object.keys(ZONES).find(z => ZONES[z].includes(id)) || 'town';
  const moveCost = (a, b) => { if (a === b) return 0; const x = zoneOf(a), y = zoneOf(b); return x === y ? 5 : (x === 'home' || y === 'home') ? 20 : 15; };
  const ROAM = ['wake', 'commute', 'after', 'evening', 'night', 'skip', 'wwake', 'wam', 'wpm'];
  G.classBound = () => !S.eventRun && ['am', 'pm'].includes(G.story.slot().id);   // commute is NOT class
  G.canRoam = () => !S.eventRun && !S.phone && ROAM.includes(G.story.slot().id);
  G.ZONES = ZONES; G.zoneOf = zoneOf;
  G.mapList = () => {
    const h = Math.floor(S.minute / 60);
    return Object.keys(ZONES).flatMap(z => ZONES[z].filter(id => P[id]).map(id => { const p = P[id], locked = p.lock && !p.lock(); return { id, zone: z, open: h >= p.open[0] && h < p.open[1], locked: !!locked, lockText: locked && p.lockText ? p.lockText() : '', cost: moveCost(S.loc, id), here: id === S.loc }; }));
  };
  G.goTo = id => {
    if (G.story.busy()) return G.toast(t('map_busy'));
    if (!G.canRoam()) return G.toast(G.classBound() ? t('class_leave') : t('map_cant'));
    const info = G.mapList().find(p => p.id === id); if (!info || info.here || !info.open || info.locked) return;
    const early = !G.weekend() && ['wake', 'commute'].includes(G.story.slot().id) && zoneOf(id) === 'town';
    G.story.clearPrompt();                                   // hides stale lunch/after-school buttons
    const pop = $('#mapPop'); if (pop) pop.hidden = true;
    S.talk = null; S.loc = id; S.minute = Math.min(1439, S.minute + info.cost);
    if (early) G.toast(t('map_early'), 3200);
    const who = G.peopleAt(id).map(n => (n === 'yui' ? 'Yui' : G.CAST[n].en));
    const a = `The player arrives at: ${G.STR.en['loc_' + id]}. ${who.length ? 'Present: ' + who.join(', ') + '.' : 'Nobody the player knows is here.'} Narrate the arrival and the place at this hour, and let anyone present notice the player.${early ? ' It is a school morning and the player is heading AWAY from school: let the time pressure show.' : ''}`;
    G.save(); G.renderState(); G.story.update();
    if (G.story.arrive()) return;
    G.story.director(a);
  };

  G.openMap = () => {
    const pop = $('#mapPop');
    if (!G.canRoam()) { if (pop) pop.hidden = true; return G.toast(G.classBound() ? t('class_leave') : t('map_cant')); }
    if (!pop.hidden) { pop.hidden = true; return; }
    pop.innerHTML = `<span class="muted">${t('map_title')}</span>`; const list = G.mapList();
    Object.keys(ZONES).forEach(z => {
      pop.append(el('span', 'muted zone', t('zone_' + z)));
      list.filter(p => p.zone === z).forEach(p => {
        const b = el('button', 'chip-btn', `${esc(t('loc_' + p.id))} · ${p.here ? t('map_here') : t('map_min', p.cost)}${p.open ? '' : ' · ' + t('map_closed')}${p.locked ? ' · ' + (p.lockText || t('map_locked')) : ''}`);
        b.type = 'button'; b.disabled = !p.open || p.locked || p.here; b.addEventListener('click', () => { pop.hidden = true; G.goTo(p.id); }); pop.append(b);
      });
    });
    pop.hidden = false;
  };

  // ---------- clothes can only be changed at home or in the school washroom ----------
  G.canChange = () => ['bedroom', 'home', 'washroom'].includes(S.loc) && !S.phone;
  let lastLoc = S.loc;
  G.on('scene', () => {
    const b = $('#mapBtn'), ok = G.canRoam();
    if (b) b.hidden = !ok;
    if (!ok) { const p = $('#mapPop'); if (p) p.hidden = true; }
  });

  // ---------- Haruki: outgoing childhood friend ----------
  G.CAST.haruki = { en: 'Haruki', ja: 'ハルキ',
    brief: "Haruki Aoyama, 17, the player's childhood friend from next door and a classmate. OUTGOING, SUNNY, TEASING type: loud, warm and physically comfortable (links arms, ruffles hair, steals your food), uses a childhood nickname for the player and remembers every embarrassing story from when they were kids. Honest and direct, never in denial. The one thing she hides is how scared she is that the friendship could change. She likes Yui's spark and loves teasing her; she knows Yui is jealous and sometimes pokes it on purpose, but she is never cruel. NOT a tsundere.",
    voice: { en: 'energetic, casual, teasing ("hey you", "seriously?", pet names, big laughs)', ja: '元気で距離が近い女の子口調（〜じゃん、ねえねえ、あはは）' },
    react: { great: 'Haruki lights up, squeals, hugs the player and says exactly how proud she is.', flustered: 'Haruki laughs, goes a little pink, and covers it by shoving the player playfully.', corny: 'Haruki doubles over laughing, wipes a tear, and tells the player never to do that again (she will bring it up forever).' } };
  const pk = (arr, d, am) => arr[(d * 3 + (am ? 2 : 0) + d % 2) % arr.length];
  const hWhere = (d, h, we) => {
    if (!we) { if (h < 7 || h >= 19) return null; if (h < 9) return 'street'; if (h < 12) return 'classroom'; if (h < 13) return 'cafeteria'; if (h < 16) return 'classroom'; return pk(['park', 'shopping', 'cafe', 'riverside', 'library'], d, h < 17); }
    return h >= 10 && h < 20 ? pk(['shopping', 'park', 'cafe', 'riverside', 'shrine', 'library'], d + 2, h < 14) : null;
  };
  const where1 = G.where; G.where = id => (id === 'haruki' ? (S.flags.haruki_met ? hWhere(S.day, Math.floor(S.minute / 60), G.weekend()) : null) : where1(id));
  const pa1 = G.peopleAt; G.peopleAt = loc => { const l = pa1(loc); return !l.includes('haruki') && G.where('haruki') === loc ? [...l, 'haruki'] : l; };
  const hImg = () => { const im = new Image(); im.src = 'assets/haruki.png'; im.alt = 'Haruki'; im.className = 'yui npc portrait'; im.draggable = false; im.onerror = () => { im.style.visibility = 'hidden'; }; return im; };
  const ns1 = G.npcSprite; G.npcSprite = id => (id === 'haruki' ? hImg() : ns1(id));
  G.harukiLabel = () => { const b = S.rel.haruki || 0; return S.route === 'haruki' ? t('h_lbl')[4] : t('h_lbl')[b < 2.5 ? 0 : b < 5 ? 1 : b < 7.5 ? 2 : 3]; };
  Object.assign(G.STR.en, { h_lbl: ['Childhood friend', 'Best friend', 'Flirty close', 'Crush', 'Together'] });
  Object.assign(G.STR.ja, { h_lbl: ['幼なじみ', '大親友', 'ちょっと特別', '好きかも', '恋人'] });

  // Haruki's relationship is slower to build and feeds Yui's jealousy
  const nr0 = G.npcRel;
  G.npcRel = (id, d) => {
    if (id !== 'haruki') return nr0(id, d);
    if (!d) return;
    const m = G.statusMult(), g = d > 0 ? d * .6 * m.gain : d * m.neg, cap = S.flags.haruki_friend ? 6 : 10;
    S.rel.haruki = clamp((S.rel.haruki || 0) + g, 0, cap);
    if (g > 0 && S.affection >= 6 && S.route !== 'haruki') G.jealous(g * .7);
    G.toast(`${G.CAST.haruki[L()]} ${g > 0 ? '+' : ''}${Math.round(g * 10) / 10}`);
  };
  // duo scenes (Yui + Haruki on screen together) and "people you have met" for the character window
  G.on('scene', () => {
    const sc = $('#scene'); if (!sc) return;
    const ev = S.eventRun && G.allEvents().find(e => e.id === S.eventRun.id), duo = !!(ev && ev.duo);
    sc.dataset.duo = duo ? 1 : 0; $$('.npc.duo', sc).forEach(n => n.remove());
    if (duo) { const im = hImg(); im.classList.add('duo'); sc.insertBefore(im, $('#emote')); }
    Object.keys(G.CAST).forEach(id => { if (!S.met[id] && (G.where(id) === S.loc || S.talk === id)) S.met[id] = 1; });
  });
})();
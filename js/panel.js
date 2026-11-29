// js/panel.js: DoL-style info side panel (time, wallet, relationships, condition, skills, goals, quests, map) + character window
// Load LAST (after js/content.js)
(() => {
  const { $, $$, S, clamp } = G, t = (...a) => G.t(...a), L = () => G.settings.lang;
  const page = $('#storyPage'); if (!page) return;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const T = (en, ja) => ({ en, ja }), r1 = n => Math.round(n * 10) / 10, WX = { clear: '☀️', cloudy: '☁️', rain: '🌧️' };
  S.sideOn ??= true; S.sideOpen ||= { now: 1, rel: 1, cond: 1, goals: 1, quests: 1, skills: 0, map: 1 };

  Object.assign(G.STR.en, {
    info_btn: 'Info', cast_btn: 'Characters', sec_now: 'Today', sec_rel: 'Relationships', sec_cond: 'Condition', sec_skills: 'Skills', sec_goals: 'Daily goals', sec_quests: 'Quests', sec_map: 'Map',
    next_lv: 'Next', drift: 'She is drifting away. Talk to her!', jeal: "Yui's jealousy", route_h: 'Route: Haruki', route_y: 'Route: Yui', bond: 'Bond', g_acad: 'Academics', g_core: 'Core', g_tone: 'Tone',
    limit_hint: (n, p) => `⚡ Limit! Meet ${n} at ${p}`, last_exam: 'Last exam', no_quests: 'No active quests.', cast_title: 'Characters & Profile', unknown: '???', likes: 'Likes', dislikes: 'Dislikes',
    remembers: 'What she remembers', think: 'What she thinks of you', gifts_given: 'Gifts you gave', mood_today: 'Mood', you: 'You', stats_h: 'Your stats', stress_hint: 'High stress/fatigue: lower odds, slower affection, risk of a blackout. Rest, nap, bath or walk.', none: 'Nothing yet.', outfit_l: 'Outfit'
  });
  Object.assign(G.STR.ja, {
    info_btn: '情報', cast_btn: 'キャラ', sec_now: '今日', sec_rel: '関係', sec_cond: 'コンディション', sec_skills: 'スキル', sec_goals: 'デイリー目標', sec_quests: 'クエスト', sec_map: '地図',
    next_lv: '次', drift: '距離ができ始めている。話しかけよう！', jeal: 'ユイの嫉妬', route_h: 'ルート: ハルキ', route_y: 'ルート: ユイ', bond: '絆', g_acad: '学業', g_core: '基本', g_tone: '口調',
    limit_hint: (n, p) => `⚡ 限界！${p}の${n}に会おう`, last_exam: '前回の試験', no_quests: '進行中のクエストはありません。', cast_title: 'キャラクター情報', unknown: '？？？', likes: '好きなもの', dislikes: '苦手なもの',
    remembers: '覚えていること', think: 'あなたへの気持ち', gifts_given: 'あげたプレゼント', mood_today: '機嫌', you: 'あなた', stats_h: 'ステータス', stress_hint: 'ストレス・疲労が高いと成功率と好感度の伸びが下がり、倒れることも。休憩・仮眠・お風呂・散歩を。', none: 'まだありません。', outfit_l: '服装'
  });

  // ---------- side panel ----------
  const SECS = ['now', 'rel', 'cond', 'skills', 'goals', 'quests', 'map'];
  const side = document.createElement('aside'); side.id = 'sidePanel'; side.className = 'side'; side.setAttribute('aria-label', 'Info');
  side.innerHTML = `<div class="side-top"><button class="chip-btn" type="button" data-cast="yui"></button></div>` + SECS.map(k => `<details class="sec" data-k="${k}"><summary></summary><div class="sec-b"></div></details>`).join('');
  page.prepend(side); page.classList.toggle('side-on', !!S.sideOn);
  $$('details.sec', side).forEach(d => { d.open = !!S.sideOpen[d.dataset.k]; });
  side.addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.k) { S.sideOpen[d.dataset.k] = d.open ? 1 : 0; G.save(); } }, true);
  side.addEventListener('click', e => {
    const go = e.target.closest('[data-go]'), cast = e.target.closest('[data-cast]');
    if (go) G.goTo(go.dataset.go); else if (cast) G.openCast(cast.dataset.cast);
  });
  const hb = $('.head-btns', page), tog = document.createElement('button'), cb = document.createElement('button');
  [tog, cb].forEach(b => { b.type = 'button'; b.className = 'chip-btn'; }); tog.id = 'sideToggle'; cb.id = 'castBtn'; hb.prepend(tog, cb);
  tog.addEventListener('click', () => { S.sideOn = !S.sideOn; page.classList.toggle('side-on', S.sideOn); G.save(); });
  cb.addEventListener('click', () => G.openCast('yui'));

  const bar = (v, max, cls = '', extra = '') => `<div class="sbar ${cls}"><i style="width:${clamp(v / max * 100, 0, 100)}%"></i>${extra}</div>`;
  const kv = (a, b) => `<div class="kv"><b>${a}</b><span>${b}</span></div>`;
  const placeName = id => esc(t('loc_' + id));
  const sections = {
    now() {
      const sl = G.story.slot().id, subj = ['am', 'pm'].includes(sl) ? G.subjectNow() : null, o = G.OUTFITS && G.OUTFITS[S.outfit];
      return kv(`${t('day')} ${S.day} (${G.dow ? G.dow() : ''})`, `${G.clock()} ${WX[S.weather] || ''}`) + `<div>📍 ${placeName(S.phone ? 'yui_room' : S.loc)}</div><div>🪙 ${S.coins} · 💎 ${S.gems}</div>` +
        (subj ? `<div>📚 ${esc(t('class_now', t('st_' + subj)))}</div>` : '') + `<div>👕 ${esc(o ? o[L()] : S.outfit)}</div>`;
    },
    rel() {
      const si = G.stageIdx(S.affection), cur = G.STAGE_STARTS[si], nxt = G.STAGE_STARTS[si + 1];
      let h = kv('Yui', esc(t('stage')[si])) + bar(S.affRaw - cur, (nxt ?? cur + 1) - cur, 'pink') + `<div class="sm">♡ ${S.affection}/${G.AFF_MAX} · ${nxt ? `${t('next_lv')}: ${esc(t('stage')[si + 1])} (${nxt})` : t('stage_max')}</div>`;
      if (S.neglect >= 1) h += `<div class="warn">⚠ ${t('drift')}</div>`;
      if (S.flags.haruki_met) {
        h += kv('Haruki', esc(G.harukiLabel())) + bar(S.rel.haruki || 0, 10, 'teal') + `<div class="sm">${t('bond')} ${r1(S.rel.haruki || 0)}/10</div>`;
        if (S.jealous > .4) h += kv(`💢 ${t('jeal')}`, `${r1(S.jealous)}/10`) + bar(S.jealous, 10, 'red');
      }
      if (S.route) h += `<div class="tag">${t(S.route === 'haruki' ? 'route_h' : 'route_y')}</div>`;
      Object.keys(G.CAST).filter(id => id !== 'haruki' && S.met[id]).forEach(id => { h += kv(esc(G.CAST[id][L()]), `${S.rel[id] || 0}/10`); });
      return h;
    },
    cond() {
      return ['stress', 'fatigue'].map(k => kv(t(k), `${esc(G.statusName(k))} ${Math.round(S[k])}`) + bar(S[k], 100, k + (S[k] >= 75 ? ' hot' : ''))).join('') + (S.stress >= 60 || S.fatigue >= 60 ? `<div class="sm warn">${t('stress_hint')}</div>` : '');
    },
    skills() {
      const row = (k, capped) => {
        const lv = G.level(k), cap = capped ? G.capOf(k) : 10, lim = capped && G.atLimit(k), q = S.quests['lb_' + k], info = G.LB_INFO && G.LB_INFO[k];
        return `<div class="skill${lim ? ' limit' : ''}">${kv(esc(t('st_' + k)), `${lv}/${cap}${lim ? ' ⚡' : ''}`)}${bar(lv, 10, '', capped && cap < 10 ? `<u style="left:${cap * 10}%"></u>` : '')}` +
          (lim && info && (!q || q.stage < 0) ? `<div class="sm warn">${esc(t('limit_hint', G.CAST[info.npc][L()], t('loc_' + info.place)))}</div>` : '') + '</div>';
      };
      const ex = S.exams[S.exams.length - 1];
      return `<div class="gh">${t('g_acad')}</div>` + G.ACAD.map(k => row(k, true)).join('') + `<div class="gh">${t('g_core')}</div>` + ['charm', 'wit', 'grit', 'craft'].map(k => row(k, true)).join('') +
        `<div class="gh">${t('g_tone')}</div>` + G.VIBES.map(k => row(k, false)).join('') + (ex ? `<div class="sm">${t('last_exam')}: <b>${ex.g}</b> (${t('day')} ${ex.day})</div>` : '');
    },
    goals() { return (G.goalsView ? G.goalsView() : []).map(g => `<div class="goal${g.ok ? ' ok' : ''}">${g.ok ? '✓' : '☐'} ${esc(g.text)}${g.p ? ` (${g.p[0]}/${g.p[1]})` : ''}</div>`).join('') || `<div class="sm">${t('none')}</div>`; },
    quests() {
      const act = G.questList().filter(q => !q.done);
      return act.map(q => `<div class="quest"><b>📜 ${esc(q.title)}</b><div class="sm">${esc(q.hint)}</div></div>`).join('') || `<div class="sm">${t('no_quests')}</div>`;
    },
    map() {
      const list = G.mapList();
      return Object.keys(G.ZONES).map(z => `<div class="gh">${t('zone_' + z)}</div><div class="mapgrid">` + list.filter(p => p.zone === z).map(p =>
        `<button type="button" class="chip-btn mini${p.here ? ' here' : ''}" data-go="${p.id}"${!p.open || p.locked || p.here ? ' disabled' : ''}>${placeName(p.id)} <i>${p.here ? '●' : p.cost + 'm'}${!p.open ? ' ✕' : ''}</i></button>`).join('') + '</div>').join('');
    }
  };
  let queued = false;
  function render() {
    if (!page.classList.contains('show')) return;
    $('#sideToggle').textContent = '☰ ' + t('info_btn'); $('#castBtn').textContent = '👤 ' + t('cast_btn'); $('.side-top button', side).textContent = '👤 ' + t('cast_btn');
    SECS.forEach(k => { const d = $(`details[data-k="${k}"]`, side); $('summary', d).textContent = t('sec_' + k); $('.sec-b', d).innerHTML = sections[k](); });
  }
  G.sideRefresh = () => { if (queued) return; queued = true; setTimeout(() => { queued = false; render(); }, 30); };
  const show0 = G.pages.story.show; G.pages.story.show = on => { show0(on); if (on) render(); };
  G.on('scene', render); G.on('lang', render);

  // ---------- character window ----------
  const PROFILE = {
    yui: { img: 'assets/main-character.png', role: T('Classmate · Tsundere', 'クラスメイト・ツンデレ'), age: 17,
      bio: T('Proud, brash and easily flustered. She denies every feeling out loud and shows every one of them in small actions. Secretly curious about everything you do.', 'プライドが高くて強気で、すぐ動揺する。気持ちは口では全部否定するのに、行動では全部出てしまう。あなたのことが密かに気になっている。'),
      likes: T('Strawberry milk, stray cats, being right, desserts she calls "leftovers"', 'いちごミルク、野良猫、正論、「余り物」と言い張るお菓子'), dislikes: T('Being teased in public, one-word answers, early mornings', '人前でからかわれること、一言返事、朝早いこと') },
    haruki: { img: 'assets/haruki.png', role: T('Childhood friend · Classmate', '幼なじみ・クラスメイト'), age: 17,
      bio: T('Loud, sunny, physically affectionate. She has known you since you were five and uses every embarrassing story she owns. Honest to a fault, secretly scared that things might change.', '明るくて騒がしくて距離が近い。五歳からの付き合いで、恥ずかしい思い出は全部持っている。正直すぎるけど、関係が変わるのが少し怖い。'),
      likes: T('Street food, arcades, teasing Yui, old memories', '屋台のごはん、ゲーセン、ユイをからかうこと、昔の思い出'), dislikes: T('Being ignored, silence that lasts too long, homework', '無視されること、長すぎる沈黙、宿題') },
    mika: { role: T('Owner of Cafe Komorebi', 'カフェ木漏れ日のオーナー'), age: 26, bio: T('Warm big-sister type who notices what people do not say. Calls you kiddo.', '人が言えないことに気づく優しい姉御肌。あなたを「キッド」と呼ぶ。'), likes: T('Feeding people, gossip, cats', '人にごはんをあげること、噂話、猫'), dislikes: T('Dirty cups, kids skipping school', '汚れたカップ、サボり') },
    ren: { role: T('Classmate · Arcade regular', 'クラスメイト・ゲーセン常連'), age: 17, bio: T('Loud hype-man who turns everything into a bet. Gets serious when a friend is down.', '何でも賭けにするノリの良いムードメーカー。友達が落ち込むと真剣になる。'), likes: T('High scores, contests, snacks', 'ハイスコア、勝負、お菓子'), dislikes: T('Quitters, silence', '諦める人、静けさ') },
    haruka: { role: T('Student council president', '生徒会長'), age: 18, bio: T('Composed and deadpan. Emotion shows only in tiny actions. Sincere and loyal.', '冷静でドライ。感情は小さな仕草にしか出ない。誠実で義理堅い。'), likes: T('Tea, quiet libraries, rare books', 'お茶、静かな図書室、希少本'), dislikes: T('Noise, unfinished paperwork', '騒音、終わっていない書類') },
    sato: { role: T('Shopkeeper on the shopping street', '商店街のお店の主'), age: 70, bio: T('Salty, shrewd and funny. Hides life advice in complaints.', '口は悪いが目は確か。愚痴に人生の知恵を隠す。'), likes: T('Haggling, gossip, taiyaki', '値切り、噂話、たい焼き'), dislikes: T('Rude kids, wasted food', '失礼な子、食べ物の無駄') },
    kaito: { role: T('Basketball ace · Classmate', 'バスケ部のエース'), age: 17, bio: T('Smooth, friendly and a bit too confident. A fair rival, never a villain.', '爽やかで少し自信過剰。ライバルだけど悪者ではない。'), likes: T('Basketball, friendly competition', 'バスケ、正々堂々の勝負'), dislikes: T('Dirty play', '卑怯なプレー') }
  };
  const THINK = [
    T('Who? Oh. The classmate. Whatever.', '誰？ああ、クラスの人。別に。'), T('At least you remember my name. Barely.', '名前は覚えてるみたいね。ギリギリ。'), T('You are tolerable. Do not get used to hearing that.', 'まあ、悪くないわ。調子に乗らないでね。'),
    T('A friend. FRIEND. Stop smiling.', '友達。友達だからね。にやにやしないで。'), T('She keeps an eye on you more than she admits.', '認めないけど、いつもあなたを目で追っている。'), T('Her heart does something stupid when you talk to her.', 'あなたと話すと、心臓がおかしくなる。'),
    T('She is scared of how much she likes you.', '好きすぎて怖いくらい。'), T('She saves you a seat, always. Do not mention it.', 'いつも席を取っておく。言わないで。'), T('She would say it out loud now, with a blush.', '今なら赤くなりながら口に出せる。')];
  const REL = {
    yui: () => ({ label: t('stage')[G.stageIdx(S.affection)], val: S.affRaw, max: G.AFF_MAX, txt: `♡ ${S.affection}/${G.AFF_MAX}` }),
    haruki: () => ({ label: G.harukiLabel(), val: S.rel.haruki || 0, max: 10, txt: `${r1(S.rel.haruki || 0)}/10` })
  };
  const known = id => id === 'you' || id === 'yui' || !!S.met[id] || (id === 'haruki' && !!S.flags.haruki_met);
  let cur = 'yui', win;
  function pic(id) {
    if (id === 'you') return '<img src="assets/profile-avatar.png" alt="">';
    const p = PROFILE[id]; if (p && p.img) { const em = id === 'yui' ? ([...S.entries].reverse().find(e => e.k === 'y') || {}).em : ''; return `<img class="${em ? 'emo-' + em : ''}" src="${p.img}" alt="${esc(G.CAST[id] ? G.CAST[id].en : id)}">`; }
    return '<div class="sprite"></div>';
  }
  function view() {
    const id = cur, you = id === 'you', p = PROFILE[id], name = you ? S.username : (id === 'yui' ? 'Yui' : G.CAST[id][L()]);
    $$('.cast-list button', win).forEach(b => b.classList.toggle('on', b.dataset.id === id));
    $('.cast-pic', win).innerHTML = pic(id); if (!you && !(p && p.img)) $('.cast-pic .sprite', win).append(G.npcSprite(id));
    let h = `<h3>${esc(name)}</h3>`;
    if (you) {
      const o = G.OUTFITS && G.OUTFITS[S.outfit];
      h += `<div class="sm">${t('day')} ${S.day} · 🪙 ${S.coins} · 💎 ${S.gems} · ${t('outfit_l')}: ${esc(o ? o[L()] : S.outfit)}</div><h4>${t('stats_h')}</h4><div class="statgrid">` +
        [...G.ACAD, 'charm', 'wit', 'grit', 'craft'].map(k => `<span>${esc(t('st_' + k))}</span><b>${G.level(k)}/${G.capOf(k)}${G.atLimit(k) ? ' ⚡' : ''}</b>`).join('') + '</div>' +
        ['stress', 'fatigue'].map(k => kv(t(k), esc(G.statusName(k))) + bar(S[k], 100, k)).join('');
    } else {
      const r = (REL[id] || (() => ({ label: `${t('bond')} ${S.rel[id] || 0}/10`, val: S.rel[id] || 0, max: 10, txt: '' })))();
      h += `<div class="sm">${esc(p.role[L()])} · ${p.age}</div>${kv(esc(r.label), r.txt || '')}${bar(r.val, r.max, id === 'yui' ? 'pink' : 'teal')}<p>${esc(p.bio[L()])}</p><div class="sm"><b>${t('likes')}:</b> ${esc(p.likes ? p.likes[L()] : '')}</div><div class="sm"><b>${t('dislikes')}:</b> ${esc(p.dislikes ? p.dislikes[L()] : '')}</div>`;
      if (id === 'yui') {
        h += `<h4>${t('think')}</h4><p class="quote">${esc(THINK[G.stageIdx(S.affection)][L()])}</p><div class="sm">${t('mood_today')}: ${esc(t('mood')[G.moodId()].label)}</div>`;
        if (S.jealous > .4 && S.flags.haruki_met) h += kv(`💢 ${t('jeal')}`, `${r1(S.jealous)}/10`) + bar(S.jealous, 10, 'red');
        h += `<h4>${t('remembers')}</h4><ul>${[...S.memories.slice(0, 5), ...S.storyFacts.slice(0, 4)].map(m => `<li>${esc(m)}</li>`).join('') || `<li>${t('none')}</li>`}</ul><h4>${t('gifts_given')}</h4><div class="sm">${esc(S.gifts.slice(-8).join(', ')) || t('none')}</div>`;
      } else if (id === 'haruki') {
        const f = S.storyFacts.filter(x => /Haruki/.test(x)).slice(0, 5);
        h += `<h4>${t('remembers')}</h4><ul>${f.map(m => `<li>${esc(m)}</li>`).join('') || `<li>${t('none')}</li>`}</ul>` + (S.route ? `<div class="tag">${t(S.route === 'haruki' ? 'route_h' : 'route_y')}</div>` : '');
      }
    }
    $('.cast-info', win).innerHTML = h;
  }
  function buildWin() {
    win = document.createElement('div'); win.id = 'castPanel'; win.className = 'overlay'; win.hidden = true; win.setAttribute('role', 'dialog'); win.setAttribute('aria-modal', 'true');
    win.innerHTML = `<div class="card cast-card"><div class="card-head"><h2></h2><button class="x-btn" data-close aria-label="Close">✕</button></div><div class="cast-body"><div class="cast-list"></div><div class="cast-view"><div class="cast-pic"></div><div class="cast-info"></div></div></div></div>`;
    G.game.appendChild(win);
    win.addEventListener('click', e => {
      if (e.target === win || e.target.closest('[data-close]')) return close();
      const b = e.target.closest('.cast-list button'); if (b && !b.disabled) { cur = b.dataset.id; view(); }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && win && !win.hidden) close(); });
  }
  function close() { win.classList.add('closing'); setTimeout(() => { win.hidden = true; win.classList.remove('closing'); }, 200); }
  G.openCast = (id = 'yui') => {
    if (!win) buildWin(); cur = known(id) ? id : 'yui';
    $('h2', win).textContent = t('cast_title');
    $('.cast-list', win).innerHTML = ['you', 'yui', 'haruki', 'mika', 'ren', 'haruka', 'sato', 'kaito'].map(k => `<button type="button" data-id="${k}"${known(k) ? '' : ' disabled'}>${known(k) ? esc(k === 'you' ? S.username : k === 'yui' ? 'Yui' : G.CAST[k][L()]) : t('unknown')}</button>`).join('');
    win.classList.remove('closing'); win.hidden = false; view(); $('.x-btn', win).focus();
  };
  const go0 = G.go; G.go = (route, ev) => (route === '/profile' ? G.openCast('you') : go0(route, ev)); // the home screen avatar opens your profile
  render();
})();
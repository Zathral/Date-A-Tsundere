// js/audio2.js: file music (crossfaded loops, fade to silence), comedy gags, reply cues
// Load AFTER js/arc.js and BEFORE js/arc2.js
(() => {
  const { $, clamp, S } = G;

  // ---------- music ----------
  const TRACKS = {              // id -> { vol: mix level 0-1, native: true if the file already loops seamlessly, file: other filename }
    daily: {}, school: {}, town: {}, cafe: {}, park: {}, shrine: {}, night: {}, rain: { vol: .8 },
    comedy: {}, beach: {}, festival: {}, soft: {}, sad: {}, tension: {}, danger: {}, storm: {}, obon: {}, lanterns: {}
  };
  const LOOP_FADE = 3, BASE = 'assets/music/';
  const LOC = { bedroom: 'daily', home: 'daily', yui_home: 'daily', yui_room: 'night', street: 'school', school_gate: 'school', classroom: 'school', cafeteria: 'school', washroom: 'school',
    rooftop: 'soft', library: 'soft', cafe: 'cafe', shopping: 'town', park: 'park', riverside: 'park', shrine: 'shrine', arcade: 'comedy', bookstore: 'soft', aquarium: 'soft',
    beach: 'beach', grave: 'shrine', gym: 'tension', storeroom: 'tension' };
  const vol = () => (G.settings.mute ? 0 : G.settings.master / 100) * G.settings.music / 100;
  const M = G.music = { want: undefined, evMus: undefined, decks: [], unlocked: false, cue: null, mark: 0 };
  M.LOC = LOC; M.TRACKS = TRACKS;
  const kill = e => { e._dead = true; e.pause(); e.removeAttribute('src'); };
  const spawn = d => {
    const o = TRACKS[d.id] || {}, e = new Audio(BASE + (o.file || d.id + '.mp3'));
    e.preload = 'auto'; e.loop = !!o.native; e.volume = 0;
    e.addEventListener('error', () => { if (!e._dead) d.bad = true; });   // missing file: the procedural music takes over again
    d.els.push(e); if (M.unlocked) e.play().catch(() => {});
  };
  // id: a track id, or 'silence' / null to fade everything out
  M.set = (id, o = {}) => {
    if (id === 'silence' || !id) id = null; else if (!TRACKS[id]) return;
    if (M.want === id) return;
    M.want = id;
    const fade = o.fade ?? (id ? 2.5 : 1.4);
    M.decks.forEach(d => { d.target = 0; d.rate = 1 / fade; });
    if (id) { const d = { id, gain: 0, target: 1, rate: 1 / fade, els: [], bad: false }; M.decks.push(d); spawn(d); }
  };
  setInterval(() => {
    M.decks.forEach(d => {
      const o = TRACKS[d.id] || {}, step = .1 * d.rate;
      d.gain = d.target > d.gain ? Math.min(d.target, d.gain + step) : Math.max(d.target, d.gain - step);
      d.els.forEach(e => {
        if (M.unlocked && e.paused && !e.ended && !d.bad) e.play().catch(() => {});
        const len = e.duration, pos = e.currentTime; let env = isFinite(len) && len > 0 ? 1 : 0;
        if (env && !o.native) {                                   // fade in at the start of a lap, out at the end; the next lap starts as this one fades
          const lf = Math.min(LOOP_FADE, len / 3);
          env = clamp(Math.min(pos / lf, (len - pos) / lf), 0, 1);
          if (!e._next && len - pos <= lf + .05) { e._next = true; spawn(d); }
        }
        e.volume = clamp(vol() * (o.vol ?? 1) * d.gain * env, 0, 1) || 0;
      });
      d.els = d.els.filter(e => { const gone = e._dead || e.ended; if (gone) kill(e); return !gone; });
    });
    M.decks = M.decks.filter(d => { const keep = d.target > 0 || d.gain > 0; if (!keep) d.els.forEach(kill); return keep; });
    const cur = M.decks.find(d => d.id === M.want && d.target > 0);
    G.musicFile = M.want === null || !!(cur && !cur.bad);        // read by core.js: procedural music stays off while we own the music
  }, 100);

  // ---------- which track plays ----------
  G.curEvent = () => S.eventRun && G.allEvents().find(e => e.id === S.eventRun.id);
  let evId = null;
  function mood() {
    const ev = G.curEvent();
    if (ev) { if (evId !== ev.id) { evId = ev.id; M.evMus = ev.mus; } if (M.evMus !== undefined) return M.evMus; }
    else { evId = null; M.evMus = undefined; }
    if (G.route !== '/chat') return 'daily';
    const loc = S.phone ? 'yui_room' : S.loc, h = Math.floor(S.minute / 60);
    if (S.arcF && S.arcF.cold) return 'sad';
    if (S.weather === 'rain' && ['street', 'school_gate', 'park', 'riverside', 'shopping', 'rooftop', 'shrine'].includes(loc)) return 'rain';
    if ((h >= 21 || h < 5) && ['bedroom', 'home', 'yui_room', 'yui_home'].includes(loc)) return 'night';
    return LOC[loc] || 'daily';
  }
  const apply = o => M.set(mood(), o);
  G.on('scene', () => apply()); G.on('route', () => apply());
  const unlock = () => { M.unlocked = true; M.decks.forEach(d => d.els.forEach(e => e.play().catch(() => {}))); apply(); };
  addEventListener('pointerdown', unlock, { once: true, passive: true }); addEventListener('keydown', unlock, { once: true });

  // ---------- sound effects: assets/sfx/<name>.mp3 if present, otherwise a synth fallback ----------
  let ctx;
  const ac = () => { if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (C) ctx = new C(); } if (ctx && ctx.state === 'suspended') ctx.resume(); return ctx; };
  const sv = () => (G.settings.mute ? 0 : G.settings.master / 100) * G.settings.sfx / 100;
  const tone = (type, f0, f1, d, peak) => {
    const c = ac(); if (!c) return; const t0 = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + d);
    g.gain.setValueAtTime(Math.max(.0002, peak * sv()), t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + d + .05);
  };
  const noise = (d, peak, lp) => {
    const c = ac(); if (!c) return; const n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t0 = c.currentTime;
    s.buffer = b; f.type = 'lowpass'; f.frequency.value = lp; g.gain.setValueAtTime(Math.max(.0002, peak * sv()), t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t0);
  };
  const SYN = {
    thud: () => { tone('sine', 140, 40, .3, .9); noise(.14, .5, 900); },
    boing: () => { tone('sine', 220, 760, .12, .5); setTimeout(() => tone('sine', 760, 190, .38, .5), 110); },
    crash: () => { noise(.8, .8, 7000); tone('sawtooth', 320, 60, .45, .25); },
    dun: () => { tone('sawtooth', 110, 100, .9, .3); tone('sawtooth', 82, 76, .9, .3); },
    slip: () => { tone('sine', 300, 1400, .22, .5); setTimeout(() => noise(.12, .5, 700), 230); },
    thunder: () => { noise(1.8, 1, 450); tone('sine', 64, 30, 1.3, .7); }
  };
  const probe = {};
  G.sfxPlay = name => {
    if (sv() <= 0) return;
    const syn = () => { try { SYN[name] && SYN[name](); } catch { /* audio is optional */ } };
    if (probe[name] === 'no') return syn();
    const a = new Audio(`assets/sfx/${name}.mp3`); a.volume = clamp(sv(), 0, 1);
    a.addEventListener('error', () => { probe[name] = 'no'; syn(); }, { once: true });
    a.play().catch(() => {});
  };

  // ---------- gags: shake + sound + pop-up word ----------
  const GAGS = { quake: ['fx-thud', null], thud: ['fx-thud', 'thud'], bonk: ['fx-shake', 'boing'], boing: ['fx-shake', 'boing'], crash: ['fx-shake', 'crash'],
    slip: ['fx-shake', 'slip'], dun: ['fx-thud', 'dun'], boom: ['fx-rumble', 'thunder'] };
  G.word = text => {
    const sc = $('#scene'); if (!sc || !text) return;
    const w = document.createElement('div'); w.className = 'sfx-word'; w.textContent = text;
    w.style.left = 18 + Math.random() * 40 + '%'; w.style.top = 14 + Math.random() * 24 + '%'; w.style.setProperty('--r', (Math.random() * 16 - 8) + 'deg');
    sc.append(w); w.addEventListener('animationend', () => w.remove(), { once: true });
  };
  G.gag = (name, text) => {
    const [cls, snd] = GAGS[name] || GAGS.thud, lay = $('.layout'), sc = $('#scene');
    if (!G.settings.reduceMotion) {
      if (lay) { lay.classList.remove('fx-shake', 'fx-thud', 'fx-rumble'); void lay.offsetWidth; lay.classList.add(cls); clearTimeout(lay._t); lay._t = setTimeout(() => lay.classList.remove(cls), 1200); }
      if (name === 'boom' && sc) { sc.classList.remove('flash'); void sc.offsetWidth; sc.classList.add('flash'); setTimeout(() => sc.classList.remove('flash'), 400); }
    }
    if (snd) G.sfxPlay(snd);
    if (text) G.word(text);
  };
  G.shake = () => G.gag('quake');                      // story.js calls this when an event starts

  // ---------- cues: { gag, word, mus, fade, delay } fire when the next reply STARTS typing ----------
  const log = $('#log'), started = () => (log ? log.querySelectorAll('.entry.yui.started').length : 0);
  const word = w => (w && typeof w === 'object' ? w[G.settings.lang] || w.en : w);
  function fire(c) {
    if ('mus' in c) { M.evMus = c.mus; apply({ fade: c.fade }); }
    const go = () => { if (c.gag) G.gag(c.gag, word(c.word)); else if (c.word) G.word(word(c.word)); };
    c.delay ? setTimeout(go, c.delay) : go();
  }
  G.queueCue = spec => { M.cue = { ...(M.cue || {}), ...spec }; M.mark = started(); };
  if (log) new MutationObserver(() => {
    if (!M.cue) return;
    if (started() < M.mark) M.mark = started();
    if (started() > M.mark) { const c = M.cue; M.cue = null; fire(c); }
  }).observe(log, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  const cx0 = G.ctxExtra;                               // event.cues[k] = cue for reply k (0 = opening, 1 = first beat, ...)
  G.ctxExtra = c => {
    const er = S.eventRun, spec = c.ev && c.ev.cues && er ? c.ev.cues[er.k] : null;
    if (spec) G.queueCue(spec);
    return cx0 ? cx0(c) : {};
  };
})();
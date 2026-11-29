// js/story.js: immersive story page, day cycle, event beats, gifts, streaming Gemini roleplay
(() => {
  const { $, $$, clamp, S } = G, t = (...a) => G.t(...a), L = () => G.settings.lang;
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const EMOTES = { anger: '💢', blush: '>///<', love: '♡', note: '♪', dots: '…', sweat: '💦', spark: '✦' };
  const SPRITES = {}; // optional per-emotion art, e.g. { smug: 'assets/yui/smug.png' }
  const OUTDOOR = ['street', 'school_gate', 'park', 'rooftop'], WX = { clear: '☀️', cloudy: '☁️', rain: '🌧️' };
  const DAILY_Q = ['What did you eat for breakfast?', 'What is your favourite food?', 'What do you do when you cannot sleep?', 'Which subject do you secretly like?',
    'What is something you are bad at?', 'If you had a free weekend, where would you go?', 'What music do you listen to?', 'What is your favourite season?'];

  // ---------- day cycle ----------
  const SLOTS = [
    { id: 'wake', start: 420, end: 470, turns: 3, loc: 'bedroom', yui: false, note: 'The player wakes up at home. Yui is NOT here. Narrate the room and morning light, and that school starts soon.' },
    { id: 'commute', start: 470, end: 510, turns: 3, loc: 'street', yui: true, note: 'The player walks to school. Yui is spotted ahead on the same route or at the crossing.' },
    { id: 'am', start: 510, end: 720, turns: 5, loc: 'classroom', yui: true, note: 'Morning classes. Yui sits near the player. Whispers, passed notes, teachers droning.' },
    { id: 'lunch', start: 735, end: 795, turns: 4, loc: null, choose: 'lunch', yui: true, note: 'Lunch break.' },
    { id: 'pm', start: 795, end: 945, turns: 4, loc: 'classroom', yui: true, note: 'Afternoon classes. Sleepy warm atmosphere.' },
    { id: 'after', start: 945, end: 1110, turns: 5, loc: null, choose: 'after', yui: true, note: 'After school.' },
    { id: 'evening', start: 1110, end: 1320, turns: 3, loc: 'home', yui: false, note: 'Evening at home. Yui is NOT here. Dinner, homework, the quiet house.' },
    { id: 'night', start: 1320, end: 1380, turns: 99, loc: 'bedroom', choose: 'night', yui: false, note: 'Late night in the bedroom. Yui is NOT here unless the player texts her.' },
    // dynamic slot used when the player skips class (start time is S.skipStart)
    { id: 'skip', start: 0, end: 945, turns: 3, loc: null, choose: 'map', yui: false, next: 5, fixed: 25, note: 'The player is skipping school and is free to wander town. Yui is NOT here; she is still at school.' }
  ];
  const CHOICES = {
    lunch: [{ loc: 'cafeteria', k: 'lunch_cafeteria' }, { loc: 'rooftop', k: 'lunch_rooftop', minAff: 6 }, { loc: 'classroom', k: 'lunch_classroom' }],
    after: [{ loc: 'park', k: 'after_park' }, { loc: 'library', k: 'after_library' }, { act: 'map', k: 'after_map' }, { skip: true, k: 'after_home' }],
    map: [{ act: 'map', k: 'after_map' }, { skip: true, k: 'stay_home' }],
    night: [{ act: 'text', k: 'night_text' }, { act: 'sleep', k: 'night_sleep' }, { act: 'map', k: 'after_map' }]
  };
  const STAGE_BRIEF = [
    'You barely know the player. Guarded, curt, a bit dismissive. Tiny cracks of curiosity that you cover up immediately.',
    'You are getting used to the player. You still snap, but you ask small questions and pretend it is only to fill the silence.',
    'You consider the player a friend but will never say so. You tease, get flustered by compliments, and bring up things they told you before.',
    'You care a lot. Embarrassed easily, your harsh words are clearly softer. You slip and say sweet things, then panic.',
    'You are deeply fond of the player but still tsundere. Vulnerable moments happen, then you retreat into denial.'];
  const MOOD_BRIEF = { tired: 'Sleepy and grumpy: short sentences, yawns, low patience.', annoyed: 'Prickly and snappy, but secretly still listening.', happy: 'Secretly in a good mood; softer than usual and she hates that it shows.' };

  const PACE = 1; // 1 = slow (old default was 2 = even slower). Lower = faster days (fewer turns per part of the day)
  const WE = [
    { id: 'wwake', start: 480, end: 540, turns: 3, loc: 'bedroom', yui: false, note: 'Weekend morning, no school. The player wakes up late at home. Yui is NOT here. Narrate the lazy morning and the free day ahead.' },
    { id: 'wam', start: 540, end: 780, turns: 6, loc: null, choose: 'map', yui: true, note: 'A free weekend morning in town.' },
    { id: 'wpm', start: 780, end: 1080, turns: 6, loc: null, choose: 'map', yui: true, note: 'A free weekend afternoon in town.' }];
  [...SLOTS, ...WE].forEach(s => { if (s.turns < 99) s.turns *= PACE; });
  const WE_SLOTS = [...WE, SLOTS[6], SLOTS[7]];
  const DOW = { en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], ja: ['月', '火', '水', '木', '金', '土', '日'] };
  G.weekend = () => (S.day - 1) % 7 >= 5;
  G.dow = () => DOW[L()][(S.day - 1) % 7];
  const slot = () => (G.weekend() ? WE_SLOTS : SLOTS)[S.slot];
  const present = () => !!S.eventRun || S.phone || !!S.talk || (slot().yui && (G.yuiHere ? G.yuiHere() : true));
  const activeEvent = () => S.eventRun && [...G.EVENTS, ...(G.NPC_EVENTS || [])].find(e => e.id === S.eventRun.id);
  let busy = false, rendered = false, lastSpeech = '';

  // ---------- DOM ----------
  const page = el('section', 'page story', `
    <div class="scene" id="scene"><div class="env" id="env"></div><img class="yui" id="yui" alt="Yui" src="assets/main-character.png"><div class="emote" id="emote" aria-hidden="true"></div>
      <div class="scene-hud"><span class="chip" id="hudLoc"></span><span class="chip" id="hudTime"></span><span class="chip" id="hudWx"></span></div></div>
    <div class="panel"><div class="panel-head"><div><h2 class="chat-title" data-t="chat_title"></h2><div class="sub" id="hudStage"></div></div>
      <div class="head-btns"><button class="chip-btn" data-route="/home" data-t="home_btn"></button><button class="chip-btn" data-route="/menu" data-t="menu_btn"></button></div></div>
      <div class="log" id="log" role="log" aria-live="polite"></div><div class="choices" id="choices" hidden></div>
      <div class="toolbar"><button class="chip-btn" id="giftBtn" type="button"></button><button class="chip-btn" id="moveBtn" type="button"></button></div>
      <div class="gift-pop" id="giftPop" hidden></div>
      <form class="composer" id="composer"><input id="said" maxlength="300" autocomplete="off" aria-label="Message"><button type="submit" class="send" id="sendBtn"></button></form></div>`);
  page.id = 'storyPage'; G.game.appendChild(page);
  const log = $('#log', page), box = $('#choices', page), said = $('#said', page);

  const labelUi = () => {
    said.placeholder = t('placeholder'); $('#sendBtn', page).textContent = t('send'); $('#giftBtn', page).textContent = '🎁 ' + t('gift');
    const nx = slot().id === 'night' ? (S.phone ? t('night_sleep') : '') : t('next_' + slot().id); const mb = $('#moveBtn', page);
    mb.textContent = nx ? '⏩ ' + nx : ''; mb.hidden = !nx;
    const sk = $('#skipBtn', page); sk.textContent = '🚪 ' + t('skip_btn'); sk.hidden = !canSkip();
    $('#hudStage', page).textContent = `${t('stage')[G.stageIdx(S.affection)]} · ♡ ${S.affection}/${G.AFF_MAX} · ${t('slot_' + slot().id)}`;
  };
  const setBusy = b => { busy = b; said.disabled = b; $('#sendBtn', page).disabled = b; $('#moveBtn', page).disabled = b || !!S.pendingChoice || !!S.eventRun; $('#giftBtn', page).disabled = b; };
  
  let px;
  function updateScene() {
    const hour = Math.floor(S.minute / 60), sc = $('#scene', page), loc = S.phone ? 'yui_room' : S.loc;
    (px ||= G.pixelMount($('#env', page))).set(loc, hour, S.weather);
    sc.dataset.wx = S.weather; sc.dataset.out = OUTDOOR.includes(S.loc) && !S.phone ? 1 : 0;
    $('#hudLoc', page).textContent = t('loc_' + loc); $('#hudTime', page).textContent = `${t('day')} ${S.day} (${G.dow()}) · ${G.clock()}`; $('#hudWx', page).textContent = WX[S.weather] || '';
    $('#yui', page).classList.toggle('away', !present());
    labelUi(); G.renderState();
    G.emit('scene');
  }
  function setEmotion(em, emote) {
    const y = $('#yui', page); y.className = y.className.replace(/\bemo-\w+/g, '').trim() + ' emo-' + em;
    if (SPRITES[em]) y.src = SPRITES[em];
    const e = $('#emote', page); e.textContent = EMOTES[emote] || ''; e.classList.remove('pop'); void e.offsetWidth; if (emote) e.classList.add('pop');
  }

  // ---------- log rendering ----------
  const scrollEnd = () => { log.scrollTop = log.scrollHeight; };
  function addPlayer(text) { log.append(el('div', 'entry player', esc(text))); scrollEnd(); }
  function addSep(text) { log.append(el('div', 'entry sep', esc(text))); scrollEnd(); }
  function addStatic(e) {
    if (e.k === 'p') return addPlayer(e.text);
    if (e.k === 's') return addSep(e.text);
    if (e.k !== 'y') return;
    log.append(el('div', 'entry yui', `<p class="entry-n">${esc(e.n || '')}</p>${e.s ? `<div class="entry-s"><span class="who">${esc(e.who || 'Yui')}</span><span class="txt">${esc(e.s)}</span></div>` : ''}${e.t && L() === 'ja' && G.settings.subs ? `<p class="entry-t">${esc(e.t)}</p>` : ''}`));
  }
  const newYuiEntry = () => {
    const d = el('div', 'entry yui', `<div class="typing" aria-label="${t('thinking')}"><i></i><i></i><i></i></div>`);
    log.append(d); scrollEnd();
    setTimeout(() => { if (d.isConnected && !d.classList.contains('started')) d.append(el('div', 'slow-hint', esc(t('slow')))); }, 8000);
    return d;
  };

  // typewriter that follows a streaming transcript (narration -> speech -> translation)
  function typewriter(root) {
    const T = { n: { el: $('.entry-n', root) }, s: { el: $('.txt', root) }, t: { el: $('.entry-t', root) } }, order = ['n', 's', 't'];
    order.forEach(k => Object.assign(T[k], { target: '', pos: 0, closed: false }));
    let acc = 0, last = performance.now(), ended = false, skip = false, resolve; const done = new Promise(r => { resolve = r; });
    root.addEventListener('click', () => { skip = true; });
    const loop = now => {
      const dt = Math.min(.1, (now - last) / 1000); last = now;
      const fast = skip || G.cps() === Infinity || document.hidden; let budget;
      if (fast) budget = Infinity; else { acc += dt * G.cps(); budget = Math.floor(acc); acc -= budget; }
      let finished = true;
      for (const k of order) {
        const x = T[k];
        if (x.pos < x.target.length) {
          const step = Math.min(x.target.length - x.pos, budget); x.pos += step; budget -= step;
          x.el.textContent = x.target.slice(0, x.pos); root.classList.add('has-' + k, 'started');
        }
        if (x.pos < x.target.length || !(x.closed || ended)) { finished = false; break; }
      }
      scrollEnd();
      if (finished && ended) return resolve();
      schedule(loop);
    };
    const schedule = f => (document.hidden ? setTimeout(() => f(performance.now()), 200) : requestAnimationFrame(f));
    schedule(loop);
    return {
      feed(p) { order.forEach(k => { const show = k !== 't' || (L() === 'ja' && G.settings.subs); T[k].target = show ? p[k].text : ''; T[k].closed = p[k].closed; }); },
      end() { ended = true; root.classList.add('started'); }, done
    };
  }

  // ---------- tagged reply parser (works on partial streams) ----------
  function parseTagged(txt) {
    const get = tag => {
      const i = txt.indexOf(`<${tag}>`); if (i < 0) return { text: '', closed: false };
      const s = i + tag.length + 2, j = txt.indexOf(`</${tag}>`, s), raw = j < 0 ? txt.slice(s) : txt.slice(s, j);
      let text = raw.replace(/<[^>]*$/, '').replace(/^\s+/, ''); if (j >= 0) text = text.replace(/\s+$/, '');
      return { text, closed: j >= 0 };
    };
    const out = { n: get('n'), s: get('s'), t: get('t'), m: get('m') };
    if (!txt.includes('<n>') && !txt.includes('<s>') && txt.trim() && !/^\s*<[a-z]*$/.test(txt)) out.s = { text: txt.trim(), closed: false };
    return out;
  }
  const parseMeta = m => { try { return JSON.parse(m.text.replace(/```json|```/g, '')); } catch { return {}; } };
  G._parseTagged = parseTagged;

  // ---------- Gemini streaming with model fallback ----------
  async function streamGemini(system, contents, onText) {
    const key = G.getKey(); let full = '', err; const sleep = ms => new Promise(r => setTimeout(r, ms));
    for (const model of G.MODELS) {
      for (let attempt = 0; attempt < 2; attempt++) {
        const ctrl = new AbortController(); let timer = setTimeout(() => ctrl.abort(), 60000); const hard = setTimeout(() => ctrl.abort(), 180000); // 60s to the first chunk, 30s gaps after that
        try {
          const r = await fetch(`${G.API}/models/${model}:streamGenerateContent?alt=sse`, {
            method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
            body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig: { temperature: 1, maxOutputTokens: 1400 } })
          });
          if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { status: r.status, detail: (await r.text()).slice(0, 300) });
          const reader = r.body.getReader(), dec = new TextDecoder(); let buf = '';
          for (;;) {
            const { done, value } = await reader.read(); if (done) break;
            clearTimeout(timer); timer = setTimeout(() => ctrl.abort(), 30000);
            buf += dec.decode(value, { stream: true }); let i;
            while ((i = buf.indexOf('\n')) >= 0) {
              const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
              if (!line.startsWith('data:')) continue;
              try {
                const d = JSON.parse(line.slice(5)), tx = (d.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
                if (tx) { full += tx; onText(full); }
              } catch { /* partial json line */ }
            }
          }
          clearTimeout(timer); clearTimeout(hard);
          if (!full) throw new Error('Empty reply');
          return { text: full, model };
        } catch (e) {
          clearTimeout(timer); clearTimeout(hard); err = e; console.warn(`[${model}#${attempt}]`, e.message, e.detail || '');
          if (full) return { text: full, model };                                                        // keep a partial reply
          if (e.status === 401 || e.status === 403 || /API key|API_KEY/i.test(e.detail || '')) throw e;  // key problem: retrying will not help
          if (e.name === 'AbortError' || (e.status && e.status < 500 && e.status !== 429)) break;         // too slow / bad request: use the fallback model
          if (attempt === 0) await sleep(e.status === 429 ? 2500 : 1200);                                // overloaded: wait, retry once
        }
      }
    }
    throw err || new Error('All models failed');
  }


  // ---------- prompt ----------
  function buildSystem(c) {
    const lang = L(), si = G.stageIdx(S.affection), sl = slot(), ev = c.ev, loc = G.STR.en['loc_' + (S.phone ? 'yui_room' : S.loc)];
    const langRule = lang === 'ja'
      ? 'Write the narration and Yui\'s speech in natural Japanese (casual tsundere speech: べ、別に…, ばか, 〜なんだから). Put a short natural English translation of narration+speech in <t>.'
      : 'Write in English, with the occasional Japanese interjection from Yui (e.g. べ、別に, ばか). Leave <t> empty.';
    return `You are the narrator and Yui in an immersive, wholesome high-school slice-of-life dating sim. Yui is a 17-year-old Japanese classmate and a classic tsundere: proud, brash, easily flustered, quick to deny her feelings ("I-it's not like...", "b-baka"), but secretly curious about the player and caring. The player is a classmate${S.username ? ` called "${S.username}"` : ''}. Make it feel like a story, not a chatbot.

SCENE NOW: day ${S.day}, ${G.clock()} (${G.period(Math.floor(S.minute / 60))}), weather: ${S.weather}, location: ${loc}. Phase of day: ${sl.id}. ${sl.note}
${S.phone ? 'The player is TEXTING Yui from home late at night. Yui is in her own room, answering on her phone: her speech is her text messages, and the narration shows her room and reactions as the player imagines them.' : ''}
YUI PRESENT: ${present() ? 'yes' : 'NO. She is not here: leave <s> empty and narrate only the environment, the time passing and the player\'s surroundings.'}
RELATIONSHIP: ${G.tl('en', 'stage')[si]} (affection ${S.affection}/${G.AFF_MAX}). ${(G.STAGE_BRIEF || STAGE_BRIEF)[si]}
MOOD: ${MOOD_BRIEF[G.moodId()]} Time-of-day matters: grumpy and half-asleep in the morning, softer and more guarded-down late at night.
${ev ? `SPECIAL EVENT: "${ev.title.en}". ${ev.setup}` : ''}${c.beat ? `\nSTORY BEAT FOR THIS REPLY (make it happen naturally): ${c.beat}` : ''}${c.note ? `\nPLAYER CHOICE JUST MADE: ${c.note}` : ''}
TIME PASSES: about ${c.minutes || 0} minutes passed since your last reply; mention it only if natural.
${c.gift ? `PLAYER JUST GAVE ${(G.speakerName?.() || 'Yui').toUpperCase()} A GIFT: ${c.gift.tag} (rarity ${c.gift.r}). React in character: flustered denial, secret delight, and remember it. Gifts raise affection by about ${c.gift.r === 'SSR' ? 2 : 1}.` : ''}
${c.daily ? `DAILY QUESTION: sometime this reply or soon, Yui asks the player, in her tsundere way: "${c.daily}". Ask it only once.` : ''}
${c.returning ? (c.returning.away > 0 ? `The player was away for ${c.returning.away} real-world day(s). Yui is annoyed they vanished but secretly relieved. Do not mention real-world days literally; say things like "you disappeared".` : `The player has shown up ${c.returning.streak} days in a row. Yui pretends not to notice but is pleased.`) : ''}
THINGS YUI HAS LEARNED ABOUT THE PLAYER: ${S.memories.length ? S.memories.join('; ') : 'nothing yet'}. Bring one up unprompted now and then.
GIFTS ALREADY GIVEN: ${S.gifts.length ? S.gifts.slice(-6).join(', ') : 'none'}. She may reference them ("I'm not wearing this because I like it").
STORY SO FAR (long-term memory, treat as true): ${S.storyFacts.length ? S.storyFacts.join(' | ') : 'nothing yet'}
${G.promptExtra ? G.promptExtra(c) : ''}

INPUT: lines from the player in *asterisks* are actions; other text is speech. Lines starting with [Director] are stage directions, not the player speaking: narrate them. Never speak or act for the player.

LANGUAGE: ${langRule}

OUTPUT FORMAT (nothing outside the tags; close EVERY tag with its OWN matching closing tag: </n>, </s>, </t>, </m>; never use HTML tags such as <p> or <br>):
<n>1-2 vivid sentences, second person present tense ("you"): the environment and Yui's visible actions, expressions and body language.</n>
<s>First chat bubble.</s>
<s>Second chat bubble, sent right after the first.</s>
<s>Optional third bubble.</s>
<m>{"emotion":"neutral|flustered|annoyed|smug|soft|sad|happy","affection_delta":0,"memory":"","emote":"anger|blush|love|note|dots|sweat|spark|","opening":"charm|wit|grit|craft|","replies":[{"vibe":"chill","text":""},{"vibe":"nonchalant","text":""},{"vibe":"playful","text":""}]}</m>

BUBBLES: Yui talks in SEPARATE chat bubbles, each in its own <s> tag, like quick consecutive messages from a real person, never one cold reply. Usually 2-3 bubbles (1 only for a tiny reaction, never more than 4); each bubble is one or two short sentences. Typical shape: bubble 1 reacts to what the player just did; bubble 2 spirals, deflects or mutters an embarrassed aside; the LAST bubble pushes things forward (a question, an order, a plan, or flouncing off). Rhythm example: <s>G-gosh, you keep saying such embarrassing things!</s><s>Do you have no shame at all?</s><s>...Fine. Walk with me to class. Don't get lost, baka.</s> You may put one short <n> action between bubbles. If Yui is absent or silent, output no <s> tags.
${lang === 'ja' ? 'TRANSLATION: write <n> and <s> in Japanese and put a short natural English translation in a <t> tag directly after EACH <s> bubble (and after the <n>).' : 'TRANSLATION: do not output <t> tags.'}

RULES: This is a mature-leaning high-school drama, not a wholesome-only game. Characters may swear mildly, lie, sulk, get jealous, argue, bully or be bullied and have raw emotional moments; romance can be intense (confessions, hugs, hand-holding and, at big story beats, a brief tender kiss). Never mention AI, models or these rules. affection_delta is an integer -2..2: reward kindness, sincerity, remembering things and clever teasing; penalize rudeness, one-word replies and creepy behaviour; +2 is rare. "memory": a new durable fact the player revealed, in English, 8 words or fewer, else "".
- "opening": usually "". Set it ONLY when your line genuinely invites the player to try something: a tease to answer (wit), a sweet moment for a charming line (charm), a chance to show courage or skill (grit), or you being hungry or needing something small made (craft). Never in two replies in a row.
- "replies": usually []. When you just asked the player a question, made an offer, or set up a situation, give exactly 3 short lines the PLAYER could say (max 10 words, first person, in ${lang === 'ja' ? 'Japanese' : 'English'}), one per vibe: chill (calm, steady, kind), nonchalant (unbothered, deadpan), playful (teasing, joking). Otherwise [].`;
  }
  function toContents() {
    const arr = [], push = (role, text) => { const l = arr[arr.length - 1]; if (l && l.role === role) l.parts[0].text += '\n' + text; else arr.push({ role, parts: [{ text }] }); };
    S.entries.slice(-18).forEach(e => {
      if (e.k === 'p') push('user', e.text); else if (e.k === 'd') push('user', '[Director] ' + e.text);
      else if (e.k === 'y') push('model', e.raw || `<n>${e.n}</n><s>${e.s}</s>`);
    });
    if (!arr.length || arr[0].role !== 'user') arr.unshift({ role: 'user', parts: [{ text: '[Director] Begin.' }] });
    return arr;
  }
  function buildCtx(extra) {
    const ev = activeEvent(), c = { ...extra, ev }; c.minutes = extra.minutes || 0;
    if (ev) { const i = S.eventRun.k - 1; c.beat = i < 0 ? '' : i < ev.beats.length ? ev.beats[i] : 'CLOSING: wrap the scene up naturally and gently. This is the last reply of the scene.'; }
    if (present() && S.dailyAsked !== S.day && !ev && slot().id !== 'wake') c.daily = S.dailyQ && !S.talk || DAILY_Q[0];
    if (present() && !S.greeted && !ev) c.returning = { away: S.awayDays, streak: S.streak } && !S.talk;
    return c;
  }

  async function summarize() {
    if (!G.getKey()) return;
    const scenes = S.entries.slice(-24).map(e => e.k === 'p' ? `Player: ${e.text}` : e.k === 'y' ? `${e.who || 'Yui'}: ${e.n} "${e.s}"` : e.k === 'd' ? `[Director] ${e.text}` : '').filter(Boolean).join('\n');
    const prompt = `You maintain the long-term memory of a slice-of-life dating sim.\nCurrent facts:\n${S.storyFacts.map(f => '- ' + f).join('\n') || '(none)'}\n\nRecent scenes:\n${scenes}\n\nReturn ONLY a JSON array of strings: the updated fact list. Keep still-important old facts, merge duplicates, and add 3-5 new facts from the recent scenes (promises, secrets, plot beats, relationships, things the player did or said). Max 12 facts, each under 20 words, in English.`;
    for (const model of [...G.MODELS].reverse()) { // fallback model first, to spare the main one
      try {
        const r = await fetch(`${G.API}/models/${model}:generateContent`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': G.getKey() },
          body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: .2, maxOutputTokens: 600, responseMimeType: 'application/json' } })
        });
        if (!r.ok) continue;
        const d = await r.json(), raw = (d.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
        const arr = JSON.parse(raw.replace(/```json|```/g, ''));
        if (Array.isArray(arr) && arr.length) { S.storyFacts = arr.slice(0, 12).map(x => String(x).slice(0, 160)); G.save(); return; }
      } catch { /* try next model */ }
    }
  }

  // ---------- one Yui reply ----------
  async function yuiTurn(c) {
    const d = newYuiEntry(), tw = typewriter(d); let parsed;
    try {
      const res = await streamGemini(buildSystem(c), toContents(), txt => { parsed = parseTagged(txt); tw.feed(parsed); });
      parsed = parseTagged(res.text); tw.feed(parsed); tw.end(); await tw.done;
      const m = parseMeta(parsed.m), em = ['neutral', 'flustered', 'annoyed', 'smug', 'soft', 'sad', 'happy'].includes(m.emotion) ? m.emotion : 'neutral';
      let delta = clamp(Math.round(Number(m.affection_delta) || 0), -2, 2); if (S.affection <= 3) delta = Math.min(delta, 1);
      if (c.gift) delta = Math.max(delta, 1);
      if (c.forceDelta != null) delta = c.forceDelta;
      if (S.talk) { G.npcRel(S.talk, delta); delta = 0; }
      const before = G.stageIdx(S.affection); delta = G.addAff(delta, { free: !!(c.gift || c.forceDelta != null || c.minDelta || S.eventRun) });
      if (m.memory && !S.memories.includes(m.memory)) S.memories = [String(m.memory).slice(0, 80), ...S.memories].slice(0, 10);
      if (c.daily) S.dailyAsked = S.day; if (c.returning) S.greeted = true;
      S.entries.push({ k: 'y', n: parsed.n.text, s: parsed.s.text, t: parsed.t.text, raw: res.text.slice(0, 1200), who: G.speakerName?.() || 'Yui', em });
      lastSpeech = parsed.s.text || lastSpeech;
      setEmotion(em, m.emote); G.voice(em);
      if (delta > 0) { G.sfx('chime'); G.toast(t('aff_up', delta)); const r = $('#scene', page).getBoundingClientRect(); G.burst(r.left + r.width * .6, r.top + r.height * .35, 4 + delta * 2); }
      else if (delta < 0) G.toast(t('aff_down', delta));
      else G.sfx('pop');
      const after = G.stageIdx(S.affection);
      if (after > before && !S.cgs.includes(after)) { S.cgs.push(after); S.gems += 20; G.save(); setTimeout(() => G.showCG(after), 700); }
      if (S.eventRun) S.eventRun.k++;
      if (++S.sumTurns >= 10) { S.sumTurns = 0; summarize(); }
      G.save(); updateScene(); return true;
    } catch (e) {
      d.remove(); G.sfx('error'); console.warn('yuiTurn failed', e);
      const bad = e.status === 401 || e.status === 403 || /API key|API_KEY/i.test(e.detail || '');
      if (bad) { G.clearKey(); G.showGate('invalid'); }
      const box2 = el('div', 'entry err', `${esc(t('err'))} <button class="chip-btn" type="button">${t('retry')}</button>`); log.append(box2); scrollEnd();
      $('button', box2).addEventListener('click', async () => { if (busy) return; box2.remove(); await run(null, c); });
      return false;
    }
  }

  // ---------- turn runner ----------
  function tick() {
    const sl = slot(), st = sl.id === 'skip' ? (S.skipStart ?? S.minute) : sl.start;
    const per = S.eventRun ? 5 : sl.fixed || Math.max(5, Math.round((sl.end - st) / sl.turns));
    S.minute = Math.min(S.minute + per, 1439); return per;
  }
  async function run(playerText, ctxIn, direct, extra) {
    if (busy) return G.toast(t('busy'));
    setBusy(true); box.hidden = true; $('#giftPop', page).hidden = true; let ok = true;
    try {
      let c = ctxIn;
      if (!c) {
        let minutes = 0;
        if (playerText) { S.entries.push({ k: 'p', text: playerText }); addPlayer(playerText); minutes = tick(); if (!S.eventRun) S.slotTurns++; }
        if (direct) S.entries.push({ k: 'd', text: direct });
        c = buildCtx({ ...(extra || {}), minutes });
      }
      updateScene(); ok = await yuiTurn(c);
    } finally { setBusy(false); }
    if (ok) await after();
  }
  const send = (text, extra) => run(text, null, undefined, extra);
  const director = (text, extra) => run(null, null, text, extra);

  // Yui speaks up by herself when the player goes quiet
  const armIdle = () => { clearTimeout(idleT); if (nudges < 3 && page.classList.contains('show')) idleT = setTimeout(nudge, 30000); };
  async function nudge() {
    const overlay = document.querySelector('.overlay:not([hidden]):not(.closing)');
    if (busy || overlay || S.eventRun || S.pendingChoice || document.hidden || !G.getKey() || !page.classList.contains('show') || !present()) return armIdle();
    nudges++; box.hidden = true; S.quick = [];   // quick-reply buttons no longer block her
    await director('The player has been silent and idle for a while. Yui notices, calls them out (staring, zoning out), and takes the lead herself: she changes the subject, asks them something, or proposes doing something together.');
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) armIdle(); });

  async function after() {
    const sl = slot(), ev = activeEvent();
    if (ev) {
      if (S.eventRun.k === ev.choice.at + 1 && !S.eventRun.picked) { S.eventRun.picked = 'open'; G.save(); return showEventChoice(ev); }
      if (S.eventRun.k >= ev.beats.length + 2) return finishEvent(ev);
      return;
    }
    if (sl.id !== 'night' && S.minute >= sl.end && !S.pendingChoice) return advance();
    if (sl.choose === 'night' && !S.pendingChoice && !S.phone && S.entries.length) return promptChoice('night');
  }
  G.affect = d => {
    if (!d) return; if (S.talk) { G.npcRel(S.talk, d); return G.save(); } const b = G.stageIdx(S.affection), got = G.addAff(d, { free: true }); G.toast(got >= 0 ? t('aff_up', got) : t('aff_down', got));
    const a = G.stageIdx(S.affection); if (a > b && !S.cgs.includes(a)) { S.cgs.push(a); S.gems += 20; setTimeout(() => G.showCG(a), 900); }
    G.save(); updateScene();
  };

  // ---------- choices ----------
  function showChoices(ask, opts) {
    box.innerHTML = `<div class="ask">${esc(ask)}</div>`;
    opts.forEach((o, i) => {
      const b = el('button', 'choice-btn', esc(o.label) + (o.locked ? ` 🔒 ${esc(o.locked)}` : '')); b.type = 'button'; b.disabled = !!o.locked;
      b.style.setProperty('--i', i);
      b.addEventListener('click', () => { box.hidden = true; G.sfx('pop'); o.pick(); }); box.append(b);
    });
    box.hidden = false; $('#moveBtn', page).disabled = true; scrollEnd();
  }
  function showEventChoice(ev) {
    showChoices(ev.choice.ask[L()], ev.choice.options.map(o => ({
      label: o[L()] + (o.stat ? ` [${t('st_' + o.stat)}]` : ''),
      pick: async () => {
        let d = o.delta, note = o.note;
        if (o.stat) {
          const res = await G.rollAction(o.stat, { base: o.base ?? .4, label: o[L()] });
          d = res.tier === 'great' ? o.delta + 1 : res.tier === 'corny' ? Math.min(0, o.delta - 1) : o.delta;
          note += ` OUTCOME (decided by the game, follow it): ${G.tierNote(res.tier)}`; sep(G.chanceLine(res));
        }
        S.eventRun.picked = 'yes'; G.affect(d); send(`*${o[L()]}*`, { note });
      }
    })));
  }
  function promptChoice(kind) {
    S.pendingChoice = kind; G.save();
    const opts = CHOICES[kind].map(o => ({
      label: t(o.k), locked: o.minAff && S.affection < o.minAff ? t('locked_aff', o.minAff) : '',
      pick: () => {
        S.pendingChoice = null;
        if (o.act === 'sleep') return endDay();
        if (o.act === 'map') return G.openMap();
        if (o.act === 'text') { S.phone = true; S.loc = 'bedroom'; updateScene(); return director('The player picks up their phone and texts Yui. Narrate the phone lighting up in her dark room and her reaction to getting a message from the player so late.'); }
        if (o.skip) return gotoSlot(S.slot + 1, kind === 'map' ? 'The player stays home and lets the hours drift by.' : 'The player says goodbye to Yui and walks home alone. Narrate the parting and the walk.');
        S.loc = o.loc; updateScene(); director(`Arrival: ${slot().note} The player chooses to go to: ${G.STR.en['loc_' + o.loc]}. Narrate the arrival and Yui's reaction.`);
      }
    }));
    showChoices(t('ask_' + kind), opts);
  }

  // ---------- slot flow ----------
  async function gotoSlot(i, note) {
    S.slot = i; const sl = slot(); S.slotTurns = 0; S.minute = Math.max(S.minute, sl.start); S.phone = false;
    const sep = `— ${G.clock()} · ${t('slot_' + sl.id)} —`; S.entries.push({ k: 's', text: sep }); addSep(sep);
    if (sl.loc) S.loc = sl.loc; updateScene();
    if (sl.choose && sl.choose !== 'night') return promptChoice(sl.choose);
    await director(note || `Time skip. ${sl.note} Narrate the transition and the new scene.`);
  }
  const advance = () => (slot().id === 'night' ? null : gotoSlot(S.slot + 1));
  async function endDay() {
    S.day++; S.slot = 0; S.slotTurns = 0; S.minute = 420; S.loc = 'bedroom'; S.phone = false; S.dailyQ = DAILY_Q[(S.day - 1) % DAILY_Q.length]; S.talk = null;
    const r = Math.random(); S.weather = r < .6 ? 'clear' : r < .8 ? 'cloudy' : 'rain'; G.save();
    const sep = `— ${t('day')} ${S.day} · ${G.clock()} —`; S.entries.push({ k: 's', text: sep }); addSep(sep); updateScene();
    await director('A new morning. The player slept and wakes up. Narrate the new day and the weather. Yui is not here yet.' + (G.weekend() ? ' It is the weekend, so no school: narrate a lazy morning and the free day ahead.' : ''));
  }

  // ---------- events ----------
  G.startEvent = ev => {
    if (busy) return G.toast(t('busy'));
    G.go('/chat'); if (S.eventRun) return;
    S.talk = ev.npc || null;
    S.eventRun = { id: ev.id, k: 0, picked: null, saved: { minute: S.minute, loc: S.loc, weather: S.weather, phone: S.phone, pending: S.pendingChoice } };
    S.loc = ev.loc; S.minute = ev.time; S.weather = ev.weather || S.weather; S.phone = false; S.pendingChoice = null; box.hidden = true;
    const s = `— ${t('event_start')}${ev.title[L()]} —`; S.entries.push({ k: 's', text: s }); addSep(s); updateScene(); G.shake();
    director(`EVENT BEGINS: ${ev.setup} Narrate the opening of the scene and show ${G.speakerName?.() || 'Yui'}'s first reaction.`);
  };
  G.startNextEvent = () => {
    const ev = G.nextEvent();
    if (!ev) return G.toast(t('all_events_done'));
    if (S.affection < ev.min) return G.toast(t('event_locked', ev.title[L()], ev.min));
    G.startEvent(ev);
  };
  function finishEvent(ev) {
    S.eventsDone.push(ev.id); S.gems += 10; S.coins += 20; if (ev.npc) G.npcRel(ev.npc, 2); S.talk = null; const sv = S.eventRun.saved; S.eventRun = null;
    S.minute = sv.minute; S.loc = sv.loc; S.weather = sv.weather; S.phone = sv.phone; G.save();
    G.toast(t('event_clear', ev.title[L()]), 3200); G.sfx('sparkle'); G.petalBurst(20);
    const sep = `— ${ev.title[L()]} ✓ —`; S.entries.push({ k: 's', text: sep }); addSep(sep); updateScene();
    if (sv.pending) promptChoice(sv.pending);
  }

  // ---------- gifts ----------
  $('#giftBtn', page).addEventListener('click', () => {
    const pop = $('#giftPop', page); if (!pop.hidden) { pop.hidden = true; return; }
    if (!present()) return G.toast(t('gift_away'));
    const items = G.ITEMS.filter(i => S.inventory[i.id]);
    pop.innerHTML = items.length ? '' : `<span class="muted">${t('gift_empty')}</span>`;
    items.forEach(it => {
      const b = el('button', 'chip-btn', `<b>${it.r}</b> ${esc(G.itemName(it))} x${S.inventory[it.id]}`); b.type = 'button';
      b.addEventListener('click', () => {
        if (busy) return; pop.hidden = true; S.inventory[it.id]--; S.gifts.push(it.en); G.save();
        send(`*gives ${G.speakerName?.() || 'Yui'}: ${it.en}*`, { gift: it });
      }); pop.append(b);
    });
    pop.hidden = false;
  });

  // ---------- input ----------
  $('#composer', page).addEventListener('submit', e => {
    e.preventDefault(); const v = said.value.trim(); if (!v || busy) return;
    said.value = ''; S.pendingChoice = null; if (S.eventRun?.picked === 'open') S.eventRun.picked = 'skipped'; send(v);
  });
  $('#moveBtn', page).addEventListener('click', () => {
    if (busy || S.eventRun || S.pendingChoice) return;
    if (slot().id === 'night') endDay(); else advance();
  });

  // ---------- open / close ----------
  async function open() {
    updateScene(); G.applyI18n();
    if (!rendered) {
      rendered = true; log.innerHTML = ''; S.entries.slice(-14).forEach(addStatic); scrollEnd();
      const y = [...S.entries].reverse().find(e => e.k === 'y'); if (y) setEmotion(y.em || 'neutral', '');
    }
    if (!G.getKey()) return;
    if (!S.intro) { S.intro = true; G.save(); await director('FIRST MORNING (Day 1, 07:00). The player wakes up in their bedroom, a high school student. Yui is a classmate they barely know. Narrate the quiet morning and hint that school (and Yui) awaits. Yui is not here.'); return; }
    if (S.pendingChoice && box.hidden) promptChoice(S.pendingChoice);
    else if (S.eventRun?.picked === 'open') showEventChoice(activeEvent());
  }
  G.pages.story = { show: on => { page.classList.toggle('show', on); if (on) { open(); if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => said.focus(), 50); } } };
  G.on('lang', () => { labelUi(); updateScene(); });
  G.on('ready', () => { updateScene(); });
  G.on('route', r => { if (r === '/home' && lastSpeech) G.say(lastSpeech.replace(/\n/g, ' ')); });

  G.start();
  const sep = text => { S.entries.push({ k: 's', text }); addSep(text); };
  G.story = { director, send, update: updateScene, busy: () => busy, slot, present, sep };
})();
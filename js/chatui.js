// js/chatui.js: tidier chat panel. Moves the old buttons into an icon dock plus a pop-up tray,
// and hides every action that cannot be used right now.
// Load LAST (after js/panel.js)
(() => {
  const { $, S } = G, t = (...a) => G.t(...a);
  const page = $('#storyPage'); if (!page) return;
  const head = $('.panel-head', page), box = $('#choices', page), dock = $('.toolbar', page), send = $('#sendBtn', page);
  const by = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const strip = s => String(s || '').replace(/^[^\p{L}\p{N}]+/u, '').trim();      // drops the old emoji prefix

  Object.assign(G.STR.en, { around_btn: 'Around here' });
  Object.assign(G.STR.ja, { around_btn: 'この辺り' });

  // ---------- line icons (drawn in currentColor, so they follow the button colour) ----------
  const IC = {
    pin: '<path d="M12 21c-4-3.6-6.5-6.9-6.5-10.2a6.5 6.5 0 0 1 13 0C18.5 14.1 16 17.4 12 21z"/><circle cx="12" cy="10.5" r="2.4"/>',
    map: '<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
    gift: '<rect x="4" y="10" width="16" height="10" rx="2"/><rect x="3" y="7" width="18" height="3.5" rx="1.2"/><path d="M12 7v13"/><path d="M12 7c-1.5-3.5-5-3.5-5-1.2C7 7 9.5 7 12 7zM12 7c1.5-3.5 5-3.5 5-1.2C17 7 14.5 7 12 7z"/>',
    shirt: '<path d="M8.5 4L3 7.5l2.5 4L8 10v10h8V10l2.5 1.5 2.5-4L15.5 4c-.5 1.4-1.9 2.3-3.5 2.3S9 5.4 8.5 4z"/>',
    next: '<path d="M4 6.5v11l8-5.5zM13 6.5v11l8-5.5z"/>',
    door: '<path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M4 12h10M10.5 8.5L14 12l-3.5 3.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.4"/>',
    users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 20c0-3.6 2.7-5.8 6-5.8s6 2.2 6 5.8"/><path d="M16 5.5a3 3 0 0 1 0 6M18 14.6c1.8.8 3 2.6 3 5.4"/>',
    home: '<path d="M3.5 11L12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'
  };
  const svg = k => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
  function paint(btn, icon, text, o = {}) {              // other files overwrite button text, so this is re-run on every scene refresh
    const html = svg(icon) + (o.label && text ? `<span class="lb">${esc(text)}</span>` : '') + (o.badge ? `<b class="bd">${o.badge}</b>` : '');
    if (btn.dataset.ph !== html || !btn.querySelector('svg')) { btn.innerHTML = html; btn.dataset.ph = html; }
    btn.title = text; btn.setAttribute('aria-label', text);
  }

  // ---------- header: four round icon buttons ----------
  const hb = [['#sideToggle', 'info', 'info_btn'], ['#castBtn', 'users', 'cast_btn'], ['[data-route="/home"]', 'home', 'home_btn'], ['[data-route="/menu"]', 'sliders', 'menu_btn']]
    .map(([sel, icon, key]) => ({ el: $('.head-btns ' + sel, head), icon, key })).filter(h => h.el);
  hb.forEach(h => { h.el.removeAttribute('data-t'); h.el.classList.add('ib'); });

  // ---------- tray (pop-ups) + dock (buttons) ----------
  const tray = document.createElement('div'); tray.className = 'tray'; dock.before(tray);
  const pops = ['placeBar', 'giftPop', 'mapPop', 'outfitPop'].map(by).filter(Boolean);
  pops.forEach(p => tray.append(p));
  const placeBar = by('placeBar');
  const around = Object.assign(document.createElement('button'), { type: 'button', id: 'aroundBtn' });
  const sp = document.createElement('i'); sp.className = 'sp';
  const btn = { around, map: by('mapBtn'), gift: by('giftBtn'), outfit: by('outfitBtn'), skip: by('skipBtn'), next: by('moveBtn') };
  Object.values(btn).forEach(b => b.classList.add('dk'));
  btn.skip.classList.add('skip'); btn.next.classList.add('next');
  dock.classList.add('dock'); dock.append(btn.around, btn.map, btn.gift, btn.outfit, sp, btn.skip, btn.next);

  around.addEventListener('click', () => { placeBar.hidden = !placeBar.hidden; });
  placeBar.addEventListener('click', e => { if (e.target.closest('.chip-btn')) setTimeout(() => { placeBar.hidden = true; }, 0); });   // pick something, tray closes

  // ---------- one function decides what is visible ----------
  let seenSig = '';
  const nextText = () => { const l = btn.next.querySelector('.lb'); return strip(l ? l.textContent : btn.next.textContent); };
  function sync() {
    const inEv = !!S.eventRun, n = +(placeBar.dataset.n || 0), label = nextText();
    const choosing = !box.hidden && !box.querySelector('[class*="vibe-"]');         // a menu / event choice is on screen (quick replies do not count)
    const vis = {
      around: n > 0 && !inEv,
      map: G.canRoam(),
      gift: G.story.present() && !S.phone && G.ITEMS.some(i => S.inventory[i.id] > 0 && !i.keep),
      outfit: G.canChange() && (S.wardrobe || []).length > 1 && !inEv,
      skip: !!(G.story.canSkip && G.story.canSkip()),
      next: !!label && !inEv
    };
    paint(btn.around, 'pin', t('around_btn'), { label: true, badge: n || '' });
    paint(btn.map, 'map', t('map_btn'));
    paint(btn.gift, 'gift', t('gift'));
    paint(btn.outfit, 'shirt', t('outfit_btn'));
    paint(btn.skip, 'door', t('skip_btn'), { label: true });
    paint(btn.next, 'next', label, { label: true });
    Object.keys(vis).forEach(k => { const h = choosing || !vis[k]; if (btn[k].hidden !== h) btn[k].hidden = h; });
    if (choosing) pops.forEach(p => { if (!p.hidden) p.hidden = true; });
    if (!placeBar.hidden) seenSig = placeBar.dataset.sig || '';
    btn.around.classList.toggle('new', placeBar.hidden && n > 0 && (placeBar.dataset.sig || '') !== seenSig);   // pulses when the list changed
    [['around', 'placeBar'], ['map', 'mapPop'], ['gift', 'giftPop'], ['outfit', 'outfitPop']].forEach(([k, id]) => { const p = by(id); btn[k].classList.toggle('on', !!p && !p.hidden); });
    hb.forEach(h => paint(h.el, h.icon, t(h.key)));
    const aff = Math.max(0, Math.min(100, Math.round((S.affRaw ?? S.affection) / (G.AFF_MAX || 50) * 100)));
    head.style.setProperty('--aff', aff);                                          // the pink thread under the title
  }

  // only one tray at a time
  new MutationObserver(ms => {
    const opened = ms.map(m => m.target).find(el => pops.includes(el) && !el.hidden);
    if (opened) pops.forEach(p => { if (p !== opened && !p.hidden) p.hidden = true; });
    sync();
  }).observe(tray, { attributes: true, attributeFilter: ['hidden'], subtree: true });
  new MutationObserver(sync).observe(box, { attributes: true, attributeFilter: ['hidden'], childList: true });
  new MutationObserver(() => { if (send.disabled) pops.forEach(p => { if (!p.hidden) p.hidden = true; }); }).observe(send, { attributes: true, attributeFilter: ['disabled'] });   // AI is typing: close trays

  G.on('scene', sync); G.on('lang', sync); sync();
})();
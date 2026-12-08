// js/bills.js: weekly bills (replaces the daily goals). The bill grows every week,
// a missed bill turns into debt, and debt adds debuffs until you pay it off.
// Load AFTER js/arc2.js and BEFORE js/panel.js
(() => {
  const { S, clamp } = G, t = (...a) => G.t(...a);

  // ---- tuning knobs ----
  const BASE = 30, STEP = 12, ACCEL = 2, CAP = 300;   // bill(n) = 30 + 12n + 2n^2, never above 300
  const INTEREST = .10;                                // debt grows 10% for every missed week
  const ROLL_PENALTY = [0, .04, .07, .10];             // minigame/chance penalty per debt tier (0-3)
  const STRESS_PER_DAY = [0, 4, 8, 12];                // extra stress each morning per debt tier

  const week = d => Math.floor((d - 1) / 7);           // days 1-7 are week 0
  const amount = n => Math.min(CAP, BASE + STEP * n + ACCEL * n * n);
  S.bills ||= { wk: week(S.day), n: 0, debt: 0, late: 0, streak: 0 };   // starts at the current week, so old saves are not back-billed
  const B = () => S.bills, tier = () => Math.min(3, B().late);

  Object.assign(G.STR.en, {
    sec_bills: 'Weekly bills', bill_due: 'This week', bill_debt: 'Overdue', bill_pay: 'Pay what I can',
    bill_have: n => `You have ${n} coins`, bill_days: n => `${n} day${n === 1 ? '' : 's'} left`, bill_today: 'Due tonight',
    bill_streak: n => `On-time streak: ${n}`,
    bill_tier: ['', 'Money worries: more stress, slightly worse odds.', 'Behind on bills: stress and odds get worse.', 'Phone cut off: no night texts, worst odds.'],
    bill_paid: (n, g) => `Weekly bill paid: -${n} coins, +${g} gems`, bill_missed: n => `Not enough coins. Your debt is now ${n}.`,
    bill_cut: 'Your phone got cut off. Clear your debt to get it back.', bill_back: 'Phone service is back.',
    bill_cleared: 'Debt cleared!', bill_part: n => `Paid ${n} coins toward your debt.`,
    bill_intro: n => `New: a weekly phone and train bill (${n} coins this week). Check the Info panel.`
  });
  Object.assign(G.STR.ja, {
    sec_bills: '週ごとの支払い', bill_due: '今週分', bill_debt: '滞納', bill_pay: '払える分だけ払う',
    bill_have: n => `所持金 ${n}コイン`, bill_days: n => `あと${n}日`, bill_today: '今夜が期限',
    bill_streak: n => `期限内の連続: ${n}週`,
    bill_tier: ['', 'お金の心配：ストレス増、成功率が少し下がる', '滞納中：ストレスと成功率がさらに悪化', '携帯停止：夜のメッセージ不可、成功率が最悪'],
    bill_paid: (n, g) => `週の支払い完了：コイン-${n}、ジェム+${g}`, bill_missed: n => `コインが足りない。借金は${n}になった。`,
    bill_cut: '携帯が止められた。借金を返すと復活する。', bill_back: '携帯が使えるようになった。',
    bill_cleared: '借金を完済！', bill_part: n => `${n}コイン返済した。`,
    bill_intro: n => `新要素：毎週の携帯代と定期代（今週は${n}コイン）。情報パネルで確認しよう。`
  });

  // When a new week starts the bill is taken automatically. Cannot cover it all? Nothing is taken and it becomes debt.
  function settle() {
    const b = B(); let note = '', ok = true;
    while (b.wk < week(S.day)) {
      const due = amount(b.n), owed = b.debt + due;
      if (S.coins >= owed) {
        S.coins -= owed; b.debt = 0; b.late = 0; b.streak++; ok = true;
        const gems = 6 + 2 * Math.min(b.streak, 8); S.gems += gems; note = t('bill_paid', owed, gems);
      } else {
        b.debt = Math.ceil(b.debt * (1 + INTEREST)) + due; b.late++; b.streak = 0; ok = false; note = t('bill_missed', b.debt);
      }
      b.wk++; b.n++;
    }
    if (note) setTimeout(() => { G.toast(note, 3600); G.sfx(ok ? 'chime' : 'error'); }, 1400);   // wait so it is not hidden by the "new day" toasts
    return !!note;
  }
  function dailyWorry() {                                // runs once per new day
    const b = B(); if (b.day === S.day) return;
    const first = b.day != null; b.day = S.day;
    if (first && tier()) G.addStatus('stress', STRESS_PER_DAY[tier()]);
  }
  function tierNotice() {
    const b = B(), tr = tier(); if (b.seen === tr) return;
    if (b.seen != null) { if (tr === 3) G.toast(t('bill_cut'), 4200); else if (b.seen === 3) G.toast(t('bill_back'), 3200); }
    b.seen = tr;
  }
  G.on('scene', () => {
    const changed = settle(); dailyWorry(); tierNotice();
    if (!B().told) { B().told = 1; setTimeout(() => G.toast(t('bill_intro', amount(B().n)), 4600), 2600); }
    G.save(); if (changed) { G.renderState(); G.sideRefresh?.(); }
  });

  // pay the debt early (button in the Info panel)
  G.payBills = () => {
    const b = B(), pay = Math.min(S.coins, b.debt);
    if (pay <= 0) { G.sfx('error'); return G.toast(t('no_coins')); }
    S.coins -= pay; b.debt -= pay;
    if (b.debt <= 0) { b.debt = 0; b.late = 0; G.toast(t('bill_cleared'), 3000); } else G.toast(t('bill_part', pay), 2600);
    G.sfx('chime'); tierNotice(); G.save(); G.renderState(); G.sideRefresh?.();
  };
  document.addEventListener('click', e => { if (e.target.closest('[data-pay]')) G.payBills(); });

  // debuffs: worse odds on every chance roll, and the phone (night texting + phone events) switches off at tier 3
  const rb0 = G.rollBonus; G.rollBonus = () => (rb0 ? rb0() : 0) - ROLL_PENALTY[tier()];
  const has0 = G.has; G.has = k => (k === 'phone' && tier() >= 3 ? false : has0(k));

  // Info panel section
  G.billsHtml = () => {
    const b = B(), due = amount(b.n), total = b.debt + due, left = 7 * (b.wk + 1) - S.day, tr = tier();
    const kv = (a, v) => `<div class="kv"><b>${a}</b><span>${v}</span></div>`;
    let h = kv(t('bill_due'), `🪙 ${due}`);
    if (b.debt) h += kv(`⚠ ${t('bill_debt')}`, `🪙 ${b.debt}`);
    h += `<div class="sbar ${S.coins >= total ? 'teal' : 'red'}"><i style="width:${clamp(S.coins / total * 100, 0, 100)}%"></i></div>`
      + `<div class="sm">${t('bill_have', S.coins)}, ${left > 0 ? t('bill_days', left) : t('bill_today')}</div>`;
    if (b.debt) h += `<button type="button" class="chip-btn mini" data-pay>${t('bill_pay')}</button>`;
    if (tr) h += `<div class="warn">${t('bill_tier')[tr]}</div>`;
    if (b.streak) h += `<div class="sm">${t('bill_streak', b.streak)}</div>`;
    return h;
  };
})();
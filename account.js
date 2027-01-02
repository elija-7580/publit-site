// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
// Loaded on every page (tools/chrome.py puts it into the footer).
// Account: who is signed in at tickets.publit.eu, and how many tickets are on this device.
// An invisible page from tickets.publit.eu (only publit.eu may embed it) reports signed in, first name and the
// number of valid tickets on this device. Nothing is stored here and no cookie is set.
(() => {
  const links = [...document.querySelectorAll('a[data-tickets]')];
  if (!links.length || !/^https:\/\/(www\.)?publit\.eu$/.test(location.origin)) return;
  const TICKETS = 'https://tickets.publit.eu';
  let info = null;
  const show = () => {
    if (!info) return;
    // The translated navigation label is stable even while the bridge loads.
    // The target, tooltip and badge reflect the session independently.
    const mine = info.signedIn || info.tickets > 0;
    links.forEach(a => {
      const count = a.querySelector('.tk-count');
      if (count) { count.hidden = !(info.tickets > 0); count.textContent = info.tickets; }
      const label = a.querySelector('.tk-label');
      const account = label?.textContent.trim() || '';
      a.href = TICKETS + (info.signedIn ? '/#/konto' : '/#/anmelden');
      a.classList.toggle('has', mine);
      a.classList.toggle('in', info.signedIn);
      const detail = info.signedIn && info.name ? account + ' · ' + info.name : account;
      a.title = detail;
      if (a.hasAttribute('aria-label')) a.setAttribute('aria-label', detail);
    });
  };
  addEventListener('message', e => {
    if (e.origin !== TICKETS || !e.data || e.data.type !== 'publit-tickets') return;
    info = { signedIn: e.data.signedIn === true, name: typeof e.data.name === 'string' ? e.data.name.slice(0, 30) : null, tickets: Math.max(0, Math.min(99, Number(e.data.tickets) || 0)) };
    show();
  });
  new MutationObserver(show).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  const load = () => {
    const f = document.createElement('iframe');
    f.src = TICKETS + '/bridge';
    f.title = 'Publit Tickets';
    f.setAttribute('aria-hidden', 'true');
    f.tabIndex = -1;
    f.style.cssText = 'position:absolute;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(f);
  };
  if (window.requestIdleCallback) requestIdleCallback(load, { timeout: 3000 }); else setTimeout(load, 1500);
})();

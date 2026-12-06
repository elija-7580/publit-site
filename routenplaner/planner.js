// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
// Route planner in the browser. Stop search and connections come from a MOTIS 2 API (Transitous by default,
// https://transitous.org/api/); set window.PUBLIT_ROUTER to use another MOTIS server.
(() => {
const API = (window.PUBLIT_ROUTER || 'https://api.transitous.org').replace(/\/$/, '');
// Ticket shop: asked which rides of each connection still need a ticket and what it costs (POST /v1/coverage).
// A connection only gets a buy button when the shop really sells a ticket for it.
const TICKETS = (window.PUBLIT_TICKETS || 'https://tickets.publit.eu').replace(/\/$/, '');
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const qs = new URLSearchParams(location.search);
// The home page carries the same planner (section.rp-home). There site.js owns the header, the language key and the page title.
// Country and route pages (tools/places.py) are written in one language and sit two folders deep: their section.rp
// says so with data-lang, data-alt (the same page in the other language) and data-base (the way to the site root).
const RP = $('.rp'), HOME = !!$('.rp-home'), FIXED = RP.dataset.lang || '', BASE = HOME ? '' : (RP.dataset.base || '../');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('shot');

const short = s => s.length > 60 ? s.slice(0, 57).trim() + '…' : s;
/* ---------- Language ---------- */
const TXT = {
  de: {
    title: 'Routenplaner für Öffis und Bahn in Europa | Publit',
    h1: 'Routenplaner für Öffis und Bahn in ganz Europa.', sub: 'Verbindungen mit Bus, Bim, U-Bahn und Zug über Ländergrenzen hinweg, mit Live-Zeiten, wo Betriebe sie veröffentlichen. Kostenlos und ohne Anmeldung.',
    from: 'Von', to: 'Nach', fromPh: 'Haltestelle, Ort oder Adresse', toPh: 'Haltestelle, Ort oder Adresse', here: 'Mein Standort', swap: 'Start und Ziel tauschen',
    now: 'Jetzt', dep: 'Abfahrt', arr: 'Ankunft', go: 'Verbindung suchen',
    note: 'Die Suche geht direkt von deinem Browser an <a href="https://transitous.org/" rel="noopener">Transitous</a>. Publit speichert sie nicht. <a href="https://transitous.org/sources/" rel="noopener">Datenquellen</a> · <a href="../privacy/">Datenschutz</a>',
    emptyT: 'Wohin soll es gehen?', emptyX: 'Gib Start und Ziel ein oder probier ein Beispiel:',
    results: 'Verbindungen', earlier: 'Früher', later: 'Später',
    transfers: n => n === 0 ? 'direkt' : n === 1 ? '1 Umstieg' : n + ' Umstiege', walk: 'Fußweg', min: 'min', h: 'h',
    plat: 'Steig', dir: 'Richtung', stops: n => n === 1 ? '1 Halt' : n + ' Halte', ontime: 'pünktlich', live: 'Live', cancelled: 'Fällt aus',
    noneT: 'Keine Verbindung gefunden.', noneX: 'Probier eine andere Zeit oder eine größere Haltestelle in der Nähe. Nicht überall gibt es offene Fahrplandaten.',
    errT: 'Die Suche hat nicht geklappt.', errX: 'Der Routing-Dienst ist gerade nicht erreichbar. Bitte versuch es in ein paar Sekunden noch einmal.',
    pickT: 'Ort nicht gefunden.', pickX: s => `Zu „${short(s)}“ gibt es keinen Treffer. Bitte wähl einen Vorschlag aus der Liste.`,
    geoT: 'Standort nicht verfügbar.', geoErr: 'Der Standort konnte nicht bestimmt werden. Versuch es noch einmal oder gib den Start von Hand ein.', geoDenied: 'Der Browser darf den Standort nicht verwenden. Erlaube ihn in den Website-Einstellungen (am Mac auch unter Systemeinstellungen, Datenschutz, Ortungsdienste) oder gib den Start von Hand ein.',
    sameT: 'Start und Ziel sind gleich.', sameX: 'Bitte wähl ein anderes Ziel.', dateT: 'Für dieses Datum gibt es keinen Fahrplan.', dateX: 'Fahrpläne sind meist für die nächsten Monate veröffentlicht. Bitte wähl ein Datum, das näher liegt.',
    offT: 'Keine Internetverbindung.', offX: 'Sobald du wieder online bist, such einfach noch einmal.', retry: 'Noch einmal versuchen',
    open: 'In Publit öffnen', buy: p => `Ticket kaufen · ${p}`, buyN: (n, p) => p ? `${n} Tickets · ${p}` : `${n} Tickets kaufen`, share: 'Link teilen', copied: 'Link kopiert', arrive: 'Ankunft', mapA: 'Karte mit der gewählten Verbindung', noMap: 'Die Karte braucht WebGL, und dein Browser stellt es gerade nicht bereit. In Firefox hilft meist: Einstellungen → Allgemein → Leistung → Hardwarebeschleunigung einschalten. Die Verbindungen funktionieren auch ohne Karte.', wait: 'Umsteigezeit', fastest: 'Schnellste', fewest: 'Wenigste Umstiege',
    appT: 'Unterwegs begleitet dich die App.', appX: 'Publit zeigt Verspätungen live, erinnert dich ans Aussteigen und findet einen neuen Anschluss, wenn einer platzt.', appB: 'App laden',
    i1: 'Nah- und Fernverkehr in einer Suche', i1x: 'Straßenbahn, Regionalzug und Nachtzug stehen in derselben Verbindung, auch wenn mehrere Betriebe fahren.',
    i2: 'Über Ländergrenzen hinweg', i2x: 'Der Routenplaner nutzt offene Fahrpläne aus ganz Europa. Wo es sie gibt, zeigt die Abdeckungskarte.',
    i3: 'Konto freiwillig, keine Werbung', i3x: 'Suchen geht ohne Anmeldung. Ein Konto brauchst du nur, wenn deine Tickets auf mehreren Geräten liegen sollen. Keine Werbung, die Suche wird nicht gespeichert.',
    infoT: 'Ein Routenplaner, der nicht an der Grenze endet.', cov: 'Abdeckung ansehen', biz: 'Für Verkehrsunternehmen',
    types: { STOP: 'Haltestelle', ADDRESS: 'Adresse', PLACE: 'Ort' },
  },
  en: {
    title: 'Route planner for public transport and rail in Europe | Publit',
    h1: 'Route planner for public transport and rail across Europe.', sub: 'Connections by bus, tram, metro and train across borders, with live times where operators publish them. Free, no sign-up.',
    from: 'From', to: 'To', fromPh: 'Stop, place or address', toPh: 'Stop, place or address', here: 'My location', swap: 'Swap origin and destination',
    now: 'Now', dep: 'Depart', arr: 'Arrive', go: 'Find connections',
    note: 'Your search goes straight from your browser to <a href="https://transitous.org/" rel="noopener">Transitous</a>. Publit does not store it. <a href="https://transitous.org/sources/" rel="noopener">Data sources</a> · <a href="../privacy/">Privacy</a>',
    emptyT: 'Where to?', emptyX: 'Enter origin and destination or try an example:',
    results: 'Connections', earlier: 'Earlier', later: 'Later',
    transfers: n => n === 0 ? 'direct' : n === 1 ? '1 change' : n + ' changes', walk: 'Walk', min: 'min', h: 'h',
    plat: 'Platform', dir: 'towards', stops: n => n === 1 ? '1 stop' : n + ' stops', ontime: 'on time', live: 'Live', cancelled: 'Cancelled',
    noneT: 'No connection found.', noneX: 'Try another time or a bigger stop nearby. Open timetable data is not available everywhere.',
    errT: 'The search did not work.', errX: 'The routing service cannot be reached right now. Please try again in a few seconds.',
    pickT: 'Place not found.', pickX: s => `No match for “${short(s)}”. Please pick a suggestion from the list.`,
    geoT: 'Location not available.', geoErr: 'Your location could not be determined. Try again or type your origin.', geoDenied: 'The browser is not allowed to use your location. Allow it in the site settings (on a Mac also in System Settings, Privacy, Location Services) or type your origin.',
    sameT: 'Origin and destination are the same.', sameX: 'Please pick another destination.', dateT: 'There is no timetable for this date.', dateX: 'Timetables are usually published for the coming months. Please pick a closer date.',
    offT: 'No internet connection.', offX: 'Search again as soon as you are back online.', retry: 'Try again',
    open: 'Open in Publit', buy: p => `Buy ticket · ${p}`, buyN: (n, p) => p ? `${n} tickets · ${p}` : `Buy ${n} tickets`, share: 'Share link', copied: 'Link copied', arrive: 'Arrival', mapA: 'Map with the selected connection', noMap: 'The map needs WebGL, which your browser is not providing right now. In Firefox this usually helps: Settings → General → Performance → turn on hardware acceleration. Connections work without the map too.', wait: 'Transfer time', fastest: 'Fastest', fewest: 'Fewest changes',
    appT: 'On the way, the app guides you.', appX: 'Publit shows delays live, reminds you to get off and finds a new connection when one breaks.', appB: 'Get the app',
    i1: 'Local and long distance in one search', i1x: 'Tram, regional train and night train appear in the same connection, even when several operators run it.',
    i2: 'Across borders', i2x: 'The route planner uses open timetables from all over Europe. The coverage map shows where they exist.',
    i3: 'Account optional, no ads', i3x: 'Searching needs no sign-up. You only need an account if you want your tickets on more than one device. No advertising, and your search is not stored.',
    infoT: 'A route planner that does not stop at the border.', cov: 'See the coverage', biz: 'For transit operators',
    types: { STOP: 'Stop', ADDRESS: 'Address', PLACE: 'Place' },
  },
};
let lang = FIXED || qs.get('lang') || localStorage.getItem('lang') || (navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en');
if (lang !== 'de') lang = 'en';
let L = TXT[lang];
const NAV_EN = window.PUBLIT_NAV_EN || {}, NAV_DE = {};
$$('[data-t]').forEach(e => NAV_DE[e.dataset.t] = e.textContent);
$$('[data-t-html]').forEach(e => NAV_DE[e.dataset.tHtml] = e.innerHTML);
function applyLang() {
  L = TXT[lang];
  if (!HOME && !FIXED) {
    document.documentElement.lang = lang;
    document.title = L.title;
    $$('[data-t]').forEach(e => { const v = lang === 'de' ? NAV_DE[e.dataset.t] : NAV_EN[e.dataset.t]; if (v) e.textContent = v; });
    $$('[data-t-html]').forEach(e => { const v = lang === 'de' ? NAV_DE[e.dataset.tHtml] : NAV_EN[e.dataset.tHtml]; if (v) e.innerHTML = v; });
    $('.lang').textContent = lang === 'de' ? 'EN' : 'DE';
  }
  $$('[data-l]').forEach(e => { const v = L[e.dataset.l]; if (typeof v === 'string') e.textContent = v; });
  $$('[data-l-html]').forEach(e => { e.innerHTML = L[e.dataset.lHtml].replaceAll('href="../', 'href="' + BASE); });
  $$('[data-l-ph]').forEach(e => { e.placeholder = L[e.dataset.lPh]; });
  $$('[data-l-aria]').forEach(e => { e.setAttribute('aria-label', L[e.dataset.lAria]); e.title = L[e.dataset.lAria]; });
  if (last) render(); else if (!busy) showEmpty();
  relabel();
}
if (HOME) {
  // site.js switches the language and writes it to <html lang>
  new MutationObserver(() => { const l = document.documentElement.lang === 'de' ? 'de' : 'en'; if (l !== lang) { lang = l; applyLang(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
} else {
  $('.lang').addEventListener('click', () => {
    if (FIXED) { localStorage.setItem('lang', lang === 'de' ? 'en' : 'de'); location.href = RP.dataset.alt; return; }
    lang = lang === 'de' ? 'en' : 'de'; localStorage.setItem('lang', lang); applyLang();
  });
  const top = $('.top');
  addEventListener('scroll', () => top.classList.toggle('scrolled', scrollY > 8), { passive: true });
}

/* ---------- Helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Quotes are added here, so the page source holds no quoted template link that Google would crawl as a URL (404).
const attr = s => '"' + esc(s) + '"';
const hm = (iso, tz) => new Intl.DateTimeFormat(lang === 'de' ? 'de-AT' : 'en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz || undefined }).format(new Date(iso));
const dayOf = (iso, tz) => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: tz || undefined }).format(new Date(iso));
const dur = s => { const m = Math.round(s / 60); return m < 60 ? `${m} ${L.min}` : `${Math.floor(m / 60)} ${L.h} ${String(m % 60).padStart(2, '0')} ${L.min}`; };
const delayMin = (real, sched) => real && sched ? Math.round((new Date(real) - new Date(sched)) / 60000) : 0;
const delayTag = (d, rt) => d > 0 ? `<small class="rp-late">+${d}</small>` : rt ? `<small class="rp-ok">${L.ontime}</small>` : '';
const isWalk = l => l.mode === 'WALK';
const ICON = {
  STOP: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="3.5" width="12" height="14" rx="3"/><path d="M6 11.5h12M9 20.5l1.5-3M15 20.5l-1.5-3"/><circle cx="9.5" cy="14.5" r=".6" fill="currentColor"/><circle cx="14.5" cy="14.5" r=".6" fill="currentColor"/></svg>',
  PLACE: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s6.5-5.6 6.5-10.5a6.5 6.5 0 0 0-13 0C5.500 15.400 12 21 12 21z"/><circle cx="12" cy="10.500" r="2.300"/></svg>',
  WALK: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="4.500" r="1.600"/><path d="M9.500 21l2-6-2.500-2.500 1-5 3 3 3.500 1.500M14 21l-1.500-4.500M7 11.500l3-4"/></svg>',
};

/* ---------- Stop search ---------- */
const cache = new Map();
async function geocode(text, signal) {
  const key = lang + '|' + text.trim().toLowerCase();
  if (cache.has(key)) return cache.get(key);
  const r = await fetch(`${API}/api/v1/geocode?text=${encodeURIComponent(text.trim())}&language=${lang}`, { signal });
  if (!r.ok) throw new Error('geocode ' + r.status);
  const list = (await r.json()).slice(0, 8).map(p => {
    const areas = p.areas || [], city = areas.find(a => a.default) || areas.find(a => a.adminLevel === 8) || areas.find(a => a.adminLevel === 4);
    const country = areas.find(a => a.adminLevel === 2);
    const where = [city && city.name !== p.name ? city.name : '', country ? country.name : (p.country || '')].filter(Boolean).join(', ');
    const street = p.type === 'ADDRESS' && p.houseNumber ? ` ${p.houseNumber}` : '';
    return { name: p.name + street, id: p.type === 'STOP' ? p.id : '', lat: p.lat, lon: p.lon, type: p.type, where };
  });
  cache.set(key, list);
  return list;
}
const place = { from: null, to: null };
function field(which) {
  const input = $(`#rp-${which}`), box = $(`#rp-${which}-sugg`);
  let ctl, timer, items = [], sel = -1;
  const close = () => { box.hidden = true; input.setAttribute('aria-expanded', 'false'); sel = -1; };
  // a chosen suggestion starts the search as soon as both ends are known
  const pick = p => { place[which] = p; input.value = p.name; close(); if (which === 'from' && !$('#rp-to').value) $('#rp-to').focus(); else if (place.from && place.to) search(); };
  const draw = () => {
    box.innerHTML = items.map((p, i) => `<li role="option" id="rp-${which}-o${i}" aria-selected="${i === sel}">${p.type === 'STOP' ? ICON.STOP : ICON.PLACE}<div><b>${esc(p.name)}</b><small>${esc([L.types[p.type] || '', p.where].filter(Boolean).join(' · '))}</small></div></li>`).join('');
    box.hidden = !items.length; input.setAttribute('aria-expanded', String(!!items.length));
    if (sel >= 0) input.setAttribute('aria-activedescendant', `rp-${which}-o${sel}`); else input.removeAttribute('aria-activedescendant');
  };
  input.addEventListener('input', () => {
    place[which] = null; clearTimeout(timer); if (ctl) ctl.abort();
    const text = input.value.trim();
    if (text.length < 2) { items = []; close(); return; }
    timer = setTimeout(async () => {
      ctl = new AbortController();
      try { items = await geocode(text, ctl.signal); sel = -1; if (document.activeElement === input) draw(); } catch (e) { /* aborted or offline: keep typing */ }
    }, 140);
  });
  input.addEventListener('keydown', e => {
    if (box.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; draw(); }
    else if (e.key === 'Enter' && items.length) { e.preventDefault(); pick(items[Math.max(0, sel)]); }
    else if (e.key === 'Escape') close();
  });
  // pointerdown instead of click: the choice is made before the input loses focus
  box.addEventListener('pointerdown', e => { const li = e.target.closest('li'); if (!li) return; e.preventDefault(); pick(items[[...box.children].indexOf(li)]); });
  input.addEventListener('blur', () => setTimeout(close, 120));
  input.addEventListener('focus', () => { if (items.length && !place[which]) draw(); });
  return { set: p => { place[which] = p; input.value = p ? p.name : ''; items = []; close(); } };
}
const F = { from: field('from'), to: field('to') };
$('.rp-swap').addEventListener('click', () => { const a = place.from, b = place.to, av = $('#rp-from').value, bv = $('#rp-to').value; F.from.set(b); F.to.set(a); if (!b) $('#rp-from').value = bv; if (!a) $('#rp-to').value = av; });
// The button shows the nearest address instead of only "My location"; the search still starts at the exact position.
async function nearest(lat, lon) {
  const r = await fetch(`${API}/api/v1/reverse-geocode?place=${lat},${lon}`);
  if (!r.ok) throw new Error('reverse ' + r.status);
  const list = await r.json(), a = list.find(x => x.type === 'ADDRESS') || list[0];
  if (!a || !a.name) return '';
  const areas = a.areas || [], city = areas.find(x => x.default) || areas.find(x => x.adminLevel === 8) || areas.find(x => x.adminLevel === 4);
  return city && city.name !== a.name ? `${a.name}, ${city.name}` : a.name;
}
$('.rp-here').addEventListener('click', () => {
  const btn = $('.rp-here');
  if (!navigator.geolocation) return message(L.geoT, L.geoErr);
  if (btn.classList.contains('busy')) return;
  btn.classList.add('busy');
  navigator.geolocation.getCurrentPosition(
    p => {
      btn.classList.remove('busy');
      const me = { name: L.here, id: '', lat: +p.coords.latitude.toFixed(5), lon: +p.coords.longitude.toFixed(5), type: 'PLACE', here: true };
      F.from.set(me);
      nearest(me.lat, me.lon).then(n => { if (n && place.from === me) { me.name = n; $('#rp-from').value = n; } }).catch(() => { /* keep "My location" */ });
    },
    e => { btn.classList.remove('busy'); message(L.geoT, e && e.code === 1 ? L.geoDenied : L.geoErr); },
    { timeout: 15000, maximumAge: 60000 });
});

/* ---------- When ---------- */
const modeSel = $('#rp-mode'), dateIn = $('#rp-date'), timeIn = $('#rp-time');
const pad = n => String(n).padStart(2, '0');
function setNow() { const d = new Date(); dateIn.value = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; timeIn.value = `${pad(d.getHours())}:${pad(d.getMinutes())}`; }
setNow();
const syncWhen = () => { const now = modeSel.value === 'now'; dateIn.disabled = timeIn.disabled = now; if (now) setNow(); };
modeSel.addEventListener('change', syncWhen); syncWhen();
[dateIn, timeIn].forEach(i => i.addEventListener('change', () => { if (modeSel.value === 'now') modeSel.value = 'dep'; }));

/* ---------- Search ---------- */
const out = $('#rp-out');
let last = null, busy = false, searchCtl;
function message(t, x, retry) { last = null; clearRoute(); out.innerHTML = `<div class="rp-msg" role="status"><b>${esc(t)}</b>${esc(x)}${retry ? `<button class="key" type="button" data-retry>${L.retry}</button>` : ''}</div>`; }
const EXAMPLES = window.PUBLIT_EXAMPLES || [['Wien Hauptbahnhof', 'München Hauptbahnhof'], ['Wien Stephansplatz', 'Flughafen Wien'], ['Berlin Hauptbahnhof', 'Praha hl.n.'], ['Zürich HB', 'Milano Centrale']];
function showEmpty() {
  out.innerHTML = `<div class="rp-empty"><b>${L.emptyT}</b>${L.emptyX}<div class="rp-ex">${EXAMPLES.map((e, i) => `<button type="button" data-ex="${i}">${esc(e[0])} → ${esc(e[1])}</button>`).join('')}</div></div>`;
}
out.addEventListener('click', e => {
  const ex = e.target.closest('[data-ex]');
  if (ex) { const [a, b] = EXAMPLES[+ex.dataset.ex]; place.from = place.to = null; $('#rp-from').value = a; $('#rp-to').value = b; search(); return; }
  const more = e.target.closest('[data-page]'); if (more) { more.disabled = true; more.classList.add('busy'); search(more.dataset.page); return; }
  if (e.target.closest('[data-retry]')) { search(); return; }
  const share = e.target.closest('[data-share]'); if (share) { shareLink(share); return; }
});
// one connection is open at a time; the map follows it
out.addEventListener('toggle', e => {
  const d = e.target; if (!d.classList || !d.classList.contains('rp-it')) return;
  if (!last) return;
  if (d.open) { $$('.rp-it[open]', out).forEach(o => { if (o !== d) o.open = false; }); last.open = last.its[+d.dataset.i]; select(+d.dataset.i); }
  else if (last.open === last.its[+d.dataset.i]) last.open = null;
}, true);

async function resolve(which) {
  if (place[which]) return place[which];
  const text = $(`#rp-${which}`).value.trim();
  if (!text) { $(`#rp-${which}`).focus(); return null; }
  const list = await geocode(text);
  if (!list.length) { message(L.pickT, L.pickX(text)); return null; }
  F[which].set(list[0]);
  return list[0];
}
const ref = p => p.id || `${p.lat},${p.lon}`;
const key = it => it.startTime + it.endTime + it.legs.map(l => l.tripId || l.mode).join();
async function search(cursor) {
  if (searchCtl) searchCtl.abort();
  searchCtl = new AbortController();
  busy = true;
  if (!cursor) out.innerHTML = '<div class="rp-list" aria-busy="true"><div class="rp-skel"></div><div class="rp-skel"></div><div class="rp-skel"></div></div>';
  try {
    const from = await resolve('from'); if (!from) { busy = false; if (!$('.rp-msg', out)) showEmpty(); return; }
    const to = await resolve('to'); if (!to) { busy = false; if (!$('.rp-msg', out)) showEmpty(); return; }
    if (ref(from) === ref(to) || (Math.abs(from.lat - to.lat) < 2e-4 && Math.abs(from.lon - to.lon) < 2e-4)) { busy = false; message(L.sameT, L.sameX); $('#rp-to').focus(); return; }
    if (modeSel.value === 'now') setNow();
    const when = new Date(`${dateIn.value}T${timeIn.value || '00:00'}`);
    const p = new URLSearchParams({ fromPlace: ref(from), toPlace: ref(to), time: (isNaN(when) ? new Date() : when).toISOString(), numItineraries: '5' });
    if (modeSel.value === 'arr') p.set('arriveBy', 'true');
    if (cursor) { p.set('pageCursor', cursor); p.set('maxItineraries', '6'); }
    const r = await fetch(`${API}/api/v5/plan?${p}`, { signal: searchCtl.signal });
    if (r.status === 400 && /timetable window/.test(await r.clone().text())) { busy = false; message(L.dateT, L.dateX); return; }
    if (!r.ok) throw new Error('plan ' + r.status);
    const d = await r.json();
    let its = (d.itineraries || []).sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
    if (cursor && last && last.its.length) {
      // Earlier and Later extend the list, the open connection stays where it is
      const later = cursor === last.next, seen = new Set(last.its.map(key)), add = its.filter(it => !seen.has(key(it))), chosen = last.its[last.sel];
      its = later ? [...last.its, ...add] : [...add, ...last.its];
      last = { from, to, its, prev: later ? last.prev : d.previousPageCursor, next: later ? d.nextPageCursor : last.next, sel: its.indexOf(chosen), open: last.open, drawn: last.drawn };
    } else last = { from, to, its, prev: d.previousPageCursor, next: d.nextPageCursor, sel: -1 };
    busy = false;
    render();
    offers(its);
    // a link that brings this search back
    const u = new URLSearchParams({ from: from.here ? '' : from.name, to: to.name });
    if (from.here) u.delete('from');
    if (qs.get('lang') && !FIXED) u.set('lang', lang);
    history.replaceState(null, '', '?' + u);
    if (!cursor && innerWidth < 1000) (its.length ? mapWrap : out).scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  } catch (e) {
    if (e.name === 'AbortError') return;
    busy = false;
    if (navigator.onLine === false) message(L.offT, L.offX, true); else message(L.errT, L.errX, true);
  }
}
$('#rp-form').addEventListener('submit', e => { e.preventDefault(); search(); });

/* ---------- Results ---------- */
function chip(l) {
  if (isWalk(l)) return `<span class="rp-chip walk">${ICON.WALK}${Math.max(1, Math.round(l.duration / 60))}</span>`;
  const bg = l.routeColor ? `#${l.routeColor}` : '', fg = l.routeTextColor ? `#${l.routeTextColor}` : (bg ? '#fff' : '');
  return `<span class="rp-chip"${bg ? ` style="background:${esc(bg)};color:${esc(fg)}"` : ''}>${esc(l.displayName || l.routeShortName || l.mode)}</span>`;
}
function step(l, isLast) {
  const tz = l.from.tz, dep = delayMin(l.startTime, l.scheduledStartTime);
  const color = !isWalk(l) && l.routeColor ? ` style="--lc:#${esc(l.routeColor)}"` : '';
  const track = l.from.track ? `<span class="rp-plat">${L.plat} ${esc(l.from.track)}</span>` : '';
  let line;
  if (isWalk(l)) line = `<div class="rp-line">${L.walk}, ${dur(l.duration)}${l.distance ? ` · ${l.distance < 1000 ? Math.round(l.distance / 10) * 10 + ' m' : (l.distance / 1000).toFixed(1).replace('.', lang === 'de' ? ',' : '.') + ' km'}` : ''}</div>`;
  else {
    const inter = l.intermediateStops || [];
    const stops = inter.length ? `<details class="rp-stops"><summary>${L.stops(inter.length + 1)} · ${dur(l.duration)}</summary><ol>${inter.map(s => `<li><span>${hm(s.arrival || s.departure, s.tz)}</span>${esc(s.name)}</li>`).join('')}</ol></details>` : `<div class="rp-stops">${dur(l.duration)}</div>`;
    line = `<div class="rp-line">${chip(l)}<span>${l.headsign ? `${L.dir} ${esc(l.headsign)}` : ''}${l.agencyName ? ` · ${esc(l.agencyName)}` : ''}</span></div>${l.cancelled ? `<div class="rp-alert">${L.cancelled}</div>` : ''}${stops}`;
  }
  let html = `<li class="rp-step${isWalk(l) ? ' walk' : ''}"${color}><time>${hm(l.startTime, tz)}${delayTag(dep, l.realTime)}</time><span class="rp-rail"></span><div><b>${esc(nameOf(l.from, true))}${track}</b>${line}</div></li>`;
  if (isLast) {
    const arr = delayMin(l.endTime, l.scheduledEndTime), tr = l.to.track ? `<span class="rp-plat">${L.plat} ${esc(l.to.track)}</span>` : '';
    html += `<li class="rp-step end"${color}><time>${hm(l.endTime, l.to.tz)}${delayTag(arr, l.realTime)}</time><span class="rp-rail"></span><div><b>${esc(nameOf(l.to, false))}${tr}</b></div></li>`;
  }
  return html;
}
// The app link for one connection, in the format the apps share (SharedRoute): `i` is the MOTIS itinerary ID as
// `b` + base64url, so the app opens exactly this connection with live times. Values use %20, never `+` (the apps
// read `+` as a plus). `d` is the planned departure of the first leg, as the apps send it.
function appQuery(it, from, to) {
  const v = [];
  if (it.id) v.push(['i', 'b' + it.id.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')]);
  const first = it.legs[0], dep = (first && (first.scheduledStartTime || first.startTime)) || it.startTime;
  v.push(['f', from.name], ['fl', `${from.lat},${from.lon}`], ['t', to.name], ['tl', `${to.lat},${to.lon}`], ['d', String(Math.round(new Date(dep) / 1000))]);
  return v.map(([k, x]) => `${k}=${encodeURIComponent(x)}`).join('&');
}
const nameOf = (p, start) => p.name === 'START' ? last.from.name : p.name === 'END' ? last.to.name : p.name;
function render() {
  if (!last) return;
  const { from, to, its } = last;
  if (!its.length) { out.innerHTML = `<div class="rp-msg" role="status"><b>${L.noneT}</b>${L.noneX}</div>${pager()}`; return; }
  const day0 = dayOf(new Date().toISOString());
  // one time axis for the whole list, so the bars can be compared at a glance
  const t0 = Math.min(...its.map(it => +new Date(it.startTime))), t1 = Math.max(...its.map(it => +new Date(it.endTime))), span = Math.max(1, t1 - t0);
  const pct = ms => (ms / span * 100).toFixed(2);
  const quick = its.length > 1 ? its.reduce((a, b) => b.duration < a.duration ? b : a) : null;
  const few = its.length > 1 && its.some(it => it.transfers !== its[0].transfers) ? its.reduce((a, b) => b.transfers < a.transfers ? b : a) : null;
  let fresh = 0;
  const items = its.map((it, i) => {
    const bar = it.legs.map(l => { const a = +new Date(l.startTime), b = +new Date(l.endTime); return `<i class="${isWalk(l) ? 'w' : ''}" style="left:${pct(a - t0)}%;width:${pct(b - a)}%${!isWalk(l) && l.routeColor ? `;background:#${esc(l.routeColor)}` : ''}"></i>`; }).join('');
    const badge = it === quick ? `<em class="rp-badge">${L.fastest}</em>` : it === few ? `<em class="rp-badge">${L.fewest}</em>` : '';
    // short walks at both ends are part of the stop, not worth a chip
    const legs = it.legs.filter(l => !(isWalk(l) && l.duration < 120));
    const first = it.legs[0], lastLeg = it.legs[it.legs.length - 1];
    const tz1 = first.from.tz, tz2 = lastLeg.to.tz;
    const rt = it.legs.some(l => l.realTime), dDep = delayMin(first.startTime, first.scheduledStartTime);
    const date = dayOf(it.startTime, tz1) !== day0 ? new Intl.DateTimeFormat(lang === 'de' ? 'de-AT' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: tz1 }).format(new Date(it.startTime)) + ' · ' : '';
    const ops = [...new Set(it.legs.filter(l => !isWalk(l) && l.agencyName).map(l => l.agencyName))];
    const deep = `${BASE}open/#route?${appQuery(it, from, to)}`;
    const open = last.open === it || (i === 0 && its.length === 1);
    return `<li${it.seen ? ' class="seen"' : ` style="--n:${fresh++}"`}><details class="rp-it" data-i="${i}"${open ? ' open' : ''}><summary>
      <span class="rp-times">${hm(it.startTime, tz1)} – ${hm(it.endTime, tz2)}${delayTag(dDep, rt)}${badge}</span>
      <span class="rp-dur">${dur(it.duration)}<small>${L.transfers(it.transfers)}</small></span>
      <span class="rp-bar" aria-hidden="true">${bar}</span>
      <span class="rp-legs">${legs.map(chip).join('<span class="rp-sep">›</span>')}</span>
      <span class="rp-meta">${date}${esc(ops.slice(0, 3).join(', '))}${ops.length > 3 ? ' …' : ''}</span>
    </summary><div class="rp-detail">
      <ol class="rp-steps">${it.legs.map((l, k) => step(l, k === it.legs.length - 1)).join('')}</ol>
      <div class="rp-actions">${buyKey(it)}<a class="key key-ink" href=${attr(deep)}>${L.open}</a><button class="key" type="button" data-share>${L.share}</button></div>
    </div></details></li>`;
  }).join('');
  out.innerHTML = `<div class="rp-head"><b>${esc(from.name)} → ${esc(to.name)}</b><span>${L.results}</span></div><ol class="rp-list">${items}</ol>${pager()}
    <div class="rp-app"><div><b>${L.appT}</b><span>${L.appX}</span></div><a class="key" href=${attr(BASE + '#laden')}>${L.appB}</a></div>`;
  its.forEach(it => { it.seen = true; });
  const keep = last.sel; last.sel = -1; select(keep >= 0 && keep < its.length ? keep : 0, keep >= 0);
}
const price = o => new Intl.NumberFormat(lang === 'de' ? 'de-AT' : 'en-GB', { style: 'currency', currency: o.currency || 'EUR' }).format((o.amount || 0) / 100);
function buyKey(it) {
  const t = it.tickets;
  if (!t || !t.offers.length) return '';
  const one = t.offers.length === 1;
  const href = `${TICKETS}/#/p/${encodeURIComponent(t.offers[0].productId)}`;
  const total = t.extra ? price(t.extra) : one ? price(t.offers[0].price) : '';
  return `<a class="key key-buy" href=${attr(href)} title=${attr(t.offers.map(o => `${o.name?.[lang] || o.name?.en || o.name || ''} (${o.operator})`).join(', '))}>${one ? L.buy(total) : L.buyN(t.offers.length, total)}</a>`;
}
// Which connections the shop has a ticket for. Silent on any error: the planner works without the shop.
async function offers(its) {
  const todo = its.filter(it => !it.tickets).slice(0, 12);
  if (!todo.length) return;
  const slim = it => ({ legs: it.legs.slice(0, 16).map(({ legGeometry, steps, ...l }) => l) });
  try {
    const r = await fetch(`${TICKETS}/v1/coverage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ journeys: todo.map(slim), offers: true }) });
    if (!r.ok) return;
    const d = await r.json();
    for (const j of d.journeys || []) {
      const it = todo[j.index]; if (!it || !j.coverage) continue;
      const seen = new Set();
      const list = (j.coverage.legs || []).map(l => l.offer).filter(o => o && !seen.has(o.productId) && seen.add(o.productId));
      it.tickets = { offers: list, extra: j.coverage.extra };
    }
    if (last && last.its === its && todo.some(it => it.tickets && it.tickets.offers.length)) {
      for (const it of todo) {
        const el = $(`.rp-it[data-i="${its.indexOf(it)}"] .rp-actions`, out);
        if (el && it.tickets && it.tickets.offers.length && !$('.key-buy', el)) el.insertAdjacentHTML('afterbegin', buyKey(it));
      }
    }
  } catch { /* shop not reachable: no buy buttons */ }
}
const pager = () => last && (last.prev || last.next) ? `<div class="rp-more">${last.prev ? `<button class="key" type="button" data-page="${esc(last.prev)}">← ${L.earlier}</button>` : ''}${last.next ? `<button class="key" type="button" data-page="${esc(last.next)}">${L.later} →</button>` : ''}</div>` : '';
async function shareLink(btn) {
  const url = location.href, title = `${last.from.name} → ${last.to.name}`;
  try {
    if (navigator.share) await navigator.share({ title, url });
    else { await navigator.clipboard.writeText(url); const t = btn.textContent; btn.textContent = L.copied; setTimeout(() => { btn.textContent = t; }, 1600); }
  } catch (e) { /* closed share sheet */ }
}

/* ---------- Map: loaded only when someone asks for it ---------- */
function decode(str, precision) {
  const f = Math.pow(10, precision || 6), out = []; let i = 0, lat = 0, lon = 0;
  while (i < str.length) {
    for (const k of [0, 1]) { let r = 0, s = 0, b; do { b = str.charCodeAt(i++) - 63; r |= (b & 31) << s; s += 5; } while (b >= 32); const d = r & 1 ? ~(r >> 1) : r >> 1; if (k) lon += d; else lat += d; }
    out.push([lon / f, lat / f]);
  }
  return out;
}
let mapLib, map, mapReady, drawRun = 0, pins = [];
const mapWrap = $('#rp-mapwrap'), mapBox = $('#rp-map');
const dark = () => matchMedia('(prefers-color-scheme: dark)').matches;
const loadMap = () => mapLib || (mapLib = new Promise((ok, fail) => {
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/4.7.1/maplibre-gl.min.css'; document.head.appendChild(css);
  const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/4.7.1/maplibre-gl.min.js'; s.onload = ok; s.onerror = fail; document.head.appendChild(s);
}));
// One map for the page. On wide screens it opens with Europe once the browser is idle, on phones with the first result.
// Without WebGL (hardware acceleration off, strict privacy modes such as Firefox resistFingerprinting or LibreWolf)
// MapLibre cannot draw. Then the map area says so once instead of staying an empty box.
const hasGL = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } };
function noMap() {
  mapReady = Promise.resolve(null);
  if (!mapWrap || mapWrap.classList.contains('nogl')) return null;
  mapWrap.hidden = false; mapWrap.classList.add('nogl');
  const p = document.createElement('p'); p.className = 'rp-nomap'; p.dataset.l = 'noMap'; p.textContent = L.noMap; mapWrap.appendChild(p);
  if (last && last.drawn) sketch(last.drawn);
  return null;
}
// Without WebGL the chosen connection is still drawn: its lines on a plain background, scaled like a map
// (Web Mercator), with start and destination named. No tiles, no library, works in every browser.
function sketch(it) {
  if (!mapWrap.classList.contains('nogl')) return;
  let box = $('.rp-sketch', mapWrap);
  if (!box) { box = document.createElement('div'); box.className = 'rp-sketch'; mapWrap.prepend(box); }
  const legs = it.legs.filter(l => l.legGeometry && l.legGeometry.points).map(l => ({ walk: isWalk(l), color: !isWalk(l) && l.routeColor ? '#' + l.routeColor : null, pts: decode(l.legGeometry.points, l.legGeometry.precision) })).filter(l => l.pts.length > 1);
  const A = it.legs[0].from, B = it.legs[it.legs.length - 1].to;
  if (!legs.length) legs.push({ walk: false, color: null, pts: [[A.lon, A.lat], [B.lon, B.lat]] });
  const merc = ([lon, lat]) => [lon, -Math.log(Math.tan(Math.PI / 4 + Math.max(-85, Math.min(85, lat)) * Math.PI / 360)) * 180 / Math.PI];
  const all = legs.flatMap(l => l.pts.map(merc));
  const xs = all.map(c => c[0]), ys = all.map(c => c[1]);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const span = Math.max(x1 - x0, y1 - y0, .004);
  const W = Math.round(Math.max(300, Math.min(900, mapWrap.clientWidth || 600))), H = Math.round(Math.max(220, Math.min(460, W * .62))), pad = W < 500 ? 34 : 50, k = Math.min((W - 2 * pad) / Math.max(x1 - x0, span * .35), (H - 2 * pad) / Math.max(y1 - y0, span * .35));
  const ox = (W - (x1 - x0) * k) / 2, oy = (H - (y1 - y0) * k) / 2;
  const xy = c => { const m = merc(c); return [(ox + (m[0] - x0) * k).toFixed(1), (oy + (m[1] - y0) * k).toFixed(1)]; };
  const path = pts => pts.map((c, i) => (i ? 'L' : 'M') + xy(c).join(' ')).join('');
  const [ax, ay] = xy([A.lon, A.lat]), [bx, by] = xy([B.lon, B.lat]);
  // names sit above their dot (below it near the top edge), reaching inwards, so they never cover each other or the dot
  const label = (x, y, text, east, below) => `<text x="${east ? Math.max(+x + 8, 160) : Math.min(+x - 8, W - 160)}" y="${below || +y < 40 ? +y + 26 : +y - 15}" text-anchor="${east ? 'end' : 'start'}">${esc(short(text).slice(0, 30))}</text>`;
  // two names on one height that would run into each other: the destination goes under its dot
  const clash = Math.abs(ay - by) < 22 && Math.abs(ax - bx) < (short(nameOf(A)).length + short(nameOf(B)).length) * 7.6 + 16;
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(L.mapA)}">
    ${legs.filter(l => !l.walk).map(l => `<path class="case" d="${path(l.pts)}"/>`).join('')}
    ${legs.map(l => `<path class="${l.walk ? 'walk' : 'ride'}" d="${path(l.pts)}"${l.color ? ` style="stroke:${esc(l.color)}"` : ''}/>`).join('')}
    <circle class="a" cx="${ax}" cy="${ay}" r="7"/><circle class="b" cx="${bx}" cy="${by}" r="7"/>
    ${label(ax, ay, nameOf(A), A.lon > B.lon)}${label(bx, by, nameOf(B), B.lon >= A.lon, clash)}
  </svg>`;
}
const initMap = () => mapReady || (!hasGL() ? (noMap(), mapReady) : mapReady = loadMap().then(() => new Promise((ok, fail) => {
  mapWrap.hidden = false; mapWrap.classList.add('live');
  map = new maplibregl.Map({ container: mapBox, style: `https://tiles.openfreemap.org/styles/${dark() ? 'dark' : 'positron'}`, center: [12.5, 48.6], zoom: innerWidth < 1000 ? 2.6 : 3.5, attributionControl: { compact: true }, cooperativeGestures: true, fadeDuration: calm ? 0 : 200 });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  map.on('load', () => {
    relabel();
    // the route runs under the place names, like in the apps, so towns along the way stay readable
    const under = (map.getStyle().layers.find(l => l.type === 'symbol') || {}).id;
    map.addSource('route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addSource('stops', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    const ink = dark() ? '#f2f2f0' : '#111111', ground = dark() ? '#111111' : '#ffffff';
    map.addLayer({ id: 'route-case', type: 'line', source: 'route', filter: ['==', ['get', 'walk'], false], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ground, 'line-width': 8, 'line-opacity': .9 } }, under);
    map.addLayer({ id: 'route-walk', type: 'line', source: 'route', filter: ['==', ['get', 'walk'], true], paint: { 'line-color': '#8b8b85', 'line-width': 3, 'line-dasharray': [1, 2] } }, under);
    map.addLayer({ id: 'route', type: 'line', source: 'route', filter: ['==', ['get', 'walk'], false], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['coalesce', ['get', 'color'], ink], 'line-width': 4.5 } }, under);
    map.addLayer({ id: 'stops', type: 'circle', source: 'stops', paint: { 'circle-radius': 4.5, 'circle-color': ground, 'circle-stroke-color': ink, 'circle-stroke-width': 2 } });
    mapWrap.classList.add('on');
    const at = $('.maplibregl-ctrl-attrib', mapBox); if (at) { at.classList.remove('maplibregl-compact-show'); at.removeAttribute('open'); }
    ok(map);
  });
  // a WebGL context that is lost or refused after the start
  map.on('error', e => { if (/webgl/i.test(String(e && e.error && e.error.message))) fail(e.error); });
})).catch(e => {
  if (window.maplibregl && !hasGL()) return noMap();
  if (e && /webgl/i.test(String(e.message))) { try { map && map.remove(); } catch (_) {} map = null; mapWrap.classList.remove('live', 'on'); return noMap(); }
  mapWrap.hidden = true; mapReady = null; return null;
}));
// Countries, regions and capitals carry the page's language (Österreich, Wien / Austria, Vienna). Towns keep their
// local name, the one on the station signs and tickets (Sopron, not Ödenburg).
function relabel() {
  if (!map || !map.isStyleLoaded()) return;
  const field = ['coalesce', ['get', 'name:' + lang], ['get', 'name:latin'], ['get', 'name']];
  map.getStyle().layers.forEach(l => {
    if (l.type !== 'symbol' || !/country|continent|state|capital/.test(l.id)) return;
    const f = map.getLayoutProperty(l.id, 'text-field');
    if (f && /name/.test(JSON.stringify(f))) map.setLayoutProperty(l.id, 'text-field', field);
  });
}
function clearRoute() {
  const sk = $('.rp-sketch', mapWrap); if (sk) sk.remove();
  drawRun++; pins.forEach(p => p.remove()); pins = [];
  if (map && map.getSource('route')) { map.getSource('route').setData({ type: 'FeatureCollection', features: [] }); map.getSource('stops').setData({ type: 'FeatureCollection', features: [] }); }
}
// the label of the eastern end points left, so both names stay inside the map
function pin(p, cls, text, east) {
  const el = document.createElement('div'); el.className = 'rp-pin ' + cls + (east ? ' east' : ''); el.innerHTML = `<i></i><span>${esc(text)}</span>`;
  pins.push(new maplibregl.Marker({ element: el, anchor: east ? 'right' : 'left', offset: [east ? 8 : -8, 0] }).setLngLat([p.lon, p.lat]).addTo(map));
}
// Draws the connection leg by leg: the line grows from origin to destination while the map moves to it.
async function drawRoute(it, fast) {
  const run = ++drawRun;
  if (!await initMap()) { if (run === drawRun) sketch(it); return; }
  if (run !== drawRun) return;
  pins.forEach(p => p.remove()); pins = [];
  const legs = it.legs.filter(l => l.legGeometry && l.legGeometry.points).map(l => ({ walk: isWalk(l), color: !isWalk(l) && l.routeColor ? '#' + l.routeColor : null, pts: decode(l.legGeometry.points, l.legGeometry.precision) })).filter(l => l.pts.length > 1);
  const b = new maplibregl.LngLatBounds(); legs.forEach(l => l.pts.forEach(c => b.extend(c)));
  if (b.isEmpty()) { [it.legs[0].from, it.legs[it.legs.length - 1].to].forEach(p => b.extend([p.lon, p.lat])); }
  const wide = innerWidth >= 1000, ms = calm ? 0 : fast ? 450 : 1100;
  // the part of the map below the fold does not count, the whole route should be visible without scrolling
  const below = Math.max(0, Math.min(mapBox.getBoundingClientRect().bottom - innerHeight, mapBox.clientHeight - 260));
  map.fitBounds(b, { padding: wide ? { top: 70, bottom: 70 + below, left: 70, right: 90 } : { top: 40, bottom: 48, left: 40, right: 40 }, maxZoom: 15, duration: ms, essential: false });
  const ride = it.legs.filter(l => !isWalk(l));
  map.getSource('stops').setData({ type: 'FeatureCollection', features: ride.slice(1).map(l => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [l.from.lon, l.from.lat] } })) });
  const A = it.legs[0].from, B = it.legs[it.legs.length - 1].to;
  pin(A, 'a', nameOf(A), A.lon > B.lon); pin(B, 'b', nameOf(B), B.lon >= A.lon);
  const total = legs.reduce((n, l) => n + l.pts.length, 0), src = map.getSource('route');
  const frame = k => {
    let left = Math.max(2, Math.round(total * k));
    src.setData({ type: 'FeatureCollection', features: legs.map(l => { const n = Math.min(l.pts.length, left); left -= n; return n > 1 ? { type: 'Feature', properties: { walk: l.walk, color: l.color }, geometry: { type: 'LineString', coordinates: n === l.pts.length ? l.pts : l.pts.slice(0, n) } } : null; }).filter(Boolean) });
  };
  if (!ms || !total) { frame(1); return; }
  const start = performance.now();
  const tick = now => { if (run !== drawRun) return; const k = Math.min(1, (now - start) / ms); frame(1 - Math.pow(1 - k, 3)); if (k < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
function select(i, fast) {
  if (!last || !last.its[i]) return;
  const same = last.drawn === last.its[i];
  last.sel = i; last.drawn = last.its[i]; mapWrap.classList.add('live');
  $$('.rp-it', out).forEach(d => d.classList.toggle('sel', +d.dataset.i === i));
  if (!same) drawRoute(last.its[i], fast);
}
if (innerWidth >= 1000 && mapBox) (window.requestIdleCallback || (f => setTimeout(f, 600)))(() => initMap(), { timeout: 2500 });

/* ---------- Start: a link or the home page form may bring origin and destination ---------- */
applyLang();
let qFrom = qs.get('from'), qTo = qs.get('to');
// ?q= takes one line, as typed into a browser's address bar: "Wien nach Graz", "Vienna to Graz", "Wien - Graz"
const q = (qs.get('q') || '').trim().slice(0, 200);
if (q && !qFrom && !qTo) {
  const m = q.replace(/^(von|from)\s+/i, '').match(/^(.+?)\s+(?:nach|to|bis|→|->|–|-)\s+(.+)$/i);
  if (m) { qFrom = m[1].trim(); qTo = m[2].trim(); } else qTo = q;
}
if (!qFrom && !qTo && RP.dataset.from) { qFrom = RP.dataset.from; qTo = RP.dataset.to; }
if (qFrom) $('#rp-from').value = qFrom;
if (qTo) $('#rp-to').value = qTo;
if (qFrom && qTo) search(); else showEmpty();
})();

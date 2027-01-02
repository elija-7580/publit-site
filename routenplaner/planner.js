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
// Our own pages link example trips as #q=…, not ?q=…: Google crawls every ?q= address as a page of its own
// ("Alternative page with proper canonical tag"), a fragment it leaves alone. ?q= still works (address bar, OpenSearch).
{ const hq = new URLSearchParams(location.hash.slice(1)).get('q'); if (hq && !qs.has('q')) qs.set('q', hq); }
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
    changeAt: 'Umstieg', spare: d => `${d} Zeit`, tight: 'Sehr knapp', missed: 'Geht sich nicht aus', station: n => `Bahnhofswechsel: weiter ab ${n}`,
    samePlat: (p, g) => `Am selben ${g ? 'Gleis' : 'Steig'} ${p}`, platTo: (a, b, g) => g ? `Von Gleis ${a} zu Gleis ${b}` : `Von Steig ${a} zu Steig ${b}`, toPlat: (p, g) => `Weiter ab ${g ? 'Gleis' : 'Steig'} ${p}`, fromPlat: (p, g) => `Ankunft ${g ? 'Gleis' : 'Steig'} ${p}`,
    gleis: 'Gleis', platWas: w => `Geändert, geplant war ${w}`, planned: 'Fahrplanzeit', access: 'barrierefrei', reserve: 'Reservierung nötig', bikes: 'Fahrrad erlaubt', more: 'Mehr beim Betrieb', stopX: 'Halt entfällt',
    inter: n => n === 1 ? '1 Zwischenhalt' : n + ' Zwischenhalte', tix: 'Tickets', tixX: 'Direkt bei den Betrieben. Bei der Deutschen Bahn ist die Suche schon ausgefüllt.',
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
    changeAt: 'Change', spare: d => `${d} to spare`, tight: 'Very tight', missed: 'Will not work', station: n => `Station change: go on from ${n}`,
    samePlat: (p, g) => `Same platform ${p}`, platTo: (a, b) => `From platform ${a} to platform ${b}`, toPlat: p => `Go on from platform ${p}`, fromPlat: p => `Arrive at platform ${p}`,
    gleis: 'Platform', platWas: w => `Changed, was ${w}`, planned: 'Timetable', access: 'step-free', reserve: 'Reservation required', bikes: 'Bikes allowed', more: 'More from the operator', stopX: 'Stop cancelled',
    inter: n => n === 1 ? '1 stop in between' : n + ' stops in between', tix: 'Tickets', tixX: 'Straight from the operators. For Deutsche Bahn the search is already filled in.',
    types: { STOP: 'Stop', ADDRESS: 'Address', PLACE: 'Place' },
  },
};
// Pages in other languages (tools/local.py) load routenplaner/lang/<code>.js first; what it leaves out stays English.
const EXTRA = window.PUBLIT_LANG && window.PUBLIT_LANG.code === FIXED ? window.PUBLIT_LANG : null;
if (EXTRA) TXT[FIXED] = { ...TXT.en, ...EXTRA.txt };
let lang = FIXED || qs.get('lang') || localStorage.getItem('lang') || (navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en');
if (!Object.keys(TXT).includes(lang)) lang = 'en';
const locale = () => EXTRA ? EXTRA.locale : lang === 'de' ? 'de-AT' : 'en-GB';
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
  if (!EXTRA) $('.lang').addEventListener('click', () => {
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
const hm = (iso, tz) => new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit', timeZone: tz || undefined }).format(new Date(iso));
const dayOf = (iso, tz) => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: tz || undefined }).format(new Date(iso));
const dur = s => { const m = Math.round(s / 60); return m < 60 ? `${m} ${L.min}` : `${Math.floor(m / 60)} ${L.h} ${String(m % 60).padStart(2, '0')} ${L.min}`; };
const delayMin = (real, sched) => real && sched ? Math.round((new Date(real) - new Date(sched)) / 60000) : 0;
const delayTag = (d, rt) => d > 0 ? `<small class="rp-late">+${d}</small>` : rt ? `<small class="rp-ok">${L.ontime}</small>` : '';
const isWalk = l => l.mode === 'WALK';
const ICON = {
  STOP: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="3.5" width="12" height="14" rx="3"/><path d="M6 11.5h12M9 20.5l1.5-3M15 20.5l-1.5-3"/><circle cx="9.5" cy="14.5" r=".6" fill="currentColor"/><circle cx="14.5" cy="14.5" r=".6" fill="currentColor"/></svg>',
  PLACE: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s6.5-5.6 6.5-10.5a6.5 6.5 0 0 0-13 0C5.500 15.400 12 21 12 21z"/><circle cx="12" cy="10.500" r="2.300"/></svg>',
  SWAP: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/></svg>',
  WALK: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="4.500" r="1.600"/><path d="M9.500 21l2-6-2.500-2.500 1-5 3 3 3.500 1.500M14 21l-1.500-4.500M7 11.500l3-4"/></svg>',
};

/* ---------- Lines, colours and operators, as the apps show them (Publit: ModeStyle.swift, TicketShopDirectory.swift) ---------- */
const MODE = {
  de: { HIGHSPEED_RAIL: 'Hochgeschwindigkeitszug', LONG_DISTANCE: 'Fernzug', NIGHT_RAIL: 'Nachtzug', REGIONAL_RAIL: 'Regionalzug', REGIONAL_FAST_RAIL: 'Regionalzug', RAIL: 'Zug', SUBURBAN: 'S-Bahn', METRO: 'S-Bahn', SUBWAY: 'U-Bahn', TRAM: 'Straßenbahn', BUS: 'Bus', COACH: 'Fernbus', FLEX: 'Rufbus', FERRY: 'Fähre', AIRPLANE: 'Flug', FUNICULAR: 'Standseilbahn', AERIAL_LIFT: 'Seilbahn', CABLE_CAR: 'Seilbahn', ODM: 'Rufbus' },
  en: { HIGHSPEED_RAIL: 'High-speed train', LONG_DISTANCE: 'Long-distance train', NIGHT_RAIL: 'Night train', REGIONAL_RAIL: 'Regional train', REGIONAL_FAST_RAIL: 'Regional train', RAIL: 'Train', SUBURBAN: 'S-Bahn', METRO: 'S-Bahn', SUBWAY: 'Metro', TRAM: 'Tram', BUS: 'Bus', COACH: 'Coach', FLEX: 'On-demand bus', FERRY: 'Ferry', AIRPLANE: 'Flight', FUNICULAR: 'Funicular', AERIAL_LIFT: 'Cable car', CABLE_CAR: 'Cable car', ODM: 'On-demand' },
};
if (EXTRA) MODE[FIXED] = { ...MODE.en, ...EXTRA.modes };
const modeName = m => MODE[lang][m] || MODE[lang].RAIL;
// Category codes at the start of a train name ("RJX 161" → Railjet Xpress)
const CATS = { RJX: 'Railjet Xpress', RJ: 'Railjet', ICE: 'ICE', ECE: 'EuroCity-Express', IC: 'Intercity', EC: 'EuroCity', EN: 'EuroNight', NJ: 'Nightjet', CJX: 'Cityjet Xpress', REX: 'Regionalexpress', RE: 'Regional-Express', RB: 'Regionalbahn', WB: 'Westbahn', FLX: 'Flixtrain', TGV: 'TGV', OUIGO: 'OUIGO', IRE: 'Interregio-Express', IR: 'InterRegio', FR: 'Frecciarossa', FA: 'Frecciargento', FB: 'Frecciabianca', RV: 'Regionale Veloce', AVE: 'AVE', ALVIA: 'Alvia', EST: 'Eurostar', TER: 'TER', INTERCITY: 'Intercity', INOUI: 'TGV INOUI', TL: 'Transilien', SC: 'SuperCity', EX: 'Express', RR: 'Rychlík', OS: 'Osobní vlak' };
const RAIL = new Set(['HIGHSPEED_RAIL', 'LONG_DISTANCE', 'REGIONAL_RAIL', 'REGIONAL_FAST_RAIL', 'NIGHT_RAIL', 'RAIL', 'SUBURBAN']);
const clean = v => { const s = String(v ?? '').trim(); return s || null; };
const ident = v => v.toUpperCase().replace(/[^\p{L}\p{N}]/gu, '');
const code = v => (v.match(/^\p{L}+/u) || [''])[0].toUpperCase();
// "ICE 1006" → "1006", "DRF (968)" → "968"; leading zeros of trip numbers ("000492") go
const trainNo = v => { const m = v.split(' ').pop().replace(/\W+$/, '').match(/(\d+)$/); return m && m[1].length >= 2 ? m[1].replace(/^0+(?=\d)/, '') : null; };
const category = v => { const s = clean(v); if (!s) return null; const c = code(s); return c && (c.length < s.length || CATS[c]) ? CATS[c] || null : null; };
// The Austrian rail feed has the train number as short name ("R 6046"); the public line ("R 44") is only in the route ID
function lineFromRouteId(id) {
  if (!id || !id.startsWith('at-Railway-') || !id.includes('_')) return null;
  const parts = id.slice(id.indexOf('_') + 1).split('-');
  if (parts.length < 3 || !/^\d+$/.test(parts[0])) return null;
  for (const [c, label] of [['RX', 'REX'], ['R', 'R']]) {
    if (!parts[1].startsWith(c)) continue;
    const n = parts[1].slice(c.length);
    return /^\d{1,3}$/.test(n) ? `${label} ${n}` : null;
  }
  return null;
}
// A train's name as on the departure board (DB: "29" + "ICE 1006", MÁV: "xpress 66" + "rjx 66")
function trainName(short, display, long) {
  short = clean(short); display = clean(display);
  if (!display) return null;
  const n = trainNo(display), lc = clean(long) && code(clean(long));
  if (n && !category(display) && lc && CATS[lc]) return `${lc} ${n}`;
  if (!short) return display;
  if (/^\d+$/.test(short) && /\p{L}/u.test(display) && n && short !== n) return display;
  return null;
}
function lineName(l) {
  if (l._line && l._lang === lang) return l._line;
  l._lang = lang;
  let name = lineFromRouteId(l.routeId);
  if (!name && RAIL.has(l.mode)) name = trainName(l.routeShortName, l.displayName, l.routeLongName);
  if (!name) name = clean(l.routeShortName) || clean(l.displayName);
  if (name && (l.mode === 'SUBWAY' || l.mode === 'METRO') && /^\d+B$/.test(name)) name = name.slice(0, -1) + 'bis';
  // an internal code instead of a line ("91N" for a Nightjet in the German feed): the kind of train and its number
  const no = clean(l.tripShortName) && trainNo(clean(l.tripShortName));
  if (name && RAIL.has(l.mode) && l.mode !== 'SUBURBAN' && /^\d+[A-Z]?$/.test(name) && no) name = `${CATS[code(clean(l.tripShortName))] ? code(clean(l.tripShortName)) : MODE[lang].RAIL} ${no}`;
  if (name && /^westbahn$/i.test(clean(l.agencyName) || '') && !CATS[code(name)]) name = no ? `WB ${no}` : 'WB';
  return (l._line = name || modeName(l.mode));
}
// The train number next to a badge that shows only the line or category ("RE6 · 2625", "ICE · 1006")
function serviceDetail(l) {
  if (!RAIL.has(l.mode)) return null;
  const line = lineName(l), d = clean(l.displayName);
  if (d && ident(d) !== ident(line) && trainNo(d) && trainNo(d) !== trainNo(line) && category(d)) return d;
  const no = clean(l.tripShortName) && trainNo(clean(l.tripShortName).replace(/_/g, ' '));
  if (!no || no.length < 3 || trainNo(line) === no || (d && trainNo(d) === no && ident(d) === ident(line))) return null;
  return no;
}
// Colours: the feed's own, else the brand riders know (ÖBB red, S-Bahn Wien blue), else by kind of train or mode
const isOebb = a => /\b(oebb|öbb|obb)\b/i.test(a || '') || /österreichische bundesbahnen/i.test(a || '');
function country(l) {
  for (const id of [l.routeId, l.tripId, l.from && l.from.stopId]) for (const part of String(id || '').split('_')) { const m = part.match(/^([a-z]{2})-/); if (m) return m[1]; }
  return null;
}
function brandHex(l) {
  if (!RAIL.has(l.mode) && l.mode !== 'METRO') return null;
  const c = country(l), s = lineName(l).toUpperCase().replace(/ /g, ''), w = code(s);
  const isS = l.mode === 'SUBURBAN' || l.mode === 'METRO' || /^S\d+[A-Z]?$/.test(s);
  if (c === 'at' || isOebb(l.agencyName)) {
    if (isS) return s === 'S45' ? '6CB33F' : '0067B3';
    if (w === 'RJ' || w === 'RJX') return 'E2002A';
    if (w === 'NJ' || w === 'EN' || l.mode === 'NIGHT_RAIL') return '1B2A5B';
    return null;
  }
  return c === 'de' && isS ? '008D4F' : null;
}
const TIER = { hi: ['ICE', 'ECE', 'RJ', 'RJX', 'TGV', 'INOUI', 'OUIGO', 'FR', 'FA', 'AVE', 'EST', 'ES', 'THA', 'EUROSTAR', 'RAILJET', 'FRECCIAROSSA'], ic: ['IC', 'ICD', 'INTERCITY', 'EC', 'IR', 'IRE', 'INTERREGIO', 'WB', 'FLX', 'FB', 'ALVIA', 'SC', 'EX', 'ICN', 'ICL', 'EIC', 'TLK'], night: ['NJ', 'EN', 'NIGHTJET', 'EURONIGHT'] };
function fallbackHex(l) {
  const b = brandHex(l); if (b) return b;
  if (l.mode === 'HIGHSPEED_RAIL') return '9E1B32';
  if (l.mode === 'NIGHT_RAIL') return '33308C';
  if (RAIL.has(l.mode) && l.mode !== 'SUBURBAN') {
    for (const v of [l.routeShortName, l.displayName, l.tripShortName, lineName(l)]) {
      const w = clean(v) && code(clean(v));
      if (!w) continue;
      if (TIER.hi.includes(w)) return '9E1B32';
      if (TIER.night.includes(w)) return '33308C';
      if (TIER.ic.includes(w)) return '1D3F8F';
    }
    return l.mode === 'LONG_DISTANCE' ? '1D3F8F' : '17707F';
  }
  return { BUS: '2973CC', COACH: '2973CC', FLEX: '2973CC', TRAM: 'CC2633', SUBWAY: '5940B3', FERRY: '0D8CA6', SUBURBAN: '1A8C4D', METRO: '1A8C4D', FUNICULAR: 'A15C0F', AERIAL_LIFT: 'A15C0F', CABLE_CAR: 'A15C0F', AIRPLANE: '1F6FA8', ODM: '7A3DB8' }[l.mode] || '17707F';
}
const rgb = h => { const v = parseInt(h, 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
const lum = h => { const [r, g, b] = rgb(h).map(c => { c /= 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const hex6 = v => { const s = String(v || '').replace('#', ''); return /^[0-9a-f]{6}$/i.test(s) ? s.toUpperCase() : null; };
// Badge colours with legible text (WCAG 4.5:1), as LineColors.resolve in the apps
function colors(l) {
  if (l._col) return l._col;
  const own = hex6(l.routeColor), bg = own || fallbackHex(l), given = own && hex6(l.routeTextColor);
  const fg = given && contrast(given, bg) >= 4.5 ? given : contrast('FFFFFF', bg) >= contrast('000000', bg) ? 'FFFFFF' : '000000';
  return (l._col = { bg: '#' + bg, fg: '#' + fg, raw: bg });
}
// For rails and map lines: a near-black line in dark mode (or a pale one in light mode) is lifted until it stands out
function stroke(l) {
  const c = colors(l).raw, surf = dark() ? '1A1A1C' : 'FFFFFF';
  if (contrast(c, surf) >= 1.8) return '#' + c;
  const [r, g, b] = rgb(c), t = dark() ? 255 : 0;
  for (let k = 1; k <= 20; k++) {
    const m = [r, g, b].map(x => Math.round(x + (t - x) * k / 20)).map(x => x.toString(16).padStart(2, '0')).join('');
    if (contrast(m, surf) >= 1.8) return '#' + m;
  }
  return dark() ? '#ffffff' : '#000000';
}
// Shops and short names of operators (TicketShopDirectory in the apps). Words without accents, the most specific alias wins.
const SHOPS = [
  ['DB', 'https://int.bahn.de/', ['db', 'deutsche bahn']], ['ÖBB', 'https://tickets.oebb.at/', ['obb', 'oebb', 'osterreichische bundesbahnen', 'nightjet']],
  ['WESTbahn', 'https://westbahn.at/', ['westbahn']], ['SBB', 'https://www.sbb.ch/en/tickets-offers/buy.html', ['sbb', 'cff', 'ffs', 'schweizerische bundesbahnen']],
  ['BLS', 'https://www.bls.ch/en', ['bls']], ['RhB', 'https://www.rhb.ch/en/', ['rhb', 'rhatische bahn']],
  ['Trenitalia', 'https://www.trenitalia.com/en.html', ['trenitalia']], ['Italo', 'https://www.italotreno.com/en', ['italo', 'italotreno', 'nuovo trasporto viaggiatori']],
  ['Trenord', 'https://www.trenord.it/', ['trenord']], ['SNCF Connect', 'https://www.sncf-connect.com/', ['sncf', 'ter', 'intercites', 'tgv inoui']],
  ['OUIGO', 'https://www.ouigo.com/', ['ouigo']], ['Renfe', 'https://www.renfe.com/es/en', ['renfe']], ['iryo', 'https://iryo.eu/', ['iryo']],
  ['CP', 'https://www.cp.pt/passageiros/en', ['cp', 'comboios de portugal']], ['NS', 'https://www.ns.nl/en/tickets', ['ns', 'nederlandse spoorwegen']],
  ['SNCB', 'https://www.belgiantrain.be/', ['sncb', 'nmbs']], ['CFL', 'https://www.cfl.lu/en-gb/', ['cfl']], ['Iarnród Éireann', 'https://www.irishrail.ie/en-ie/', ['irish rail', 'iarnrod eireann']],
  ['DSB', 'https://www.dsb.dk/en/', ['dsb']], ['SJ', 'https://www.sj.se/en', ['sj']], ['Vy', 'https://www.vy.no/en', ['vy']], ['VR', 'https://www.vr.fi/en', ['vr']],
  ['PKP Intercity', 'https://www.intercity.pl/en/', ['pkp intercity']], ['Polregio', 'https://polregio.pl/pl/', ['polregio']], ['České dráhy', 'https://www.cd.cz/en/', ['cd', 'ceske drahy']],
  ['RegioJet', 'https://regiojet.com/', ['regiojet']], ['Leo Express', 'https://www.leoexpress.com/en', ['leo express']], ['ZSSK', 'https://www.zssk.sk/en/', ['zssk', 'zeleznicna spolocnost slovensko']],
  ['MÁV', 'https://jegy.mav.hu/', ['mav']], ['Slovenske železnice', 'https://potniski.sz.si/', ['slovenske zeleznice']], ['HŽPP', 'https://www.hzpp.hr/en', ['hzpp', 'hz putnicki prijevoz']],
  ['CFR Călători', 'https://www.cfrcalatori.ro/en/', ['cfr calatori']], ['Hellenic Train', 'https://www.hellenictrain.gr/en', ['hellenic train']], ['Srbijavoz', 'https://srbijavoz.rs/', ['srbijavoz']],
  ['Elron', 'https://elron.ee/en', ['elron']], ['Vivi', 'https://www.vivi.lv/en/', ['vivi', 'pasazieru vilciens']], ['LTG Link', 'https://ltglink.lt/en', ['ltg link', 'ltg']],
  ['Eurostar', 'https://www.eurostar.com/', ['eurostar', 'thalys']], ['FlixBus', 'https://www.flixbus.com/', ['flixbus', 'flixtrain']],
  ['Wiener Linien', 'https://shop.wienerlinien.at/', ['wiener linien']], ['MVG', 'https://www.mvg.de/abos-tickets.html', ['u bahn munchen', 'munchner verkehrsgesellschaft']],
  ['MVV', 'https://www.mvv-muenchen.de/tickets-abos-preise/rund-um-tickets/ticket-und-preisuebersicht/', ['mvv', 's bahn munchen']], ['BVG', 'https://www.bvg.de/en/subscriptions-and-tickets', ['bvg', 'berliner verkehrsbetriebe']],
  ['HVV', 'https://www.hvv.de/en', ['hvv', 'hochbahn']], ['KVB', 'https://www.kvb.koeln/', ['kolner verkehrs betriebe']], ['Rheinbahn', 'https://www.rheinbahn.de/', ['rheinbahn']],
  ['SSB', 'https://www.ssb-ag.de/', ['stuttgarter strassenbahnen']], ['DVB', 'https://www.dvb.de/de-de/', ['dresdner verkehrsbetriebe']], ['BSAG', 'https://www.bsag.de/', ['bsag', 'bremer strassenbahn']],
  ['ÜSTRA', 'https://www.uestra.de/', ['ustra']], ['Linz AG', 'https://www.linzag.at/portal/de/home', ['linz ag']], ['IVB', 'https://www.ivb.at/', ['innsbrucker verkehrsbetriebe']],
  ['ZVV', 'https://www.zvv.ch/en/travelcards-and-tickets.html', ['zvv', 'vbz', 'verkehrsbetriebe zurich']], ['BVB', 'https://www.bvb.ch/de/', ['basler verkehrs betriebe']], ['Bernmobil', 'https://www.bernmobil.ch/en', ['bernmobil']],
  ['tl', 'https://www.t-l.ch/en/', ['transports publics de la region lausannoise']], ['TfL', 'https://tfl.gov.uk/fares', ['tfl', 'london underground', 'transport for london']],
  ['TMB', 'https://www.tmb.cat/en/barcelona-fares-metro-bus', ['tmb', 'transports metropolitans de barcelona']], ['Metro de Madrid', 'https://www.metromadrid.es/es', ['metro de madrid']],
  ['STIB', 'https://www.stib-mivb.be/home', ['stib', 'mivb']], ['De Lijn', 'https://www.delijn.be/en/', ['de lijn']], ['GVB', 'https://www.gvb.nl/en/travel-products', ['gvb']],
  ['RET', 'https://www.ret.nl/en/', ['ret', 'rotterdamse elektrische tram']], ['HTM', 'https://www.htm.nl/en/', ['htm', 'haagsche tramweg maatschappij']],
  ['SL', 'https://sl.se/en/in-english/fares--tickets', ['storstockholms lokaltrafik']], ['Ruter', 'https://ruter.no/en/', ['ruter']], ['HSL', 'https://www.hsl.fi/en', ['helsingin seudun liikenne']],
  ['Västtrafik', 'https://www.vasttrafik.se/en/', ['vasttrafik']], ['Skånetrafiken', 'https://www.skanetrafiken.se/', ['skanetrafiken']], ['DPP', 'https://pid.cz/en/tickets-and-fare/', ['dpp', 'dopravni podnik hl m prahy']],
  ['BKK', 'https://bkk.hu/en/', ['bkk', 'budapesti kozlekedesi kozpont', 'bkv']], ['ZTM Warszawa', 'https://www.wtp.waw.pl/en/', ['ztm warszawa', 'metro warszawskie']], ['MPK Kraków', 'https://www.mpk.krakow.pl/', ['mpk krakow']],
  ['DPB', 'https://dpb.sk/en', ['dopravny podnik bratislava']], ['LPP', 'https://www.lpp.si/en', ['ljubljanski potniski promet']], ['ZET', 'https://www.zet.hr/en', ['zagrebacki elektricni tramvaj']],
  ['ATM', 'https://nuovosistematariffario.atm.it/en/', ['azienda trasporti milanesi']], ['ATAC', 'https://www.atac.roma.it/en/tickets', ['atac']], ['ACTV', 'https://www.veneziaunica.it/en/e-commerce/services', ['actv']],
  ['GTT', 'https://www.gtt.to.it/cms/en/', ['gruppo torinese trasporti']], ['ANM', 'https://www.anm.it/', ['azienda napoletana mobilita']], ['TPER', 'https://www.tper.it/en', ['tper', 'trasporto passeggeri emilia romagna']],
  ['Autolinee Toscane', 'https://www.at-bus.it/en', ['autolinee toscane']], ['RTM', 'https://www.rtm.fr/en', ['regie des transports metropolitains']], ['Tisséo', 'https://www.tisseo.fr/', ['tisseo']],
  ['TBM', 'https://www.infotbm.com/en', ['transports bordeaux metropole']], ['CTS', 'https://www.cts-strasbourg.eu/en/', ['compagnie des transports strasbourgeois']],
  ['Metro Lisboa', 'https://www.metrolisboa.pt/en/', ['metropolitano de lisboa', 'metro lisboa']], ['Metro do Porto', 'https://www.metrodoporto.pt/', ['metro do porto']], ['OASA', 'https://www.oasa.gr/en/', ['oasa', 'stasy']],
  ['Sofia Urban Mobility', 'https://www.sofiatraffic.bg/en', ['sofia urban mobility', 'sofiatraffic']], ['Dublin Bus', 'https://www.dublinbus.ie/', ['dublin bus']], ['TFI', 'https://www.transportforireland.ie/fares/', ['luas', 'transport for ireland']],
  ['TfGM', 'https://tfgm.com/tickets-and-passes', ['tfgm', 'metrolink']], ['Lothian', 'https://www.lothianbuses.com/tickets/', ['lothian']], ['SPT', 'https://www.spt.co.uk/', ['strathclyde partnership for transport', 'glasgow subway']],
  ['TfWM', 'https://www.tfwm.org.uk/tickets-and-passes/', ['tfwm', 'west midlands metro']],
];
const NATIONAL = { at: 'ÖBB', de: 'DB', ch: 'SBB', li: 'SBB', it: 'Trenitalia', fr: 'SNCF Connect', es: 'Renfe', pt: 'CP', nl: 'NS', be: 'SNCB', lu: 'CFL', ie: 'Iarnród Éireann', dk: 'DSB', se: 'SJ', no: 'Vy', fi: 'VR', pl: 'PKP Intercity', cz: 'České dráhy', sk: 'ZSSK', hu: 'MÁV', si: 'Slovenske železnice', hr: 'HŽPP', ro: 'CFR Călători', gr: 'Hellenic Train', rs: 'Srbijavoz', ee: 'Elron', lv: 'Vivi', lt: 'LTG Link' };
const TZ_CC = { 'Europe/Vienna': 'at', 'Europe/Berlin': 'de', 'Europe/Zurich': 'ch', 'Europe/Vaduz': 'li', 'Europe/Rome': 'it', 'Europe/Paris': 'fr', 'Europe/Madrid': 'es', 'Europe/Lisbon': 'pt', 'Europe/Amsterdam': 'nl', 'Europe/Brussels': 'be', 'Europe/Luxembourg': 'lu', 'Europe/Dublin': 'ie', 'Europe/Copenhagen': 'dk', 'Europe/Stockholm': 'se', 'Europe/Oslo': 'no', 'Europe/Helsinki': 'fi', 'Europe/Warsaw': 'pl', 'Europe/Prague': 'cz', 'Europe/Bratislava': 'sk', 'Europe/Budapest': 'hu', 'Europe/Ljubljana': 'si', 'Europe/Zagreb': 'hr', 'Europe/Bucharest': 'ro', 'Europe/Athens': 'gr', 'Europe/Belgrade': 'rs', 'Europe/Tallinn': 'ee', 'Europe/Riga': 'lv', 'Europe/Vilnius': 'lt' };
const words = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
function shopOf(agency) {
  const w = new Set(words(agency));
  if (!w.size || w.has('nicht') || w.has('not')) return null;
  let best = null, score = -1;
  for (const s of SHOPS) for (const a of s[2]) { const aw = words(a); const k = aw.length * 1000 + a.length; if (aw.every(x => w.has(x)) && k > score) { best = s; score = k; } }
  return best;
}
// The shop for a ride: its operator's, else the national railway of the country a train runs in
const shopFor = l => shopOf(l.agencyName) || (RAIL.has(l.mode) ? SHOPS.find(s => s[0] === NATIONAL[TZ_CC[l.from.tz] || '']) : null);
// "OEBB Personenverkehr AG Kundenservice" → "ÖBB", "DB Fernverkehr AG" → "DB Fernverkehr"
function operator(l) {
  const a = clean(l.agencyName);
  if (!a) return null;
  if (isOebb(a)) return 'ÖBB';
  return a.replace(/\b(Kundenservice|Kundendienst|GmbH|mbH|AG|SE|S\.?p\.?A\.?|S\.?A\.?|S\.?r\.?l\.?|Ltd\.?|B\.?V\.?|N\.?V\.?|a\.?s\.?|Co\.?\s*KG|KG)(?=\s|$|,)/g, '').replace(/\s*[,&]\s*$/, '').replace(/\s{2,}/g, ' ').trim() || a;
}
// bahn.de search with origin, destination and departure filled in (ShopSearch in the apps, checked by hand in November 2026)
function dbLink(from, to, iso, tz) {
  const t = new Intl.DateTimeFormat('sv-SE', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: tz || 'Europe/Berlin' }).format(new Date(iso)).replace(' ', 'T');
  const e = s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase()), id = n => e(`A=1@O=${n}@`);
  return 'https://www.bahn.de/buchung/fahrplan/suche#' + [`sts=true`, `so=${e(from)}`, `zo=${e(to)}`, 'kl=2', 'r=13:16:KLASSENLOS:1', `soid=${id(from)}`, `zoid=${id(to)}`, 'sot=ST', 'zot=ST', `hd=${t}:00`, 'hza=D', 'ar=false', 's=false', 'd=false', 'fm=false', 'bp=false'].join('&');
}
// One link per shop along the way; DB opens on this very search
function shopLinks(it) {
  const by = new Map();
  for (const l of it.legs) {
    if (isWalk(l)) continue;
    const s = shopFor(l); if (!s) continue;
    const g = by.get(s[0]) || { shop: s, first: l, last: l }; g.last = l; by.set(s[0], g);
  }
  return [...by.values()].map(g => ({ name: g.shop[0], url: g.shop[0] === 'DB' ? dbLink(g.first.from.name, g.last.to.name, g.first.scheduledStartTime || g.first.startTime, g.first.from.tz) : g.shop[1] }));
}

/* ---------- Stop search ---------- */
const cache = new Map();
async function geocode(text, signal) {
  const key = lang + '|' + text.trim().toLowerCase();
  if (cache.has(key)) return cache.get(key);
  const r = await fetch(`${API}/api/v1/geocode?text=${encodeURIComponent(text.trim())}&language=${EXTRA && EXTRA.geo || lang}`, { signal });
  if (!r.ok) throw new Error('geocode ' + r.status);
  const list = (await r.json()).slice(0, 8).map(p => {
    const areas = p.areas || [], city = areas.find(a => a.default) || areas.find(a => a.adminLevel === 8) || areas.find(a => a.adminLevel === 4);
    const country = areas.find(a => a.adminLevel === 2);
    const where = [city && city.name !== p.name ? city.name : '', country ? country.name : (p.country || '')].filter(Boolean).join(', ');
    // some answers carry the house number in the name already ("Oranienstraße 25"), others only in its own field
    const number = p.type === 'ADDRESS' && p.houseNumber && !` ${p.name} `.includes(` ${p.houseNumber} `) ? ` ${p.houseNumber}` : '';
    return { name: p.name + number, id: p.type === 'STOP' ? p.id : '', lat: p.lat, lon: p.lon, type: p.type, where };
  });
  cache.set(key, list);
  return list;
}
const place = { from: null, to: null };
function field(which) {
  const input = $(`#rp-${which}`), box = $(`#rp-${which}-sugg`);
  let ctl, timer, items = [], sel = -1;
  const close = () => { box.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); sel = -1; };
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
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = e.key === 'ArrowDown' ? (sel + 1) % items.length : sel > 0 ? sel - 1 : items.length - 1; draw(); }
    else if (e.key === 'Enter' && items.length) { e.preventDefault(); pick(items[Math.max(0, sel)]); }
    else if (e.key === 'Escape') close();
  });
  // pointerdown instead of click: the choice is made before the input loses focus
  box.addEventListener('pointerdown', e => { const li = e.target.closest('li'); if (!li) return; e.preventDefault(); pick(items[[...box.children].indexOf(li)]); });
  input.addEventListener('blur', () => setTimeout(close, 120));
  input.addEventListener('focus', () => { if (items.length && !place[which]) draw(); });
  return { set: p => { clearTimeout(timer); if (ctl) ctl.abort(); place[which] = p; input.value = p ? p.name : ''; items = []; close(); } };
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
// A time that came with a link stays the exact instant until someone changes the fields: in the night the clocks go
// back, 02:05 exists twice and the fields alone cannot say which one is meant.
let pinned = null;
const whenText = () => `${dateIn.value}T${timeIn.value || '00:00'}`;
function whenIso() {
  if (pinned && pinned.text === whenText()) return pinned.iso;
  const d = new Date(whenText());
  return (isNaN(d) ? new Date() : d).toISOString();
}
function setWhen(mode, iso) {
  const d = new Date(iso || NaN);
  modeSel.value = isNaN(d) ? 'now' : mode;
  pinned = null;
  syncWhen();
  if (isNaN(d)) return;
  dateIn.value = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; timeIn.value = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  pinned = { text: whenText(), iso: d.toISOString() };
}
// "Departure" or "arrival" with its instant, as a link carries it; a search for now has none
const whenParams = () => modeSel.value === 'now' ? {} : { when: whenIso(), ...(modeSel.value === 'arr' ? { arriveBy: 'true' } : {}) };
const readWhen = params => setWhen(params.get('arriveBy') === 'true' ? 'arr' : 'dep', params.get('when'));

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
  if (ex) { const [a, b] = EXAMPLES[+ex.dataset.ex]; place.from = place.to = null; $('#rp-from').value = a; $('#rp-to').value = b; preset(a, b, EXAMPLES[+ex.dataset.ex].slice(2)); search(); return; }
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

async function resolve(which, signal) {
  if (place[which]) return place[which];
  const text = $(`#rp-${which}`).value.trim();
  if (!text) { $(`#rp-${which}`).focus(); return null; }
  const list = await geocode(text, signal);
  if (signal.aborted) throw new DOMException('superseded', 'AbortError');
  // the traveller typed on while the lookup was running: their text stays
  if ($(`#rp-${which}`).value.trim() !== text) return null;
  if (!list.length) { message(L.pickT, L.pickX(text)); return null; }
  F[which].set(list[0]);
  return list[0];
}
const coord = v => { const p = String(v || '').replace(/\s/g, '').split(',').map(Number); return p.length === 2 && p.every(n => isFinite(n)) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180 ? p : null; };
// both ends as points that a page of ours brings along; the address bar stays as it is, the page repeats the search by itself
function preset(a, b, at) {
  const c = at.map(coord);
  if (c.length === 2 && c[0] && c[1]) ['from', 'to'].forEach((w, i) => F[w].set({ name: i ? b : a, id: '', lat: c[i][0], lon: c[i][1], type: 'PLACE', preset: true }));
}
const ref = p => p.id || `${p.lat},${p.lon}`;
const key = it => it.startTime + it.endTime + it.legs.map(l => l.tripId || l.mode).join();
// Published Vienna New Year's Eve closure. The operator states the approximate start,
// not the reopening time. Suppress confirmed Dec 31 boardings/alightings only;
// on Jan 1 flag uncertain affected stops without inventing a closure end time.
// https://www.wienerlinien.at/silvester-2026
function silvesterStopStatus(l, stop, time) {
  if (!stop || !['SUBWAY', 'METRO'].includes(l.mode)) return 0;
  if (![l.routeShortName, l.displayName].some(v => /^U\s*[13]$/i.test(String(v || '').trim()))) return 0;
  const name = String(stop.name || '').trim();
  const vienna = /wiener linien/i.test(l.agencyName || '') ||
    /(?:^|_)at:49:1320(?::|$)/.test(stop.stopId || '') ||
    (Math.abs(Number(stop.lat) - 48.2081) < .003 && Math.abs(Number(stop.lon) - 16.3716) < .003);
  if (!/^Wien\s+Stephansplatz$/i.test(name) && !(/^Stephansplatz$/i.test(name) && vienna)) return 0;
  const t = Date.parse(time);
  if (t >= Date.parse('2026-12-31T21:00:00+01:00') && t < Date.parse('2027-01-01T00:00:00+01:00')) return 2;
  if (t >= Date.parse('2027-01-01T00:00:00+01:00') && t < Date.parse('2027-01-02T00:00:00+01:00')) return 1;
  return 0;
}
function silvesterItineraryStatus(it) {
  return Math.max(0, ...it.legs.map(l => Math.max(
    silvesterStopStatus(l, l.from, l.startTime || l.scheduledStartTime),
    silvesterStopStatus(l, l.to, l.endTime || l.scheduledEndTime))));
}
function silvesterNotice(level) {
  if (!level) return '';
  const de = lang === 'de';
  const text = level === 2
    ? (de ? 'Silvester in Wien: U1 und U3 halten am Stephansplatz am 31.12. ab ca. 21 Uhr nicht. Betroffene Ein- und Ausstiege wurden ausgeblendet. Die Wiederöffnung nach Mitternacht ist nicht angegeben. Bitte wähle bei Bedarf eine andere Haltestelle.' : 'New Year’s Eve in Vienna: U1 and U3 do not stop at Stephansplatz from about 21:00 on 31 December. Affected boardings and alightings have been hidden. The reopening time after midnight is not published. Choose another stop if needed.')
    : (de ? 'Silvester in Wien: Die Wiederöffnung des Stephansplatzes nach Mitternacht ist nicht angegeben. Bitte prüfe vor dem Ein- oder Ausstieg die aktuelle Betriebslage.' : 'New Year’s Eve in Vienna: the reopening time for Stephansplatz after midnight is not published. Check live service information before boarding or alighting.');
  return `<div class="rp-msg" role="status">${esc(text)} <a href="https://www.wienerlinien.at/silvester-2026" rel="noopener" target="_blank">Wiener Linien ↗</a></div>`;
}
// Every new search is a step in the browser history, so Back shows the one before. The places stay in memory: neither
// the address nor the saved history state ever holds the traveller's position.
const trail = new Map(), life = Date.now().toString(36);
let step = null, entries = 0;
function remember(from, to, back) {
  const u = new URLSearchParams(), own = from.preset || to.preset;
  if (!from.here) u.set('from', from.name);
  if (!to.here) u.set('to', to.name);
  if (qs.get('lang') && !FIXED) u.set('lang', lang);
  const when = whenParams();
  for (const k in when) u.set(k, when[k]);
  const key = '?' + u, known = trail.get(step);
  const fresh = known && known.key !== key && !back;
  if (!step || fresh) step = `${life}-${++entries}`;
  trail.set(step, { key, from, to, mode: modeSel.value, iso: whenIso() });
  // a page of ours with a fixed trip keeps its own address
  history[fresh ? 'pushState' : 'replaceState']({ rp: step }, '', own ? location.pathname + location.search : key);
  shownAt = location.search;
  last.link = own ? location.origin + location.pathname + (when.when ? '?' + new URLSearchParams(when) : '') : location.href.split('#')[0];
}
let shownAt = location.search;
addEventListener('popstate', () => {
  const id = history.state && history.state.rp, s = trail.get(id);
  if (s ? id === step : location.search === shownAt) return; // a jump inside the page, same search
  if (searchCtl) searchCtl.abort();
  step = id || null; shownAt = location.search;
  if (s) { F.from.set(s.from); F.to.set(s.to); setWhen(s.mode, s.mode === 'now' ? null : s.iso); }
  else {
    // a step from before the page was loaded again: only its address is left
    const params = new URLSearchParams(location.search);
    F.from.set(null); F.to.set(null);
    fill('from', params.get('from') || ''); fill('to', params.get('to') || ''); readWhen(params);
    if (!params.get('from') || !params.get('to')) { last = null; busy = false; clearRoute(); showEmpty(); return; }
  }
  search(null, true);
});
async function search(cursor, back) {
  if (searchCtl) searchCtl.abort();
  searchCtl = new AbortController();
  const { signal } = searchCtl;
  busy = true;
  if (!cursor) out.innerHTML = '<div class="rp-list" aria-busy="true"><div class="rp-skel"></div><div class="rp-skel"></div><div class="rp-skel"></div></div>';
  try {
    const from = await resolve('from', signal); if (!from) { busy = false; if (!$('.rp-msg', out)) showEmpty(); return; }
    const to = await resolve('to', signal); if (!to) { busy = false; if (!$('.rp-msg', out)) showEmpty(); return; }
    if (ref(from) === ref(to) || (Math.abs(from.lat - to.lat) < 2e-4 && Math.abs(from.lon - to.lon) < 2e-4)) { busy = false; message(L.sameT, L.sameX); $('#rp-to').focus(); return; }
    if (modeSel.value === 'now') setNow();
    const p = new URLSearchParams({ fromPlace: ref(from), toPlace: ref(to), time: whenIso(), numItineraries: '5' });
    if (modeSel.value === 'arr') p.set('arriveBy', 'true');
    if (cursor) { p.set('pageCursor', cursor); p.set('maxItineraries', '6'); }
    const r = await fetch(`${API}/api/v5/plan?${p}`, { signal });
    if (r.status === 400 && /timetable window/.test(await r.clone().text())) { busy = false; message(L.dateT, L.dateX); return; }
    if (!r.ok) throw new Error('plan ' + r.status);
    const d = await r.json();
    if (signal.aborted) return;
    let its = (d.itineraries || []).sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
    const closure = its.reduce((level, it) => Math.max(level, silvesterItineraryStatus(it)), 0);
    its = its.filter(it => silvesterItineraryStatus(it) !== 2);
    if (cursor && last) {
      // Earlier and Later extend the list, the open connection stays where it is
      const later = cursor === last.next, seen = new Set(last.its.map(key)), add = its.filter(it => !seen.has(key(it))), chosen = last.its[last.sel];
      its = later ? [...last.its, ...add] : [...add, ...last.its];
      last = { from, to, its, prev: later ? last.prev : d.previousPageCursor, next: later ? d.nextPageCursor : last.next, sel: its.indexOf(chosen), open: last.open, drawn: last.drawn, link: last.link, closure: Math.max(last.closure || 0, closure) };
    } else last = { from, to, its, prev: d.previousPageCursor, next: d.nextPageCursor, sel: -1, closure };
    busy = false;
    render();
    offers(its);
    if (!cursor) remember(from, to, back);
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
  const c = colors(l);
  return `<span class="rp-chip" style="background:${c.bg};color:${c.fg}">${esc(lineName(l))}</span>`;
}
const fmtDist = m => m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1).replace('.', lang === 'en' ? '.' : ',') + ' km';
// Platform with a change against the timetable ("Gleis 9, statt 8")
function plat(p, l) {
  const tr = clean(p.track), was = clean(p.scheduledTrack);
  if (!tr) return '';
  const moved = was && ident(was) !== ident(tr);
  return `<span class="rp-plat${moved ? ' moved' : ''}"${moved ? ` title=${attr(L.platWas(was))}` : ''}>${RAIL.has(l.mode) || l.mode === 'SUBWAY' ? L.gleis : L.plat} ${esc(tr)}${moved ? ` <s>${esc(was)}</s>` : ''}</span>`;
}
const distM = (a, b) => { const r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r; return Math.sqrt(x * x + y * y) * 6371000; };
// Operator notices on a ride (MOTIS alerts): the headline shows, the text opens
function alerts(l) {
  const seen = new Set(), list = (l.alerts || []).filter(a => { const k = (a.headerText || '') + (a.descriptionText || ''); return k && !seen.has(k) && seen.add(k); }).slice(0, 4);
  return list.map(a => {
    const head = clean(a.headerText) || short(clean(a.descriptionText) || ''), body = clean(a.descriptionText) && clean(a.descriptionText) !== head ? a.descriptionText : '';
    const url = /^https:\/\//.test(a.url || '') ? `<a href=${attr(a.url)} rel="noopener" target="_blank">${L.more} ↗</a>` : '';
    return body || url ? `<details class="rp-note"><summary>${esc(head)}</summary><p>${esc(body)}</p>${url}</details>` : `<div class="rp-note">${esc(head)}</div>`;
  }).join('');
}
// One ride: where it starts, the line, its direction and kind, notices and the stops on the way, then where to get off
function ride(l) {
  const c = colors(l), dep = delayMin(l.startTime, l.scheduledStartTime), arr = delayMin(l.endTime, l.scheduledEndTime);
  const detail = serviceDetail(l), op = operator(l), cat = RAIL.has(l.mode) ? [lineName(l), clean(l.displayName), clean(l.tripShortName)].map(category).find(Boolean) : null;
  const kind = [cat && ident(cat) !== ident(lineName(l)) ? cat : null, modeName(l.mode), op].filter(Boolean);
  const extras = [l.wheelchairAccessible === 'ACCESSIBLE' ? L.access : null, /MANDATORY|REQUIRED/i.test(l.reservation || '') ? L.reserve : null, l.bikesAllowed === true ? L.bikes : null].filter(Boolean);
  const inter = l.intermediateStops || [];
  const stopRow = s => { const d = delayMin(s.arrival || s.departure, s.scheduledArrival || s.scheduledDeparture); return `<li${s.cancelled || silvesterStopStatus(l, s, s.arrival || s.departure || s.scheduledArrival || s.scheduledDeparture) === 2 ? ' class="x"' : ''}><span>${hm(s.arrival || s.departure, s.tz)}${d > 0 ? `<small class="rp-late"> +${d}</small>` : ''}</span>${esc(s.name)}</li>`; };
  const live = l.realTime ? `<span class="rp-live">${L.live}</span>` : `<span class="rp-plan">${L.planned}</span>`;
  const info = `${inter.length ? L.inter(inter.length) + ' · ' : ''}${dur(l.duration)}`;
  const stops = inter.length ? `<details class="rp-stops"><summary>${info}${live}</summary><ol>${inter.map(stopRow).join('')}</ol></details>` : `<div class="rp-stops">${info}${live}</div>`;
  return `<li class="rp-step" style="--lc:${stroke(l)}"><time>${hm(l.startTime, l.from.tz)}${delayTag(dep, l.realTime)}</time><span class="rp-rail"></span><div>
      <b>${esc(nameOf(l.from, true))}${plat(l.from, l)}</b>
      <div class="rp-line"><span class="rp-chip" style="background:${c.bg};color:${c.fg}">${esc(lineName(l))}</span>${detail ? `<span class="rp-no">${esc(detail)}</span>` : ''}${clean(l.headsign) ? `<span class="rp-dir">${L.dir} ${esc(l.headsign)}</span>` : ''}</div>
      <div class="rp-kind">${esc(kind.join(' · '))}${extras.length ? ` · ${esc(extras.join(' · '))}` : ''}</div>
      ${l.cancelled ? `<div class="rp-alert">${L.cancelled}</div>` : ''}${alerts(l)}${stops}
    </div></li>
    <li class="rp-step arr" style="--lc:${stroke(l)}"><time>${hm(l.endTime, l.to.tz)}${delayTag(arr, l.realTime)}</time><span class="rp-rail"></span><div><b>${esc(nameOf(l.to, false))}${plat(l.to, l)}</b>${l.to.cancelled ? `<div class="rp-alert">${L.stopX}</div>` : ''}</div></li>`;
}
// The change between two rides, as the apps' transfer card: how much time is left after walking, platforms, a station change
function change(a, b, walks) {
  const walk = walks.reduce((n, w) => n + w.duration, 0), dist = walks.reduce((n, w) => n + (w.distance || 0), 0);
  const spare = Math.round((new Date(b.startTime) - new Date(a.endTime)) / 1000) - walk;
  const moves = distM(a.to, b.from) > 400 && ident(a.to.name) !== ident(b.from.name);
  const cls = a.cancelled || b.cancelled || spare < 0 ? 'bad' : spare < 120 ? 'tight' : '';
  const head = spare < 0 ? L.missed : spare < 60 ? L.tight : L.spare(dur(spare));
  const p1 = clean(a.to.track), p2 = clean(b.from.track);
  const g = RAIL.has(b.mode) || b.mode === 'SUBWAY';
  const plats = p1 && p2 ? (ident(p1) === ident(p2) && !moves ? L.samePlat(p2, g) : L.platTo(p1, p2, g)) : p2 ? L.toPlat(p2, g) : p1 ? L.fromPlat(p1, g) : '';
  const bits = [plats, walk > 0 ? `${L.walk} ${dur(Math.max(60, walk))}${dist ? ` · ${fmtDist(dist)}` : ''}` : null].filter(Boolean);
  return `<li class="rp-step chg"><time></time><span class="rp-rail"></span><div class="rp-change ${cls}">
      <b>${ICON.SWAP}${L.changeAt}<em>${head}</em></b>
      ${moves ? `<span class="rp-alert">${L.station(esc(b.from.name))}</span>` : ''}${bits.length ? `<span>${esc(bits.join(' · '))}</span>` : ''}
    </div></li>`;
}
// A walk at the start or the end, or the only way
function walkStep(l) {
  return `<li class="rp-step walk"><time>${hm(l.startTime, l.from.tz)}</time><span class="rp-rail"></span><div><b>${esc(nameOf(l.from, true))}</b><div class="rp-line">${ICON.WALK}${L.walk} ${dur(l.duration)}${l.distance ? ` · ${fmtDist(l.distance)}` : ''}</div></div></li>`;
}
function steps(it) {
  const legs = it.legs, out = [];
  let prev = -1;
  legs.forEach((l, k) => {
    if (isWalk(l)) {
      const next = legs.findIndex((x, j) => j > k && !isWalk(x));
      if (prev >= 0 && next > 0) return; // part of a change
      out.push(walkStep(l));
      return;
    }
    if (prev >= 0) out.push(change(legs[prev], l, legs.slice(prev + 1, k)));
    out.push(ride(l));
    prev = k;
  });
  const lastLeg = legs[legs.length - 1];
  if (isWalk(lastLeg)) out.push(`<li class="rp-step end"><time>${hm(lastLeg.endTime, lastLeg.to.tz)}</time><span class="rp-rail"></span><div><b>${esc(nameOf(lastLeg.to, false))}</b></div></li>`);
  return out.join('');
}
function tickets(it) {
  const list = shopLinks(it);
  if (!list.length) return '';
  return `<div class="rp-tix"><b>${L.tix}</b><span>${list.map(s => `<a class="key" href=${attr(s.url)} rel="noopener" target="_blank">${esc(s.name)} ↗</a>`).join('')}</span><small>${L.tixX}</small></div>`;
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
  if (!its.length) { clearRoute(); out.innerHTML = `${silvesterNotice(last.closure)}<div class="rp-msg" role="status"><b>${L.noneT}</b>${L.noneX}</div>${pager()}`; return; }
  const day0 = dayOf(new Date().toISOString());
  // one time axis for the whole list, so the bars can be compared at a glance
  const t0 = Math.min(...its.map(it => +new Date(it.startTime))), t1 = Math.max(...its.map(it => +new Date(it.endTime))), span = Math.max(1, t1 - t0);
  const pct = ms => (ms / span * 100).toFixed(2);
  const quick = its.length > 1 ? its.reduce((a, b) => b.duration < a.duration ? b : a) : null;
  const few = its.length > 1 && its.some(it => it.transfers !== its[0].transfers) ? its.reduce((a, b) => b.transfers < a.transfers ? b : a) : null;
  let fresh = 0;
  const items = its.map((it, i) => {
    const bar = it.legs.map(l => { const a = +new Date(l.startTime), b = +new Date(l.endTime); return `<i class="${isWalk(l) ? 'w' : ''}" style="left:${pct(a - t0)}%;width:${pct(b - a)}%${!isWalk(l) ? `;background:${stroke(l)}` : ''}"></i>`; }).join('');
    const badge = it === quick ? `<em class="rp-badge">${L.fastest}</em>` : it === few ? `<em class="rp-badge">${L.fewest}</em>` : '';
    // short walks at both ends are part of the stop, not worth a chip
    const legs = it.legs.filter(l => !(isWalk(l) && l.duration < 120));
    const first = it.legs[0], lastLeg = it.legs[it.legs.length - 1];
    const tz1 = first.from.tz, tz2 = lastLeg.to.tz;
    const rt = first.realTime, dDep = delayMin(first.startTime, first.scheduledStartTime);
    const date = dayOf(it.startTime, tz1) !== day0 ? new Intl.DateTimeFormat(locale(), { weekday: 'short', day: 'numeric', month: 'short', timeZone: tz1 }).format(new Date(it.startTime)) + ' · ' : '';
    // an arrival on a later day says so, "00:19 +1 day", in the page's language
    const days = Math.round((Date.parse(dayOf(it.endTime, tz2)) - Date.parse(dayOf(it.startTime, tz1))) / 864e5);
    const later = days > 0 ? `<small class="rp-next">${new Intl.NumberFormat(locale(), { style: 'unit', unit: 'day', unitDisplay: 'long', signDisplay: 'always' }).format(days)}</small>` : '';
    const ops = [...new Set(it.legs.filter(l => !isWalk(l)).map(operator).filter(Boolean))];
    const deep = `${BASE}open/#route?${appQuery(it, from, to)}`;
    const open = last.open === it || (i === 0 && its.length === 1);
    return `<li${it.seen ? ' class="seen"' : ` style="--n:${fresh++}"`}><details class="rp-it" data-i="${i}"${open ? ' open' : ''}><summary>
      <span class="rp-times">${hm(it.startTime, tz1)} – ${hm(it.endTime, tz2)}${later}${delayTag(dDep, rt)}${badge}</span>
      <span class="rp-dur">${dur(it.duration)}<small>${L.transfers(it.transfers)}</small></span>
      <span class="rp-bar" aria-hidden="true">${bar}</span>
      <span class="rp-legs">${legs.map(chip).join('<span class="rp-sep">›</span>')}</span>
      <span class="rp-meta">${date}${esc(ops.slice(0, 3).join(', '))}${ops.length > 3 ? ' …' : ''}</span>
    </summary><div class="rp-detail">
      <ol class="rp-steps">${steps(it)}</ol>${tickets(it)}
      <div class="rp-actions">${buyKey(it)}<a class="key key-ink" href=${attr(deep)}>${L.open}</a><button class="key" type="button" data-share>${L.share}</button></div>
    </div></details></li>`;
  }).join('');
  out.innerHTML = `${silvesterNotice(last.closure)}<div class="rp-head"><b>${esc(from.name)} → ${esc(to.name)}</b><span>${L.results}</span></div><ol class="rp-list">${items}</ol>${pager()}
    <div class="rp-app"><div><b>${L.appT}</b><span>${L.appX}</span></div><a class="key" href=${attr(BASE + '#laden')}>${L.appB}</a></div>`;
  its.forEach(it => { it.seen = true; });
  const keep = last.sel; last.sel = -1; select(keep >= 0 && keep < its.length ? keep : 0, keep >= 0);
}
const price = o => new Intl.NumberFormat(locale(), { style: 'currency', currency: o.currency || 'EUR' }).format((o.amount || 0) / 100);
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
  const url = last.link, title = `${last.from.name} → ${last.to.name}`;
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
  const legs = it.legs.filter(l => l.legGeometry && l.legGeometry.points).map(l => ({ walk: isWalk(l), color: !isWalk(l) ? stroke(l) : null, pts: decode(l.legGeometry.points, l.legGeometry.precision) })).filter(l => l.pts.length > 1);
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
  const field = ['coalesce', ['get', 'name:' + (EXTRA && EXTRA.geo || lang)], ['get', 'name:latin'], ['get', 'name']];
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
  const legs = it.legs.filter(l => l.legGeometry && l.legGeometry.points).map(l => ({ walk: isWalk(l), color: !isWalk(l) ? stroke(l) : null, pts: decode(l.legGeometry.points, l.legGeometry.precision) })).filter(l => l.pts.length > 1);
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
// from/to (also origin/destination as in Google Maps links, for Shortcuts): a name or "lat,lon"
let qFrom = qs.get('from') || qs.get('origin'), qTo = qs.get('to') || qs.get('destination');
const linkTo = !!qTo && !qFrom;
// ?q= takes one line, as typed into a browser's address bar: "Wien nach Graz", "Vienna to Graz", "Wien - Graz"
const q = (qs.get('q') || '').trim().slice(0, 200);
if (q && !qFrom && !qTo) {
  const m = q.replace(/^(von|from)\s+/i, '').match(/^(.+?)\s+(?:nach|to|bis|→|->|–|-)\s+(.+)$/i);
  if (m) { qFrom = m[1].trim(); qTo = m[2].trim(); } else qTo = q;
}
if (!qFrom && !qTo && RP.dataset.from) {
  qFrom = RP.dataset.from; qTo = RP.dataset.to;
  // data-at="lat,lon lat,lon": both ends as points, for places whose name exists more than once (Bar, Piran, Bled)
  preset(qFrom, qTo, (RP.dataset.at || '').split(' '));
}
function fill(which, v) {
  const c = coord(v);
  if (!c) { $(`#rp-${which}`).value = v; return; }
  const p = { name: c.join(', '), id: '', lat: c[0], lon: c[1], type: 'PLACE' };
  F[which].set(p);
  nearest(p.lat, p.lon).then(n => { if (n && place[which] === p) { p.name = n; $(`#rp-${which}`).value = n; } }).catch(() => {});
}
if (qFrom && !place.from) fill('from', qFrom);
if (qTo && !place.to) fill('to', qTo);
readWhen(qs);
if (qFrom && qTo) search();
else if (linkTo) {
  // Only a destination in the link: from where the person is, as in the app
  const fromHere = (lat, lon) => {
    if (place.from || $('#rp-from').value.trim()) return;
    F.from.set({ name: L.here, id: '', lat, lon, type: 'PLACE', here: true });
    search();
  };
  // The home page form has already asked for the location and leaves it here for one use
  let h = null;
  try { h = JSON.parse(sessionStorage.getItem('publit-here')); sessionStorage.removeItem('publit-here'); } catch (e) { /* no storage */ }
  if (h && Date.now() - h.t < 600000 && coord(`${h.lat},${h.lon}`)) fromHere(h.lat, h.lon);
  else {
    showEmpty();
    if (navigator.geolocation) navigator.geolocation.getCurrentPosition(p => fromHere(+p.coords.latitude.toFixed(5), +p.coords.longitude.toFixed(5)), () => {}, { timeout: 15000, maximumAge: 60000 });
  }
} else showEmpty();
})();

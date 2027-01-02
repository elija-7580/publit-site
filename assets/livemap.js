// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
// Live public transport map for /public-transport/map/ and /oeffis/karte/ (pages written by tools/places.py).
// Stops, vehicles, departures, arrivals and trips come straight from the MOTIS 2 API of Transitous
// (https://transitous.org/api/). Vehicle positions are worked out from the timetable plus live delays, not GPS.
(() => {
const API = (window.PUBLIT_ROUTER || 'https://api.transitous.org').replace(/\/$/, '');
const $ = (s, r = document) => r.querySelector(s);
const ROOT = $('.lm'), LANG = ROOT.dataset.lang === 'de' ? 'de' : 'en', BASE = ROOT.dataset.base || '../../';
const SEC = $('.rp');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dark = () => matchMedia('(prefers-color-scheme: dark)').matches;
const T = {
  de: {
    search: 'Haltestelle, Ort oder Adresse', me: 'Mein Standort', close: 'Schließen',
    dep: 'Abfahrten', arr: 'Ankünfte', from: 'Route von hier', to: 'Route hierher',
    towards: 'nach', comesFrom: 'von', plat: 'Steig', cancelled: 'fällt aus', ontime: 'pünktlich', planned: 'Fahrplan',
    none: 'Gerade keine Fahrten in den nächsten Stunden.', fail: 'Die Daten kamen gerade nicht an. Versuch es gleich noch einmal.', loading: 'Lädt …',
    zoomV: 'Hineinzoomen, um Fahrzeuge live zu sehen', zoomS: 'Weiter hineinzoomen für alle Haltestellen',
    count: (n, r) => `<b>${n}</b> Fahrzeuge unterwegs` + (r ? ` · <b>${r}</b> mit Live-Daten` : ''),
    trip: 'Fahrt', stops: n => n + ' Halte', live: 'Live', late: m => `+${m} min`, early: m => `−${m} min`,
    an: 'an', ab: 'ab', groups: { rail: 'Zug', subway: 'U-Bahn', tram: 'Straßenbahn', bus: 'Bus', ferry: 'Fähre' },
    noGL: 'Dein Browser kann die Karte nicht zeichnen (WebGL fehlt). Der Routenplaner funktioniert trotzdem.',
  },
  en: {
    search: 'Stop, place or address', me: 'My location', close: 'Close',
    dep: 'Departures', arr: 'Arrivals', from: 'Route from here', to: 'Route to here',
    towards: 'to', comesFrom: 'from', plat: 'Pl.', cancelled: 'cancelled', ontime: 'on time', planned: 'scheduled',
    none: 'No trips in the next few hours.', fail: 'The data did not arrive just now. Try again in a moment.', loading: 'Loading …',
    zoomV: 'Zoom in to see vehicles live', zoomS: 'Zoom in further for every stop',
    count: (n, r) => `<b>${n}</b> vehicles on the move` + (r ? ` · <b>${r}</b> with live data` : ''),
    trip: 'Trip', stops: n => n + ' stops', live: 'Live', late: m => `+${m} min`, early: m => `−${m} min`,
    an: 'arr', ab: 'dep', groups: { rail: 'Train', subway: 'Metro', tram: 'Tram', bus: 'Bus', ferry: 'Ferry' },
    noGL: 'Your browser cannot draw the map (no WebGL). The route planner still works.',
  },
}[LANG];

/* ---------- Modes and colours ---------- */
const GROUP = {
  HIGHSPEED_RAIL: 'rail', LONG_DISTANCE: 'rail', NIGHT_RAIL: 'rail', REGIONAL_RAIL: 'rail', REGIONAL_FAST_RAIL: 'rail', RAIL: 'rail', SUBURBAN: 'rail',
  SUBWAY: 'subway', METRO: 'subway', TRAM: 'tram', CABLE_CAR: 'tram', FUNICULAR: 'tram', AERIAL_LIFT: 'tram',
  BUS: 'bus', COACH: 'bus', TROLLEYBUS: 'bus', FERRY: 'ferry',
};
// our own colours where the timetable brings none: all OKLCH L 0.54, white text on them has at least 4.8:1
const GCOL = { rail: '#c72914', subway: '#2b6bcc', tram: '#a45801', bus: '#8256ae', ferry: '#007f7f' };
const groupOf = m => GROUP[m] || null;
const hex = c => /^[0-9a-f]{6}$/i.test(c || '') ? '#' + c : null;
// black or white, whichever has more contrast (WCAG luminance; both are equal at 0.19)
const textOn = c => { const n = parseInt(c.slice(1), 16), [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.19 ? '#111' : '#fff'; };
const shown = new Set(Object.keys(GCOL));

/* ---------- Helpers ---------- */
function decode(str, precision) {
  const f = Math.pow(10, precision || 5), out = []; let i = 0, lat = 0, lon = 0;
  while (i < str.length) {
    for (let k = 0; k < 2; k++) {
      let sh = 0, r = 0, b;
      do { b = str.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32);
      const v = r & 1 ? ~(r >> 1) : r >> 1;
      if (k === 0) lat += v; else lon += v;
    }
    out.push([lon / f, lat / f]);
  }
  return out;
}
const fmt = {};
function clock(iso, tz) {
  if (!iso) return '';
  const k = tz || 'local';
  fmt[k] = fmt[k] || new Intl.DateTimeFormat(LANG === 'de' ? 'de-AT' : 'en-GB', { hour: '2-digit', minute: '2-digit', ...(tz ? { timeZone: tz } : {}) });
  try { return fmt[k].format(new Date(iso)); } catch (e) { return new Date(iso).toTimeString().slice(0, 5); }
}
const delayMin = (rt, sched) => rt && sched ? Math.round((new Date(rt) - new Date(sched)) / 60000) : 0;
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function badge(name, color, mode) {
  const c = hex(color) || GCOL[groupOf(mode)] || '#55554f';
  const b = el('span', 'lm-badge', name || '·'); b.style.background = c; b.style.color = textOn(c); return b;
}
async function get(path, signal) {
  const r = await fetch(API + path, { signal });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
const planner = (lat, lon, which) => `${BASE}routenplaner/?${which}=${(+lat).toFixed(5)},${(+lon).toFixed(5)}${LANG === 'en' ? '&lang=en' : ''}`;

/* ---------- Language button and header (the page has no site.js) ---------- */
const langBtn = $('.lang');
if (langBtn && SEC) langBtn.addEventListener('click', () => {
  try { localStorage.setItem('lang', LANG === 'de' ? 'en' : 'de'); } catch (e) {}
  const at = askedAt();
  location.href = SEC.dataset.alt + (at ? '#at=' + at : '');
});
const top = $('.top');
if (top) addEventListener('scroll', () => top.classList.toggle('scrolled', scrollY > 8), { passive: true });

/* ---------- UI ---------- */
const mapBox = $('#lm-map'), sheet = $('#lm-sheet'), statusBox = $('#lm-status'), hint = $('#lm-hint');
const q = $('#lm-q'), res = $('#lm-res');
q.placeholder = T.search; q.setAttribute('aria-label', T.search);
$('#lm-me').setAttribute('aria-label', T.me); $('#lm-me').title = T.me;
const chips = $('#lm-chips');
Object.keys(GCOL).forEach(g => {
  const b = el('button'); b.type = 'button'; b.setAttribute('aria-pressed', 'true'); b.dataset.g = g;
  const dot = el('i'); dot.style.background = GCOL[g]; b.append(dot, document.createTextNode(T.groups[g]));
  b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on)); on ? shown.add(g) : shown.delete(g);
    if (map) map.setFilter('veh', vehFilter()), map.setFilter('veh-label', vehFilter());
    paintStatus();
  });
  chips.append(b);
});
const vehFilter = () => ['in', ['get', 'g'], ['literal', [...shown]]];

/* ---------- Map ---------- */
let map = null;
function loadGL() {
  return new Promise((ok, fail) => {
    if (window.maplibregl) return ok();
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/4.7.1/maplibre-gl.min.css'; document.head.appendChild(css);
    const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/4.7.1/maplibre-gl.min.js'; s.onload = ok; s.onerror = fail; document.head.appendChild(s);
  });
}
function hasGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
// The place to show is in the fragment (#at=lat,lon,zoom): links to it are not crawled as pages of their own. ?at= still works.
function askedAt() { return new URLSearchParams(location.hash.slice(1)).get('at') || new URLSearchParams(location.search).get('at') || ''; }
function viewOf(s) {
  const at = s.split(',').map(Number);
  return at.length >= 2 && at.every(isFinite) && Math.abs(at[0]) <= 90 && Math.abs(at[1]) <= 180 ? { center: [at[1], at[0]], zoom: at[2] || 13 } : null;
}
function startView() {
  const v = viewOf(askedAt() || ROOT.dataset.at || '');
  if (v) return v;
  return { center: [12.5, 49.5], zoom: innerWidth < 700 ? 3.4 : 4.2 };
}
const empty = () => ({ type: 'FeatureCollection', features: [] });

loadGL().then(() => {
  if (!hasGL()) throw new Error('no webgl');
  const v = startView(), touch = matchMedia('(pointer: coarse)').matches;
  map = new maplibregl.Map({ container: mapBox, style: `https://tiles.openfreemap.org/styles/${dark() ? 'dark' : 'positron'}`, center: v.center, zoom: v.zoom,
    attributionControl: { compact: true }, cooperativeGestures: touch, fadeDuration: calm ? 0 : 200, maxZoom: 18.5 });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  map.on('load', () => {
    map.addSource('route', { type: 'geojson', data: empty() });
    map.addSource('stops', { type: 'geojson', data: empty() });
    map.addSource('veh', { type: 'geojson', data: empty() });
    const surf = dark() ? '#1a1a1c' : '#ffffff', ink = dark() ? '#f2f2f2' : '#111111';
    map.addLayer({ id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 3, 15, 6], 'line-opacity': .85 } });
    map.addLayer({ id: 'stops', type: 'circle', source: 'stops', paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 13, 2.5, 17, 6], 'circle-color': surf, 'circle-stroke-color': dark() ? '#9a9a96' : '#55554f', 'circle-stroke-width': 1.5 } });
    map.addLayer({ id: 'stop-label', type: 'symbol', source: 'stops', minzoom: 15.5, layout: {
      'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 11.5, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true },
      paint: { 'text-color': ink, 'text-halo-color': surf, 'text-halo-width': 1.4 } });
    map.addLayer({ id: 'veh', type: 'circle', source: 'veh', filter: vehFilter(), paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, 3.5, 13, 6, 16, 9], 'circle-color': ['get', 'c'],
      'circle-stroke-color': surf, 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 9, 1, 14, 2],
      'circle-opacity': ['case', ['get', 'rt'], 1, .8] } });
    map.addLayer({ id: 'veh-label', type: 'symbol', source: 'veh', minzoom: 13, filter: vehFilter(), layout: {
      'text-field': ['get', 'n'], 'text-font': ['Noto Sans Bold'], 'text-size': 11, 'text-offset': [0, -1.25], 'text-anchor': 'bottom', 'text-optional': true, 'text-allow-overlap': false },
      paint: { 'text-color': ink, 'text-halo-color': surf, 'text-halo-width': 1.6 } });
    for (const id of ['veh', 'stops']) {
      map.on('mouseenter', id, () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', id, () => { map.getCanvas().style.cursor = ''; });
    }
    map.on('click', e => {
      const hit = map.queryRenderedFeatures([[e.point.x - 6, e.point.y - 6], [e.point.x + 6, e.point.y + 6]], { layers: ['veh', 'stops'] });
      const vf = hit.find(f => f.layer.id === 'veh'), sf = hit.find(f => f.layer.id === 'stops');
      if (vf) openTrip(vf.properties.id, vf.properties.n, vf.properties.c);
      else if (sf) openStop({ stopId: sf.properties.id, name: sf.properties.name, lat: sf.geometry.coordinates[1], lon: sf.geometry.coordinates[0] });
    });
    map.on('moveend', () => { clearTimeout(moveT); moveT = setTimeout(refresh, 350); keepURL(); });
    refresh();
    setInterval(() => { if (!document.hidden) fetchVehicles(true); }, 45000);
    tick();
  });
}).catch(() => {
  mapBox.append(el('div', 'lm-msg', T.noGL));
});
let moveT = 0;
function keepURL() {
  const c = map.getCenter(), p = new URLSearchParams(location.search);
  p.delete('at');
  history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : '') + `#at=${c.lat.toFixed(4)},${c.lng.toFixed(4)},${map.getZoom().toFixed(1)}`);
}
// the city links on this page only change the fragment
addEventListener('hashchange', () => { const v = map && viewOf(new URLSearchParams(location.hash.slice(1)).get('at') || ''); if (v) { map.jumpTo(v); scrollTo({ top: 0 }); } });

/* ---------- Vehicles: stop-to-stop segments, moved along their shape by the clock ---------- */
const VEH_ZOOM = 9, STOP_ZOOM = 13.5;
let segs = [], vehCtl = null, lastBox = '', fetchedAt = 0;
function bbox(pad) {
  const b = map.getBounds(), dy = (b.getNorth() - b.getSouth()) * pad, dx = (b.getEast() - b.getWest()) * pad;
  return [Math.max(-85, b.getSouth() - dy), Math.max(-180, b.getWest() - dx), Math.min(85, b.getNorth() + dy), Math.min(180, b.getEast() + dx)].map(n => n.toFixed(4));
}
async function fetchVehicles(force) {
  if (!map) return;
  const z = map.getZoom();
  if (z < VEH_ZOOM) { segs = []; map.getSource('veh').setData(empty()); paintStatus(); return; }
  const box = bbox(0.15), key = box.join(',') + '|' + Math.round(z);
  if (!force && key === lastBox && Date.now() - fetchedAt < 30000) return;
  lastBox = key;
  if (vehCtl) vehCtl.abort();
  vehCtl = new AbortController();
  const now = new Date(), end = new Date(now.getTime() + 3 * 60000);
  const p = new URLSearchParams({ min: `${box[0]},${box[1]}`, max: `${box[2]},${box[3]}`, zoom: String(Math.round(z)), startTime: now.toISOString(), endTime: end.toISOString() });
  try {
    const d = await get(`/api/v5/map/trips?${p}`, vehCtl.signal);
    fetchedAt = Date.now();
    segs = d.map(s => {
      const g = groupOf(s.mode);
      if (!g || !s.polyline) return null;
      const pts = decode(s.polyline, 5);
      if (pts.length < 2) return null;
      const cum = [0];
      for (let i = 1; i < pts.length; i++) {
        const dx = (pts[i][0] - pts[i - 1][0]) * Math.cos(pts[i][1] * Math.PI / 180), dy = pts[i][1] - pts[i - 1][1];
        cum.push(cum[i - 1] + Math.hypot(dx, dy));
      }
      const t = s.trips && s.trips[0] || {};
      return { id: t.tripId, n: t.displayName || '', g, c: hex(s.routeColor) || GCOL[g], rt: !!s.realTime, a: +new Date(s.departure), b: +new Date(s.arrival), pts, cum };
    }).filter(Boolean);
    draw();
  } catch (e) { if (e.name !== 'AbortError') statusBox.textContent = T.fail; }
}
function posAt(s, t) {
  const f = s.b > s.a ? Math.min(1, Math.max(0, (t - s.a) / (s.b - s.a))) : 1, total = s.cum[s.cum.length - 1], want = f * total;
  let i = 1; while (i < s.cum.length - 1 && s.cum[i] < want) i++;
  const seg = s.cum[i] - s.cum[i - 1] || 1, k = (want - s.cum[i - 1]) / seg, p = s.pts[i - 1], q2 = s.pts[i];
  return [p[0] + (q2[0] - p[0]) * k, p[1] + (q2[1] - p[1]) * k];
}
let counts = [0, 0];
function draw() {
  if (!map || !map.getSource('veh')) return;
  const t = Date.now(), seen = new Map();
  for (const s of segs) {
    if (t < s.a || t > s.b) continue;
    const prev = seen.get(s.id);
    if (prev && prev.a > s.a) continue;
    seen.set(s.id, s);
  }
  const feats = [];
  let rt = 0, n = 0;
  for (const s of seen.values()) {
    feats.push({ type: 'Feature', properties: { id: s.id, n: s.n, g: s.g, c: s.c, rt: s.rt }, geometry: { type: 'Point', coordinates: posAt(s, t) } });
    if (shown.has(s.g)) { n++; if (s.rt) rt++; }
  }
  counts = [n, rt];
  map.getSource('veh').setData({ type: 'FeatureCollection', features: feats });
  paintStatus();
}
function paintStatus() {
  if (!map) return;
  const z = map.getZoom();
  hint.hidden = z >= VEH_ZOOM;
  hint.textContent = T.zoomV;
  if (z < VEH_ZOOM) { statusBox.hidden = true; return; }
  statusBox.hidden = false;
  statusBox.innerHTML = T.count(counts[0].toLocaleString(LANG), counts[1].toLocaleString(LANG)) + (z < STOP_ZOOM ? ' · ' + T.zoomS : '');
}
let lastDraw = 0;
function tick(ts) {
  const every = calm ? 5000 : 500;
  if (!ts || ts - lastDraw > every) { lastDraw = ts || 0; if (segs.length && !document.hidden) draw(); }
  requestAnimationFrame(tick);
}

/* ---------- Stops ---------- */
let stopCtl = null, stopBox = '';
async function fetchStops() {
  if (!map) return;
  if (map.getZoom() < STOP_ZOOM) { stopBox = ''; map.getSource('stops').setData(empty()); return; }
  const box = bbox(0.1);
  if (box.join() === stopBox) return;
  stopBox = box.join();
  if (stopCtl) stopCtl.abort();
  stopCtl = new AbortController();
  try {
    const d = await get(`/api/v1/map/stops?min=${box[0]},${box[1]}&max=${box[2]},${box[3]}`, stopCtl.signal);
    const seen = new Set(), feats = [];
    for (const s of d) {
      const k = s.parentId || s.stopId;
      if (seen.has(k + s.name)) continue;
      seen.add(k + s.name);
      feats.push({ type: 'Feature', properties: { id: s.stopId, name: s.name }, geometry: { type: 'Point', coordinates: [s.lon, s.lat] } });
    }
    map.getSource('stops').setData({ type: 'FeatureCollection', features: feats });
  } catch (e) { /* stops stay as they were */ }
}
function refresh() { fetchVehicles(false); fetchStops(); paintStatus(); }

/* ---------- Side panel: a stop (departures and arrivals) or a trip (every stop with arrival and departure) ---------- */
let panelCtl = null;
function openSheet(title, sub) {
  if (panelCtl) panelCtl.abort();
  panelCtl = new AbortController();
  sheet.replaceChildren();
  const head = el('div', 'lm-head'), h = el('h3', null, title), x = el('button', 'lm-close');
  x.type = 'button'; x.setAttribute('aria-label', T.close);
  x.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  x.addEventListener('click', closeSheet);
  head.append(h); if (sub) head.append(sub); head.append(x);
  sheet.append(head);
  sheet.hidden = false;
  return panelCtl.signal;
}
function closeSheet() {
  sheet.hidden = true; sheet.replaceChildren();
  if (panelCtl) panelCtl.abort();
  if (map && map.getSource('route')) map.getSource('route').setData(empty());
}
addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });

function openStop(stop, mode) {
  mode = mode || 'dep';
  const sig = openSheet(stop.name, null);
  const tabs = el('div', 'lm-tabs'); tabs.setAttribute('role', 'tablist');
  for (const [m, label] of [['dep', T.dep], ['arr', T.arr]]) {
    const b = el('button', null, label); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(m === mode));
    b.addEventListener('click', () => { if (m !== mode) openStop(stop, m); });
    tabs.append(b);
  }
  const acts = el('div', 'lm-acts');
  if (stop.lat != null) {
    const a = el('a', null, T.from); a.href = planner(stop.lat, stop.lon, 'from');
    const b = el('a', null, T.to); b.href = planner(stop.lat, stop.lon, 'to');
    acts.append(a, b);
  }
  const body = el('div', 'lm-body'); body.append(el('div', 'lm-msg', T.loading));
  sheet.append(tabs, acts, body);
  const p = new URLSearchParams({ stopId: stop.stopId, n: '24', time: new Date(Date.now() - 60000).toISOString(), direction: 'LATER' });
  if (mode === 'arr') p.set('arriveBy', 'true');
  get(`/api/v5/stoptimes?${p}`, sig).then(d => {
    body.replaceChildren();
    const list = (d.stopTimes || []).filter(s => mode === 'arr' ? s.place.arrival : s.place.departure);
    if (!list.length) { body.append(el('div', 'lm-msg', T.none)); return; }
    for (const s of list) {
      const pl = s.place, rt = mode === 'arr' ? pl.arrival : pl.departure, sch = mode === 'arr' ? pl.scheduledArrival : pl.scheduledDeparture;
      const row = el('button', 'lm-row'); row.type = 'button';
      const t = el('span', 't', clock(rt, pl.tz)), dm = delayMin(rt, sch);
      if (s.cancelled || s.tripCancelled) t.classList.add('lm-x');
      if (dm) t.append(el('s', null, clock(sch, pl.tz)));
      const dsc = el('span', 'd', (mode === 'arr' ? T.comesFrom + ' ' + (s.tripFrom && s.tripFrom.name || '') : s.headsign || (s.tripTo && s.tripTo.name) || ''));
      const note = s.cancelled || s.tripCancelled ? el('small', 'lm-late', T.cancelled)
        : s.realTime ? el('small', dm > 0 ? 'lm-late' : 'lm-ok', dm > 0 ? T.late(dm) : dm < 0 ? T.early(-dm) : T.ontime) : el('small', null, T.planned);
      dsc.append(note);
      const plat = el('span', 'p', pl.track ? `${T.plat} ${pl.track}` : '');
      row.append(t, badge(s.displayName || s.routeShortName, s.routeColor, s.mode), dsc, plat);
      row.addEventListener('click', () => openTrip(s.tripId, s.displayName || s.routeShortName, hex(s.routeColor) || GCOL[groupOf(s.mode)]));
      body.append(row);
    }
  }).catch(e => { if (e.name !== 'AbortError') body.replaceChildren(el('div', 'lm-msg', T.fail)); });
}

function openTrip(tripId, name, color) {
  if (!tripId) return;
  const sig = openSheet(name || T.trip, el('p', null, T.loading));
  const body = el('div', 'lm-body'); sheet.append(body);
  get(`/api/v5/trip?tripId=${encodeURIComponent(tripId)}`, sig).then(d => {
    const leg = (d.legs || []).find(l => l.tripId) || (d.legs || [])[0];
    if (!leg) throw new Error('empty');
    const c = hex(leg.routeColor) || color || GCOL[groupOf(leg.mode)] || '#55554f';
    const head = $('.lm-head', sheet);
    head.querySelector('h3').replaceChildren(badge(leg.displayName || leg.routeShortName || name, leg.routeColor || (c || '').slice(1), leg.mode), document.createTextNode(' ' + T.towards + ' ' + (leg.headsign || leg.to.name)));
    const stops = [leg.from, ...(leg.intermediateStops || []), leg.to];
    const sub = head.querySelector('p');
    sub.textContent = [leg.agencyName, T.stops(stops.length), leg.realTime ? T.live : T.planned].filter(Boolean).join(' · ');
    const now = Date.now();
    let nextSet = false;
    for (const s of stops) {
      const dep = s.departure || s.arrival, row = el('div', 'lm-stop');
      row.style.setProperty('--lmc', c);
      const passed = dep && +new Date(dep) < now;
      if (passed) row.classList.add('past'); else if (!nextSet) { row.classList.add('next'); nextSet = true; }
      const name2 = el('span', null, s.name);
      if (s.track) name2.append(el('small', null, ` · ${T.plat} ${s.track}`));
      if (s.cancelled) name2.classList.add('lm-x');
      const tt = el('span', 'tt');
      const line = (label, rt, sch) => {
        const dm = delayMin(rt, sch), w = el('span', null, `${label} ${clock(rt, s.tz)}`);
        if (dm) w.append(el('b', dm > 0 ? 'lm-late' : 'lm-ok', ' ' + (dm > 0 ? T.late(dm) : T.early(-dm))));
        return w;
      };
      if (s.arrival && s.departure && s.arrival !== s.departure) {
        tt.textContent = clock(s.arrival, s.tz);
        tt.append(line(T.ab, s.departure, s.scheduledDeparture));
      } else if (s.arrival || s.departure) {
        const rt = s.departure || s.arrival, sch = s.departure ? s.scheduledDeparture : s.scheduledArrival, dm = delayMin(rt, sch);
        tt.textContent = clock(rt, s.tz);
        if (dm) tt.append(el('span', dm > 0 ? 'lm-late' : 'lm-ok', dm > 0 ? T.late(dm) : T.early(-dm)));
      }
      row.append(el('span', 'dot'), name2, tt);
      row.addEventListener('click', () => { if (s.stopId) openStop(s); });
      row.style.cursor = 'pointer';
      body.append(row);
    }
    if (leg.legGeometry && leg.legGeometry.points && map) {
      const pts = decode(leg.legGeometry.points, leg.legGeometry.precision || 6);
      map.getSource('route').setData({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: { c }, geometry: { type: 'LineString', coordinates: pts } }] });
    }
  }).catch(e => { if (e.name !== 'AbortError') body.replaceChildren(el('div', 'lm-msg', T.fail)); });
}

/* ---------- Search and "my location" ---------- */
let qCtl = null, qT = 0, hits = [];
q.addEventListener('input', () => {
  clearTimeout(qT);
  const text = q.value.trim();
  if (text.length < 2) { res.hidden = true; return; }
  qT = setTimeout(async () => {
    if (qCtl) qCtl.abort();
    qCtl = new AbortController();
    try {
      hits = (await get(`/api/v1/geocode?text=${encodeURIComponent(text)}&language=${LANG}`, qCtl.signal)).slice(0, 7);
      res.replaceChildren(...hits.map((h, i) => {
        const li = el('li', null, h.name); li.setAttribute('role', 'option'); li.dataset.i = i;
        const area = (h.areas || []).filter(a => a.default || a.adminLevel <= 4).map(a => a.name).slice(0, 2).join(', ');
        if (area) li.append(el('small', null, area));
        return li;
      }));
      res.hidden = !hits.length;
    } catch (e) { /* keep typing */ }
  }, 220);
});
res.addEventListener('click', e => { const li = e.target.closest('li'); if (li) pick(hits[+li.dataset.i]); });
q.addEventListener('keydown', e => { if (e.key === 'Enter' && hits[0]) { e.preventDefault(); pick(hits[0]); } if (e.key === 'Escape') res.hidden = true; });
function pick(h) {
  if (!h || !map) return;
  res.hidden = true; q.value = h.name; q.blur();
  map.flyTo({ center: [h.lon, h.lat], zoom: h.type === 'STOP' ? 16 : 14, duration: calm ? 0 : 1200 });
  if (h.type === 'STOP') openStop({ stopId: h.id, name: h.name, lat: h.lat, lon: h.lon });
}
$('#lm-me').addEventListener('click', () => {
  if (!navigator.geolocation || !map) return;
  navigator.geolocation.getCurrentPosition(p => map.flyTo({ center: [p.coords.longitude, p.coords.latitude], zoom: 15.5, duration: calm ? 0 : 1200 }), () => {}, { timeout: 15000, maximumAge: 60000 });
});
})();

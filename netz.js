// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
/* The network in the sign of the home page: tap a city, tap another one, and the line draws itself the way the trains go.
   The two cities also go into the form, so "Verbindung suchen" opens them in the route planner, and a city typed there shows here.
   No request is made: the times come with this file, written by tools/netz_snapshot.py.
   Until someone picks or types something, one example is shown (the same one the form names as its example).
   Lines lead on from the network to both sides of the sign, and on scrolling the route runs on to the trip below. */
(() => {
const box = document.querySelector('.netz'); if (!box) return;
const D = /*data*/{"date":"2027-01-12","cities":[["København H","Kopenhagen","Copenhagen","r"],["Hamburg Hbf","Hamburg","Hamburg","tl"],["Amsterdam Centraal","Amsterdam","Amsterdam","t"],["Berlin Hauptbahnhof","Berlin","Berlin","tr"],["Warszawa Centralna","Warschau","Warsaw","t"],["Bruxelles-Midi","Brüssel","Brussels","br"],["Paris Est","Paris","Paris","b"],["Praha hl.n.","Prag","Prague","l"],["Kraków Główny","Krakau","Kraków","b"],["München Hbf","München","Munich","tl"],["Wien Hauptbahnhof","Wien","Vienna","tr"],["Budapest-Keleti","Budapest","Budapest","b"],["Zürich HB","Zürich","Zurich","tr"],["Milano Centrale","Mailand","Milan","b"],["Venezia Santa Lucia","Venedig","Venice","b"],["Zagreb Glavni kolodvor","Zagreb","Zagreb","r"],["Roma Termini","Rom","Rome","r"]],"grid":[[7,0],[5,2],[2,3],[8,3],[13,3],[1,5],[0,8],[9,6],[13,6],[7,9],[11,9],[13,10],[4,10],[5,13],[9,13],[11,12],[8,16],[8,1],[4,3],[5,4],[10,3],[10,5],[8,5],[7,5],[3,5],[4,6],[5,7],[4,7],[3,8],[5,8],[7,7],[8,8],[3,9],[3,10],[5,10],[5,11],[7,10],[7,13],[7,14],[7,15],[8,9],[9,9],[10,7],[11,7],[12,6],[11,10],[9,10],[10,11]],"edges":[[0,1,[]],[0,17,[]],[17,3,[]],[1,3,[[7,2]]],[1,18,[]],[1,19,[]],[18,2,[]],[18,19,[]],[18,24,[[3,4]]],[19,3,[[7,4]]],[19,25,[[5,5]]],[19,26,[]],[2,24,[[2,4]]],[2,5,[[2,4]]],[5,24,[]],[5,6,[[1,7]]],[24,25,[]],[25,23,[[6,6]]],[25,27,[]],[25,26,[]],[26,30,[]],[23,3,[[7,4]]],[23,30,[]],[23,22,[]],[3,22,[]],[3,21,[]],[3,20,[]],[20,4,[]],[20,21,[]],[21,7,[]],[21,8,[[12,5]]],[21,44,[[11,6]]],[22,7,[]],[4,8,[]],[8,44,[]],[44,43,[]],[43,10,[]],[7,42,[]],[42,10,[[11,8]]],[27,28,[]],[27,32,[[4,8]]],[27,29,[]],[28,6,[]],[28,32,[]],[29,9,[[6,9]]],[30,9,[]],[30,31,[]],[31,41,[]],[31,9,[]],[7,31,[[9,7]]],[9,40,[]],[9,36,[]],[9,34,[[6,10]]],[34,12,[]],[32,12,[]],[32,33,[]],[33,13,[[3,11]]],[12,33,[]],[12,35,[]],[35,13,[]],[36,37,[]],[13,37,[]],[37,14,[]],[37,38,[]],[38,39,[]],[39,16,[]],[40,41,[]],[40,46,[]],[41,10,[]],[10,11,[[12,10]]],[11,15,[]],[6,13,[]],[14,38,[[8,14]]],[14,47,[[10,12]]],[42,43,[]],[40,36,[]],[36,34,[]],[8,11,[]],[10,45,[]],[45,15,[]],[45,46,[]],[46,14,[]],[46,47,[]],[47,15,[]]],"trips":{"0-1":[290,0,[]],"0-2":[640,4,[1,18]],"0-3":[430,0,[1]],"0-4":[770,1,[1,3,20]],"0-5":[740,3,[1,18,24]],"0-6":[830,2,[1,19,25,27,28]],"0-7":[670,0,[1,3,22]],"0-8":[900,2,[1,3,21,44]],"0-9":[630,1,[1,19,26,30]],"0-10":[880,2,[1,3,23,30,31,41]],"0-11":[1100,2,[1,19,26,30,9,40,41,10]],"0-12":[840,3,[1,19,25,27,32]],"0-13":[1150,5,[17,3,23,30,9,36,37]],"0-14":[1160,5,[17,3,23,30,9,36,37]],"0-15":[1230,3,[1,3,22,7,42,10,45]],"0-16":[1280,5,[17,3,23,30,9,36,37,38,39]],"1-2":[290,0,[18]],"1-3":[110,0,[]],"1-4":[430,1,[3,20]],"1-5":[410,1,[18,24]],"1-6":[460,1,[19,25,27,28]],"1-7":[350,0,[3,22]],"1-8":[540,1,[3,21,44]],"1-9":[320,0,[19,26,30]],"1-10":[530,1,[19,26,30,31,41]],"1-11":[710,3,[19,26,30,31,41,10]],"1-12":[490,1,[19,25,27,32]],"1-13":[680,1,[19,25,27,32,33]],"1-14":[800,3,[19,26,30,9,36,37]],"1-15":[850,2,[19,26,30,9,40,46,47]],"1-16":[950,3,[19,25,27,32,12,35,13,37,38,39]],"2-3":[410,0,[18,19]],"2-4":[780,1,[18,19,3,20]],"2-5":[120,0,[]],"2-6":[220,0,[5]],"2-7":[670,2,[24,25,23,22]],"2-8":[870,2,[24,25,23,22,7,21,44]],"2-9":[430,0,[24,25,27,29]],"2-10":[680,2,[24,25,26,30,31,41]],"2-11":[900,2,[24,25,27,29,9,40,41,10]],"2-12":[480,2,[24,25,27,32]],"2-13":[680,3,[24,25,27,32,33]],"2-14":[910,5,[24,25,27,32,12,35,13,37]],"2-15":[940,2,[24,25,27,29,9,40,46,47]],"2-16":[940,5,[24,25,27,32,12,35,13,37,38,39]],"3-4":[310,0,[20]],"3-5":[440,1,[23,25,24]],"3-6":[460,0,[23,25,27,28]],"3-7":[240,0,[22]],"3-8":[400,0,[21,44]],"3-9":[230,0,[23,30]],"3-10":[430,1,[23,30,31,41]],"3-11":[620,3,[23,30,31,41,10]],"3-12":[480,1,[23,30,9,34]],"3-13":[700,2,[23,25,27,32,33]],"3-14":[710,1,[23,30,9,36,37]],"3-15":[750,2,[23,30,9,40,46,47]],"3-16":[820,2,[23,30,9,36,37,38,39]],"4-5":[760,2,[20,3,23,25,24]],"4-6":[800,3,[20,3,23,25,27,28]],"4-7":[490,1,[20,21]],"4-8":[130,0,[]],"4-9":[580,1,[20,3,23,30]],"4-10":[470,0,[8,44,43]],"4-11":[640,3,[8]],"4-12":[820,2,[20,3,23,30,9,34]],"4-13":[1030,3,[20,3,23,30,9,36,37]],"4-14":[1020,2,[8,44,43,10,45,46]],"4-15":[850,3,[8,44,43,10,45]],"4-16":[1160,3,[20,3,23,30,9,36,37,38,39]],"5-6":[90,0,[]],"5-7":[620,2,[24,25,26,30,31]],"5-8":[890,2,[24,25,23,22,7,21,44]],"5-9":[410,1,[24,25,27,29]],"5-10":[620,1,[24,25,26,30,31,41]],"5-11":[810,4,[24,25,26,30,31,41,10]],"5-12":[380,2,[6,28,32]],"5-13":[550,3,[6]],"5-14":[730,5,[6,13,37]],"5-15":[950,3,[24,25,27,29,9,40,46,47]],"5-16":[750,3,[6,13,37,38,39]],"6-7":[620,2,[28,27,25,23,22]],"6-8":[840,2,[28,27,25,23,22,7,21,44]],"6-9":[320,1,[28,27,29]],"6-10":[580,2,[28,27,29,9,40,41]],"6-11":[760,2,[28,27,29,9,40,41,10]],"6-12":[260,2,[28,32]],"6-13":[440,2,[]],"6-14":[620,3,[13,37]],"6-15":[860,3,[28,27,29,9,40,46,47]],"6-16":[650,2,[13,37,38,39]],"7-8":[340,0,[42,43,44]],"7-9":[300,0,[31]],"7-10":[250,0,[42]],"7-11":[430,1,[42,10]],"7-12":[580,1,[31,9,34]],"7-13":[790,2,[31,9,36,37]],"7-14":[690,1,[42,10,45,46]],"7-15":[520,2,[31,41,10,45]],"7-16":[900,6,[31,41,40,36,37,38,39]],"8-9":[590,2,[44,43,10,41,40]],"8-10":[320,0,[44,43]],"8-11":[440,1,[]],"8-12":[830,3,[21,7,22,23,30,9,34]],"8-13":[950,2,[44,43,10,45,46,14,37]],"8-14":[820,1,[44,43,10,45,46]],"8-15":[680,3,[44,43,10,45]],"8-16":[1130,2,[44,43,10,45,46,14,38,39]],"9-10":[240,0,[40,41]],"9-11":[420,0,[40,41,10]],"9-12":[230,0,[34]],"9-13":[400,1,[36,37]],"9-14":[420,0,[36,37]],"9-15":[510,1,[40,46,47]],"9-16":[550,1,[36,37,38,39]],"10-11":[170,0,[]],"10-12":[470,0,[41,40,36,34]],"10-13":[560,1,[45,46,14,37]],"10-14":[430,0,[45,46]],"10-15":[330,1,[45]],"10-16":[690,1,[45,46,14,38,39]],"11-12":[660,0,[10,41,40,36,34]],"11-13":[770,2,[10,45,46,14,37]],"11-14":[630,1,[10,45,46]],"11-15":[270,2,[]],"11-16":[850,2,[15,47,14,38,39]],"12-13":[210,0,[35]],"12-14":[380,2,[35,13,37]],"12-15":[760,1,[34,36,40,46,47]],"12-16":[410,1,[35,13,37,38,39]],"13-14":[150,0,[37]],"13-15":[500,2,[37,14,47]],"13-16":[190,0,[37,38,39]],"14-15":[360,3,[47]],"14-16":[230,1,[38,39]],"15-16":[640,2,[47,14,38,39]]}}/*end*/;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]shot/.test(location.search);
const de = () => document.documentElement.lang !== 'en', name = i => D.cities[i][de() ? 1 : 2];
const form = document.querySelector('form.ask');

// grid to drawing: one unit is 40, with room for the labels around it
const U = 40, W = 15.2 * U, H = 17.7 * U, px = x => (x + 1) * U, py = y => (y + .75) * U;
const NS = 'http://www.w3.org/2000/svg', el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };

// a line through points with round corners; line() takes grid points
function bend(pts, round) {
  const P = pts.filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
  let d = `M${P[0]}`;
  for (let i = 1; i < P.length; i++) {
    const [a, b, c] = [P[i - 1], P[i], P[i + 1]];
    if (!c) { d += `L${b}`; break; }
    const la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(round, la / 2, lc / 2);
    const u = [b[0] - (b[0] - a[0]) / la * r, b[1] - (b[1] - a[1]) / la * r], v = [b[0] + (c[0] - b[0]) / lc * r, b[1] + (c[1] - b[1]) / lc * r];
    d += `L${u}Q${b} ${v}`;
  }
  return d;
}
const line = pts => bend(pts.map(p => [px(p[0]), py(p[1])]), 20);
const corners = new Map(); D.edges.forEach(([a, b, mid]) => { corners.set(a + '-' + b, mid); corners.set(b + '-' + a, [...mid].reverse()); });
const points = seq => seq.flatMap((n, i) => i ? [...(corners.get(seq[i - 1] + '-' + n) || []), D.grid[n]] : [D.grid[n]]);

box.innerHTML = '<div class="netz-map"></div><p class="netz-to" role="status"></p><button class="key key-main netz-go" type="button" hidden></button><p class="netz-note"></p>';
const map = box.firstChild, title = box.querySelector('.netz-to'), note = box.querySelector('.netz-note'), go = box.querySelector('.netz-go');
go.addEventListener('click', () => form.requestSubmit ? form.requestSubmit() : form.submit());
map.style.aspectRatio = `${W}/${H}`;
const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' }, map);
D.edges.forEach(([a, b, mid]) => el('path', { class: 'edge', d: line([D.grid[a], ...mid, D.grid[b]]) }, svg));
const way = el('path', { class: 'way' }, svg), vias = [];
D.grid.forEach(([x, y], i) => { vias[i] = i < D.cities.length ? null : el('circle', { class: 'via', cx: px(x), cy: py(y), r: 3.6 }, svg); });
const train = el('circle', { class: 'train', r: 11, visibility: 'hidden' }, svg);
const keys = D.cities.map((c, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.l = c[3];
  b.style.left = px(D.grid[i][0]) / W * 100 + '%'; b.style.top = py(D.grid[i][1]) / H * 100 + '%';
  b.innerHTML = '<i></i><b></b>'; b.addEventListener('click', () => tap(i)); map.appendChild(b); return b;
});

const EXAMPLE = [10, 14]; // Wien – Venedig, also the example in the form (pbFromPh, pbToPh)
let from = null, to = null, run = 0, own = false, other = false;
const field = k => form && form.elements[k], filled = k => !!(field(k) && field(k).value.trim());
const trip = () => { const t = D.trips[from + '-' + to], r = D.trips[to + '-' + from]; return t ? { min: t[0], ch: t[1], seq: [from, ...t[2], to] } : r ? { min: r[0], ch: r[1], seq: [from, ...[...r[2]].reverse(), to] } : null; };

function text() {
  const g = de();
  keys.forEach((b, i) => { b.lastChild.textContent = name(i); b.setAttribute('aria-pressed', i === from || i === to); });
  const [y, m, d] = D.date.split('-').map(Number), day = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(g ? 'de-AT' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  note.textContent = g ? `Fahrzeiten gerundet, nach dem Fahrplan vom ${day}. Daten: Transitous.` : `Travel times rounded, from the timetable of ${day}. Data: Transitous.`;
  const t = from != null && to != null && trip();
  go.textContent = g ? 'Verbindung suchen' : 'Find connections'; go.hidden = !own || !t;
  if (other) title.textContent = g ? 'Die Suche findet auch Orte, die hier fehlen.' : 'The search also finds places not shown here.';
  else if (from == null && to == null) title.textContent = g ? 'Tipp zwei Städte an.' : 'Tap two cities.';
  else if (from == null) title.textContent = (g ? `Nach ${name(to)}.` : `To ${name(to)}.`) + (filled('from') ? '' : g ? ' Und von wo?' : ' Where from?');
  else if (to == null) title.textContent = (g ? `Ab ${name(from)}.` : `From ${name(from)}.`) + (filled('to') ? '' : g ? ' Und wohin?' : ' Where to?');
  else {
    const h = t && Math.floor(t.min / 60), r = t && t.min % 60;
    title.textContent = (own ? '' : g ? 'Beispiel: ' : 'Example: ') + `${name(from)} – ${name(to)}` + (!t ? '' : ', ' + (g ? `rund ${h} Std.${r ? ` ${r} Min.` : ''}, ` : `about ${h} h${r ? ` ${r} min` : ''}, `)
      + (t.ch ? (g ? `${t.ch}-mal umsteigen` : `${t.ch} ${t.ch > 1 ? 'changes' : 'change'}`) : (g ? 'ohne Umsteigen' : 'no changes')));
  }
}
// one field at a time: what someone typed into the other one stays
let filling = false;
function put(k, i) {
  const f = field(k); if (!f) return;
  filling = true; f.value = i == null ? '' : D.cities[i][0]; f.dispatchEvent(new Event('input', { bubbles: true })); filling = false;
}
function draw() {
  const id = ++run, t = trip(); vias.forEach(v => v && v.classList.remove('on'));
  onward();
  if (!t) { way.removeAttribute('d'); train.setAttribute('visibility', 'hidden'); if (to != null) keys[to].classList.add('to'); return; }
  way.setAttribute('d', line(points(t.seq)));
  const len = way.getTotalLength(), ms = still ? 0 : Math.min(1500, 500 + len * 1.1), t0 = performance.now();
  // how far along the line each station on the way lies
  const at = t.seq.slice(1, -1).map(n => { const X = px(D.grid[n][0]), Y = py(D.grid[n][1]); let best = 0, d = 1e9; for (let s = 0; s <= len; s += 8) { const p = way.getPointAtLength(s), q = Math.hypot(p.x - X, p.y - Y); if (q < d) { d = q; best = s; } } return [n, best]; });
  way.style.strokeDasharray = `${len} ${len + 40}`;
  const frame = now => {
    if (id !== run) return;
    const k = ms ? Math.min(1, (now - t0) / ms) : 1, e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, s = len * e, p = way.getPointAtLength(s);
    way.style.strokeDashoffset = len - s;
    train.setAttribute('cx', p.x); train.setAttribute('cy', p.y); train.setAttribute('visibility', k < 1 ? 'visible' : 'hidden');
    at.forEach(([n, a]) => { if (vias[n] && s >= a) vias[n].classList.add('on'); });
    keys[to].classList.toggle('to', k === 1);
    if (k < 1) requestAnimationFrame(frame);
  };
  frame(t0);
}
function show() {
  keys.forEach((b, i) => { b.classList.toggle('from', i === from); b.classList.remove('to'); });
  text(); draw();
}
function tap(i) {
  // a field counts as typed when it holds something that is not a city of this map
  const typed = k => filled(k) && (k === 'from' ? from : to) == null;
  if (!own) { own = true; from = to = null; }
  other = false;
  if (i === from) put('from', from = null);
  else if (i === to) put('to', to = null);
  else if (from == null && !typed('from')) put('from', from = i);
  else if ((to == null && !typed('to')) || from == null) put('to', to = i);
  else if (to == null) put('from', from = i);
  else { put('from', from = i); put('to', to = null); }
  show();
}
window.renderNetz = text;

/* ---------- Beyond the network: faint lines to both sides of the sign, and the route on to the trip below ---------- */
const sign = box.closest('.sign'), main = document.querySelector('main'), stop = document.querySelector('.trip .stop h3'), part = s => sign.querySelector(s);
const far = el('svg', { class: 'netz-far', 'aria-hidden': 'true' }), next = el('svg', { class: 'netz-next', 'aria-hidden': 'true' });
const farWay = el('path', { class: 'edge' }, far), nextWay = el('path', { pathLength: 1 }, next);
sign.prepend(far); main.append(next);
const wide = matchMedia('(min-width:901px)');
function beyond() {
  const s = sign.getBoundingClientRect(), m = map.getBoundingClientRect(), k = m.width / W; if (!k) return;
  const X = i => m.left - s.left + px(D.grid[i][0]) * k, Y = i => m.top - s.top + py(D.grid[i][1]) * k, out = [];
  const edge = (sel, side) => part(sel).getBoundingClientRect()[side] - s.top;
  // east: Warszawa, Kraków and Budapest; west: Amsterdam, Paris and Milano, in the free space above the heading, above the form and below the keys
  [4, 8, 11].forEach(i => out.push([[X(i), Y(i)], [s.width, Y(i)]]));
  if (wide.matches) {
    const x = (part('.ask').getBoundingClientRect().right + m.left) / 2 - s.left;
    const free = [[2, (64 + edge('h1', 'top')) / 2], [6, (edge('.lead', 'bottom') + edge('.ask', 'top')) / 2], [13, (edge('.apps', 'bottom') + s.height) / 2]];
    free.forEach(([i, y]) => out.push([[X(i), Y(i)], [x, Y(i)], [x, y], [0, y]]));
  } else [2, 6, 13].forEach(i => out.push([[X(i), Y(i)], [0, Y(i)]]));
  farWay.setAttribute('d', out.map(p => bend(p, 20 * k)).join(''));
  farWay.style.strokeWidth = 4 * k;
}
let scrolling = 0, end = 0;
function follow() {
  scrolling = 0;
  const p = still ? 1 : Math.max(0, Math.min(1, scrollY / Math.max(1, end - innerHeight * .62)));
  nextWay.style.strokeDashoffset = 1 - p; nextWay.style.visibility = p > .002 ? 'visible' : 'hidden';
}
function onward() {
  if (!stop || !trip()) { nextWay.removeAttribute('d'); return; }
  const o = main.getBoundingClientRect(), s = sign.getBoundingClientRect(), m = map.getBoundingClientRect(), k = m.width / W, h = stop.getBoundingClientRect();
  // down beside the city, along the lower edge of the sign, down the margin where the line of the logo runs, into the first stop
  const half = .5 * U * k, x = m.left - o.left + px(D.grid[to][0]) * k, y = m.top - o.top + py(D.grid[to][1]) * k, low = s.bottom - o.top;
  const logo = document.querySelector('.stem'), pad = h.left - o.left, left = logo && logo.offsetLeft && getComputedStyle(logo).display !== 'none' ? logo.offsetLeft : pad / 2;
  const first = h.top - o.top + (wide.matches ? h.height / 2 + 2 : 25);
  nextWay.setAttribute('d', bend([[x, y], [x + half, y + half], [x + half, low], [left, low], [left, first], [pad + 4, first]], 16));
  end = first + o.top + scrollY; follow();
}
let sized = 0;
const size = () => { cancelAnimationFrame(sized); sized = requestAnimationFrame(() => { beyond(); onward(); }); };
new ResizeObserver(size).observe(main); new ResizeObserver(size).observe(sign);
if (!still) addEventListener('scroll', () => { if (!scrolling) scrolling = requestAnimationFrame(follow); }, { passive: true });

// typing ends the example; a city of this map shows up here too, in whichever language or as its station
if (form) {
  const plain = s => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), find = s => { const i = D.cities.findIndex(c => c.slice(0, 3).some(n => plain(n) === plain(s))); return i < 0 ? null : i; };
  const read = done => {
    const f = find(field('from').value), d = find(field('to').value), a = f, b = d === f ? null : d;
    const miss = done && [[field('from'), f], [field('to'), d]].some(([e, i]) => e.value.trim() && i == null);
    if (own && a === from && b === to && miss === other) return;
    const same = own && a === from && b === to;
    own = true; from = a; to = b; other = miss;
    if (same) text(); else show();
  };
  form.addEventListener('input', () => { if (!filling) read(false); });
  form.addEventListener('change', () => read(true));
  const here = form.querySelector('.ask-here'); if (here) here.addEventListener('click', () => { if (!own) read(false); });
  if (field('from').value || field('to').value) read(true); // the browser kept them, for example on the way back from the planner
  addEventListener('pageshow', e => { if (e.persisted || field('from').value || field('to').value) read(true); });
}

// the example draws itself once the network is in view; the form stays empty until someone picks or types
text(); beyond();
const demo = () => { if (own) return; [from, to] = EXAMPLE; show(); };
if (still) demo(); else { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); setTimeout(demo, 500); } }, { threshold: .35 }); io.observe(map); }
})();

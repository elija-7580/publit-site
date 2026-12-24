// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
/* The line from the logo runs down every page like a route: it leaves the stem of the P in the header, follows the
   gutter, stops at every heading and draws itself as the page scrolls. On the home page it changes sides between
   sections (data-line="r", or "wide" for wide screens only) and ends in the big P (.big-p). Styles: "The line" in site.css.
   Straight parts are plain boxes scaled by transform and only the bends are small SVGs, so even a very long page
   repaints next to nothing while it scrolls. */
(() => {
const top = document.querySelector('.top'), main = document.getElementById('main');
if (top) {
  const moved = () => top.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', moved, { passive: true }); moved();
}
if (!main || !top || document.documentElement.classList.contains('superapp')) return;

const still = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]shot/.test(location.search);
const NS = 'http://www.w3.org/2000/svg', R = 18;
const box = document.createElement('div');
box.className = 'ln'; box.setAttribute('aria-hidden', 'true');
main.appendChild(box);
document.documentElement.classList.add('lines-on');
const homeP = main.querySelector('.big-p'), footP = document.querySelector('.foot-sign .big-p');
const bigP = homeP || (footP && footP.getClientRects().length ? footP : null);

let legs = [], stops = [], tip = null, foot = Infinity, total = 0, cur = 0, goal = 0, frame = 0, last = 0;

// a page without headings of its own beside the gutter gets one stop, at its title
const headings = () => { const all = [...main.querySelectorAll('h2')].filter(h => h.offsetParent && !h.closest('.cov,.card,.tile,.contact-card,.vband,.bcol,.rp-app,.rp-out,.wish-form,.wk-topic,.big-p,.ln')); return all.length || homeP ? all : [...main.querySelectorAll('h1')]; };

function build() {
  const m = main.getBoundingClientRect(), H = bigP && !homeP ? footP.closest('.foot-sign').getBoundingClientRect().bottom - m.top : main.offsetHeight, W = main.clientWidth;
  const sec = main.querySelector('section'); if (!sec) return;
  const pad = parseFloat(getComputedStyle(sec).paddingLeft), out = Math.min(pad * .55, pad - 14, 44);
  const X = { l: pad - out, r: W - pad + out };
  const at = e => { const r = e.getBoundingClientRect(); return { x: r.left - m.left, y: r.top - m.top, w: r.width, h: r.height }; };

  // where the colour of the line changes: signs and black bands
  const zones = [...document.querySelectorAll('main :is(.sign,.signhead,.band,.maker),.foot-sign')].filter(e => e.offsetParent).map(e => { const r = at(e); return { a: r.y, b: r.y + r.h, c: e.classList.contains('band') ? ' on-band' : ' on-sign' }; });
  // on plain ground every heading is an interchange: from there on the line has the next colour
  const hs = [];
  for (const h of headings()) {
    const r = at(h), y = r.y + Math.min(parseFloat(getComputedStyle(h).lineHeight) || r.h, r.h) / 2;
    if (y > 90 && !hs.some(o => Math.abs(o.y - y) < 30)) hs.push({ x: r.x, y });
  }
  hs.sort((a, b) => a.y - b.y);
  const zone = y => {
    const z = zones.find(z => y >= z.a && y < z.b); if (z) return z.c;
    const n = hs.filter(h => h.y <= y && !zones.some(z => h.y >= z.a && h.y < z.b)).length;
    return n ? ' l' + ((n - 1) % 5 + 1) : '';
  };

  legs = []; stops = []; box.textContent = '';
  let s = 0;
  const add = (cls, y0, y1, len) => { const el = document.createElement('div'); el.className = cls; box.appendChild(el); const leg = { el, y0, y1, s, len }; legs.push(leg); s += len; return leg; };
  const down = (x, y0, y1) => {
    const cuts = [y0, ...[...zones.flatMap(z => [z.a, z.b]), ...hs.map(h => h.y)].filter(y => y > y0 && y < y1).sort((a, b) => a - b), y1];
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i]; if (b - a < .5) continue;
      const leg = add('ln-v' + zone((a + b) / 2), a, b, b - a);
      leg.x = x; leg.el.style.cssText = `left:${x}px;top:${a}px;height:${b - a + .5}px`;
    }
  };
  const bend = (d, y0, y1, cls, h) => {
    const leg = add('ln-b' + cls, y0, y1, 0), svg = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
    leg.el.style.cssText = `top:${y0}px;height:${h}px`; p.setAttribute('d', d); svg.appendChild(p); leg.el.appendChild(svg);
    leg.path = p; leg.len = p.getTotalLength(); s += leg.len; p.style.strokeDasharray = `${leg.len} ${leg.len + 20}`;
    return leg;
  };

  // out of the P: the foot of its stem in the header
  const logo = top.querySelector('.brand svg').getBoundingClientRect();
  const lx = logo.left - m.left + logo.width * 362 / 1024, dx = lx - X.l;
  let side = 'l', x = X.l, y = top.offsetHeight - 1;
  // the stem stands in the gutter; only beside a notch (phone held sideways) the line has to step over
  if (Math.abs(dx) > 1.5) {
    const d = Math.abs(dx) + 24;
    bend(`M${lx} 0 C${lx} ${d / 2} ${x} ${d / 2} ${x} ${d}`, y, y + d, zone(y + 4), d);
    y += d;
  }

  // changes of side, in the free space above a section
  for (const e of main.querySelectorAll(':scope > section')) {
    const to = e.dataset.line === 'r' || (e.dataset.line === 'wide' && innerWidth > 900) ? 'r' : 'l';
    if (to === side || e.classList.contains('last')) continue;
    const r = at(e), c = r.y + Math.min(parseFloat(getComputedStyle(e).paddingTop) * .42, 52);
    if (c - R < y) continue;
    down(x, y, c - R);
    const n = X[to], k = Math.sign(n - x);
    bend(`M${x} 0 Q${x} ${R} ${x + k * R} ${R} H${n - k * R} Q${n} ${R} ${n} ${2 * R}`, c - R, c + R, zone(c), 2 * R);
    side = to; x = n; y = c + R;
  }

  // the end: the foot of the big P, or the last heading of the page
  if (bigP) {
    const r = at(bigP), px = r.x + r.w * Number(bigP.dataset.x), py = r.y + r.h * Number(bigP.dataset.y), k = Math.sign(px - x);
    const q = Math.min(R, Math.abs(px - x) / 2), low = Math.min(py + (homeP ? 54 : 22 + r.h * .1), H - 10);
    foot = low; down(x, y, low - q);
    bend(`M${x} 0 Q${x} ${q} ${x + k * q} ${q} H${px - k * q} Q${px} ${q} ${px} ${0} V${py - (low - q)}`, low - q, low, zone(low - q), q + 4).last = true;
  } else {
    const end = hs.filter(h => Math.abs(h.x - pad) < 6).map(h => h.y).pop();
    if (!end || end < y + 10) { box.textContent = ''; legs = []; document.documentElement.classList.remove('line-in'); return; }
    down(x, y, end);
  }
  total = s;
  document.documentElement.classList.add('line-in');

  for (const h of hs) {
    const leg = legs.find(l => l.x != null && h.y >= l.y0 && h.y <= l.y1); if (!leg) continue;
    const el = document.createElement('i'); el.className = 'ln-stop' + zone(h.y); el.style.cssText = `left:${leg.x}px;top:${h.y}px`;
    box.appendChild(el); stops.push({ el, y: h.y, s: leg.s + h.y - leg.y0 });
  }
  // what stands below a heading takes its colour (rings, plus signs)
  for (const h of main.querySelectorAll('h2')) {
    const c = zone(at(h).y + h.offsetHeight + 2).match(/l\d/); if (!c) continue;
    for (let e = h.nextElementSibling; e && e.tagName !== 'H2'; e = e.nextElementSibling) e.style.setProperty('--here', `var(--${c[0]})`);
  }
  tip = document.createElement('b'); tip.className = 'ln-tip'; box.appendChild(tip);
  cur = Math.min(cur, total); aim(); paint();
}

/* how far the line should be: a bit below the middle of the window, and all the way at the end of the page */
function aim() {
  if (!legs.length) return;
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight), f = Math.min(1, scrollY / max);
  // the last screen lies below main (footer), so the line may finish before the very bottom
  const y = scrollY + innerHeight * (.56 + .44 * f) - main.offsetTop;
  // the last P is finished as soon as its foot is in the window
  if (still || scrollY + innerHeight - main.offsetTop > foot + 4) goal = total;
  else {
    goal = 0;
    for (const l of legs) { if (y >= l.y1) goal = l.s + l.len; else { if (y > l.y0) goal = l.s + l.len * (y - l.y0) / (l.y1 - l.y0); break; } }
  }
  if (still) { cur = goal; paint(); } else if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); }
}
function step(now) {
  const dt = Math.min(64, now - last); last = now;
  cur += (goal - cur) * (1 - Math.exp(-dt / (goal === total ? 90 : 130)));
  if (Math.abs(goal - cur) < .6) cur = goal;
  paint();
  frame = cur === goal ? 0 : requestAnimationFrame(step);
}
function paint() {
  let here = null;
  for (const l of legs) {
    const p = Math.max(0, Math.min(1, (cur - l.s) / l.len));
    if (p !== l.p) { l.p = p; if (l.path) l.path.style.strokeDashoffset = l.len * (1 - p); else l.el.style.transform = `translateX(-50%) scaleY(${p})`; if (l.path) l.el.style.visibility = p ? '' : 'hidden'; }
    if (p > 0) here = l;
  }
  for (const o of stops) { const on = cur >= o.s - 1; if (on !== o.on) { o.on = on; o.el.classList.toggle('on', on); } }
  if (here && tip) {
    const p = here.path ? here.path.getPointAtLength(here.len * here.p) : { x: here.x, y: (here.y1 - here.y0) * here.p };
    tip.style.transform = `translate(${p.x}px,${here.y0 + p.y}px)`;
  }
  const done = cur >= total - 1;
  if (tip) tip.classList.toggle('in', done || still);
  if (bigP && done && total) bigP.classList.add('on');
}

let t = 0;
const again = () => { clearTimeout(t); t = setTimeout(build, 90); };
new ResizeObserver(again).observe(main);
addEventListener('resize', again);
addEventListener('scroll', aim, { passive: true });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(again);
build();
})();

// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
if (location.search.includes("shot")) document.documentElement.classList.add("shot");
(() => {
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains("shot");
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];


if (/Android/i.test(navigator.userAgent)) document.documentElement.classList.add('is-android');
/* ---------- One trip, six stops ----------
   Wide screens: choosing a stop shows its text and its screens beside the line.
   Phones (home.css): the line lies flat, every stop is open and the reader swipes along it. */
const trip = $('.trip'), stops = $$('.stop', trip), flat = matchMedia('(max-width: 900px)');
const openStop = li => stops.forEach(s => { const on = s === li; s.classList.toggle('on', on); $('button', s).setAttribute('aria-expanded', on || flat.matches); });
stops.forEach(li => $('button', li).addEventListener('click', () => {
  if (flat.matches) trip.scrollTo({ left: li.offsetLeft - stops[0].offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
  else openStop(li);
}));
// links such as /#watch open their stop
const openHash = () => { const li = stops.find(s => '#' + s.id === location.hash); if (li) openStop(li); };
openHash(); addEventListener('hashchange', openHash);
const atStop = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('here', e.isIntersecting)), { root: trip, threshold: .7 });
stops.forEach(s => atStop.observe(s));
flat.addEventListener('change', () => openStop($('.stop.on', trip)));

/* ---------- Screens: light or dark, one switch for all phones ---------- */
// dark screenshots are only downloaded once someone sees dark screens
const darkOn = on => { document.body.classList.toggle('screens-dark', on); if (on) $$('img.dark[data-src]').forEach(i => { i.src = i.dataset.src; i.removeAttribute('data-src'); }); };
// screens follow the system appearance
const dm = matchMedia('(prefers-color-scheme: dark)'), syncScreens = () => darkOn(dm.matches);
syncScreens(); dm.addEventListener('change', syncScreens);

/* ---------- Live trip film: board, ride, get off ---------- */
const film = $('.film');
if (film) {
  const slides = $$('.slide', film), steps = $$('.film-steps li', film), minEl = $('.island .min', film);
  const SCENE = 3400, mins = [8, 5, 1];
  film.style.setProperty('--scene', SCENE + 'ms');
  let fi = 0, ft, tick;
  const scene = i => {
    fi = i % 3;
    slides.forEach((s, k) => s.classList.toggle('on', k === fi));
    steps.forEach((t, k) => { t.classList.remove('on'); if (k === fi) { void t.offsetWidth; t.classList.add('on'); } });
    film.classList.add('on');
    film.classList.toggle('out', fi === 2);
    clearInterval(tick);
    let m = mins[fi]; minEl.textContent = m + ' min';
    if (fi < 2 && !reduce) tick = setInterval(() => { if (m > mins[fi + 1] + 1) { m--; minEl.textContent = m + ' min'; } }, SCENE / 4);
  };
  const playFilm = () => { clearInterval(ft); if (!reduce) ft = setInterval(() => scene(fi + 1), SCENE); };
  steps.forEach((t, k) => t.addEventListener('click', () => { scene(k); playFilm(); }));
  new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { scene(fi); playFilm(); } else { clearInterval(ft); clearInterval(tick); }
  }), { threshold: .4 }).observe(film);
  if (reduce) scene(0);
}

openStop($('.stop.on', trip));
})();

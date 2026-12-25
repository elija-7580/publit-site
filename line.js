// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
/* The line from the logo: it leaves the stem of the P in the header, runs down the yellow sign and ends in one stop
   at its lower edge. Below the sign the page is plain. The big P at the end of a page draws itself when it comes into
   view. Styles: "The line" in site.css. */
(() => {
const top = document.querySelector('.top'), main = document.getElementById('main');
if (top) {
  const moved = () => top.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', moved, { passive: true }); moved();
}
if (!main || !top || document.documentElement.classList.contains('superapp')) return;

const still = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]shot/.test(location.search);
const root = document.documentElement;

const bigP = [...document.querySelectorAll('.big-p')].find(p => p.getClientRects().length);
if (bigP && !still) {
  root.classList.add('lines-on');
  new IntersectionObserver((es, io) => { if (es.some(e => e.isIntersecting)) { io.disconnect(); bigP.classList.add('on'); } }, { threshold: .5 }).observe(bigP);
}

const sign = main.querySelector('.sign:not(.last),.signhead'), stem = top.querySelector('.brand svg');
if (!sign || !stem) return;
const line = document.createElement('div');
line.className = still ? 'stem on' : 'stem'; line.setAttribute('aria-hidden', 'true'); line.innerHTML = '<i></i><b></b>';
main.appendChild(line);
root.classList.add('line-in');
function place() {
  const m = main.getBoundingClientRect(), s = sign.getBoundingClientRect(), l = stem.getBoundingClientRect(), y = top.offsetHeight - 1;
  // the stem stands at 362 of 1024 in the mark
  line.style.cssText = `left:${l.left - m.left + l.width * 362 / 1024}px;top:${y}px;height:${Math.max(0, s.bottom - m.top - y)}px`;
}
new ResizeObserver(place).observe(main);
addEventListener('resize', place);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
place();
if (!still) requestAnimationFrame(() => requestAnimationFrame(() => line.classList.add('on')));
})();

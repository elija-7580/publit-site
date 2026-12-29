// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich

// Homepage actions only. No global pointer handler, polling or moving layout boxes.
(() => {
  if (new URLSearchParams(location.search).has('shot')) return;
  const enabled = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const keys = document.querySelectorAll('main .cta > .key, .home .apps > .key, .home .ask > .key');
  let active, frame, x, y;
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!active) return;
    active.classList.remove('tracking');
    for (const prop of ['--pull-x', '--pull-y', '--light-x', '--light-y']) active.style.removeProperty(prop);
    active = null;
  }
  function draw() {
    frame = 0;
    const rect = active.getBoundingClientRect();
    if (!rect.width || !rect.height) return reset();
    const dx = x - rect.left, dy = y - rect.top;
    const pull = v => Math.max(-1, Math.min(1, v));
    active.style.setProperty('--pull-x', 3 * pull(2 * dx / rect.width - 1) + 'px');
    active.style.setProperty('--pull-y', 2 * pull(2 * dy / rect.height - 1) + 'px');
    active.style.setProperty('--light-x', dx + 'px');
    active.style.setProperty('--light-y', dy + 'px');
    active.classList.add('tracking');
  }
  function track(event) {
    if (!enabled.matches || event.pointerType !== 'mouse' || event.buttons) return;
    if (active !== event.currentTarget) { reset(); active = event.currentTarget; }
    x = event.clientX;
    y = event.clientY;
    if (!frame) frame = requestAnimationFrame(draw);
  }
  for (const key of keys) {
    key.addEventListener('pointermove', track);
    for (const type of ['pointerleave', 'pointercancel', 'pointerdown', 'blur']) key.addEventListener(type, reset);
  }
  enabled.addEventListener('change', reset);
  window.addEventListener('blur', reset);
})();

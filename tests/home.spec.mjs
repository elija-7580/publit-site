// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich

// The network and the search form in the sign of the home page work as one.
import { test as base, expect } from '@playwright/test';
import { watch } from './network.mjs';

const test = base.extend({
  issues: [async ({ context, page, baseURL }, use) => {
    const { finish } = await watch(context, page, baseURL);
    await context.addInitScript(() => localStorage.setItem('publit-site-analytics-consent', 'declined'));
    await use();
    expect(await finish()).toEqual([]);
  }, { auto: true }]
});

const city = (page, name) => page.locator('.netz-map button', { hasText: name });
const from = page => page.locator('.ask [name=from]');
const to = page => page.locator('.ask [name=to]');
const title = page => page.locator('.netz-to');
// The planner itself has its own tests. Here only the address it is opened with counts.
const submitted = page => page.evaluate(() => new Promise(done => {
  const form = document.querySelector('form.ask');
  form.addEventListener('submit', e => { e.preventDefault(); done(form.getAttribute('action') + '?' + new URLSearchParams(new FormData(form))); }, { once: true });
  form.requestSubmit();
}));

test.use({ viewport: { width: 1280, height: 860 }, contextOptions: { reducedMotion: 'reduce' } });

for (const [home, a, b, label] of [['/', 'Wien', 'Venedig', 'Beispiel: '], ['/en/', 'Vienna', 'Venice', 'Example: ']]) {
  test(`${home} names the same example in the form and in the network`, async ({ page }) => {
    await page.goto(home);
    await expect(title(page)).toContainText(`${label}${a} – ${b}`);
    await expect(from(page)).toHaveAttribute('placeholder', new RegExp(a + '$'));
    await expect(to(page)).toHaveAttribute('placeholder', new RegExp(b + '$'));
    await expect(from(page)).toHaveValue('');
    await expect(to(page)).toHaveValue('');
    await expect(city(page, a)).toHaveAttribute('aria-pressed', 'true');
    await expect(city(page, b)).toHaveAttribute('aria-pressed', 'true');
  });
}

test('two cities fill the form, a new destination replaces only the destination', async ({ page }) => {
  await page.goto('/');
  await expect(title(page)).toContainText('Beispiel');
  await city(page, 'Wien').click();
  await expect(title(page)).toHaveText('Ab Wien. Und wohin?');
  await city(page, 'Prag').click();
  await expect(from(page)).toHaveValue('Wien Hauptbahnhof');
  await expect(to(page)).toHaveValue('Praha hl.n.');
  await expect(title(page)).toHaveText(/^Wien – Prag, rund /);
  await to(page).fill('berlin');
  await expect(title(page)).toHaveText(/^Wien – Berlin, rund /);
  await expect(city(page, 'Prag')).toHaveAttribute('aria-pressed', 'false');
  expect(await submitted(page)).toBe('/routenplaner/?from=Wien+Hauptbahnhof&to=berlin');
});

test('typing ends the example, and a tapped city keeps what was typed', async ({ page }) => {
  await page.goto('/');
  await expect(title(page)).toContainText('Beispiel');
  await from(page).fill('Krems');
  await expect(title(page)).not.toContainText('Beispiel');
  await expect(page.locator('.netz-map button[aria-pressed=true]')).toHaveCount(0);
  await city(page, 'Venedig').click();
  await expect(from(page)).toHaveValue('Krems');
  await expect(to(page)).toHaveValue('Venezia Santa Lucia');
  await expect(title(page)).toHaveText('Nach Venedig.');
  expect(await submitted(page)).toBe('/routenplaner/?from=Krems&to=Venezia+Santa+Lucia');
});

test('a place outside the network is no error', async ({ page }) => {
  await page.goto('/');
  await from(page).fill('Krems');
  await to(page).fill('Gmunden');
  await to(page).blur();
  await expect(title(page)).toHaveText('Die Suche findet auch Orte, die hier fehlen.');
  expect(await submitted(page)).toBe('/routenplaner/?from=Krems&to=Gmunden');
});

test('an early start is kept: no example over what someone typed while the page loads', async ({ page }) => {
  // the network comes late, the form is there from the first moment
  let release; const held = new Promise(r => { release = r; });
  await page.route('**/netz.js*', async route => { await held; await route.continue(); });
  await page.goto('/', { waitUntil: 'commit' });
  await from(page).fill('Wien');
  await to(page).fill('Rom');
  release();
  await expect(title(page)).toHaveText(/^Wien – Rom, rund /);
  await expect(from(page)).toHaveValue('Wien');
  await expect(to(page)).toHaveValue('Rom');
});

test('the network works from the keyboard', async ({ page }) => {
  await page.goto('/');
  await expect(title(page)).toContainText('Beispiel');
  await city(page, 'Wien').focus();
  await page.keyboard.press('Enter');
  await city(page, 'Prag').focus();
  await page.keyboard.press('Space');
  await expect(title(page)).toHaveText(/^Wien – Prag, /);
  await expect(city(page, 'Prag')).toBeFocused();
  await expect(title(page)).toHaveAttribute('role', 'status');
});

test('own position stays the start and never gets into the address', async ({ page, context }) => {
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
      getCurrentPosition: ok => ok({ coords: { latitude: 48.20849, longitude: 16.37208, accuracy: 12 } })
    } });
  });
  await page.goto('/');
  await page.locator('.ask-here').click();
  await expect(from(page)).not.toHaveValue('');
  const here = await from(page).inputValue();
  await city(page, 'Prag').click();
  await expect(from(page)).toHaveValue(here);
  await expect(to(page)).toHaveValue('Praha hl.n.');
  expect(await submitted(page)).not.toMatch(/48[.,]2|16[.,]3/);
});

test('with reduced motion the line is complete at once', async ({ page }) => {
  await page.goto('/');
  await expect(title(page)).toContainText('Beispiel');
  const state = await page.evaluate(() => ({
    way: parseFloat(document.querySelector('.netz .way').style.strokeDashoffset),
    next: parseFloat(document.querySelector('.netz-next path').style.strokeDashoffset),
    train: document.querySelector('.netz .train').getAttribute('visibility')
  }));
  expect(state).toEqual({ way: 0, next: 0, train: 'hidden' });
});

for (const width of [320, 390]) for (const [home, a, b] of [['/', 'Wien', 'Prag'], ['/en/', 'Vienna', 'Prague']]) {
  test(`${home} on a phone ${width} px wide: everything fits and the app is close`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(home);
    await expect(title(page)).toContainText('–');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await expect(page.locator('.ask [type=submit]')).toBeInViewport();
    await expect(page.locator('.sign .apps a:visible').first()).toBeInViewport();
    // no city name may be cut off at the edge
    const cut = await page.locator('.netz-map button b').evaluateAll(names => names.filter(n => {
      const r = n.getBoundingClientRect();
      return r.left < 0 || r.right > innerWidth;
    }).map(n => n.textContent));
    expect(cut).toEqual([]);
    // the network lies below the form here, so it brings its own search key
    await city(page, a).click();
    await city(page, b).click();
    await expect(page.locator('.netz-go')).toBeVisible();
  });
}

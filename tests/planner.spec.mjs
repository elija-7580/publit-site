// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich

import { test as base, expect } from '@playwright/test';
import { offline } from './network.mjs';
import { addresses, stops, night } from './fixtures/transitous.mjs';

const planner = '/routenplaner/';
const link = planner + '?from=Krems&to=Wien+Stephansplatz&lang=de';
const krems = { name: 'Krems', type: 'PLACE', lat: 48.4095, lon: 15.6053 };
const search = page => page.locator('#rp-form [type=submit]').click();

const test = base.extend({
  replay: async ({ context, page, baseURL }, use) => {
    const errors = await offline(context, baseURL);
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      localStorage.setItem('publit-site-analytics-consent', 'declined');
      window.PUBLIT_ROUTER = window.PUBLIT_TICKETS = location.origin + '/__replay';
      Object.defineProperty(navigator, 'share', { value: data => { window.shared = data; } });
    });
    const data = {
      queries: [],
      plans: [],
      response: { json: { itineraries: [structuredClone(night)] } },
    };
    await page.route('**/__replay/**', async route => {
      const { pathname, searchParams } = new URL(route.request().url());
      if (pathname === '/__replay/api/v1/geocode') {
        const query = searchParams.get('text');
        data.queries.push(Object.fromEntries(searchParams));
        const json = query.includes('Oranien') ? addresses : query.includes('Stephansplatz') ? stops
          : query === 'Krems' ? [krems] : [];
        return route.fulfill({ json });
      }
      if (pathname === '/__replay/api/v5/plan') {
        data.plans.push(Object.fromEntries(searchParams));
        return route.fulfill(data.response);
      }
      if (pathname === '/__replay/v1/coverage') return route.fulfill({ json: { journeys: [] } });
      errors.push(pathname);
      await route.abort();
    });
    await use(data);
    expect(errors).toEqual([]);
  },
});

test.use({
  viewport: { width: 390, height: 844 },
  locale: 'de-AT', timezoneId: 'Europe/Vienna', contextOptions: { reducedMotion: 'reduce' },
});

test('pick an address and stop by keyboard, swap and verify submitted IDs', async ({ replay, page }) => {
  replay.response = { json: { itineraries: [] } };
  await page.goto(planner);
  const from = page.locator('#rp-from');
  const to = page.locator('#rp-to');
  await from.fill('Oranienstraße 25');
  await expect(page.locator('#rp-from-sugg [role=option]')).toBeVisible();
  await from.press('ArrowDown');
  await expect(from).toHaveAttribute('aria-activedescendant', 'rp-from-o0');
  await from.press('Enter');
  expect.soft(await from.inputValue()).toBe('Oranienstraße 25');
  await expect(from).toHaveAttribute('aria-expanded', 'false');
  expect.soft(await from.getAttribute('aria-activedescendant')).toBeNull();
  await expect(to).toBeFocused();
  await to.fill('Wien Stephansplatz');
  await expect(page.locator('#rp-to-sugg')).toBeVisible();
  await to.press('ArrowDown');
  await to.press('Enter');
  await expect(page.locator('#rp-out [role=status]')).toContainText('Keine Verbindung gefunden');
  const coords = addresses[0].lat + ',' + addresses[0].lon;
  expect(replay.plans[0]).toMatchObject({ fromPlace: coords, toPlace: stops[0].id });
  await page.locator('.rp-swap').click();
  await expect(from).toHaveValue(stops[0].name);
  expect.soft(await to.inputValue()).toBe('Oranienstraße 25');
  await search(page);
  await expect.poll(() => replay.plans[1]).toMatchObject({ fromPlace: stops[0].id, toPlace: coords });
});

test('up from an unselected list chooses the last option, Escape releases it', async ({ replay, page }) => {
  await page.goto(planner);
  const to = page.locator('#rp-to');
  await to.fill('Stephansplatz');
  await expect(page.locator('#rp-to-sugg [role=option]')).toHaveCount(3);
  await to.press('ArrowUp');
  await expect.soft(page.locator('#rp-to-sugg [aria-selected=true] b')).toHaveText('City Stephansplatz');
  await to.press('Escape');
  await expect(page.locator('#rp-to-sugg')).toBeHidden();
  expect.soft(await to.getAttribute('aria-activedescendant')).toBeNull();
  expect(replay.plans).toHaveLength(0);
});

test('times use the device zone for input and station zones for the overnight itinerary', async ({ replay, page }) => {
  await page.goto(planner + '?lang=en');
  await page.locator('#rp-from').fill('Krems');
  await page.locator('#rp-to').fill('Wien Stephansplatz');
  await page.locator('#rp-mode').selectOption('dep');
  await page.locator('#rp-date').fill('2026-10-06');
  await page.locator('#rp-time').fill('22:49');
  await search(page);
  await expect(page.locator('.rp-times')).toContainText('22:49 – 00:19');
  await expect.soft(page.locator('.rp-times')).toContainText('+1');
  await expect(page.locator('.rp-change')).toContainText('5 min to spare');
  expect(replay.queries.every(q => q.language === 'en')).toBeTruthy();
  expect(replay.plans[0].time).toBe('2026-10-06T20:49:00.000Z');
  expect(replay.plans[0].arriveBy).toBeUndefined();
  await page.locator('#rp-mode').selectOption('arr');
  await page.locator('#rp-date').fill('2026-10-07');
  await page.locator('#rp-time').fill('00:19');
  await search(page);
  await expect.poll(() => replay.plans[1]).toMatchObject({ time: '2026-10-06T22:19:00.000Z', arriveBy: 'true' });
});

test.describe('another device timezone', () => {
  test.use({ timezoneId: 'America/New_York' });
  test('station times are independent of the browser clock', async ({ replay, page }) => {
    await page.clock.setFixedTime(new Date('2026-10-06T20:49:00Z'));
    await page.goto(link);
    await expect(page.locator('#rp-time')).toHaveValue('16:49');
    await expect(page.locator('.rp-times')).toContainText('22:49 – 00:19');
    expect(replay.plans[0].time).toBe('2026-10-06T20:49:00.000Z');
  });
});

test('a late train changing platform, a missed connection and a cancelled subway', async ({ replay, page }) => {
  const [, train, , subway] = replay.response.json.itineraries[0].legs;
  // Overlay disruption events on the recorded timetable.
  Object.assign(train, { realTime: true, startTime: '2026-10-06T20:59:00Z', endTime: '2026-10-06T22:00:00Z' });
  train.from.track = '7';
  subway.cancelled = true;
  await page.goto(link);
  const ride = page.locator('.rp-step').filter({ hasText: 'Krems Bahnhof' });
  await expect(ride.locator('.rp-late')).toHaveText('+7');
  await expect(ride.locator('.rp-plat.moved')).toContainText('Gleis 7');
  await expect(ride.locator('.rp-plat.moved s')).toHaveText('2');
  await expect(page.locator('.rp-change.bad')).toContainText('Geht sich nicht aus');
  await expect(page.locator('.rp-alert')).toHaveText('Fällt aus');
  await expect(page.locator('.rp-sketch svg')).toBeVisible();
});

for (const status of [429, 500]) {
  test('HTTP ' + status + ' allows a retry without losing the search', async ({ replay, page }) => {
    const success = replay.response;
    replay.response = { status, json: { error: 'unavailable' } };
    await page.goto(link);
    await expect(page.locator('#rp-out [role=status]')).toContainText('Die Suche hat nicht geklappt');
    replay.response = success;
    await page.locator('[data-retry]').click();
    await expect(page.locator('.rp-head')).toContainText('Krems → Wien Stephansplatz');
    expect(replay.plans).toHaveLength(2);
    expect(replay.plans[1].fromPlace).toBe(replay.plans[0].fromPlace);
    expect(replay.plans[1].toPlace).toBe(replay.plans[0].toPlace);
  });
}

test('a slow first lookup cannot replace the next search', async ({ replay, page }) => {
  let release, done;
  const gate = new Promise(resolve => { release = resolve; });
  const finished = new Promise(resolve => { done = resolve; });
  await page.route(url => url.pathname === '/__replay/api/v1/geocode' && url.searchParams.get('text') === 'Slow', async route => {
    await gate;
    try {
      await route.fulfill({ json: addresses });
    } catch (error) {
      // The superseded request may already have been cancelled in the browser.
      if (!route.request().failure()) throw error;
    } finally { done(); }
  });
  const pending = page.waitForRequest(r => new URL(r.url()).searchParams.get('text') === 'Slow');
  try {
    await page.goto(link.replace('Krems', 'Slow'));
    await pending;
    await expect(page.locator('#rp-out [aria-busy=true]')).toBeVisible();
    await page.locator('#rp-from').fill('Krems');
    await search(page);
    await expect(page.locator('.rp-head')).toContainText('Krems → Wien Stephansplatz');
  } finally { release(); }
  await finished;
  await page.waitForLoadState('networkidle');
  await expect(page.locator('#rp-from')).toHaveValue('Krems');
  expect(replay.plans).toHaveLength(1);
});

test('share restores arrival date and time after a fresh navigation', async ({ replay, page }) => {
  await page.goto(link);
  await expect(page.locator('.rp-head')).toBeVisible();
  await page.locator('#rp-mode').selectOption('arr');
  await page.locator('#rp-date').fill('2026-10-07');
  await page.locator('#rp-time').fill('00:19');
  await search(page);
  await expect.poll(() => replay.plans.length).toBe(2);
  await page.locator('[data-share]').click();
  const shared = await page.evaluate(() => window.shared);
  expect(shared.title).toBe('Krems → Wien Stephansplatz');
  await page.goto(planner);
  await page.goto(shared.url);
  await expect(page.locator('.rp-head')).toHaveText(/Krems → Wien Stephansplatz/);
  await expect(page.locator('#rp-mode')).toHaveValue('arr');
  await expect(page.locator('#rp-date')).toHaveValue('2026-10-07');
  await expect(page.locator('#rp-time')).toHaveValue('00:19');
  expect(replay.plans[2]).toEqual(replay.plans[1]);
});

test('a shared instant survives the repeated hour when summer time ends', async ({ replay, page }) => {
  await page.goto(link + '&when=2026-10-25T01%3A05%3A00.000Z&arriveBy=true');
  await expect(page.locator('.rp-head')).toBeVisible();
  await expect(page.locator('#rp-time')).toHaveValue('02:05');
  expect(replay.plans[0]).toMatchObject({ time: '2026-10-25T01:05:00.000Z', arriveBy: 'true' });
  await page.locator('#rp-time').fill('06:01');
  await search(page);
  await expect.poll(() => replay.plans[1]?.time).toBe('2026-10-25T05:01:00.000Z');
});

test('back and forward restore the matching results and fields', async ({ replay, page }) => {
  await page.goto(link);
  await expect(page.locator('.rp-head')).toContainText('Krems → Wien Stephansplatz');
  await page.locator('.rp-swap').click();
  replay.response = { json: { itineraries: [] } };
  await search(page);
  await expect(page.locator('#rp-out [role=status]')).toContainText('Keine Verbindung gefunden');
  replay.response = { json: { itineraries: [night] } };
  await page.goBack();
  await expect(page.locator('#rp-from')).toHaveValue('Krems');
  await expect(page.locator('.rp-head')).toContainText('Krems → Wien Stephansplatz');
  replay.response = { json: { itineraries: [] } };
  await page.goForward();
  await expect(page.locator('#rp-from')).toHaveValue('Wien Stephansplatz');
  await expect(page.locator('#rp-out [role=status]')).toContainText('Keine Verbindung gefunden');
});

test('a jump inside the page keeps the search, Back after it still works', async ({ replay, page }) => {
  await page.goto(link);
  await expect(page.locator('.rp-head')).toBeVisible();
  await page.evaluate(() => { location.hash = 'rp-out'; });
  await page.goBack();
  await expect(page).toHaveURL(/from=Krems/);
  await expect(page.locator('.rp-head')).toContainText('Krems → Wien Stephansplatz');
  expect(replay.plans).toHaveLength(1);
});

test('a fixed trip on a page of its own shares the chosen arrival and keeps the address', async ({ replay, page }) => {
  await page.goto('/verbindungen/belgrad-bar/?when=2026-10-07T07:00:00.000Z&arriveBy=true');
  await expect(page.locator('.rp-head')).toBeVisible();
  expect(replay.plans[0]).toMatchObject({ time: '2026-10-07T07:00:00.000Z', arriveBy: 'true' });
  await page.locator('[data-share]').click();
  const shared = new URL((await page.evaluate(() => window.shared)).url);
  expect(shared.pathname).toBe('/verbindungen/belgrad-bar/');
  expect(Object.fromEntries(shared.searchParams)).toEqual({ when: '2026-10-07T07:00:00.000Z', arriveBy: 'true' });
});

test.describe('own location', () => {
  const here = { latitude: 48.20123, longitude: 16.36987 };
  test.use({ geolocation: here, permissions: ['geolocation'] });
  const secret = /48\.20|16\.36|Geheimgasse/;
  for (const home of ['/', '/en/']) test('from the home page ' + home + ' the position never enters an address', async ({ replay, page }) => {
    await page.route('**/__replay/api/v1/reverse-geocode?*', route => route.fulfill({ json: [{ type: 'ADDRESS', name: 'Geheimgasse 1' }] }));
    const urls = [];
    page.on('framenavigated', frame => urls.push(frame.url()));
    await page.goto(home);
    await page.locator('.ask-here').click();
    await expect(page.locator('.ask [name=from]')).toHaveValue(home === '/' ? 'Mein Standort' : 'My location');
    await page.locator('.ask [name=to]').fill('Wien Stephansplatz');
    await page.locator('.ask [name=to]').press('Enter');
    await expect(page).toHaveURL(/\/routenplaner\/\?/);
    await expect(page.locator('.rp-head')).toBeVisible();
    expect(replay.plans[0].fromPlace).toBe('48.20123,16.36987');
    expect(await page.evaluate(() => sessionStorage.getItem('publit-here'))).toBeNull();
    // also not as the destination, in the shared link or in the saved history state
    await page.locator('.rp-swap').click();
    await search(page);
    await expect.poll(() => replay.plans[1]?.toPlace).toBe('48.20123,16.36987');
    await expect(page.locator('.rp-head')).toBeVisible();
    await page.locator('[data-share]').click();
    const found = await page.evaluate(() => [location.href, JSON.stringify(history.state), window.shared.url]);
    for (const text of [...urls, ...found]) expect(decodeURIComponent(text)).not.toMatch(secret);
  });
});

// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
// Run against a real HTTP server: node tools/seo-browser.cjs
const assert = require('node:assert/strict');
const { chromium, firefox, webkit } = require('playwright');
const base = process.env.SEO_TEST_URL || 'http://127.0.0.1:8765';
(async () => {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({viewport: { width: 390, height: 844 }});
      const errors = [];
      page.on('pageerror', error => errors.push(String(error)));
      // The SEO checks must not depend on Transitous or analytics availability.
      await page.route('**/*', route => route.request().url().startsWith(base + '/') ? route.continue() : route.abort());
      for (const [path, lang] of [['/zh-hant/', 'zh-Hant'], ['/zh-hans/', 'zh-Hans'], ['/zh-hant/hallstatt/', 'zh-Hant'], ['/travel/kotor/', 'en'], ['/ja/', 'ja'], ['/hr/', 'hr']]) {
        const response = await page.goto(base + path);
        assert.equal(response.status(), 200, path);
        assert.equal(await page.locator('html').getAttribute('lang'), lang, path);
        assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), 'https://publit.eu' + path);
        assert(await page.locator('h1').isVisible(), path);
        const dialogLabels = { 'zh-Hant': '隱私權設定', 'zh-Hans': '隐私设置', hr: 'Postavke privatnosti', ja: 'プライバシー設定' };
        if (dialogLabels[lang]) {
          assert.equal(await page.locator('#publit-analytics-consent').getAttribute('aria-label'), dialogLabels[lang], path + ': consent language');
        }
        if (path === '/zh-hant/' || path === '/zh-hans/') {
          assert(await page.locator('#rp-from').isVisible());
          assert(await page.locator('#rp-to').isVisible());
          assert.equal(await page.locator('label[for=rp-from]').textContent(), lang === 'zh-Hant' ? '出發地' : '出发地');
        }
      }
      // Reproduce the New Year's Eve feed discrepancy using deterministic MOTIS fixtures.
      await page.route('https://api.transitous.org/**', async route => {
        const url = new URL(route.request().url());
        const stop = (name, lat, lon, id) => ({ name, lat, lon, id, stopId: id, type: 'STOP', tz: 'Europe/Vienna', track: '2' });
        const sp = stop('Wien Stephansplatz', 48.2081, 16.3716, 'at:49:1320:0:2');
        const hbf = stop('Wien Hauptbahnhof', 48.1852, 16.3764, 'hbf');
        const kagran = stop('Wien Kagran', 48.2431, 16.4346, 'kagran');
        const get = name => [sp, hbf, kagran].find(s => s.name === name);
        let body;
        if (url.pathname.endsWith('/geocode')) body = [get(url.searchParams.get('text'))].filter(Boolean);
        else {
          const time = url.searchParams.get('time'), from = url.searchParams.get('fromPlace') === sp.id ? sp : hbf;
          const to = url.searchParams.get('toPlace') === kagran.id ? kagran : hbf;
          const endTime = new Date(Date.parse(time) + 300000).toISOString();
          body = { itineraries: [{ startTime: time, endTime, duration: 300, transfers: 0, legs: [{
            mode: 'SUBWAY', routeShortName: 'U1', displayName: 'U1', agencyName: 'Wiener Linien',
            startTime: time, endTime, duration: 300, from, to, intermediateStops: from === hbf ? [{ ...sp, arrival: new Date(Date.parse(time) + 120000).toISOString() }] : [],
          }] }] };
        }
        await route.fulfill({ json: body, headers: { 'Access-Control-Allow-Origin': '*' } });
      });
      await page.goto(base + '/routenplaner/?lang=en');
      // Consent can be dismissed independently of routing.
      const reject = page.locator('#publit-analytics-consent button').last();
      if (await reject.isVisible()) await reject.click();
      await page.locator('#rp-mode').selectOption('dep');
      const setSearchTime = async iso => {
        const {date, time} = await page.evaluate(iso => {
          const d = new Date(iso), p = n => String(n).padStart(2, '0');
          return {date: `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`, time: `${p(d.getHours())}:${p(d.getMinutes())}`};
        }, iso);
        await page.locator('#rp-date').fill(date);
        await page.locator('#rp-time').fill(time);
      };
      await setSearchTime('2026-12-31T21:30:00+01:00');
      await page.locator('#rp-from').fill('Wien Stephansplatz');
      await page.locator('#rp-to').fill('Wien Hauptbahnhof');
      await page.locator('#rp-form button[type=submit]').click();
      await page.getByText('Affected boardings and alightings have been hidden.', { exact: false }).waitFor();
      assert.equal(await page.locator('.rp-it').count(), 0, 'closed station must not offer U1');
      assert(await page.locator('#rp-out a[href="https://www.wienerlinien.at/silvester-2026"]').isVisible());
      await page.goto(base + '/routenplaner/?lang=en');
      await page.locator('#rp-mode').selectOption('dep');
      await setSearchTime('2027-01-01T00:30:00+01:00');
      await page.locator('#rp-from').fill('Wien Hauptbahnhof');
      await page.locator('#rp-to').fill('Wien Kagran');
      await page.locator('#rp-form button[type=submit]').click();
      await page.locator('.rp-it').first().waitFor();
      assert.equal(await page.locator('.rp-it').count(), 1, 'unaffected overnight U1 still offered');
      assert.equal(await page.locator('#rp-out a[href="https://www.wienerlinien.at/silvester-2026"]').count(), 0);
      assert.deepEqual(errors, [], engine.name());
      console.log(engine.name() + ': 6 pages browser-tested');
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

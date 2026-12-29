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
      assert.deepEqual(errors, [], engine.name());
      console.log(engine.name() + ': 6 pages browser-tested');
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
// Run against a real HTTP server: node tools/seo-browser.cjs
// SEO_ENGINES=webkit (or a comma-separated list) limits the run, CI starts one job per engine.
const assert = require('node:assert/strict');
const playwright = require('playwright');
const engines = (process.env.SEO_ENGINES || 'chromium,firefox,webkit').split(',').map(name => playwright[name.trim()]);
const base = process.env.SEO_TEST_URL || 'http://127.0.0.1:8765';
(async () => {
  for (const engine of engines) {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({viewport: { width: 390, height: 844 }});
      const errors = [];
      page.on('pageerror', error => errors.push(page.url() + ': ' + String(error)));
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
      // The guide and the directory use the same search and planner contract.
      for (const entry of ['/en/airport-by-public-transport/', '/airports/']) {
        await page.goto(base + entry);
        const input = page.locator('#airport-query');
        const result = page.locator('#airport-results article').first();
        const consent = page.locator('#publit-analytics-consent button').last();
        if (await consent.isVisible()) await consent.click();
        await input.fill('vie');
        assert.match(await result.locator('h3').innerText(), /^VIE ·/);
        const links = result.locator('a');
        const from = await links.nth(0).getAttribute('href');
        const to = await links.nth(1).getAttribute('href');
        assert.equal(decodeURIComponent(from), '/routenplaner/#q=Flughafen Wien to Wien Hauptbahnhof');
        assert.equal(decodeURIComponent(to), '/routenplaner/#q=Wien Hauptbahnhof to Flughafen Wien');
        assert.equal(await links.nth(2).getAttribute('href'), '/airports/vienna/');
        await input.fill('JTR');
        assert.match(await result.locator('h3').innerText(), /^JTR ·/);
        assert.equal(await links.count(), 2);
        await input.fill('LEU');
        assert.match(decodeURIComponent(await links.first().getAttribute('href')), /Pirineus la Seu .* to La Seu/);
        await input.fill('not-an-airport-12345');
        assert.equal(await page.locator('#airport-results article').count(), 0);
        await input.fill('ZURICH');
        assert.match(await result.locator('h3').innerText(), /ZRH/);
        await input.fill('VIE');
        await links.nth(entry === '/airports/' ? 1 : 0).click();
        await page.waitForURL('**/routenplaner/#q=*');
        const pair = ['Flughafen Wien', 'Wien Hauptbahnhof'];
        if (entry === '/airports/') pair.reverse();
        assert.equal(await page.locator('#rp-from').inputValue(), pair[0]);
        assert.equal(await page.locator('#rp-to').inputValue(), pair[1]);
      }
      // account.js only activates on the production origin. Serve local files
      // there, with synthetic bridge events and no real session or network.
      await page.route('https://publit.eu/**', async route => {
        const url = new URL(route.request().url());
        const response = await page.request.get(base + url.pathname + url.search);
        await route.fulfill({response});
      });
      await page.goto('https://publit.eu/en/');
      await page.evaluate(() => document.fonts.ready);
      for (const width of [320,390,901,1280]) {
        await page.setViewportSize({width,height:844});
        await page.waitForFunction(w => innerWidth === w, width);
        const wishes = page.locator('.top nav > a[data-t="navWishes"]');
        assert(await wishes.isVisible());
        assert.equal(new URL(await wishes.getAttribute('href'),page.url()).pathname, '/wuensche/');
        assert(await page.locator('.top nav').evaluate(nav => nav.getBoundingClientRect().right <= innerWidth));
      }
      const account = page.locator('.nav-tickets');
      const label = account.locator('.tk-label');
      const x = await label.evaluate(el => el.getBoundingClientRect().left);
      for (const signedIn of [false, true, false]) {
        await page.evaluate(state => window.dispatchEvent(new MessageEvent('message', {
          origin: 'https://tickets.publit.eu',
          data: {type: 'publit-tickets', signedIn: state, name: 'Test', tickets: state ? 2 : 0}
        })), signedIn);
        assert.equal(await label.textContent(), 'Account');
        assert.equal(await label.evaluate(el => el.getBoundingClientRect().left), x);
        assert.equal(await account.getAttribute('href'), 'https://tickets.publit.eu/#/' + (signedIn ? 'konto' : 'anmelden'));
        assert.equal(await account.locator('.tk-count').isVisible(), signedIn);
      }
      await page.goto('about:blank');
      await page.unroute('https://publit.eu/**');
      // Every language is reachable from a native menu at phone and desktop widths.
      for (const width of [390, 1280]) {
        await page.setViewportSize({width, height: 844});
        for (const [path, lang] of [['/sl/', 'sl'], ['/airports/london-heathrow/', 'en'], ['/zh-hant/airports/', 'zh-Hant'], ['/entdecken/', 'de']]) {
          const response = await page.goto(base + path);
          assert.equal(response.status(), 200, path);
          assert.equal(await page.locator('html').getAttribute('lang'), lang, path);
          const consent = page.locator('#publit-analytics-consent button').last();
          if (await consent.isVisible()) await consent.click();
          const selector = page.locator('.language-menu > summary');
          assert(await selector.isVisible(), path + ': language selector');
          await selector.click();
          const links = page.locator('.language-menu .language-links a');
          assert.equal(await links.count(), 16, path + ': all editions');
          assert(await links.filter({hasText:'繁體中文'}).isVisible());
          await selector.click();
          if (path === '/entdecken/') {
            const input = page.locator('#directory-search');
            await input.fill('Heathrow');
            assert(await page.locator('[data-directory-link][href="/flughaefen/london-heathrow/"]').isVisible());
            assert(!(await page.locator('[data-directory-link][href="/flughaefen/paris-charles-de-gaulle/"]').isVisible()));
          }
        }
      }
      await page.setViewportSize({width:390,height:844});
      // A language preference must not turn a German URL into a duplicate of its English twin.
      for (const [de, en] of [['/ueber/', '/en/about/'], ['/partner/', '/en/partner/'], ['/klimaticket-deutschlandticket/', '/en/klimaticket-deutschlandticket-app/']]) {
        await page.goto(base + de);
        assert.equal(await page.locator('html').getAttribute('lang'), 'de');
        assert.equal(await page.locator('.language-links a[lang="en"]').getAttribute('href'), en);
        await page.goto(base + en);
        assert.equal(await page.locator('html').getAttribute('lang'), 'en');
        assert.equal(await page.locator('.language-links a[lang="de"]').getAttribute('href'), de);
      }
      await page.goto(base + '/ueber/?lang=en');
      await page.waitForURL(base + '/en/about/');
      // Reproduce the New Year's Eve feed discrepancy using deterministic MOTIS fixtures.
      await page.route('https://api.transitous.org/**', async route => {
        const url = new URL(route.request().url());
        const stop = (name, lat, lon, id) => ({ name, lat, lon, id, stopId: id, type: 'STOP', tz: 'Europe/Vienna', track: '2' });
        const sp = stop('Wien Stephansplatz', 48.2081, 16.3716, 'at:49:1320:0:2');
        const hbf = stop('Wien Hauptbahnhof', 48.1852, 16.3764, 'hbf');
        const kagran = stop('Wien Kagran', 48.2431, 16.4346, 'kagran');
        const karlsplatz = stop('Wien Karlsplatz', 48.2015, 16.3689, 'karlsplatz');
        const get = name => [sp, hbf, kagran, karlsplatz].find(s => s.name === name);
        let body;
        if (url.pathname.endsWith('/geocode')) body = [get(url.searchParams.get('text'))].filter(Boolean);
        else {
          const time = url.searchParams.get('time'), from = [sp, hbf, karlsplatz].find(s => s.id === url.searchParams.get('fromPlace'));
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
      // Holiday timetables are part of the existing city pages, with a working return to the planner.
      for (const [guide, city] of [['/ratgeber/', '/oeffis/oesterreich/wien/'], ['/en/guides/', '/public-transport/austria/vienna/']]) {
        await page.goto(base + guide);
        await page.locator(`main a[href$="${city}#feiertage"]`).click();
        await page.waitForURL(base + city + '#feiertage');
        const holiday = page.locator('#feiertage');
        assert(await holiday.locator('time[datetime]').isVisible());
        await holiday.locator('summary').click();
        assert(await holiday.locator('a[href*="wienerlinien.at/silvester-"]').isVisible());
        await holiday.locator('a[href="#rp-form"]').click();
        await page.locator('#rp-mode').selectOption('dep');
        await setSearchTime('2027-01-06T01:00:00+01:00');
        const request = page.waitForRequest(r => r.url().includes('/api/v5/plan?'));
        await page.locator('.rp-ex button').filter({hasText: 'Wien Karlsplatz'}).click();
        const params = new URL((await request).url()).searchParams;
        assert.equal(params.get('time'), '2027-01-06T00:00:00.000Z');
        assert.equal(params.get('fromPlace'), 'karlsplatz');
        assert.equal(params.get('toPlace'), 'hbf');
        await page.locator('.rp-it').first().waitFor();
      }
      for (const locale of 'ja ko zh-hant zh-hans fr es it pt-br hr sl bs sr bg ro'.split(' ')) {
        await page.setViewportSize({width: 390, height: 844});
        await page.goto(base + '/' + locale + '/');
        const hero = page.locator('.signhead .photo img');
        assert(await hero.isVisible(), locale + ': mobile hero');
        await hero.evaluate(img => img.decode());
        assert.equal(await page.locator('.trip .stop').count(), 6, locale);
        await page.setViewportSize({width: 1280, height: 900});
        // The mobile layout expands every stop. Wait for the media-query
        // change to collapse Plan on desktop before clicking to open it.
        await page.locator('#plan button[aria-expanded="false"]').click();
        assert.equal(await page.locator('#plan button').getAttribute('aria-expanded'), 'true', locale);
        const screen = page.locator('#plan .phone img:not(.dark)').first();
        assert(await screen.isVisible(), locale + ': desktop route preview');
        await screen.scrollIntoViewIfNeeded();
        await page.waitForFunction(img => img.complete && img.naturalWidth > 0,
          await screen.elementHandle(), {timeout: 10000});
        await screen.evaluate(img => img.decode());
      }
      // Same actions in the sign, the English version and a translated landing page.
      await page.setViewportSize({width: 1280, height: 900});
      for (const [path, selector] of [['/', '.apps .key'], ['/en/', '.apps .key'], ['/ja/', 'main .cta .key']]) {
        await page.emulateMedia({reducedMotion: 'no-preference'});
        await page.goto(base + path);
        const consent = page.locator('#publit-analytics-consent button').last();
        if (await consent.isVisible()) await consent.click();
        const key = page.locator(selector).first();
        const href = await key.getAttribute('href');
        assert(href);
        await page.evaluate(() => document.fonts.ready);
        const box = () => key.evaluate(el => [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight]);
        const before = await box();
        assert(before[3] >= 48);
        await key.focus();
        assert(await key.evaluate(el => el === document.activeElement));
        const hover = await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches);
        if (hover) {
          await key.hover({position: {x: 12, y: 12}});
          await page.waitForFunction(sel => document.querySelector(sel).classList.contains('tracking'), selector);
          assert(await key.evaluate(el => Math.abs(parseFloat(el.style.getPropertyValue('--pull-x'))) <= 3));
          assert.deepEqual(await box(), before, path + ': hover must keep the layout stable');
          await page.mouse.move(1, 1);
          assert.equal(await key.evaluate(el => el.classList.contains('tracking')), false);
          await key.hover();
          await page.waitForFunction(sel => document.querySelector(sel).classList.contains('tracking'), selector);
        }
        await page.emulateMedia({reducedMotion: 'reduce'});
        await page.waitForFunction(() => !document.querySelector('.key.tracking'));
        await key.hover({position: {x: 10, y: 10}});
        assert.equal(await key.evaluate(el => getComputedStyle(el).translate), 'none');
        assert.equal(await key.getAttribute('href'), href);
        assert.deepEqual(await box(), before);
      }
      // A touch or pen should never trigger mouse feedback, even on a hybrid laptop.
      await page.emulateMedia({reducedMotion: 'no-preference'});
      for (const width of [320, 390]) {
        await page.setViewportSize({width, height: 844});
        await page.goto(base + '/');
        const submit = page.locator('.ask > .key').first();
        assert(await submit.isVisible());
        for (const pointerType of ['touch', 'pen']) {
          await submit.dispatchEvent('pointermove', {pointerType, clientX: 10, clientY: 10});
          await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
          assert.equal(await submit.evaluate(el => el.classList.contains('tracking')), false);
        }
      }
      assert.deepEqual(errors, [], engine.name());
      console.log(engine.name() + ': international pages, airport guides, directory and language menu browser-tested');
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

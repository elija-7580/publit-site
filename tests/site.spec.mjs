// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich

import { test, expect } from '@playwright/test';
import { createRequire } from 'node:module';
import { pages, sample } from './pages.mjs';
import { watch } from './network.mjs';

const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const selected = process.env.FULL_SITE === '1' ? pages : sample;
const widths = [320, 390, 768, 1280, 1920];
const viewport = width => ({ width, height: width === 320 ? 568 : width <= 390 ? 844 : 960 });
const inline = new Set(['planner', 'coverage', 'product', 'legal', 'wishes', 'download', 'handoff', 'kiosk']);

async function audit(page, issues, state) {
  if (!await page.evaluate(() => !!window.axe)) await page.addScriptTag({ path: axe });
  const errors = await page.evaluate(async () => {
    const { violations } = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      resultTypes: ['violations']
    });
    return violations.map(v => v.id + ' (' + v.nodes.length + ') ' + v.nodes[0].target.join(' ') +
      ' ' + v.nodes[0].failureSummary.replace(/\s+/g, ' '));
  });
  for (const error of errors) issues.push(state + ' axe ' + error);
}

async function layout(page, issues, width, scheme, lang) {
  await page.setViewportSize(viewport(width));
  if (scheme !== 'no-JS') {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
  }
  const result = await page.evaluate(() => {
    const root = document.documentElement;
    const extra = root.scrollWidth - root.clientWidth;
    const overflowing = extra > 0 ? [...document.body.querySelectorAll('*')].filter(el =>
      el.getBoundingClientRect().right > root.clientWidth + 1
    ).slice(0, 4).map(el => el.tagName + '.' + el.className).join(', ') : '';
    return { extra, overflowing, lang: root.lang.toLowerCase(), text: document.body.innerText.trim().length };
  });
  const state = width + ' ' + scheme;
  if (result.extra > 0) issues.push(state + ' overflow +' + result.extra + 'px ' + result.overflowing);
  if (!result.text) issues.push(state + ' blank');
  if (result.lang !== lang) issues.push(state + ' expected ' + lang + ', got ' + result.lang);
}

function check(path, issues) {
  const unique = [...new Set(issues)];
  if (unique.length) console.log('FINDING', path, JSON.stringify(unique));
  expect(unique, path).toEqual([]);
}

// Each colour starts from a cold navigation. Sweep the responsive breakpoints
// within that document, also exercising resize handlers. Audit mobile and desktop.
for (const item of selected) {
  const langs = inline.has(item.type) || item.embeddedEnglish ? ['de', 'en'] : [item.lang];
  for (const lang of langs) test.describe(item.type + ' ' + item.path + ' ' + lang, () => {
    test.use({ locale: lang === 'de' ? 'de-AT' : lang === 'en' ? 'en-GB' : lang });
    const path = item.type === 'kiosk' ? item.path + '?lang=' + lang
      : item.type === 'handoff' ? item.path + '#plan?from=Krems&to=Wien' : item.path;
    test('layout, assets and WCAG 2.2 AA', async ({ context, page, baseURL }) => {
      const { issues, finish } = await watch(context, page, baseURL);
      for (const colorScheme of ['light', 'dark']) {
        const sizes = colorScheme === 'light' ? widths : [...widths].reverse();
        // A live preference change starts fetching the other screenshots. Do not
        // abort those requests with the cold navigation under test.
        if (colorScheme === 'dark') await page.goto('about:blank');
        await page.emulateMedia({ colorScheme });
        await page.setViewportSize(viewport(sizes[0]));
        await page.goto(path);
        if (item.type === 'handoff') {
          await expect(page.locator('#open')).toHaveAttribute('href', 'publit://plan?from=Krems&to=Wien');
          await expect(page.locator('#maps a').first()).toHaveAttribute('href', '/routenplaner/?to=Wien&from=Krems');
        }
        if (['line', 'route'].includes(item.type)) {
          await expect(page.locator('#rp-out [role=status]')).toContainText(
            lang === 'de' ? 'Keine Verbindung gefunden' : 'No connection found');
        }
        for (const width of sizes) {
          await layout(page, issues, width, colorScheme, lang);
          if ((colorScheme === 'light' && width === 390) || (colorScheme === 'dark' && width === 1280))
            await audit(page, issues, colorScheme + ' ' + width);
        }
        // Exercise lazy assets, including below the fold. A loaded but undecodable file is a failure too.
        const broken = await page.evaluate(async () => {
          const images = [...document.images].filter(img => img.src || img.srcset);
          return (await Promise.all(images.map(async img => {
            img.loading = 'eager';
            try { await img.decode(); } catch { return img.currentSrc || img.src; }
          }))).filter(Boolean);
        });
        issues.push(...broken.map(url => 'image ' + url));
      }
      check(path, await finish());
    });

    test.describe('motion', () => {
      test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: viewport(390) });
      test('reduced motion on first paint', async ({ context, page, baseURL }) => {
        const { issues, finish } = await watch(context, page, baseURL);
        await page.goto(path);
        expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
        await layout(page, issues, 390, 'reduce', lang);
        const running = await page.evaluate(() => document.getAnimations().filter(a =>
          a.playState === 'running' && a.effect.getComputedTiming().activeDuration > 100 &&
          // A colour-only change (e.g. sticky header border) has no movement.
          !a.transitionProperty?.endsWith('color')
        ).map(a => (a.animationName || a.transitionProperty || 'animation') + ' on ' +
          (a.effect.target.id || a.effect.target.className || a.effect.target.tagName)));
        if (running.length) issues.push('motion ' + running.join(', '));
        check(path, await finish());
      });
    });
  });
  test.describe(item.type + ' ' + item.path, () => {
    test.describe.configure({ timeout: 10_000 });
    test.use({ javaScriptEnabled: false, viewport: viewport(320) });
    test('usable document without JavaScript', async ({ context, page, baseURL }) => {
      const { issues, finish } = await watch(context, page, baseURL);
      await page.goto(item.path);
      await layout(page, issues, 320, 'no-JS', item.lang);
      if (await page.locator('#rp-form').count())
        await expect(page.locator('#rp-out .rp-msg')).toContainText('JavaScript');
      const summary = page.locator('.mnav > summary');
      if (await summary.isVisible()) {
        await summary.press('Enter');
        await expect(page.locator('.mnav-sheet a').first()).toBeVisible();
      }
      check(item.path, await finish());
    });
  });
}

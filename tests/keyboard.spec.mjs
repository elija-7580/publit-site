// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich

import { test as base, expect } from '@playwright/test';
import { watch } from './network.mjs';
import { createRequire } from 'node:module';

const test = base.extend({
  network: [async ({ context, page, baseURL }, use) => {
    const issues = await watch(context, page, baseURL);
    await context.addInitScript(() => localStorage.setItem('publit-site-analytics-consent', 'declined'));
    await use();
    expect(issues).toEqual([]);
  }, { auto: true }]
});

async function tabTo(page, selector) {
  const target = page.locator(selector).first();
  await expect(target).toBeVisible();
  for (let i = 0; i <= 25; i++) {
    if (i) await page.keyboard.press('Tab');
    if (await target.evaluate(el => el === document.activeElement)) {
      await visibleFocus(target);
      return;
    }
  }
  throw Error('Cannot tab to ' + selector);
}

async function visibleFocus(locator) {
  await expect(locator).toBeFocused();
  await expect(locator).toBeInViewport();
  await expect.poll(() => locator.evaluate(el => {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return el.matches(':focus-visible') && el.contains(hit) &&
      ((parseFloat(s.outlineWidth) >= 1 && s.outlineStyle !== 'none' && s.outlineColor !== 'rgba(0, 0, 0, 0)') ||
       s.textDecorationLine.includes('underline') || s.boxShadow !== 'none' ||
       (el.parentElement.classList.contains('m-search') &&
        getComputedStyle(el.parentElement).boxShadow.split(/,(?![^(]*\))/).some(shadow =>
          shadow.includes('inset') && shadow.includes('0px 0px 0px 2px'))));
  })).toBe(true);
}

for (const lang of ['de', 'en']) test.describe(lang + ' keyboard', () => {
  test.use({ locale: lang === 'de' ? 'de-AT' : 'en-GB', viewport: { width: 390, height: 844 } });
  const home = lang === 'de' ? '/' : '/en/';
  test('skip link and home search fields', async ({ page }) => {
    await page.goto(home);
    await tabTo(page, '.skip');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
    await page.keyboard.press('Tab');
    await expect(page.locator('main :focus')).toHaveCount(1);
    await tabTo(page, '.ask [name=from]');
    await page.keyboard.type('Krems');
    await tabTo(page, '.ask [name=to]');
    await page.keyboard.type('Wien');
    // Inspect the native form submission without contacting the router.
    await page.waitForLoadState('networkidle');
    await page.route('**/routenplaner/?*', route => route.fulfill({ contentType: 'text/html', body: 'OK' }));
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/routenplaner\/\?/);
    const params = new URL(page.url()).searchParams;
    expect(Object.fromEntries(params)).toMatchObject({ from: 'Krems', to: 'Wien' });
    if (lang === 'en') expect(params.get('lang')).toBe('en');
  });

  for (const width of [320, 768, 1280]) test('menu ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 740 });
    await page.goto(home);
    if (width <= 900) {
      await tabTo(page, '.mnav summary');
      await page.keyboard.press('Enter');
      await expect(page.locator('.mnav')).toHaveAttribute('open', '');
      await page.keyboard.press('Tab');
      // Firefox includes the scrollable container itself at 320 × 568.
      const sheet = page.locator('.mnav-sheet');
      if (await sheet.evaluate(el => el === document.activeElement)) await page.keyboard.press('Tab');
      await visibleFocus(page.locator('.mnav-sheet a').first());
      // At 320 × 568 the last entry starts below the sheet's fold.
      await tabTo(page, '.mnav-cta');
      const count = await page.locator('.mnav-sheet a').count();
      for (let i = 0; i < count; i++) await page.keyboard.press('Shift+Tab');
      if (await sheet.evaluate(el => el === document.activeElement)) await page.keyboard.press('Shift+Tab');
      await visibleFocus(page.locator('.mnav summary'));
      await page.keyboard.press('Space');
      await expect(page.locator('.mnav-sheet')).toBeHidden();
      await page.keyboard.press('Enter');
      await tabTo(page, '.mnav-sheet [data-t=navRoute]');
    } else await tabTo(page, '.top nav > [data-t=navRoute]');
    // Let lazy screenshots finish before deliberately replacing the document.
    await page.waitForLoadState('networkidle');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/routenplaner\//);
  });

  test('search the coverage map and open a country', async ({ page }) => {
    await page.goto('/abdeckung/');
    await expect(page.locator('#m')).toHaveClass(/cellson/);
    const input = page.locator('#q');
    const list = page.locator('#qres');
    const selected = list.getByRole('option', { selected: true });
    const closed = async () => {
      await expect(list).toBeHidden();
      await expect(input).toHaveAttribute('aria-expanded', 'false');
      await expect(input).not.toHaveAttribute('aria-activedescendant');
    };
    await tabTo(page, '#q');
    await expect(input).toHaveRole('combobox');
    await expect(input).toHaveAttribute('aria-controls', 'qres');
    await page.keyboard.type('Au');
    await expect(input).toHaveAttribute('aria-expanded', 'true');
    await expect(list).toHaveAccessibleName(await input.getAttribute('aria-label'));
    await expect(selected).toHaveAttribute('id', 'qres-0');
    await page.keyboard.press('ArrowDown');
    await expect(input).toHaveAttribute('aria-activedescendant', 'qres-1');
    await expect(selected).toHaveAttribute('id', 'qres-1');
    await page.keyboard.press('ArrowUp');
    await expect(selected).toHaveAttribute('id', 'qres-0');
    await expect(input).toHaveAttribute('aria-activedescendant', 'qres-0');

    await page.addScriptTag({ path: createRequire(import.meta.url).resolve('axe-core/axe.min.js') });
    const violations = await page.locator('.m-search').evaluate(async el => {
      const result = await window.axe.run(el, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
        resultTypes: ['violations']
      });
      return result.violations.map(v => [v.id, v.nodes[0].target, v.nodes[0].failureSummary]);
    });
    expect(violations).toEqual([]);

    await page.keyboard.press('Tab');
    await closed();
    await expect(input).not.toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await visibleFocus(input);
    await expect(input).toHaveValue('Au');
    await expect(selected).toBeVisible();
    await page.keyboard.press('Escape');
    await closed();
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('');
    await page.keyboard.press('Enter');
    await expect(page.locator('#back')).toBeHidden();
    await page.keyboard.type('Austria');
    await expect(selected).toContainText(lang === 'de' ? 'Österreich' : 'Austria');
    await page.keyboard.press('Enter');
    await closed();
    await expect(page).toHaveURL(/#at$/);
  });

  test('scroll the example feed using the keyboard', async ({ page }) => {
    await page.goto('/staedte/');
    await tabTo(page, 'pre');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => page.locator('pre').evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  });

  test('the wish board exposes the active sort to the keyboard', async ({ page }) => {
    await page.goto('/wuensche/');
    const top = page.locator('[data-sort=top]');
    const recent = page.locator('[data-sort=new]');
    await expect(top).toHaveAttribute('aria-pressed', 'true');
    await tabTo(page, '[data-sort=new]');
    await page.keyboard.press('Enter');
    await expect(recent).toHaveAttribute('aria-pressed', 'true');
    await expect(top).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Shift+Tab');
    await visibleFocus(top);
    await page.keyboard.press('Space');
    await expect(top).toHaveAttribute('aria-pressed', 'true');
    await expect(recent).toHaveAttribute('aria-pressed', 'false');
  });

  test('filter wiki and follow a matching result', async ({ page }) => {
    await page.goto(home + 'wiki/');
    const results = page.locator('.wk-topic:visible h2 a');
    const title = await results.first().innerText();
    const target = await results.first().evaluate(el => el.href);
    await tabTo(page, '.wk-search');
    await page.keyboard.type('zxq999');
    await expect(page.locator('.wk-none')).toBeVisible();
    await expect(results).toHaveCount(0);
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.insertText(title);
    await expect(results.first()).toHaveText(title);
    await page.keyboard.press('Tab');
    await visibleFocus(results.first());
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(target);
  });
});

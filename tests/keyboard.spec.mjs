// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich

import { test, expect } from '@playwright/test';
import { offline } from './network.mjs';

async function tabTo(page, selector) {
  const target = page.locator(selector).first();
  await expect(target).toBeVisible();
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab');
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
       s.textDecorationLine.includes('underline') || s.boxShadow !== 'none');
  })).toBe(true);
}

for (const lang of ['de', 'en']) test.describe(lang + ' keyboard', () => {
  test.use({ locale: lang === 'de' ? 'de-AT' : 'en-GB', viewport: { width: 390, height: 844 } });
  const home = lang === 'de' ? '/' : '/en/';
  test.beforeEach(async ({ context, baseURL }) => {
    await offline(context, baseURL);
    await context.addInitScript(() => localStorage.setItem('publit-site-analytics-consent', 'declined'));
  });

  test('skip link and home search fields', async ({ page }) => {
    await page.goto(home);
    await tabTo(page, '.skip');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
    await tabTo(page, '.ask [name=from]');
    await page.keyboard.type('Krems');
    await tabTo(page, '.ask [name=to]');
    await page.keyboard.type('Wien');
    // Inspect the native form submission without contacting the router.
    await page.route('**/routenplaner/?*', route => route.fulfill({ contentType: 'text/html', body: 'OK' }));
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/routenplaner\/\?/);
    expect(Object.fromEntries(new URL(page.url()).searchParams)).toMatchObject({ from: 'Krems', to: 'Wien' });
  });

  for (const width of [320, 768, 1280]) test('menu ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.goto(home);
    if (width < 900) {
      await tabTo(page, '.mnav summary');
      await page.keyboard.press('Enter');
      await expect(page.locator('.mnav')).toHaveAttribute('open', '');
      await page.keyboard.press('Tab');
      await visibleFocus(page.locator('.mnav-sheet a').first());
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Space');
      await expect(page.locator('.mnav-sheet')).toBeHidden();
      await page.keyboard.press('Enter');
      await tabTo(page, '.mnav-sheet [data-t=navRoute]');
    } else await tabTo(page, '.top nav > [data-t=navRoute]');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/routenplaner\//);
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

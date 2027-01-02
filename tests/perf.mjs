// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich

// node tests/perf.mjs. Optionally compare the same paths in a BASELINE_DIR checkout.
// This is a reproducible lab interaction, not the 75th percentile of visitor sessions.
import { appendFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, devices } from '@playwright/test';
import { pages } from './pages.mjs';
import { serve } from './server.mjs';
import { offline } from './network.mjs';

const limits = { lcp: 2500, cls: 0.1, inp: 200 };
const exceeds = result => Object.keys(limits).filter(key => result[key] > limits[key]);

function observe() {
  const values = window.lab = { cls: null, lcp: null, inp: null };
  performance.setResourceTimingBufferSize(5000);
  function listen(type, handle) {
    if (!PerformanceObserver.supportedEntryTypes.includes(type)) throw Error('Unsupported ' + type);
    const observer = new PerformanceObserver(list => list.getEntries().forEach(handle));
    observer.observe({ type, buffered: true, durationThreshold: 16 });
  }

  const target = node => node && (node.id ? '#' + node.id : node.nodeName);
  listen('largest-contentful-paint', entry => {
    values.lcp = entry.startTime;
    values.element = entry.url || target(entry.element);
  });
  // Largest five-second window with gaps below one second, ignoring recent inputs.
  let start = 0, last = 0, sum = 0;
  listen('layout-shift', entry => {
    if (entry.hadRecentInput) return;
    if (!sum || entry.startTime - last >= 1000 || entry.startTime - start >= 5000) {
      start = entry.startTime;
      sum = 0;
    }
    last = entry.startTime;
    sum += entry.value;
    if (sum > values.cls) {
      values.cls = sum;
      values.shifted = entry.sources.map(source => target(source.node));
    }
  });
  values.cls = 0; // Reached only if the browser supports the observer.
  // For fewer than 50 interactions INP is the slowest interaction. Include
  // first-input even for a response below Event Timing's 16 ms reporting floor.
  const input = entry => {
    if (values.inp === null || entry.duration > values.inp) {
      values.inp = entry.duration;
      values.slowest = [entry.name, target(entry.target)];
    }
  };
  listen('first-input', input);
  listen('event', entry => { if (entry.interactionId) input(entry); });
}

async function measure(browser, origin, item) {
  const context = await browser.newContext({
    ...devices['Pixel 5'], viewport: { width: 390, height: 844 },
    locale: item.lang, serviceWorkers: 'block',
  });
  try {
    const unexpected = await offline(context, origin);
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 93750,
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.addInitScript(observe);
    const response = await page.goto(origin + item.path, { waitUntil: 'networkidle', timeout: 30000 });
    if (!response?.ok()) throw Error('HTTP ' + response?.status());
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.waitForFunction(() => window.lab.lcp > 0);
    const weight = await page.evaluate(() => {
      const entries = ['navigation', 'resource'].flatMap(type => performance.getEntriesByType(type))
        .filter(entry => new URL(entry.name).origin === location.origin);
      const biggest = entries.sort((a, b) => b.encodedBodySize - a.encodedBodySize)[0];
      return {
        bytes: entries.reduce((total, entry) => total + entry.encodedBodySize, 0),
        heaviest: [new URL(biggest.name).pathname, biggest.encodedBodySize],
      };
    });
    if (!(weight.bytes > 0)) throw Error('No resource sizes recorded');

    const decline = page.locator('.pc-consent-actions .pc-consent-secondary');
    if (await decline.isVisible()) await decline.tap();
    const search = page.locator('#rp-from, form.ask input[name=from], input#q').first();
    if (await search.isVisible()) {
      await search.tap();
      await page.keyboard.press('W');
    }
    const menu = page.locator('.mnav > summary');
    if (await menu.isVisible()) await menu.tap();
    else await page.keyboard.press('Tab');
    // Wait for paint and asynchronous delivery of the last interaction.
    await page.waitForFunction(() => window.lab.inp !== null);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() =>
      requestAnimationFrame(() => setTimeout(resolve, 120)))));
    if (unexpected.length) throw Error('Unexpected requests: ' + unexpected.join(', '));
    return { ...await page.evaluate(() => window.lab), ...weight };
  } finally {
    await context.close();
  }
}

async function run(browser, url, item) {
  const trial = () => measure(browser, url, item);
  const runs = [await trial()];
  // Repeat a potential failure twice under the same conditions before gating CI.
  if (exceeds(runs[0]).length || process.env.PERF_REPEAT === '3') runs.push(await trial(), await trial());
  console.log(item.path, JSON.stringify(runs));
  const result = {};
  for (const key of ['lcp', 'cls', 'inp', 'bytes']) {
    result[key] = runs.map(r => r[key]).sort((a, b) => a - b)[Math.floor(runs.length / 2)];
    if (!Number.isFinite(result[key])) throw Error('No ' + key + ' measurement');
  }
  return result;
}

const largest = new Map();
for (const item of pages) {
  if (!largest.has(item.type) || item.bytes > largest.get(item.type).bytes) largest.set(item.type, item);
}
if (!largest.size) throw Error('No pages to measure');
const lines = [
  '### Mobile performance · Chromium',
  'Largest HTML per type, 390 × 844, cold cache, 4× CPU slowdown, 150 ms latency, 1.6 Mbit/s down.',
  'Compressed first-party bodies before input. INP covers declining analytics, search and menu where present.',
  'Median of three on a potential breach. Third-party APIs and maps are offline.',
  '',
  '| Type | Page | Base LCP (ms) | LCP (ms) | CLS | INP (ms) | KiB | Over budget |',
  '| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |',
];
const browser = await chromium.launch();
const { BASELINE_DIR, GITHUB_STEP_SUMMARY } = process.env;
const current = await serve();
const base = BASELINE_DIR && await serve(BASELINE_DIR);
try {
  for (const item of largest.values()) {
    const row = '| ' + item.type + ' | `' + item.path + '` | ';
    try {
      const before = base && existsSync(join(BASELINE_DIR, item.file))
        ? await run(browser, base.url, item) : null;
      const after = await run(browser, current.url, item);
      const failures = exceeds(after);
      if (failures.length) process.exitCode = 1;
      lines.push(row + [before ? Math.round(before.lcp) : '—', Math.round(after.lcp), after.cls.toFixed(4),
        after.inp, (after.bytes / 1024).toFixed(1), failures.join(', ') || '—'].join(' | ') + ' |');
    } catch (error) {
      console.error(item.path, error);
      lines.push(row + '— | — | — | — | — | measurement failed |');
      process.exitCode = 1;
    }
  }
} finally {
  console.log(lines.join('\n'));
  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
  await browser.close();
  await current.close();
  if (base) await base.close();
}

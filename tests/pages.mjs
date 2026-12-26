// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich

import { readdirSync, readFileSync, statSync } from 'node:fs';

const types = {
  home: ['', 'en'], planner: ['routenplaner'], coverage: ['abdeckung'],
  partner: ['partner', 'en/partner'], about: ['ueber', 'en/about'], press: ['presse', 'en/press'],
  product: ['features', 'staedte', 'unterstuetzen'],
  legal: ['agb', 'impressum', 'privacy', 'konto-loeschen'],
  download: ['iphone', 'android'], wishes: ['wuensche'], kiosk: ['messe'], handoff: ['open'],
  directory: ['oeffis', 'public-transport'], map: ['oeffis/karte', 'public-transport/map'],
  visitors: ['oeffis/besucher', 'public-transport/visitors'],
  lines: ['linien', 'lines'], wiki: ['wiki', 'en/wiki']
};
const embeddedEnglish = new Set();
for (const p of JSON.parse(readFileSync('tools/landing_pages.json', 'utf8'))) {
  const group = (types[p.sections.some(s => s.table) ? 'comparison' : 'landing'] ??= []);
  group.push(p.slug);
  if (p.en_slug) group.push('en/' + p.en_slug);
  else embeddedEnglish.add(p.slug);
}

function classify(dir) {
  const [prefix, second, third] = dir.split('/');
  const lang = /^(en|public-transport|routes|lines|iphone|android|messe|open)$/.test(prefix) ? 'en'
    : /^(hr|sl|bg|ro|zh-hans|zh-hant|ja|ko|ar|th)$/.test(prefix) ? prefix : 'de';
  let type = Object.keys(types).find(key => types[key].includes(dir));
  if (!type) {
    if (/^(hr|sl|bg|ro)$/.test(prefix)) type = second ? 'local-city' : 'local-country';
    else if (!['de', 'en'].includes(lang)) type = 'local-visitors';
    else if (/^(oeffis|public-transport)$/.test(prefix)) type = third ? 'city' : 'country';
    else if (/^(linien|lines)$/.test(prefix)) type = 'line';
    else if (/^(routes|verbindungen)$/.test(prefix)) type = 'route';
    else if (prefix === 'wiki' || (prefix === 'en' && second === 'wiki')) type = 'topic';
    else throw Error('Classify new site template in tests/pages.mjs: /' + dir);
  }
  return { type, lang, embeddedEnglish: embeddedEnglish.has(dir) };
}

function* discover(dir = '') {
  for (const entry of readdirSync(dir || '.', { withFileTypes: true })) {
    const file = dir ? dir + '/' + entry.name : entry.name;
    if (entry.isDirectory() && !entry.name.startsWith('.') &&
        !['node_modules', 'services', 'tests', 'tools', 'test-results', 'playwright-report'].includes(entry.name)) {
      yield* discover(file);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      if (entry.name !== 'index.html') throw Error('Unclassified HTML: ' + file);
      yield { ...classify(dir), file, path: '/' + file.slice(0, -10), bytes: statSync(file).size };
    }
  }
}

export const pages = [...discover()].sort((a, b) => a.bytes - b.bytes || a.file.localeCompare(b.file, 'en'));
// Raw UTF-8 bytes, including structured data. Keep both extremes *per language*.
// Small groups and every hand-written page run in full.
export const sample = Object.values(Object.groupBy(pages, p => p.type + ':' + p.lang))
  .flatMap(group => group.filter((item, index) => group.length <= 4 || item.embeddedEnglish ||
    index === 0 || index === group.length - 1));

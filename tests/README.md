<!-- SPDX-License-Identifier: LicenseRef-AllRightsReserved -->
<!-- SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich -->

# Website checks

Run in the repository root with Node 22 and Python 3. These dependencies are only
for tests. The website continues to serve the checked-in files directly.

```sh
npm install --ignore-scripts --no-save --no-audit --no-fund @playwright/test@1.61.1 axe-core@4.11.1 parse5@8.0.0 acorn@8.15.0
npx --no-install playwright install chromium firefox webkit
python3 tools/check_site.py
python3 tools/test_wishes_sync.py
node --test tests/*.test.mjs
npx --no-install playwright test
FULL_SITE=1 npx --no-install playwright test
node tests/perf.mjs
```

On Linux add `--with-deps` to the browser installation command if system libraries
are missing. For a single failure use, for example,
`npx --no-install playwright test --project=webkit -g 'wiki /wiki/'`.
CI attaches the HTML report and failure screenshots to each failing browser job.
A scheduled run every Monday at 03:17 UTC and a manual full run split each engine
into four shards. The static checks always cover the entire site.

## Selection and scope

`pages.mjs` walks the published tree, including the two noindex utilities. A new
unclassified template fails discovery. With up to four pages per template and
language, all are included. Otherwise the PR runs the smallest and largest UTF-8
files by bytes including their structured data. Pages with an embedded English
translation and no dedicated English URL also run in both locales. Run this to
inspect the selection.

```sh
node --input-type=module -e 'import {sample} from "./tests/pages.mjs"; console.table(sample)'
```

The layout pass starts cold in each colour scheme and resizes through 320, 390,
768, 1280 and 1920 CSS pixels. It observes browser exceptions, console errors,
HTTP errors and failed requests. It forces lazy images to decode. A horizontal
table or carousel is allowed to scroll inside its own viewport. The document
must fit. Axe runs the WCAG A and AA rules through 2.2 at 390 light and 1280
dark. Keyboard navigation is tested separately. The no-script pass uses the
original document language. Reduced motion is set before loading a fresh page.
The metadata checks validate the schema.org shapes this site publishes offline.

The local server removes speculative connection hints. The browser contexts
block service workers and intercept requests before navigation. The planner
replays geocoding and itinerary excerpts from the app fixtures, with disruption
events added by tests. Auto-starting route and line pages keep their endpoint
labels and receive synthetic IDs and an empty timetable. Wishes and ticket availability use empty responses.
WebGL is disabled to exercise the planner's SVG fallback. Requests for the
existing MapLibre CDN assets get empty local responses. Unknown external requests
are blocked. No external API or map server is necessary for the tests.

`home.spec.mjs` covers the sign of the home page: the network and the search form
show the same example, typing ends it, own input stays, and the address of the
planner never contains the position.

## Mobile measurements

The Chromium lab samples the largest HTML file per template in a fresh mobile
context with gzip, 4× CPU slowdown, 150 ms latency and 1.6 Mbit/s download.
The size is the sum of compressed first-party response bodies through initial
load. CLS uses session windows. INP is the slowest observed interaction in this
short scripted session. These are lab estimates. A potential breach of 2.5 s
LCP, 0.1 CLS or 200 ms INP triggers two more runs and a median check.
Set `PERF_REPEAT=3` for three runs on every page. For paired measurements use
`BASELINE_DIR=/absolute/path/to/clean-main node tests/perf.mjs` with a separate
checkout outside this one. Compare measurements on the same runner.

## Safari auf dem iPhone

WebKit unter Linux deckt die iOS-Browseroberfläche, Systemdialoge, VoiceOver und
die GPU eines iPhones nicht ab. Diese Schritte sind für einen echten Gerätetest
auf einer Vorschau oder nach Freigabe gedacht.

1. In Safari bei 100 % auf der deutschen Startseite das Menü öffnen, „Routenplaner“ antippen und wieder zurückgehen.
2. Im Hoch- und Querformat mit ein- und ausgeblendeter Adressleiste prüfen, ob alle Menüeinträge erreichbar sind.
3. Auf der englischen Startseite zu Deutsch und zurück wechseln. Beschriftung der Felder und Zielsprache prüfen.
4. Eine Adresse mit Hausnummer und eine Haltestelle auswählen. Die iOS-Tastatur darf den gewählten Vorschlag nicht verdecken.
5. Start und Ziel tauschen. Im nativen Zeitwähler eine Ankunft nach Mitternacht einstellen und den angezeigten Reisetag kontrollieren.
6. Über das Teilen-Menü den Link kopieren und in einem privaten Tab öffnen. Strecke, Datum und Ankunftszeit vergleichen.
7. Zwei unterschiedliche Suchen ausführen. Per Wischgeste vor und zurück wechseln und jeweils Felder und Ergebnisse vergleichen.
8. Mit VoiceOver durch Menü, Suchvorschläge und Umstiege navigieren. Ausgewählte Haltestelle, Gleiswechsel und Ausfälle sollen hörbar sein.
9. Dunkelmodus, „Bewegung reduzieren“ und große Schrift aktivieren. Auf der Linienseite prüfen, ob nur die Tabelle seitlich scrollt und die Beschriftung lesbar bleibt.
10. Die Live-Karte öffnen, zoomen, eine Haltestelle auswählen und zum Planer zurückkehren. Die automatische Prüfung lädt keine externen Kartenkacheln.

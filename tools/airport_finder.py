# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Build a shared, offline airport picker for the two English entry points."""
import hashlib
import json
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

def finder():
    directory = json.loads((ROOT / "tools/airport_lookup.json").read_text())
    guides = {x["iata"]: x for x in json.loads((ROOT / "tools/airports.json").read_text())["airports"]}
    airports = []
    for code, airport, city, country in directory["airports"]:
        g = guides.get(code)
        airports.append([code, airport, city, country, *(
            [g["origin"], g["target"], g["slug"], g["names"]["en"]] if g else []
        )])
    assert len({a[0] for a in airports}) == len(airports)
    assert guides.keys() <= {a[0] for a in airports}
    payload = json.dumps(airports, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
    version = hashlib.sha256((ROOT / "airport-finder.js").read_bytes()).hexdigest()[:10]
    return f'''<div class="airport-picker" id="find-airport">
<h2>Find your airport</h2>
<p>Search {len(airports)} airports in Europe and nearby regions. {len(guides)} have a guide with local transport options. For the others, check the suggested stops in the route planner. Some airports have no public timetable data.</p>
<div class="airport-controls" hidden>
<label for="airport-query">Airport, city or IATA code</label>
<input id="airport-query" type="search" autocomplete="off" placeholder="Try Vienna, LHR or Santorini" aria-controls="airport-results">
<p role="status" id="airport-status"></p>
<div id="airport-results"></div>
<button type="button" class="key" id="airport-more" hidden>Show more airports</button>
</div>
<noscript><a href="/airports/">Browse the airport guides by country</a> or <a href="/routenplaner/">open the route planner</a>.</noscript>
<small>Scheduled airport list from <a href="https://ourairports.com/data/">OurAirports</a>, {escape(directory["retrieved"])}. Includes domestic flights. Check the terminal and pickup point with your operator.</small>
<script type="application/json" id="airport-data">{payload}</script>
<script defer src="/airport-finder.js?v={version}"></script>
</div>'''

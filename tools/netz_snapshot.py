# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Data for the network on the home page (netz.js): how long each trip between two of its cities takes and which way it goes.

For every pair of cities one search in the timetable of one weekday (daytime, no flights). The best connection
(fast, with few changes) gives the duration, the changes and the real stops on the way; the stops are matched to the
nodes below, so the line on the network follows the way the trains take. The network itself is drawn by hand on a grid,
every edge at 0, 45 or 90 degrees like a line map.

Run by hand after the yearly timetable change, about ten minutes:
  python3 tools/netz_snapshot.py 2027-01-12 [cache folder]    (then tools/chrome.py and tools/english_home.py for the ?v=)
One search every few seconds, to stay light on the Transitous API (https://transitous.org/api/).
"""
import heapq
import itertools
import json
import math
import re
import sys
import tempfile
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API = "https://api.transitous.org"

# city: stop name for the search and the form, German name, English name, side of the label, grid x and y
CITIES = {
    "kopenhagen": ("København H", "Kopenhagen", "Copenhagen", "r", 7, 0),
    "hamburg": ("Hamburg Hbf", "Hamburg", "Hamburg", "tl", 5, 2),
    "amsterdam": ("Amsterdam Centraal", "Amsterdam", "Amsterdam", "t", 2, 3),
    "berlin": ("Berlin Hauptbahnhof", "Berlin", "Berlin", "tr", 8, 3),
    "warschau": ("Warszawa Centralna", "Warschau", "Warsaw", "t", 13, 3),
    "bruessel": ("Bruxelles-Midi", "Brüssel", "Brussels", "br", 1, 5),
    "paris": ("Paris Est", "Paris", "Paris", "b", 0, 8),
    "prag": ("Praha hl.n.", "Prag", "Prague", "l", 9, 6),
    "krakau": ("Kraków Główny", "Krakau", "Kraków", "b", 13, 6),
    "muenchen": ("München Hbf", "München", "Munich", "tl", 7, 9),
    "wien": ("Wien Hauptbahnhof", "Wien", "Vienna", "tr", 11, 9),
    "budapest": ("Budapest-Keleti", "Budapest", "Budapest", "b", 13, 10),
    "zuerich": ("Zürich HB", "Zürich", "Zurich", "tr", 4, 10),
    "mailand": ("Milano Centrale", "Mailand", "Milan", "b", 5, 13),
    "venedig": ("Venezia Santa Lucia", "Venedig", "Venice", "b", 9, 13),
    "zagreb": ("Zagreb Glavni kolodvor", "Zagreb", "Zagreb", "r", 11, 12),
    "rom": ("Roma Termini", "Rom", "Rome", "r", 8, 16),
}
# stations on the way (no key of their own): grid x and y, latitude and longitude (one or more places)
VIAS = {
    "rostock": (8, 1, (54.078, 12.131)), "osnabrueck": (4, 3, (52.273, 8.062)), "hannover": (5, 4, (52.377, 9.741)),
    "posen": (10, 3, (52.402, 16.911)), "breslau": (10, 5, (51.098, 17.037)), "dresden": (8, 5, (51.040, 13.732)),
    "erfurt": (7, 5, (50.972, 11.038), (51.477, 11.987)), "koeln": (3, 5, (50.943, 6.959), (51.220, 6.794)),
    "frankfurt": (4, 6, (50.107, 8.663)), "wuerzburg": (5, 7, (49.802, 9.936)), "mannheim": (4, 7, (49.479, 8.469), (48.994, 8.402)),
    "strassburg": (3, 8, (48.585, 7.734)), "stuttgart": (5, 8, (48.784, 9.182)), "nuernberg": (7, 7, (49.446, 11.082)), "regensburg": (8, 8, (49.012, 12.100)),
    "basel": (3, 9, (47.547, 7.590)), "bern": (3, 10, (46.949, 7.439)), "bregenz": (5, 10, (47.503, 9.740), (47.544, 9.680)),
    "lugano": (5, 11, (46.005, 8.947)), "innsbruck": (7, 10, (47.263, 11.401)), "verona": (7, 13, (45.429, 10.982)),
    "bologna": (7, 14, (44.506, 11.343)), "florenz": (7, 15, (43.777, 11.248)), "salzburg": (8, 9, (47.813, 13.046)),
    "linz": (9, 9, (48.290, 14.292)), "bruenn": (10, 7, (49.191, 16.613)), "ostrava": (11, 7, (49.852, 18.268), (49.900, 18.357)),
    "kattowitz": (12, 6, (50.257, 19.017)), "graz": (11, 10, (47.072, 15.417)), "villach": (9, 10, (46.618, 13.849), (46.616, 14.313)),
    "ljubljana": (10, 11, (46.058, 14.510)),
}
# a - b, with the corners in between
EDGES = """kopenhagen hamburg|kopenhagen rostock|rostock berlin|hamburg berlin 7,2|hamburg osnabrueck|hamburg hannover|osnabrueck amsterdam
osnabrueck hannover|osnabrueck koeln 3,4|hannover berlin 7,4|hannover frankfurt 5,5|hannover wuerzburg|amsterdam koeln 2,4|amsterdam bruessel 2,4
bruessel koeln|bruessel paris 1,7|koeln frankfurt|frankfurt erfurt 6,6|frankfurt mannheim|frankfurt wuerzburg|wuerzburg nuernberg|erfurt berlin 7,4
erfurt nuernberg|erfurt dresden|berlin dresden|berlin breslau|berlin posen|posen warschau|posen breslau|breslau prag|breslau krakau 12,5|breslau kattowitz 11,6
dresden prag|warschau krakau|krakau kattowitz|kattowitz ostrava|ostrava wien|prag bruenn|bruenn wien 11,8|mannheim strassburg|mannheim basel 4,8
mannheim stuttgart|strassburg paris|strassburg basel|stuttgart muenchen 6,9|nuernberg muenchen|nuernberg regensburg|regensburg linz|regensburg muenchen|prag regensburg 9,7|muenchen salzburg|muenchen innsbruck
muenchen bregenz 6,10|bregenz zuerich|basel zuerich|basel bern|bern mailand 3,11|zuerich bern|zuerich lugano|lugano mailand|innsbruck verona|mailand verona
verona venedig|verona bologna|bologna florenz|florenz rom|salzburg linz|salzburg villach|linz wien|wien budapest 12,10|budapest zagreb|paris mailand|venedig bologna 8,14|venedig ljubljana 10,12|bruenn ostrava|salzburg innsbruck|innsbruck bregenz|krakau budapest|wien graz
graz zagreb|graz villach|villach venedig|villach ljubljana|ljubljana zagreb"""


def get(path, **q):
    req = urllib.request.Request(f"{API}{path}?{urllib.parse.urlencode(q)}", headers={"User-Agent": "site-snapshot/1.0"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=70) as r:
                return json.load(r)
        except OSError as e:
            err = e
            time.sleep(12)
    raise SystemExit(f"{path}: {err}")


def fetch(day, cache):
    kept = cache / "pos.json"
    pos = json.loads(kept.read_text()) if kept.exists() else {}
    for k, c in CITIES.items():
        if k in pos:
            continue
        s = next(p for p in get("/api/v1/geocode", text=c[0], language="en") if p["type"] == "STOP")
        pos[k] = {"id": s["id"], "lat": s["lat"], "lon": s["lon"]}
        time.sleep(.5)
    kept.write_text(json.dumps(pos))
    for a, b in itertools.combinations(CITIES, 2):
        f, t = cache / f"{a}_{b}.json", time.time()
        if f.exists():
            continue
        found = get("/api/v5/plan", fromPlace=pos[a]["id"], toPlace=pos[b]["id"], time=f"{day}T05:00:00Z", numItineraries=8, searchWindow=43200)
        f.write_text(json.dumps([{"dur": i["duration"], "tr": i["transfers"], "legs": [
            {"m": l["mode"], "st": [(s["name"], round(s["lat"], 3), round(s["lon"], 3)) for s in [l["from"], *(l.get("intermediateStops") or []), l["to"]]]}
            for l in i["legs"]]} for i in found.get("itineraries", []) if not any(l["mode"] == "AIRPLANE" for l in i["legs"])], ensure_ascii=False))
        time.sleep(max(0, 3.4 - (time.time() - t)))


def reduce(cache):
    pos = json.loads((cache / "pos.json").read_text())
    grid = {**{k: c[4:6] for k, c in CITIES.items()}, **{k: v[:2] for k, v in VIAS.items()}}
    places = [(k, (p["lat"], p["lon"])) for k, p in pos.items()] + [(k, p) for k, v in VIAS.items() for p in v[2:]]
    names = list(grid)
    edges = {}
    for e in EDGES.replace("\n", "|").split("|"):
        a, b, *mid = e.split()
        pts = [grid[a], *[tuple(map(int, m.split(","))) for m in mid], grid[b]]
        for p, q in zip(pts, pts[1:]):
            dx, dy = abs(p[0] - q[0]), abs(p[1] - q[1])
            assert dx == 0 or dy == 0 or dx == dy, f"{e}: not at 45 degrees"
        edges[a, b], edges[b, a] = pts, pts[::-1]
    length = {k: sum(math.dist(p, q) for p, q in zip(v, v[1:])) for k, v in edges.items()}

    def way(a, b):
        heap, seen = [(0, [a])], set()
        while heap:
            d, path = heapq.heappop(heap)
            if path[-1] == b:
                return path
            if path[-1] in seen:
                continue
            seen.add(path[-1])
            for (p, q), w in length.items():
                if p == path[-1]:
                    heapq.heappush(heap, (d + w + .1 * (q in CITIES), path + [q]))  # not through a city unless the train stops there

    km = lambda a, b: math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 111 * math.cos(math.radians(a[0])))
    trips = {}
    for a, b in itertools.combinations(CITIES, 2):
        found = json.loads((cache / f"{a}_{b}.json").read_text())
        if not found:
            print("no connection:", a, b)
            continue
        best = min(found, key=lambda i: i["dur"] + 600 * i["tr"])  # a change costs about ten minutes of comfort
        seq = [a]
        for leg in best["legs"]:
            for _, lat, lon in leg["st"] if leg["m"] != "WALK" else []:
                k, p = min(places, key=lambda x: km(x[1], (lat, lon)))
                if km(p, (lat, lon)) < 9 and k not in seq and k != b:
                    seq.append(k)
        full = [a]
        for p, q in zip(seq + [b], (seq + [b])[1:]):
            for k in way(p, q)[1:]:
                if k in full:  # never back and forth on the drawing
                    del full[full.index(k) + 1:]
                else:
                    full.append(k)
        trips[f"{names.index(a)}-{names.index(b)}"] = [round(best["dur"] / 600) * 10, best["tr"], [names.index(k) for k in full[1:-1]]]
    return {"cities": [[*c[:4]] for c in CITIES.values()], "grid": [grid[k] for k in names],
            "edges": [[names.index(a), names.index(b), v[1:-1]] for (a, b), v in list(edges.items())[::2]], "trips": trips}


def main():
    day = sys.argv[1]
    cache = Path(sys.argv[2] if len(sys.argv) > 2 else tempfile.mkdtemp())
    fetch(day, cache)
    data = {"date": day, **reduce(cache)}
    js = ROOT / "netz.js"
    text = js.read_text()
    new = re.sub(r"/\*data\*/.*?/\*end\*/", lambda m: "/*data*/" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "/*end*/", text, flags=re.S)
    js.write_text(new)
    print(len(data["trips"]), "trips,", len(new), "bytes")


if __name__ == "__main__":
    main()

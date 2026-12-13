# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Looks up every connection in tools/places.json once in the timetable and writes tools/places_snapshot.json.

For each route: the stops the names resolve to, and from one search on a weekday morning the best
duration (fast and with few changes, without flights), the fewest changes, the lines of the fastest connection and the operators. tools/places.py puts
these facts on the route pages with the date of the search. Routes without a result get no page.

Run by hand when routes change or every few months: python3 tools/places_snapshot.py [YYYY-MM-DD]
To add new routes without touching the others: python3 tools/places_snapshot.py --new
(searches only routes missing from the snapshot, on the snapshot's date, and keeps every other route as it is)
One search per route with a pause, to stay light on the Transitous API (https://transitous.org/api/).
"""
import datetime
import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API = "https://api.transitous.org"


def get(path, **q):
    url = f"{API}{path}?{urllib.parse.urlencode(q)}"
    req = urllib.request.Request(url, headers={"User-Agent": "publit-site-snapshot (publit.eu)"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def stop(name):
    for p in get("/api/v1/geocode", text=name, language="en"):
        if p["type"] == "STOP":
            return {"id": p["id"], "name": p["name"], "lat": round(p["lat"], 5), "lon": round(p["lon"], 5)}
    return None


def main():
    args = [a for a in sys.argv[1:] if a != "--new"]
    old = json.loads((ROOT / "tools" / "places_snapshot.json").read_text()) if "--new" in sys.argv else None
    day = args[0] if args else (old["date"] if old else None)
    if not day:
        d = datetime.date.today() + datetime.timedelta(days=2)
        while d.weekday() > 3:  # Monday to Thursday
            d += datetime.timedelta(days=1)
        day = d.isoformat()
    data = json.loads((ROOT / "tools" / "places.json").read_text())
    out, stops = {"date": day, "routes": dict(old["routes"]) if old else {}}, {}
    for c in data["countries"]:
        for r in c["routes"]:
            if r in out["routes"]:
                continue
            a, b = (x.strip().split("|")[0] for x in r.split(">"))
            for n in (a, b):
                if n not in stops:
                    stops[n] = stop(n)
                    time.sleep(.4)
            if not (stops[a] and stops[b]):
                print("no stop:", r)
                continue
            d = get("/api/v5/plan", fromPlace=stops[a]["id"], toPlace=stops[b]["id"], time=f"{day}T06:00:00Z", numItineraries=12, searchWindow=43200)
            time.sleep(.6)
            # ground transport only: the open data of some countries also holds flights
            its = [i for i in d.get("itineraries", []) if any(l["mode"] != "WALK" for l in i["legs"]) and not any(l["mode"] == "AIRPLANE" for l in i["legs"])]
            if not its:
                print("no connection:", r)
                continue
            # a change costs about ten minutes of comfort: the page names the connection people would actually take
            best = min(its, key=lambda i: i["duration"] + 600 * i["transfers"])
            rides = [l for l in best["legs"] if l["mode"] != "WALK"]
            out["routes"][r] = {
                "from": stops[a], "to": stops[b], "found": len(its),
                "fastest": round(best["duration"] / 60), "slowest": round(max(i["duration"] for i in its) / 60),
                "transfers": min(i["transfers"] for i in its), "fastest_transfers": best["transfers"],
                "lines": [l.get("displayName") or l.get("routeShortName") or l["mode"] for l in rides],
                "operators": sorted({l["agencyName"] for i in its for l in i["legs"] if l.get("agencyName")})[:6],
            }
            print(r, out["routes"][r]["fastest"], out["routes"][r]["lines"])
    # a route that finds nothing this time (e.g. a feed is missing for a while) keeps its last result with that date
    try:
        old = json.loads((ROOT / "tools" / "places_snapshot.json").read_text())
        for r, v in old["routes"].items():
            if r not in out["routes"] and any(r in c["routes"] for c in data["countries"]):
                out["routes"][r] = dict(v, date=v.get("date", old["date"]))
    except (OSError, ValueError, KeyError):
        pass
    (ROOT / "tools" / "places_snapshot.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")


if __name__ == "__main__":
    main()

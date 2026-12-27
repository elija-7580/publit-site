# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Looks up every connection in tools/places.json once in the timetable and writes tools/places_snapshot.json.

For each route: the stops the names resolve to, and from one search on a weekday morning the best
duration (fast and with few changes, without flights), the fewest changes, the lines of the fastest connection and the operators. tools/places.py puts
these facts on the route pages with the date of the search. Routes without a result get no page.
Two more searches per route read the direct trains and the direct buses of the whole day ("direct"): departure
times, fastest ride, operators. A slower train that a faster one overtakes is left out by the search.

Run by hand when routes change or every few months: python3 tools/places_snapshot.py [YYYY-MM-DD]
To add new routes without touching the others: python3 tools/places_snapshot.py --new
(searches only routes missing from the snapshot, on the snapshot's date, and keeps every other route as it is)
To search some routes again on another day: python3 tools/places_snapshot.py 2027-02-16 --only Köln
(every route whose text contains the word; they keep their own date. For days on which a station is closed for works.)
Three searches per route with a pause (at most 20 a minute), to stay light on the Transitous API (https://transitous.org/api/).
"""
import datetime
import json
import math
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent.parent
API = "https://api.transitous.org"
PAUSE = 3.1  # seconds between two route searches


MIN_SPEED = 35  # km/h as the crow flies; the slowest real route in the list (Linz - Ceske Budejovice) makes 39


def distance(a, b):
    """Kilometres between two stops, precise enough for a plausibility check."""
    return math.hypot((a["lat"] - b["lat"]) * 111.2, (a["lon"] - b["lon"]) * 111.2 * math.cos(math.radians((a["lat"] + b["lat"]) / 2)))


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


def direct(a, b, day, modes, near=False):
    """All direct trips of one day from a to b: {"times", "fastest", "slowest", "operators", "from", "to"} or None.
    near: also from stops within walking distance (coach stations are rarely at the railway station)."""
    tz = "Europe/Vienna"
    start = datetime.datetime.fromisoformat(day).replace(tzinfo=ZoneInfo("Europe/Athens"))  # the first midnight in Europe
    ends = [f"{p['lat']},{p['lon']}" if near else p["id"] for p in (a, b)]
    walk = 1500 if near else 600
    d = get("/api/v5/plan", fromPlace=ends[0], toPlace=ends[1], time=start.astimezone(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            numItineraries=5, searchWindow=26 * 3600, maxTransfers=0, transitModes=modes, maxPreTransitTime=walk, maxPostTransitTime=walk)
    time.sleep(PAUSE)
    trips = {}
    for i in d.get("itineraries", []):
        rides = [l for l in i["legs"] if l["mode"] != "WALK"]
        if len(rides) != 1:
            continue
        ride = rides[0]
        tz = ride["from"].get("tz") or tz
        t0, t1 = (datetime.datetime.fromisoformat(ride[k].replace("Z", "+00:00")) for k in ("scheduledStartTime", "scheduledEndTime"))
        local = t0.astimezone(ZoneInfo(tz))
        if local.date().isoformat() == day and not ride.get("cancelled"):
            trips[local.strftime("%H:%M"), ride.get("agencyName")] = (round((t1 - t0).total_seconds() / 60), ride)
    if not trips:
        return None
    first = min(trips.items())[1][1]
    return {"times": sorted(t for t, _ in trips), "fastest": min(m for m, _ in trips.values()), "slowest": max(m for m, _ in trips.values()),
            "operators": sorted({r["agencyName"] for _, r in trips.values() if r.get("agencyName")}),
            "from": first["from"]["name"], "to": first["to"]["name"]}


def main():
    args = [a for a in sys.argv[1:] if a != "--new"]
    only = args.pop(args.index("--only") + 1) if "--only" in args else None
    args = [a for a in args if a != "--only"]
    old = json.loads((ROOT / "tools" / "places_snapshot.json").read_text()) if "--new" in sys.argv or only else None
    day = args[0] if args else (old["date"] if old else None)
    if not day:
        d = datetime.date.today() + datetime.timedelta(days=2)
        while d.weekday() > 3:  # Monday to Thursday
            d += datetime.timedelta(days=1)
        day = d.isoformat()
    data = json.loads((ROOT / "tools" / "places.json").read_text())
    out, stops, done = {"date": old["date"] if old else day, "routes": dict(old["routes"]) if old else {}}, {}, set()
    for c in data["countries"]:
        for r in c["routes"]:
            if r in done if only else r in out["routes"]:
                continue
            if only and only not in r:
                continue
            done.add(r)
            a, b = (x.strip().split("|")[0] for x in r.split(">"))
            for n in (a, b):
                if n not in stops:
                    stops[n] = stop(n)
                    time.sleep(.4)
            if not (stops[a] and stops[b]):
                print("no stop:", r)
                continue
            d = get("/api/v5/plan", fromPlace=stops[a]["id"], toPlace=stops[b]["id"], time=f"{day}T06:00:00Z", numItineraries=12, searchWindow=43200)
            time.sleep(PAUSE)
            # ground transport only: the open data of some countries also holds flights
            its = [i for i in d.get("itineraries", []) if any(l["mode"] != "WALK" for l in i["legs"]) and not any(l["mode"] == "AIRPLANE" for l in i["legs"])]
            if not its:
                print("no connection:", r)
                continue
            # a change costs about ten minutes of comfort: the page names the connection people would actually take
            best = min(its, key=lambda i: i["duration"] + 600 * i["transfers"])
            speed = distance(stops[a], stops[b]) / (best["duration"] / 3600)
            if speed < MIN_SPEED:  # a feed is missing or a name resolved to the wrong stop: rather keep the last good result
                print(f"implausible ({speed:.0f} km/h as the crow flies, {round(best['duration'] / 60)} min):", r)
                continue
            rides = [l for l in best["legs"] if l["mode"] != "WALK"]
            out["routes"][r] = {
                "from": stops[a], "to": stops[b], "found": len(its),
                "fastest": round(best["duration"] / 60), "slowest": round(max(i["duration"] for i in its) / 60),
                "transfers": min(i["transfers"] for i in its), "fastest_transfers": best["transfers"],
                "lines": [l.get("displayName") or l.get("routeShortName") or l["mode"] for l in rides],
                "operators": sorted({l["agencyName"] for i in its for l in i["legs"] if l.get("agencyName")})[:6],
            }
            found = {"rail": direct(stops[a], stops[b], day, "RAIL"), "coach": direct(stops[a], stops[b], day, "COACH,BUS", near=True)}
            out["routes"][r]["direct"] = {k: v for k, v in found.items() if v}
            if day != out["date"]:
                out["routes"][r]["date"] = day
            print(r, out["routes"][r]["fastest"], out["routes"][r]["lines"], {k: len(v["times"]) for k, v in out["routes"][r]["direct"].items()}, flush=True)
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

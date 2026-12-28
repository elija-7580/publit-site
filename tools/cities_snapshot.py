# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Looks up every city in tools/places.json once in the timetable and writes tools/cities_snapshot.json.

For each city: the departures at its main station and the stops within 250 m on a weekday morning (from 07:00 local time),
grouped by mode with line names and operators, and the best connection for each example trip
(e.g. main station to the airport). tools/places.py puts these facts on the city pages with the date
of the search. A city whose main station cannot be found gets no page.

Run by hand when cities change or every few months: python3 tools/cities_snapshot.py [YYYY-MM-DD]
To add new cities without touching the others: python3 tools/cities_snapshot.py --only paris,rome
(keeps the snapshot's date and every other city as it is; with a date in front, these cities are read on that day
and keep it as their own date, for operators whose open timetable ends earlier)
A handful of requests per city with a pause, to stay light on the Transitous API (https://transitous.org/api/).
"""
import datetime
import json
import re
import sys
import time
import urllib.error
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from places_snapshot import get, stop, stop_at

ROOT = Path(__file__).resolve().parent.parent
WORKERS = 4  # cities read at the same time; route searches stay spaced by places_snapshot.paced()
RADIUS = 250  # metres around the main station: tram and bus stops outside the station building count too
# how the open data names a mode -> the group shown on the page
GROUP = {"SUBWAY": "metro", "METRO": "metro", "TRAM": "tram", "CABLE_TRAM": "tram", "SUBURBAN": "suburban", "BUS": "bus",
         "TROLLEYBUS": "bus", "REGIONAL_RAIL": "regional", "REGIONAL_FAST_RAIL": "regional", "LONG_DISTANCE": "long",
         "HIGHSPEED_RAIL": "long", "NIGHT_RAIL": "long", "COACH": "coach", "FERRY": "ferry", "FUNICULAR": "funicular",
         "AERIAL_LIFT": "funicular", "RAIL": "regional"}


def place(text, near):
    """A stop id if the name is a stop, otherwise coordinates of the first match; matches near the hub win.
    "name@lat,lon" names the point itself (see places_snapshot.stop_at)."""
    if "@" in text:
        return stop_at(text)
    for p in get("/api/v1/geocode", text=text, language="en", place=f"{near['lat']},{near['lon']}", placeBias=5):
        if p["type"] == "STOP":
            return {"id": p["id"], "name": p["name"], "lat": round(p["lat"], 5), "lon": round(p["lon"], 5)}
        return {"id": f"{p['lat']},{p['lon']}", "name": p["name"], "lat": round(p["lat"], 5), "lon": round(p["lon"], 5)}
    return None


def line_name(st, group):
    name = (st.get("displayName") or st.get("routeShortName") or "").strip()
    if group in ("long", "regional"):
        # trains: the category (RJX, REX, EC, ...) is what people know, not the train number
        m = re.match(r"[A-Za-zÀ-ž]+", name)
        return m.group(0) if m else None
    if group == "coach":
        return None
    if re.fullmatch(r"[A-Z]?\d{4,}", name) or "|" in name:
        return None  # internal numbers nobody finds on a bus: A6335 (Arriva), 94404 (rail replacement)
    return name or None


def departures(hub, day):
    """Departures at the hub and the stops within 250 m from 07:00 local time (06:00 UTC): four pages of up to 100, at most 12 hours."""
    seen, out, cursor = set(), [], None
    for _ in range(4):
        q = {"center" if re.match(r"[\d.]+,[\d.]+$", hub["id"]) else "stopId": hub["id"], "n": 100, "radius": RADIUS}  # no stop by that name: the point itself
        if cursor:
            q["pageCursor"] = cursor
        else:
            q["time"] = f"{day}T06:00:00Z"
        d = get("/api/v5/stoptimes", **q)
        time.sleep(.6)
        for st in d.get("stopTimes", []):
            key = (st["place"]["scheduledDeparture"], st.get("displayName"), st.get("headsign"))
            if key not in seen:
                seen.add(key)
                out.append(st)
        if out and out[-1]["place"]["scheduledDeparture"] > f"{day}T18:00:00Z":  # a small station: 12 hours are enough, never two days
            out = [st for st in out if st["place"]["scheduledDeparture"] <= f"{day}T18:00:00Z"]
            break
        cursor = d.get("nextPageCursor")
        if not cursor:
            break
    groups = {}
    for st in out:
        g = GROUP.get(st["mode"])
        if not g:
            continue
        if g == "tram" and re.fullmatch(r"U\d+", (st.get("displayName") or "").strip()):
            g = "metro"  # Nuremberg's U2/U3 come as TRAM in the feed
        e = groups.setdefault(g, {"count": 0, "lines": {}, "operators": {}})
        e["count"] += 1
        n = line_name(st, g)
        if n:
            e["lines"][n] = e["lines"].get(n, 0) + 1
        if st.get("agencyName"):
            e["operators"][st["agencyName"]] = e["operators"].get(st["agencyName"], 0) + 1
    first = min((st["place"]["scheduledDeparture"] for st in out), default=None)
    last = max((st["place"]["scheduledDeparture"] for st in out), default=None)
    return {"radius": RADIUS, "from": first, "until": last, "total": sum(e["count"] for e in groups.values()), "groups": {
        g: {"count": e["count"], "lines": [n for n, _ in sorted(e["lines"].items(), key=lambda x: -x[1])][:14],
            "operators": [n for n, _ in sorted(e["operators"].items(), key=lambda x: -x[1])][:5]}
        for g, e in groups.items()}}


def ride_name(leg):
    """What a ride is called: the line, or the route's own name when the feed has only an internal code (Heathrow Express: 'HX010000')."""
    name = (leg.get("displayName") or leg.get("routeShortName") or "").strip().rstrip("/").strip()
    long_name = (leg.get("routeLongName") or "").strip()
    if not (leg.get("routeShortName") or "").strip() and long_name and len(long_name) <= 24:
        return long_name
    return name or leg["mode"]


def trip(a, b, day):
    d = get("/api/v5/plan", fromPlace=a["id"], toPlace=b["id"], time=f"{day}T07:00:00Z", numItineraries=6, searchWindow=7200)
    time.sleep(.6)
    its = [i for i in d.get("itineraries", []) if any(l["mode"] != "WALK" for l in i["legs"]) and not any(l["mode"] == "AIRPLANE" for l in i["legs"])]
    if not its:
        return None
    best = min(its, key=lambda i: i["duration"] + 600 * i["transfers"])
    rides = [l for l in best["legs"] if l["mode"] != "WALK"]
    return {"from": a, "to": b, "minutes": round(best["duration"] / 60), "transfers": best["transfers"],
            "lines": [ride_name(l) for l in rides],
            "modes": [GROUP.get(l["mode"], l["mode"].lower()) for l in rides], "found": len(its)}


def read(city, day):
    """The snapshot of one city; None (and the old one stays) if its main station cannot be found or read."""
    try:
        hub = stop(city["hub"])
        time.sleep(.4)
        if not hub:
            print("no hub:", city["de"])
            return None
        entry = {"hub": hub, "departures": departures(hub, day), "trips": []}
        for g in city.get("no_lines", []):  # the feed has internal numbers instead of line names
            entry["departures"]["groups"].get(g, {})["lines"] = []
        for t in city.get("trips", []):
            dest = place(t["q"], hub)
            time.sleep(.4)
            if not dest:
                print("no place:", t["q"])
                continue
            r = trip(hub, dest, day)
            if r:
                r["key"] = t["q"]
                r["lines"] = [m.capitalize() if m in city.get("no_lines", []) else n for n, m in zip(r["lines"], r["modes"])]
                entry["trips"].append(r)
            else:
                print("no connection:", city["hub"], ">", t["q"])
    except urllib.error.HTTPError as e:
        print("not read:", city["de"], e)
        return None
    print(city["de"], entry["hub"]["name"], entry["departures"]["total"], "departures,", [(t["to"]["name"], t["minutes"]) for t in entry["trips"]], flush=True)
    return entry


def main():
    args = sys.argv[1:]
    only = None
    if "--only" in args:
        i = args.index("--only")
        only = set(args[i + 1].split(","))
        del args[i:i + 2]
    day = args[0] if args else None
    old = json.loads((ROOT / "tools" / "cities_snapshot.json").read_text()) if only else None
    if old and not day:
        day = old["date"]
    if not day:
        d = datetime.date.today() + datetime.timedelta(days=2)
        while d.weekday() > 3:  # Monday to Thursday
            d += datetime.timedelta(days=1)
        day = d.isoformat()
    data = json.loads((ROOT / "tools" / "places.json").read_text())
    out = {"date": old["date"] if old else day, "cities": dict(old["cities"]) if old else {}}
    todo = [x for c in data["countries"] for x in c.get("cities", []) if only is None or x["slug_en"] in only]
    with ThreadPoolExecutor(WORKERS) as pool:
        for city, entry in zip(todo, pool.map(lambda x: read(x, day), todo)):
            if entry:
                if day != out["date"]:
                    entry["date"] = day
                out["cities"][city["slug_en"]] = entry
    (ROOT / "tools" / "cities_snapshot.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")


if __name__ == "__main__":
    main()

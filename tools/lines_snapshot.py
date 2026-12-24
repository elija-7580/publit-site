# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Reads the timetable of every line in tools/lines.json once and writes tools/lines_snapshot.json.

For each line: all its trips through one stop on the line (the 'anchor', usually the airport) on a weekday,
a Saturday and a Sunday, grouped by direction, with the departure time at the first stop of each trip,
and the stops of one sample trip per direction with minutes from the start. tools/lines.py turns this into
the line pages (/lines/<slug>/ and /linien/<slug>/) with the date of the search.

The departure time at the first stop comes from the trip id, which MOTIS builds as
<yyyymmdd>_<HH:MM at the first stop>_<feed>_<trip>, so one board at the anchor is enough per day.

Run by hand when lines change or after a timetable change: python3 tools/lines_snapshot.py [YYYY-MM-DD of a weekday] [slug ...]
A few board requests per line and day with a pause, to stay light on the Transitous API (https://transitous.org/api/).
"""
import datetime
import json
import re
import sys
import time
from collections import Counter
from pathlib import Path
from zoneinfo import ZoneInfo

from places_snapshot import get

ROOT = Path(__file__).resolve().parent.parent
MAX_PAGES = 25  # pages of 100 board entries per day and kind; plenty for an airport, protects the API at big stations


def anchor(line):
    lat, lon = line["at"]
    for p in get("/api/v1/geocode", text=line["anchor"], language="en", place=f"{lat},{lon}", placeBias=10):
        if p["type"] == "STOP" and abs(p["lat"] - lat) < .05 and abs(p["lon"] - lon) < .05:
            return p
    return None


def board(stop_id, tz, day, arrivals, match):
    """All board entries of the line at the stop from 03:00 local time for 24 hours."""
    start = datetime.datetime.fromisoformat(f"{day}T03:00:00").replace(tzinfo=ZoneInfo(tz))
    end = start + datetime.timedelta(days=1)
    out, cursor = {}, None
    for _ in range(MAX_PAGES):
        q = {"stopId": stop_id, "n": 100, "radius": 200}
        if arrivals:
            q["arriveBy"] = "true"
        if cursor:
            q["pageCursor"] = cursor
        else:
            q["time"] = start.astimezone(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        d = get("/api/v5/stoptimes", **q)
        time.sleep(.5)
        last = None
        for st in d.get("stopTimes", []):
            t = st["place"].get("scheduledArrival" if arrivals else "scheduledDeparture") or st["place"].get("scheduledDeparture") or st["place"].get("scheduledArrival")
            last = datetime.datetime.fromisoformat(t.replace("Z", "+00:00"))
            if start <= last < end and match(st):
                out[st["tripId"]] = (st, last)
        cursor = d.get("nextPageCursor")
        if not cursor or not last or last >= end:
            break
    return out


def start_time(trip_id, fallback, tz):
    m = re.match(r"\d{8}_(\d\d:\d\d)_", trip_id)
    return m.group(1) if m else fallback.astimezone(ZoneInfo(tz)).strftime("%H:%M")


def one_run(stops, origin, dest):
    """Some feeds (Kraków 300, Riga 22) chain a vehicle's whole day into one trip. Keep one run from origin to dest."""
    start = None
    for i, stop in enumerate(stops):
        if stop["name"] == dest and start is not None:
            t0 = stops[start].get("dep", stops[start]["min"])
            return [{**{k: v for k, v in x.items() if k != "dep"}, "min": max(0, x["min"] - t0)} for x in stops[start:i + 1]]
        if stop["name"] == origin:
            start = i
    return [{k: v for k, v in x.items() if k != "dep"} for x in stops]


def sample(trip_id, origin, dest):
    t = get("/api/v5/trip", tripId=trip_id)
    time.sleep(.5)
    leg = next(l for l in t["legs"] if l.get("tripId"))
    t0 = datetime.datetime.fromisoformat(leg["startTime"].replace("Z", "+00:00"))
    def mins(p, key):
        return round((datetime.datetime.fromisoformat(p[key].replace("Z", "+00:00")) - t0).total_seconds() / 60)
    stops = [{"name": leg["from"]["name"], "min": 0, "lat": round(leg["from"]["lat"], 5), "lon": round(leg["from"]["lon"], 5)}]
    stops += [{"name": s["name"], "min": mins(s, "arrival" if s.get("arrival") else "departure"),
               "dep": mins(s, "departure" if s.get("departure") else "arrival"), "lat": round(s["lat"], 5), "lon": round(s["lon"], 5)}
              for s in leg.get("intermediateStops", [])]
    stops.append({"name": leg["to"]["name"], "min": mins(leg, "endTime"), "lat": round(leg["to"]["lat"], 5), "lon": round(leg["to"]["lon"], 5)})
    stops = one_run(stops, origin, dest)
    return {"stops": stops, "minutes": stops[-1]["min"], "operator": leg.get("agencyName"), "url": leg.get("agencyUrl"),
            "color": leg.get("routeColor"), "mode": leg.get("mode"), "long_name": leg.get("routeLongName") or None}


def line_snapshot(line, days):
    a = anchor(line)
    if not a:
        print("no anchor stop:", line["slug_en"])
        return None
    tz = a.get("tz") or "Europe/Vienna"
    op = line.get("operator", "").lower()
    def match(st):
        name = (st.get("displayName") or st.get("routeShortName") or "").strip()
        return name == line["line"] and op in (st.get("agencyName") or "").lower()
    result = {"anchor": {"name": a["name"], "lat": round(a["lat"], 5), "lon": round(a["lon"], 5)}, "tz": tz, "days": {}}
    trips_all = {}
    for kind, day in days.items():
        trips = board(a["id"], tz, day, False, match)
        trips.update(board(a["id"], tz, day, True, match))
        rows = []
        for tid, (st, t) in trips.items():
            rows.append({"id": tid, "from": st["tripFrom"]["name"], "to": st["tripTo"]["name"], "start": start_time(tid, t, tz)})
        result["days"][kind] = rows
        trips_all[kind] = rows
    week = trips_all.get("weekday") or next((r for r in trips_all.values() if r), [])
    if not week:
        print("no trips:", line["slug_en"])
        return None
    # directions: by destination, biggest first; small destinations (short runs) only if they have a few trips
    dest = Counter(r["to"] for rows in trips_all.values() for r in rows)
    keep = [d for d, n in dest.most_common() if n >= max(3, dest.most_common(1)[0][1] * .15)][:4]
    dirs = []
    for d in keep:
        rows = [r for rows in trips_all.values() for r in rows if r["to"] == d]
        origin = Counter(r["from"] for r in rows).most_common(1)[0][0]
        mid = sorted((r for r in rows if r["from"] == origin), key=lambda r: abs(int(r["start"][:2]) - 12))
        s = sample(mid[0]["id"], origin, d)
        times = {}
        for kind, rws in trips_all.items():
            times[kind] = sorted({r["start"] for r in rws if r["to"] == d and r["from"] == origin})
        other = sorted({r["from"] for r in rows if r["from"] != origin})
        dirs.append({"from": origin, "to": d, "times": times, "other_origins": other, **s})
    result["directions"] = dirs
    del result["days"]  # the raw trip list is only needed to build the directions; keeps the file small
    return result


def main():
    args = sys.argv[1:]
    day = args.pop(0) if args and re.fullmatch(r"\d{4}-\d\d-\d\d", args[0]) else None
    if not day:
        d = datetime.date.today() + datetime.timedelta(days=2)
        while d.weekday() not in (1, 2):  # Tuesday or Wednesday
            d += datetime.timedelta(days=1)
        day = d.isoformat()
    d0 = datetime.date.fromisoformat(day)
    sat = d0 + datetime.timedelta(days=(5 - d0.weekday()) % 7)
    days = {"weekday": day, "saturday": sat.isoformat(), "sunday": (sat + datetime.timedelta(days=1)).isoformat()}
    data = json.loads((ROOT / "tools" / "lines.json").read_text())
    path = ROOT / "tools" / "lines_snapshot.json"
    out = json.loads(path.read_text()) if path.is_file() else {"lines": {}}
    if not args:
        out["date"], out["days"] = day, days
    for line in data["lines"]:
        if args and line["slug_en"] not in args:
            continue
        try:
            s = line_snapshot(line, days)
        except Exception as e:  # one broken line must not stop the others
            print("failed:", line["slug_en"], e)
            s = None
        if s:
            if args:  # only some lines read again: they keep their own dates, the others stay as they are
                s["days"], s["read"] = days, datetime.date.today().isoformat()
            out["lines"][line["slug_en"]] = s
            print(line["slug_en"], [(x["from"], x["to"], len(x["times"]["weekday"])) for x in s["directions"]], flush=True)
            path.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")  # keep what we have if the run stops
        time.sleep(1)
    out["lines"] = {k: v for k, v in out["lines"].items() if k in {l["slug_en"] for l in data["lines"]}}
    path.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")


if __name__ == "__main__":
    main()

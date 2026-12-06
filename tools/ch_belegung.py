# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Expected crowding of Swiss trains (SBB, BLS, SOB, zb, Thurbo), one small file per day for the apps.

Source: opentransportdata.swiss, open data (terms "Open use. Must provide the source"), no key:
  - "Occupancy Forecast JSON Dataset": per operator and operating day each train number with its
    sections (departure station -> next station) and the expected occupancy for 1st and 2nd class,
    for the coming weeks, published every night;
  - "Service Points (actual date)": position (WGS84) of every station number.

Output ch/data/<YYYY-MM-DD>.txt.gz for today and the next two days (Zurich time), older days deleted,
in the same format as ns/data (tools/ns_bezetting.py), so the apps read both the same way:
  D|<operating day>|<source modified day>
  S|<station number>|<lat>|<lon>                      (only stations the trains of that day use)
  T|<train number>|<first station>|<to>,<occ>|...
Occupancy is the 2nd class forecast (most travellers): 2 many seats, 3 few seats, 4 standing room,
5 full, 0 unknown. There is no vehicle type or train length in this source.

Run: python3 tools/ch_belegung.py [--src <dir with occupancy zip and service point zip>] [--today YYYY-MM-DD]
"""
import argparse
import csv
import datetime as dt
import gzip
import io
import json
import re
import sys
import urllib.request
import zipfile
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "ch" / "data"
OCCUPANCY = "https://data.opentransportdata.swiss/en/dataset/occupancy-forecast-json-dataset/permalink"
SERVICE_POINTS = "https://data.opentransportdata.swiss/en/dataset/service-points-actual-date/permalink"
DAYS = 3
LEVELS = {"manySeatsAvailable": "2", "fewSeatsAvailable": "3", "standingRoomOnly": "4",
          "crushedStandingRoomOnly": "5", "full": "5", "notAcceptingPassengers": "5"}


def station_positions(zip_bytes: bytes):
    """Station number ("8503000") -> (lat, lon) from the service point CSV."""
    with zipfile.ZipFile(io.BytesIO(zip_bytes)) as z:
        name = next(n for n in z.namelist() if n.endswith(".csv"))
        text = z.read(name).decode("utf-8-sig")
    out = {}
    for r in csv.DictReader(io.StringIO(text), delimiter=";"):
        try:
            lat, lon = float(r["wgs84North"]), float(r["wgs84East"])
        except (KeyError, ValueError):
            continue
        if r.get("number") and lat and lon:
            out[r["number"]] = (lat, lon)
    return out


def level(section):
    for o in section.get("expectedDepartureOccupancies", []):
        if o.get("fareClass") == "secondClass":
            return LEVELS.get(o.get("occupancyLevel"), "0")
    return "0"


def render(trains, coords):
    """trains: {number: [sections in order]} -> body text (S and T lines)."""
    lines, used = [], set()
    for number in sorted(trains, key=int):
        secs = trains[number]
        first = secs[0]["departureStationId"]
        parts = [f"T|{number}|{first}"]
        used.add(first)
        for s in secs:
            to = s["destinationStationId"]
            used.add(to)
            parts.append(f"{to},{level(s)}")
        lines.append("|".join(parts))
    head = [f"S|{c}|{coords[c][0]:.5f}|{coords[c][1]:.5f}" for c in sorted(used) if c in coords]
    return "\n".join(head + lines) + "\n"


def day_files(occupancy_zip: bytes, coords, days):
    """{day: body} for the wanted operating days; train numbers are unique across the operators."""
    out = {}
    with zipfile.ZipFile(io.BytesIO(occupancy_zip)) as z:
        for day in days:
            trains = {}
            for name in sorted(n for n in z.namelist() if n.startswith(f"{day}/") and n.endswith(".json")):
                data = json.loads(z.read(name))
                for t in data.get("trains", []):
                    number = str(t.get("trainNumber", "")).strip()
                    secs = [s for s in t.get("sections", [])
                            if re.fullmatch(r"\d+", str(s.get("departureStationId", "")))
                            and re.fullmatch(r"\d+", str(s.get("destinationStationId", "")))]
                    if number.isdigit() and secs and number not in trains:
                        trains[number] = secs
            if trains:
                out[day] = render(trains, coords)
    return out


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Publit website build"})
    with urllib.request.urlopen(req, timeout=300) as r:
        return r.read()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", help="directory with occupancyforecastjson.zip and the service point zip (offline run)")
    ap.add_argument("--today", help="YYYY-MM-DD (default: today in Zurich)")
    a = ap.parse_args()
    today = dt.date.fromisoformat(a.today) if a.today else dt.datetime.now(ZoneInfo("Europe/Zurich")).date()
    days = [(today + dt.timedelta(days=i)).isoformat() for i in range(DAYS)]

    if a.src:
        src = Path(a.src)
        occ = (src / "occupancyforecastjson.zip").read_bytes()
        points = next(src.glob("*service-point*.zip")).read_bytes()
    else:
        occ, points = fetch(OCCUPANCY), fetch(SERVICE_POINTS)

    coords = station_positions(points)
    if len(coords) < 1000:
        raise SystemExit(f"Only {len(coords)} stations with a position: service point CSV changed?")
    files = day_files(occ, coords, days)
    if not files:
        print(f"No data for {days[0]}..{days[-1]}: keeping the old files")
        return
    OUT.mkdir(parents=True, exist_ok=True)
    for day, body in files.items():
        text = f"D|{day}|{today.isoformat()}\n{body}"
        # mtime 0: the same content gives the same bytes (no empty commits).
        data = gzip.compress(text.encode("utf-8"), compresslevel=9, mtime=0)
        (OUT / f"{day}.txt.gz").write_bytes(data)
        print(f"{day}: {text.count(chr(10) + 'T|')} trains, {len(data) // 1024} KB")
    for old in OUT.glob("*.txt.gz"):
        if old.name[:10] < days[0]:
            old.unlink()


if __name__ == "__main__":
    sys.exit(main())

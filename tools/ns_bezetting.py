# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Expected crowding and train length of NS trains, one small file per day for the apps.

Source: NDOV Loket (https://data.ndovloket.nl), open data under CC0:
  - bezetting/ns/OC_NS_<YYYYMMDD>.csv.gz: per train number and section the expected occupancy
    (NS scale 1-5, see "Publicatiedocument Bezetting NS 1.0") with vehicle type and number of coaches,
    for the next ~10 operating days, published every night;
  - ns/ns-latest.zip (IFF timetable): stations.dat with each station code's position (Rijksdriehoek).

Output ns/data/<YYYY-MM-DD>.txt.gz for today and the next two days (Amsterdam time), older days deleted:
  D|<operating day>|<source file date>
  S|<station code>|<lat>|<lon>                       (only stations the trains of that day use)
  T|<train number>|<first station>|<to>,<occ>[,<vehicle type>,<coaches>]|...
Each section names the station it runs to and its occupancy (2 many seats, 3 few seats, 4 standing room,
5 full; 1 is folded into 2 as NS does). Vehicle type and coaches are written only where they change;
an unknown vehicle is written as ",?,0". The apps match a ride by train number and the stations nearest
to where the user boards and gets off.

Run: python3 tools/ns_bezetting.py [--src <dir with downloaded files>] [--today YYYY-MM-DD]
"""
import argparse
import csv
import datetime as dt
import gzip
import io
import re
import sys
import urllib.request
import zipfile
from collections import defaultdict
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "ns" / "data"
BASE = "https://data.ndovloket.nl"
DAYS = 3


def rd_to_wgs84(x, y):
    """Rijksdriehoek (EPSG:28992) to WGS84, the usual polynomial approximation (about 1 m)."""
    dx, dy = (x - 155000) * 1e-5, (y - 463000) * 1e-5
    k = [(0, 1, 3235.65389), (2, 0, -32.58297), (0, 2, -0.24750), (2, 1, -0.84978), (0, 3, -0.06550),
         (2, 2, -0.01709), (1, 0, -0.00738), (4, 0, 0.00530), (2, 3, -0.00039), (4, 1, 0.00033), (1, 1, -0.00012)]
    l = [(1, 0, 5260.52916), (1, 1, 105.94684), (1, 2, 2.45656), (3, 0, -0.81885), (1, 3, 0.05594),
         (3, 1, -0.05607), (0, 1, 0.01199), (3, 2, -0.00256), (1, 4, 0.00128), (0, 2, 0.00022),
         (2, 0, -0.00022), (5, 0, 0.00026)]
    lat = 52.15517440 + sum(c * dx ** p * dy ** q for p, q, c in k) / 3600
    lon = 5.38720621 + sum(c * dx ** p * dy ** q for p, q, c in l) / 3600
    return lat, lon


def stations(iff_zip: bytes):
    """Station code -> (lat, lon) from the IFF stations.dat (coordinates in units of 10 m)."""
    with zipfile.ZipFile(io.BytesIO(iff_zip)) as z:
        text = z.read("stations.dat").decode("latin-1")
    out = {}
    for line in text.splitlines()[1:]:
        f = [p.strip() for p in line.split(",")]
        if len(f) < 10 or not f[7].isdigit() or not f[8].isdigit():
            continue
        x, y = int(f[7]) * 10, int(f[8]) * 10
        if x == 0 or y == 0:
            continue
        out[f[1].lower()] = rd_to_wgs84(x, y)
    return out


def day_files(occupancy_csv: bytes, coords, days):
    """{day: text} for the wanted operating days."""
    rows = defaultdict(lambda: defaultdict(list))
    for r in csv.DictReader(io.StringIO(gzip.decompress(occupancy_csv).decode("latin-1"))):
        day = r["OperatingDay"]
        if day not in days or r.get("ReinforcementNumber", "0") not in ("", "0"):
            continue
        if not r["JourneyNumber"].isdigit():
            continue
        rows[day][int(r["JourneyNumber"])].append(r)
    return {day: render(day, rows[day], coords) for day in days if rows.get(day)}


def render(day, trains, coords):
    lines, used = [], set()
    for number in sorted(trains):
        segs = sorted(trains[number], key=lambda r: int(r["TimingLinkOrder"]))
        first = segs[0]["UserStopCodeBegin"].lower()
        parts = [f"T|{number}|{first}"]
        used.add(first)
        last = None
        for s in segs:
            to = s["UserStopCodeEnd"].lower()
            used.add(to)
            occ = s["Occupancy"].strip()
            occ = "2" if occ == "1" else occ
            if occ not in ("0", "2", "3", "4", "5"):
                occ = "0"
            vt = re.sub(r"[|,]", " ", s.get("VehicleType", "")).strip()
            n = s.get("TotalNumberOfCoaches", "").strip()
            comp = (vt, n) if vt and vt.lower() != "onbekend" and n.isdigit() and int(n) > 0 else ("?", "0")
            parts.append(f"{to},{occ}" + (f",{comp[0]},{comp[1]}" if comp != last else ""))
            last = comp
        lines.append("|".join(parts))
    head = [f"S|{c}|{coords[c][0]:.5f}|{coords[c][1]:.5f}" for c in sorted(used) if c in coords]
    return "\n".join(head + lines) + "\n"


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Publit website build"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def latest_name(listing: str):
    names = sorted(set(re.findall(r"OC_NS_(\d{8})\.csv\.gz", listing)))
    if not names:
        raise SystemExit("No NS occupancy file in the NDOV listing")
    return names[-1]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", help="directory with OC_NS_<date>.csv.gz and ns-latest.zip (offline run)")
    ap.add_argument("--today", help="YYYY-MM-DD (default: today in Amsterdam)")
    a = ap.parse_args()
    today = dt.date.fromisoformat(a.today) if a.today else dt.datetime.now(ZoneInfo("Europe/Amsterdam")).date()
    days = [(today + dt.timedelta(days=i)).isoformat() for i in range(DAYS)]

    if a.src:
        src = Path(a.src)
        stamp = latest_name(" ".join(p.name for p in src.glob("OC_NS_*.csv.gz")))
        occ, iff = (src / f"OC_NS_{stamp}.csv.gz").read_bytes(), (src / "ns-latest.zip").read_bytes()
    else:
        stamp = latest_name(fetch(f"{BASE}/bezetting/ns/").decode("latin-1"))
        occ, iff = fetch(f"{BASE}/bezetting/ns/OC_NS_{stamp}.csv.gz"), fetch(f"{BASE}/ns/ns-latest.zip")

    coords = stations(iff)
    if len(coords) < 300:
        raise SystemExit(f"Only {len(coords)} stations with a position: stations.dat changed?")
    files = day_files(occ, coords, set(days))
    if not files:
        print(f"No data for {days[0]}..{days[-1]} in OC_NS_{stamp}: keeping the old files")
        return
    OUT.mkdir(parents=True, exist_ok=True)
    source_day = f"{stamp[:4]}-{stamp[4:6]}-{stamp[6:]}"
    for day, body in files.items():
        text = f"D|{day}|{source_day}\n{body}"
        # mtime 0: the same content gives the same bytes (no empty commits).
        data = gzip.compress(text.encode("utf-8"), compresslevel=9, mtime=0)
        (OUT / f"{day}.txt.gz").write_bytes(data)
        print(f"{day}: {text.count(chr(10) + 'T|')} trains, {len(data) // 1024} KB")
    for old in OUT.glob("*.txt.gz"):
        if old.name[:10] < days[0]:
            old.unlink()


if __name__ == "__main__":
    sys.exit(main())

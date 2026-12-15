# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Station exits of Europe from OpenStreetMap, one small file per tile for the Publit apps.

Why: the apps and the AI tool station_exits asked public Overpass servers for the doors around a station.
Those were down or blocked for days (Dec 2026), so the exit number ("Take exit B2") often did not show.
Now the apps read publit.eu/exits/v1/<tile>.json first and ask Overpass only where no file exists.

Input: entrances filtered from the Geofabrik Europe extract with osmium (see .github/workflows/exits.yml):
  osmium tags-filter -R n/railway=subway_entrance,train_station_entrance n/public_transport=entrance
  osmium export -f geojsonseq --add-unique-id=type_id
Output: exits/v1/<tile>.json, tile = floor(lat * 4) "_" floor(lon * 4) (0.25 degrees). An entrance within
MARGIN_M of a tile's edge is also in the neighbour tile, so one file covers 250 m around any point in it.

  {"v": 1, "date": "2026-12-15", "license": "ODbL-1.0", "attribution": "© OpenStreetMap contributors",
   "entrances": [{"id": 123, "lat": 48.2, "lon": 16.37, "ref": "B2", "name": "Graben",
                  "wheelchair": "yes", "elevator": true, "escalator": true, "level": "-1"}, ...]}

`ref` is the first of ref, local_ref, ref:entrance as mapped (the apps clean it), missing keys are left out.
Doors that are private, closed (access=no) or emergency exits are left out. The data is a derived database
of OpenStreetMap and stays under the ODbL (exits/README.md).
"""
import datetime
import json
import math
import sys
from pathlib import Path

TILES_PER_DEGREE = 4
MARGIN_M = 300.0
# Fewer entrances than this means the download or filter broke: keep the old files.
MIN_ENTRANCES = 10000


def tile(lat: float, lon: float) -> str:
    return f"{math.floor(lat * TILES_PER_DEGREE)}_{math.floor(lon * TILES_PER_DEGREE)}"


def tiles_for(lat: float, lon: float) -> set:
    """The tile of the point and every neighbour whose edge is closer than MARGIN_M."""
    dlat = MARGIN_M / 111_320.0
    dlon = MARGIN_M / (111_320.0 * max(math.cos(math.radians(lat)), 0.01))
    return {tile(lat + a, lon + b) for a in (-dlat, 0.0, dlat) for b in (-dlon, 0.0, dlon)}


def entrance(feature: dict):
    geom = feature.get("geometry") or {}
    if geom.get("type") != "Point":
        return None
    lon, lat = geom["coordinates"][:2]
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        return None
    tags = feature.get("properties") or {}
    if tags.get("access") in ("private", "no") or tags.get("entrance") == "emergency":
        return None
    fid = str(feature.get("id", ""))
    if not fid.startswith("n") or not fid[1:].isdigit():
        return None
    e = {"id": int(fid[1:]), "lat": round(lat, 7), "lon": round(lon, 7)}
    ref = tags.get("ref") or tags.get("local_ref") or tags.get("ref:entrance")
    if ref and ref.strip():
        e["ref"] = ref.strip()
    if tags.get("name", "").strip():
        e["name"] = tags["name"].strip()
    if tags.get("wheelchair") in ("yes", "no", "limited"):
        e["wheelchair"] = tags["wheelchair"]
    if tags.get("elevator") == "yes" or tags.get("entrance") == "elevator":
        e["elevator"] = True
    if tags.get("conveying"):
        e["escalator"] = True
    if tags.get("level", "").strip():
        e["level"] = tags["level"].strip()
    return e


def read(path: Path):
    with path.open(encoding="utf-8") as f:
        for line in f:
            line = line.strip().lstrip("\x1e")
            if line:
                e = entrance(json.loads(line))
                if e:
                    yield e


def main(source: str, out_dir: str, date: str = None) -> int:
    out = Path(out_dir)
    date = date or datetime.date.today().isoformat()
    by_tile: dict = {}
    count = 0
    for e in read(Path(source)):
        count += 1
        for t in tiles_for(e["lat"], e["lon"]):
            by_tile.setdefault(t, []).append(e)
    minimum = int(MIN_ENTRANCES if len(sys.argv) < 4 else sys.argv[3])
    if count < minimum:
        print(f"Only {count} entrances (< {minimum}): not written", file=sys.stderr)
        return 1
    out.mkdir(parents=True, exist_ok=True)
    changed = 0
    for t, items in by_tile.items():
        items.sort(key=lambda e: e["id"])
        path = out / f"{t}.json"
        old = json.loads(path.read_text()) if path.exists() else None
        if old and old.get("entrances") == items:
            continue  # unchanged: keep its date, so git sees no change
        body = {"v": 1, "date": date, "license": "ODbL-1.0", "attribution": "© OpenStreetMap contributors",
                "entrances": items}
        path.write_text(json.dumps(body, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
        changed += 1
    removed = 0
    for path in out.glob("*.json"):
        if path.stem not in by_tile:
            path.unlink()
            removed += 1
    print(f"{count} entrances in {len(by_tile)} tiles: {changed} written, {removed} removed")
    return 0


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit("usage: exits.py <entrances.geojsonseq> <out dir> [min entrances]")
    sys.exit(main(sys.argv[1], sys.argv[2]))

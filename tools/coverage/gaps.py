#!/usr/bin/env python3
# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Findet Luecken pro Verkehrsmittel: europaeische Staedte ab 200.000 Einwohnern (Natural Earth pop_max) und alle
Hauptstaedte, Haltestellen bei Transitous (/api/v1/map/stops, nach Verkehrsmittel) gegen Linien in OpenStreetMap
(Overpass, route=subway/tram/light_rail/ferry/train/bus und highway=bus_stop) im Umkreis von 4-8 km.
Ergebnis ist eine Kandidatenliste fuer tools/coverage/cities.json ("partial"), jede Zeile von Hand pruefen.
Laeuft von Hand, nicht im Workflow (Overpass braucht ca. 40 Min. fuer 313 Staedte).

    python3 tools/coverage/gaps.py --places pp.geojson          # schreibt gaps-scan.json, druckt die Luecken
"""
import argparse, json, math, time, urllib.request, urllib.parse, os, concurrent.futures as cf, collections

EU = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE GB NO IS CH LI AD MC SM AL BA ME MK RS XK MD UA BY TR GE AM AZ'.split()
OV = 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'  # overpass-api.de ist aus manchen Netzen gesperrt
TR = 'https://api.transitous.org/api/v1/map/stops'
MCLS = {'SUBWAY': 'M', 'METRO': 'M', 'TRAM': 'T', 'FERRY': 'F', 'BUS': 'C', 'TROLLEYBUS': 'C',
        'SUBURBAN': 'S', 'REGIONAL_RAIL': 'R', 'REGIONAL_FAST_RAIL': 'R', 'RAIL': 'R', 'LONG_DISTANCE': 'R',
        'HIGHSPEED_RAIL': 'R', 'NIGHT_RAIL': 'R', 'COACH': 'K'}
OSM = ['subway', 'tram', 'light_rail', 'ferry', 'train', 'bus', 'trolleybus', 'monorail']
def get(url, data=None, tries=4):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, data=data, headers={'User-Agent': 'publit-coverage-check'})
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.load(r)
        except Exception as e:
            err = e; time.sleep(5 * (i + 1))
    raise err


def radius(pop):
    return 8000 if pop >= 1500000 else 6000 if pop >= 600000 else 4000


def scan(c):
    lat, lon, r = c['lat'], c['lon'], c['r']
    dlat = r / 111320; dlon = r / (111320 * math.cos(math.radians(lat)))
    stops = get(f'{TR}?min={lat-dlat:.5f},{lon-dlon:.5f}&max={lat+dlat:.5f},{lon+dlon:.5f}')
    modes = collections.Counter()
    for s in stops:
        if (s['lat'] - lat) ** 2 + ((s['lon'] - lon) * math.cos(math.radians(lat))) ** 2 > (r / 111320) ** 2:
            continue
        for m in set(MCLS.get(x, '?') for x in s.get('modes', [])):
            modes[m] += 1
    q = '[out:json][timeout:120];' + ''.join(f'rel(around:{r},{lat},{lon})[type=route][route={t}];out count;' for t in OSM)
    q += f'node(around:{r},{lat},{lon})[highway=bus_stop];out count;'
    osm = get(OV, urllib.parse.urlencode({'data': q}).encode())
    c['osm'] = dict(zip(OSM + ['bus_stop'], (int(e['tags']['total']) for e in osm['elements'])))
    c['tr'] = dict(modes)
    return c


def gaps(c):
    o, t, g = c['osm'], c['tr'], {}
    if o['subway'] + o['monorail'] and not t.get('M') and not (t.get('S', 0) > 10 and o['subway'] <= 2):
        g['M'] = f"OSM {o['subway']} U-Bahn-Linien, Transitous keine Metro-Halte"
    if (o['tram'] or (o['light_rail'] and not t.get('M'))) and not t.get('T'):
        g['T'] = f"OSM {o['tram'] + o['light_rail']} Tram-/Stadtbahnlinien, Transitous keine"
    if o['ferry'] >= 2 and not t.get('F'):
        g['F'] = f"OSM {o['ferry']} Faehrlinien, Transitous keine"
    if o['bus'] + o['trolleybus'] >= 10 and o['bus_stop'] >= 50 and t.get('C', 0) < 0.25 * o['bus_stop']:
        g['C'] = f"OSM {o['bus_stop']} Bushalte, Transitous {t.get('C', 0)}"
    if o['train'] >= 3 and not (t.get('S', 0) + t.get('R', 0)):
        g['S'] = f"OSM {o['train']} Zuglinien, Transitous keine Bahnhalte"
    return g


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--places', required=True, help='Natural Earth ne_10m_populated_places_simple.geojson')
    ap.add_argument('--out', default='gaps-scan.json')
    a = ap.parse_args()
    cities = []
    for f in json.load(open(a.places))['features']:
        p = f['properties']; pop = p.get('pop_max') or 0
        if p.get('iso_a2') in EU and (pop >= 200000 or p.get('adm0cap')):
            cities.append({'name': p['name'].replace('‎', ''), 'iso': p['iso_a2'], 'pop': pop,
                           'lat': p['latitude'], 'lon': p['longitude'], 'r': radius(pop)})
    done = {(c['name'], c['iso']): c for c in (json.load(open(a.out)) if os.path.exists(a.out) else [])}
    todo = [c for c in cities if (c['name'], c['iso']) not in done]
    with cf.ThreadPoolExecutor(6) as ex:
        for fu in cf.as_completed([ex.submit(scan, c) for c in todo]):
            try:
                c = fu.result(); done[(c['name'], c['iso'])] = c
            except Exception as e:
                print('Fehler (spaeter erneut starten):', e)
            json.dump(list(done.values()), open(a.out, 'w'), ensure_ascii=False)
    res = sorted(done.values(), key=lambda c: -c['pop'])
    for c in res:
        g = gaps(c)
        if g:
            print(f"{c['name']} ({c['iso']}, {c['pop'] // 1000}k): " + '; '.join(f'{k}: {v}' for k, v in g.items()))


if __name__ == '__main__':
    main()

<!-- SPDX-License-Identifier: LicenseRef-AllRightsReserved -->
<!-- SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich -->

# Station exits of Europe (from OpenStreetMap)

`v1/<tile>.json` holds the entrances and exits of metro and railway stations in Europe, as mapped in
OpenStreetMap (`railway=subway_entrance`, `railway=train_station_entrance`, `public_transport=entrance`), with
the number or name on the sign. The Publit apps and Publit's AI tool `station_exits` read them to say
"Take exit B2". Made once a month by `tools/exits.py` (workflow `exits.yml`) from the Geofabrik Europe extract or, when Geofabrik cannot be reached, the whole OpenStreetMap planet file (then worldwide).

A tile is 0.25° × 0.25°, named `floor(lat × 4)_floor(lon × 4)` (Vienna Stephansplatz: `192_65`). Doors near a
tile's edge are also in the neighbour tile, so one file covers 250 m around any point inside it. No file: no
entrances mapped there.

**Licence of the data:** © OpenStreetMap contributors. This is a derived database of OpenStreetMap, available
under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/)
(<https://www.openstreetmap.org/copyright>). The ODbL covers the JSON files in `v1/` only, not the rest of
this site.

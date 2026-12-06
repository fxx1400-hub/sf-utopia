# SF Utopia – Digital twin (3D)

## Open it

- **Start:** double-click `index.html`. It runs without a server but needs internet for MapLibre GL and the base map.
- **Map library:** MapLibre GL JS 5.6.0 via unpkg
- **Base map:** OpenFreeMap "positron", data © OpenMapTiles and OpenStreetMap
- **Today / Plan:** "Today" shows San Francisco as it is. "Plan" shows our plan once `data/plan.js` exists (see below).
- **Every hazard at its worst:** one switch per hazard, in the order of the organisers' slide: river flood, storm tide + sea level 2100, heat 2041–2060, earthquake + liquefaction, landslide, plus wildfire (scored in our city). "Trigger the worst case" switches all of them on.
- **What still stands:** buildings in a switched-on zone turn red. In Plan view, buildings on land we return to nature turn green and flat; new districts stand in green.
- **Click:** a building shows its id, height and zones. A project in the plan shows every number it carries, with its receipt.

## Files and where they come from

All data comes from `../exports/` (call_ids in `../exports/call-ids.md`). City boundary: ref `1300ada288c22594`.

| File / item | Content | Source | call_id |
|---|---|---|---|
| `data/buildings.js` (18.8 MB) | 162,801 buildings: id, height (`height_m`), zone flags | `buildings_9bb4b887.geojson`, `buildings_539cac13.geojson`, `buildings_4aba326b.geojson`, `buildings_b3850dbd.geojson` (Overture 2026-11-18.0, ODbL 1.0) | `62342ea5a7acf8e3`, `d1842d2b6d7c2d81`, `6f0d350095c10313`, `0fadbafeb0b5de58` |
| `data/hazards.js`, landslide | band `landslide:in_zone` (100 m) | `grid_100m_3f421a52.tif` | `0142b4843f63cc58` |
| `data/hazards.js`, liquefaction | band `liquefaction:in_zone` (100 m) | `grid_100m_3f421a52.tif` | `0142b4843f63cc58` |
| `data/hazards.js`, wildfire | band `wildfire:in_zone` (**20 m**) | `grid_20m_8a612021.tif` | `2e405853ac9f0788` |
| `data/hazards.js`, storm tide + sea level | band `flood_coast`, share of cell in zone (100 m) | `grid_100m_8fb0553d.tif` | `bc307c3712cc0f6a` |
| `data/hazards.js`, river flood | band `flood_river:in_zone` (100 m) | `grid_100m_8fb0553d.tif` | `bc307c3712cc0f6a` |
| `data/boundary.js` | city boundary (land only, incl. Treasure/Yerba Buena Island), used for the city-wide earthquake and heat tint | `../sf-boundary.geojson` (US Census cb_2023, GEOID 06075), saved as ref `1300ada288c22594` | `14b31253187638bf` |
| Panel: people and built footprint in each zone | `residents_in_zone`, `built_m2_in_zone` per hazard | `check_city` | `61215bd196d80e46` |
| Panel: heat | 0.1–0.5 days a year above 35 °C (2041–2060, SSP5-8.5) | `read_sites` | `6c4e93c33164c8b9` |

Built with `../tools/build_twin.py` (`python -I build_twin.py ../exports ../twin`).

## Earthquake and heat

- **Earthquake shaking** (≥ 0.1 g, 475-year, 5 km cells) covers the whole city: all 831,816 residents (`check_city`, `61215bd196d80e46`). It is scored through liquefaction (class 4–5 and ≥ 0.1 g), so the switch "Earthquake + liquefaction" shows the liquefaction zone plus a light city-wide tint for shaking.
- **Heat** (days above 35 °C, 2041–2060) comes in cells of about 28 km, so it describes the city's climate, not single streets. 0 residents are in the hot-days zone today. The switch shows a light city-wide tint.

## Processing steps

1. **Buildings:**
   - The four files were merged. Only `id` and `height_m` are kept, height rounded to 0.1 m.
   - Shapes simplified with shapely (tolerance 0.000005°, about 0.5 m, topology preserved).
   - Coordinates stored as whole micro-degree steps (about 0.1 m). This keeps the file under 50 MB; the page unpacks it again.
2. **Heights:** 6,124 buildings have no height in the data. They are shown flat; no height is made up.
3. **Zone per building:** a building counts as "in the zone" when a point inside it (shapely `representative_point`) lies in a grid cell with a zone share > 0.
4. **Hazard layers:** each zone band is a transparent PNG layer. Opacity grows with the cell's share in the zone. Cells with share 0 and cells outside the boundary are invisible. Placement comes from the GeoTIFF georeference (EPSG:4326).

## Buildings per zone (our own count, centre-point method)

| Hazard | Buildings |
|---|---|
| Landslide | 78,532 |
| Liquefaction | 20,020 |
| Wildfire | 18,831 |
| Storm tide + sea level | 1,305 |
| River flood | 80 |
| at least one zone (all switched on) | 102,808 |

This is a **number of buildings**, not the same measure as `check_city`. The score uses residents and built footprint in m² from `check_city`; the panel shows those.

## Plan layer (`data/plan.js`)

`window.PLAN` is a GeoJSON FeatureCollection. Each feature has a `kind`:

- `district`: people live here. Carries `residents`, `built_m2` (footprint), `floors`, `floor_area_m2`, `height_m` (display height), `call_id` or `source`.
- `cleared`: land returned to nature (marsh, forest). Buildings on it are hidden in Plan view.
- `project`: anything else (shelters, solar, wind, sensors …), as a point or polygon.

Optional: `name`, `project` (e.g. "A", "Smart: power"), `note`, `color`. A click shows every property of the feature; nothing is added by the page.
Optional `window.PLAN_BALANCE = { l: { residents, built_m2, call_id }, q: …, w: …, c: …, r: … }`: plan numbers per hazard from `read_sites`, shown next to today's numbers.
The panel adds up `residents` over all features and checks it against 831,816 ("Everyone stays").

## Limits

- Landslide and liquefaction are 1 km classes in the source data, so their zones look blocky.
- The PNG layers are laid linearly onto the Web Mercator map. Over the 15 km of the city that shifts them by a few metres at most.
- Buildings with height from Overture (`height_source`): 156,677 of 162,801.

## Live Twin (`live.html`)

A copy of `index.html` with a liquid-glass design and scenario playback. `index.html` stays as it was.
Files: `live.html`, `live.css`, `live.js`; same data files as above.

- **Three live scenarios:** Earthquake + liquefaction, Landslide, Wildfire. These are the three hazards with the most residents in the zone after the city-wide shaking (check_city `61215bd196d80e46`: 318,356 · 92,572 · 86,057).
- **Trigger the worst case** plays all three one after the other, then switches all six hazards on.
- **Live feed** (right) opens while a scenario plays. It shows:
  - a clock and a progress bar
  - a "drone" view: a second 3D map circling the hotspot. It is a simulated camera, not real footage.
  - buildings hit, counting up
  - a chart of buildings hit over the playback
  - an event log
- **What is data:** the zones, the building count per zone (own count), the hotspot (the ~400 m cell with the most zone buildings, computed in the browser), and people and footprint in the zone (`check_city`, shown only when the scenario ends).
- **What is illustrative:** the order and speed in which buildings light up, and the camera. PangeAI zones are static maps, not simulations of how an event unfolds.
  - Earthquake: a ring wave from the map centre (no epicentre is modelled) and a screen shake.
  - Landslide: whole 1 km cells switch in random order.
  - Wildfire: spreads outward from the densest wildfire cell, with a glow layer.
- Playback runs 15 s per scenario. "Skip" jumps to the end state.
- **Look:** light base map in the style of Apple Maps (OpenFreeMap "positron", recoloured in the browser) with light liquid-glass panels.
- **Drone close-up:** the drone view flies close to the most recent building hit near the hotspot (about street level) and shows its height from Overture. It is still a 3D model, not real footage.
- **Destruction in the drone view (illustrative):**
  - Earthquake: buildings shake, collapse to rubble, and a dust cloud rises; the camera shakes.
  - Wildfire: buildings glow orange, burn down to dark ruins, with flames and smoke.
  - Landslide: buildings slide about 70 m and sink, leaving empty lots and a dust trail. The direction is the same within each 1 km cell; no slope data is used.
  - Which buildings are hit comes from the zone flags. The way it looks is made up for the playback.
- **Speed:**
  - Flames, smoke and dust are drawn on a 2D canvas over the drone view, not as map data.
  - A sliding block moves as one layer: it is loaded when the scenario starts and is then only shifted, not re-tiled.
  - The drone renders at pixel ratio 1, without labels, and with at most 4,000 buildings.
  - During playback the main map does not rotate, renders at pixel ratio 1.25 at most, and updates buildings at about 20 Hz.
- **"Breaking · Scenario" banner and ticker:**
  - The ticker shows only data from above: building count, people and footprint from `check_city`, and the hotspot.
  - It ends with "scenario playback of hazard maps, not real news".

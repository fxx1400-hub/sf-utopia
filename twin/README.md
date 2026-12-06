# RSI City – Digital twin (3D)

## Open it

- **Start:** double-click `index.html`. It runs without a server but needs internet for MapLibre GL and the base map.
- **Map library:** MapLibre GL JS 5.6.0 via unpkg
- **Base map:** OpenFreeMap "positron", data © OpenMapTiles and OpenStreetMap
- **Today / Plan:** "Today" (start view) shows San Francisco as it is, every building light grey in 3D. "Plan" shows our submitted plan from `data/plan.js` (see below).
- **Loading:** the page shows "Loading 162,801 buildings…" until the buildings are drawn. The map itself is ready first; cutting the 162,801 buildings into map tiles takes the browser longer (in our headless test with software rendering 30–40 s, faster on a normal computer). Online, `data/buildings.js` comes gzip-compressed (8.6 MB).
- **Switches:** a click anywhere on a hazard row (text, colour mark or the switch) turns the hazard on or off.
- **Every hazard at its worst:** one switch per hazard, in the order of the organisers' slide: river flood, storm tide + sea level 2100, heat 2041–2060, earthquake + liquefaction, landslide, plus wildfire (scored in our city). "Trigger the worst case" switches all of them on.
- **What still stands:** buildings in a switched-on zone turn red. In Plan view, buildings on land we return to nature are gone, kept districts show their real buildings unchanged; new districts (D) are drawn as Cool Blocks (perimeter rings around green courtyards) or today's footprints at ≥ 5 floors, and towers keep their height (illustrative massing). A district cell's outline turns red if the cell touches a switched-on zone (none does). Switched-on zones are drawn as outline + hatching on top of the plan, so they stay visible over the nature colours.
- **Click:** a building shows its id, height and zones. A plan element shows the numbers it carries in `data/plan.js`, with its receipt.

## Files and where they come from

All data comes from [`../data/exports/`](../data/exports/) (call_ids in [`../data/README.md`](../data/README.md)). City boundary: ref `1300ada288c22594`.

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

Built with [`../tools/build_twin.py`](../tools/build_twin.py) (`python -I tools/build_twin.py data/exports twin`, run from the repo root).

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

| Hazard | Buildings | Log |
|---|---|---|
| Landslide | 78,532 | [L292](../data/call-log.csv?plain=1#L292) |
| Liquefaction | 20,020 | [L293](../data/call-log.csv?plain=1#L293) |
| Wildfire | 18,831 | [L294](../data/call-log.csv?plain=1#L294) |
| Storm tide + sea level | 1,305 | [L295](../data/call-log.csv?plain=1#L295) |
| River flood | 80 | [L296](../data/call-log.csv?plain=1#L296) |
| at least one zone (all switched on) | 102,808 | [L297](../data/call-log.csv?plain=1#L297) |

The wildfire scenario's hotspot (487 buildings in one ~400 m cell) is [L298](../data/call-log.csv?plain=1#L298).

This is a **number of buildings**, not the same measure as `check_city`. The score uses residents and built footprint in m² from `check_city`; the panel shows those.

## Highlights (both pages)

The panel's **Highlights** buttons fly the camera to a place, switch Plan view and the matching layers on, and show a card with 1–2 sentences and numbers read from `data/plan.js` (`PLAN_META.key`, from `data/konzept_zahlen.json`, with their call-log rows): Cool Blocks Mission / SoMa / Sunset, Solar marsh (with boardwalks and memory posts), Windmill Gate, Forest + fire-edge mosaic, Warning chain (plays it), Downtown "Towers stay", and "Why it stays liveable". The transit band is labelled "10 min walk to rail" (800 m; wording L284), safe harbours get 500 m rings from zoom 14, and the Plan panel shows "81.4 % live within a 10-minute walk of rail · 94.3 % within 500 m of a shelter". Cool Block courtyards have light footpaths (drawing only).

## Plan layer (`data/plan.js`, `plan-layer.js`)

`data/plan.js` is built with `../tools/build_plan_js.py` (`python -I tools/build_plan_js.py data/exports twin/data/plan.js`, run from the repo root). Every number is read from `../data/konzept_zahlen_plan.geojson`, `../data/konzept_zahlen.json` and `../data/plan_balance.json`; the script stops if they disagree (residents, areas, wind sites, safe harbours, substations, no element on a home cell).
`plan-layer.js` draws it. Both pages load it (`index.html` and `live.html`), so the plan looks the same in both; Felix' scenarios and the drone view in `live.js` are unchanged.

| Global | Content |
|---|---|
| `window.PLAN` | GeoJSON FeatureCollection. `kind` = `district` / `cleared` / `project`, `layer` says how it is drawn. |
| `window.PLAN_TRANSIT` | Transit band: 800 m around `subway` and `light_rail` lines of `railways_e44ba23d.geojson` (export_features `09280b262dec4755`), clipped to the city boundary. |
| `window.PLAN_BALANCE` | Per hazard: people and built footprint today (`check_city` `61215bd196d80e46`) and in the plan (`read_sites` on the 369 saved shapes, final ref `01a4c78cefa7cece`), from `data/plan_balance.json`. |
| `window.PLAN_META`, `window.PLAN_GLANCE` | Refs, counts, and the "At a glance" lines (values from `data/konzept_zahlen.json`). |
| `window.PLAN_HIDE` | One digit per building of `data/buildings.js`: 0 outside every plan shape, 1 on cleared land, 2 in a new district (D) cell, 3 in a kept district cell, 4 on cleared land in the tidal marsh (traced by memory posts). The page checks count, first and last id. |
| `window.PLAN_HEIGHT` | One height per building with digit 2 (D buildings shown): variant A max(`height_m`, 5 × 3.2 m) (6 × 3.2 m where the cell needs it); towers in Cool Blocks keep `height_m`. 31,440 buildings. Digit 5 in `PLAN_HIDE` = low building replaced by a Cool Block ring (1,186). `cool_blocks` holds the showcases and the per-cell check. |
| `window.PLAN_FLAIR`, `window.PLAN_FLAIR_META` | Boardwalks, fire-edge mosaic cells, sensors (concept), brake points on metro / light rail, and their counts; see [docs/06](../docs/06-new-elements.md). |

What is drawn in Plan view:

| `layer` | Drawn as | Click shows |
|---|---|---|
| `district`, project `D` (2,767 cells) | faint flat outline of the cell (clickable). Illustrative massing ([docs/06](../docs/06-new-elements.md#how-the-twin-draws-the-new-districts-illustrative-massing)): today's footprints at max(height_m, 5 × 3.2 m), 6 floors where the cell needs it (`PLAN_HEIGHT`), anthracite with gold roof edge; **Cool Blocks** (`cb_ring`, `cb_court`, `cb_trees`) only in 3 showcase districts (Mission, SoMa, Sunset); towers stay. Streets stay free. | residents, floors, built_m2; Cool Block text; raised building text |
| `district`, project `bestand` (1,798 cells) | faint flat outline; the real buildings unchanged (`height_m`, neutral grey; without `height_m` flat as in Today) | residents, floors, built_m2 |
| `nature` | tidal marsh (A) with water patches, reeds and a slow glint, forest canopy (C) with tree crowns, fire-edge mosaic (B) as three covers (see below); under the hazard zones | residents_today, area_km2, new_nature_ha |
| `boardwalk` | the 877 km of roads in the marsh as narrow wooden boardwalks; outlines of the 20,694 removed marsh buildings, with 1.5 m posts at their corners near the camera (zoom ≥ 15, at most 6,000 posts) | length, number of buildings |
| `mosaic` | fire-edge cells as broadleaf woodland (dark green), orchard (trees in rows) or grazed meadow (light green, goats from zoom 14.5); the cover is fixed per 300 m patch | area, cells per cover |
| `sensor` | 287 sensors (concept) on a 500 m grid in the marsh and on the slopes; "Play warning chain" runs the alert example | – |
| quake automation | while "Earthquake + liquefaction" plays (Today and Plan): metro / light rail lines, 106 brake points, 31 safe substations and the early-warning panel | – |
| `solar` | solar marsh: faint area (clickable) with panel rows on posts (`solar_panel`, `solar_post`), lower edge 3.0 m above the 2.83 m worst-case water level; the marsh shows between the rows | MW, GWh/year, panel lower edge, call_id |
| `wind` | Windmill Gate: 8 turbines: tower to the hub height of 100 m (the height of the wind data; own choice, call log), nacelle, three blades of a 100 m rotor (`annahmen.wind_rotor_d_m`) drawn on a 2D canvas, turning slowly | wind power W/m², hub height, call_id |
| `harbour` | 1,507 small green points from zoom 14, drawn on top so they stay visible in the worst case | footprint_m2, places at 3.5 m² |
| `substation` | 31 yellow points | call_id |
| `dike` | ring 12–16 m around the Ferry Building, 3.5 m high, no homes | the worst-case water level note |
| hazard zones | in Plan view: outline + hatching in the hazard's colour, on top of all plan layers | – |

- **Districts in a zone:** each district cell carries `zones`, the hazards whose 100 m cells (and 20 m wildfire cells) have their centre inside it with a share above 0. All 4,565 cells: none. This is our own check; the score comes from `read_sites` (all 0, table in the panel).
- **Old buildings in Plan view:** buildings on cleared land are hidden; buildings in district cells and outside every plan shape (1,206) stay. Outside every plan shape, 102 buildings turn red with all hazards on; 101 have their centre outside the city boundary (piers, the county line), 1 stands inside the city on a cell that holds no plan shape (Presidio shore, coastal flood). The Ferry Building is one of them: it is in the coastal flood zone, which a dike does not change.
- **Panel in Plan view:** "Everyone stays" adds up `residents` over all features and checks it against 831,816. "Smart & Sustainable" switches the transit band, safe harbours, energy (solar marsh, wind, substations) and nature. "Today vs plan, per hazard" and "At a glance" come from the two JSON files.
- **Plan cells vs submitted shapes:** the twin draws the 4,565 district cells of `data/konzept_zahlen_plan.geojson`. The 369 shapes saved with `save_shapes` (`data/plan_shapes.geojson`) are the same cells merged; two shapes (plan-D-191, plan-D-192) were clipped to the city boundary.
- `live.html` shows the same plan through `plan-layer.js`. In Plan view the scenario cards show the plan's numbers from `data/plan_balance.json` (0 people · 0 m² in zone), with today's numbers below. Felix' three scenarios, "Trigger the worst case" (plays them, then switches all six hazards on) and the drone view work in Today and Plan view.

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
- **Also illustrative (Plan view):** the tree, orchard and goat patterns of the fire-edge mosaic and which cover goes where, the 1.5 m memory posts, the 500 m sensor grid (concept), the alert card text and the timing of the warning chain, the gold roof edge and roof panel of raised buildings, the whole massing of the new districts (variant A heights, Cool Block rings, courtyards, trees), the solar panel rows and posts, the turning rotors, the marsh and forest textures.
  - Earthquake: a ring wave from the map centre (no epicentre is modelled) and a screen shake.
  - Landslide: whole 1 km cells switch in random order.
  - Wildfire: spreads outward from the densest wildfire cell, with a glow layer.
- Playback runs 15 s per scenario. "Skip" jumps to the end state.
- **Look:** light base map in the style of Apple Maps (OpenFreeMap "positron", recoloured in the browser) with light liquid-glass panels.
- **Drone close-up:** the drone view flies close to the most recent building hit near the hotspot (about street level) and shows its height from Overture. It is still a 3D model, not real footage.
- **Drone view:** preloaded as soon as the buildings are drawn; during a scenario it holds a calm close-up of a few houses at the hotspot (closer for wildfire) and turns slowly, without following single buildings.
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

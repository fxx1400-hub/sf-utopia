# Bonus: our own model – what already stands in San Francisco's hazard zones?

A random-forest classifier recognises from **a single Sentinel-2 true-colour image alone** (10 m, 2025-12-29)
what is in each 20 m cell: **built-up**, **green / park**, **bare (sand / building site)**, **water**.
This prediction is intersected with the PangeAI toolkit's hazard zones (flood_coast, wildfire, liquefaction,
landslide). Every connected patch of one class inside one zone, cut into 200 m tiles, is a **find**.

- Task and wording from the brief (German): [AUFGABE.md](AUFGABE.md)
- Tool calls with call_id and every processing step (German): [calls.md](calls.md)
- Code: [src/model.py](src/model.py) (training, prediction, all finds), [src/select_top.py](src/select_top.py)
  (curated spot-check file), [src/filter_water.py](src/filter_water.py) (drops green finds touching water), [src/remove_manual.py](src/remove_manual.py) (manual removal), [src/chips.py](src/chips.py) (image chips for checking by eye),
  [src/add_checks.py](src/add_checks.py) (records read_sites results)

## Spot-check file: `outputs/finds_top.geojson`

**190 finds**, spread over all four hazard zones, mean model confidence 0.97. This is the file meant for the
judges' check of 10 finds. How it was built from all 4,589 finds:

1. Only **built-up** and **green / park**; **bare** only at confidence ≥ 0.97 (5 finds, all beaches).
2. Finds whose cells lie mostly (> 50 %) on **big roads** were dropped: motorway, trunk and primary from the
   toolkit's roads export (export_features, call `1edff7e1ba091604`), buffered by 15 / 12 / 10 m half width.
   This removed 114 finds.
3. Per hazard and class, the most confident finds at least 400 m apart → 217 candidates.
4. **Every candidate point was re-checked with `read_sites`** (17 calls, call_ids in [calls.md](calls.md),
   result per point in `outputs/zone_checks.json`). 8 points were not in their stated zone and were dropped
   (7 flood_coast, 1 landslide). The flood_coast band from export_grid counts only known points and,
   per the toolkit's own description, can read higher than check_city / read_sites. → 209 finds.
5. **Green finds touching water were dropped: 18 finds** (`src/filter_water.py`). A green find touches water
   if, within its cells grown by one 20 m cell, the toolkit's water_occurrence (export_grid, call
   `dd21d19ef6c0875b`, 100 m) is above 5 % or the model predicts water. This targets the Lake Merced
   miss found in check 2. → 191 finds.
6. **1 find removed manually after visual check (shore, half over water)**: find 3394 (`src/remove_manual.py`).
   → **190 finds.**

| Hazard | built-up | green / park | bare (sand) |
|---|---|---|---|
| flood_coast | 22 | 9 | 3 |
| wildfire | 28 | 24 | – |
| liquefaction | 28 | 24 | 2 |
| landslide | 28 | 22 | – |

Each find carries: class, hazard, area_m2, confidence, bbox, scene date, big_road_share,
read_sites_in_zone, and receipts (scene, hazard_grid, roads, zone_check and, for green finds, water_check call_ids).

## Results

| File | Content |
|---|---|
| `outputs/finds_top.geojson` | **190 curated finds** (see above) |
| `outputs/finds.geojson` | **4,589 finds** (point = centroid; properties: class, hazard, area, confidence, bbox, call_ids), sorted by confidence, `find_id` 1 = most confident |
| `outputs/prediction_20m.tif` | band 1 class (0 built-up, 1 green, 2 bare, 3 water), band 2 confidence; EPSG:4326, same grid as export_grid |
| `outputs/metrics.json` | test metrics, confusion matrix, area per hazard and class, top features |
| `outputs/chips/`, `outputs/chips_random/`, `outputs/chips_top_random/` | image chips (yellow box = find): best finds, 10 random from all finds, 10 random from finds_top |
| `data/` | clipped scene + the two export_grid GeoTIFFs (file name contains the call_id) |

### Model quality (spatial hold-out: every 5th 800 m tile never seen in training)

Overall accuracy **93.7 %**, macro F1 0.74, 72,901 test cells. Reference: ESA WorldCover 2021 (via export_grid).

| Class | Precision | Recall | Test cells |
|---|---|---|---|
| built-up | 0.96 | 0.97 | 56,196 |
| green / park | 0.86 | 0.89 | 14,657 |
| bare (sand / building site) | 0.66 | 0.44 | 1,513 |
| water | 0.85 | 0.47 | 535 |

### What stands in the zones (area in km², predicted by the model)

| Hazard (worst case per toolkit) | Zone | built-up | green | bare | water |
|---|---|---|---|---|---|
| flood_coast (1-in-1000-year storm tide on 2100 sea level, SSP5-8.5) | 8.9 | 3.0 | 1.5 | 1.5 | 2.9 |
| wildfire (WUI 2020 + burns 2017–24) | 24.2 | 10.4 | 13.7 | 0.05 | 0.01 |
| liquefaction (high/very high and PGA ≥ 0.1 g) | 24.7 | 16.7 | 6.7 | 0.7 | 0.6 |
| landslide (moderate and above, 1 km grid) | 64.6 | 43.9 | 19.4 | 0.5 | 0.9 |

A cell counts as in the zone when ≥ 50 % of it is in_zone in the export_grid band. Note: as the read_sites
check above shows, the flood_coast row is likely somewhat too large.

## Our own visual check (not a judges' figure)

These are **our own** checks by eye against the image, done the way the brief describes the judging
(10 finds against the imagery). They are not the judges' result.

### Check 2: 10 random finds from `finds_top.geojson`

Done on the 209-find version, before step 5 (seed 7, `python src/chips.py . 10 toprandom`).
Find 1644 was removed afterwards by the water filter (step 5) and find 3394 by hand (step 6); the check itself is unchanged and ran before both removals; re-running the command on the current file draws a different sample.

| find_id | Hazard / class | Conf. | Verdict |
|---|---|---|---|
| 0014 | wildfire / green | 1.00 | ✔ Golden Gate Park woodland |
| 3394 | flood_coast / green | 0.85 | ~ shoreline vegetation, box half over water |
| 0286 | wildfire / green | 0.99 | ✔ golf course / vegetation at the city edge |
| 0083 | landslide / built-up | 0.99 | ✔ dense housing |
| 2772 | flood_coast / built-up | 0.89 | ✔ Financial District high-rises |
| 3315 | flood_coast / built-up | 0.86 | ✔ pier with sheds and ships (sealed surface) |
| 0463 | liquefaction / green | 0.98 | ✔ Presidio, wooded slope |
| 1644 | flood_coast / green | 0.94 | ✘ mostly the dark water of Lake Merced |
| 0130 | wildfire / green | 0.99 | ✔ grass and scrub hill (Bayview Hill) |
| 1960 | liquefaction / green | 0.93 | ✔ Fort Mason meadow |

**8 ✔, 1 ~, 1 ✘.** The miss: dark, still lake water looks like dense vegetation in a winter RGB image; this led to the water filter (step 5).

### Check 1: 10 random finds from all finds (`finds.geojson`)

Seed 7, `python src/chips.py . 10 random`:

| find_id | Hazard / class | Conf. | Verdict |
|---|---|---|---|
| 2653 | liquefaction / green | 0.90 | ✔ tree group / park between houses |
| 1236 | wildfire / built-up | 0.96 | ✔ dense row houses |
| 3235 | landslide / built-up | 0.86 | ✘ mostly vegetation at a slope edge |
| 0396 | wildfire / green | 0.98 | ✔ Presidio, woodland/meadow |
| 0594 | wildfire / built-up | 0.98 | ✔ housing block |
| 4390 | landslide / built-up | 0.74 | ✔ buildings (red roofs, Presidio) |
| 0772 | landslide / built-up | 0.97 | ✔ hillside housing |
| 2996 | landslide / built-up | 0.88 | ~ Presidio Parkway interchange: sealed, but not a building |
| 0476 | liquefaction / green | 0.98 | ✔ golf course |
| 4157 | wildfire / built-up | 0.77 | ✔ single building in Lincoln Park |

**8 ✔, 1 ~, 1 ✘.** The best finds (`outputs/chips/`) were all correct, e.g. buildings in Mission Bay
in the coastal flood zone, the lawn at Crissy Field, Ocean Beach as sand in the flood zone.

## Limits (honestly)

- 10 m resolution: **single buildings cannot be separated**; "built-up" means sealed (roads and piers too).
- "Bare" in SF is mostly beaches and sand; real building sites are rare and weakly detected (recall 0.44).
- "Liveable areas" are not modelled separately; built-up + green is the approximation.
- Dark still water (lakes) can be mistaken for dense vegetation (see check 2); green finds touching water are filtered out of finds_top, but not out of finds.geojson.
- Labels from 2021, image from December 2025: changes in between show up as errors.
- landslide and liquefaction come from 1 km grids; the zone edges are coarse, not the model.

## Re-run (about 1 minute, no admin rights)

```
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python src\model.py .
.venv\Scripts\python src\select_top.py . candidates ..\exports\roads_f8fece2d.geojson
REM read_sites for outputs\read_sites_batches.json -> outputs\zone_checks.json (src\add_checks.py)
.venv\Scripts\python src\select_top.py . finalize outputs\zone_checks.json
.venv\Scripts\python src\filter_water.py . ..\exports\grid_100m_0df77938.tif
.venv\Scripts\python src\remove_manual.py .
.venv\Scripts\python src\chips.py . 12
```

The scene is read via HTTP range requests straight from the public Sentinel-2 COG URL. The two export_grid
files are in `data/` (the toolkit's download links expire after 5 minutes). `model.py` is deterministic
(fixed seed): re-running it reproduced `finds.geojson` byte for byte.

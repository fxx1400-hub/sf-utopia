# Data

City boundary, exported maps (GeoTIFF) and features (GeoJSON), and the tool-call log.

| File | What it is |
|---|---|
| `sf-boundary.geojson` | City boundary (land only), saved with `save_shapes` as ref `1300ada288c22594` |
| `call-log.csv` | Every PangeAI call with its call_id, every own step and every outside value, one row each |
| `konzept_zahlen.json` | All plan numbers, written by `tools/konzept_zahlen.py` |
| `konzept_zahlen_plan.geojson` | Plan cells (districts, cleared land, projects), written by `tools/konzept_zahlen.py` |
| `konzept_zahlen_save_shapes.geojson` | 32 merged home areas (cross-check ref `da223b52afb5bd66`, not the submission) |
| `plan_shapes.geojson` | The 369 shapes of the submitted plan (final ref `01a4c78cefa7cece`) |
| `plan_balance.json` | Residents and built m² per hazard zone: today (`check_city`) vs plan (`read_sites`) |

## `exports/`: raw PangeAI exports

All exports were made on the city boundary ref `1300ada288c22594` (data_version `2026-12-02b`). The scripts read them from here:

```
python -I tools/konzept_zahlen.py data/exports data/konzept_zahlen.json data/sf-boundary.geojson
python -I tools/build_plan_js.py data/exports twin/data/plan.js
```

| File | Tool | call_id | Content | Log |
|---|---|---|---|---|
| `grid_100m_3f421a52.tif` | `export_grid` | `0142b4843f63cc58` | 100 m, 37 bands: landslide, liquefaction, wildfire (classes + in_zone), population, built_surface, slope, elevation, land_cover | [L22](call-log.csv?plain=1#L22) |
| `grid_100m_8fb0553d.tif` | `export_grid` | `bc307c3712cc0f6a` | 100 m, 3 bands: flood_coast, flood_river, flood_river:in_zone | [L24](call-log.csv?plain=1#L24) |
| `grid_100m_0df77938.tif` | `export_grid` | `dd21d19ef6c0875b` | 100 m, 10 bands: solar_pvout, solar_ghi, wind_speed_100m, wind_power_100m, cooling_degree_days, hot_days, hot_days:in_zone, tree_height, biomass, water_occurrence | [L28](call-log.csv?plain=1#L28) |
| `grid_20m_8a612021.tif` | `export_grid` | `2e405853ac9f0788` | 20 m, wildfire (classes + in_zone) | [L23](call-log.csv?plain=1#L23) |
| `roads_f8fece2d.geojson` | `export_features` | `1edff7e1ba091604` | road segments | [L29](call-log.csv?plain=1#L29) |
| `railways_e44ba23d.geojson` | `export_features` | `09280b262dec4755` | railways | [L30](call-log.csv?plain=1#L30) |
| `substations_8a8a5cc2.geojson` | `export_features` | `d5a7c75a859c2084` | substations | [L31](call-log.csv?plain=1#L31) |
| `power_lines_a8d61098.geojson` | `export_features` | `a5cac852d3a9f86c` | power lines | [L32](call-log.csv?plain=1#L32) |
| `power_plants_3d1fab23.geojson` | `export_features` | `f255c0bea603f225` | power plants | [L33](call-log.csv?plain=1#L33) |
| `protected_areas_3a0702ed.geojson` | `export_features` | `48de9f86a1ad906b` | protected areas | [L34](call-log.csv?plain=1#L34) |
| `buildings_9bb4b887.geojson` | `export_features` | `62342ea5a7acf8e3` | buildings, part 1 | [L17](call-log.csv?plain=1#L17) |
| `buildings_539cac13.geojson` | `export_features` | `d1842d2b6d7c2d81` | buildings, part 2 | [L18](call-log.csv?plain=1#L18) |
| `buildings_4aba326b.geojson` | `export_features` | `6f0d350095c10313` | buildings, part 3 | [L19](call-log.csv?plain=1#L19) |
| `buildings_b3850dbd.geojson` | `export_features` | `0fadbafeb0b5de58` | buildings, part 4 | [L20](call-log.csv?plain=1#L20) |

Counts per file are in the log rows. GeoTIFF in EPSG:4326; cells outside the boundary are nodata. `<hazard>:in_zone` is each cell's share in the `check_city` zone.

# read_sites at the plan's sites (Smart: power, new districts)

Checked with `read_sites` on 2026-12-06 (data_version `2026-12-02b`), boundary ref `1300ada288c22594`.
Layers: `wind_power_100m`, `solar_pvout`, `cooling_degree_days` and all hazard layers (`landslide`, `liquefaction`, `wildfire`, `flood_coast`, `flood_river`, `hot_days`, `quake_pga`; for points `read_sites` says whether each lies in the zone).
Raster values for comparison are read from the 100 m exports at the cell that holds the point: `grid_100m_0df77938.tif` (call_id `dd21d19ef6c0875b`), `grid_100m_3f421a52.tif` (`0142b4843f63cc58`) and `grid_100m_8fb0553d.tif` (`bc307c3712cc0f6a`). These exports are what `tools/konzept_zahlen.py` uses.

The reply came in three parts, because `read_sites` reads 5 sites per call at 10 layers:

| call_id | Sites |
|---|---|
| `0eefecb2630e4ee5` | wind_1 to wind_5 |
| `0681d2b8b51e7b36` | wind_6 to wind_8, sonnenmarsch_centroid, D_north |
| `1b2d54ad961d162c` | D_middle, D_south, sonnenmarsch_polygon |

## Sites

- **wind_1 to wind_8:** the 8 wind sites from `data/konzept_zahlen.json` (`strom.wind_standorte`, cell centres).
- **sonnenmarsch_centroid:** the centroid of the `project = "Sonnenmarsch"` feature in `data/konzept_zahlen_plan.geojson`. The feature is a MultiPolygon of 5 parts, and the centroid lies **outside** all of them. So the whole polygon was read too (`sonnenmarsch_polygon`).
- **D_north, D_middle, D_south:** the centre of the `project = "D"` cell farthest north, the one at the median latitude and the one farthest south (2,767 D cells).

## Values: read_sites vs raster

**≠** marks a difference.

| Site | lon, lat | outside boundary | wind_power_100m W/m² (read_sites / raster) | solar_pvout kWh/kWp/day (read_sites / raster) | cooling_degree_days (read_sites / raster) | call_id |
|---|---|---|---|---|---|---|
| wind_1 | -122.50281, 37.78539 | no | 322.8 / 322.8 | 4.358 / 4.358 | 525.6 / 525.6 | `0eefecb2630e4ee5` |
| wind_2 | -122.51089, 37.78449 | **yes** | 322.8 / 322.8 | 4.374 / 4.374 | 525.6 / 525.6 | `0eefecb2630e4ee5` |
| wind_3 | -122.5055, 37.7809 | no | 322.8 / 322.8 | 4.443 / 4.443 | 525.6 / 525.6 | `0eefecb2630e4ee5` |
| wind_4 | -122.51448, 37.7782 | **yes** | 292.5 / 292.5 | 4.377 / 4.377 | 525.6 / 525.6 | `0eefecb2630e4ee5` |
| wind_5 | -122.51179, 37.76562 | no | 290.9 / 290.9 | 4.391 / 4.391 | 525.6 / 525.6 | `0eefecb2630e4ee5` |
| wind_6 | -122.49921, 37.70813 | **yes** | 290.4 / 290.4 | 4.458 / 4.441 **≠** | 616.7 / 616.7 | `0681d2b8b51e7b36` |
| wind_7 | -122.49292, 37.70813 | **yes** | 290.4 / 290.4 | 4.458 / 4.441 **≠** | 616.7 / 616.7 | `0681d2b8b51e7b36` |
| wind_8 | -122.50281, 37.71172 | no | 289.3 / 289.3 | 4.406 / 4.406 | 635.7 / 635.7 | `0681d2b8b51e7b36` |
| sonnenmarsch_centroid | -122.38784, 37.738569 | no | 188.5 / 179.1 **≠** | 4.728 / 4.728 | 616.7 / 616.7 | `0681d2b8b51e7b36` |
| D_north | -122.3995, 37.800658 | no | 173.8 / 173.8 | 4.682 / 4.682 | 725.2 / 725.2 | `0681d2b8b51e7b36` |
| D_middle | -122.475857, 37.756641 | no | 200.0 / 200.0 | 4.460 / 4.460 | 725.2 / 725.2 | `1b2d54ad961d162c` |
| D_south | -122.47406, 37.713521 | no | 200.2 / 200.2 | 4.528 / 4.528 | 616.7 / 616.7 | `1b2d54ad961d162c` |

## Hazard zones: read_sites (point in zone) vs raster (cell share in zone)

Left: `read_sites` for the point (in/out). Right: the cell's `in_zone` share in the export (for `flood_coast`, the band's own share). **≠** marks a difference: read_sites says in and the cell share is 0, or read_sites says out and the cell share is above 0.

| Site | landslide | liquefaction | wildfire | flood_coast | flood_river | hot_days | quake_pga |
|---|---|---|---|---|---|---|---|
| wind_1 | in / 1.00 | no data / no data | in / 1.00 | out / 0.00 | out / 0.00 | out | in |
| wind_2 | in / 1.00 | no data / no data | out / 0.00 | in / 0.00 **≠** | out / 0.00 | out | in |
| wind_3 | in / 1.00 | out / 0.00 | out / 0.00 | out / 0.00 | out / 0.00 | out | in |
| wind_4 | in / 1.00 | out / 0.00 | out / 0.00 | in / 0.12 | out / 0.00 | out | in |
| wind_5 | out / 0.00 | in / 1.00 | out / 0.00 | in / 1.00 | out / 0.00 | out | in |
| wind_6 | in / 1.00 | in / 1.00 | in / 1.00 | out / 0.00 | out / 0.00 | out | in |
| wind_7 | in / 1.00 | out / 0.00 | in / 1.00 | out / 0.00 | out / 0.00 | out | in |
| wind_8 | in / 1.00 | in / 1.00 | out / 0.00 | out / 0.16 **≠** | out / 0.00 | out | in |
| sonnenmarsch_centroid | in / 1.00 | in / 0.80 | out / 0.00 | out / 0.00 | out / 0.00 | out | in |
| D_north | out / 0.00 | out / 0.00 | out / 0.00 | out / 0.00 | out / 0.00 | out | in |
| D_middle | out / 0.00 | out / 0.00 | out / 0.00 | out / 0.00 | out / 0.00 | out | in |
| D_south | out / 0.00 | out / 0.00 | out / 0.00 | out / 0.00 | out / 0.00 | out | in |


## Sonnenmarsch, whole polygon (`1b2d54ad961d162c`)

| Item | read_sites | konzept_zahlen.json |
|---|---|---|
| Area | 3,955,262 m² | `marsch_top_solar_km2` 3.95 km² |
| solar_pvout min / mean / max | 4.728 / 4.758 / 4.769 | `marsch_top_solar_pvout_mittel` 4.758 |
| wind_power_100m min / mean / max | 148.4 / 176.6 / 232.7 W/m² | – |
| cooling_degree_days min / mean / max | 616.7 / 644.8 / 725.2 | – |
| outside boundary | **yes** (part of the polygon) | – |
| Zone share: liquefaction / flood_coast / landslide / wildfire / flood_river | 0.81 / 0.21 / 0.19 / 0 / 0 | – |
| Residents in zone (population 2025, no `residents` property given): liquefaction / landslide / flood_coast | 16,150 / 3,199 / 2.6 | – |

## Differences found

1. **4 of 8 wind sites lie outside the city boundary:** wind_2, wind_4, wind_6 and wind_7 (`outside_boundary: true`). These are edge cells. The cell counts as inside in the export, but its centre point lies outside the boundary, in the ocean or past the southern city line. The Sonnenmarsch polygon also reaches past the boundary in part.
2. **wind_2, flood_coast:** `read_sites` puts the point in the coastal flood zone, but the export cell's `flood_coast` share is 0.00. The wildfire class at this point is "water".
3. **wind_8, flood_coast:** the point is outside the zone, the cell is 16 % in it. That is a part-cell difference, not a contradiction. wind_4 is similar (point in, cell 12 %).
4. **wind_6 and wind_7, solar_pvout:** 4.458 (point) vs 4.441 (100 m cell mean). Probable cause: the export averages the 1 km source over each 100 m cell, while read_sites reads the value at the point. Not checked further.
5. **sonnenmarsch_centroid, wind_power_100m:** 188.5 W/m² (point) vs 179.1 W/m² (100 m cell mean), probably for the same reason.
6. **Everything else matches** the export to the shown precision: all 8 wind power values, all cooling degree days, solar at the D sites and the centroid, and all landslide, liquefaction, wildfire and river flood zones.
7. **All three D sites** are out of every scored zone (landslide, liquefaction, wildfire, flood_coast, flood_river) and out of hot_days. They are in quake_pga, like the whole city.

## Not available in the toolkit (list_layers `e4ed8844b6adfe00`)

- **Soil carbon:** `soil_carbon` (OpenLandMap, 250 m) is listed but `available: false` ("pending: raw values in 6 depth bands with no unit"). `export_grid` (100 m, boundary `1300ada288c22594`) was refused: "soil_carbon is not available yet". No call_id was returned, so nothing was downloaded.
- **Schools, hospitals/clinics, fire stations, emergency shelters, stops/stations:** no layer, and no `export_features` kind. The kinds are only buildings, roads, railways, substations, power_lines, power_plants, waterways and protected_areas.
- **Precipitation:** no layer.

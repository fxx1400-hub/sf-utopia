# Where is safe ground in San Francisco?

Input: PangeAI `export_grid`, 100 m, call_id `0142b4843f63cc58` (37 bands; data_version 2026-12-02b).
Script: [`tools/safe_ground.py`](../tools/safe_ground.py). All numbers below are our own steps on that export.

**Check:** summing `population x in_zone` over the grid gives exactly the `check_city` numbers (call_id `61215bd196d80e46`): landslide 318,356, liquefaction 92,572, wildfire 86,057.

## Safe ground

Safe = no share in any of the three scored zones (landslide, liquefaction - which also carries earthquake -, wildfire), slope under 15 degrees.

| | Value |
|---|---:|
| Safe ground | 45.3 km2 (of 121.4 km2) |
| Residents on safe ground today | 375,148 |
| Residents in cells touched by any of the three zones | 456,668 |
| Safe built-up land (ESA WorldCover built-up share) | 36.8 km2 |
| Green on safe ground (tree cover + grassland) | 5.1 km2 |

## Does everyone fit?

If all 831,816 residents lived on the 36.8 km2 of safe built-up land, that is **226 persons per hectare**.

Capacity at 53 m2 gross floor area per person (expert input, see project notes) and 40 % site coverage, on safe built-up land only - no green space built over:

| Floors | Persons per ha | Capacity |
|---:|---:|---:|
| 4 | 302 | 1,111,665 |
| 5 | 377 | 1,389,581 |
| 6 | 453 | 1,667,497 |

**Result:** with compact buildings of about 4 floors, everyone can live on safe ground inside the city, without building on parks.

## Limits

- Landslide and liquefaction are 1 km classes; the zone edges are blocky.
- Coastal and river flood were not part of this export; new districts still have to be checked against `flood_coast` and `flood_river`.
- Grid cells are EPSG:4326, 0.000898 deg (about 100 m x 79 m at this latitude); areas use the cell area per latitude.
- The wildfire zone in the south of the city forms a large arc in the data; we take it as the toolkit gives it.

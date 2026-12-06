# Where is safe ground in San Francisco?

Inputs: PangeAI `export_grid`, 100 m, call_id `0142b4843f63cc58` (landslide, liquefaction, wildfire, population, built surface, slope, land cover) and call_id `bc307c3712cc0f6a` (coastal flood, river flood).
Script: [`tools/safe_ground.py`](../tools/safe_ground.py). All numbers below are our own steps on these exports.

**Check:** summing `population x in_zone` over the grid gives exactly the `check_city` numbers (call_id `61215bd196d80e46`): landslide 318,356, liquefaction 92,572, wildfire 86,057, coastal flood 2,034, river flood 40.

## Safe ground

Safe ground = no share in **any** scored zone (landslide, liquefaction - which also carries earthquake -, wildfire, coastal flood, river flood). Safe built-up land is the built-up part of safe ground with a slope under 15 degrees (own choice, see the call log); the 15-degree limit applies to the 34.4 km2 of safe built-up land, not to the 39.0 km2 of safe ground.

| | Value |
|---|---:|
| Safe ground | 39.0 km2 (of 121.4 km2) |
| Residents on safe ground today | 371,784 |
| Safe built-up land (ESA WorldCover built-up share) | 34.4 km2 |

## Does everyone fit?

If all 831,816 residents lived on the 34.4 km2 of safe built-up land, that is **242 persons per hectare**.

Capacity at 53 m2 gross floor area per person (expert input) and 40 % site coverage, on safe built-up land only - no green space built over:

| Floors | Persons per ha | Capacity |
|---:|---:|---:|
| 4 | 302 | 1,039,238 |
| 5 | 377 | 1,299,047 |
| 6 | 453 | 1,558,857 |

**Result:** with compact buildings of about 4 floors, everyone can live on safe ground inside the city - outside every hazard zone, including both flood zones - without building on parks.

## Limits

- Landslide and liquefaction are 1 km classes; the zone edges are blocky.
- Grid cells are EPSG:4326, 0.000898 deg (about 100 m x 79 m at this latitude); areas use the cell area per latitude.
- The wildfire zone in the south of the city forms a large arc in the data; we take it as the toolkit gives it.

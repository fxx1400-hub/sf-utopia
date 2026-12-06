# Baseline: San Francisco today

City boundary: land area of San Francisco County incl. Treasure Island and Yerba Buena Island, 121.4 km2 (PangeAI ref `1300ada288c22594`).
Source: US Census Bureau, cb_2023_us_county_500k, GEOID 06075.

Check against the locks: `check_city`, call_id `61215bd196d80e46`.

- Residents 2025: **831,816** (lock: at least 100,000) - passed
- Hazards above threshold: **3** - liquefaction, landslide, wildfire (lock: at least 2) - passed

| Hazard | Residents in zone | Share of residents | Counts for lock |
|---|---:|---:|---|
| Earthquake (quake_pga) | 831,816 | 100 % | via liquefaction only |
| Landslide | 318,356 | 38.3 % | yes |
| Liquefaction | 92,572 | 11.1 % | yes |
| Wildfire (wildland-urban interface, burns) | 86,057 | 10.3 % | yes |
| Coastal flood (2.83 m: 1-in-1000 storm tide + 2100 sea level) | 2,034 | 0.24 % | no |
| River flood | 40 | < 0.01 % | no |
| Hot days | 0 | 0 % | no |

Shares are our own step: residents in zone / all residents.

Notes:
- Earthquake shaking covers the whole city at 5 km resolution; it cannot be planned away inside the boundary.
- Landslide and liquefaction are 1 km classes, so results are coarse.
- Liquefaction has no data for 1.8 % of residents; the share is a lower bound.
- Coastal flood ignores existing seawalls and levees.
- Green cover today: 2,896 ha, ~146,000 t carbon in biomass.

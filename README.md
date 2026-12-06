# SF Utopia: San Francisco vs the Earth

Entry for **Build Hard or Die Trying: Utopia vs the Earth** (PangeAI hackathon, TUM.ai Summit).

We take San Francisco, keep its icons, and move people out of harm's way: every resident stays in the city, but far fewer of them live where the worst-case Earth hits.

> Work in progress.

## What is in this repo

| Part | Where | Status |
|---|---|---|
| Code | [`twin/`](twin/) | coming |
| Data, city boundary | [`data/`](data/) | coming |
| Tool-call log (receipts) | [`data/call-log.csv`](data/call-log.csv) | started |
| Baseline: San Francisco today | [`docs/01-baseline-san-francisco.md`](docs/01-baseline-san-francisco.md) | done |
| Digital twin | [`twin/`](twin/) | coming |
| Film (1 min) | [`film/`](film/) | coming |
| Sources and expert input | [`docs/`](docs/) | coming |

## How to check our numbers

Every number we use is listed in [`data/call-log.csv`](data/call-log.csv) with its PangeAI receipt (`call_id`) or, for our own numbers, its source and calculation step.

## Where our plan hits the data's limits

We say openly where the data limits what a plan can prove.

- **Earthquake shaking covers the whole city.** `quake_pga` comes in 5 km cells, and all 831,816 residents of San Francisco sit in its zone (`check_city`, call_id `61215bd196d80e46`). Everyone stays inside the city boundary, and there is no ground inside it outside the zone, so no plan can lower this number. We answer with how we build instead: stiff structures, concrete over timber, no gas mains in hazard ground (after-quake fire, as in 1906), and shelters on safe ground. The toolkit counts location, not construction, so these measures do not change the hazard score.
- **Landslide and liquefaction are coarse.** Both are 1 km classes, and San Francisco covers only a few of these cells. Numbers for these two hazards are approximate. Liquefaction has no data for 1.8 % of residents, so its count is a lower bound.
- **Construction does not count, location does.** Residents in a zone are counted from the 2025 population layer at 100 m, inside both our shapes and the hazard zone. A flood-proofed ground floor or a seismic retrofit does not move anyone out of a zone in the toolkit's count.
- **Coastal flood ignores existing defences.** The toolkit's coastal flood (2.83 m: 1-in-1000-year storm tide 1.80 m plus 2100 sea level 1.03 m) does not include seawalls or levees.
- **Heat is city-wide.** Hot days and cooling demand come in cells of about 28 km. They describe San Francisco's climate, not single streets. Today the city has 0 residents in the hot-days zone.
- **Our boundary vs the toolkit's.** We built our city boundary from the US Census Bureau file (cb_2023_us_county_500k, GEOID 06075, land only, incl. Treasure Island and Yerba Buena Island; 121.4 km2). It matches 99.95 % of the boundary PangeAI returns for San Francisco. Where our own data and the toolkit differ, we show both and say why.

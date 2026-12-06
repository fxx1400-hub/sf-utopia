# SF Utopia: San Francisco vs the Earth

Entry for **Build Hard or Die Trying: Utopia vs the Earth** (PangeAI hackathon, TUM.ai Summit).

We take San Francisco, keep its icons, and move people out of harm's way: every resident stays in the city, but far fewer of them live where the worst-case Earth hits.

> Work in progress.

## What is in this repo

| Part | Where | Status |
|---|---|---|
| Code | [`twin/`](twin/), [`tools/`](tools/) | started |
| Data, city boundary | [`data/`](data/) | started |
| Tool-call log (receipts) | [`data/call-log.csv`](data/call-log.csv) | started |
| Baseline: San Francisco today | [`docs/01-baseline-san-francisco.md`](docs/01-baseline-san-francisco.md) | done |
| Organizer clarifications | [`docs/03-organizer-clarifications.md`](docs/03-organizer-clarifications.md) | ongoing |
| Digital twin | [`twin/`](twin/) | snapshot |
| Bonus model | [`bonus/`](bonus/) | snapshot |
| Film (1 min) | [`film/`](film/) | coming |
| Sources and expert input | [`docs/`](docs/) | started |

## Digital twin and bonus model (snapshot)

- [`twin/index.html`](twin/index.html) is the 3D digital twin of San Francisco: every building in 3D with the PangeAI hazard zones as switchable layers and a "Trigger the worst case" button.
- [`twin/live.html`](twin/live.html) is the live twin: it plays the three biggest worst cases (earthquake + liquefaction, landslide, wildfire) with a live feed and a simulated drone view, clearly marked as scenario playback.
- [`bonus/README.md`](bonus/README.md) describes our bonus model: a random-forest classifier on one Sentinel-2 image that finds what already stands in San Francisco's hazard zones.

## How to check our numbers

Every number we use is listed in [`data/call-log.csv`](data/call-log.csv) with its PangeAI receipt (`call_id`) or, for our own numbers, its source and calculation step.

In our planned shapes (`save_shapes`), `built_m2` is the **building footprint**, the same measure as the GHSL baseline in `check_city` (confirmed by PangeAI, see [clarifications](docs/03-organizer-clarifications.md)). Floors and floor area are separate properties (`floors`, `floor_area_m2`).

## Where our plan hits the data's limits

We say openly where the data limits what a plan can prove.

- **Earthquake is scored through liquefaction.** `quake_pga` (≥ 0.1 g, 5 km cells) covers all 831,816 residents of San Francisco (`check_city`, call_id `61215bd196d80e46`). PangeAI scores earthquake through liquefaction (susceptibility class 4–5 and ≥ 0.1 g), so moving people off liquefiable ground is our earthquake answer in the score. On top of that we build for shaking everywhere: stiff structures, concrete over timber, no gas mains in hazard ground (after-quake fire, as in 1906), and shelters on safe ground.
- **Landslide and liquefaction are coarse.** Both are 1 km classes, and San Francisco covers only a few of these cells. Numbers for these two hazards are approximate. Liquefaction has no data for 1.8 % of residents, so its count is a lower bound.
- **Construction does not count, location does.** Residents in a zone are counted from the 2025 population layer at 100 m, inside both our shapes and the hazard zone. A flood-proofed ground floor or a seismic retrofit does not move anyone out of a zone in the toolkit's count.
- **Coastal flood ignores existing defences.** The toolkit's coastal flood (2.83 m: 1-in-1000-year storm tide 1.80 m plus 2100 sea level 1.03 m) does not include seawalls or levees.
- **Heat is city-wide.** Hot days and cooling demand come in cells of about 28 km. They describe San Francisco's climate, not single streets. Today the city has 0 residents in the hot-days zone.
- **Our boundary vs the toolkit's.** We built our city boundary from the US Census Bureau file (cb_2023_us_county_500k, GEOID 06075, land only, incl. Treasure Island and Yerba Buena Island; 121.4 km2). It matches 99.95 % of the boundary PangeAI returns for San Francisco. Where our own data and the toolkit differ, we show both and say why.

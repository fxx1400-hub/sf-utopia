# RSI City — San Francisco vs the Earth

Entry for **Build Hard or Die Trying: Utopia vs the Earth** (PangeAI hackathon, TUM.ai Summit). RSI City was formerly called SF Utopia.

**Team:** RSI City (solo: Felix Hagleitner) · PangeAI organization for our tool calls: Felix Hagleitner's Organization

**The idea:** every one of San Francisco's 831,816 residents stays in the city, but nobody lives in a scored hazard zone (landslide, liquefaction, wildfire, coastal and river flood): homes move onto safe ground near the trains, and the hazard land becomes marsh, forest, solar and wind.

[![RSI City digital twin, Plan view](docs/img/still_plan.jpg)](https://fxx1400-hub.github.io/sf-utopia/twin/live.html)

### Start here: open the digital twin

**https://fxx1400-hub.github.io/sf-utopia/twin/live.html** (opens in the browser, no install)

1. Wait about 30 s until the 162,801 buildings load.
2. Press "Trigger the worst case" (about 60 s; don't press Skip).
3. Switch to Plan.
4. Click the Highlights.

A lighter version without the scenario feed: [`twin/index.html`](https://fxx1400-hub.github.io/sf-utopia/twin/index.html).

### Then watch the one-minute film

[![RSI City: the one-minute film](docs/img/film_v4_thumb.jpg)](https://www.youtube.com/watch?v=bYqxyt2l_gg)

*San Francisco 2100: Everyone Stays, No One in Harm's Way.* YouTube: https://www.youtube.com/watch?v=bYqxyt2l_gg · zipped MP4: [`film/rsi-city-film-v4.zip`](film/rsi-city-film-v4.zip) · every number in the film with its receipt: [`film/README.md`](film/README.md)

### The submitted plan

`save_shapes` final ref **`01a4c78cefa7cece`**, 369 shapes, 831,816 residents, 0 in every scored hazard zone: [Submitted plan](#submitted-plan), [`data/plan_shapes.geojson`](data/plan_shapes.geojson)

## Scorecard: check us in 5 minutes

| What you judge | Our result | Check it |
|---|---|---|
| Locks | 831,816 residents and 3 hazards above the threshold today; everyone stays: 831,816 of 831,816 in the 369 saved shapes | [`docs/01`](docs/01-baseline-san-francisco.md), [Submitted plan](#submitted-plan), [L7](data/call-log.csv?plain=1#L7) |
| Hazard-proof (30) | 5 of 5 scored hazards at 0 residents and 0 m² (liquefaction: 17 shapes with 6,762 residents have no data, so 0 is a lower bound there) | [today vs plan table](#submitted-plan), [`data/plan_balance.json`](data/plan_balance.json), [L170–L232](data/call-log.csv?plain=1#L170-L232) |
| Smart (15) | 81.4 % live within 800 m of metro or light rail (today 64.1 %) | [At a glance](#at-a-glance), [L58–59](data/call-log.csv?plain=1#L58-L59) |
| Sustainable (15) | 5,366 ha of new nature, 0 ha of green land built over | [At a glance](#at-a-glance), [L119](data/call-log.csv?plain=1#L119), [L115](data/call-log.csv?plain=1#L115) |
| Flair (40) | New elements, each with a hazard check: solar marsh, Windmill Gate, Cool Blocks, warning chain; solar + wind 851 GWh/yr | [`docs/06`](docs/06-new-elements.md), [Highlights](#highlights), [L143–144](data/call-log.csv?plain=1#L143-L144) |
| Twin (opens in the browser, no install) | 162,801 buildings in 3D, Today and Plan, "Trigger the worst case" | [`twin/live.html`](https://fxx1400-hub.github.io/sf-utopia/twin/live.html), [`twin/README.md`](twin/README.md) |
| Film | 1 minute | [YouTube](https://www.youtube.com/watch?v=bYqxyt2l_gg), [`film/README.md`](film/README.md) |
| Receipts | Every number has a PangeAI call_id or a source and step | [`data/call-log.csv`](data/call-log.csv), [How to check our numbers](#how-to-check-our-numbers), self-audit of 5 random numbers: [`docs/08-self-audit.md`](docs/08-self-audit.md) |

| Today, worst case | Plan, worst case |
|---|---|
| ![Today, worst case: every hazard on](docs/img/still_worsttoday.jpg) | ![Plan, worst case: every hazard on](docs/img/still_worstplan.jpg) |
| 460,032 residents live in cells touching a scored hazard zone. | 0 residents and 0 m² in every scored hazard zone; everyone stays, 831,816 of 831,816. |

Same camera, every hazard switched on, recorded in the [twin](https://fxx1400-hub.github.io/sf-utopia/twin/live.html).

## Digital twin

- [`twin/index.html`](twin/index.html) is the 3D digital twin of San Francisco: every building in 3D with the PangeAI hazard zones as switchable layers and a "Trigger the worst case" button. **Plan view** shows our submitted plan: the districts (new districts drawn as today's footprints at 5 storeys or more, with Cool Blocks (perimeter blocks around green courtyards) in 3 showcase districts, as illustrative massing; towers keep their height), nature on cleared land with boardwalks and a fire-edge mosaic, a warning chain (concept), early-warning automation in the earthquake scenario, solar marsh, Windmill Gate, safe harbours, substations on safe ground, the Ferry Building dike and the transit band, with today vs plan per hazard and "Everyone stays: 831,816 of 831,816". In the worst case none of the plan's 4,565 district cells is in a zone. Why each new element is there: [`docs/06-new-elements.md`](docs/06-new-elements.md). Details: [`twin/README.md`](twin/README.md).
- [`twin/live.html`](twin/live.html) is the live twin: it plays the three biggest worst cases (earthquake + liquefaction, landslide, wildfire) with a live feed and a simulated drone view, clearly marked as scenario playback.

## Why RSI City stays liveable

Moving 460,032 people is only worth it if the new city is a good place to live. Only numbers from the call log:

- **Trains at the door:** 81.4 % of residents live within 800 m of metro or light rail, about a 10-minute walk (today 64.1 %; [L58–59](data/call-log.csv?plain=1#L58-L59), wording [L284](data/call-log.csv?plain=1#L284)).
- **A shelter close by:** 94.3 % live within 500 m of a safe harbour (straight line; [L83](data/call-log.csv?plain=1#L83)). For 99.88 % that line stays off coastal-flood ground; the other 974 residents live on small safe islands and get a ground-floor shelter in their own block (plan rule; [L285](data/call-log.csv?plain=1#L285)). From cleared land, safe ground is a median 442 m away in a straight line ([L86](data/call-log.csv?plain=1#L86)).
- **Green courtyards:** Cool Blocks: perimeter blocks around green courtyards, after Barcelona's superblocks (shown in 3 showcase districts of the twin, illustrative massing).
- **Shade:** 535 ha of new tree canopy are needed to reach 30 % canopy in the receiving districts (**assumption**: 3-30-300 rule; [L79](data/call-log.csv?plain=1#L79), [L41](data/call-log.csv?plain=1#L41)).
- **More nature, not less:** 0 ha of green land built over, 5,366 ha of new nature ([L115](data/call-log.csv?plain=1#L115), [L119](data/call-log.csv?plain=1#L119)).
- **The city keeps its face:** towers and streets stay; new homes go up 5–6 storeys instead of high-rises, so streets stay bright (design choice).
- **Warnings with a destination:** every alert names the nearest safe harbour (warning chain, concept; [docs/06](docs/06-new-elements.md#warning-chain-concept)).

## Highlights

![Plan view](docs/img/still_plan.jpg)
Plan view: everyone stays, 831,816 of 831,816, and nobody lives in a scored hazard zone.

![Cool Blocks, Mission](docs/img/still_cool.jpg)
Cool Blocks in the Mission: perimeter blocks around green courtyards near the trains (illustrative massing).

![Worst case in the plan](docs/img/still_worstplan.jpg)
Every hazard on, in the plan: the homes stand outside every scored zone.

## What is in this repo

| Part | Where | Status |
|---|---|---|
| Code | [`twin/`](twin/), [`tools/`](tools/) | done |
| Data, city boundary, raw PangeAI exports | [`data/`](data/), [`data/exports/`](data/exports/) | done |
| Plan batches and read_sites rows behind the plan balance | [`data/plan/`](data/plan/) | done |
| Tool-call log (receipts) | [`data/call-log.csv`](data/call-log.csv) | done |
| Baseline: San Francisco today | [`docs/01-baseline-san-francisco.md`](docs/01-baseline-san-francisco.md) | done |
| Organizer clarifications | [`docs/03-organizer-clarifications.md`](docs/03-organizer-clarifications.md) | done |
| Digital twin | [`twin/`](twin/) | done (Today and Plan, all hazards, worst case, highlights) |
| New elements: why, hazard check, benefit | [`docs/06-new-elements.md`](docs/06-new-elements.md) | done |
| Bonus model | [`bonus/`](bonus/), receipts in [`bonus/calls.md`](bonus/calls.md) | done |
| Film (1 min) | [`film/`](film/), https://www.youtube.com/watch?v=bYqxyt2l_gg | done |
| Pitch deck (PDF) | [`docs/pitch/rsi-city-pitch.pdf`](docs/pitch/rsi-city-pitch.pdf) | done |
| Sources and expert input | [`docs/`](docs/), call log, [Expert input](#expert-input) | done |

## Bonus: our own model

In [`bonus/`](bonus/) a random-forest classifier spots what already stands in San Francisco's hazard zones from a single Sentinel-2 true-colour scene (10 m, 2025-12-29) alone: built-up land and green/park areas, plus beaches/bare ground. Its finds are intersected with the toolkit's flood_coast, wildfire, liquefaction and landslide zones, and every find point was re-checked with `read_sites`. The curated spot-check file is [`bonus/outputs/finds_top.geojson`](bonus/outputs/finds_top.geojson); method, test metrics, our own visual check and all call_ids are in [`bonus/README.md`](bonus/README.md). The bonus receipts (call_ids) are logged in [`bonus/calls.md`](bonus/calls.md).

## Submitted plan

**Team:** RSI City (solo: Felix Hagleitner) · PangeAI organization for our tool calls: Felix Hagleitner's Organization

The plan we submitted with `save_shapes` is in [`data/plan_shapes.geojson`](data/plan_shapes.geojson): exactly the 369 home shapes we sent (districts from `data/konzept_zahlen_plan.geojson`, merged per project and grid cell). Each shape carries `residents`, `built_m2` (building footprint), `floors` and `floor_area_m2`. Projects (marsh solar, wind turbines, safe harbours, substations) and cleared land are not part of it.

**Final ref: `01a4c78cefa7cece`** · **residents in all saved shapes: 831,816** (= everyone living in San Francisco today).

| Call | Features | call_id | ref |
|---|---|---|---|
| save_shapes | 1–50 | `d430e20f81cbee43` | `45d7347fc91a9cd3` |
| save_shapes (append) | 51–100 | `a53219d6885e2e63` | `3180e736585d0e4c` |
| save_shapes (append) | 101–150 | `4565836fd53a66e0` | `58d6ffb180818536` |
| save_shapes (append) | 151–200 | `adbc2f64b33349f9` | `4ae055e110d130a6` |
| save_shapes (append) | 201–250 | `dba4f36ef379e7fa` | `8f0e98502ebb9db9` |
| save_shapes (append) | 251–300 | `fcce8df8b270e566` | `916083f00246737c` |
| save_shapes (append) | 301–350 | `d7da591d380086b0` | `33cab0bf25f0cc94` |
| save_shapes (append) | 351–369 | `705f6521781488b2` | **`01a4c78cefa7cece`** |

Today vs plan per hazard (from [`data/plan_balance.json`](data/plan_balance.json); today = `check_city` call_id `61215bd196d80e46`; plan = `read_sites`, residents × share of each shape in the zone. 367 shapes were read on the earlier ref `b5004541117ea9ef` (identical geometry), plan-D-191/192 on the final ref `01a4c78cefa7cece`. All `read_sites` call_ids are in the JSON and in the call log, L170–L232; the rows are in [`data/plan/`](data/plan/)):

| Hazard | Residents today | Residents plan | Built footprint today (m²) | Built footprint plan (m²) |
|---|---|---|---|---|
| River flood | 40 | 0 | 30,746 | 0 |
| Coastal flood | 2,034 | 0 | 732,337 | 0 |
| Liquefaction | 92,572 | 0 (17 shapes with 6,762 residents have no data) | 4,792,112 | 0 |
| Landslide | 318,356 | 0 | 13,366,160 | 0 |
| Wildfire | 86,057 | 0 | 3,152,002 | 0 |
| Hot days | 0 | 0 | 0 | 0 |
| Earthquake (`quake_pga` ≥ 0.1 g, whole city) | 831,816 | 831,816 | 33,676,465 | 13,795,934 |

Earthquake shaking covers the whole city in both cases; PangeAI scores earthquake through liquefaction (see below). The plan's built footprint counts only the new home shapes.

Cross-check: the same plan merged into 32 areas (ref da223b52afb5bd66) also shows 0 residents and 0 m² in every zone (call_ids in the log).

Not used: refs `a4dceab039de29b0` and `69fd83cb373e95a2` (earlier, incomplete attempts to save the single district cells).

## How to check our numbers

Every number we use is listed in [`data/call-log.csv`](data/call-log.csv) with its PangeAI receipt (`call_id`) or, for our own numbers, its source and calculation step. Receipts for the bonus model are in [`bonus/calls.md`](bonus/calls.md). The Python packages for the scripts in [`tools/`](tools/) are listed in [`requirements.txt`](requirements.txt) (`pip install -r requirements.txt`).

In our planned shapes (`save_shapes`), `built_m2` is the **building footprint**, the same measure as the GHSL baseline in `check_city` (confirmed by PangeAI, see [clarifications](docs/03-organizer-clarifications.md)). Floors and floor area are separate properties (`floors`, `floor_area_m2`).

## Smart and sustainable

All numbers come from [`tools/konzept_zahlen.py`](tools/konzept_zahlen.py), run on the PangeAI exports (`python -I tools/konzept_zahlen.py data/exports data/konzept_zahlen.json data/sf-boundary.geojson`). Results are in [`data/konzept_zahlen.json`](data/konzept_zahlen.json). The plan shapes for `save_shapes` and the twin are in [`data/konzept_zahlen_plan.geojson`](data/konzept_zahlen_plan.geojson). Each number links to its rows in the call log (call_ids, step, assumption keys). **assumption** marks a number that depends on a value we chose or took from an outside source. These values are listed under `annahmen` in `konzept_zahlen.json`, and with their source in the log.

### Where the ground holds

![Where the ground holds: safe ground vs the scored hazard zones](docs/img/sf-safe-ground.png)

Safe ground (no share in any scored zone) is 39.0 km², where 371,784 residents live today ([L25](data/call-log.csv?plain=1#L25)); the plan houses all 831,816 there. How the zones take the city apart step by step: [`docs/04-safe-ground.md`](docs/04-safe-ground.md) ([L286](data/call-log.csv?plain=1#L286)).

### At a glance

| Topic | Today | Plan | Log |
|---|---|---|---|
| Residents in the city (everyone stays) | 831,816 | 831,816 | [L7](data/call-log.csv?plain=1#L7), [L47](data/call-log.csv?plain=1#L47) |
| Residents in cells touching a hazard zone (moved to safe ground) | 460,032 | 0 | [L43](data/call-log.csv?plain=1#L43), [L48–52](data/call-log.csv?plain=1#L48-L52) |
| Landslide zone: residents in the zone | 318,356 | 0 (**assumption**: zone fixed, see below) | [L9](data/call-log.csv?plain=1#L9), [L48](data/call-log.csv?plain=1#L48) |
| Liquefaction zone: residents in the zone | 92,572 | 0 | [L10](data/call-log.csv?plain=1#L10), [L49](data/call-log.csv?plain=1#L49) |
| Wildfire zone: residents in the zone | 86,057 | 0 | [L11](data/call-log.csv?plain=1#L11), [L50](data/call-log.csv?plain=1#L50) |
| Coastal flood zone: residents in the zone | 2,034 | 0 | [L12](data/call-log.csv?plain=1#L12), [L51](data/call-log.csv?plain=1#L51) |
| River flood zone: residents in the zone | 40 | 0 | [L13](data/call-log.csv?plain=1#L13), [L52](data/call-log.csv?plain=1#L52) |
| New homes: floors needed in receiving districts (median / max) | – | 4.16 / 4.99 (**assumption**: 53 m² floor area per person, 40 % site coverage, up to 5 floors). The twin draws 5–6 floors on today's footprints, and Cool Blocks in 3 showcases, as illustrative massing; the scored numbers come from the saved shapes | [L56–57](data/call-log.csv?plain=1#L56-L57) |
| **Smart: transport** – residents within 800 m of subway or light rail | 64.1 % | 81.4 % (**assumption**: new homes only within 800 m) | [L58–59](data/call-log.csv?plain=1#L58-L59) |
| **Smart: shelters** – plan residents within 500 m of a shelter candidate (building on safe ground, footprint ≥ 1,000 m²) | – | 94.3 % live within 500 m of a safe harbour (straight line). For 99.88 % that line stays off coastal-flood ground; the other 974 residents live on small safe islands and get a ground-floor shelter in their own block (plan rule). | [L83](data/call-log.csv?plain=1#L83), [L285](data/call-log.csv?plain=1#L285) |
| Shelter candidates: footprint vs space needed | – | 3,658,158 m² in 1,507 buildings vs 2,911,356 m² needed (**assumption**: 3.5 m² per person, Sphere 2018) | [L80–82](data/call-log.csv?plain=1#L80-L82), [L42](data/call-log.csv?plain=1#L42) |
| Escape distance from cleared land to safe ground (median / 95th percentile, straight line) | – | 442 m / 1,498 m | [L86–87](data/call-log.csv?plain=1#L86-L87) |
| **Smart: shade** – residents in the cells with the most cooling degree days | 500,474 | 547,961 (more than today) | [L73–74](data/call-log.csv?plain=1#L73-L74) |
| New tree canopy to reach 30 % in receiving districts | – | 535 ha (**assumption**: 3-30-300 rule, Konijnendijk 2023) | [L79](data/call-log.csv?plain=1#L79), [L41](data/call-log.csv?plain=1#L41) |
| **Smart: power** – rooftop solar | – | 414 MW, 698 GWh/yr (**assumption**: 26 % of roof area usable, NREL Gagnon 2016; 5 MW per 45,000 m², Sunset Reservoir) | [L92–93](data/call-log.csv?plain=1#L92-L93), [L35–36](data/call-log.csv?plain=1#L35-L36) |
| Solar on the marsh (half of the 3.71 km² top-solar marsh inside the city boundary) | – | 55.2 MW, 96 GWh/yr (**assumption**: 50 % covered; 8.3 acres/MW, NREL Ong 2013) | [L135](data/call-log.csv?plain=1#L135), [L137–138](data/call-log.csv?plain=1#L137-L138), [L37](data/call-log.csv?plain=1#L37) |
| Wind: 8 turbines on cleared land inside the city boundary | – | 57 GWh/yr (**assumption**: 100 m rotor, 35 % efficiency, 500 m spacing) | [L140](data/call-log.csv?plain=1#L140), [L142](data/call-log.csv?plain=1#L142) |
| Solar + wind, total | – | 851 GWh/yr = 28.4 % of CleanPowerSF (**assumption**: about 3,000 GWh/yr, CPUC filing) | [L143–144](data/call-log.csv?plain=1#L143-L144), [L38](data/call-log.csv?plain=1#L38) |
| Residents within 1 km of a substation on safe ground | 41.6 % | 73.2 % | [L111–112](data/call-log.csv?plain=1#L111-L112) |
| **Sustainable** – new nature (built-up land returned to forest, marsh and fire-edge mosaic) | – | 5,366 ha | [L119](data/call-log.csv?plain=1#L119) |
| New carbon uptake on that land | – | 11,266 t C/yr = 41,307 t CO₂/yr (**assumption**: forest 2.7 t C/ha/yr, Project Drawdown; marsh 0.79 t C/ha/yr, Callaway et al. 2012; fire-edge mosaic counted at the forest rate, 2.7 t C/ha/yr) | [L122–123](data/call-log.csv?plain=1#L122-L123), [L39–40](data/call-log.csv?plain=1#L39-L40) |
| Green land built over | – | 0 ha (by design: new floor area only on built-up land) | [L115](data/call-log.csv?plain=1#L115) |
| Receiving districts inside protected areas | – | 0 cells | [L124](data/call-log.csv?plain=1#L124) |

How to read this:

- **460,032 are residents in cells touching a hazard zone**, not residents in a hazard zone. A 100 m cell counts as soon as any share of it lies in one of the five scored zones, and then the whole cell is cleared. Residents *in* each zone are the `check_city` numbers (call_id `61215bd196d80e46`): 318,356 landslide, 92,572 liquefaction, 86,057 wildfire, 2,034 coastal flood, 40 river flood. These overlap and are weighted by each cell's share in the zone, so they do not add up to 460,032.
- **The landslide zone is treated as fixed (assumption).** The landslide zone comes in coarse 1 km cells. We take it as the toolkit draws it, because the brief and the organisers on Discord say "zones are fixed from the data" (see [clarifications](docs/03-organizer-clarifications.md)). The plan value of 0 holds for the zone as drawn.
- **Shade gets harder.** Safe ground has less tree cover than the city as a whole (7.8 % vs 16.9 %, [L75–76](data/call-log.csv?plain=1#L75-L76)), and more residents end up in the cells with the most cooling degree days. That is why the plan adds 535 ha of tree canopy in the new districts.
- **Liquefaction data gap.** 978 cells (11,843 residents) have no liquefaction data. The plan does not clear them (`ohne_verfluessigungsdaten_raeumen = false`, [L45–46](data/call-log.csv?plain=1#L45-L46)).

### Smart: heat and the grid

San Francisco's highest projected cooling demand is low: at most 0.5 hot days a year and 725 cooling degree days (2041–2060; `read_sites` `6c4e93c33164c8b9`, [L16](data/call-log.csv?plain=1#L16), [L70](data/call-log.csv?plain=1#L70)). The plan moves some residents into warmer cells (500,474 → 547,961 residents in the cells with the most cooling degree days, [L73–74](data/call-log.csv?plain=1#L73-L74)), so the resident-weighted cooling demand rises only slightly (680.6 → 685.1 cooling degree days a year, [L71–72](data/call-log.csv?plain=1#L71-L72)). Heat is therefore not the main risk for the city's grid; losing power after an earthquake or flood is. That is why the homes move next to the grid on safe ground: 73.2 % of residents live within 1 km of a substation on safe ground (today 41.6 %, [L111–112](data/call-log.csv?plain=1#L111-L112)). Rooftop solar (698 GWh/yr) sits on the new and kept districts on safe ground. Marsh solar and the wind turbines stand on cleared land inside hazard zones, by design and with nobody living there; the solar panels' lower edge is 3.0 m, above the 2.83 m worst-case water level ([L283](data/call-log.csv?plain=1#L283)).

## Expert input

At the start we interviewed a German architect (Felix's father). His input shaped the plan, not the scored numbers:

- floor area per person as a rule of thumb (living space ≈ 75 % of gross floor area) → our 53 m² per person, marked as assumption, not an SF source ([L242](data/call-log.csv?plain=1#L242))
- keep new homes to about 5–6 storeys: higher means more shade on the street and wider spacing (German practice, not SF law)
- lay streets along the contour lines and avoid hollows and exposed hilltops
- build stiff, prefer concrete; after a quake, burst gas lines cause the fires (as in 1906)
- for floods: dikes, floodable ground floors, steel flood gates (New York practice)

## Where our plan hits the data's limits

We say openly where the data limits what a plan can prove.

- **Earthquake is scored through liquefaction.** `quake_pga` (≥ 0.1 g, 5 km cells) covers all 831,816 residents of San Francisco (`check_city`, call_id `61215bd196d80e46`). PangeAI scores earthquake through liquefaction (susceptibility class 4–5 and ≥ 0.1 g), so moving people off liquefiable ground is our earthquake answer in the score. On top of that we build for shaking everywhere: stiff structures, concrete over timber, no gas mains in hazard ground (after-quake fire, as in 1906), and shelters on safe ground.
- **Landslide and liquefaction are coarse.** Both are 1 km classes, and San Francisco covers only a few of these cells. Numbers for these two hazards are approximate. Liquefaction has no data for 1.8 % of residents, so its count is a lower bound.
- **Construction does not count, location does.** **Today** comes from `check_city` (call_id `61215bd196d80e46`): residents of the 2025 population layer (100 m) inside each hazard zone. **The plan** is counted from our own `residents` field on each saved shape, scaled by the share of the shape's area that lies inside the zone (organisers, Discord 02:55, see [clarifications](docs/03-organizer-clarifications.md)). A flood-proofed ground floor or a seismic retrofit does not move a shape out of a zone, so it changes neither count.
- **Coastal flood ignores existing defences.** The toolkit's coastal flood (2.83 m: 1-in-1000-year storm tide 1.80 m plus 2100 sea level 1.03 m) does not include seawalls or levees.
- **Heat is city-wide.** Hot days and cooling demand come in cells of about 28 km. They describe San Francisco's climate, not single streets. Today the city has 0 residents in the hot-days zone.
- **Our boundary vs the toolkit's.** We built our city boundary from the US Census Bureau file (cb_2023_us_county_500k, GEOID 06075, land only, incl. Treasure Island and Yerba Buena Island; 121.4 km2). It matches 99.95 % of the boundary PangeAI returns for San Francisco. Where our own data and the toolkit differ, we show both and say why. Marsh solar and wind sites only use 100 m cells whose centre lies inside this boundary ([L135–144](data/call-log.csv?plain=1#L135-L144)).
- **Cooling demand only as degree days.** The toolkit gives cooling degree days and hot days, not electricity demand; we did not convert them into kWh. The plan has no separate water element (no new reservoirs or cooling water).
- **Three numbers for missing liquefaction data, three different things.** 1.8 % of today's residents (`check_city`, 1.76 % unmodelled); 11,843 residents in 978 cells of our own 100 m grid ([L45–46](data/call-log.csv?plain=1#L45-L46)); 6,762 residents in 17 of the plan's saved shapes ([plan balance](data/plan_balance.json)). For these, 0 in the liquefaction zone is a lower bound.
- **`floors` in the saved shapes is not a building height.** It is 53 m² × residents ÷ built footprint. Kept districts with many large buildings and few residents therefore show values below 1; the twin draws real buildings instead.
- **Edge cells count whole.** Cleared land (marsh 30.04 + forest 46.0 + fire edge 9.21 km²) plus safe ground (38.94 km²) add up to more than the city's 121.4 km², because grid cells on the boundary are counted whole. Safe built-up land is 34.4 km² in `tools/safe_ground.py` (docs/04) and 34.48 km² in `tools/konzept_zahlen.py`: two scripts, same cells, rounding and cell area differ slightly.
- **Missing layers.** The soil carbon layer is not available in the toolkit (`list_layers`, call_id `e4ed8844b6adfe00`, [L131](data/call-log.csv?plain=1#L131)). There are no layers for schools, clinics, fire stations, transit stops or precipitation. Shelters therefore use large buildings on safe ground (footprint ≥ 1,000 m²) as a proxy.

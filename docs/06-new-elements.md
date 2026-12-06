# New elements in the plan: why, hazard check, benefit

The organisers asked teams to justify every new element they add (Discord, `#challenge-pangea-ai`, 6 Dec 2026 04:08). For each element below: why it makes sense, its hazard check, and its benefit with the number from the [README](../README.md#smart-and-sustainable).

The rule for every element: **no homes in a hazard zone.** The plan's homes are the 369 shapes saved with `save_shapes` (final ref `01a4c78cefa7cece`); `read_sites` puts 0 residents and 0 m² of them in each of the five scored zones ([README, Submitted plan](../README.md#submitted-plan), `data/plan_balance.json`). None of the new elements below holds homes. In our own check, none of the land elements (marsh solar, wind masts, dike, nature) overlaps a home cell: 0 m², `overlap_with_districts_m2` in [`twin/data/plan.js`](../twin/data/plan.js), built by [`tools/build_plan_js.py`](../tools/build_plan_js.py). Hazard reads are in [docs/05](05-read-sites-konzept.md). All elements can be seen in the [digital twin](../twin/index.html) (Plan view, "Smart & Sustainable").

## Solar marsh

- **Why:** half of the top-solar land on the cleared marsh gets ground-mounted solar. That land must stay free of homes anyway, and panels need no permanent occupants.
- **Hazard check:** it lies on cleared land, so it is in hazard zones by design. `read_sites` on the earlier 3.95 km² polygon (`1b2d54ad961d162c`) gave zone shares of liquefaction 0.81, flood_coast 0.21, landslide 0.19. The current 3.71 km² polygon is a part of it and was not read again ([docs/05](05-read-sites-konzept.md#not-read-again)). No homes on it, so it adds 0 residents to any zone.
- **In the worst case:** the field stands in the liquefaction and coastal flood zones; nobody lives there, and the panels' lower edge (3.0 m) is above the 2.83 m worst-case water level ([L283](../data/call-log.csv?plain=1#L283)). How it is built does not change the score (organisers, Discord, [docs/03](03-organizer-clarifications.md)).
- **Benefit:** 55.2 MW, 96 GWh/yr ([L137–138](../data/call-log.csv?plain=1#L137-L138)).

## Windmill Gate (8 wind turbines)

- **Why:** the strongest wind in the city blows over the cleared west edge (top 10 % of cells: ≥ 244 W/m² at 100 m). Turbines go there, at least 500 m from homes and from each other.
- **Hazard check:** `read_sites` `13181b4b44c5b939` ([L152](../data/call-log.csv?plain=1#L152)): all 8 sites inside the city boundary. Each one is in at least one scored zone (landslide at 7 of 8), by design on cleared land. No one lives at a turbine site.
- **In the worst case:** the turbines stand in hazard zones (landslide at 7 of 8); nobody lives there, and a damaged turbine costs power, not homes. How they are built does not change the score (organisers, Discord, [docs/03](03-organizer-clarifications.md)). Rooftop solar (698 GWh/yr) stays on safe ground.
- **Benefit:** mean 297 W/m² at the 8 sites, 57 GWh/yr ([L141–142](../data/call-log.csv?plain=1#L141-L142)). Solar + wind: 851 GWh/yr = 28.4 % of CleanPowerSF ([L143–144](../data/call-log.csv?plain=1#L143-L144)).

## Safe harbours

- **Why:** the city has no shelter layer in the toolkit (list_layers `e4ed8844b6adfe00`). We use large buildings on safe ground (footprint ≥ 1,000 m²) as places to gather after a quake, fire or flood.
- **Hazard check:** all 1,507 stand on 100 m cells with a zone share of 0 in all five scored zones (exports `0142b4843f63cc58`, `bc307c3712cc0f6a`). They were not read one by one with `read_sites` ([docs/05](05-read-sites-konzept.md#not-read-again)). They are not new homes.
- **Benefit:** 94.3 % of plan residents live within 500 m of one ([L83](../data/call-log.csv?plain=1#L83)); 3,658,158 m² of footprint vs 2,911,356 m² needed at 3.5 m² a person ([L80–82](../data/call-log.csv?plain=1#L80-L82)).

## Substations on safe ground

- **Why:** power must keep running after the worst case. Of the city's 86 substations, 31 stand on safe ground; the new districts are placed near them.
- **Hazard check:** `read_sites` `08bc0abfb2695cf8`, `00dc25e9f7e4b13a`, `cecaca7eb678b4c1`, `7935765903f9515e` ([L153–156](../data/call-log.csv?plain=1#L153-L156)): 31 of 31 inside the boundary and out of every scored zone. One (Treasure Island) has no liquefaction data.
- **Benefit:** residents within 1 km of a safe substation: 41.6 % today, 73.2 % in the plan ([L111–112](../data/call-log.csv?plain=1#L111-L112)).

## Ferry Building dike

- **Why:** the Ferry Building is one of the icons we keep. A ring dike 3.5 m high is higher than the worst-case water level of 2.83 m (storm tide 1.80 m + sea level 1.03 m, `check_city` `61215bd196d80e46`).
- **Hazard check:** the building is in the coastal flood zone, and our own check also finds liquefaction and river-flood cells under it. The organisers confirmed that defences do not change the scored zone (Discord 03:52, [docs/03](03-organizer-clarifications.md)), so the twin still shows the Ferry Building red in the worst case. The dike holds no homes: residents 0.
- **Benefit:** a landmark kept dry up to 0.67 m above the toolkit's worst-case water level (3.5 m − 2.83 m). This is our argument with data, not a change in the score.

## Transit band

- **Why:** everyone who moves gets a new home within 800 m of metro or light rail: just under half a mile, the California transit-zone standard (SB 79). That is the rule that decides where the new districts go.
- **Hazard check:** the band is a map layer, not a building. The homes inside it are the plan's district cells; `read_sites` puts 0 of them in every scored zone (`data/plan_balance.json`).
- **Benefit:** residents within 800 m of metro or light rail: 64.1 % today, 81.4 % in the plan ([L58–59](../data/call-log.csv?plain=1#L58-L59)).

## Forest canopy, tidal marsh, fire-edge mosaic

- **Why:** the land we clear lies in the hazard zones. Instead of standing empty it becomes nature: forest on the landslide slopes, tidal marsh on the liquefiable and flood-prone shore, and an open fire-edge mosaic where homes met wildland.
- **Hazard check:** these areas are the hazard zones, by design, and hold no homes in the plan. Today 102,729 (marsh), 311,729 (forest) and 45,574 (fire edge) residents live there; all of them move to safe ground (`data/konzept_zahlen.json`). The wildfire zone stays fixed, so the mosaic does not lower the scored number (Discord 02:55, [docs/03](03-organizer-clarifications.md)).
- **Benefit:** 5,366 ha of new nature ([L119](../data/call-log.csv?plain=1#L119)), taking up 41,307 t CO₂ a year ([L122–123](../data/call-log.csv?plain=1#L122-L123)). Green land built over: 0 ha ([L115](../data/call-log.csv?plain=1#L115)).

## Warning chain (concept)

- **Why:** the 2021 flood in Germany showed that warnings exist but do not always reach people: 29 % of the people surveyed in Rhineland-Palatinate (the Ahr valley) and 35 % in North Rhine-Westphalia said they got none ([L265](../data/call-log.csv?plain=1#L265), Thieken et al. 2023). The gap was the last mile. In our plan every alert comes with a destination: the nearest safe harbour.
- **What the twin shows ("Play warning chain", Plan view):** sensors pulse in the marsh, an "RSI City alert" card appears (our own design, marked concept, not an official alert), a route runs from the example place to the nearest safe harbour, and the harbour lights up. Example place: the marsh cell with the most residents today (652); nearest safe harbour #540, **393 m** straight line ([L274](../data/call-log.csv?plain=1#L274)). 287 sensors on a 500 m grid in the marsh and on the slopes are a concept and a drawing choice ([L275](../data/call-log.csv?plain=1#L275)).
- **Hazard check:** sensors and routes hold no homes. The destination is a safe harbour on a cell with zone share 0 in all five scored zones (see Safe harbours above).
- **Benefit:** no new number; it shows how the safe harbours (94.3 % of plan residents within 500 m, [L83](../data/call-log.csv?plain=1#L83)) are used.

## Earthquake automation ("no fire like 1906")

- **Why:** in San Francisco only about 8 seconds of warning are possible before very strong shaking ([L266](../data/call-log.csv?plain=1#L266), USGS 2018). That is too short to evacuate, but long enough for machines: alerts can slow trains and close valves ([L267](../data/call-log.csv?plain=1#L267), USGS ShakeAlert), and BART trains slow automatically to 27 mph ([L268](../data/call-log.csv?plain=1#L268)). After 1906 most of the damage came from fire: of $400 million, $80 million came from the earthquake alone ([L269](../data/call-log.csv?plain=1#L269), USGS).
- **What the twin shows:** while "Earthquake + liquefaction" plays (Today and Plan): the panel "Early warning → valves close, trains brake", the metro and light-rail lines, 106 brake points every 1 km along them ([L277](../data/call-log.csv?plain=1#L277)) and the 31 substations on safe ground. The sources name valves for water systems, so the twin says "valves", not "gas valves".
- **Hazard check:** no new building, no homes. The quake zone (≥ 0.1 g) covers the whole city today and in the plan; it is scored through liquefaction, and no plan home is in the liquefaction zone.
- **Benefit:** qualitative; no score change is claimed.

## Fire-edge mosaic

- **Why:** the cleared land where homes met wildland stays green instead of being cleared bare. It becomes a mosaic of broadleaf woodland, orchards and grazed meadow. Broadleaf trees burn less readily than conifers ([L270](../data/call-log.csv?plain=1#L270), Green Municipal Fund); grazed fields work as fire breaks ([L271](../data/call-log.csv?plain=1#L271), UF/IFAS FR249).
- **What the twin shows:** 9.21 km² of fire-edge land (436 ha new nature, `data/konzept_zahlen.json`) as 432 broadleaf, 332 orchard and 403 meadow cells, with goats from zoom 14.5. Which cover goes where is fixed per 300 m patch and is a drawing choice ([L276](../data/call-log.csv?plain=1#L276)).
- **Hazard check:** the land is in the wildfire zone by design and holds no homes. The wildfire zone stays fixed, so the mosaic does not lower the scored number (Discord 02:55, [docs/03](03-organizer-clarifications.md)).
- **Benefit:** part of the 5,366 ha of new nature ([L119](../data/call-log.csv?plain=1#L119)).

## Boardwalks and memory posts in the marsh

- **Why:** the old streets in the cleared marsh are not torn out but become narrow wooden boardwalks; posts trace the blocks that once stood there. The city remembers where it moved from.
- **What the twin shows:** 877 km of roads with their midpoint in a marsh cell, the same rule and number as the transport count ([L66](../data/call-log.csv?plain=1#L66), [L272](../data/call-log.csv?plain=1#L272)), and the outlines of 20,694 removed buildings with their centre in the tidal marsh ([L273](../data/call-log.csv?plain=1#L273)), with 1.5 m posts at their corners near the camera (drawing only).
- **Hazard check:** boardwalks and posts are in the liquefaction and coastal flood zones by design; they hold no homes (residents 0, built footprint 0).
- **Benefit:** access to the marsh without building on it; no score change is claimed.

## How the twin draws the new districts (illustrative massing)

- **Scored vs drawn:** the scored numbers are those of the 369 saved shapes (final ref `01a4c78cefa7cece`); nothing was saved again. The buildings in the new-district (D) cells of the twin are a drawing: "illustrative massing".
- **Variant A, all D cells:** today's footprints from `data/buildings.js`, height = max(height_m, 5 × 3.2 m); buildings without height_m get 5 × 3.2 m. Towers never get lower. Pop-up: "New 5-storey concrete building replacing today's low-rise (same footprint)". New buildings anthracite with a gold roof edge; kept districts neutral and unchanged.
- **Variant B, Cool Blocks, only in 3 showcase districts:** the three 500 m squares with the most regular street blocks (from `roads_f8fece2d.geojson`) touching D cells within 600 m of metro / light rail, at least 1.5 km apart; D cells with their centre within 350 m of a showcase centre. Low buildings (height_m ≤ 10 m or no height) give way to a closed perimeter ring along the block edge, 13 m deep, 5 floors × 3.2 m, around a green courtyard with trees; taller buildings stay; streets stay free; blocks under 40 m wide or irregular keep variant A. Pop-up: "Cool Blocks: perimeter blocks of 5 storeys around green courtyards (model: Barcelona superblocks). Towers stay. Illustrative massing; scored numbers come from the submitted shapes."

| Showcase | Centre (lat, lon) | Regular blocks |
|---|---|---:|
| Mission | 37.76735, −122.41838 | 19 |
| SoMa | 37.78124, −122.40752 | 19 |
| Sunset | 37.75891, −122.48147 | 17 |

- **Check per D cell:** floor area of the drawn buildings ÷ 53 m² ≥ residents of the cell; if not, 6 floors (variant A: max(height_m, 6 × 3.2 m); Cool Blocks: 6-floor rings); if that is not enough, the cell is noted ([L281–282](../data/call-log.csv?plain=1#L281-L282)):

| D cells | Count |
|---|---:|
| Variant A (today's footprints) | 2,648 |
| of these at 6 floors | 894 |
| Variant B (Cool Blocks, 3 showcases) | 119 |
| of these with rings at 6 floors | 27 |
| Noted: the drawing holds fewer places than the cell's residents | 796 (777 A, 19 B) |
| All D cells | 2,767 |

- **Why cells are noted:** many dense D cells receive more residents than today's footprints at 6 floors can hold, and some D cells have no building today, so nothing is drawn there. This only concerns the drawing; the plan's residents and the hazard check come from the saved shapes and `read_sites` (all 0).
- **Checks:** no Cool Block ring stands on a street (the build script stops otherwise); none of the 31,440 D buildings shown is lower than today; the 108 buildings of 60 m or more in D cells keep their height; 1,186 low buildings in the showcases are replaced by 276 rings.
- **Solar marsh drawing:** panel rows on posts, lower edge 3.0 m, above the 2.83 m worst-case water level (`check_city` `61215bd196d80e46`); 1,199 row pieces, 5,717 posts; drawing only, capacity and yield stay 55.2 MW / 96 GWh/yr.

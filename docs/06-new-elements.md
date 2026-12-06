# New elements in the plan: why, hazard check, benefit

The organisers asked teams to justify every new element they add (Discord, `#challenge-pangea-ai`, 6 Dec 2026 04:08). For each element below: why it makes sense, its hazard check, and its benefit with the number from the [README](../README.md#smart-and-sustainable).

The rule for every element: **no homes in a hazard zone.** The plan's homes are the 369 shapes saved with `save_shapes` (final ref `01a4c78cefa7cece`); `read_sites` puts 0 residents and 0 m² of them in each of the five scored zones ([README, Submitted plan](../README.md#submitted-plan), `data/plan_balance.json`). None of the new elements below holds homes. In our own check, none of the land elements (marsh solar, wind masts, dike, nature) overlaps a home cell: 0 m², `overlap_with_districts_m2` in [`twin/data/plan.js`](../twin/data/plan.js), built by [`tools/build_plan_js.py`](../tools/build_plan_js.py). Hazard reads are in [docs/05](05-read-sites-konzept.md). All elements can be seen in the [digital twin](../twin/index.html) (Plan view, "Smart & Sustainable").

## Solar marsh

- **Why:** half of the top-solar land on the cleared marsh gets ground-mounted solar. That land must stay free of homes anyway, and panels need no permanent occupants.
- **Hazard check:** it lies on cleared land, so it is in hazard zones by design. `read_sites` on the earlier 3.95 km² polygon (`1b2d54ad961d162c`) gave zone shares of liquefaction 0.81, flood_coast 0.21, landslide 0.19. The current 3.71 km² polygon is a part of it and was not read again ([docs/05](05-read-sites-konzept.md#not-read-again)). No homes on it, so it adds 0 residents to any zone.
- **Benefit:** 55.2 MW, 96 GWh/yr ([L137–138](../data/call-log.csv?plain=1#L137-L138)).

## Windmill Gate (8 wind turbines)

- **Why:** the strongest wind in the city blows over the cleared west edge (top 10 % of cells: ≥ 244 W/m² at 100 m). Turbines go there, at least 500 m from homes and from each other.
- **Hazard check:** `read_sites` `13181b4b44c5b939` ([L152](../data/call-log.csv?plain=1#L152)): all 8 sites inside the city boundary. Each one is in at least one scored zone (landslide at 7 of 8), by design on cleared land. No one lives at a turbine site.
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

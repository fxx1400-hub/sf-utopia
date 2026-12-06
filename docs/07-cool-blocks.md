# Cool Blocks: the new districts, modelled on Barcelona's superblocks

Where do the 460,032 people go who live in cells touching a scored hazard zone today ([README](../README.md))? Not into towers, and not onto green land. This page explains the idea behind the new districts and how the digital twin draws them. Every number below is taken from the [README](../README.md), [docs/06](06-new-elements.md) or `data/call-log.csv`; nothing new is added here.

## Why

- **Only where the city is already built, and only where the Earth holds.** New homes go only on today's built-up ground that has no share in any scored hazard zone, within 800 m of metro or light rail (assumption, see [docs/06, Transit band](06-new-elements.md#transit-band)).
- **Low-rise homes become five-storey concrete buildings.** Near the rail lines, today's low-rise homes are replaced by buildings of five storeys (six where a cell needs the floor area, see the check below). Concrete, stiff enough for the next quake. How a building is built does not change the score; only location counts ([docs/03](03-organizer-clarifications.md)).
- **Where the street grid allows, they close into Cool Blocks.** A perimeter block around a green courtyard: the European city block of Barcelona's Eixample, with the calm streets of its superblocks (*superilles*).
- **Low on purpose.** Taller buildings put more of the street in shade. Five storeys give enough floor area at 53 m² per person (assumption; floors needed in the new districts: median 4.16, max 4.99, [README](../README.md)) and keep the streets bright.
- **What stays.** The towers stay. The streets stay. Zero hectares of green land are built over ([L115](../data/call-log.csv?plain=1#L115)).

## Hazard check

- Cool Blocks stand only in new-district (D) cells. The plan's homes are the 369 shapes saved with `save_shapes` (final ref `01a4c78cefa7cece`); `read_sites` puts 0 residents in each of the five scored zones (`data/plan_balance.json`).
- The blocks themselves are a drawing in the twin (illustrative massing), not separately scored shapes.

## Benefit

- No new score number is claimed for the blocks themselves.
- Together with the rest of the plan: 81.4 % of residents within 800 m of metro or light rail, up from 64.1 % ([L58–59](../data/call-log.csv?plain=1#L58-L59)); 0 ha of green land built over ([L115](../data/call-log.csv?plain=1#L115)).

## What the twin shows

Full drawing rules and checks: [docs/06, How the twin draws the new districts](06-new-elements.md#how-the-twin-draws-the-new-districts-illustrative-massing).

- **Variant A, all D cells:** today's footprints, raised to 5 storeys (towers never get lower).
- **Variant B, Cool Blocks, in 3 showcase districts:** Mission, SoMa and Sunset. Low buildings give way to a closed perimeter ring, 13 m deep, 5 floors, around a green courtyard with trees; taller buildings stay; streets stay free. 1,186 low buildings are replaced by 276 rings.
- **Check per D cell:** floor area ÷ 53 m² ≥ residents of the cell, otherwise 6 floors; 796 of 2,767 D cells are noted where the drawing holds fewer places than the cell's residents ([L281–282](../data/call-log.csv?plain=1#L281-L282)). This concerns only the drawing; the scored residents come from the saved shapes.

## In one sentence (pitch)

> Cool Blocks: five storeys, green courtyards, a train within ten minutes' walk. The towers stay, no park is built over.

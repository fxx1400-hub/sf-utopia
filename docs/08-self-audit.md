# Self-audit: five numbers re-checked

On 6 Dec 2026 (07:32–07:50) we re-checked our own repo at commit `7e2393a`, the way the jury says it will ("We re-check five"). Five rows were drawn at random from every row of [`data/call-log.csv`](../data/call-log.csv) with a number in its result (`random.seed(20261206)`). Each number was recomputed, or read again with a read-only PangeAI call. No `save_shapes`. The three `read_sites` calls are in the call log as self-audit rows, [L289–L291](../data/call-log.csv?plain=1#L289-L291).

| Row | Number | Re-checked with | Result |
|---|---|---|---|
| [L37](../data/call-log.csv?plain=1#L37) | 8.3 acres/MW = 33,589 m²/MW (NREL, Ong et al. 2013) | arithmetic: 8.3 × 4,046.856 m²; follow-on numbers 3.71 km² × 0.5 ÷ 33,589 m² = 55.2 MW, 55.2 MW × 4.757 × 365 = 95.9 GWh | matches. The NREL source itself could not be opened from the audit machine, so the value 8.3 rests on the citation |
| [L140](../data/call-log.csv?plain=1#L140) | 8 wind sites, 323 / 323 / 292 / 291 / 289 / 287 / 287 / 287 W/m² | `read_sites` `3e3e2b14a1bb576e` at the site coordinates | matches: 322.8, 322.8, 291.6, 290.9, 289.3, 287.2, 286.7 (7 of 8 read), all inside the boundary; mean 297 ([L141](../data/call-log.csv?plain=1#L141)) and 57.2 GWh ([L142](../data/call-log.csv?plain=1#L142)) recomputed |
| [L164](../data/call-log.csv?plain=1#L164) | final ref `01a4c78cefa7cece`, 369 features | `read_sites` `15b017b107d0c66c` on the final ref, offset 362; `data/plan_shapes.geojson` counted | matches: 7 sites from offset 362 and no next page, so 369; the GeoJSON has 369 unique ids, residents sum 831,816, `built_m2` 13,795,934 |
| [L180](../data/call-log.csv?plain=1#L180) | plan-D-060 to 065: 25,645 residents, 0 in all five scored zones | `read_sites` `40cc5a01b0012d15` on the **final** ref, offset 60 | matches: 5,295 + 5,238 + 5,087 + 5,166 + 2,070 + 2,789 = 25,645; zone share, residents and built m² in zone are 0 in all five zones |
| [L283](../data/call-log.csv?plain=1#L283) | solar panels' lower edge 3.0 m above the 2.83 m worst-case water; 1,199 row pieces, 5,717 posts | `check_city` `f41ee64dd4cdebe1` (level 2.827 m); count in `twin/data/plan.js` | matches: 1,199 `solar_panel` and 5,717 `solar_post` features; the twin's pop-up shows 3 m |

Outside the sample, the repeated `check_city` (`f41ee64dd4cdebe1`, [L260](../data/call-log.csv?plain=1#L260)) gave the same baseline values as rows L7–L15.

**Result: 5 of 5 numbers match.** Most of the audit's other findings (wording in the README and the twin, missing files) were fixed in the commits after `7e2393a`.

**How to repeat it:** draw five rows from `data/call-log.csv` with `random.seed(20261206)`, then rerun the script named in each row (for example `python -I tools/konzept_zahlen.py data/exports data/konzept_zahlen.json data/sf-boundary.geojson`) or read the same coordinates or ref again with `read_sites`, and compare.

# Plan files behind `save_shapes` and `plan_balance.json`

| File | What it is | Log |
|---|---|---|
| `batches/batch_00.json` … `batch_07.json` | the 8 GeoJSON batches of the first save chain (ends in ref `b5004541117ea9ef`, superseded) | L165–L169 |
| `v2/batches/` | the batches of the submitted chain: 00–02 reused, 03 re-saved with plan-D-191/192 clipped to the city boundary, 04–07 appended (final ref `01a4c78cefa7cece`) | L157–L164 |
| `save_log.csv`, `save_log_v2.csv` | call_id, ref and feature count per `save_shapes` call of the two chains | L157–L169 |
| `exposure_rows_final.csv` | one row per saved shape: residents, built_m2 and, per layer, modelled / zone_share / residents and built m² in the zone, with the `read_sites` call_id it came from | L170–L232 |
| `final_totals.json` | the sums over these rows, as copied into [`../plan_balance.json`](../plan_balance.json) | L233–L239 |

367 shapes were read on the earlier ref `b5004541117ea9ef` (identical geometry), plan-D-191/192 on the final ref `01a4c78cefa7cece` (call `3df1ddd8751bf3b2`).

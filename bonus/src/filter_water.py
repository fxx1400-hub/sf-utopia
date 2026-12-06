"""Drop green/park finds that touch water from finds_top.geojson (run after select_top.py finalize).

Usage: python filter_water.py <bonus_dir> <grid_100m_with_water_occurrence.tif>

A green find "touches water" if, within its cells grown by one 20 m cell:
  - water_occurrence (export_grid, call dd21d19ef6c0875b, band "water_occurrence") > WATER_OCC_MIN %, or
  - the model predicts water (class 3) in any cell.
"""
import json
import sys
from pathlib import Path

import numpy as np
import rasterio
from scipy import ndimage

WATER_CALL = "dd21d19ef6c0875b"
WATER_OCC_MIN = 5.0


def main(bonus, water_tif):
    bonus = Path(bonus)
    top_path = bonus / "outputs/finds_top.geojson"
    top = json.loads(top_path.read_text(encoding="utf-8"))
    allf = json.loads((bonus / "outputs/finds.geojson").read_text(encoding="utf-8"))["features"]
    z = np.load(bonus / "outputs/find_cells.npz")
    H, W = z["shape"]
    offs = np.r_[0, np.cumsum(z["counts"])]
    cells = {f["properties"]["find_id"]: z["cells"][offs[i]:offs[i + 1]] for i, f in enumerate(allf)}

    with rasterio.open(bonus / "outputs/prediction_20m.tif") as s:
        pred = s.read(1); T = s.transform
    with rasterio.open(water_tif) as s:
        band = list(s.descriptions).index("water_occurrence") + 1
        occ = s.read(band).astype(np.float32); WT = s.transform; wnd = s.nodata
    if wnd is not None:
        occ[occ == wnd] = 0
    occ = np.nan_to_num(occ, nan=0.0)
    # water_occurrence sampled at every 20 m cell centre
    rr, cc = np.mgrid[0:H, 0:W]
    lon, lat = rasterio.transform.xy(T, rr.ravel(), cc.ravel())
    wr, wc = rasterio.transform.rowcol(WT, lon, lat)
    wr = np.clip(np.asarray(wr), 0, occ.shape[0] - 1); wc = np.clip(np.asarray(wc), 0, occ.shape[1] - 1)
    occ20 = occ[wr, wc].reshape(H, W)
    wet = (occ20 > WATER_OCC_MIN) | (pred == 3)

    keep, removed = [], []
    for f in top["features"]:
        p = f["properties"]
        if p["class"] != "green / park":
            keep.append(f); continue
        m = np.zeros(H * W, bool); m[cells[p["find_id"]]] = True
        m = ndimage.binary_dilation(m.reshape(H, W))
        if wet[m].any():
            removed.append(p["find_id"])
        else:
            p["receipts"]["water_check"] = WATER_CALL
            keep.append(f)
    top["features"] = keep
    top_path.write_text(json.dumps(top), encoding="utf-8")
    groups = {}
    for f in keep:
        k = f'{f["properties"]["hazard"]} / {f["properties"]["class"]}'
        groups[k] = groups.get(k, 0) + 1
    print(json.dumps({"removed_green_touching_water": len(removed), "removed_ids": removed,
                      "kept": len(keep), "kept_by_group": groups}, indent=1))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])

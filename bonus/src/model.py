"""Bonus model: what already stands in SF hazard zones, from a Sentinel-2 RGB scene alone.

Inputs (all from the PangeAI toolkit, receipts in ../calls.md):
  - Sentinel-2 TCI scene (find_scenes, call a13f79931bf3b9d0)
  - land_cover 20 m grid (export_grid, call aa3d22601e2fb122) -> training labels only
  - hazard 20 m grid (export_grid, call 04fdd0d47a6f12fa) -> zones to report finds in

The classifier sees ONLY image features (RGB + texture). Land cover is used as the
training target, never as an input.

Usage: python model.py <bonus_dir>
"""
import json
import sys
from pathlib import Path

import numpy as np
import rasterio
from rasterio.enums import Resampling
from rasterio.transform import Affine
from rasterio.vrt import WarpedVRT
from scipy import ndimage
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, confusion_matrix

SCENE_URL = ("https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/"
             "10/S/EG/2025/12/S2B_10SEG_20251229_0_L2A/TCI.tif")
SCENE_CALL = "a13f79931bf3b9d0"
LC_CALL = "aa3d22601e2fb122"
HZ_CALL = "04fdd0d47a6f12fa"

CLASSES = ["built-up", "green / park", "bare (sand / building site)", "water"]
# land_cover band order (1-based): tree, shrub, grass, crop, built, bare, snow, water, wetland, mangroves, moss
LC_GROUPS = {0: [5], 1: [1, 2, 3, 4, 9, 10, 11], 2: [6, 7], 3: [8]}
LABEL_MIN_SHARE = 0.6           # a cell is a training label only if one group covers >= 60 %
ZONE_MIN_SHARE = 0.5            # a cell is in a hazard zone if >= 50 % of it is in_zone
MIN_FIND_CELLS = 10             # 10 cells of 20 m = 4,000 m2
MIN_FIND_CONF = 0.7             # mean model confidence over the patch
TILE = 10                       # finds are cut into 10x10-cell (200 m) tiles
FIND_CLASSES = [0, 1, 2]        # water is not "something that stands there"
HAZARDS = {  # name -> 1-based band in hazard grid
    "flood_coast": 1, "wildfire": 11, "liquefaction": 17, "landslide": 23}
SEED = 42


def read_scene(grid_profile, out_path):
    """Warp the scene onto the 20 m grid at 2x (10 m-ish) so every grid cell has 2x2 pixels."""
    t = grid_profile["transform"]
    fine = Affine(t.a / 2, t.b, t.c, t.d, t.e / 2, t.f)
    w, h = grid_profile["width"] * 2, grid_profile["height"] * 2
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif"):
        with rasterio.open(SCENE_URL) as src, WarpedVRT(
                src, crs="EPSG:4326", transform=fine, width=w, height=h,
                resampling=Resampling.bilinear) as vrt:
            img = vrt.read().astype(np.float32)
    prof = dict(driver="GTiff", width=w, height=h, count=3, dtype="uint8",
                crs="EPSG:4326", transform=fine, compress="deflate")
    with rasterio.open(out_path, "w", **prof) as dst:
        dst.write(np.clip(img, 0, 255).astype(np.uint8))
    return img


def features(img):
    """Per 20 m cell: colour + texture at several scales, computed from the 10 m image only."""
    r, g, b = img / 255.0
    bright = (r + g + b) / 3
    gx = ndimage.sobel(bright, 0)
    gy = ndimage.sobel(bright, 1)
    grad = np.hypot(gx, gy)
    base = {"r": r, "g": g, "b": b, "bright": bright,
            "g_r": (g - r) / (g + r + 1e-3), "b_r": (b - r) / (b + r + 1e-3),
            "exg": 2 * g - r - b, "grad": grad}
    feats, names = [], []
    for k, a in base.items():
        for size in (2, 5, 11):     # 20 m, 50 m, 110 m windows
            m = ndimage.uniform_filter(a, size)
            feats.append(m); names.append(f"{k}_mean{size}")
            if k in ("bright", "exg", "g_r"):
                sd = np.sqrt(np.maximum(ndimage.uniform_filter(a * a, size) - m * m, 0))
                feats.append(sd); names.append(f"{k}_std{size}")
    f = np.stack(feats)
    # down to the 20 m grid: take the 2x2 block mean
    c, H, W = f.shape
    f = f.reshape(c, H // 2, 2, W // 2, 2).mean(axis=(2, 4))
    return f, names


def main(bonus):
    bonus = Path(bonus)
    data, out = bonus / "data", bonus / "outputs"
    out.mkdir(exist_ok=True)

    with rasterio.open(data / f"landcover_20m_{LC_CALL}.tif") as s:
        lc = s.read().astype(np.float32); prof = s.profile; lc_nodata = s.nodata
    with rasterio.open(data / f"hazards_20m_{HZ_CALL}.tif") as s:
        hz = s.read().astype(np.float32); hz_nodata = s.nodata

    inside = np.isfinite(lc).all(0)
    if lc_nodata is not None and np.isfinite(lc_nodata):
        inside &= ~(lc == lc_nodata).any(0)
    lc = np.where(inside, lc, 0)
    lc_sum = lc.sum(0)
    inside &= lc_sum > 0.5          # edge cells that are mostly outside the boundary drop out

    img = read_scene(prof, data / "s2_tci_20251229_sf_10m.tif")
    X, names = features(img)
    valid = inside & (img.reshape(3, img.shape[1] // 2, 2, img.shape[2] // 2, 2).sum((0, 2, 4)) > 0)

    # labels from land cover groups
    shares = np.stack([lc[[i - 1 for i in LC_GROUPS[k]]].sum(0) for k in range(len(CLASSES))])
    shares /= np.maximum(lc_sum, 1e-6)
    label = np.where(shares.max(0) >= LABEL_MIN_SHARE, shares.argmax(0), -1)
    label[~valid] = -1

    # spatial hold-out: 40x40-cell tiles (800 m), every 5th tile in a checkerboard-ish pattern is test
    H, W = label.shape
    ty, tx = np.mgrid[0:H, 0:W]
    test_tile = ((ty // 40) * 7 + (tx // 40) * 3) % 5 == 0
    lab_mask = label >= 0
    tr = lab_mask & ~test_tile
    te = lab_mask & test_tile

    rng = np.random.default_rng(SEED)
    Xf = X.reshape(X.shape[0], -1).T
    tr_idx = np.flatnonzero(tr.ravel())
    if tr_idx.size > 150_000:
        tr_idx = rng.choice(tr_idx, 150_000, replace=False)
    clf = RandomForestClassifier(n_estimators=150, max_depth=22, min_samples_leaf=3,
                                 class_weight="balanced_subsample", n_jobs=-1, random_state=SEED)
    clf.fit(Xf[tr_idx], label.ravel()[tr_idx])

    te_idx = np.flatnonzero(te.ravel())
    y_true, y_pred = label.ravel()[te_idx], clf.predict(Xf[te_idx])
    labels_present = sorted(set(y_true) | set(y_pred))
    report = classification_report(y_true, y_pred, labels=labels_present,
                                   target_names=[CLASSES[i] for i in labels_present],
                                   output_dict=True, zero_division=0)
    cm = confusion_matrix(y_true, y_pred, labels=list(range(len(CLASSES)))).tolist()

    # predict every valid cell
    v_idx = np.flatnonzero(valid.ravel())
    p = clf.predict_proba(Xf[v_idx])
    pred = np.full(H * W, -1, np.int16); pred[v_idx] = clf.classes_[p.argmax(1)]
    conf = np.zeros(H * W, np.float32); conf[v_idx] = p.max(1)
    pred = pred.reshape(H, W); conf = conf.reshape(H, W)

    pprof = dict(prof, count=2, dtype="float32", nodata=-1, compress="deflate")
    with rasterio.open(out / "prediction_20m.tif", "w", **pprof) as dst:
        dst.write(pred.astype(np.float32), 1); dst.write(np.where(valid, conf, -1), 2)
        dst.set_band_description(1, "class: 0 built-up, 1 green/park, 2 bare/building site, 3 water")
        dst.set_band_description(2, "model confidence")

    # finds: connected patches of one predicted class inside one hazard zone
    T = prof["transform"]
    cell_area = 400.0
    feats_out, stats = [], {}
    for hname, band in HAZARDS.items():
        z = hz[band - 1]
        if hz_nodata is not None and np.isfinite(hz_nodata):
            z = np.where(z == hz_nodata, np.nan, z)
        zone = np.nan_to_num(z, nan=0.0) >= ZONE_MIN_SHARE
        zone &= valid
        stats[hname] = {"zone_cells": int(zone.sum()), "zone_km2": round(zone.sum() * cell_area / 1e6, 3)}
        for ci, cname in enumerate(CLASSES):
            m = zone & (pred == ci)
            stats[hname][cname + "_km2"] = round(m.sum() * cell_area / 1e6, 3)
            if ci not in FIND_CLASSES:
                continue
            lab, n = ndimage.label(m)
            if n == 0:
                continue
            # cut big patches into 200 m tiles (10x10 cells) so each find can be checked by eye
            ys_all, xs_all = np.nonzero(lab)
            key = lab[ys_all, xs_all].astype(np.int64) * 10**7 + (ys_all // TILE) * 10**4 + xs_all // TILE
            order = np.argsort(key, kind="stable")
            key, ys_all, xs_all = key[order], ys_all[order], xs_all[order]
            starts = np.flatnonzero(np.r_[True, key[1:] != key[:-1]])
            ends = np.r_[starts[1:], key.size]
            for a, b in zip(starts, ends):
                ncell = int(b - a)
                if ncell < MIN_FIND_CELLS:
                    continue
                ys, xs = ys_all[a:b], xs_all[a:b]
                if conf[ys, xs].mean() < MIN_FIND_CONF:
                    continue
                cy, cx = ys.mean() + 0.5, xs.mean() + 0.5
                lon, lat = T * (cx, cy)
                x0, y0 = T * (xs.min(), ys.min())
                x1, y1 = T * (xs.max() + 1, ys.max() + 1)
                feats_out.append({
                    "_cells": (ys * W + xs).astype(np.int32),
                    "type": "Feature",
                    "geometry": {"type": "Point", "coordinates": [round(lon, 6), round(lat, 6)]},
                    "properties": {
                        "class": cname, "hazard": hname,
                        "area_m2": ncell * cell_area,
                        "confidence": round(float(conf[ys, xs].mean()), 3),
                        "bbox": [round(min(x0, x1), 6), round(min(y0, y1), 6),
                                 round(max(x0, x1), 6), round(max(y0, y1), 6)],
                        "scene_date": "2025-12-29",
                        "receipts": {"scene": SCENE_CALL, "hazard_grid": HZ_CALL},
                    }})
    feats_out.sort(key=lambda f: (-f["properties"]["confidence"], -f["properties"]["area_m2"]))
    for i, f in enumerate(feats_out, 1):
        f["properties"]["find_id"] = i
    # cell membership of every find (flat index into the 20 m grid), for select_top.py
    cells = [f.pop("_cells") for f in feats_out]
    np.savez_compressed(out / "find_cells.npz", shape=np.array([H, W]),
                        counts=np.array([c.size for c in cells]),
                        cells=np.concatenate(cells) if cells else np.zeros(0, np.int32))
    (out / "finds.geojson").write_text(json.dumps({"type": "FeatureCollection", "features": feats_out}),
                                       encoding="utf-8")

    imp = sorted(zip(names, clf.feature_importances_), key=lambda t: -t[1])[:10]
    metrics = {
        "train_cells": int(tr_idx.size), "test_cells": int(te_idx.size),
        "label_counts_all": {CLASSES[k]: int((label == k).sum()) for k in range(len(CLASSES))},
        "test_report": report, "confusion_matrix_rows_true_cols_pred": cm,
        "classes": CLASSES, "top_features": [[n, round(float(v), 4)] for n, v in imp],
        "hazard_stats": stats, "n_finds": len(feats_out),
        "finds_by_hazard_class": {},
    }
    for f in feats_out:
        key = f'{f["properties"]["hazard"]} / {f["properties"]["class"]}'
        metrics["finds_by_hazard_class"][key] = metrics["finds_by_hazard_class"].get(key, 0) + 1
    (out / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(json.dumps({k: metrics[k] for k in ("train_cells", "test_cells", "label_counts_all",
                                              "n_finds", "finds_by_hazard_class", "hazard_stats")}, indent=1))
    print("test accuracy", round(report["accuracy"], 3), "macro F1", round(report["macro avg"]["f1-score"], 3))
    for c in CLASSES:
        if c in report:
            print(f"  {c:22s} P={report[c]['precision']:.2f} R={report[c]['recall']:.2f} n={report[c]['support']}")


if __name__ == "__main__":
    main(sys.argv[1])

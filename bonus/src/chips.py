"""Render image chips (PNG) of finds for an eye check.
Usage: python chips.py <bonus_dir> [n] [best|random|toprandom]  (random modes use seed 7; toprandom samples finds_top.geojson)"""
import json, sys
from pathlib import Path
import numpy as np, rasterio
from rasterio.windows import from_bounds

bonus = Path(sys.argv[1]); n = int(sys.argv[2]) if len(sys.argv) > 2 else 12
mode = sys.argv[3] if len(sys.argv) > 3 else "best"
mode0 = sys.argv[3] if len(sys.argv) > 3 else "best"
srcfile = "outputs/finds_top.geojson" if mode0 == "toprandom" else "outputs/finds.geojson"
finds = json.loads((bonus / srcfile).read_text(encoding="utf-8"))["features"]
# pick a spread: best per (hazard, class), round robin
groups = {}
for f in finds:
    groups.setdefault((f["properties"]["hazard"], f["properties"]["class"]), []).append(f)
pick, i = [], 0
while len(pick) < n and any(len(g) > i for g in groups.values()):
    for g in groups.values():
        if len(g) > i and len(pick) < n:
            pick.append(g[i])
    i += 1
if mode in ("random", "toprandom"):
    import random
    pick = random.Random(7).sample(finds, n)
outdir = bonus / {"best": "outputs/chips", "random": "outputs/chips_random", "toprandom": "outputs/chips_top_random"}[mode]; outdir.mkdir(exist_ok=True)
with rasterio.open(bonus / "data/s2_tci_20251229_sf_10m.tif") as src:
    for f in pick:
        p = f["properties"]; w, s, e, nn = p["bbox"]
        pad = 0.003
        win = from_bounds(w - pad, s - pad, e + pad, nn + pad, src.transform).round_offsets().round_lengths()
        img = src.read(window=win, boundless=True).astype(np.float32)
        lo, hi = np.percentile(img, 2), np.percentile(img, 98)
        img = np.clip((img - lo) / max(hi - lo, 1) * 255, 0, 255).astype(np.uint8)
        img = np.repeat(np.repeat(img, 4, 1), 4, 2)          # 4x upscale for viewing
        wt = src.window_transform(win)
        # draw the find's bbox in yellow
        r0, c0 = ~wt * (w, nn); r1, c1 = ~wt * (e, s)
        c0, r0, c1, r1 = [int(round(v * 4)) for v in (r0, c0, r1, c1)]
        H, W = img.shape[1:]
        c0, c1 = np.clip([c0, c1], 0, W - 1); r0, r1 = np.clip([r0, r1], 0, H - 1)
        for b, v in zip(range(3), (255, 255, 0)):
            img[b, r0:r1 + 1, [c0, c1]] = v; img[b, [r0, r1], c0:c1 + 1] = v
        name = f'find_{p["find_id"]:04d}_{p["hazard"]}_{p["class"].split(" ")[0]}.png'
        with rasterio.open(outdir / name, "w", driver="PNG", width=W, height=H, count=3, dtype="uint8") as dst:
            dst.write(img)
        print(name, p["confidence"], p["area_m2"], f["geometry"]["coordinates"])

"""Pick ~200 strong, spread-out finds for the judges' spot check.

Step 1  python select_top.py <bonus_dir> candidates <roads.geojson>
        -> outputs/finds_top_candidates.geojson + outputs/read_sites_batches.json (sites for read_sites)
Step 2  python select_top.py <bonus_dir> finalize <zone_checks.json>
        zone_checks.json = {"<find_id>": {"flood_coast": true/false, ...}, ...} from read_sites
        -> outputs/finds_top.geojson (only finds whose point read_sites puts in their own zone)

Rules
  - classes: built-up and green/park; bare only if confidence >= BARE_MIN_CONF
  - drop finds whose cells lie mostly (> MAX_ROAD_SHARE) on big roads
    (motorway, trunk, primary from export_features roads, call 1edff7e1ba091604, buffered)
  - per hazard and class: highest confidence first, at least MIN_SPACING_M apart
"""
import json
import sys
from pathlib import Path

import numpy as np
import rasterio
from rasterio.features import rasterize
from shapely.geometry import shape

ROADS_CALL = "1edff7e1ba091604"
BIG_ROADS = {"motorway": 15.0, "trunk": 12.0, "primary": 10.0}   # half width in metres
MAX_ROAD_SHARE = 0.5
BARE_MIN_CONF = 0.97
MIN_SPACING_M = 400.0
TARGET = 220                     # candidates; read_sites drops some, aim ~200 after
QUOTA = {"built-up": 0.5, "green / park": 0.45, "bare (sand / building site)": 0.05}
HAZARDS = ["flood_coast", "wildfire", "liquefaction", "landslide"]
M_PER_DEG_LAT = 111_000.0


def load(bonus):
    finds = json.loads((bonus / "outputs/finds.geojson").read_text(encoding="utf-8"))["features"]
    z = np.load(bonus / "outputs/find_cells.npz")
    offs = np.r_[0, np.cumsum(z["counts"])]
    cells = [z["cells"][offs[i]:offs[i + 1]] for i in range(len(finds))]
    return finds, cells, tuple(z["shape"])


def candidates(bonus, roads_path):
    finds, cells, (H, W) = load(bonus)
    with rasterio.open(bonus / "outputs/prediction_20m.tif") as s:
        T = s.transform
    lat0 = np.mean([f["geometry"]["coordinates"][1] for f in finds])
    m_per_deg_lon = M_PER_DEG_LAT * np.cos(np.radians(lat0))

    roads = json.loads(Path(roads_path).read_text(encoding="utf-8"))["features"]
    shapes = []
    for r in roads:
        hw = BIG_ROADS.get(r["properties"].get("class"))
        if hw:
            # buffer in degrees; use the smaller lon scale so the band is at least hw wide
            shapes.append((shape(r["geometry"]).buffer(hw / m_per_deg_lon), 1))
    road = rasterize(shapes, out_shape=(H, W), transform=T, fill=0, dtype="uint8").ravel()

    stats = {"all": len(finds), "class_rule": 0, "road_rule": 0}
    pool = []
    for f, c in zip(finds, cells):
        p = f["properties"]
        if p["class"] == "bare (sand / building site)" and p["confidence"] < BARE_MIN_CONF:
            stats["class_rule"] += 1; continue
        if p["class"] not in QUOTA:
            stats["class_rule"] += 1; continue
        share = float(road[c].mean())
        if share > MAX_ROAD_SHARE:
            stats["road_rule"] += 1; continue
        p["big_road_share"] = round(share, 3)
        pool.append(f)

    def xy(f):
        lon, lat = f["geometry"]["coordinates"]
        return lon * m_per_deg_lon, lat * M_PER_DEG_LAT

    picked = []
    per_hazard = TARGET / len(HAZARDS)
    for hz in HAZARDS:
        for cls, q in QUOTA.items():
            want = int(round(per_hazard * q))
            group = [f for f in pool if f["properties"]["hazard"] == hz and f["properties"]["class"] == cls]
            group.sort(key=lambda f: (-f["properties"]["confidence"], -f["properties"]["area_m2"]))
            chosen = []
            for f in group:
                if len(chosen) >= want:
                    break
                x, y = xy(f)
                if all((x - a) ** 2 + (y - b) ** 2 >= MIN_SPACING_M ** 2 for a, b in map(xy, chosen)):
                    chosen.append(f)
            picked += chosen
            stats[f"{hz} / {cls}"] = f"{len(chosen)}/{want} (pool {len(group)})"
    stats["candidates"] = len(picked)

    (bonus / "outputs/finds_top_candidates.geojson").write_text(
        json.dumps({"type": "FeatureCollection", "features": picked}), encoding="utf-8")
    sites = [{"id": f["properties"]["find_id"], "geometry": f["geometry"]} for f in picked]
    batches = [sites[i:i + 50] for i in range(0, len(sites), 50)]
    (bonus / "outputs/read_sites_batches.json").write_text(json.dumps(batches), encoding="utf-8")
    print(json.dumps(stats, indent=1))


def finalize(bonus, checks_path):
    checks = json.loads(Path(checks_path).read_text(encoding="utf-8"))
    cand = json.loads((bonus / "outputs/finds_top_candidates.geojson").read_text(encoding="utf-8"))["features"]
    keep, dropped = [], []
    for f in cand:
        p = f["properties"]
        c = checks.get(str(p["find_id"]))
        if c is None:
            raise SystemExit(f"no read_sites result for find {p['find_id']}")
        p["read_sites_in_zone"] = bool(c[p["hazard"]])
        p["receipts"]["zone_check"] = c["call_id"]
        p["receipts"]["roads"] = ROADS_CALL
        (keep if p["read_sites_in_zone"] else dropped).append(f)
    (bonus / "outputs/finds_top.geojson").write_text(
        json.dumps({"type": "FeatureCollection", "features": keep}), encoding="utf-8")
    summary = {}
    for f in keep:
        k = f'{f["properties"]["hazard"]} / {f["properties"]["class"]}'
        summary[k] = summary.get(k, 0) + 1
    print(json.dumps({"candidates": len(cand), "kept": len(keep), "dropped_not_in_zone": len(dropped),
                      "dropped_ids": [(f["properties"]["find_id"], f["properties"]["hazard"]) for f in dropped],
                      "kept_by_group": summary}, indent=1))


if __name__ == "__main__":
    b = Path(sys.argv[1])
    {"candidates": candidates, "finalize": finalize}[sys.argv[2]](b, sys.argv[3])

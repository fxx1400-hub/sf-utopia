"""Build data files for sf_boundary/twin from sf_boundary/exports.

Usage: python -I build_twin.py <exports_dir> <twin_dir>

- buildings: merge buildings_*.geojson, keep id + height_m, simplify shapes,
  tag each building with the hazard zones its centroid falls in (in_zone > 0).
- hazards: turn the in_zone bands into transparent PNG overlays.
Everything is written as .js files so index.html also works when opened by double-click.
"""
import base64, glob, io, json, os, sys

import numpy as np
import tifffile
from PIL import Image
from shapely.geometry import mapping, shape

exports, twin = sys.argv[1], sys.argv[2]
data_dir = os.path.join(twin, "data")
os.makedirs(data_dir, exist_ok=True)

# key, label, file, band index, RGB colour
HAZARDS = [
    ("l", "landslide", "Erdrutsch", "grid_100m_3f421a52.tif", 5, (198, 255, 0)),
    ("q", "liquefaction", "Verflüssigung", "grid_100m_3f421a52.tif", 11, (213, 0, 249)),
    ("w", "wildfire", "Waldbrand", "grid_20m_8a612021.tif", 9, (255, 109, 0)),
    ("c", "flood_coast", "Küstenflut", "grid_100m_8fb0553d.tif", 0, (41, 98, 255)),
    ("r", "flood_river", "Flussflut", "grid_100m_8fb0553d.tif", 2, (0, 229, 255)),
]
EXPECTED_BAND = {  # band names as reported by export_grid, checked against the file layout
    "l": "landslide:in_zone", "q": "liquefaction:in_zone", "w": "wildfire:in_zone",
    "c": "flood_coast", "r": "flood_river:in_zone",
}

rasters = {}
hazard_meta = []
for key, layer, label, fname, band, rgb in HAZARDS:
    path = os.path.join(exports, fname)
    with tifffile.TiffFile(path) as t:
        arr = t.pages[0].asarray()[:, :, band].astype("float32")
        g = t.geotiff_metadata
        sx, sy = g["ModelPixelScale"][:2]
        x0, y0 = g["ModelTiepoint"][3:5]
    h, w = arr.shape
    west, north = x0, y0
    east, south = x0 + w * sx, y0 - h * sy
    rasters[key] = (arr, west, north, sx, sy)

    share = np.nan_to_num(arr, nan=0.0).clip(0, 1)
    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[..., 0], rgba[..., 1], rgba[..., 2] = rgb
    rgba[..., 3] = np.where(share > 0, (60 + 140 * share).round(), 0).astype(np.uint8)
    buf = io.BytesIO()
    Image.fromarray(rgba, "RGBA").save(buf, "PNG", optimize=True)
    hazard_meta.append({
        "key": key, "layer": layer, "label": label, "band": EXPECTED_BAND[key],
        "file": fname, "color": "rgb(%d,%d,%d)" % rgb,
        "coordinates": [[west, north], [east, north], [east, south], [west, south]],
        "image": "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode(),
    })

with open(os.path.join(data_dir, "hazards.js"), "w", encoding="utf-8") as f:
    f.write("window.HAZARDS = " + json.dumps(hazard_meta) + ";\n")


def sample(key, x, y):
    arr, west, north, sx, sy = rasters[key]
    col, row = int((x - west) / sx), int((north - y) / sy)
    if 0 <= row < arr.shape[0] and 0 <= col < arr.shape[1]:
        v = arr[row, col]
        return 0.0 if np.isnan(v) else float(v)
    return 0.0


BASE = (-122.52, 37.70)  # offsets in microdegrees from this point
KEYS = [k[0] for k in HAZARDS]
records = []
stats = {"total": 0, "no_height": 0, **{k: 0 for k in KEYS}}


def encode_ring(coords):
    out, px, py = [], None, None
    for x, y in coords[:-1]:  # closing vertex is restored in the browser
        ix, iy = round((x - BASE[0]) * 1e6), round((y - BASE[1]) * 1e6)
        if px is None:
            out += [ix, iy]
        else:
            out += [ix - px, iy - py]
        px, py = ix, iy
    return out


for path in sorted(glob.glob(os.path.join(exports, "buildings_*.geojson"))):
    with open(path, encoding="utf-8") as f:
        src = json.load(f)
    for feat in src["features"]:
        geom = shape(feat["geometry"])
        simp = geom.simplify(0.000005, preserve_topology=True)  # about 0.5 m
        if simp.is_empty:
            simp = geom
        polys = list(simp.geoms) if simp.geom_type == "MultiPolygon" else [simp]
        rings = [[encode_ring(list(pg.exterior.coords))] + [encode_ring(list(i.coords)) for i in pg.interiors] for pg in polys]
        p = feat["properties"]
        h = None
        if p.get("height_m") is not None:
            h = round(float(p["height_m"]), 1)
        else:
            stats["no_height"] += 1
        c = geom.representative_point()
        flags = 0
        for bit, key in enumerate(KEYS):
            if sample(key, c.x, c.y) > 0:
                flags |= 1 << bit
                stats[key] += 1
        stats["total"] += 1
        records.append([p["id"], h, flags, rings])

with open(os.path.join(data_dir, "buildings.js"), "w", encoding="utf-8") as f:
    f.write("window.BUILDINGS_PACKED = ")
    json.dump({"base": BASE, "keys": KEYS, "records": records}, f, separators=(",", ":"))
    f.write(";\nwindow.BUILDING_STATS = " + json.dumps(stats) + ";\n")

for name in ("buildings.js", "hazards.js"):
    print(name, round(os.path.getsize(os.path.join(data_dir, name)) / 1e6, 2), "MB")
print(json.dumps(stats))

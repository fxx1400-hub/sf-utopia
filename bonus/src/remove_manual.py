"""Remove finds by hand after the visual check (last step).
Usage: python remove_manual.py <bonus_dir>"""
import json, sys
from pathlib import Path

MANUAL = {3394: "shore, half over water (visual check 2)"}

p = Path(sys.argv[1]) / "outputs/finds_top.geojson"
g = json.loads(p.read_text(encoding="utf-8"))
before = len(g["features"])
g["features"] = [f for f in g["features"] if f["properties"]["find_id"] not in MANUAL]
p.write_text(json.dumps(g), encoding="utf-8")
print(before, "->", len(g["features"]))

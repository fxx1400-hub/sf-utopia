"""Append read_sites zone results. Usage: python add_checks.py <checks.json> <call_id> "<id>:<fc><wf><lq><ls> ..."
Each flag is 1 (in zone), 0 (not in zone) or n (not modelled -> counts as not in zone)."""
import json, sys
from pathlib import Path
p = Path(sys.argv[1]); d = json.loads(p.read_text()) if p.exists() else {}
for tok in sys.argv[3].split():
    i, f = tok.split(":")
    d[i] = {h: c == "1" for h, c in zip(["flood_coast", "wildfire", "liquefaction", "landslide"], f)}
    d[i]["call_id"] = sys.argv[2]
p.write_text(json.dumps(d, indent=0)); print(len(d), "sites recorded")

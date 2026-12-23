"""Adds up the folds that train.py saved and picks how sure the judge must be before it says right.

  python score.py out
"""
import json, sys
from pathlib import Path

import numpy as np

out = Path(sys.argv[1] if len(sys.argv) > 1 else "out")


def rates(rows, cut):
    y, p = np.array([r[2] for r in rows]), np.array([r[5] for r in rows])
    return float((p[y == 0] >= cut).mean()), float((p[y != 0] < cut).mean())


for name in ("baseline-topics", "test-topics", "baseline-wording", "test-wording"):
    folds = [json.loads(f.read_text()) for f in sorted(out.glob(f"{name}-*.json"))]
    if not folds:
        continue
    rows = [r for f in folds for r in f]
    print(f"\n{name}: {len(folds)} folds, {len(rows)} answers")
    for cut in (0.5,) if name.startswith("baseline") else (0.2, 0.3, 0.4, 0.5):
        yes, no = rates(rows, cut)
        kinds = {k: round(float(np.mean([(r[5] >= cut) == (r[2] == 0) for r in rows if r[3] == k])), 3) for k in sorted({r[3] for r in rows})}
        print(f"  cut {cut}: accepts right {yes:.3f}, turns away the rest {no:.3f}", kinds)

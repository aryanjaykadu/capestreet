"""Turns the trained model into the small file the app loads, then checks that shrinking it didn't change its mind.

  python export.py out/final ../public/judge/1
"""
import json, random, shutil, sys, warnings
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort
import torch
from transformers import AutoModelForSequenceClassification, AutoTokenizer

from data import load, pairs

warnings.filterwarnings("ignore")
src, dst = Path(sys.argv[1]), Path(sys.argv[2])
tok, m = AutoTokenizer.from_pretrained(src), AutoModelForSequenceClassification.from_pretrained(src, attn_implementation="eager").eval()
(dst / "onnx").mkdir(parents=True, exist_ok=True)
full, small = dst / "full.onnx", dst / "onnx" / "model_quantized.onnx"


class Flat(torch.nn.Module):
    def __init__(self):
        super().__init__()
        self.m = m

    def forward(self, input_ids, attention_mask, token_type_ids):
        return self.m(input_ids=input_ids, attention_mask=attention_mask, token_type_ids=token_type_ids).logits


x = tok(["Inflation: prices rise over time.", "Beta"], ["your cash buys less each year", "how much a share swings with the market"], padding=True, return_tensors="pt")
names, axes = ["input_ids", "attention_mask", "token_type_ids"], {0: "batch", 1: "words"}
torch.onnx.export(Flat().eval(), tuple(x[n] for n in names), str(full), input_names=names, output_names=["logits"], dynamic_axes={**{n: axes for n in names}, "logits": {0: "batch"}}, opset_version=17, dynamo=False)


def shrink(src, dst):
    """Stores every weight table as 8-bit numbers with one scale per row or column, and leaves the maths in floats.

    The usual dynamic quantisation also rounds what flows between layers. This model has a few very large values
    there, so that flipped 16% of its verdicts. Rounding only the weights gives the same file size and keeps them.
    """
    g = onnx.load(str(src))
    looked_up = {n.input[0] for n in g.graph.node if n.op_type == "Gather"}
    nodes = []
    for t in list(g.graph.initializer):
        w = onnx.numpy_helper.to_array(t)
        if w.dtype != np.float32 or w.ndim != 2 or w.size < 1024:
            continue
        axis = 0 if t.name in looked_up else 1
        scale = np.maximum(np.abs(w).max(axis=1 - axis), 1e-12).astype(np.float32) / 127
        q = np.clip(np.round(w / (scale[:, None] if axis == 0 else scale[None, :])), -127, 127).astype(np.int8)
        g.graph.initializer.remove(t)
        g.graph.initializer.extend([onnx.numpy_helper.from_array(q, t.name + "_q"), onnx.numpy_helper.from_array(scale, t.name + "_s")])
        nodes.append(onnx.helper.make_node("DequantizeLinear", [t.name + "_q", t.name + "_s"], [t.name], name=t.name + "_dq", axis=axis))
    for i, n in enumerate(nodes):
        g.graph.node.insert(i, n)
    onnx.checker.check_model(g)
    onnx.save(g, str(dst))


shrink(full, small)
full.unlink()
m.config.save_pretrained(dst)
tok.save_pretrained(dst)

ideas = load()
# Written the way the app writes them: the definition, then two reference answers.
rows = [(r[0] if isinstance(r[0], str) else r[0][0], *r[1:]) for r in pairs(ideas, seed=5, train=False, refs=2, known=ideas)]
random.Random(5).shuffle(rows)
rows = rows[:600]
run = ort.InferenceSession(str(small), providers=["CPUExecutionProvider"])
big, lite = [], []
with torch.no_grad():
    for i in range(0, len(rows), 50):
        b = rows[i:i + 50]
        x = tok([r[0] for r in b], [r[1] for r in b], padding=True, truncation=True, max_length=160, return_tensors="pt")
        big.append(torch.softmax(m(**x).logits, -1).numpy())
        lite.append(torch.softmax(torch.tensor(run.run(None, {n: x[n].numpy() for n in names})[0]), -1).numpy())
big, lite = np.concatenate(big), np.concatenate(lite)
CUT = 0.3  # ACCEPT in src/mind/judge.ts
print(f"same verdict on {np.mean((big[:, 0] >= CUT) == (lite[:, 0] >= CUT)):.1%} of {len(rows)}, largest shift in confidence {np.abs(big - lite).max():.3f}, typical {np.abs(big - lite).mean():.4f}")
print("files:", {str(f.relative_to(dst)): f"{f.stat().st_size / 1e6:.2f} MB" for f in sorted(dst.rglob("*")) if f.is_file()})
# A few answers with the scores Python gave them, so the browser build can be checked against the same numbers.
if len(sys.argv) > 3:
    Path(sys.argv[3]).write_text(json.dumps([dict(premise=r[0], said=r[1], p=[round(float(v), 4) for v in q]) for r, q in zip(rows[:40], lite)], indent=1))

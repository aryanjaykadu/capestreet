"""Trains Cape Judge: a small model that reads an explanation and says right, vague or mixed up.

  python train.py test --split topics      score on whole skills the model never trained on
  python train.py test --split wording     score on new wordings of ideas it knows, which is what happens in the app
  python train.py baseline                 score the sentence-similarity check the app used before
  python train.py final                    train on everything and save it

Needs torch and transformers. Runs on an ordinary processor in minutes. `score.py` adds the folds up.
"""
import argparse, json, random, time
from pathlib import Path

import numpy as np
import torch
from transformers import AutoModel, AutoModelForSequenceClassification, AutoTokenizer

from data import LABELS, by_wording, load, pairs

ap = argparse.ArgumentParser()
ap.add_argument("what", choices=["test", "baseline", "final"])
ap.add_argument("--base", default="microsoft/xtremedistil-l6-h256-uncased")
ap.add_argument("--epochs", type=int, default=5)
ap.add_argument("--lr", type=float, default=1e-4)
ap.add_argument("--split", choices=["topics", "wording"], default="topics")
ap.add_argument("--only", type=int, default=None, help="run just one fold")
ap.add_argument("--refs", type=int, default=0, help="how many other right answers to show beside the definition")
ap.add_argument("--out", default="out")
a = ap.parse_args()
LONG = 160 if a.refs else 96

ideas = load()
skills = sorted({d["skill"] for d in ideas})
random.Random(7).shuffle(skills)
skills.sort(key=lambda s: s.split(".")[0])  # spread every track over every fold
FOLDS = 5 if a.split == "topics" else 4
fold_of = {s: i % FOLDS for i, s in enumerate(skills)}


def split(f):
    """(train, test) ideas for one fold."""
    if a.split == "wording":
        return by_wording(ideas, f, FOLDS)
    return [d for d in ideas if fold_of[d["skill"]] != f], [d for d in ideas if fold_of[d["skill"]] == f]


def report(rows, prob):
    """rows: (premise, text, label, kind, skill). prob: n x 3."""
    y, p = np.array([r[2] for r in rows]), prob.argmax(1)
    kinds = sorted({r[3] for r in rows})
    by = {k: float(np.mean([p[i] == y[i] for i in range(len(rows)) if rows[i][3] == k])) for k in kinds}
    # What matters to a learner: is a right answer accepted, and is a wrong or empty one turned away?
    return dict(n=len(rows), three_way=float((p == y).mean()), accept_right=float((p[y == 0] == 0).mean()), reject_other=float((p[y != 0] != 0).mean()), by_kind=by)


def fit(train, base, seed=0):
    torch.manual_seed(seed)
    tok = AutoTokenizer.from_pretrained(base)
    m = AutoModelForSequenceClassification.from_pretrained(base, num_labels=3, ignore_mismatched_sizes=True, id2label=dict(enumerate(LABELS)), label2id={l: i for i, l in enumerate(LABELS)})
    m.train()
    head = [p for n, p in m.named_parameters() if n.startswith("classifier")]
    body = [p for n, p in m.named_parameters() if not n.startswith("classifier")]
    opt = torch.optim.AdamW([dict(params=body, lr=a.lr), dict(params=head, lr=a.lr * 8)], weight_decay=0.01)
    B, steps = 32, a.epochs * (len(train) // 32)
    sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda s: min(1, (s + 1) / (0.1 * steps)) * max(0.0, 1 - s / steps))
    weight = torch.tensor([len(train) / (3 * max(1, sum(t[2] == k for t in train))) for k in range(3)])
    rnd, t0 = random.Random(seed), time.time()
    for e in range(a.epochs):
        rnd.shuffle(train)
        tot = 0.0
        for i in range(0, len(train) - B + 1, B):
            b = train[i:i + B]
            x = tok([t[0] for t in b], [t[1] for t in b], padding=True, truncation=True, max_length=LONG, return_tensors="pt")
            loss = torch.nn.functional.cross_entropy(m(**x).logits, torch.tensor([t[2] for t in b]), weight=weight, label_smoothing=0.05)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(m.parameters(), 1.0)
            opt.step(); sched.step(); opt.zero_grad()
            tot += loss.item()
        print(f"  epoch {e + 1}: loss {tot / (len(train) // B):.3f}, {time.time() - t0:.0f}s", flush=True)
    m.eval()
    return tok, m


@torch.no_grad()
def predict(tok, m, rows):
    flat, out = [(p, t[1]) for t in rows for p in ([t[0]] if isinstance(t[0], str) else t[0])], []
    for i in range(0, len(flat), 64):
        b = flat[i:i + 64]
        out.append(torch.softmax(m(**tok([t[0] for t in b], [t[1] for t in b], padding=True, truncation=True, max_length=LONG, return_tensors="pt")).logits, -1))
    return torch.cat(out).numpy().reshape(len(rows), -1, 3).mean(1)


@torch.no_grad()
def cosines(rows):
    """What the app did before: compare meanings with sentence vectors."""
    name = "sentence-transformers/all-MiniLM-L6-v2"
    tok, m = AutoTokenizer.from_pretrained(name), AutoModel.from_pretrained(name).eval()
    def emb(ts):
        x = tok(ts, padding=True, truncation=True, return_tensors="pt")
        h, k = m(**x).last_hidden_state, x["attention_mask"].unsqueeze(-1)
        return torch.nn.functional.normalize((h * k).sum(1) / k.sum(1), dim=-1)
    return np.concatenate([(emb([r[0] for r in rows[i:i + 64]]) * emb([r[1] for r in rows[i:i + 64]])).sum(-1).numpy() for i in range(0, len(rows), 64)])


out = Path(a.out)
out.mkdir(exist_ok=True, parents=True)
if a.what in ("test", "baseline"):
    for f in range(FOLDS):
        if a.only is not None and f != a.only:
            continue
        known, unseen = split(f)
        test = pairs(unseen, seed=99, train=False, refs=a.refs, known=known if a.split == "wording" else unseen)
        if a.what == "baseline":
            train = pairs(known, seed=99, train=False)
            c, y = cosines(train), np.array([t[2] == 0 for t in train])
            # The best single cut-off, chosen on the training side only.
            cut = max(np.linspace(0.1, 0.9, 81), key=lambda t: ((c >= t)[y].mean() + (c < t)[~y].mean()) / 2)
            ct = cosines(test)
            prob = np.stack([ct >= cut, np.zeros(len(ct)), ct < cut], 1).astype(float)
        else:
            tok, m = fit(pairs(known, seed=f, refs=a.refs), a.base, seed=f)
            prob = predict(tok, m, test)
        print(f"fold {f}", json.dumps(report(test, prob)), flush=True)
        (out / f"{a.what}-{a.split}-{f}.json").write_text(json.dumps([[*r, *map(float, q)] for r, q in zip(test, prob)]))
else:
    tok, m = fit(pairs(ideas, seed=1, refs=a.refs), a.base, seed=1)
    m.save_pretrained(out / "final"); tok.save_pretrained(out / "final")
    print("saved")

"""Builds question/answer pairs that teach a small model to judge explanations.

Every pair is (what the idea means, what a learner said) with one of three labels:
  0 right   the learner has the idea, in any words
  1 vague   true-ish or empty: nothing you could check
  2 mixed   a real claim that is wrong, or that describes a different idea

The answers in answers/*.txt were written during development with an AI's help. They are not student data.
"""
import json, random, re
from pathlib import Path

HERE = Path(__file__).parent
RIGHT, VAGUE, MIXED = 0, 1, 2
LABELS = ["right", "vague", "mixed"]

TERMS = json.loads((HERE / "terms.json").read_text("utf8"))
TRACKS = ["money", "stocks", "options", "quant", "economy", "risk"]


def lines(name):
    skill = None
    for line in (HERE / "answers" / f"{name}.txt").read_text("utf8").splitlines():
        if line.startswith("#"):
            skill = line[1:].strip()
        elif line.strip():
            i, a, b, wrong = line.split("|")
            yield (skill, int(i)), [a, b], wrong


def load():
    """[{skill, i, term, meaning, good: [four], mixed: [two]}] for all 360 ideas. The casual files hold the way people really type."""
    out = {}
    for name in TRACKS + ["casual-1", "casual-2"]:
        for key, good, wrong in lines(name):
            skill, i = key
            term, meaning = TERMS[skill][i]
            d = out.setdefault(key, dict(skill=skill, i=i, term=term, meaning=meaning, good=[], mixed=[]))
            d["good"] += good
            d["mixed"].append(wrong)
    same = lambda s: re.sub(r"[^a-z0-9%. ]", "", s.lower()).strip()
    for d in out.values():
        said = [same(s) for s in d["good"] + d["mixed"]]
        # A repeat would let an answer sit in training and in the test at once.
        assert len(said) == 6 and len(set(said)) == 6, f"repeated answer in {d['skill']} {d['term']}"
    return list(out.values())


def by_wording(ideas, k, folds=4):
    """Every idea stays in training, but one right answer in four and one mix-up in two are kept for the test. Returns (train, test)."""
    train, test = [], []
    for n, d in enumerate(ideas):
        g, m = (n + k) % folds, (n + k) % 2
        train.append({**d, "good": [x for j, x in enumerate(d["good"]) if j != g], "mixed": [x for j, x in enumerate(d["mixed"]) if j != m]})
        test.append({**d, "good": [d["good"][g]], "mixed": [d["mixed"][m]]})
    return train, test


# Lines that sound like an answer and say nothing. {t} is the term. The second list is only used for testing.
EMPTY = [
    "it's something to do with money", "it's a finance thing", "it's really important for investors", "it's how the market works basically",
    "it's when stuff happens with prices", "{t} is a type of {t}", "it's what {t} means", "everyone in finance uses it", "it depends on the situation",
    "it's a number that traders look at", "it tells you if something is good or bad", "you want it to be good", "it's about risk and that kind of thing",
    "banks care about it a lot", "it's basically part of investing", "it helps you make better decisions", "it's a key concept in modern markets",
    "a strategic driver of value going forward", "it's complicated but it matters", "it's like the main thing you check", "I don't really know",
    "no idea to be honest", "something about shares maybe", "it's to do with the economy and how it goes", "it changes over time",
    "it can go up or down", "professionals use it to analyse things", "it's a tool", "it's the {t} of a company", "it's what you learn in business school",
    "it's a robust and scalable framework", "you need to watch it carefully", "it affects your returns", "it's a way to measure stuff",
    "people talk about it on the news", "it's when you have {t}", "it's a kind of money idea I think", "it makes a difference in the long run",
    "some calculation they do", "it's related to how much things cost",
]
EMPTY_TEST = [
    "it's just a thing brokers talk about", "well it's pretty central to how investing works", "honestly it's one of those words", "it's what makes {t} so useful",
    "a measure used in finance", "it's a big factor when you invest", "it basically impacts the whole market", "something you should understand before you start",
    "it's an advanced topic", "I guess it's about making money", "it's a synergy between risk and reward", "it's the thing that shows how things are going",
]

FLIPS = [("more", "less"), ("higher", "lower"), ("above", "below"), ("before", "after"), ("buy", "sell"), ("buying", "selling"), ("up", "down"), ("rises", "falls"),
         ("cheaper", "pricier"), ("biggest", "smallest"), ("future", "past"), ("gains", "losses"), ("early", "late"), ("short", "long"), ("best", "worst"), ("highest", "lowest"),
         ("can", "can't"), ("doesn't", "does"), ("isn't", "is"), ("without", "with"), ("same", "different"), ("most", "least"), ("faster", "slower"), ("extra", "smaller"), ("never", "always")]
FLIP = {a: b for a, b in FLIPS} | {b: a for a, b in FLIPS}


def flip(s, r):
    """Turns a right answer into a wrong one by reversing the word that carries the direction."""
    words = s.split()
    spots = [k for k, w in enumerate(words) if w.lower().strip(",.") in FLIP]
    # Two opposite words in one line often mean "either way", which stays true when both are swapped.
    low = {w.lower().strip(",.") for w in words}
    spots = [k for k in spots if FLIP[words[k].lower().strip(",.")] not in low]
    if not spots:
        return None
    k = r.choice(spots)
    words[k] = FLIP[words[k].lower().strip(",.")]
    return " ".join(words)


START = ["", "", "", "", "so ", "um ", "I think it's ", "it's when ", "basically ", "it means ", "ok so ", "it's like, ", "well, ", "that's ", "{t} is ", "{t} means "]
END = ["", "", "", "", "", ".", ".", " I think", " right?", " basically", " or something like that", ", yeah"]


def rough(s, term, r):
    """People type fast. Adds fillers, drops capitals and makes the odd typo."""
    s = r.choice(START).replace("{t}", r.choice([term, term.lower()])) + s + r.choice(END)
    if r.random() < 0.25:
        k = r.randrange(1, max(2, len(s) - 2))
        s = s[:k] + (s[k + 1] + s[k] if len(s) > k + 1 else "") + s[k + 2:] if r.random() < 0.5 else s[:k] + s[k + 1:]
    if r.random() < 0.3:
        s = s.replace("'", "")
    return s[0].upper() + s[1:] if r.random() < 0.3 else s


STOP = set("a an the of to in for and or is it by on at your you with that from its be".split())
bag = lambda s: {w for w in re.findall(r"[a-z]+", s.lower()) if w not in STOP}


def clash(a, b):
    """Two ideas whose meanings overlap too much to call one a wrong answer for the other."""
    x, y = bag(a["meaning"]), bag(b["meaning"])
    return a["term"].lower() == b["term"].lower() or len(x & y) / max(1, min(len(x), len(y))) > 0.6 or bool(bag(a["term"]) & bag(b["term"]))


def premise(d, ways=()):
    """What the judge compares an answer with: the definition, then other right ways to say it."""
    return f"{d['term']}: {d['meaning']}." + "".join(f" Or: {w}." for w in ways)


def pairs(ideas, seed=0, train=True, copies=2, refs=0, known=None):
    """`refs` right answers go beside each definition for comparison, and never the one being judged.
    For a test, `known` holds the ideas as training saw them, and each row gets two sets of references to average over."""
    r = random.Random(seed)
    lib = {(d["skill"], d["i"]): d["good"] for d in known or ideas}
    out = []
    by_skill = {}
    for d in ideas:
        by_skill.setdefault(d["skill"], []).append(d)
    say = (lambda s, d: rough(s, d["term"], r)) if train else (lambda s, d: s)
    for d in ideas:
        def add(s, y, kind):
            pool = [w for w in lib[d["skill"], d["i"]] if w != s]
            sets = [premise(d, r.sample(pool, min(refs, len(pool)))) for _ in range(1 if train or not refs else 2)]
            out.append((sets[0] if train or not refs else sets, say(s, d), y, kind, d["skill"]))
        near = [x for x in by_skill[d["skill"]] if x is not d and not clash(x, d)]
        far = [x for x in ideas if x["skill"] != d["skill"] and not clash(x, d)]
        empty = EMPTY if train else EMPTY_TEST
        for _ in range(copies if train else 1):
            for g in d["good"]:
                add(g, RIGHT, "own words")
            for m in d["mixed"]:
                add(m, MIXED, "mix-up")
            if train:
                add(d["meaning"][0].lower() + d["meaning"][1:], RIGHT, "definition")
                f = flip(r.choice(d["good"] + [d["meaning"]]), r)
                if f:
                    add(f, MIXED, "reversed")
            for _ in range((2 if train else 1) if near else 0):
                add(r.choice(r.choice(near)["good"]), MIXED, "neighbour")
            add(r.choice(r.choice(far)["good"]), MIXED, "other topic")
            for _ in range(2 if train else 1):
                add(r.choice(empty).replace("{t}", d["term"].lower()), VAGUE, "empty")
    r.shuffle(out)
    return out


if __name__ == "__main__":
    ideas = load()
    ps = pairs(ideas)
    print(len(ideas), "ideas,", len(ps), "training pairs", {LABELS[k]: sum(p[2] == k for p in ps) for k in range(3)})
    for p in ps[:8]:
        print(LABELS[p[2]], "|", p[3], "|", p[0], "|", p[1])
    # The app shows these to the judge beside each definition, and to a learner who asks for the answer in plain words.
    out = HERE.parent / "src" / "mind" / "ways.json"
    out.write_text(json.dumps({f"{d['skill']}/{d['i']}": d["good"] for d in ideas}, ensure_ascii=False, indent=0) + "\n", "utf8")
    print("wrote", out.name, f"{out.stat().st_size / 1000:.0f} kB")

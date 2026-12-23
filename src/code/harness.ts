/** Python that runs around the learner's own code: friendlier input(), numpy by its usual name, some prices to play with, and a fair way to compare answers. */
export const SETUP = `
import sys
try:
    import ulab
    sys.modules['numpy'] = ulab.numpy
except Exception:
    pass
class _Mod: pass
_m = _Mod()
_m.prices = [100, 101.2, 100.6, 102.4, 103.1, 102.2, 104.5, 105.9, 104.8, 106.3, 107.7, 106.1, 104.9, 103.2, 104.4, 106.8, 108.9, 110.2, 109.1, 111.6]
sys.modules['market'] = _m
_feed = []
def input(prompt=''):
    if not _feed:
        raise Exception('Your program asked for more input than it was given. Add a line to the input box.')
    _v = _feed.pop(0)
    print(str(prompt) + _v)
    return _v
def _same(a, b):
    if isinstance(b, bool) or b is None or isinstance(b, str): return a == b
    if isinstance(b, (int, float)):
        try: return abs(float(a) - b) <= 1e-4 * max(1, abs(b))
        except Exception: return False
    if isinstance(b, (list, tuple)):
        try: return len(a) == len(b) and all(_same(x, y) for x, y in zip(a, b))
        except Exception: return False
    return a == b
def _show(v):
    if isinstance(v, float): return str(round(v, 4))
    if isinstance(v, (list, tuple)):
        s = ', '.join(_show(x) for x in v); return '(' + s + ')' if isinstance(v, tuple) else '[' + s + ']'
    return repr(v)
`;
export const probe = (call: string, want: string) => `
try:
    _r = (${call}); _w = (${want}); _out = [bool(_same(_r, _w)), _show(_r), _show(_w), '']
except Exception as _e:
    _out = [False, '', '', type(_e).__name__ + ': ' + str(_e)]
_json = __import__('json').dumps(_out)
`;
/** Turns Python's own words into something a beginner can act on. */
export function kindly(raw: string, code = ""): { text: string; line: number | null } {
  const lines = raw.trim().split("\n"), last = lines[lines.length - 1] ?? "", spots = [...raw.matchAll(/File "<stdin>", line (\d+)/g)], line = spots.length ? Number(spots[spots.length - 1][1]) : null, [, kind = "", what = ""] = last.match(/^(\w+)(?::\s*(.*))?$/) ?? [];
  const src = code.split("\n"), at = line ?? 0, above = src.slice(0, Math.max(0, at - 1)).reverse().find((l) => l.trim() && !l.trim().startsWith("#")) ?? "", dent = (l: string) => l.match(/^ */)![0].length, lost = /:\s*(#.*)?$/.test(above) && dent(src[at - 1] ?? "") <= dent(above);
  const text = kind === "SyntaxError" && lost ? "Lines inside a function or loop need four spaces in front of them." : kind === "SyntaxError" ? "Python can't read this line. Look for a missing bracket, quote or colon." : kind === "IndentationError" ? "The spaces at the start of this line don't line up. Lines inside a function or loop need four spaces." : kind === "NameError" ? `${what.replace(/^name '?([^' ]+)'? (isn't|is not) defined/, "\"$1\" doesn't exist yet. Check the spelling, or create it first").replace(/\.?$/, ".")}` : kind === "ZeroDivisionError" ? "Something was divided by zero." : kind === "IndexError" ? "You asked for an item that isn't in the list. Lists start at 0." : kind === "KeyError" ? `The dictionary has no key ${what}.` : kind === "TypeError" ? `Two things don't fit together here. Python says: ${what || "wrong type"}.` : kind === "AttributeError" ? `That thing can't do this. Python says: ${what}.` : kind === "MemoryError" ? "That used too much memory. Try a smaller number." : kind === "Exception" ? what : what ? `${kind}: ${what}` : last || "Something went wrong.";
  return { text, line };
}

export { kindly, type Oops } from "./explain";
/** Python that runs around the learner's own code: friendlier input(), numpy by its usual name, some prices to play with, plot(), and a fair way to compare answers.
 * It lives in a space of its own, so someone who names a box "max" or "len" can't break the marking. */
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
_m.table = 'day,price' + ''.join(['\\n%d,%s' % (_i + 1, _p) for _i, _p in enumerate(_m.prices)])
sys.modules['market'] = _m
_feed = []
_lib = {'main': globals(), 'say': print}
exec(r'''
import json
box = {'left': 0, 'seen': set(), 'pics': 0}
def ask(prompt=''):
    feed = main['_feed']
    if not feed:
        raise Exception('Your program asked for more input than it was given. Add a line to the input box.')
    v = feed.pop(0)
    say(str(prompt) + v)
    return v
def same(a, b):
    if isinstance(b, bool) or b is None or isinstance(b, str): return a == b
    if isinstance(b, (int, float)):
        try: return abs(float(a) - b) <= 1e-4 * max(1, abs(b))
        except Exception: return False
    if isinstance(b, (list, tuple)):
        try: return len(a) == len(b) and all(same(x, y) for x, y in zip(a, b))
        except Exception: return False
    return a == b
def show(v):
    if isinstance(v, float): return str(round(v, 4))
    if isinstance(v, (list, tuple)):
        s = ', '.join(show(x) for x in v); return '(' + s + ')' if isinstance(v, tuple) else '[' + s + ']'
    return repr(v)
def number(v): return isinstance(v, (int, float)) and not isinstance(v, bool) and v == v and abs(v) < 1e15
def plot(*lines, kind='line', labels=None):
    if not lines: raise Exception('plot needs a list of numbers, like plot(prices).')
    out = []; cut = False
    for l in lines[:4]:
        try: l = list(l)
        except Exception: raise Exception('plot needs a list of numbers, like plot(prices).')
        if len(l) > 400: l = l[:400]; cut = True
        for v in l:
            if v is not None and not number(v): raise Exception('plot can only draw numbers. This list has ' + show(v) + ' in it.')
        out.append([None if v is None else float(v) for v in l])
    if not any(out): raise Exception('That list is empty, so there is nothing to draw yet.')
    box['pics'] += 1
    if box['pics'] <= 6: say('\\x02' + json.dumps({'kind': 'bars' if str(kind).startswith('bar') else 'line', 'lines': out, 'labels': [str(x)[:14] for x in list(labels)[:40]] if labels else [], 'cut': cut}))
def pack(name, v):
    if callable(v) or isinstance(v, type(json)): return None
    if isinstance(v, bool): return [name, 'yes', str(v)]
    if v is None: return [name, 'none', 'None']
    if isinstance(v, (int, float)): return [name, 'num', show(v)[:40]]
    if isinstance(v, str): return [name, 'text', repr(v)[:80]]
    if isinstance(v, (list, tuple)):
        few = v[:40]; s = show(few)
        if len(v) > 40 or len(s) > 160: s = s[:150] + ' ...'
        return [name, 'list', s, [float(x) for x in few] if len(few) and all(number(x) for x in few) else None, len(v)]
    return [name, 'other', str(v)[:80]]
def step(line, kind, fn='', names=None):
    if box['left'] <= 0:
        if box['left'] == 0: box['left'] = -1; say('\\x01"more"')
        return
    box['left'] -= 1; got = []
    if names is None: pairs = [(k, main[k]) for k in main if k not in box['seen'] and not k.startswith('_')]
    else:
        pairs = []
        for k in names:
            try: pairs.append((k, names[k]()))
            except NameError: pass
    for k, v in pairs:
        try: p = pack(k, v)
        except Exception: p = None
        if p: got.append(p)
    say('\\x01' + json.dumps([line, kind, fn, got]))
def watch(n): box['left'] = n; box['seen'] = set(main)
''', _lib)
input = _lib['ask']; plot = _lib['plot']; _same = _lib['same']; _show = _lib['show']; _step = _lib['step']; _watch = _lib['watch']
`;
export const probe = (call: string, want: string) => `
try:
    _r = (${call}); _w = (${want}); _out = [_same(_r, _w) == True, _show(_r), _show(_w), '']
except Exception as _e:
    _out = [False, '', '', _e.__class__.__name__ + ': ' + '%s' % _e]
_json = __import__('json').dumps(_out)
`;

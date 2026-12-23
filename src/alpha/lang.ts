/** A small language for writing trading signals, compiled right here. `rank(-delta(close, 5))` reads: score every company, highest for the ones that fell most this week. */
export type Node = { t: "num"; v: number; at: number } | { t: "id"; name: string; at: number } | { t: "call"; name: string; args: Node[]; at: number } | { t: "bin"; op: string; a: Node; b: Node; at: number } | { t: "un"; op: string; a: Node; at: number } | { t: "if"; c: Node; a: Node; b: Node; at: number };
export class Oops extends Error { constructor(message: string, public at: number, public len = 1) { super(message); } }
interface Tok { k: "num" | "id" | "op"; s: string; at: number; }
const OPS = ["&&", "||", "<=", ">=", "==", "!=", "**", "+", "-", "*", "/", "^", "<", ">", "(", ")", ",", "?", ":", "=", ";", "!"];

export function lex(src: string): Tok[] {
  const out: Tok[] = []; let i = 0; while (i < src.length) {
    const c = src[i]; if (c === "\n") { out.push({ k: "op", s: ";", at: i }); i++; continue; } if (/\s/.test(c)) { i++; continue; } if (c === "#") { while (i < src.length && src[i] !== "\n") i++; continue; }
    const num = src.slice(i).match(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i); if (num) { out.push({ k: "num", s: num[0], at: i }); i += num[0].length; continue; } const id = src.slice(i).match(/^[A-Za-z_]\w*/); if (id) { out.push({ k: "id", s: id[0], at: i }); i += id[0].length; continue; }
    const op = { "×": "*", "÷": "/", "−": "-", "–": "-", "“": "", "”": "" }[c] ?? OPS.find((o) => src.startsWith(o, i)); if (!op) throw new Oops(`"${c}" doesn't mean anything here`, i); out.push({ k: "op", s: op, at: i }); i += op === c || op.length === 1 ? 1 : op.length;
  } return out;
}
const BIND: Record<string, number> = { "||": 1, "&&": 2, "==": 3, "!=": 3, "<": 4, ">": 4, "<=": 4, ">=": 4, "+": 5, "-": 5, "*": 6, "/": 6, "^": 8, "**": 8 };

/** Turns text into a tree. Lines like `gap = open - delay(close, 1)` name a piece, and the last line is the signal. */
export function parse(src: string): Node {
  const toks = lex(src), names = new Map<string, Node>(); let i = 0; const peek = () => toks[i], end = src.length, is = (s: string) => peek()?.k === "op" && peek().s === s;
  const want = (s: string, why: string) => { if (!is(s)) throw new Oops(why, peek()?.at ?? end); i++; };
  const prim = (): Node => {
    const t = peek(); if (!t || (t.k === "op" && t.s === ";")) throw new Oops("Something is missing at the end", t?.at ?? end); i++;
    if (t.k === "num") return { t: "num", v: Number(t.s), at: t.at };
    if (t.k === "id") { if (is("(")) { i++; const args: Node[] = []; while (is(";")) i++; if (!is(")")) { do { while (is(";")) i++; args.push(expr(0)); while (is(";")) i++; } while (is(",") && ++i); } want(")", `${t.s}( needs a closing bracket`); return { t: "call", name: t.s.toLowerCase(), args, at: t.at }; } return names.get(t.s) ?? { t: "id", name: t.s, at: t.at }; }
    if (t.s === "(") { const e = expr(0); want(")", "This bracket never closes"); return e; } if (t.s === "-" || t.s === "+" || t.s === "!") { const a = expr(7); return t.s === "+" ? a : { t: "un", op: t.s, a, at: t.at }; }
    throw new Oops(t.s === ")" ? "There's a closing bracket with nothing open" : `I didn't expect "${t.s}" here`, t.at);
  };
  const expr = (min: number): Node => { let a = prim(); for (;;) { const t = peek(); if (!t || t.k !== "op") { if (t && min === 0) throw new Oops(`Put an operator before "${t.s}", such as * or +`, t.at, t.s.length); return a; } if (t.s === "?" && min === 0) { i++; const b = expr(0); want(":", "A ? needs a : for the other case"); a = { t: "if", c: a, a: b, b: expr(0), at: t.at }; continue; } const p = BIND[t.s]; if (!p || p < min) return a; i++; const right = t.s === "^" || t.s === "**"; a = { t: "bin", op: t.s === "**" ? "^" : t.s, a, b: expr(right ? p : p + 1), at: t.at }; } };
  let last: Node | null = null; while (i < toks.length) { while (is(";")) i++; if (i >= toks.length) break; const t = toks[i], eq = toks[i + 1]; if (t.k === "id" && eq?.s === "=") { i += 2; names.set(t.s, expr(0)); last = names.get(t.s)!; } else last = expr(0); if (peek() && !is(";")) throw new Oops(peek().s === ")" ? "There's a closing bracket with nothing open" : `I didn't expect "${peek().s}" here`, peek().at); }
  if (!last) throw new Oops("Write a formula first", 0); return last;
}

/** For lessons: works a formula out for plain numbers. */
export function calc(n: Node, vars: Record<string, number>): number {
  const f = (x: Node): number => { switch (x.t) { case "num": return x.v; case "id": { const key = Object.keys(vars).find((k) => k.toLowerCase() === x.name.toLowerCase()); if (!key) throw new Oops(`I don't know "${x.name}"`, x.at, x.name.length); return vars[key]; } case "un": return x.op === "!" ? +!f(x.a) : -f(x.a); case "if": return f(x.c) ? f(x.a) : f(x.b);
    case "bin": { const a = f(x.a), b = f(x.b); return { "+": a + b, "-": a - b, "*": a * b, "/": a / b, "^": a ** b, "<": +(a < b), ">": +(a > b), "<=": +(a <= b), ">=": +(a >= b), "==": +(a === b), "!=": +(a !== b), "&&": +(!!a && !!b), "||": +(!!a || !!b) }[x.op]!; }
    case "call": { const v = x.args.map(f), g = ({ abs: Math.abs, sqrt: Math.sqrt, log: Math.log, ln: Math.log, exp: Math.exp, min: Math.min, max: Math.max, round: Math.round, floor: Math.floor, ceil: Math.ceil, pow: Math.pow, power: Math.pow } as Record<string, (...a: number[]) => number>)[x.name]; if (!g) throw new Oops(`I don't know ${x.name}()`, x.at, x.name.length); return g(...v); } } };
  return f(n);
}
/** Same answer for every set of numbers means the same formula, however it was written. */
export function sameFormula(src: string, ref: string, names: string[]): boolean { const a = parse(src), b = parse(ref); let h = 17; const r = () => { h = (h * 48271) % 2147483647; return h / 2147483647; }; for (let k = 0; k < 8; k++) { const v = Object.fromEntries(names.map((n) => [n, 0.35 + r() * (k % 2 ? 9 : 0.6)])), x = calc(a, v), y = calc(b, v); if (!Number.isFinite(y)) continue; if (!Number.isFinite(x) || Math.abs(x - y) > 1e-6 * Math.max(1, Math.abs(y))) return false; } return true; }

/** A small language for writing trading signals, compiled right here. `rank(-delta(close, 5))` reads: score every company, highest for the ones that fell most this week. */
export type Node = { t: "num"; v: number; at: number; to?: number } | { t: "id"; name: string; at: number; to?: number } | { t: "call"; name: string; args: Node[]; at: number; /** Just past its closing bracket. */ to?: number } | { t: "bin"; op: string; a: Node; b: Node; at: number } | { t: "un"; op: string; a: Node; at: number } | { t: "if"; c: Node; a: Node; b: Node; at: number };
/** A change that would put a mistake right: swap this stretch of text for that. */
export interface Fix { say: string; from: number; to: number; put: string; }
/** A mistake, where it is, and how to fix it when that's clear. `open` means the line simply isn't finished yet. */
export class Oops extends Error { constructor(message: string, public at: number, public len = 1, public fix?: Fix, public open = false) { super(message); } }
export interface Tok { k: "num" | "id" | "op"; s: string; at: number; /** Where it ends. */ to: number; }
const OPS = ["&&", "||", "<=", ">=", "==", "!=", "**", "+", "-", "*", "/", "^", "<", ">", "(", ")", ",", "?", ":", "=", ";", "!"];
/** Signs phones like to swap in, and the plain words people reach for. */
export const SWAP: Record<string, string> = { "×": "*", "÷": "/", "−": "-", "\u2013": "-", "\u2014": "-", "≥": ">=", "≤": "<=", "≠": "!=" };
const WORDS: Record<string, string> = { and: "&&", or: "||", not: "!" };

/** One piece of text at a time, or null for a character that means nothing. Never throws, so half-typed lines can use it too. */
export function* pieces(src: string): Generator<Tok | { k: "bad"; s: string; at: number; to: number }> {
  let i = 0; while (i < src.length) {
    const c = src[i], at = i; if (c === "\n") { yield { k: "op", s: ";", at, to: ++i }; continue; } if (/\s/.test(c)) { i++; continue; } if (c === "#") { while (i < src.length && src[i] !== "\n") i++; continue; }
    const rest = src.slice(i), num = rest.match(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i); if (num) { i += num[0].length; const pc = src[i] === "%"; if (pc) i++; yield { k: "num", s: pc ? String(+(Number(num[0]) / 100).toPrecision(12)) : num[0], at, to: i }; continue; }
    const id = rest.match(/^[A-Za-z_]\w*/); if (id) { i += id[0].length; const w = WORDS[id[0].toLowerCase()]; yield w ? { k: "op", s: w, at, to: i } : { k: "id", s: id[0], at, to: i }; continue; }
    const op = SWAP[c] ?? OPS.find((o) => src.startsWith(o, i)); i += op && !SWAP[c] ? op.length : 1; yield op ? { k: "op", s: op, at, to: i } : { k: "bad", s: c, at, to: i };
  }
}
export function lex(src: string): Tok[] { const out: Tok[] = []; for (const t of pieces(src)) { if (t.k === "bad") throw new Oops(`"${t.s}" doesn't mean anything here. Take it out`, t.at, 1, { say: "Take it out", from: t.at, to: t.to, put: "" }); out.push(t); } return out; }
const BIND: Record<string, number> = { "||": 1, "&&": 2, "==": 3, "!=": 3, "<": 4, ">": 4, "<=": 4, ">=": 4, "+": 5, "-": 5, "*": 6, "/": 6, "^": 8, "**": 8 };
const SIGN: Record<string, string> = { "+": "plus", "-": "minus", "*": "times sign", "/": "divide sign", "&&": "and", "||": "or", "!": "not", ">": "> sign", "<": "< sign", "=": "= sign" };

/** Turns text into a tree. Lines like `gap = open - delay(close, 1)` name a piece, and the last line is the signal.
 *  `room` says whether a function takes another part after the first n, so a missing comma isn't called a missing sign. */
export function parse(src: string, room: (name: string, n: number) => boolean = () => false): Node {
  const toks = lex(src), names = new Map<string, Node>(), inside: { name: string; n: number }[] = []; let i = 0; const peek = () => toks[i], end = src.length, is = (s: string) => peek()?.k === "op" && peek().s === s, text = (t: Tok) => src.slice(t.at, t.to);
  const gap = (t: Tok): Oops => {
    const was = toks[i - 1], fn = inside.at(-1), a = text(was), b = text(t); if (fn && room(fn.name, fn.n + 1)) return new Oops(`There's a comma missing between ${a} and ${b}`, t.at, t.to - t.at, { say: "Add the comma", from: was.to, to: t.at, put: ", " });
    return was.k === "id" && was.s.length > 1 && room(was.s.toLowerCase(), 0) ? new Oops(`${a} needs brackets around what comes next`, t.at, t.to - t.at) : new Oops(`There's no sign between ${a} and ${b}. Put one there, such as - or *`, t.at, t.to - t.at);
  };
  const lost = (t: Tok | undefined): Oops => {
    const was = toks[i - 1], at = t?.at ?? end, open = !t; if (!was || (t && t.s !== ")" && t.s !== "," && t.s !== ";")) return new Oops(`"${t ? text(t) : ""}" needs something in front of it`, at, t ? t.to - t.at : 1);
    if (t?.s === ")" && !inside.length && was.k !== "op") return new Oops("There's a closing bracket with nothing open. Take it out", at, 1, { say: "Take it out", from: t.at, to: t.to, put: "" });
    return new Oops(was.s === "(" ? "There's nothing inside this bracket yet" : was.s === "," ? "Something is missing after the comma" : was.s === "=" ? "Say what this name stands for, after the = sign" : was.s === ";" ? "This line starts with nothing" : `There's nothing after the ${SIGN[was.s] ?? `"${was.s}"`}`, at, 1, undefined, open);
  };
  const shut = (what: string) => { if (is(")")) return toks[i++].to; const t = peek(); if (t) throw t.s === "=" ? new Oops("To ask if two things are equal, write == with two signs", t.at, 1, { say: "Make it ==", from: t.at, to: t.to, put: "==" }) : new Oops(`I didn't expect "${text(t)}" here`, t.at, t.to - t.at); throw new Oops(`${what} needs a closing bracket. Add ) at the end`, end, 1, { say: "Add the bracket", from: end, to: end, put: ")" }, true); };
  const skip = () => { while (is(";")) i++; };
  const prim = (): Node => {
    const t = peek(); if (!t || (t.k === "op" && !["(", "-", "+", "!"].includes(t.s))) throw t?.s === ")" && !inside.length && !toks[i - 1] ? new Oops("There's a closing bracket with nothing open. Take it out", t.at, 1, { say: "Take it out", from: t.at, to: t.to, put: "" }) : lost(t); i++;
    if (t.k === "num") return { t: "num", v: Number(t.s), at: t.at, to: t.to };
    if (t.k === "id") { if (is("(")) { i++; const args: Node[] = [], fn = { name: t.s.toLowerCase(), n: 0 }; inside.push(fn); skip(); if (!is(")")) { do { skip(); args.push(expr(0)); fn.n++; skip(); } while (is(",") && ++i); } const to = shut(`${t.s}(`); inside.pop(); return { t: "call", name: fn.name, args, at: t.at, to }; } return names.get(t.s) ?? { t: "id", name: t.s, at: t.at, to: t.to }; }
    if (t.s === "(") { inside.push({ name: "", n: 0 }); skip(); const e = expr(0); skip(); shut("This opening bracket"); inside.pop(); return e; } const a = expr(7); return t.s === "+" ? a : { t: "un", op: t.s, a, at: t.at };
  };
  const expr = (min: number): Node => { let a = prim(); for (;;) { const t = peek(); if (!t || t.k !== "op" || t.s === "(") { if (t && min === 0) throw gap(t); return a; } if (t.s === "?" && min === 0) { i++; const b = expr(0); if (!is(":")) throw new Oops("A ? needs a : for the other case", peek()?.at ?? end, 1, undefined, !peek()); i++; a = { t: "if", c: a, a: b, b: expr(0), at: t.at }; continue; } const p = BIND[t.s]; if (!p || p < min) return a; i++; const right = t.s === "^" || t.s === "**"; a = { t: "bin", op: t.s === "**" ? "^" : t.s, a, b: expr(right ? p : p + 1), at: t.at }; } };
  let last: Node | null = null; while (i < toks.length) { skip(); if (i >= toks.length) break; const t = toks[i], eq = toks[i + 1]; if (t.k === "id" && eq?.s === "=") { i += 2; names.set(t.s, expr(0)); last = names.get(t.s)!; } else last = expr(0); const x = peek(); if (x && !is(";")) throw x.s === ")" ? new Oops("There's a closing bracket with nothing open. Take it out", x.at, 1, { say: "Take it out", from: x.at, to: x.to, put: "" }) : x.s === "," ? new Oops("A comma only goes inside a function's brackets", x.at) : x.s === "=" ? new Oops("To ask if two things are equal, write == with two signs", x.at, 1, { say: "Make it ==", from: x.at, to: x.to, put: "==" }) : new Oops(`I didn't expect "${text(x)}" here`, x.at, x.to - x.at); }
  if (!last) throw new Oops("Write a formula first. Try close", 0, 1, undefined, true); return last;
}
/** The stretch of text a piece came from. */
export function span(n: Node): [from: number, to: number] {
  const kids = n.t === "bin" ? [n.a, n.b] : n.t === "un" ? [n.a] : n.t === "if" ? [n.c, n.a, n.b] : [], l = kids.map(span); return n.t === "num" || n.t === "id" || n.t === "call" ? [n.at, n.to ?? n.at + 1] : [Math.min(n.at, ...l.map((x) => x[0])), Math.max(n.at + 1, ...l.map((x) => x[1]))];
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

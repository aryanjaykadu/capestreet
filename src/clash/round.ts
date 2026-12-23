import { IDEAS } from "../tracks";
import { WORDS } from "../ask/think";
import { rng, type Rng } from "../tracks/kit";

/** Seven quick questions, the same for both players, built from one shared seed. */
export type Kind = "name" | "mean" | "spot" | "true" | "sum";
export interface Card { kind: Kind; ask: string; /** The words being asked about. */ big: string; opts: string[]; a: number; why: string; skill?: string; }
export const ROUNDS = 7, ROUND_MS = 12_000, FASTEST = 350;
const POOL = IDEAS.filter((i) => i.meaning.length <= 92 && i.term.length <= 28);
const line = (s: string) => `${s.replace(/\.$/, "")}.`;
/** Players only meet when they hold exactly the same questions. */
export const EDITION = (() => { let h = 5381; for (const i of POOL) for (const c of i.term) h = (Math.imul(h, 33) ^ c.charCodeAt(0)) >>> 0; return `1.${POOL.length}.${WORDS.length}.${h.toString(36)}`; })();

const near = (r: Rng, i: (typeof POOL)[number]) => { const same = POOL.filter((x) => x.skillId === i.skillId && x.term !== i.term), track = POOL.filter((x) => x.skillId.split(".")[0] === i.skillId.split(".")[0] && x.skillId !== i.skillId); return [...r.mix(same).slice(0, 2), ...r.mix(track)].filter((x, k, l) => l.findIndex((y) => y.term === x.term) === k && x.term !== i.term).slice(0, 3); };
/** Mixes the answers. Wrong ones that happen to match are dropped, so each card lists a few spares. */
const place = (r: Rng, right: string, wrong: string[]) => { const opts = r.mix([right, ...[...new Set(wrong)].filter((x) => x !== right).slice(0, 3)]); return { opts, a: opts.indexOf(right) }; };
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const SUMS: ((r: Rng) => Card)[] = [
  (r) => { const p = r.int(2, 9) * 100, d = r.int(1, 8) * 5, v = p * (1 - d / 100); return { kind: "sum", ask: "Quick maths", big: `${inr(p)} falls ${d}%. What's left?`, ...place(r, inr(v), [inr(p * (1 + d / 100)), inr(p - d), inr(v * 0.9), inr(v * 0.8), inr(p * 0.5 + 7)]), why: `${inr(p)} × ${(1 - d / 100).toFixed(2)} = ${inr(v)}.` }; },
  (r) => { const d = r.of([20, 25, 50, 75]), up = (1 / (1 - d / 100) - 1) * 100; return { kind: "sum", ask: "Quick maths", big: `You lose ${d}%. What gain gets you back to even?`, ...place(r, `${Math.round(up)}%`, [`${d}%`, `${Math.round(up + d / 2)}%`, `${Math.max(5, Math.round(d * 0.6))}%`, `${Math.round(up * 2)}%`]), why: `1 ÷ (1 − ${d / 100}) − 1 = ${Math.round(up)}%. Losses need bigger gains to undo.` }; },
  (r) => { const rate = r.of([6, 8, 9, 12]), y = 72 / rate; return { kind: "sum", ask: "Quick maths", big: `At ${rate}% a year, about how long until money doubles?`, ...place(r, `${y} years`, [`${y * 2} years`, `${Math.max(2, y - 4)} years`, `${y + 5} years`, `${y + 9} years`]), why: `The rule of 72: 72 ÷ ${rate} = ${y}.` }; },
  (r) => { const e = r.int(4, 20), pe = r.int(8, 30), p = e * pe; return { kind: "sum", ask: "Quick maths", big: `Price ${inr(p)}, profit ${inr(e)} a share. What's the P/E?`, ...place(r, `${pe}`, [`${pe + 6}`, `${Math.max(2, pe - 5)}`, `${e}`, `${pe + 11}`, `${pe * 2 + 1}`]), why: `${inr(p)} ÷ ${inr(e)} = ${pe}.` }; },
  (r) => { const w = r.of([20, 30, 40, 50, 60]), g = r.int(2, 6) * 10, l = r.int(1, 5) * 10, ev = (w * g - (100 - w) * l) / 100, s = (n: number) => `${n < 0 ? "−" : "+"}₹${Math.abs(+n.toFixed(1))}`; return { kind: "sum", ask: "Worth it?", big: `${w}% chance to win ₹${g}, otherwise lose ₹${l}. Average result?`, ...place(r, s(ev), [s(ev + 7), s(ev - 9), s(g - l + 1.5), s(ev + 14), s(ev - 17)]), why: `${w / 100} × ${g} − ${(100 - w) / 100} × ${l} = ${s(ev)}.` }; },
  (r) => { const price = r.int(5, 12) * 10, cost = r.int(1, 4) * 10, n = r.int(2, 9) * 10, fix = (price - cost) * n; return { kind: "sum", ask: "Quick maths", big: `Sells at ₹${price}, costs ₹${cost} to make, rent is ${inr(fix)}. How many to break even?`, ...place(r, `${n}`, [`${Math.max(1, Math.round(fix / price))}`, `${n * 2}`, `${n + 15}`, `${n + 35}`]), why: `${inr(fix)} ÷ (₹${price} − ₹${cost}) = ${n}.` }; },
];
function build(kind: Kind, r: Rng, used: Set<string>): Card {
  if (kind === "sum") { const k = r.of(SUMS.map((_, i) => i).filter((i) => !used.has(`sum${i}`))); used.add(`sum${k}`); return SUMS[k](r); }
  if (kind === "spot") { const w = r.of(WORDS.filter((x) => !used.has(x.id) && !x.eg.toLowerCase().includes(x.names[0]))); used.add(w.id); const name = (x: (typeof WORDS)[number]) => x.names[0].replace(/^./, (c) => c.toUpperCase()); return { kind, ask: "What is this?", big: w.eg, ...place(r, name(w), r.mix(WORDS.filter((x) => x.id !== w.id && x.skill !== w.skill)).slice(0, 3).map(name)), why: w.say, skill: w.skill }; }
  const i = r.of(POOL.filter((x) => !used.has(x.id))), others = near(r, i); used.add(i.id); const why = `${i.term}: ${line(i.meaning)}`;
  if (kind === "name") return { kind, ask: "Name the term", big: line(i.meaning), ...place(r, i.term, others.map((x) => x.term)), why, skill: i.skillId };
  if (kind === "mean") return { kind, ask: "What does it mean?", big: i.term, ...place(r, i.meaning, others.map((x) => x.meaning)), why, skill: i.skillId };
  const yes = r.n() < 0.5; return { kind: "true", ask: "True or false?", big: `${i.term}: ${line(yes ? i.meaning : others[0].meaning)}`, opts: ["True", "False"], a: yes ? 0 : 1, why, skill: i.skillId };
}
export function cardsFor(seed: string): Card[] { const r = rng(`clash:${seed}`), used = new Set<string>(), order: Kind[] = ["name", ...r.mix<Kind>(["true", "spot", "sum", "mean", "name"]), "sum"]; return order.slice(0, ROUNDS).map((k) => build(k, r, used)); }

/** 100 for being right and up to 100 for being quick. The last round counts double, and once a match you can bet on yourself. */
export function score(n: number, right: boolean, ms: number, bold: boolean): number { const base = right ? 100 + Math.round(100 * Math.max(0, 1 - Math.max(FASTEST, ms) / ROUND_MS)) : 0, last = n === ROUNDS - 1 ? 2 : 1; return right ? base * last * (bold ? 2 : 1) : bold ? -80 * last : 0; }

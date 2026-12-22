export interface Q { q: string; opts: string[]; a: number; why: string; }
const int = (r: () => number, a: number, b: number) => a + Math.floor(r() * (b - a + 1)), one = <T,>(r: () => number, xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
const usd = (v: number) => `${v < 0 ? "−" : ""}$${Math.abs(+v.toFixed(2)).toLocaleString("en-US", Number.isInteger(+v.toFixed(2)) ? {} : { minimumFractionDigits: 2 })}`, pc = (v: number) => `${+v.toFixed(1)}%`;

/** Correct answer first, wrong ones after. Duplicates are dropped and topped up, then everything is shuffled. */
function build(r: () => number, q: string, right: number, wrong: number[], show: (v: number) => string, why: string): Q {
  const set = new Set([show(right)]);
  for (const w of wrong) if (set.size < 4) set.add(show(w));
  for (let k = 1; set.size < 4; k++) set.add(show(right + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.max(1, Math.abs(right) * 0.15)));
  const opts = [...set]; for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  return { q, opts, a: opts.indexOf(show(right)), why };
}
export function makeQuestion(n: number, r: () => number = Math.random): Q {
  switch (n < 2 ? int(r, 0, 1) : int(r, 0, 7)) {
    case 0: { const p = one(r, [10, 15, 20, 25, 30, 40, 60, 75]), x = int(r, 2, 40) * 20, v = (p * x) / 100; return build(r, `What is ${p}% of $${x}?`, v, [v * 2, x - v, v + x / 20], usd, `${p}% of ${x} is ${usd(v)}.`); }
    case 1: { const p = int(r, 1, 9) * 10, w = int(r, 2, 20) * 5, l = int(r, 1, 12) * 5, v = (p * w - (100 - p) * l) / 100; return build(r, `You win $${w} with a ${p}% chance, or lose $${l}. Expected value?`, v, [w - l, ((100 - p) * w - p * l) / 100, (p * w) / 100], usd, `${p}% of ${w} minus ${100 - p}% of ${l} is ${usd(v)}.`); }
    case 2: { const a = one(r, [2, 3, 4]), v = 100 * (1 - (5 / 6) ** a); return build(r, `Roll a die ${a} times. Chance of at least one six?`, v, [(100 * a) / 6, 100 * (5 / 6) ** a, 100 / 6 ** a], pc, `1 minus (5/6) to the power ${a} is ${pc(v)}.`); }
    case 3: { const d = one(r, [10, 20, 25, 40, 50, 60, 75, 80]), v = (100 * d) / (100 - d); return build(r, `A stock falls ${d}%. What gain gets you back to even?`, v, [d, 100 - d, d * 1.5], pc, `You need ${pc(v)}, because the gain starts from a smaller number.`); }
    case 4: { const b = one(r, [1, 2, 3, 4, 9]), v = 100 / (b + 1); return build(r, `A bet pays ${b} to 1. How often must it win to break even?`, v, [100 / b, 100 - v, v / 2, v + 10], pc, `1 in ${b + 1} is ${pc(v)}.`); }
    case 5: { const y = one(r, [2, 3, 4, 6, 8, 9, 12]), v = 72 / y; return build(r, `At ${y}% a year, about how many years to double your money?`, v, [100 / y, v / 2, v + 5], (x) => `${+x.toFixed(1)} years`, `72 divided by ${y} is ${v}.`); }
    case 6: { const a = int(r, 1, 5) * 10, b = int(r, 1, 5) * 10, v = 100 * ((1 + a / 100) * (1 - b / 100) - 1); return build(r, `Up ${a}%, then down ${b}%. Where are you overall?`, v, [a - b, b - a, v - 5, v + 5], (x) => `${x < 0 ? "−" : "+"}${+Math.abs(x).toFixed(1)}%`, `${(1 + a / 100).toFixed(1)} times ${(1 - b / 100).toFixed(1)} is ${((1 + a / 100) * (1 - b / 100)).toFixed(2)}.`); }
    default: { const s = one(r, [4, 6, 8, 10, 12, 20]), v = (s + 1) / 2; return build(r, `A fair ${s}-sided die pays its number in dollars. What's one roll worth?`, v, [s / 2, s, v + 1], usd, `The average of 1 to ${s} is ${usd(v)}.`); }
  }
}

/** Small models slip on sums. Every sentence they write is checked here, in plain code, before a learner sees it. */
const N = String.raw`[$€£₹]?(-?\d[\d,]*(?:\.\d+)?)\s*%?`;
const num = (s: string) => Number(s.replace(/,/g, ""));
const close = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.011, Math.abs(b) * 0.012);
export const numbersIn = (s: string) => [...s.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => num(m[0].replace(/,$/, "")));

export interface Facts { correct?: string; learner?: string; known: string; /** Follow-ups may use made-up examples, so only their sums are checked. */ free?: boolean; }

const OPS: Record<string, (a: number, b: number) => number> = { "+": (a, b) => a + b, "-": (a, b) => a - b, "−": (a, b) => a - b, "×": (a, b) => a * b, "*": (a, b) => a * b, x: (a, b) => a * b, "÷": (a, b) => a / b, "/": (a, b) => a / b };
const VERBS: [RegExp, (a: number, b: number) => number][] = [
  [new RegExp(String.raw`divid(?:e|ed|ing)\s+${N}\s+(?:\w+\s+){0,2}by\s+${N}`, "gi"), OPS["/"]],
  [new RegExp(String.raw`multipl(?:y|ied|ying)\s+${N}\s+(?:\w+\s+){0,2}by\s+${N}`, "gi"), OPS["*"]],
  [new RegExp(String.raw`add(?:ed|ing)?\s+${N}\s+(?:and|to)\s+${N}`, "gi"), OPS["+"]],
  [new RegExp(String.raw`(?:subtract(?:ed|ing)?|took|taking|take)\s+${N}\s+(?:away\s+)?from\s+${N}`, "gi"), (a, b) => b - a],
];

/** A guess in words about how the learner went wrong. The app works that out itself, so the model doesn't get to. */
const BLAME = /\byou(?:r answer)?\b[^.]*\b(?:multiplied|divided|added|subtracted|confused|mixed|forgot|reversed|assumed|swapped|used)\b(?!\s+[$€£₹]?\d)|\binstead of (?:multiply|divid|add|subtract)/i;

/** True when nothing in the sentence disagrees with arithmetic, the answer key or the facts. */
export function sound(sentence: string, f: Facts): boolean {
  const s = sentence.replace(/(\d)\s*(million|billion|thousand)/gi, "$1");
  for (const m of s.matchAll(new RegExp(String.raw`${N}\s*([+\-−×*x÷/])\s*${N}\s*(?:=|is|equals)\s*${N}`, "g"))) {
    const got = OPS[m[2]](num(m[1]), num(m[3]));
    if (!close(got, num(m[4])) && !close(got * 100, num(m[4])) && !close(got / 100, num(m[4]))) return false;
  }
  if (f.free) return true;
  if (f.learner && BLAME.test(s)) return false;
  const right = f.correct ? numbersIn(f.correct)[0] : undefined, theirs = f.learner ? numbersIn(f.learner)[0] : undefined;
  const same = (v: number, w?: number) => w !== undefined && (close(v, w) || close(v * 100, w));
  for (const [re, op] of VERBS) for (const m of s.matchAll(re)) { const v = op(num(m[1]), num(m[2])); if (right !== undefined && !same(v, right) && !same(v, theirs)) return false; const blamed = /\byou\b[^,.;]*$/i.test(s.slice(0, m.index)) && !/should|need|must|can|when you|if you/i.test(s.slice(0, m.index)); if (blamed && !same(v, theirs)) return false; if (/should|need to|must/i.test(s.slice(Math.max(0, m.index - 24), m.index)) && !same(v, right)) return false; }
  const said = s.match(new RegExp(String.raw`(?:correct|right) (?:answer|\w+) (?:is|was|equals) ${N}`, "i"));
  if (said && right !== undefined && !close(num(said[1]), right)) return false;
  // Any other number has to come from the question, the options or the lesson.
  const known = new Set(numbersIn(f.known));
  return numbersIn(s).every((n) => n <= 2 || known.has(n));
}

export const sentences = (t: string) => t.match(/[^.!?]+(?:[.!?](?=\d)[^.!?]*)*[.!?]+["”)]*\s*/g) ?? [];
/** The leading sentences that pass, stopping at the first that doesn't. `bad` says one failed. */
export function vetted(text: string, f: Facts): { ok: string; bad: boolean } {
  let ok = "";
  for (const s of sentences(text)) { if (!sound(s, f)) return { ok: ok.trim(), bad: true }; ok += s; }
  return { ok: ok.trim(), bad: false };
}

import { z } from "zod";
import type { Exercise } from "../../src/data/course.js";

const squash = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}%$.]+/gu, " ").trim();

/** Keeps a quote only when the learner really said it. */
export const realQuote = (quote: string, said: string) => { const q = squash(quote); return q.length > 3 && squash(said).includes(q); };

export const Draft = z.object({
  on_topic: z.boolean().describe("false if the topic has nothing to do with money, markets, business, economics or the maths behind them"),
  title: z.string().describe("2 to 5 words"),
  teach: z.array(z.object({ title: z.string().describe("up to 6 words"), big: z.string().describe("a formula, number or phrase of up to 18 characters"), body: z.string().describe("2 or 3 sentences, under 50 words") })).describe("exactly 2 cards"),
  questions: z.array(z.object({
    kind: z.enum(["choice", "truefalse", "number"]),
    q: z.string().describe("fully self-contained, under 40 words. For truefalse, a statement to judge"),
    options: z.array(z.string()).describe("choice: exactly 4 distinct options. Otherwise empty"),
    correct_option: z.number().int().describe("choice: index of the correct option. truefalse: 1 if true, 0 if false. number: 0"),
    correct_number: z.number().describe("number: the answer. Otherwise 0"),
    unit: z.string().describe("number: $, %, years or similar. Otherwise empty"),
    why: z.string().describe("why it's right, under 35 words, showing the arithmetic for number questions"),
  })).describe("exactly 7, easier first, using at least two kinds"),
});
export type Question = z.infer<typeof Draft>["questions"][number];

export const Solved = z.object({
  answers: z.array(z.object({
    id: z.number().int(),
    option: z.number().int().describe("choice: index. truefalse: 1 or 0. number: 0"),
    number: z.number().describe("number: your answer. Otherwise 0"),
    flawed: z.boolean().describe("true if it's ambiguous, has two defensible answers, lacks information or states something false"),
  })),
});

export function wellFormed(q: Question) {
  if (!q.q.trim() || !q.why.trim()) return false;
  if (q.kind === "choice") return q.options.length === 4 && new Set(q.options.map(squash)).size === 4 && !!q.options[q.correct_option];
  if (q.kind === "truefalse") return q.correct_option === 0 || q.correct_option === 1;
  // The keypad has no minus key and takes nine characters.
  return Number.isFinite(q.correct_number) && q.correct_number >= 0 && String(+q.correct_number.toFixed(2)).length <= 9;
}

/** A question survives only if someone who never saw the answer key lands on the same answer. */
export function agrees(q: Question, a?: z.infer<typeof Solved>["answers"][number]) {
  if (!a || a.flawed) return false;
  if (q.kind !== "number") return a.option === q.correct_option;
  return Math.abs(a.number - q.correct_number) <= Math.max(0.01, Math.abs(q.correct_number) * 0.005);
}

export function toExercise(q: Question, rand = Math.random): Exercise {
  if (q.kind === "truefalse") return { t: "swipe", card: q.q, l: "False", r: "True", a: q.correct_option ? "r" : "l", why: q.why };
  if (q.kind === "number") {
    const a = +q.correct_number.toFixed(2), unit = q.unit.trim();
    return { t: "num", q: q.q, a, tol: Math.max(0.01, Math.abs(a) * 0.01), ...(/^[$€£₹]$/.test(unit) ? { pre: unit } : unit ? { post: unit.slice(0, 10) } : {}), why: q.why };
  }
  // Models tend to put the right answer in a favourite slot, so shuffle here.
  const opts = q.options.map((o, i) => ({ o, i, r: rand() })).sort((a, b) => a.r - b.r);
  return { t: "pick", q: q.q, opts: opts.map((x) => x.o), a: opts.findIndex((x) => x.i === q.correct_option), why: q.why };
}

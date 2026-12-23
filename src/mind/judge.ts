import { ideasIn, type Idea } from "../tracks";
import WAYS from "./ways.json";
import MORE from "./ways2.json";

/** Reads an explanation and says whether it holds up. The model does the reading. A few plain rules catch what a model shouldn't have to. */
export type Call = "right" | "vague" | "mixed" | "copied" | "unsure";
export interface Judged { call: Call; /** The idea they actually described, when it was a different one. */ twin?: Idea; /** How strongly the model backs the call, 0 to 1. */ p: number; }

const STOP = new Set("a an the of to in for and or is it its by on at your you that this from be as are was were with when if than then so but they their them there one i my me we our how what which who will would can could do does did not no im its thats youre theyre dont just like basically um so well ok think mean means called".split(" "));
const words = (s: string) => s.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9%.\s-]/g, " ").split(/\s+/).map((w) => w.replace(/^[.-]+|[.-]+$/g, "")).filter(Boolean);
const heavy = (s: string) => words(s).filter((w) => !STOP.has(w));

/** Four right ways to explain an idea, in ordinary words. */
export const waysTo = (i: Idea): string[] => (WAYS as Record<string, string[]>)[i.id] ?? (MORE as Record<string, string[]>)[i.id] ?? [];

/** What can be settled without a model: nothing said, only the name repeated, or the book's words handed back. */
export function plainly(idea: Idea, said: string, peeked: boolean): Call | null {
  const all = words(said), own = heavy(said).filter((w) => !words(idea.term).includes(w));
  if (all.length < 2 && !/\d/.test(said)) return "vague";
  if (!own.length) return "vague";
  if (peeked) {
    const book = new Set(heavy(idea.meaning)), same = own.filter((w) => book.has(w)).length;
    if (book.size >= 3 && same / book.size >= 0.8 && own.length <= book.size + 2) return "copied";
  }
  return null;
}

/** How sure the model must be to accept an answer. Turning away someone who is right hurts more than letting a shaky answer through, so it's below half. `training/score.py` shows what each cut costs. */
export const ACCEPT = 0.3;
/** Picks the call from the model's scores for this idea and for its neighbours in the same skill. Each row is [right, vague, mixed]. */
export function decide(idea: Idea, own: number[], others: { idea: Idea; p: number[] }[]): Judged {
  const [right, vague, mixed] = own, best = [...others].sort((a, b) => b.p[0] - a.p[0])[0];
  if (right >= ACCEPT) return { call: "right", p: right };
  // It doesn't fit this idea, and it does fit a neighbour.
  if (best && best.p[0] > 0.7) return { call: "mixed", twin: best.idea, p: best.p[0] };
  return vague > mixed ? { call: "vague", p: vague } : { call: "mixed", p: mixed };
}

let worker: Worker | null = null, count = 0;
const waiting = new Map<number, { ok: (p: number[][]) => void; no: (e: Error) => void }>();
function score(a: string[], b: string[]): Promise<number[][]> {
  if (!worker) {
    worker = new Worker(new URL("./judge.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }: MessageEvent<{ n: number; p?: number[][]; error?: string }>) => { const w = waiting.get(data.n); waiting.delete(data.n); if (data.p) w?.ok(data.p); else { console.warn("judge", data.error); w?.no(new Error("The judge didn't load.")); } };
    worker.onerror = () => { worker = null; for (const w of waiting.values()) w.no(new Error("The judge didn't load.")); waiting.clear(); };
  }
  const n = ++count;
  return new Promise((ok, no) => { waiting.set(n, { ok, no }); worker!.postMessage({ n, a, b }); });
}
/** Loads the model ahead of time. */
export const warmJudge = () => score([], []).then(() => true).catch(() => false);
/** The definition, then two other right ways to say it. The model was trained on pairs written exactly like this. */
export const premise = (i: Idea, ways: string[]) => `${i.term}: ${i.meaning}.${ways.filter(Boolean).map((w) => ` Or: ${w}.`).join("")}`;
/** What the model reads for one answer: the idea against two different pairs of references, then every neighbour in the skill. */
export function lineUp(idea: Idea) {
  const near = ideasIn(idea.skillId).filter((i) => i.id !== idea.id), [a, b, c, d] = waysTo(idea);
  return { near, read: [premise(idea, [a, c]), premise(idea, [b, d]), ...near.map((i) => premise(i, [waysTo(i)[0], waysTo(i)[2]]))] };
}
export const conclude = (idea: Idea, near: Idea[], p: number[][]) => decide(idea, p[0].map((v, k) => (v + p[1][k]) / 2), near.map((i, k) => ({ idea: i, p: p[k + 2] })));

export async function judge(idea: Idea, said: string, peeked = false): Promise<Judged> {
  const text = said.trim().replace(/\s+/g, " "), quick = plainly(idea, text, peeked);
  if (quick) return { call: quick, p: 1 };
  try {
    const { near, read } = lineUp(idea);
    return conclude(idea, near, await score(read, Array(read.length).fill(text)));
  } catch { return { call: "unsure", p: 0 }; }
}

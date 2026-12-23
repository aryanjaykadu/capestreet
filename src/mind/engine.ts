import { Rating, State, createEmptyCard, fsrs, type Card, type Grade } from "ts-fsrs";

/** The memory engine. It tracks how well each skill is sticking and how well someone judges their own answers.
    Scheduling is FSRS, the open-source algorithm behind Anki, with its published default weights. */

const DAY = 86_400_000;
const f = fsrs({ request_retention: 0.9, enable_short_term: false, enable_fuzz: false, maximum_interval: 365 });

/** One memory: how long it lasts (s, in days), how hard it is (d, 1 to 10), and when it was last tested. */
export interface Mem { s: number; d: number; last: number; due: number; n: number; lapses: number; }
export type Mems = Record<string, Mem>;

/** How sure someone said they were. */
export type Sure = 0 | 1 | 2;
export const SURE = [
  { id: 0 as Sure, label: "Guessing", said: 0.35 },
  { id: 1 as Sure, label: "Fairly sure", said: 0.7 },
  { id: 2 as Sure, label: "Certain", said: 0.95 },
];
export interface Gut { s: Sure; ok: 0 | 1; at: number; }

/** One answered question. `key` is the skill it tests, like "options.greeks". */
export interface Answered { key: string; right: boolean; sure?: Sure; }

const toCard = (m: Mem): Card => ({
  ...createEmptyCard(new Date(m.last)), stability: m.s, difficulty: m.d, due: new Date(m.due), last_review: new Date(m.last),
  reps: m.n, lapses: m.lapses, state: State.Review, scheduled_days: Math.max(0, Math.round((m.due - m.last) / DAY)),
});

/** Turns one sitting's answers about a skill into a grade. A lucky guess never counts as knowing it. */
export function gradeOf(answers: Pick<Answered, "right" | "sure">[]): Grade {
  if (!answers.length) return Rating.Good;
  const wrong = answers.filter((a) => !a.right).length / answers.length;
  if (wrong >= 0.4) return Rating.Again;
  const mean = answers.reduce((n, a) => n + (!a.right ? 1 : a.sure === 0 ? 2 : a.sure === 2 ? 4 : 3), 0) / answers.length;
  if (wrong > 0 || mean < 2.6) return Rating.Hard;
  return mean >= 3.7 ? Rating.Easy : Rating.Good;
}

export function remember(m: Mem | undefined, grade: Grade, now: number): Mem {
  const c = f.next(m ? toCard(m) : createEmptyCard(new Date(now)), new Date(now), grade).card;
  return { s: +c.stability.toFixed(3), d: +c.difficulty.toFixed(3), last: now, due: +c.due, n: c.reps, lapses: c.lapses };
}

/** The chance someone could still answer a question on this right now, 0 to 1. */
export const recall = (m: Mem, now: number) => (now <= m.last ? 1 : f.get_retrievability(toCard(m), new Date(now), false) as number);

/** Skills that are ready for a review, most forgotten first. */
export const dueNow = (mems: Mems, now: number) => Object.entries(mems).filter(([, m]) => m.due <= now).sort((a, b) => recall(a[1], now) - recall(b[1], now)).map(([k]) => k);

/** Average recall over the coming days: if nothing is reviewed, and if every review is done when it's due. */
export function forecast(mems: Mems, now: number, days = 30): { left: number[]; kept: number[] } {
  const all = Object.values(mems);
  if (!all.length) return { left: [], kept: [] };
  const at = (d: number) => now + d * DAY, mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const left = Array.from({ length: days + 1 }, (_, d) => mean(all.map((m) => recall(m, at(d)))));
  const live = all.map((m) => ({ ...m }));
  const kept = Array.from({ length: days + 1 }, (_, d) => {
    live.forEach((m, i) => { if (m.due <= at(d)) live[i] = remember(m, Rating.Good, at(d)); });
    return mean(live.map((m) => recall(m, at(d))));
  });
  return { left, kept };
}

/** What someone said against what happened. */
/** Old habits shouldn't count against you for ever, so only your latest answers are read. */
export const RECENT = 150;
export function calibration(all: Gut[]) {
  const log = all.slice(-RECENT);
  const rows = SURE.map(({ id, label, said }) => { const xs = log.filter((g) => g.s === id), right = xs.filter((g) => g.ok).length; return { id, label, said, n: xs.length, right, got: xs.length ? right / xs.length : null }; });
  const n = log.length;
  /** Above zero means overconfident. */
  const lean = n ? log.reduce((t, g) => t + SURE[g.s].said - g.ok, 0) / n : 0;
  /** 100 means your confidence matched your results. Small samples are pulled toward the middle. */
  const gap = n ? rows.reduce((t, r) => t + r.n * Math.abs(r.said - (r.right + r.said * 2) / (r.n + 2)), 0) / n : 0;
  return { rows, n, lean, score: n >= 10 ? Math.round(100 * (1 - Math.min(1, gap * 1.6))) : null };
}

/** Plain words for the gap between feeling and fact. */
export function verdict(c: ReturnType<typeof calibration>): { title: string; line: string } {
  if (c.n < 10) return { title: "Still learning your tells", line: `Answer ${10 - c.n} more ${10 - c.n === 1 ? "question" : "questions"} with a confidence button and your read shows up here.` };
  const sure = c.rows[2], guess = c.rows[0];
  if (sure.n >= 4 && sure.got! < 0.8) return { title: "You trust yourself too much", line: `You said certain ${sure.n} times and were wrong ${sure.n - sure.right} of them. On a trading floor, those are the expensive ones.` };
  if (guess.n >= 4 && guess.got! > 0.65) return { title: "You know more than you think", line: `Your guesses are right ${Math.round(guess.got! * 100)}% of the time. That isn't guessing.` };
  if (c.lean > 0.12) return { title: "A little too sure", line: "You're right less often than you feel. Slow down on the ones that seem obvious." };
  if (c.lean < -0.12) return { title: "Too humble", line: "You're right more often than you say. Back yourself a bit more." };
  return { title: "Well calibrated", line: "When you say you're sure, you usually are. That's the whole skill." };
}

/** How far feeling and fact are apart, in points out of 100. Zero is a perfect match. */
const off = (log: Gut[]) => 100 * SURE.reduce((t, { id, said }) => { let n = 0, right = 0; for (const g of log) if (g.s === id) { n++; right += g.ok; } return t + (n ? (n / log.length) * Math.abs(said - right / n) : 0); }, 0);
const SPAN = 50;
/** Your first 50 answers against your latest 50. It only says you changed when the difference is bigger than luck would explain. */
export function growth(log: Gut[]) {
  if (log.length < SPAN * 2) return { left: SPAN * 2 - log.length } as const;
  const a = log.slice(0, SPAN), b = log.slice(-SPAN), then = off(a), now = off(b);
  // Mix the two groups together, deal them out again, and see how often chance alone makes a gap this big.
  const all = [...a, ...b]; let seed = 20260, wins = 0;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  for (let k = 0; k < 400; k++) {
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    if (Math.abs(off(all.slice(0, SPAN)) - off(all.slice(SPAN))) >= Math.abs(then - now)) wins++;
  }
  return { left: 0, then: Math.round(then), now: Math.round(now), change: wins / 400 > 0.1 ? "same" : now < then ? "closer" : "further" } as const;
}
export const GROWTH = {
  closer: "You judge yourself better than when you started.",
  same: "No clear change yet. The difference is small enough to be luck.",
  further: "You're further off than when you started. Take a breath before you tap Certain.",
};

/** "tomorrow", "in 5 days", "in 3 weeks". */
export function whenIs(at: number, now: number) {
  const d = Math.max(0, Math.round((at - now) / DAY));
  return d === 0 ? "today" : d === 1 ? "tomorrow" : d < 14 ? `in ${d} days` : d < 60 ? `in ${Math.round(d / 7)} weeks` : `in ${Math.round(d / 30)} months`;
}

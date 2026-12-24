import { rng, type Rng } from "../tracks/kit";
import { fiveOf, scores } from "./five";
import { build, saying } from "./ops";
import { Oops } from "./lang";
import type { Panel } from "./market";

/** Alpha of the day. The date makes the puzzle, so everyone gets the same one. */
export type Kind = "which" | "finish" | "read" | "top" | "broken";
export interface Puzzle { day: string; kind: Kind; name: string; ask: string; /** A line to look at, or the start of one to finish. */ code: string; /** Whether the choices are code or words. */ as: "code" | "words"; opts: string[]; /** Which choice is right, or -1 when the answer is typed. */ a: number; /** The line behind the answer. */ answer: string; why: string; /** The companies and columns to show. */ panel?: Panel; cols: [string, string][]; }
interface Idea { code: string; say: string; /** Lines that look close and do something else. */ near: string[]; }

const NEW = (n: number, m: number): Idea[] => [
  { code: `rank(-ts_mean(returns, ${n}))`, say: `Line companies up from 0 to 1, with the worst average move over ${n} days on top.`, near: [`rank(ts_mean(returns, ${n}))`, `rank(-ts_std(returns, ${n}))`, `rank(-ts_mean(volume, ${n}))`] },
  { code: `close / ts_mean(close, ${n})`, say: `Today's last price divided by its ${n}-day average.`, near: [`ts_mean(close, ${n}) / close`, `close - ts_mean(close, ${n})`, `close / delay(close, ${n})`] },
  { code: `close - delay(close, ${n})`, say: `How much the last price has changed since ${n} days ago.`, near: [`delay(close, ${n}) - close`, `close - ts_mean(close, ${n})`, `open - delay(open, ${n})`] },
  { code: `if_else(volume > ts_mean(volume, ${n}), returns, 0)`, say: `Today's move when volume is above its ${n}-day average, and 0 otherwise.`, near: [`if_else(volume < ts_mean(volume, ${n}), returns, 0)`, `if_else(volume > ts_mean(volume, ${n}), 0, returns)`, `if_else(volume > delay(volume, ${n}), returns, 0)`] },
  { code: `ts_max(high, ${n}) - close`, say: `How far today's last price is below the highest price of the last ${n} days.`, near: [`close - ts_min(low, ${n})`, `ts_max(high, ${n}) - open`, `high - ts_max(close, ${n})`] },
  { code: `rank(volume / ts_mean(volume, ${n}))`, say: `Line companies up by today's volume against its ${n}-day average, busiest on 1.`, near: [`rank(ts_mean(volume, ${n}) / volume)`, `rank(volume) / ts_mean(volume, ${n})`, `rank(volume / delay(volume, ${n}))`] },
  { code: `rank(-ts_std(returns, ${m}))`, say: `Line companies up with the calmest daily moves over ${m} days on 1.`, near: [`rank(ts_std(returns, ${m}))`, `rank(-ts_mean(returns, ${m}))`, `-ts_std(returns, ${m})`] },
  { code: `rank(delay(close, ${n}) / delay(close, ${m}))`, say: `Line companies up by how far the price climbed from ${m} days ago to ${n} days ago.`, near: [`rank(delay(close, ${m}) / delay(close, ${n}))`, `rank(close / delay(close, ${m}))`, `rank(delay(close, ${n}) / delay(close, ${m + 30}))`] },
  { code: `ts_count(returns > 0, ${n})`, say: `How many of the last ${n} days the price went up.`, near: [`ts_count(returns < 0, ${n})`, `ts_sum(returns, ${n})`, `ts_count(volume > 0, ${n})`] },
  { code: "rank(value) + rank(profit)", say: "The cheapness line-up plus the profit line-up.", near: ["rank(value + profit)", "rank(value) - rank(profit)", "value + profit"] },
  { code: "sector_neutral(rank(value))", say: "The cheapness line-up, minus the average of each company's own sector.", near: ["rank(value)", "sector_rank(value)", "sector_neutral(value)"] },
  { code: "(open - close) / open", say: "How far the price fell during the day, as a share of the first price.", near: ["(close - open) / open", "(open - close) / close", "open - close"] },
  { code: `decay(rank(-returns), ${n})`, say: `Line up today's fallers with the biggest on 1, then smooth it over ${n} days.`, near: [`decay(rank(returns), ${n})`, `delay(rank(-returns), ${n})`, `rank(decay(-returns, ${n}))`] },
];
const ideas = (r: Rng) => NEW(r.of([5, 10, 20]), r.of([60, 120]));

/* Small enough to work out in your head from the table. */
const HEAD: [code: string, cols: [string, string][], tip: string][] = [
  ["close - open", [["First", "open"], ["Last", "close"]], "Take the first price from the last one."],
  ["open - close", [["First", "open"], ["Last", "close"]], "The biggest faller wins this one."],
  ["high - low", [["Highest", "high"], ["Lowest", "low"]], "The widest day wins."],
  ["if_else(close > open, value, 0)", [["First", "open"], ["Last", "close"], ["Cheapness", "value"]], "First cross out everyone who fell. Then find the cheapest."],
  ["if_else(close < open, volume, 0)", [["First", "open"], ["Last", "close"], ["Shares traded", "volume"]], "Only the ones that fell count. Then the busiest."],
  ["-close", [["Last", "close"]], "The minus turns the lowest price into the highest score."],
  ["rank(value) + rank(profit)", [["Cheapness", "value"], ["Profit", "profit"]], "Give each company a place in both queues, 0 for last and 1 for first. Then add them."],
];
/* The right line, and the slip to put in it. */
const SLIPS: [good: string, bad: string][] = [["rank(-returns)", "rank(-returns"], ["ts_mean(close, 5)", "ts_mean(close 5)"], ["close - open", "close open"], ["delay(close, 5)", "delay(close)"], ["rank(volume)", "rank(volum e)"], ["high / low", "high / / low"], ["ts_max(high, 20)", "ts_max(20, high)"], ["if_else(close > open, 1, 0)", "if_else(close > open, 1)"], ["zscore(value)", "zscore(valeu)"], ["ts_std(returns, 20)", "ts_std(returns, close)"], ["(high - low) / close", "(high - low / close"], ["decay(value, 5)", "decay(value, 5, 3)"], ["rank(profit)", "rank profit"]];
const KINDS: Kind[] = ["which", "top", "finish", "broken", "read"];
const NUMBER = (day: string) => { const n = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000); return Number.isFinite(n) ? n : 0; };

export function puzzleOf(day: string): Puzzle {
  const r = rng(`alpha-day-${day}`), kind = KINDS[((NUMBER(day) % 5) + 5) % 5], pick = (right: string, wrong: string[]) => { const opts = r.mix([right, ...wrong]); return { opts, a: opts.indexOf(right) }; };
  if (kind === "top") {
    const [code, cols, tip] = r.of(HEAD); for (let i = 0; ; i++) { const panel = fiveOf(`${day}/${i}`), s = scores(code, panel)!, best = Math.max(...s), a = s.indexOf(best); if (s.filter((x) => x === best).length === 1) return { day, kind, name: "Be the computer", ask: "Which company gets the highest score from this line?", code, as: "words", opts: panel.names, a, answer: code, why: tip, panel, cols }; }
  }
  if (kind === "broken") { const [x, y, z] = r.mix(SLIPS), bad = x[1]; let why = ""; try { build(bad); } catch (e) { if (e instanceof Oops) why = `${e.message}.`; } return { day, kind, name: "Spot the slip", ask: "Two of these lines run. Which one doesn't?", code: "", as: "code", ...pick(bad, [y[0], z[0]]), answer: x[0], why, cols: [] }; }
  const all = r.mix(ideas(r)), it = all[0]; if (kind === "read") return { day, kind, name: "Read the code", ask: "What does this line do?", code: it.code, as: "words", ...pick(it.say, [all[1].say, all[2].say]), answer: it.code, why: `In plain words: ${saying(build(it.code).tree)}.`, cols: [] };
  if (kind === "which") return { day, kind, name: "Which line says it?", ask: it.say, code: "", as: "code", ...pick(it.code, r.mix(it.near).slice(0, 2)), answer: it.code, why: `In plain words: ${saying(build(it.code).tree)}.`, cols: [] };
  // Keeps the first piece, so there's always something real left to write.
  const cut = [...it.code.matchAll(/\w+\(?|[-+*/<>(]/g)].map((m) => m.index + m[0].length), at = cut[Math.min(1, Math.floor(cut.length / 3))]; return { day, kind, name: "Finish the line", ask: it.say, code: it.code.slice(0, at), as: "code", opts: [], a: -1, answer: it.code, why: `In plain words: ${saying(build(it.code).tree)}.`, cols: [] };
}
/** An older puzzle to play for fun, chosen by a number. */
export const dayBefore = (today: string, back: number) => new Date(NUMBER(today) * 86_400_000 - Math.max(1, Math.round(back)) * 86_400_000).toISOString().slice(0, 10);

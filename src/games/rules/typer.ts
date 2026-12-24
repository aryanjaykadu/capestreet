import type { Rng } from "../../tracks/kit";
import { clamp } from "../logic";

/** The rules of Alpha typer: real signals cut into pieces, and when each piece falls. */
export type Kind = "rose" | "fell" | "roseweek" | "fellweek" | "climb" | "cheap" | "solid" | "small" | "calm" | "busy" | "above" | "both" | "fellbusy" | "three" | "highbusy";
/** Who a signal likes, who it bets against, and a tiny picture of each (heights from 0 to 1). */
const UP = [0.2, 0.3, 0.26, 0.5, 0.62, 0.9], DOWN = [0.9, 0.78, 0.82, 0.55, 0.4, 0.12], POPS = [0.5, 0.46, 0.52, 0.48, 0.5, 0.95], DROPS = [0.5, 0.54, 0.48, 0.52, 0.5, 0.08], FLAT = [0.48, 0.52, 0.49, 0.52, 0.48, 0.51], WILD = [0.5, 0.95, 0.12, 0.88, 0.1, 0.7];
export const KINDS: Record<Kind, { buys: string; sells: string; a: number[]; b: number[]; bars?: boolean }> = {
  rose: { buys: "Rose today", sells: "Fell today", a: POPS, b: DROPS }, fell: { buys: "Fell today", sells: "Rose today", a: DROPS, b: POPS }, roseweek: { buys: "Rose this week", sells: "Fell this week", a: UP, b: DOWN }, fellweek: { buys: "Fell this week", sells: "Rose this week", a: DOWN, b: UP },
  climb: { buys: "Climbed for months", sells: "Sank for months", a: UP, b: DOWN }, above: { buys: "Above its month's average", sells: "Below its month's average", a: UP, b: DOWN }, calm: { buys: "Calm lately", sells: "Jumpy lately", a: FLAT, b: WILD },
  cheap: { buys: "Cheap for what it owns", sells: "Pricey for what it owns", a: [0.9, 0.35], b: [0.35, 0.9], bars: true }, solid: { buys: "Earns a lot for owners", sells: "Earns little for owners", a: [0.4, 0.95], b: [0.4, 0.12], bars: true }, small: { buys: "Small companies", sells: "Giant companies", a: [0.22], b: [0.98], bars: true },
  busy: { buys: "Busier than usual", sells: "Quieter than usual", a: [0.4, 0.42, 0.38, 0.95], b: [0.6, 0.62, 0.58, 0.14], bars: true }, both: { buys: "Cheap and profitable", sells: "Pricey and unprofitable", a: [0.85, 0.9], b: [0.2, 0.15], bars: true },
  fellbusy: { buys: "Fell on a busy day", sells: "Rose on a busy day", a: DROPS, b: POPS }, three: { buys: "Cheap, profitable and down this week", sells: "The opposite of all three", a: DOWN, b: UP }, highbusy: { buys: "Near its high, and busy", sells: "Near its low, and quiet", a: UP, b: DOWN },
};
export interface Signal { parts: string[]; kind: Kind; say: string; tier: 1 | 2 | 3 | 4; }
const S = (tier: Signal["tier"], kind: Kind, cut: string, say: string): Signal => ({ tier, kind, parts: cut.split("|"), say });
export const SIGNALS: Signal[] = [
  S(1, "rose", "rank(|returns|)", "Lines companies up by how much they rose today. Today's biggest risers score highest."),
  S(1, "fell", "rank(|-returns|)", "One minus sign flips the whole idea. Now today's biggest fallers score highest."),
  S(1, "cheap", "rank(|value|)", "Gives the best score to companies that are cheap for what they own."),
  S(1, "solid", "rank(|profit|)", "Gives the best score to companies that earn the most for their owners."),
  S(1, "small", "rank(|-cap|)", "Cap is what a whole company is worth. The minus puts the smallest ones on top."),
  S(1, "roseweek", "delta(|close|, 5)", "How far the price moved in five trading days, which is one week."),
  S(2, "fellweek", "rank(|-ts_mean(|returns|, 5|))", "Averages five days, then flips it. Shares that slid all week come out on top."),
  S(2, "calm", "-ts_std(|returns|, 20)", "ts_std measures how jumpy a share has been. The minus makes the calm ones score highest."),
  S(2, "busy", "ts_rank(|volume|, 20)", "Compares today's trading with the last 20 days. Unusually busy shares score highest."),
  S(2, "climb", "rank(|close / |delay(|close, 120|))", "Today's price against the price 120 trading days ago. Shares that climbed for months score highest."),
  S(2, "fell", "decay(|rank(|-returns|)|, 4)", "Buys fallers, but blends in the last four days. It changes its mind slowly, so it trades less."),
  S(2, "cheap", "sector_neutral(|rank(|value|))", "Looks for the cheapest bank among banks and the cheapest shop among shops."),
  S(3, "both", "rank(|value)| + |rank(|profit)", "Two ideas added together: cheap companies that also earn well."),
  S(3, "climb", "rank(|delay(close, 20)| / |delay(close, 120)|)", "Finds shares that climbed for months, and skips the latest month on purpose."),
  S(3, "busy", "rank(|volume| / |ts_mean(volume, 20)|)", "Today's trading against its own 20-day average. Sudden crowds score highest."),
  S(3, "above", "rank(|close| / |ts_mean(|close, 20|))", "The price against its own 20-day average. Shares above it score highest."),
  S(3, "fellweek", "decay(|rank(|-ts_mean(|returns, 5|))|, 4)", "Buys last week's losers, and smooths the choice over four days so it trades less."),
  S(3, "both", "zscore(|value)| + |zscore(|profit)", "Scores how unusually cheap and how unusually profitable each company is, then adds them."),
  S(4, "both", "sector_neutral(|rank(value)| + |rank(profit)|)", "Cheap plus profitable, each compared only with its own sector."),
  S(4, "fellbusy", "if_else(|volume > |ts_mean(volume, 20)|, rank(-returns)|, 0.5)", "Only acts on busy days. If trading is heavy it buys fallers, and if not it gives everyone the same score."),
  S(4, "fellweek", "sector_neutral(|decay(|rank(-ts_mean(|returns, 5|))|, 4))", "Last week's losers, chosen slowly, and compared only with their own sector."),
  S(4, "three", "rank(value)| + |rank(profit)| + |rank(-ts_mean(|returns, 5|))", "Three ideas in one score: cheap, profitable, and down this week."),
  S(4, "highbusy", "ts_rank(|close, 60)| * |ts_rank(|volume, 20)", "Near its 60-day high and busier than usual. Multiplying means both must be true to score well."),
];
export const sourceOf = (s: Signal) => s.parts.join("");
/** What each piece means, in a few words. */
export const MEANS: Record<string, string> = {
  "rank(": "line them all up", "zscore(": "how unusual is it", "sector_neutral(": "against its own sector", "decay(": "change slowly", "delta(": "how much it changed", "delay(": "the value from before", "ts_mean(": "average of recent days", "-ts_mean(": "recent average, flipped", "rank(-ts_mean(": "rank the flipped average", "-ts_std(": "calm, not jumpy", "ts_rank(": "against its own past", "if_else(": "choose between two",
  returns: "today's change", "-returns": "today's change, flipped", value: "how cheap it is", "value)": "how cheap it is", profit: "how well it earns", "profit)": "how well it earns", "-cap": "size, flipped", close: "the day's last price", volume: "shares traded", "close /": "last price, divided by", "volume >": "is trading above",
  "returns, 5": "today's change, 5 days", "close, 20": "last price, 20 days", "close, 120": "last price, 120 days", "close, 60)": "last price, 60 days", "volume, 20)": "shares traded, 20 days", "delay(close, 20)": "the price a month ago", "delay(close, 120)": "the price six months ago", "ts_mean(volume, 20)": "a normal day's trading", "rank(value)": "line up by cheapness", "rank(profit)": "line up by earnings", ", rank(-returns)": "if yes, buy fallers",
  ")": "close the bracket", "))": "close two brackets", ", 5": "over 5 days", ", 5)": "over 5 days", ", 20)": "over 20 days", ", 4)": "over 4 days", ", 4))": "over 4 days, all closed", ", 0.5)": "if no, stay neutral", "+": "add", "/": "divide by", "*": "multiply by",
};
const SPARE = ["ts_max(", "ts_min(", "volume", "returns", "open", "high", "low", "vwap", "delay(", "zscore(", "value", ", 50)", "abs("];
export const bare = (s: string) => s.replace(/\s/g, "");

/** Longer signals as the levels climb, and never the same one twice in a game. */
export function pickSignals(r: Rng, lv: number, n: number): Signal[] { const t = lv < 3 ? [1] : lv < 8 ? [1, 2] : lv < 14 ? [2, 3] : [3, 4], pool = r.mix(SIGNALS.filter((s) => t.includes(s.tier))), top = t[t.length - 1]; return [...pool.filter((s) => s.tier === top), ...pool.filter((s) => s.tier !== top)].slice(0, n).sort((a, b) => a.parts.length - b.parts.length); }
/** The row of keys for one signal. It stays put for the whole wave, so fingers can learn it. */
export function keysFor(r: Rng, s: Signal, lv: number): string[] { const mine = [...new Set(s.parts.map((p) => p.trim()))], n = Math.max(mine.length, lv < 4 ? 4 : 6); return r.mix([...mine, ...r.mix(SPARE.filter((x) => !mine.includes(x))).slice(0, n - mine.length)]); }

/* ---- Falling ---- */
export interface Piece { text: string; /** When it starts to fall and how long that takes, in seconds. */ at: number; fall: number; x: number; /** Shows only what it means. */ riddle: boolean; state: "" | "got" | "lost"; }
export interface Wave { pieces: Piece[]; t: number; /** The piece being typed, and how much of it is done. */ lock: number; typed: number; wrong: number; typos: number; }
/** Typing speed needed, in letters a second. Level 20 is quick, but people do type like that. */
export const letters = (lv: number) => 1.7 + lv * 0.17;
export function makeWave(r: Rng, s: Signal, lv: number, taps: boolean): Wave {
  let at = 0.2, was = 0.5;
  const pieces = s.parts.map((p): Piece => { const text = p.trim(), slot = taps ? Math.max(0.74, 2.2 - lv * 0.075) : bare(text).length / letters(lv) + 0.35, start = at; at += slot; let x = r.n(); if (Math.abs(x - was) < 0.3) x = (was + 0.35 + r.n() * 0.3) % 1; was = x; return { text, at: start, fall: taps ? Math.max(2.2, 5.2 - lv * 0.15) : slot + Math.max(1.5, 3.2 - lv * 0.085), x, riddle: lv > 3 && text.length > 2 && r.n() < 0.18 + lv * 0.02, state: "" }; });
  return { pieces, t: 0, lock: -1, typed: 0, wrong: 0, typos: 0 };
}
export const depth = (w: Wave, i: number) => (w.t - w.pieces[i].at) / w.pieces[i].fall;
export const falling = (w: Wave) => w.pieces.flatMap((p, i) => (!p.state && w.t >= p.at ? [i] : [])).sort((a, b) => depth(w, b) - depth(w, a));
export const ended = (w: Wave) => w.pieces.every((p) => p.state);
/** Moves time on and says which pieces hit the ground. An empty sky brings the next piece at once. */
export function advance(w: Wave, dt: number): number[] {
  w.t += dt; const lost = falling(w).filter((i) => depth(w, i) >= 1); for (const i of lost) { w.pieces[i].state = "lost"; if (w.lock === i) { w.lock = -1; w.typed = 0; } }
  if (!falling(w).length) { const next = w.pieces.find((p) => !p.state); if (next) w.t = Math.max(w.t, next.at); } return lost;
}
const take = (w: Wave, i: number) => { w.pieces[i].state = "got"; if (w.lock === i || w.lock < 0) { w.lock = -1; w.typed = 0; } return i; };
/** Taps a key: catches the lowest piece that says the same, or −1. */
export function press(w: Wave, key: string): number { const i = falling(w).find((k) => w.pieces[k].text === key); if (i === undefined) { w.wrong++; return -1; } return take(w, i); }
/** Types one letter. Spaces are optional everywhere. */
export function type(w: Wave, ch: string): { ok: boolean; got: number } {
  const c = ch.toLowerCase(); if (w.lock < 0) { const i = falling(w).find((k) => bare(w.pieces[k].text)[0] === c); if (i === undefined) { if (falling(w).length) w.typos++; return { ok: false, got: -1 }; } w.lock = i; w.typed = 0; }
  const goal = bare(w.pieces[w.lock].text); if (goal[w.typed] !== c) { w.typos++; return { ok: false, got: -1 }; } w.typed++; if (w.typed < goal.length) return { ok: true, got: -1 }; return { ok: true, got: take(w, w.lock) };
}
export const drop = (w: Wave) => { w.lock = -1; w.typed = 0; };
export const typerScore = (all: Wave[]) => { const p = all.flatMap((w) => w.pieces); return clamp((p.filter((x) => x.state === "got").length - all.reduce((n, w) => n + w.wrong * 0.5 + w.typos * 0.1, 0)) / Math.max(1, p.length)); };

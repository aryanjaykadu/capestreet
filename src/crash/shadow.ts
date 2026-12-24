import { KEYS, LOT, ME, PURSE, WORTH, decide, rumours, settle, trade, type Habit, type Market, type Tick, type Trader } from "./market";

/** One thing you did: the tick it happened in, coins spent (or taken out, as a minus), and the price you got. */
export interface Deal { k: number; v: number; p: number; }
export const PLAIN: Habit = { chase: 50, hold: 45, panic: 55, herd: 50, quick: 40 };
const pc = (x: number) => Math.min(100, Math.max(0, Math.round(x))), mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
const riseAt = (t: Tick[], k: number) => { const a = t[Math.max(0, k - 6)].price; return (t[k].price - a) / a; };

/** What one round says about you. Things you didn't get to show are left out. */
export function readRound(ticks: Tick[], deals: Deal[]): Partial<Habit> {
  const out: Partial<Habit> = {}, buys = deals.filter((d) => d.v > 0 && ticks[d.k]), sells = deals.filter((d) => d.v < 0 && ticks[d.k]);
  if (buys.length) { out.chase = pc(mean(buys.map((d) => 30 + riseAt(ticks, d.k) * 260))); out.quick = pc(100 - buys[0].k * 2.2); }
  const runs = sells.map((d) => { const top = Math.max(...ticks.slice(0, d.k + 1).map((t) => t.price)); return { d, fall: (top - d.p) / top, falling: riseAt(ticks, d.k) < 0 }; }), scared = runs.filter((r) => r.falling && r.fall > 0.04), calm = runs.filter((r) => !scared.includes(r));
  if (scared.length) out.panic = pc(mean(scared.map((r) => 100 - (r.fall - 0.05) / 0.0035)));
  if (calm.length) out.hold = pc(mean(calm.map((r) => (r.d.p / WORTH - 1.18) / 0.026)));
  // Someone still holding at the bell never got scared enough to leave.
  const left = deals.reduce((n, d) => n + d.v / d.p, 0); if (buys.length && left * WORTH > 60 && !scared.length) { out.panic = 8; out.hold ??= 95; }
  const near = deals.filter((d) => ticks[d.k]).map((d) => { const w = ticks.slice(Math.max(0, d.k - 3), d.k + 1), b = w.reduce((n, t) => n + t.buyers, 0), s = w.reduce((n, t) => n + t.sellers, 0); return b + s ? ((d.v > 0 ? b : s) / (b + s)) * 100 : 50; });
  if (near.length) out.herd = pc(mean(near)); return out;
}
/** Your Shadow after one more round. Early rounds change it a lot, later ones less, and it never stops learning. */
export function learn(was: Habit, rounds: number, got: Partial<Habit>): Habit { const w = Math.max(0.18, 1 / (rounds + 1)); return Object.fromEntries(KEYS.map((k) => [k, got[k] === undefined ? was[k] : Math.round(was[k] + (got[k]! - was[k]) * w)])) as unknown as Habit; }

/** Runs your habits through a market that has already happened. It's too small to have moved the price, and it can't see ahead. */
export function shadowRun(m: Market, habit: Habit): { end: number; deals: Deal[]; worth: number[] } {
  const t: Trader = { habit, cash: PURSE, shares: 0 }, deals: Deal[] = [], worth = [PURSE], news = rumours(m.seed);
  for (let k = 0; k < m.ticks.length - 1; k++) {
    const p = m.ticks[k].price, hype = news.some((x) => k + 1 >= x.at && k + 1 < x.at + 9) ? 1 : 0, v = decide({ seed: m.seed, ticks: m.ticks.slice(0, k + 1) }, t, ME, hype);
    if (v) { Object.assign(t, trade(t, v, p)); deals.push({ k, v, p }); } worth.push(t.cash + t.shares * m.ticks[k + 1].price);
  }
  return { end: settle(t), deals, worth };
}
/** The habit that stands out most, in plain words. */
export function nameOf(h: Habit): { title: string; line: string } {
  const all: [number, string, string][] = [[h.chase - 50, "The Chaser", "It buys when the price is already flying."], [h.panic - 55, "The Jumper", "One dip and it's gone."], [h.hold - 55, "The Dreamer", "It always waits for a bit more."], [h.herd - 60, "The Follower", "It does what everyone else is doing."], [h.quick - 60, "The Early Bird", "It's in before anyone has looked."], [40 - h.chase, "The Cool Head", "It doesn't buy just because others do."], [35 - h.panic, "The Rock", "Falls don't scare it. Sometimes they should."]];
  const [top, title, line] = all.reduce((a, b) => (b[0] > a[0] ? b : a)); return top < 8 ? { title: "The Newcomer", line: "It's still working out who you are." } : { title, line };
}
export { LOT };

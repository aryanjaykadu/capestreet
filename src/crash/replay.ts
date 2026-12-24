import { TICK_MS, WORTH, type Tick } from "./market";
import type { Deal } from "./shadow";

/** One moment worth looking at again. `k` is where on the chart it happened. */
export interface Moment { k: number; kind: "good" | "bad" | "note"; title: string; line: string; }
export interface Story { top: number; bottom: number; high: number; low: number; /** Where the fall began. */ turn: number; headline: string; moments: Moment[]; }
const secs = (ticks: number) => { const s = Math.max(1, Math.round((ticks * TICK_MS) / 1000)); return `${s} ${s === 1 ? "second" : "seconds"}`; }, people = (n: number) => `${n} ${n === 1 ? "trader" : "traders"}`;
const sum = (t: Tick[], a: number, b: number, key: "buyers" | "sellers") => t.slice(Math.max(0, a), b).reduce((n, x) => n + x[key], 0);

/** Goes back over a finished round and says what happened to you, using only what really happened. */
export function tell(ticks: Tick[], deals: Deal[], end: number, purse: number): Story {
  let top = 0; ticks.forEach((t, i) => { if (t.price > ticks[top].price) top = i; }); let bottom = top; ticks.forEach((t, i) => { if (i > top && t.price < ticks[bottom].price) bottom = i; });
  const high = ticks[top].price, low = ticks[bottom].price, crashed = low < high * 0.72, moments: Moment[] = [], buys = deals.filter((d) => d.v > 0), sells = deals.filter((d) => d.v < 0);
  let turn = top; if (crashed) { for (let i = top + 1; i <= bottom; i++) if (ticks[i].sellers > ticks[i].buyers + 1) { turn = i; break; } }
  const dear = buys.reduce<Deal | null>((a, d) => (!a || d.p > a.p ? d : a), null), cheap = buys.reduce<Deal | null>((a, d) => (!a || d.p < a.p ? d : a), null), best = sells.reduce<Deal | null>((a, d) => (!a || d.p > a.p ? d : a), null), last = sells.at(-1);
  if (dear && dear.p > WORTH * 1.35) { const n = sum(ticks, dear.k - 4, dear.k + 1, "buyers"); moments.push({ k: dear.k, kind: "bad", title: `You paid ${Math.round(dear.p)} for something worth ${WORTH}`, line: n > 2 ? `${people(n)} had bought in the ${secs(5)} before you. Their buying was the rise you were chasing.` : top - dear.k <= 6 && dear.k <= top ? "That was close to the very top." : "The price was high because people hoped, not because the company grew." }); }
  else if (cheap && cheap.p <= WORTH * 1.12) moments.push({ k: cheap.k, kind: "good", title: `You bought at ${Math.round(cheap.p)}`, line: "Close to what it's really worth, so there was little to lose." });
  if (crashed && best && best.k <= turn + 1 && best.p > high * 0.8) moments.push({ k: best.k, kind: "good", title: `You sold at ${Math.round(best.p)}`, line: best.k < top ? `The top came ${secs(top - best.k)} later, at ${Math.round(high)}. Nobody ever catches it exactly.` : "You were out before most of the crowd." });
  if (crashed && last && last.k > turn + 1) { const ahead = sum(ticks, turn, last.k, "sellers"); if (last.p < high * 0.8) moments.push({ k: last.k, kind: "bad", title: `You sold at ${Math.round(last.p)}, after the fall`, line: `${people(ahead)} got out first.${bottom >= last.k && bottom - last.k <= 9 ? ` You sold ${secs(bottom - last.k)} before the lowest price.` : ""}` }); }
  if (crashed) moments.push({ k: turn, kind: "note", title: "Where it turned", line: `Nothing happened to the company. ${people(sum(ticks, turn, turn + 5, "sellers"))} sold in ${secs(5)}, others saw it, and they sold too.` });
  const left = deals.reduce((n, d) => n + d.v / d.p, 0); if (left * WORTH > 20) { const now = ticks[ticks.length - 1].price; moments.push({ k: ticks.length - 1, kind: now > WORTH * 1.05 ? "bad" : "note", title: "You were still holding at the bell", line: now > WORTH * 1.05 ? `The price said ${Math.round(now)}. Each share paid ${WORTH}, because that's what the company was worth.` : `Each share paid ${WORTH}.` }); }
  if (!deals.length) moments.push({ k: top, kind: "note", title: "You never bought", line: high > WORTH * 1.4 ? "You watched a bubble from the outside. That's a real choice, and often a good one." : "Sitting out costs nothing." });
  moments.sort((a, b) => a.k - b.k); const d = end - purse, headline = !deals.length ? "You stayed out" : d > purse * 0.25 ? "You rode it and got off" : d > 0 ? "You came out ahead" : d === 0 ? "Right back where you started" : d > -purse * 0.2 ? "The crowd got a bit of you" : crashed ? "You were left holding it" : "You paid too much for hope";
  return { top, bottom, high, low, turn, headline, moments: moments.slice(0, 5) };
}

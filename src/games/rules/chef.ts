import type { Rng } from "../../tracks/kit";
import { clamp } from "../logic";

/** The rules of Portfolio kitchen: made-up customers, two made-up years, and simple rules of thumb. A pan holds ten scoops, so one scoop is a tenth of the money. */
export type Food = "shares" | "bonds" | "gold" | "cash";
export type Mix = Record<Food, number>;
export const FOODS: Food[] = ["shares", "bonds", "gold", "cash"], FULL = 10;
/** What each one does in the invented good year and the invented bad one, in percent. */
export const YEAR: Record<Food, { good: number; bad: number }> = { shares: { good: 24, bad: -30 }, bonds: { good: 5, bad: -5 }, gold: { good: 1, bad: 10 }, cash: { good: 3, bad: 3 } };
export const EMPTY: Mix = { shares: 0, bonds: 0, gold: 0, cash: 0 };
export const count = (m: Mix) => FOODS.reduce((n, f) => n + m[f], 0);
export const yearOf = (m: Mix, y: "good" | "bad") => FOODS.reduce((n, f) => n + (m[f] / FULL) * YEAR[f][y], 0);

export interface Order { kind: string; say: string; years: number; /** The fall they can't take, in percent. */ nerve?: number; wants?: "gold" | "cash"; }
const MENU: Record<string, Omit<Order, "kind">[]> = {
  short: [{ say: "I need this money in two years, for my wedding.", years: 2 }, { say: "I start college next year. This pays for it.", years: 1 }, { say: "It's a house deposit. I need it in three years.", years: 3 }, { say: "I'm fixing the roof in two years with this.", years: 2 }],
  middle: [{ say: "I want to open my own bakery in ten years.", years: 10 }, { say: "It's for my kid's college, twelve years from now.", years: 12 }, { say: "I'd like a long trip, nine years from now.", years: 9 }],
  long: [{ say: "I'm 22 and can wait 40 years.", years: 40 }, { say: "I'm 35. It's for when I stop working, in 30 years.", years: 30 }, { say: "I won't touch it for 25 years. Falls don't scare me.", years: 25 }],
  calm: [{ say: "I have 20 years, but I can't sleep if it drops 10%.", years: 20, nerve: 10 }, { say: "It's for 15 years from now. A 12% drop would scare me.", years: 15, nerve: 12 }, { say: "I can wait 30 years, but not a 15% drop.", years: 30, nerve: 15 }, { say: "Ten years. If I lose 8% in one, I'll panic.", years: 10, nerve: 8 }],
  picky: [{ say: "I can wait 25 years. Put a little gold in, please.", years: 25, wants: "gold" }, { say: "Twelve years. Keep two scoops in cash for surprises.", years: 12, wants: "cash" }, { say: "I have 30 years, and I want two scoops of cash ready.", years: 30, wants: "cash" }, { say: "Ten years, and some gold in case things go wrong.", years: 10, wants: "gold" }],
};
/** Every sitting mixes people in a hurry, people with decades, and people with weak nerves. */
export function makeOrders(r: Rng, lv: number, n: number): Order[] {
  const first = r.mix(["short", "long"]), rest = r.mix(lv >= 6 ? ["calm", "picky", "middle"] : ["calm", "middle", "calm"]), kinds = [...first, ...rest], left: Record<string, Omit<Order, "kind">[]> = {}, out: Order[] = [];
  for (let i = 0; i < n; i++) { const kind = kinds[i % kinds.length]; if (!left[kind]?.length) left[kind] = r.mix(MENU[kind]); out.push({ kind, ...left[kind].pop()! }); }
  return out;
}
export const patience = (lv: number, brief: boolean) => Math.max(16, 45 - lv * 1.5) + (brief ? 6 : 0);
/** The fewest and most scoops of shares that suit a wait, as a rule of thumb. Weak nerves lower both. */
export function sharesFor(o: Order): [number, number] { const [a, b] = o.years <= 3 ? [0, 1] : o.years < 8 ? [2, 4] : o.years < 16 ? [4, 7] : [7, 10]; return o.nerve ? [Math.min(a, Math.floor((o.nerve + 1) / 4)), b] : [a, b]; }

export interface Taste { score: number; notes: { ok: boolean; text: string }[]; }
/** How well a mix fits someone. Many mixes can be right, and each scoop too far costs a little. */
export function taste(o: Order, m: Mix): Taste {
  const [lo, hi] = sharesFor(o), notes: Taste["notes"] = [], short = o.years <= 3; let lost = 0;
  const say = (off: number, bad: string, good = "") => { if (off > 0.001) { lost += off; notes.push({ ok: false, text: bad }); } else if (good) notes.push({ ok: true, text: good }); };
  const wait = o.years === 1 ? "one year" : `${o.years} years`;
  if (m.shares > hi) say((m.shares - hi) * (short ? 0.35 : 0.2), short ? `Shares can fall and stay down for years, and they need it in ${wait}.` : `That's a lot of shares for ${wait}.`); else say(Math.max(0, lo - m.shares) * 0.25, `With ${wait} to wait, more shares had time to grow and recover.`, short ? "Few shares, so a bad year can't ruin the plan." : o.nerve ? "Some shares, but not too many for their nerves." : `Shares have ${wait} to get over bad years.`);
  if (o.nerve) { const fall = -yearOf(m, "bad"); say(fall < o.nerve ? 0 : 0.15 + (fall - o.nerve) * 0.07, `Our bad year takes ${fall.toFixed(0)}%. That's more than they can stand.`, `Even our bad year stays inside their ${o.nerve}%.`); }
  if (o.wants === "gold") say(m.gold ? 0 : 0.3, "They asked for some gold.", "They got the gold they asked for."); if (o.wants === "cash") say(Math.max(0, 2 - m.cash) * 0.18, "They asked for two scoops of cash.", "Two scoops of cash are ready for surprises.");
  const gold = short ? 1 : o.wants === "gold" ? 3 : 2; if (m.gold > gold) say((m.gold - gold) * 0.16, "Gold earns nothing by itself, and its price jumps around. A pinch is plenty.");
  const cash = short ? 10 : o.nerve ? 4 : 2; if (m.cash > cash) say((m.cash - cash) * 0.14, `Over ${wait}, rising prices eat into cash.`);
  if (FOODS.some((f) => m[f] === FULL) && !(short && m.cash === FULL)) say(0.12, "All of it in one thing. Even a scoop of something else would help.");
  return { score: clamp(1 - lost), notes: notes.sort((a, b) => +a.ok - +b.ok) };
}
/** Every pan there is. */
export const everyMix = (): Mix[] => { const out: Mix[] = []; for (let a = 0; a <= FULL; a++) for (let b = 0; a + b <= FULL; b++) for (let c = 0; a + b + c <= FULL; c++) out.push({ shares: a, bonds: b, gold: c, cash: FULL - a - b - c }); return out; };

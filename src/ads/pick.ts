import { rng } from "../tracks/kit";
import { KINDS, isLive, type Campaign, type Place, type Where } from "./rules";

/** Everything the choice depends on. No name, no history, nothing learned about anyone. */
export interface Viewer { /** Under 13. */ kid: boolean; member: boolean; /** Said they're 18 or over. */ grown: boolean; day: string; /** Guessed from the device's time zone, or "". */ country: string; /** Times each ad was shown to them today. */ seen: Record<string, number>; hidden: string[]; }

/** Every campaign that may be shown here, to this person, today. */
export const fits = (list: Campaign[], at: Where, v: Viewer) => (v.kid || v.member ? [] : list.filter((c) => c.places.includes(at) && isLive(c, v.day) && (!c.countries.length || c.countries.includes(v.country)) && (v.seen[c.id] ?? 0) < c.perDay && !v.hidden.includes(c.id) && (v.grown || !KINDS[c.category].money)));

/** Picks one, fair by weight: weight 2 comes up twice as often as weight 1. The same seed always gives the same answer. */
export function pick(list: Campaign[], at: Where, v: Viewer, seed: string): Campaign | null {
  const can = fits(list, at, v); let x = rng(seed).n() * can.reduce((n, c) => n + c.weight, 0);
  for (const c of can) if ((x -= c.weight) < 0) return c;
  return can.at(-1) ?? null;
}

export const GOOGLE_A_DAY = 6;
/** Our own "Your company could be here" card takes one day in four. */
export const houseDay = (day: string) => Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000) % 4 === 0;
export type Choice = { kind: "sponsor"; c: Campaign } | { kind: "google" } | { kind: "house" };
/** A sponsor first, then Google if it's switched on, then now and then our own card on Learn. Most of the time, nothing. */
export function decide(list: Campaign[], at: Place, v: Viewer, seed: string, google: boolean): Choice | null {
  if (v.kid || v.member) return null;
  const c = pick(list, at, v, seed); if (c) return { kind: "sponsor", c };
  if (google) return (v.seen.google ?? 0) < GOOGLE_A_DAY ? { kind: "google" } : null;
  return at === "learn" && houseDay(v.day) && !v.hidden.includes("house") && !v.seen.house ? { kind: "house" } : null;
}

export interface Slot { key: number; at: Place; }
const RANK: Record<Place, number> = { learn: 0, arcade: 0, trade: 0, feed: 1, results: 2 };
/** Whose turn it is when a page has several spaces. The one on top wins, then the one that was there first, so there's never more than one ad on screen. */
export const turn = (list: Slot[]) => [...list].sort((a, b) => RANK[b.at] - RANK[a.at] || a.key - b.key)[0]?.key;

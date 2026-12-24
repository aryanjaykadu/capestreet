import { whole } from "./score";

/** Presents between friends. They are checked and counted again on the device that receives them. */
export const CHEERS = ["Nice streak!", "Great work today!", "Come learn with me today", "Catch me if you can!"] as const;
export const AMOUNTS = [5, 10, 20] as const;
/** `n` is the cheddar, or which cheer it is. */
export interface Gift { id: string; kind: "heart" | "cheddar" | "cheer"; n: number; at: number; }
export interface Tally { day: string; by: Record<string, { n: number; cheddar: number }>; hearts: number; }
export interface Parcel { code: string; name: string; g: Gift; }
export interface Outgoing { code: string; g: Gift; /** It has been put on the wire at least once, so it may have arrived. */ tried: boolean; }
export const noTally = (): Tally => ({ day: "", by: {}, hearts: 0 });
export const DAILY = { each: 3, eachCheddar: 20, all: 20, allCheddar: 60, hearts: 3, waiting: 60, remembered: 400 };

export function readGift(v: unknown, now = Date.now()): Gift | null {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : null;
  if (!o || typeof o.id !== "string" || !/^[0-9A-Z]{8,40}$/.test(o.id)) return null;
  const at = whole(o.at, now - 90 * 86_400_000, now);
  if (o.kind === "heart") return { id: o.id, kind: "heart", n: 1, at };
  if (o.kind === "cheddar" && AMOUNTS.includes(o.n as 5)) return { id: o.id, kind: "cheddar", n: o.n as number, at };
  if (o.kind === "cheer" && Number.isInteger(o.n) && CHEERS[o.n as number]) return { id: o.id, kind: "cheer", n: o.n as number, at };
  return null;
}
const cheese = (g: Gift) => (g.kind === "cheddar" ? g.n : 0);
export const todays = (t: Tally, day: string): Tally => (t.day === day ? t : { ...noTally(), day });
/** Room for one more today? `everyone` also checks the limits across all friends, which only the receiving side needs. */
export function fits(tally: Tally, day: string, code: string, g: Gift, everyone = false): boolean {
  const t = todays(tally, day), one = t.by[code] ?? { n: 0, cheddar: 0 }, all = Object.values(t.by);
  if (one.n >= DAILY.each || one.cheddar + cheese(g) > DAILY.eachCheddar) return false;
  return !everyone || (all.reduce((n, x) => n + x.n, 0) < DAILY.all && all.reduce((n, x) => n + x.cheddar, 0) + cheese(g) <= DAILY.allCheddar && (g.kind !== "heart" || t.hearts < DAILY.hearts));
}
export function count(tally: Tally, day: string, code: string, g: Gift): Tally {
  const t = todays(tally, day), one = t.by[code] ?? { n: 0, cheddar: 0 };
  return { day, hearts: t.hearts + (g.kind === "heart" ? 1 : 0), by: { ...t.by, [code]: { n: one.n + 1, cheddar: one.cheddar + cheese(g) } } };
}
export interface Shelf { gifts: Parcel[]; giftGot: string[]; giftIn: Tally; }
/** Takes a gift in once. No `ack` means "not today": the sender keeps it and tries again another day, so nothing honest is lost. */
export function receive(s: Shelf, code: string, name: string, g: Gift, day: string): { next: Shelf; ack: boolean; fresh: boolean } {
  const key = `${code}:${g.id}`;
  if (s.giftGot.includes(key)) return { next: s, ack: true, fresh: false };
  if (s.gifts.length >= DAILY.waiting || !fits(s.giftIn, day, code, g, true)) return { next: s, ack: false, fresh: false };
  return { next: { gifts: [...s.gifts, { code, name, g }], giftGot: [...s.giftGot, key].slice(-DAILY.remembered), giftIn: count(s.giftIn, day, code, g) }, ack: true, fresh: true };
}

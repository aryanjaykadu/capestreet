import { dayKey, daysBetween } from "../store";

/** XP for one calendar day and its week, as someone's own device counts it. Older versions of the app don't send this. */
export interface DayStat { d: string; today: number; week: number; }
/** More than anyone could earn in a day by playing. Anything above it is cut down to this. */
export const DAY_CAP = 5000;
const DAY = 86_400_000;

const intoWeek = (day: string) => (new Date(Date.parse(day)).getUTCDay() + 6) % 7;
/** The Monday a day belongs to. */
export const weekOf = (day: string) => new Date(Date.parse(day) - intoWeek(day) * DAY).toISOString().slice(0, 10);
/** The most XP that could honestly have been earned since Monday. */
export const weekCap = (day: string) => DAY_CAP * (intoWeek(day) + 1);
export function weekXp(daily: Record<string, number>, today = dayKey()) {
  let sum = 0;
  for (let i = 0; i <= intoWeek(today); i++) sum += daily[new Date(Date.parse(today) - i * DAY).toISOString().slice(0, 10)] || 0;
  return sum;
}
export const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(Date.parse(v)).toISOString().slice(0, 10) === v;
export const whole = (v: unknown, lo: number, hi: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : lo);

/** Reads a friend's day. It has to be about now, and can't add up to more than their total. */
export function readDay(v: unknown, xp: number, today = dayKey()): DayStat | undefined {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : null;
  if (!o || !isDay(o.d) || Math.abs(daysBetween(o.d, today)) > 1) return undefined;
  const now = whole(o.today, 0, Math.min(DAY_CAP, xp));
  return { d: o.d, today: now, week: Math.max(now, whole(o.week, 0, Math.min(weekCap(o.d), xp))) };
}

export type Scope = "today" | "week" | "streak" | "all";
export interface Card { level: number; xp: number; streak: number; day?: DayStat; }
/** Someone's number for one board, or null when we don't know it. Yesterday's XP never counts as today's. */
export function scoreOf(c: Card, scope: Scope, seen: { live: boolean; at: number }, now = Date.now()): number | null {
  if (scope === "all") return c.xp;
  if (scope === "streak") return c.streak;
  if (!c.day) return null;
  // Someone in another time zone can be on a different date and still be here right now.
  const today = dayKey(now), fresh = seen.live || now - seen.at < 600_000;
  if (scope === "today") return c.day.d >= today || fresh ? c.day.today : null;
  return weekOf(c.day.d) >= weekOf(today) || fresh ? c.day.week : null;
}
/** Highest first, unknown last. People with the same number share a place. */
export function ranked<T extends { id: string; value: number | null }>(rows: T[]): (T & { place: number })[] {
  const xs = [...rows].sort((a, b) => (b.value ?? -1) - (a.value ?? -1) || (a.id < b.id ? -1 : 1));
  let place = 0;
  return xs.map((r, i) => { if (!i || r.value !== xs[i - 1].value) place = i + 1; return { ...r, place }; });
}
/** How many places each person moved since last time. Only people on both lists count, so a new friend doesn't push everyone "down". */
export function moves(before: string[], after: string[]): Record<string, number> {
  const a = before.filter((id) => after.includes(id)), b = after.filter((id) => before.includes(id));
  return Object.fromEntries(b.map((id, i) => [id, a.indexOf(id) - i]));
}
export const ago = (t: number, now = Date.now()) => { const m = Math.max(0, Math.round((now - t) / 60_000)); return m < 2 ? "a moment ago" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };

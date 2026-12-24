import { dayKey } from "../store";
import { cleanLook, type HeroLook } from "../hero/types";
import { readName } from "./names";
import { isDay, weekCap, weekOf, whole } from "./score";

/** One line on the world board. Everything in it was sent by that player's own device and nobody checks it. */
export interface WorldRow { id: string; name: string; look: HeroLook; streak: number; xp: number; week: string; at: number; }
export const WORLD = "capeboard1:week", ROWS = 100, HERE = 110_000, KEEP = 86_400_000;
const SIZE = 2500, STREAK_CAP = 2000;
export const small = (v: unknown, max = SIZE) => { try { return (JSON.stringify(v) ?? "").length <= max; } catch { return false; } };

/** Only these six things are ever sent: a made-up name, a look, a streak and the week's XP, with a version and the week. */
export const worldNote = (o: { name: string; look: HeroLook; streak: number; xp: number }, today = dayKey()) => ({ v: 1, n: o.name, l: cleanLook(o.look), s: whole(o.streak, 0, STREAK_CAP), x: whole(o.xp, 0, weekCap(today)), w: weekOf(today) });
export function readWorld(v: unknown, from: string, now = Date.now()): WorldRow | null {
  const o = v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null, today = dayKey(now);
  if (!o || !small(o) || o.v !== 1 || !/^[0-9a-f]{64}$/.test(from) || !isDay(o.w) || o.w !== weekOf(today)) return null;
  const name = readName(o.n);
  return name ? { id: from, name, look: cleanLook(o.l), streak: whole(o.s, 0, STREAK_CAP), xp: whole(o.x, 0, weekCap(today)), week: o.w, at: now } : null;
}
/** Leaves out last week, people not seen for a day, and anyone hidden. */
export const current = (rows: WorldRow[], hidden: Record<string, number>, now = Date.now()) => rows.filter((r) => r.week === weekOf(dayKey(now)) && now - r.at < KEEP && !(r.name in hidden));
/** Files one row. The same person back with a new key replaces their old line once that one has gone quiet. */
export function place(rows: WorldRow[], r: WorldRow): WorldRow[] {
  const rest = rows.filter((x) => x.id !== r.id && !(x.name === r.name && r.at - x.at > HERE));
  return [...rest, r].sort((a, b) => b.at - a.at).slice(0, ROWS);
}
/** Reads saved rows back, in case the save was damaged. */
export const savedRows = (v: unknown): WorldRow[] => (Array.isArray(v) ? v.filter((r) => r && typeof r.id === "string" && readName(r.name) && isDay(r.week) && Number.isFinite(r.xp) && Number.isFinite(r.streak) && Number.isFinite(r.at)).map((r) => ({ ...r, look: cleanLook(r.look) })) : []);

/** Lets a few new strangers through every ten seconds, however many keys someone makes. */
export function gate(max: number, ms = 10_000) { let t: number[] = []; return (now = Date.now()) => { t = t.filter((x) => now - x < ms); if (t.length >= max) return false; t.push(now); return true; }; }

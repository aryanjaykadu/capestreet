import { create } from "zustand";
import { persist } from "zustand/middleware";
import { kept } from "../lib/kept";
import { dayKey, useGame } from "../store";
import type { Kind } from "./graphs";
import { LEVELS, addTo, starsFor, type Skill } from "./levels";
import { adapt, type Ease, type Game } from "./focus";

export interface SharpState {
  /** Stars on each graph level, by its number. */
  stars: Record<string, number>; skills: Partial<Record<Kind, Skill>>; /** Kinds whose worked example has been watched. */ seen: string[];
  /** Practice points paid on `day`. */
  day: string; paid: number;
  ease: Partial<Record<Game, Ease>>; focusDay: string; focusDays: number; /** No clocks: numbers move on when you tap. */ slow: boolean;
  /** The calm timer: when it ends, and how long it was set for. 0 means it's off. */
  until: number; mins: number; sat: number;
}
/** An empty field in a save would pass the usual check, so the lists get a second one. */
export const mend = (saved: unknown, now: SharpState): SharpState => { const v = kept(saved, now); return { ...v, stars: v.stars ?? {}, skills: v.skills ?? {}, seen: v.seen ?? [], ease: v.ease ?? {} }; };
export const useSharp = create<SharpState>()(persist((): SharpState => ({ stars: {}, skills: {}, seen: [], day: "", paid: 0, ease: {}, focusDay: "", focusDays: 0, slow: false, until: 0, mins: 10, sat: 0 }), { name: "capestreet-sharp", merge: (saved, now) => mend(saved, now) }));

/** Practice pays 1 point for each right answer, up to this many a day. Levels and the daily set pay once. */
export const DAY_CAP = 15, STAR_XP = [0, 12, 16, 20], DAILY_XP = 15;
export const starsOf = (s: Pick<SharpState, "stars">, level: number) => { const n = Number(s.stars?.[level]); return n > 0 ? Math.min(3, Math.floor(n)) : 0; };
/** The furthest level someone can play. */
export function openLevel(s: Pick<SharpState, "stars">) { let l = 1; while (l < LEVELS && starsOf(s, l) > 0) l++; return l; }
const pay = (xp: number) => { if (xp > 0) useGame.getState().reward({ xp }); return Math.max(0, xp); };

export function answered(kind: Kind, ok: boolean) { useSharp.setState((s) => ({ skills: { ...s.skills, [kind]: addTo(s.skills[kind], ok) } })); }
/** Pays only for stars that weren't there before, so playing a level again earns nothing extra. */
export function finishLevel(level: number, right: number): { stars: number; xp: number; opened: boolean } {
  const s = useSharp.getState(); if (!(level >= 1 && level <= openLevel(s))) return { stars: 0, xp: 0, opened: false };
  const was = starsOf(s, level), stars = starsFor(right), xp = stars > was ? STAR_XP[stars] - STAR_XP[was] : 0; if (stars > was) useSharp.setState({ stars: { ...s.stars, [level]: stars } });
  return { stars, xp: pay(xp), opened: !was && stars > 0 && level < LEVELS };
}
/** Turning the clock back never opens a day twice. */
export function finishDrill(right: number, day = dayKey()): number {
  const s = useSharp.getState(); if (day < s.day) return 0; const paid = s.day === day ? s.paid : 0, xp = Math.max(0, Math.min(DAY_CAP - paid, Math.floor(right) || 0)); useSharp.setState({ day, paid: paid + xp }); return pay(xp);
}
export function played(g: Game, ok: boolean, ms: number[]): Ease { const next = adapt(useSharp.getState().ease[g], ok, ms); useSharp.setState((s) => ({ ease: { ...s.ease, [g]: next } })); return next; }
export function finishDaily(day = dayKey()): number { const s = useSharp.getState(); if (day <= s.focusDay) return 0; useSharp.setState({ focusDay: day, focusDays: s.focusDays + 1 }); return pay(DAILY_XP); }
export function startTimer(mins: number, now = Date.now()) { const m = Math.max(1, Math.min(60, Math.round(mins) || 10)); useSharp.setState({ mins: m, until: now + m * 60_000 }); }
/** Stops the timer. Minutes only count when it ran to the end. */
export function endTimer(now = Date.now()): boolean { const s = useSharp.getState(), full = s.until > 0 && now >= s.until; useSharp.setState({ until: 0, sat: s.sat + (full ? s.mins : 0) }); return full; }
export const watched = (k: Kind) => useSharp.setState((s) => (s.seen.includes(k) ? s : { seen: [...s.seen, k] }));

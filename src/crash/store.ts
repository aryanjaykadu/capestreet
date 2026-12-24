import { create } from "zustand";
import { persist } from "zustand/middleware";
import { kept } from "../lib/kept";
import { dayKey, useGame } from "../store";
import { packHabit, readHabit, type Habit } from "./market";
import { PLAIN } from "./shadow";

export interface Past { at: number; end: number; shadow: number; place: number; of: number; people: number; }
interface CrashState { habit: Habit; rounds: number; /** How often you did better than your Shadow. */ beat: number; best: number; past: Past[]; /** Shadows met in rooms, as five numbers each. They fill the seats when you play alone. */ met: number[][]; /** Whether yours may do the same for others. */ lend: boolean; paid: { day: string; n: number }; }
export const useCrash = create<CrashState>()(persist((): CrashState => ({ habit: PLAIN, rounds: 0, beat: 0, best: 0, past: [], met: [], lend: false, paid: { day: "", n: 0 } }), { name: "capestreet-crash", merge: (saved, now) => { const v = kept(saved, now); return { ...v, habit: readHabit(packHabit({ ...PLAIN, ...v.habit })) ?? PLAIN, met: (v.met ?? []).filter((x) => readHabit(x)).slice(0, 60) }; } }));

export const PAID = 5;
/** Books a finished round and pays for it. The first few each day pay, so nobody has to grind. */
export function book(p: Past, habit: Habit): { xp: number; cheddar: number } {
  const s = useCrash.getState(), day = dayKey(), n = s.paid.day === day ? s.paid.n : 0, won = p.end > p.shadow, pay = n < PAID ? { xp: 15 + (won ? 10 : 0), cheddar: 4 + (won ? 6 : 0) } : { xp: 0, cheddar: 0 };
  useCrash.setState({ habit, rounds: s.rounds + 1, beat: s.beat + (won ? 1 : 0), best: Math.max(s.best, p.end), past: [p, ...s.past].slice(0, 20), paid: { day, n: n + 1 } });
  if (pay.xp) useGame.getState().reward(pay); return pay;
}
export function meet(h: Habit) { const s = useCrash.getState(), k = packHabit(h), id = k.join(); if (!s.met.some((x) => x.join() === id)) useCrash.setState({ met: [k, ...s.met].slice(0, 60) }); }

/* Sunday nights: one open room for everybody, at 9 PM in India, wherever you are. */
const WEEK = 7 * 86_400_000, HOUR = 3_600_000, FIRST = Date.UTC(2026, 11, 27, 15, 30);
export const EVERY = 180_000;
/** The Sunday night that's on now, or the next one. */
export function sunday(now: number): { from: number; to: number; on: boolean; key: string } { const k = Math.max(0, Math.floor((now - FIRST - HOUR) / WEEK) + 1), from = FIRST + k * WEEK; return { from, to: from + HOUR, on: now >= from && now < from + HOUR, key: `sunday-${k}` }; }

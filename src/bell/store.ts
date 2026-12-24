import { kept } from "../lib/kept";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { dayKey } from "../store";
/** Which days someone rang the bell. */
interface Kept { day: string; right: number; of: number; run: number; best: number; total: number; }
export const useBell = create<Kept>()(persist((): Kept => ({ day: "", right: 0, of: 0, run: 0, best: 0, total: 0 }), { name: "capestreet-bell", merge: kept }));
const before = (day: string) => { const d = new Date(`${day}T12:00:00`); d.setDate(d.getDate() - 1); return dayKey(d.getTime()); };
/** Counts today once. True the first time. */
export function rang(right: number, of: number, day = dayKey()): boolean { const s = useBell.getState(); if (s.day === day) return false; const run = s.day === before(day) ? s.run + 1 : 1; useBell.setState({ day, right, of, run, best: Math.max(s.best, run), total: s.total + 1 }); return true; }

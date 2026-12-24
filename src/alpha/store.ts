import { kept } from "../lib/kept";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { dayKey, daysBetween, useGame } from "../store";
import type { Mark } from "./typing";

export interface Saved { id: string; name: string; src: string; sharpe: number; exam: number; at: number; }
export type TabId = "school" | "learn" | "day" | "race" | "free" | "mine";
export interface Pay { xp: number; cheddar: number; }
export interface Daily { /** The last date it was solved on. */ last: string; streak: number; best: number; solved: number; /** Solved with the first answer. */ first: number; }
interface AlphaState {
  done: Record<string, number>; saved: Saved[]; draft: string; runs: number;
  /** The tab people were on last. Empty for newcomers, who start in the Type school. */ tab: TabId | "";
  /** Best go at each typing drill. */ typed: Record<string, Mark>;
  /** Fastest full run through a chapter, in keys a minute. */ sprint: Record<string, number>;
  day: Daily;
  /** Rivals beaten in the hidden year, and with what. */ beat: Record<string, { sharpe: number; src: string; at: number }>;
  /** Rivals raced at least once, whose code is no longer a secret. */ met: Record<string, true>;
  /** How many times the hidden year has been looked at. */ races: number; raceSrc: string;
}
export const useAlpha = create<AlphaState>()(persist((): AlphaState => ({ done: {}, saved: [], draft: "rank(-ts_mean(returns, 5))", runs: 0, tab: "", typed: {}, sprint: {}, day: { last: "", streak: 0, best: 0, solved: 0, first: 0 }, beat: {}, met: {}, races: 0, raceSrc: "" }), { name: "capestreet-alpha", merge: kept }));
const pays = (pay: Pay) => { useGame.getState().reward(pay); return pay; };
/** What the next mission pays. It stops climbing after fifteen. */
export const missionPay = (n: number): Pay => ({ xp: 20 + Math.min(n, 15) * 2, cheddar: 10 + Math.min(n, 15) });
/** Marks a mission done. Pays the first time only. */
export function winMission(id: string): Pay | null { const s = useAlpha.getState(); if (s.done[id]) return null; const pay = missionPay(Object.keys(s.done).length); useAlpha.setState({ done: { ...s.done, [id]: Date.now() } }); return pays(pay); }
export const keepSignal = (x: Omit<Saved, "id" | "at">) => useAlpha.setState((s) => ({ saved: [{ ...x, id: Date.now().toString(36), at: Date.now() }, ...s.saved.filter((y) => y.src !== x.src)].slice(0, 12) }));

/** Files a go at a drill, keeping the best of each part. Finishing one for the first time pays, and so does finishing the chapter. */
export function passDrill(id: string, m: Omit<Mark, "at">, chapter: string[]): { pay: Pay | null; chapter: boolean } {
  const s = useAlpha.getState(), was = s.typed[id], typed = { ...s.typed, [id]: { at: was?.at ?? Date.now(), speed: Math.max(was?.speed ?? 0, m.speed), right: Math.max(was?.right ?? 0, m.right), memory: Math.max(was?.memory ?? 0, m.memory) as Mark["memory"] } }, whole = !was && chapter.every((x) => typed[x]); useAlpha.setState({ typed });
  return was ? { pay: null, chapter: false } : { pay: pays(whole ? { xp: 26, cheddar: 14 } : { xp: 6, cheddar: 4 }), chapter: whole };
}
/** Keeps a chapter's best speed. True when it's a new best. */
export function keepSprint(id: string, speed: number): boolean { const old = useAlpha.getState().sprint[id] ?? 0; if (speed <= old) return false; useAlpha.setState((s) => ({ sprint: { ...s.sprint, [id]: speed } })); return true; }

/** The streak still alive today: solved today or yesterday. */
export const streakOf = (d: Daily, today = dayKey()) => (d.last && daysBetween(d.last, today) <= 1 ? d.streak : 0);
export function nextDaily(d: Daily, today: string, first: boolean): Daily { if (d.last === today) return d; const streak = d.last && daysBetween(d.last, today) === 1 ? d.streak + 1 : 1; return { last: today, streak, best: Math.max(d.best, streak), solved: d.solved + 1, first: d.first + +first }; }
/** Solves today's puzzle. Pays once a day, and a bit more on every seventh day in a row. */
export function solveDay(first: boolean, today = dayKey()): Pay | null { const d = useAlpha.getState().day; if (d.last === today) return null; const day = nextDaily(d, today, first); useAlpha.setState({ day }); return pays({ xp: (first ? 15 : 8) + (day.streak % 7 ? 0 : 20), cheddar: (first ? 8 : 4) + (day.streak % 7 ? 0 : 15) }); }

/** Counts a look at the hidden year. Beating a rival pays once each, more for the strong ones. */
export function endRace(who: string, level: number, won: boolean, src: string, sharpe: number): Pay | null { const s = useAlpha.getState(), had = s.beat[who]; useAlpha.setState({ races: s.races + 1, raceSrc: src, met: { ...s.met, [who]: true }, ...(won && (!had || sharpe > had.sharpe) ? { beat: { ...s.beat, [who]: { sharpe, src, at: Date.now() } } } : {}) }); return won && !had ? pays({ xp: 15 + level * 5, cheddar: 8 + level * 3 }) : null; }

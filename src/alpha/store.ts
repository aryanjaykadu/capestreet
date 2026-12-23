import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useGame } from "../store";

export interface Saved { id: string; name: string; src: string; sharpe: number; exam: number; at: number; }
interface AlphaState { done: Record<string, number>; saved: Saved[]; draft: string; runs: number; }
export const useAlpha = create<AlphaState>()(persist((): AlphaState => ({ done: {}, saved: [], draft: "rank(-ts_mean(returns, 5))", runs: 0 }), { name: "capestreet-alpha" }));
/** Marks a mission done. Pays the first time only. */
export function winMission(id: string): { xp: number; cheddar: number } | null { const s = useAlpha.getState(); if (s.done[id]) return null; const n = Object.keys(s.done).length, pay = { xp: 20 + n * 2, cheddar: 10 + n }; useAlpha.setState({ done: { ...s.done, [id]: Date.now() } }); useGame.getState().reward(pay); return pay; }
export const keepSignal = (x: Omit<Saved, "id" | "at">) => useAlpha.setState((s) => ({ saved: [{ ...x, id: Date.now().toString(36), at: Date.now() }, ...s.saved.filter((y) => y.src !== x.src)].slice(0, 12) }));

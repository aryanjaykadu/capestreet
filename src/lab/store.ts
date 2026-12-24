import { kept } from "../lib/kept";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { dayKey, isPlus, useGame } from "../store";
import { useNav } from "../nav";
import { confetti, play } from "../lib/juice";

export const FREE_RUNS = 3;
export type SimId = "alpha" | "python" | "founder" | "options" | "monte" | "backtest" | "kelly" | "maker" | "portfolio" | "arena";
interface LabState { paid: Partial<Record<SimId, string>>; runs: { day: string; n: number }; best: { maker?: number; arena?: number; kelly?: number }; }
export const useLab = create<LabState>()(persist((): LabState => ({ paid: {}, runs: { day: "", n: 0 }, best: {} }), { name: "capestreet-lab", merge: kept }));

/** One payout per simulator per day. Returns true when it paid. */
export function claim(id: SimId, xp = 20, cheddar = 12) {
  if (useLab.getState().paid[id] === dayKey()) return false;
  useLab.setState((s) => ({ paid: { ...s.paid, [id]: dayKey() } }));
  useGame.getState().reward({ xp, cheddar });
  useNav.getState().open({ toast: `Lab work paid: +${xp} XP and ${cheddar} cheddar.` });
  play("coin"); confetti(0.4);
  return true;
}
export const runsLeft = (s: LabState) => FREE_RUNS - (s.runs.day === dayKey() ? s.runs.n : 0);
export const canRun = () => isPlus(useGame.getState()) || runsLeft(useLab.getState()) > 0;
/** Call once real data has arrived, so a failed download never costs a run. */
export function spendRun() {
  if (isPlus(useGame.getState())) return;
  useLab.setState((s) => ({ runs: { day: dayKey(), n: (s.runs.day === dayKey() ? s.runs.n : 0) + 1 } }));
}
/** Returns true and keeps the score when it beats the old best. */
export function record(k: "maker" | "arena" | "kelly", v: number) {
  const old = useLab.getState().best[k];
  if (old !== undefined && v <= old) return false;
  useLab.setState((s) => ({ best: { ...s.best, [k]: v } }));
  return true;
}

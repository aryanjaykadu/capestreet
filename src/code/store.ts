import { kept } from "../lib/kept";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useGame } from "../store";
interface CodeState { done: Record<string, number>; drafts: Record<string, string>; free: string; inputs: string; }
export const FREE = "# Your own program. Try changing it.\nfrom market import prices\n\nname = input(\"What's your name? \")\nprint(\"Hi\", name)\n\nstart = prices[0]\nend = prices[-1]\nprint(\"The price went from\", start, \"to\", end)\nprint(\"That's\", round((end / start - 1) * 100, 1), \"percent\")\n";
export const useCode = create<CodeState>()(persist((): CodeState => ({ done: {}, drafts: {}, free: FREE, inputs: "Maya" }), { name: "capestreet-code", merge: kept }));
export function winChallenge(id: string): { xp: number; cheddar: number } | null { const s = useCode.getState(); if (s.done[id]) return null; const pay = { xp: 20, cheddar: 12 }; useCode.setState({ done: { ...s.done, [id]: Date.now() } }); useGame.getState().reward(pay); return pay; }

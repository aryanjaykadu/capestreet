import { kept } from "../lib/kept";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useGame } from "../store";
interface CodeState { done: Record<string, number>; drafts: Record<string, string>; free: string; inputs: string; /** Steps of the Python path that are finished, and when. */ path: Record<string, number>; /** The path step people were on last. */ pathAt: string; }
export const FREE = "# Your own program. Try changing it.\nfrom market import prices\n\nname = input(\"What's your name? \")\nprint(\"Hi\", name)\n\nstart = prices[0]\nend = prices[-1]\nprint(\"The price went from\", start, \"to\", end)\nprint(\"That's\", round((end / start - 1) * 100, 1), \"percent\")\n";
export const useCode = create<CodeState>()(persist((): CodeState => ({ done: {}, drafts: {}, free: FREE, inputs: "Maya", path: {}, pathAt: "" }), { name: "capestreet-code", merge: kept }));
export function winChallenge(id: string): { xp: number; cheddar: number } | null { const s = useCode.getState(); if (s.done[id]) return null; const pay = { xp: 20, cheddar: 12 }; useCode.setState({ done: { ...s.done, [id]: Date.now() } }); useGame.getState().reward(pay); return pay; }
export interface PathPay { xp: number; cheddar: number; /** This step finished its chapter. */ chapter: boolean; }
/** Finishes a step of the path. Each one pays once, ever, and a bit less if the answer was shown. The last step of a chapter adds a bonus. */
export function winStep(id: string, clean: boolean, chapter: string[]): PathPay | null {
  const s = useCode.getState(); if (s.path[id]) return null; const path = { ...s.path, [id]: Date.now() }, whole = chapter.includes(id) && chapter.every((x) => path[x]), pay = { xp: (clean ? 6 : 3) + (whole ? 20 : 0), cheddar: (clean ? 4 : 1) + (whole ? 10 : 0) };
  useCode.setState({ path }); useGame.getState().reward(pay); return { ...pay, chapter: whole };
}

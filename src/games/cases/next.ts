import { useGame } from "../../store";
import { useNav } from "../../nav";

/** Starts the first uncleared level of whichever of these skills is least far along. */
export function startSkill(skills: string[]) {
  const done = useGame.getState().done, next = (s: string) => { for (let i = 1; i <= 20; i++) if (done[`${s}:${i}`] === undefined) return i; return 20; };
  const s = [...skills].sort((a, b) => next(a) - next(b))[0];
  useNav.getState().start({ mode: "lesson", id: `${s}:${next(s)}` });
}

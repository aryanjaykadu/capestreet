import { heartsNow, isPlus, useGame } from "../store";
import { useNav } from "../nav";
import { play } from "../lib/juice";

/** Opens a level, or the hearts sheet when there are none left. */
export function startLevel(id: string) {
  const g = useGame.getState(), nav = useNav.getState();
  if (!isPlus(g) && heartsNow(g).hearts <= 0) { play("heart"); nav.open({ hearts: true }); } else { play("whoosh"); nav.start({ mode: "lesson", id }); }
}

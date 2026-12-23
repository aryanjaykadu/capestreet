import { useState } from "react";
import { missionById } from "../alpha/missions";
import { Bench } from "../alpha/AlphaLab";
import { challengeById } from "./challenges";
import { PyBench, Ticks } from "./CodeLab";
import { Btn } from "../components/ui";
import { play } from "../lib/juice";

/** A coding task as the last card of a level. Passing it earns XP. Skipping it costs nothing. */
export function CodeCard({ lang, id, done, onEnd }: { lang: "py" | "alpha"; id: string; done: boolean; onEnd: (score: number, note: string) => void }) {
  const [won, setWon] = useState(false), m = lang === "alpha" ? missionById(id) : undefined, c = lang === "py" ? challengeById(id) : undefined, t = m ?? c; if (!t) return null;
  return <div className="cc al"><p className="cc-say">{m ? m.goal : <Ticks s={c!.say} />}</p>{m ? <Bench mission={m} onWin={() => setWon(true)} /> : <PyBench task={c} onWin={() => setWon(true)} />}{!done && (won ? <Btn full tone="good" onClick={() => onEnd(1, "")}>Continue</Btn> : <Btn full tone="ghost" onClick={() => { play("tap"); onEnd(0, "No hearts lost. It's waiting for you in the Lab."); }}>Skip for now</Btn>)}</div>;
}

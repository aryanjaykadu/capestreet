import { clock, hueVars } from "../components/ui";
import { play } from "../lib/juice";
import { dayKey } from "../store";
import { openLevel, useSharp } from "./store";
import { useLeft } from "./timer";
import "./sharp.css";

/** The way into both gyms. */
export function SharpCard({ onGraphs, onFocus }: { onGraphs: () => void; onFocus: () => void }) {
  const s = useSharp(), left = useLeft(), done = s.focusDay >= dayKey();
  return <section className="sharp-entry" aria-label="Sharpen up">
    <button className="ripple" style={hueVars("sky")} onClick={() => { play("open"); onGraphs(); }}><svg viewBox="0 0 96 72" aria-hidden="true"><path d="M8 6v58h82" /><path d="M16 50 34 30l14 12 18-26 18 10" className="ln" /><circle cx="66" cy="16" r="7" /></svg><b>Graph gym</b><small>{Object.keys(s.stars).length ? `Level ${openLevel(s)} is next` : "Read charts by touching them"}</small></button>
    <button className="ripple" style={hueVars("mint")} onClick={() => { play("open"); onFocus(); }}><svg viewBox="0 0 96 72" aria-hidden="true"><path d="M6 36C20 14 36 8 48 8s28 6 42 28C76 58 60 64 48 64S20 58 6 36Z" /><circle cx="48" cy="36" r="13" className="ln" /><circle cx="48" cy="36" r="5" /></svg><b>Focus gym</b><small className="num">{left ? `${clock(left)} left on your timer` : left === 0 ? "Your timer is done" : done ? "Today's set is done" : "Today's three minutes"}</small></button></section>;
}

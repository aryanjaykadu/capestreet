import { useEffect, useState } from "react";
import { clock } from "../components/ui";
import { play } from "../lib/juice";
import { useSharp } from "./store";
import "./sharp.css";

let rung = 0;
/** What's left on the calm timer, in milliseconds. It rings once at the end, wherever it's showing. */
export function useLeft(): number | null {
  const until = useSharp((s) => s.until), [now, setNow] = useState(Date.now);
  useEffect(() => { if (!until) return; const from = Date.now(); setNow(from); if (from >= until) rung = Math.max(rung, until); const t = setInterval(() => { const n = Date.now(); setNow(n); if (n >= until) { clearInterval(t); if (rung !== until) { rung = until; play("bell"); } } }, 1000); return () => clearInterval(t); }, [until]);
  return until ? Math.max(0, until - now) : null;
}
/** A small clock to keep on screen during a lesson. It shows nothing when the timer is off. */
export function CalmClock({ onOpen }: { onOpen?: () => void }) { const left = useLeft(); return left === null ? null : <button className="focus-pill num" onClick={() => { play("open"); onOpen?.(); }} aria-label={left ? `${Math.ceil(left / 60_000)} minutes left on your timer` : "Your timer is done"}>{left ? clock(left) : "Time's up"}</button>; }

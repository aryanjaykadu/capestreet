import { useEffect, useState } from "react";
import { useGame } from "../store";
import { sunday, useCrash } from "./store";
import "./card.css";

function useTick(ms: number) { const [t, set] = useState(Date.now()); useEffect(() => { const i = setInterval(() => set(Date.now()), ms); return () => clearInterval(i); }, [ms]); return t; }

/** The way in, on Learn and Play. */
export function CrashCard({ onOpen }: { onOpen: () => void }) {
  const now = useTick(30_000), s = sunday(now), c = useCrash(), kid = useGame((g) => g.kid), when = new Date(s.from), soon = s.from - now < 86_400_000;
  return <button data-still className="cn-card" onClick={onOpen}><svg viewBox="0 0 340 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 132 H40 C96 130 120 112 150 72 S196 16 214 20 S238 112 262 122 S316 112 340 104" fill="none" stroke="#120c2b" strokeWidth="15" strokeLinecap="round" /><path d="M0 132 H40 C96 130 120 112 150 72 S196 16 214 20 S238 112 262 122 S316 112 340 104" fill="none" stroke="#ffd21f" strokeWidth="7" strokeLinecap="round" /></svg>
    <span><small>{!kid && s.on ? "On right now" : c.rounds ? `Beat your Shadow ${c.beat} of ${c.rounds} times` : "New"}</small><strong>Crash Night</strong><em>{kid || !soon || s.on ? "A market that only moves when people buy and sell. Get out before the crash." : `Everyone plays together at ${when.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.`}</em></span></button>;
}


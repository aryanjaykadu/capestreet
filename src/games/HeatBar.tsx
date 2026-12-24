import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Cast, type Who } from "../components/Cast";
import { Hero } from "../hero/Hero";
import { useHero } from "../hero/store";
import { glide, pop } from "../components/ui";
import { isFire, multOf, useHeat } from "./heat";
import "./heat.css";

/** Numbers that roll up quickly rather than jump. */
function Roll({ to }: { to: number }) {
  const [n, set] = useState(to), at = useRef(to);
  useEffect(() => { let id = 0; const from = at.current, t0 = performance.now(); const go = (t: number) => { const k = Math.min(1, (t - t0) / 320), v = Math.round((from + (to - from) * (1 - (1 - k) ** 3)) / 10) * 10; at.current = v; set(v); if (k < 1) id = requestAnimationFrame(go); else { at.current = to; set(to); } }; id = requestAnimationFrame(go); return () => cancelAnimationFrame(id); }, [to]);
  return <>{n.toLocaleString("en-US")}</>;
}

/** Your points, your combo, and how close the rival is. */
export function HeatBar({ foe }: { foe: Who | null }) {
  const h = useHeat(), look = useHero((x) => x.look), m = multOf(h), hot = isFire(h), at = h.target ? Math.min(1, h.pts / h.target) : 0, need = h.slow ? 1 : 3, into = m >= 5 ? 1 : ((Math.max(0, h.combo - 1) % need) + (h.combo ? 1 : 0)) / need;
  return (
    <div className={`heat ${hot ? "hot" : ""}`}>
      <div className="heat-top">
        <b className="heat-pts num" aria-label={`${h.pts} points`}><Roll to={h.pts} /></b>
        {h.shield > 0 && <span className="heat-chip" aria-label={`${h.shield} shields`}>{"◆".repeat(h.shield)}</span>}
        {h.times > 1 && <span className="heat-chip gold">Points ×{h.times}</span>}
        <motion.span key={m} className={`heat-x x${m}`} initial={{ scale: m > 1 ? 1.7 : 1 }} animate={{ scale: 1 }} transition={pop} aria-label={`Combo times ${m}`}><i style={{ transform: `scaleX(${into})` }} /><b className="num">×{m}</b></motion.span>
      </div>
      {foe && h.target > 0 && <div className="heat-race" aria-label={`Rival has ${h.target} points`}>
        <motion.i className="heat-fill" animate={{ scaleX: 0.06 + at * 0.94 }} transition={glide} />
        <motion.span className="heat-me" animate={{ left: `${4 + at * 80}%` }} transition={glide}><Hero look={look} size={40} bust mood={hot ? "smug" : "happy"} still /></motion.span>
        <span className="heat-foe"><small className="num">{h.passed ? "Beaten" : h.target.toLocaleString("en-US")}</small><Cast who={foe} size={38} mad={h.passed} /></span>
      </div>}
    </div>
  );
}

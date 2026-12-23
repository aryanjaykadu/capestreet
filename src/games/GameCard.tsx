import { Suspense, useMemo } from "react";
import { motion } from "motion/react";
import type { Exercise } from "../data/course";
import { rng } from "../tracks/kit";
import { Count, pop } from "../components/ui";
import { Loading, Shape } from "../m3/shapes";
import { gameById } from "./index";
import { stars } from "./store";
import { Stars } from "./Stage";

/** A short round of a game, as the last card of a lesson. */
export function GameCard({ ex, done, onEnd }: { ex: Extract<Exercise, { t: "play" }>; done: number | null; onEnd: (score: number, note: string) => void }) {
  const g = gameById(ex.game)!, r = useMemo(() => rng(`${ex.skill}:${ex.level}:${ex.seed}:${Date.now()}`), [ex]);
  if (done !== null) return <motion.div className="play-end" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={pop}><div className="play-score"><Shape is={done >= 0.78 ? "sunny" : done >= 0.55 ? "cookie9" : "clover4"} size={216} /><strong><Count to={Math.round(done * 100)} />{" "}<small>out of 100</small></strong></div><Stars n={stars(done)} size={32} /></motion.div>;
  return <Suspense fallback={<div className="loading"><Loading size={56} /></div>}><g.View r={r} lv={ex.level} brief tag={ex.skill.split(".")[1]} skill={ex.skill} onEnd={onEnd} /></Suspense>;
}

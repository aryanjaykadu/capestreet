import { Suspense, useEffect, useMemo, useState } from "react";
import { growth } from "../components/Fly";
import { AnimatePresence, motion } from "motion/react";
import { rng } from "../tracks/kit";
import { Btn, Count, IconBtn, Segments, glide, pop } from "../components/ui";
import { Bolt, Cheddar, Close } from "../components/Icons";
import { Loading, Shape } from "../m3/shapes";
import { SplitButton } from "../m3/kit";
import { confetti, play, startMusic, stopMusic } from "../lib/juice";
import { gameById } from "./index";
import { GameArt, artVars } from "./art";
import { ASK, type GameId } from "./ids";
import { scoreGame, stars, usePlay } from "./store";
import "./games.css";

export const Star = ({ size = 18, on = true }: { size?: number; on?: boolean }) => <svg className={`star ${on ? "on" : ""}`} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.5l-5.1 2.8L8 13.6l-4.3-4 5.8-.7z" fill="currentColor" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" /></svg>;
export const Stars = ({ n, size = 18 }: { n: number; size?: number }) => <span className="star-row" role="img" aria-label={`${n} of 3 stars`}>{[1, 2, 3].map((k) => <Star key={k} size={size} on={k <= n} />)}</span>;
const LEVELS = [{ id: "3", label: "Easy" }, { id: "9", label: "Medium" }, { id: "16", label: "Hard" }] as const;
const SAY = ["Every trader has a day like this", "You're getting the feel of it", "Sharp work", "Flawless"];

/** A whole game from start to finish, over everything else. */
export function Stage({ id, seed, onClose }: { id: GameId; /** Set for the daily challenge, so everyone gets the same round. */ seed?: string; onClose: () => void }) {
  const [grow] = useState(growth);
  const g = gameById(id)!, best = usePlay((s) => s.best[id]), [lv, setLv] = useState<"3" | "9" | "16">(seed ? "9" : (usePlay.getState().plays[id] ?? 0) > 3 ? "16" : (usePlay.getState().plays[id] ?? 0) ? "9" : "3");
  const [n, setN] = useState(0), [end, setEnd] = useState<{ score: number; note: string; xp: number; cheddar: number; record: boolean } | null>(null), daily = !!seed;
  const r = useMemo(() => rng(daily && n <= 1 ? seed! : `${id}:${n}:${Date.now()}`), [n]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [onClose]);
  const finish = (score: number, note: string) => { const s = Math.max(0, Math.min(1, score)), won = scoreGame(id, s, daily && n === 1); setEnd({ score: s, note, ...won }); play(s >= 0.55 ? "win" : "tap"); if (s >= 0.78) confetti(s >= 0.93 ? 1.6 : 0.8); };
  useEffect(() => { startMusic("play"); return stopMusic; }, []);
  const start = () => { play("whoosh"); setEnd(null); setN(n + 1); }, k = end ? stars(end.score) : 0;
  return (
    <motion.div className="play-stage" role="dialog" aria-modal="true" aria-label={g.name} style={artVars(g.hue)} {...grow}>
      <header><IconBtn label="Close" tone="standard" onClick={onClose}><Close size={24} /></IconBtn><b>{g.name}</b>{daily ? <span className="tag">Today's challenge</span> : <Stars n={stars(best)} />}</header>
      <AnimatePresence mode="wait">
        {end ? (
          <motion.main key={`end${n}`} className="play-end" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={glide}>
            <motion.div className="play-score" initial={{ scale: 0.3, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={pop}><Shape is={["cookie4", "clover4", "cookie9", "sunny"][k] as never} size={216} /><strong><Count to={Math.round(end.score * 100)} />{" "}<small>out of 100</small></strong></motion.div>
            <Stars n={k} size={34} /><h1>{SAY[k]}</h1><p>{end.note}</p>
            <div className="earned">{end.record && best !== undefined && end.score > 0.3 && <span>New best</span>}<span><Bolt size={18} />+{end.xp}</span>{end.cheddar > 0 && <span><Cheddar size={18} />+{end.cheddar}</span>}</div>
            <div className="end-btns">{daily ? <Btn tone="white" onClick={start}>Play again</Btn> : <SplitButton tone="tonal" onClick={start} label="Change how hard it is" items={LEVELS.map((l) => ({ ...l, on: l.id === lv }))} onPick={(v) => { setLv(v as typeof lv); start(); }}>Play again</SplitButton>}<Btn tone="hue" onClick={onClose}>Done</Btn></div>
          </motion.main>
        ) : n ? (
          <motion.main key={`go${n}`} className="play-game" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={glide}><Suspense fallback={<div className="loading"><Loading size={56} /></div>}><g.View r={r} lv={+lv} brief={false} tag="" onEnd={finish} /></Suspense></motion.main>
        ) : (
          <motion.main key="in" className="play-in" exit={{ opacity: 0, y: -30 }} transition={{ duration: 0.16 }}>
            <div className="play-poster"><motion.div initial={{ scale: 0.7, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ ...pop, delay: 0.12 }}><GameArt id={id} /></motion.div></div>
            <h1>{ASK[id]}</h1><p>{g.line.replace(/\w$/, "$&.")} You'll learn {g.learn.charAt(0).toLowerCase() + g.learn.slice(1)}.</p>
            {!daily && <Segments value={lv} onChange={setLv} label="How hard" options={[...LEVELS]} />}
            <Btn full big tone="hue" onClick={start}>Play</Btn>
          </motion.main>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

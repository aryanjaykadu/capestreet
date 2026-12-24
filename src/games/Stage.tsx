import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { growth } from "../components/Fly";
import { AnimatePresence, motion } from "motion/react";
import { rng } from "../tracks/kit";
import { Btn, Count, IconBtn, glide, pop } from "../components/ui";
import { Cast, CAST } from "../components/Cast";
import { Bolt, Cheddar, Close, Lock } from "../components/Icons";
import { Loading } from "../m3/shapes";
import { Hero } from "../hero/Hero";
import { useHero } from "../hero/store";
import { buzz, confetti, isCalm, play, startMusic, stopMusic } from "../lib/juice";
import { dayKey, useGame } from "../store";
import { gameById } from "./index";
import { GameArt, artVars } from "./art";
import { ASK, HOW, type GameId } from "./ids";
import { HeatBar } from "./HeatBar";
import { coolDown, isFire, lightUp, settle, useHeat } from "./heat";
import { BOOSTS, LEVELS, TIMED, TWISTS, rivalOf, targetOf, twistOf, type Boost } from "./ladder";
import { openTo, scoreGame, stars, usePlay } from "./store";
import { SponsorSlot } from "../ads/Sponsor";
import "./games.css";
import "./heat.css";

export const Star = ({ size = 18, on = true }: { size?: number; on?: boolean }) => <svg className={`star ${on ? "on" : ""}`} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.5l-5.1 2.8L8 13.6l-4.3-4 5.8-.7z" fill="currentColor" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" /></svg>;
export const Stars = ({ n, size = 18 }: { n: number; size?: number }) => <span className="star-row" role="img" aria-label={`${n} of 3 stars`}>{[1, 2, 3].map((k) => <Star key={k} size={size} on={k <= n} />)}</span>;
const SAY = ["So close. Go again?", "Level passed", "Sharp work", "Flawless"];
/** Games made of a few slow rounds. Each one counts for more, so a combo builds in no time. */
const SLOW = new Set<GameId>(["book", "forge", "stops", "payoff", "drop", "crowd", "cloud", "lineup", "pile", "pour", "seesaw", "belief", "inbox", "tower", "audit", "line", "split", "flip", "bubble", "miner", "chef"]);
interface End { score: number; note: string; pts: number; beat: boolean; xp: number; cheddar: number; gift: number; foe: boolean; opened: number; top: boolean; combo: number; }

/** A whole game from start to finish, over everything else: pick a level, face the rival, play, collect. */
export function Stage({ id, seed, onClose }: { id: GameId; /** Set for the daily challenge, so everyone gets the same round. */ seed?: string; onClose: () => void }) {
  const [grow] = useState(growth), g = gameById(id)!, daily = !!seed, save = usePlay(), wins = save.wins[id] ?? [], open = openTo(save, id), look = useHero((h) => h.look), coins = useGame((x) => x.cheddar), fire = useHeat((h) => h.on && isFire(h));
  const [level, setLevel] = useState(daily ? 9 : open), [phase, setPhase] = useState<"in" | "vs" | "go" | "end">("in"), [n, setN] = useState(0), [end, setEnd] = useState<End | null>(null), [bring, setBring] = useState<Boost | null>(null), row = useRef<HTMLDivElement>(null), timer = useRef(0);
  const foe = daily ? null : rivalOf(level), twist = daily ? null : twistOf(id, level), target = daily ? 0 : targetOf(id, level), free = save.boost !== dayKey(), price = (b: Boost) => (free ? 0 : BOOSTS.find((x) => x.id === b)!.price);
  const r = useMemo(() => rng(daily && n <= 1 ? seed! : `${id}:${n}:${Date.now()}`), [n]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [onClose]);
  useEffect(() => { startMusic("play"); return () => { stopMusic(); coolDown(); clearTimeout(timer.current); }; }, []);
  useEffect(() => { if (phase === "in") row.current?.querySelector<HTMLElement>("[aria-checked=true]")?.scrollIntoView({ inline: "center", block: "nearest" }); }, [phase]);
  const go = () => { clearTimeout(timer.current); play("go"); setPhase("go"); };
  const start = (at = level) => {
    const b = bring && coins >= price(bring) ? bring : null, t = daily ? null : twistOf(id, at); if (b) { if (free) usePlay.setState({ boost: dayKey() }); else useGame.getState().reward({ cheddar: -price(b) }); }
    lightUp({ slow: SLOW.has(id), target: daily ? 0 : targetOf(id, at), shield: b === "shield" ? 2 : 0, times: (b === "double" ? 2 : 1) * (t === "gold" ? 2 : 1), from: t === "hot" ? 2 : 1, pace: (b === "slow" ? 0.8 : 1) * (t === "fast" ? 1.16 : 1) });
    setLevel(at); setBring(null); setEnd(null); setN(n + 1);
    if (daily) { go(); return; } play(t === "boss" ? "growl" : "whoosh"); setPhase("vs"); timer.current = window.setTimeout(go, isCalm() ? 900 : 1500);
  };
  const finish = (score: number, note: string) => {
    const s = Math.max(0, Math.min(1, score)), h = settle(s), beat = h.target > 0 && h.pts >= h.target, won = scoreGame(id, s, daily && n === 1, undefined, daily ? undefined : { level, pts: h.pts, beat });
    setEnd({ score: s, note, pts: h.pts, beat, combo: h.best, ...won }); setPhase("end"); useHeat.setState({ on: false }); play(s >= 0.55 ? "win" : "tap"); if (s >= 0.78 || beat) confetti(s >= 0.93 ? 1.6 : 0.8);
  };
  const k = end ? stars(end.score) : 0;
  return (
    <motion.div className={`play-stage ${fire ? "fire" : ""}`} role="dialog" aria-modal="true" aria-label={g.name} style={artVars(g.hue)} {...grow}>
      <header><IconBtn label="Close" tone="standard" onClick={onClose}><Close size={24} /></IconBtn><b>{g.name}</b>{daily ? <span className="tag">Today's challenge</span> : phase === "in" ? <span className="earned"><span><Cheddar size={18} />{coins}</span></span> : <span className="tag">Level {level}</span>}</header>
      {phase === "go" && <HeatBar foe={foe} />}
      <AnimatePresence mode="wait">
        {phase === "end" && end ? (
          <motion.main key={`end${n}`} className="play-end" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={glide}>
            <Stars n={k} size={52} /><h1>{end.score < 0.55 ? SAY[0] : !daily && level === LEVELS ? "You finished every level" : SAY[k]}</h1>
            <motion.b className="end-pts num" initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={pop}><Count to={end.pts} /></motion.b>
            {foe && <motion.div className="end-foe" initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ ...glide, delay: 0.35 }}><Cast who={foe} size={52} mad={end.beat} /><span>{end.beat ? `You beat ${CAST[foe].name}` : `${CAST[foe].name} had ${target.toLocaleString("en-US")}`}</span></motion.div>}
            <div className="earned">{end.top && <span>New best</span>}<span><Bolt size={18} />+{end.xp}</span>{end.cheddar > 0 && <span><Cheddar size={18} />+{end.cheddar}</span>}{end.combo > 2 && <span>{end.combo} in a row</span>}</div>
            <p className="end-learn">{end.note}</p>
            <div className="end-btns">{!daily && k > 0 && level < LEVELS ? <><Btn tone="hue" onClick={() => start(level + 1)}>Level {level + 1}</Btn><Btn tone="white" onClick={() => start(level)}>Play again</Btn></> : <Btn tone="hue" onClick={() => start(level)}>{k ? "Play again" : "Try again"}</Btn>}<Btn tone="ghost" onClick={() => (daily ? onClose() : setPhase("in"))}>{daily ? "Done" : "All levels"}</Btn></div>
            <SponsorSlot place="results" />
          </motion.main>
        ) : phase === "go" ? (
          <motion.main key={`go${n}`} className="play-game" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={glide}><Suspense fallback={<div className="loading"><Loading size={56} /></div>}><g.View r={r} lv={level} brief={false} tag="" onEnd={finish} /></Suspense></motion.main>
        ) : phase === "vs" && foe ? (
          <motion.main key={`vs${n}`} className="versus" onPointerDown={go} exit={{ opacity: 0, scale: 1.1, transition: { duration: 0.14 } }}>
            <div className="versus-faces"><motion.span initial={{ x: -160, rotate: -12 }} animate={{ x: 0, rotate: -3 }} transition={pop}><Hero look={look} size={128} bust mood="smug" still /></motion.span><motion.b initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...pop, delay: 0.2 }}>vs</motion.b><motion.span initial={{ x: 160, rotate: 12 }} animate={{ x: 0, rotate: 3 }} transition={pop}><Cast who={foe} size={122} mad={twist === "boss"} /></motion.span></div>
            <motion.h1 initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...glide, delay: 0.1 }}>{twist ? TWISTS[twist].name : `Level ${level}`}</motion.h1><p>{twist ? TWISTS[twist].say : `Beat ${target.toLocaleString("en-US")} points.`}</p>
          </motion.main>
        ) : (
          <motion.main key="in" className="play-in" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -30 }} transition={{ duration: 0.16 }}>
            <div className="play-poster"><motion.div initial={{ scale: 0.7, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ ...pop, delay: 0.12 }}><GameArt id={id} /></motion.div></div>
            <h1>{ASK[id]}</h1><p>{HOW[id]}</p>
            {!daily && <>
              <div className="ladder-row" ref={row} role="radiogroup" aria-label="Level">{Array.from({ length: LEVELS }, (_, i) => i + 1).map((l) => <button key={l} role="radio" aria-checked={l === level} aria-label={`Level ${l}${l > open ? ", locked" : `, ${wins[l - 1] ?? 0} stars`}`} disabled={l > open} className={l % 5 === 0 ? "boss" : ""} onClick={() => { play("tick"); buzz(5); setLevel(l); }}><span className="num">{l}</span>{l > open ? <Lock size={15} /> : <Stars n={wins[l - 1] ?? 0} size={13} />}</button>)}</div>
              {foe && <motion.div key={level} className="foe-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={glide}><Cast who={foe} size={64} mad={twist === "boss"} /><b>{twist ? TWISTS[twist].name : `Beat ${CAST[foe].name}`}</b><p>{twist ? `${TWISTS[twist].say} ` : ""}{CAST[foe].name} scored {target.toLocaleString("en-US")} here.</p></motion.div>}
            </>}
            <div className="boosts" role="group" aria-label="Boosts">{BOOSTS.filter((b) => b.id !== "slow" || TIMED.has(id)).map((b) => <button key={b.id} aria-pressed={bring === b.id} aria-label={`${b.name}. ${b.say}. ${free ? "Free today" : `${b.price} cheddar`}`} title={b.say} disabled={coins < price(b.id)} onClick={() => { play("pop"); setBring(bring === b.id ? null : b.id); }}>{b.name}<small>{free ? "Free today" : <><Cheddar size={14} />{b.price}</>}</small></button>)}</div>
            <Btn full big tone="hue" onClick={() => start()}>{daily ? "Play" : `Play level ${level}`}</Btn>
          </motion.main>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

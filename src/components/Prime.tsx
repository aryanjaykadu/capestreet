import { Suspense, lazy } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Prime } from "../data/course";
import { play } from "../lib/juice";
import { useEffect } from "react";
import { quiet, speaks, talk } from "../ask/voice";
import { Pic } from "./Pic";
import { Pip } from "./Pip";
import { Speaker } from "./Icons";
import { glide, pop } from "./ui";
import "./prime.css";
const FilmButton = lazy(() => import("../film/Shelf").then((m) => ({ default: m.FilmButton })));

/** A gentle card: a picture story, new words, or a sum worked through. `step` counts the taps so far. */
export function PrimeCard({ p, title, step }: { p: Prime; title: string; step: number }) {
  useEffect(() => quiet, [step]);
  if (p.k === "show") {
    const [text, pic] = p.steps[Math.min(step, p.steps.length - 1)];
    return (
      <div className="prime">
        <h2 className="prime-top">{title}</h2>
        <div className="prime-pic"><AnimatePresence mode="wait"><motion.div key={step} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.16 }}><Pic is={pic} /></motion.div></AnimatePresence></div>
        <div className="prime-say"><Pip bust size={62} mood={step ? "happy" : "idle"} /><motion.p key={step} initial={{ opacity: 0, scale: 0.9, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={pop}>{text}</motion.p></div>
        <div className="prime-foot"><div className="prime-dots" role="img" aria-label={`Picture ${step + 1} of ${p.steps.length}`}>{p.steps.map((_, i) => <i key={i} className={i <= step ? "on" : ""} />)}</div>{speaks("en") && <button className="prime-ear" aria-label="Read it to me" onClick={() => { play("tap"); talk(text, "en", { end: () => {} }); }}><Speaker size={22} /></button>}</div>
        {p.skill && step === p.steps.length - 1 && <div className="prime-film"><Suspense fallback={null}><FilmButton skill={p.skill} /></Suspense></div>}
      </div>);
  }
  if (p.k === "words") return (
    <div className="prime">
      <h2 className="prime-top">{title}</h2>
      <div className="prime-words">{p.words.slice(0, step + 1).map(([w, d]) => <motion.div key={w} layout initial={{ opacity: 0, y: 30, rotate: -3 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={pop}><b>{w}</b><p>{d}</p></motion.div>)}</div>
    </div>);
  return (
    <div className="prime">
      <h2 className="prime-top">{title}</h2>
      <div className="prime-work"><p>{p.q}</p>
        <ol>{p.lines.slice(0, step).map((l, i) => <motion.li key={i} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={glide}>{l}</motion.li>)}</ol>
        <AnimatePresence>{step >= p.lines.length && <motion.strong className="num" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...pop, delay: 0.25 }}>{p.a}</motion.strong>}</AnimatePresence>
        {!step && <em>What would you do? Have a think, then tap to see.</em>}
      </div>
    </div>);
}

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Btn, Count, IconBtn, Segments, glide, pop } from "../../components/ui";
import { Bolt, Check, Cheddar, Close } from "../../components/Icons";
import { Shape } from "../../m3/shapes";
import { Slider } from "../../m3/Slider";
import { buzz, confetti, play } from "../../lib/juice";
import { useNav } from "../../nav";
import { artVars } from "../art";
import { clamp } from "../logic";
import { Stars } from "../Stage";
import { scoreCase, stars, usePlay } from "../store";
import type { Case, Scene } from "./data";
import { startSkill } from "./next";

const STAKE = [{ id: "5", label: "Unsure" }, { id: "10", label: "Fairly sure" }, { id: "20", label: "Certain" }] as const;
const KIND = { doc: "Evidence", chart: "The numbers", guess: "Work it out", call: "Your call" };
/** The most a case can pay: 10 for each finding, 20 for each staked decision. */
const best = (c: Case) => c.scenes.reduce((n, s) => n + (s.t === "call" ? 20 : 10), 0);

export function CaseFile({ c, onClose }: { c: Case; onClose: () => void }) {
  const [at, setAt] = useState(-1), [trust, setTrust] = useState(0), [won, setWon] = useState<{ xp: number; cheddar: number; score: number } | null>(null), past = usePlay((s) => s.cases[c.id]), top = useRef<HTMLElement>(null);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [onClose]);
  useEffect(() => { top.current?.scrollTo(0, 0); }, [at]);
  const next = () => { play("tap"); if (at + 1 < c.scenes.length) return setAt(at + 1); const score = clamp(trust / best(c)); setWon({ ...scoreCase(c, score), score }); setAt(at + 1); play("win"); if (score > 0.7) confetti(1.2); };
  const s = c.scenes[at];
  return (
    <motion.div className="play-stage" role="dialog" aria-modal="true" aria-label={c.title} style={artVars(c.hue)} initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 260, damping: 30 }}>
      <header><IconBtn label="Close" tone="standard" onClick={onClose}><Close size={24} /></IconBtn>{s ? <div className="gm-pips" aria-label={`Scene ${at + 1} of ${c.scenes.length}`}>{c.scenes.map((_, i) => <i key={i} className={i < at ? "ok" : i === at ? "now" : ""} />)}</div> : <b>Case file</b>}<span className="trust"><small>Reputation</small><b className="num"><Count to={trust} /></b></span></header>
      <main ref={top}>
        <AnimatePresence mode="wait">
          {at < 0 ? (
            <motion.div key="in" className="case case-in" exit={{ opacity: 0, y: -30 }} transition={{ duration: 0.16 }}>
              <div className="case-cover"><motion.strong className="num" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...pop, delay: 0.1 }}>{c.year}</motion.strong><span>{c.place}</span></div>
              <h1>{c.title}</h1><p className="case-hook">{c.hook}</p><p>{c.role}</p><p className="muted">The company, the figures and the ending are real. Your part in it is invented. Read the evidence, then stake your reputation.</p>{past !== undefined && <Stars n={stars(past)} size={26} />}
              <Btn full big tone="hue" onClick={next}>Open the file</Btn>
            </motion.div>
          ) : s ? <motion.div key={at} className="case" initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -60, opacity: 0 }} transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}><SceneView s={s} onPay={(n) => setTrust((t) => Math.max(0, t + n))} onNext={next} last={at + 1 === c.scenes.length} /></motion.div>
          : won && (
            <motion.div key="end" className="case" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={glide}>
              <div className="case-score"><Shape is={won.score > 0.77 ? "sunny" : "cookie9"} size={132}><b className="num"><Count to={Math.round(won.score * 100)} /></b></Shape><div><h1>Case closed</h1><Stars n={stars(won.score)} size={28} /><div className="earned"><span><Bolt size={18} />+{won.xp}</span>{won.cheddar > 0 && <span><Cheddar size={18} />+{won.cheddar}</span>}</div></div></div>
              <h2>What really happened</h2><ol className="case-truth">{c.truth.map((t) => <li key={t}>{t}</li>)}</ol>
              <h2>Take it with you</h2><div className="case-learn">{c.learn.map((t) => <p key={t}><Check size={20} />{t}</p>)}</div>
              <div className="two"><Btn tone="white" onClick={() => { onClose(); startSkill(c.skills); }}>Learn the idea</Btn><Btn tone="hue" onClick={onClose}>Done</Btn></div>
            </motion.div>)}
        </AnimatePresence>
      </main>
    </motion.div>
  );
}

function SceneView({ s, onPay, onNext, last }: { s: Scene; onPay: (n: number) => void; onNext: () => void; last: boolean }) {
  const [picked, setPicked] = useState<number[]>([]), [guess, setGuess] = useState(s.t === "guess" ? s.start : 0), [stake, setStake] = useState<"5" | "10" | "20">("10"), [out, setOut] = useState<{ n: number; note: string } | null>(null), box = useRef<HTMLDivElement>(null), done = !!out;
  useEffect(() => { if (out) { const t = setTimeout(() => box.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 200); return () => clearTimeout(t); } }, [out]);
  const flip = (i: number) => { if (done) return; play("tick"); buzz(6); setPicked(s.t === "doc" ? (picked.includes(i) ? picked.filter((x) => x !== i) : [...picked, i]) : [i]); };
  const settle = () => {
    let n = 0, note = "";
    if (s.t === "doc") { const flags = s.lines.filter((l) => l.flag).length, hit = picked.filter((i) => s.lines[i].flag).length; n = Math.round(10 * clamp((hit - (picked.length - hit) * 0.7) / flags)); note = s.why; }
    if (s.t === "chart") { n = Math.round(10 * clamp(1 - Math.abs(picked[0] - s.a) * 0.6)); note = s.why; }
    if (s.t === "guess") { n = Math.round(10 * clamp(1 - (Math.abs(guess - s.truth) - s.free) / (s.free * 5))); note = s.why; }
    if (s.t === "call") { const o = s.options[picked[0]]; n = Math.round((o.score * 2 - 1) * +stake); note = o.then; }
    setOut({ n, note }); onPay(n); play(n > 4 ? "right" : "wrong"); buzz(n > 4 ? 14 : [30, 40, 30]);
  };
  return (
    <>
      <small className="case-kind">{KIND[s.t]}</small><p className="case-story">{s.story}</p>
      {s.t === "doc" && <section className="doc"><header>{s.from}</header>{s.lines.map((l, i) => <button key={l.text} disabled={done} aria-pressed={picked.includes(i)} className={`${picked.includes(i) ? "on" : ""} ${done ? (l.flag ? "flag" : picked.includes(i) ? "miss" : "") : ""}`} onClick={() => flip(i)}>{l.text}</button>)}</section>}
      {s.t === "chart" && <Columns s={s} on={picked[0]} done={done} onPick={flip} />}
      <h2 className="case-ask">{s.ask}</h2>
      {s.t === "guess" && <div className="case-guess"><strong className="num">{s.fmt(guess)}</strong><Slider size="l" stops={false} disabled={done} aria-label={s.ask} value={guess} min={s.min} max={s.max} step={s.step} onChange={(_, v) => setGuess(v)} bubble={s.fmt} color="var(--h)" />{done && <p className="gm-tip">The answer is <b>{s.fmt(s.truth)}</b></p>}</div>}
      {s.t === "call" && <div className="ex-stack">{s.options.map((o, i) => <button key={o.say} disabled={done} aria-pressed={picked[0] === i} className={`opt ${picked[0] === i ? (done ? (o.score > 0.5 ? "right" : "wrong") : "on") : done && o.score === 1 ? "right" : ""}`} onClick={() => flip(i)}>{o.say}</button>)}</div>}
      {!done && <div className="gm-dock">{s.t === "call" && <><p className="gm-tip">How much of your reputation goes on it? Win or lose {stake}.</p><Segments value={stake} onChange={setStake} label="How sure are you" options={[...STAKE]} /></>}<Btn full tone="hue" disabled={s.t !== "guess" && !picked.length} onClick={settle}>{s.t === "doc" ? "Mark these" : s.t === "call" ? "Decide" : "Lock it in"}</Btn></div>}
      {out && <motion.div ref={box} className={`gm-after ${out.n > 4 ? "ok" : "no"}`} aria-live="polite" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={glide}><div><b>{out.n ? `${out.n > 0 ? "+" : "−"}${Math.abs(out.n)} reputation` : "No reputation gained"}</b><p>{out.note}</p></div><Btn full quiet tone={out.n > 4 ? "good" : "bad"} onClick={onNext}>{last ? "Close the case" : "Go on"}</Btn></motion.div>}
    </>
  );
}

function Columns({ s, on, done, onPick }: { s: Extract<Scene, { t: "chart" }>; on?: number; done: boolean; onPick: (i: number) => void }) {
  const top = Math.max(...s.points.map((p) => p[1]));
  return <section className="cols"><header>{s.title}</header><div>{s.points.map(([k, v], i) => <button key={k} disabled={done} aria-pressed={on === i} aria-label={`${k}, ${s.fmt(v)}`} className={done ? (i === s.a ? "right" : on === i ? "wrong" : "") : on === i ? "on" : ""} onClick={() => onPick(i)}><b className="num">{s.points.length > 7 ? v : s.fmt(v)}</b><span><motion.i initial={{ height: 0 }} animate={{ height: `${Math.max(2, (v / top) * 100)}%` }} transition={{ ...glide, delay: i * 0.05 }} /></span><small>{k}</small></button>)}</div></section>;
}
export const openCase = (id: string) => useNav.getState().open({ play: `case:${id}` });

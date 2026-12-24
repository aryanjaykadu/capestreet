import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { Btn, IconBtn, glide } from "../components/ui";
import { Close, Play, Redo, Speaker } from "../components/Icons";
import { growth } from "../components/Fly";
import { Slider } from "../m3/Slider";
import { buzz, isCalm, play } from "../lib/juice";
import { quiet, speaks, talk } from "../ask/voice";
import { H, W, beatAt, type Film } from "./engine";
import "./film.css";

/** Plays a film. It stops when the learner takes hold of time or of the knob, and carries on when they let go. */
export function Screen({ film: f, start = true }: { film: Film; start?: boolean }) {
  const calm = isCalm(), [k, setK] = useState(f.knob.start), [t, setT] = useState(0), [on, setOn] = useState(start && !calm), [aloud, setAloud] = useState(false), clock = useRef(0), beats = f.beats(k), i = beatAt(beats, t), over = t >= f.secs, was = useRef(0);
  useEffect(() => { if (!on) return; let raf = 0, last = performance.now(); clock.current = t; const go = (now: number) => { clock.current = Math.min(f.secs, clock.current + Math.min(0.1, (now - last) / 1000)); last = now; setT(clock.current); if (clock.current >= f.secs) setOn(false); else raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); return () => cancelAnimationFrame(raf); }, [on]);
  useEffect(() => { if (was.current !== i) { was.current = i; if (on) { play("tick", i); buzz("tick"); } } if (aloud) talk(beats[i].say, "en", { end: () => {} }); }, [i, aloud]);
  useEffect(() => quiet, []);
  const jump = (n: number) => { play("flip"); setOn(false); setT(Math.min(f.secs, n >= beats.length ? f.secs : (beats[n + 1]?.at ?? f.secs + 0.01) - 0.01)); };
  const turn = (v: number) => { setK(v); if (t < f.secs) setOn(false); };
  return <div className="reel"><svg viewBox={`0 0 ${W} ${H}`} className="reel-pic" role="img" aria-label={`${f.title}. ${beats.map((b) => b.say).join(" ")}`}>{f.draw(t, k)}</svg>
    <p className="reel-say" aria-live="polite"><motion.span key={`${i}${beats[i].say}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={glide}>{beats[i].say}</motion.span></p>
    <div className="reel-time"><button className="reel-go" aria-label={on ? "Pause" : over ? "Play it again" : "Play"} onClick={() => { play("tap"); if (over) { setT(0); clock.current = 0; } setOn(!on); }}>{on ? <svg viewBox="0 0 24 24" width="24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" strokeWidth="5" strokeLinecap="round" /></svg> : over ? <Redo size={24} /> : <Play size={24} />}</button>
      <Slider aria-label="Move through the film" quiet bubble={false} min={0} max={f.secs} step={0.05} value={t} getAriaValueText={() => beats[i].say} onChange={(_, v) => { setOn(false); setT(v); }} />
      {speaks("en") && <IconBtn label={aloud ? "Stop reading aloud" : "Read it aloud"} pressed={aloud} onClick={() => { if (aloud) quiet(); setAloud(!aloud); }}><Speaker size={22} /></IconBtn>}</div>
    {calm && <div className="reel-steps"><Btn small tone="ghost" disabled={i === 0} onClick={() => jump(i - 1)}>Back</Btn><Btn small disabled={over} onClick={() => jump(i + 1)}>Next step</Btn></div>}
    <div className="reel-knob"><span><b>{f.knob.label}</b><strong className="num">{f.knob.show(k)}</strong></span><Slider aria-label={f.knob.label} size="s" min={f.knob.min} max={f.knob.max} step={f.knob.step} value={k} getAriaValueText={f.knob.show} onChange={(_, v) => turn(v)} onChangeCommitted={() => { if (!calm && t < f.secs) setOn(true); }} /><small>Change this and the story changes with it.</small></div></div>;
}
export function FilmSheet({ film, onClose }: { film: Film; onClose: () => void }) {
  const [grow] = useState(growth);
  useEffect(() => { document.body.classList.add("locked"); const e = (x: KeyboardEvent) => { if (x.key === "Escape") { x.stopPropagation(); onClose(); } }; addEventListener("keydown", e, true); return () => { document.body.classList.remove("locked"); removeEventListener("keydown", e, true); }; }, []);
  return createPortal(<motion.div className="reel-box" role="dialog" aria-modal="true" aria-label={film.title} {...grow}><header><IconBtn label="Close" onClick={onClose}><Close size={22} /></IconBtn><h1>{film.title}</h1></header><Screen film={film} /></motion.div>, document.body);
}

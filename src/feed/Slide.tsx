import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { hueVars, pop } from "../components/ui";
import { Halt, Speaker } from "../components/Icons";
import { burst } from "../components/Fx";
import { buzz, isCalm, play } from "../lib/juice";
import { quiet, speaks, talk } from "../ask/voice";
import { CardView, type Mark } from "./cards";
import { hueOf, nameOf, sayOf, type Card } from "./deck";
import { keep, useFeed } from "./store";

const TAG = { new: "New to you", fading: "Slipping away", going: "You've started this" };
const line = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;
export const Flag = ({ on, size = 24 }: { on?: boolean; size?: number }) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path d="M6 5.500A2.500 2.500 0 0 1 8.500 3h7A2.500 2.500 0 0 1 18 5.500V21l-6-4.500L6 21Z" {...line} fill={on ? "currentColor" : "none"} /></svg>;
const Down = () => <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" {...line} /></svg>;

/** Voices can arrive a moment after the page does. */
export function useVoice() { const [on, set] = useState(() => speaks("en")); useEffect(() => { if (on || typeof speechSynthesis === "undefined") return; const f = () => set(speaks("en")); speechSynthesis.addEventListener?.("voiceschanged", f); f(); return () => speechSynthesis.removeEventListener?.("voiceschanged", f); }, [on]); return on; }

/** One card, filling the screen. */
export function Slide({ c, on, mark, done, onLearn, onNext, hint }: { c: Card; on: boolean; mark?: Mark; done: (right: boolean | null, pick?: number) => void; onLearn: () => void; onNext: () => void; hint?: boolean }) {
  const last = c.k === "story" ? c.steps.length - 1 : 0, [step, go] = useState(mark && c.k === "story" ? last : 0), saved = useFeed((s) => s.saved.some((x) => x.id === c.id)), aloud = useFeed((s) => s.aloud), voice = useVoice(), tap = useRef({ at: 0, x: 0, y: 0 });
  const over = !!mark && c.k !== "story", reads = on && aloud && voice, end = useRef(done); end.current = done;
  useEffect(() => { if (on && c.k === "story" && step >= last && !mark) end.current(null); }, [on, step, !!mark]);
  // The story turns its own pages: when the voice has finished, or after about as long as it takes to read.
  useEffect(() => {
    if (!on) return; const next = () => { if (c.k === "story" && step < last) { play("flip"); go(step + 1); } };
    if (reads) { talk(sayOf(c, step, over), "en", { end: () => { if (c.k === "story") next(); } }); return quiet; }
    if (c.k !== "story" || step >= last || isCalm()) return; const t = setTimeout(next, 1700 + c.steps[step][0].length * 58); return () => clearTimeout(t);
  }, [on, reads, step, over]);
  const save = (want?: boolean) => { const now = keep(c, want); play(now ? "star" : "off"); return now; };
  /** Two quick taps in the same place save the card. Buttons keep their own taps, except the word, which would only turn back over. */
  const twice = (e: MouseEvent) => {
    const b = (e.target as Element).closest("button, [role=slider], .sl"), was = tap.current; if (b && !b.hasAttribute("data-two")) { tap.current.at = 0; return; }
    if (e.timeStamp - was.at < 320 && Math.hypot(e.clientX - was.x, e.clientY - was.y) < 40) { e.stopPropagation(); e.preventDefault(); tap.current = { at: 0, x: 0, y: 0 }; save(true); burst(e.clientX, e.clientY, "", 0.8); } else tap.current = { at: e.timeStamp, x: e.clientX, y: e.clientY };
  };
  return <div className="fd-in" style={hueVars(hueOf(c.skill))} onClickCapture={twice}>
    <p className="fd-topic"><b>{nameOf(c.skill)}</b>{c.tag && <span>{TAG[c.tag]}</span>}</p>
    <div className="fd-body"><div className={`fd-card is-${c.k}`}><CardView c={c} on={on} mark={mark} done={done} step={step} go={go} /></div></div>
    <Foot onNext={onNext} hint={hint} ready={!!mark}><button className="fd-learn ripple" onClick={() => { buzz(); onLearn(); }}>Learn this properly</button>
      {voice && <button className="fd-act ripple" aria-label={aloud ? "Stop reading to me" : "Read to me"} aria-pressed={aloud} onClick={() => { play(aloud ? "off" : "on"); useFeed.setState({ aloud: !aloud }); }}>{aloud ? <Halt size={24} /> : <Speaker size={24} />}</button>}
      <button className="fd-act ripple" aria-label={saved ? "Take out of saved" : "Save this card"} aria-pressed={saved} onClick={() => save()}><motion.span key={String(saved)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={pop}><Flag on={saved} /></motion.span></button></Foot>
  </div>;
}
function Foot({ children, onNext, hint, ready }: { children: ReactNode; onNext: () => void; hint?: boolean; ready: boolean }) {
  return <div className="fd-foot">{hint && <p className="fd-hint">Swipe up for the next one. Tap twice to save.</p>}<div>{children}<button className={`fd-act next ripple ${ready ? "ready" : ""}`} aria-label="Next card" onClick={onNext}><Down /></button></div></div>;
}

/** Someone else's card. If there turns out to be nothing in it, it takes itself away. */
export function Between({ node, onEmpty, onNext }: { node: ReactNode; onEmpty: () => void; onNext: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const t = setTimeout(() => { if (!box.current?.childElementCount) onEmpty(); }, 700); return () => clearTimeout(t); }, []);
  return <div className="fd-in"><p className="fd-topic"><b>Sponsor</b></p><div className="fd-body"><div className="fd-card fd-ad" ref={box}>{node}</div></div><Foot onNext={onNext} ready><span className="fd-gap" /></Foot></div>;
}

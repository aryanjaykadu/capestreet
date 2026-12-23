import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { growth } from "../components/Fly";
import { Btn, Count, IconBtn, hueVars, pop } from "../components/ui";
import { Check, Close } from "../components/Icons";
import { Pip } from "../components/Pip";
import { Slider } from "../m3/Slider";
import { confetti, isCalm, play } from "../lib/juice";
import { useGame } from "../store";
import { getHistory, getQuotes } from "../trade/feed";
import { change, homeCurrency } from "../trade/format";
import { curOf, heldSyms, useTrade } from "../trade/store";
import { startLevel } from "../screens/start";
import { bellSymbols, indexOf, ring, type Bell as Today, type Home } from "./today";
import { rang, useBell } from "./store";
import "./bell.css";

/** India or the US, from the account you trade with, or else where you are. */
function homeNow(): Home { const t = useTrade.getState(), a = t.accounts.find((x) => x.id === t.active) ?? t.accounts[0]; return (a ? curOf(a) : homeCurrency()) === "INR" || useGame.getState().settings.lang.startsWith("hi") ? "india" : "us"; }
const tone = (n: number) => (Math.abs(n) < 0.005 ? "" : n > 0 ? "up" : "down");

function Line({ points, base, w = 340, h = 150, up, slow }: { points: number[]; base?: number; w?: number; h?: number; up: boolean; slow?: boolean }) {
  const d = useMemo(() => { const all = base ? [...points, base] : points, lo = Math.min(...all), span = Math.max(...all) - lo || 1, x = (i: number) => (i / Math.max(1, points.length - 1)) * w, y = (v: number) => h - 8 - ((v - lo) / span) * (h - 16); return { line: points.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(""), base: base ? y(base) : 0 }; }, [points, base, w, h]);
  if (points.length < 2) return null;
  return <svg className={`bl-line ${up ? "up" : "down"}`} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">{base ? <path d={`M0 ${d.base}H${w}`} className="bl-base" /> : null}<motion.path d={d.line} initial={{ pathLength: isCalm() ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: slow ? 1.4 : 0.6, ease: [0.3, 0, 0.2, 1] }} /></svg>;
}
/** The brass bell. It swings from the top, and the clapper follows a beat late. */
function Brass({ on, onTap }: { on: boolean; onTap: () => void }) {
  return <button className="bl-bell" aria-label="Ring the bell" data-still onClick={onTap}><motion.svg viewBox="0 0 200 220" style={{ transformOrigin: "100px 18px" }} animate={on ? { rotate: [0, 24, -21, 16, -11, 6, 0] } : { rotate: [-2.5, 2.5, -2.5] }} transition={on ? { duration: 1.5, ease: "easeInOut" } : { duration: 3, repeat: Infinity, ease: "easeInOut" }}>
    <g stroke="#17122B" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round"><path d="M82 26a18 18 0 1 1 36 0v14H82Z" fill="#E09A12" /><motion.g style={{ transformOrigin: "100px 60px" }} animate={on ? { rotate: [0, -26, 24, -18, 12, -6, 0] } : { rotate: [2, -2, 2] }} transition={on ? { duration: 1.6, ease: "easeInOut", delay: 0.06 } : { duration: 3, repeat: Infinity, ease: "easeInOut" }}><path d="M100 90v88" fill="none" /><circle cx="100" cy="188" r="16" fill="#B97200" /></motion.g>
      <path d="M100 38c34 0 50 26 52 62 2 34 8 48 26 62 6 5 3 14-5 14H27c-8 0-11-9-5-14 18-14 24-28 26-62 2-36 18-62 52-62Z" fill="#FFC22E" /><path d="M30 156h140" fill="none" stroke="#E09A12" /><path d="M74 66c-9 9-12 24-13 42" fill="none" stroke="#FFF1BF" strokeWidth="11" /></g></motion.svg></button>;
}

export function Bell({ onClose }: { onClose: () => void }) {
  const [grow] = useState(growth), [home] = useState(homeNow), [bell, setBell] = useState<Today | null>(null), [bad, setBad] = useState(false), [at, setAt] = useState(0), [swing, setSwing] = useState(false), [guess, setGuess] = useState(40), [shown, setShown] = useState(false), [pick, setPick] = useState<number | null>(null), [marks, setMarks] = useState<boolean[]>([]), kept = useBell(), lang = useGame((g) => g.settings.lang);
  const load = () => { setBad(false); const day = Math.floor(Date.now() / 86_400_000), t = useTrade.getState(), syms = bellSymbols(home, day, t.accounts.flatMap(heldSyms)); void Promise.all([getQuotes(syms), getHistory(indexOf(home)[0], "1y")]).then(([q, bars]) => { const b = ring(home, q, bars, day); if (b) setBell(b); else setBad(true); }).catch(() => setBad(true)); };
  useEffect(() => { load(); document.body.classList.add("locked"); return () => document.body.classList.remove("locked"); }, []);
  const steps = bell ? (["open", ...(bell.rare ? ["rare"] : []), "mover", "yours", "word"] as const) : [], step = at ? steps[at - 1] : "start", last = at === steps.length, right = marks.filter(Boolean).length;
  const next = () => { setShown(false); setPick(null); setAt(at + 1); play("flip"); }, mark = (ok: boolean) => { setMarks([...marks, ok]); play(ok ? "right" : "wrong", marks.filter(Boolean).length); setShown(true); };
  const start = () => { if (swing || !bell) return; setSwing(true); play("bell"); setTimeout(() => setAt(1), isCalm() ? 300 : 1250); };
  const finish = (go?: string) => { if (bell && rang(right, marks.length, bell.day)) { useGame.getState().reward({ xp: 15 + right * 5, cheddar: 5 }); play("win"); if (right === marks.length) confetti(0.8); } onClose(); if (go) setTimeout(() => startLevel(go), 380); };
  const date = new Date().toLocaleDateString(lang.startsWith("hi") ? "hi-IN" : lang === "es" ? "es-ES" : "en-GB", { weekday: "long", day: "numeric", month: "long" });
  const rare = bell?.rare, top = rare ? Math.max(...rare.bins) : 1;
  return (
    <motion.div className="lesson bell" style={hueVars("butter")} role="dialog" aria-label="The Bell" {...grow}>
      <header className="lesson-top"><IconBtn label="Close" onClick={onClose}><Close size={20} /></IconBtn><div className="bl-bars" role="img" aria-label={`Card ${Math.max(1, at)} of ${steps.length || 5}`}>{(steps.length ? steps : [0, 1, 2, 3, 4]).map((s, i) => <i key={String(s)} className={i < at - 1 ? "done" : i === at - 1 ? "now" : ""} />)}</div></header>
      <main className="lesson-main"><AnimatePresence mode="wait"><motion.section key={step} className={`bl bl-${step}`} initial={{ opacity: 0, x: at ? 44 : 0, scale: at ? 1 : 0.96 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: -44 }} transition={pop}>
        {step === "start" && <><Brass on={swing} onTap={start} /><h1>The Bell</h1><p className="bl-date">{date}</p><p>{bad ? "The market data source didn't answer." : bell ? "Today's real market, in five cards." : "Getting today's prices"}</p>{kept.run > 1 && kept.day !== bell?.day && <p className="bl-run"><b className="num">{kept.run}</b> bells in a row</p>}</>}
        {bell && step === "open" && <><h1>{bell.name} is <em className={tone(bell.ch)}>{bell.ch < 0 ? "down" : "up"}</em></h1><p className={`bl-big num ${tone(bell.ch)}`}><Count to={Math.abs(bell.ch)} digits={2} pre={bell.ch < 0 ? "−" : "+"} post="%" time={1.2} /></p><Line points={bell.spark} base={bell.prev} up={bell.ch >= 0} slow /><p>{bell.sign}1,000 in it at the last close is worth <b className="num">{bell.thousand}</b> {bell.when}.</p></>}
        {bell && rare && step === "rare" && <><h1>Is that a big day?</h1><p>The past year had <b className="num">{rare.of}</b> trading days. How many moved this much or more, up or down?</p>
          <div className={`bl-hist ${shown ? "on" : ""}`} aria-hidden="true">{rare.bins.map((n, i) => <i key={i} className={i === rare.at ? "me" : ""}><motion.b initial={false} animate={{ scaleY: shown ? Math.max(0.02, n / top) : 0.04 }} transition={{ ...pop, delay: shown ? Math.abs(i - 10) * 0.025 : 0 }} /></i>)}</div><div className="bl-axis num" aria-hidden="true"><span>−{rare.edge}%</span><span>0</span><span>+{rare.edge}%</span></div>
          {!shown ? <><p className="bl-n num" aria-live="polite">{guess} days</p><Slider aria-label="Number of days" value={guess} min={0} max={rare.of} onChange={(_, v) => { if (Math.floor(v / 5) !== Math.floor(guess / 5)) play("tick"); setGuess(v); }} color="var(--h)" /></> : <p role="status"><b className="num">{rare.bigger}</b> days. You said {guess}. {rare.bigger / rare.of < 0.1 ? "Days like this are rare." : rare.bigger / rare.of > 0.6 ? "This is a very ordinary day." : "It happens fairly often."}</p>}</>}
        {bell && step === "mover" && <><h1>Which moved the most {bell.when}?</h1><p>Up or down, only the size counts.</p><div className="bl-four">{bell.movers.map((m, i) => <button key={m.s} disabled={shown} className={`ripple ${shown ? (i === bell.top ? "yes" : i === pick ? "no" : "off") : ""}`} onClick={() => { setPick(i); mark(i === bell.top); }}><b>{m.name}</b>{shown ? <><Line points={m.spark} up={m.ch >= 0} w={120} h={40} /><span className={`num ${tone(m.ch)}`}>{change(m.ch)}</span></> : <small className="num">{m.price}</small>}</button>)}</div>{shown && <p role="status">{pick === bell.top ? "Right." : "Not quite."} {bell.movers[bell.top].name} moved {change(bell.movers[bell.top].ch)}.</p>}</>}
        {bell && step === "yours" && <><h1>What if it was yours?</h1><p>{bell.yours.q}</p><div className="bl-opts">{bell.yours.opts.map((o, i) => <button key={o} disabled={shown} className={`opt num ${shown ? (i === bell.yours.a ? "right" : i === pick ? "wrong" : "") : ""}`} onClick={() => { setPick(i); mark(i === bell.yours.a); }}>{o}</button>)}</div>{shown && <p role="status">{bell.yours.why}</p>}</>}
        {bell && step === "word" && <><Pip size={112} mood={right === marks.length ? "happy" : "smug"} gaze={false} /><h1>{bell.word.term}</h1><p>{bell.word.body}</p>{bell.also.length > 0 && <div className="bl-also">{bell.also.map((x) => <span key={x.name}><small>{x.name}</small><b className="num">{x.price}</b><i className={`num ${tone(x.ch)}`}>{change(x.ch)}</i></span>)}</div>}<p className="bl-score"><Check size={20} /><b className="num">{right} of {marks.length}</b> right</p></>}
      </motion.section></AnimatePresence></main>
      <footer className="lesson-foot"><div className="lesson-foot-in">
        {step === "start" ? (bad ? <Btn full tone="hue" onClick={load}>Try again</Btn> : <Btn full big tone="hue" quiet disabled={!bell || swing} onClick={start}>Ring it</Btn>)
          : last && bell ? <div className="two"><Btn full tone="white" onClick={() => finish()}>Done</Btn><Btn full tone="hue" onClick={() => finish(`${bell.word.skill}:1`)}>Learn it</Btn></div>
          : step === "rare" && !shown ? <Btn full tone="hue" quiet onClick={() => mark(!!rare && guess >= rare.band[0] && guess <= rare.band[1])}>Lock it in</Btn>
          : <Btn full tone="hue" quiet disabled={(step === "mover" || step === "yours") && !shown} onClick={next}>Next</Btn>}
      </div></footer>
    </motion.div>);
}

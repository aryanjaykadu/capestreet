import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useMotionValue, useTransform } from "motion/react";
import { Btn, Count, glide, pop } from "../components/ui";
import { CAST, Cast } from "../components/Cast";
import { Pic } from "../components/Pic";
import { Pip } from "../components/Pip";
import { Slider } from "../m3/Slider";
import { buzz, isCalm, play } from "../lib/juice";
import type { Card } from "./deck";
import { doubling, type Kind } from "./bits";

/** What someone did with a card. `pick` is their answer, so the card looks the same when they scroll back. */
export interface Mark { right: boolean | null; pick: number; }
interface V<K extends Kind> { c: Extract<Card, { k: K }>; /** True while it's the card on screen. */ on: boolean; mark?: Mark; done: (right: boolean | null, pick?: number) => void; step: number; go: (step: number) => void; }

/** Letters and arrows work on the card you can see, unless you're in a sheet. */
function useKeys(on: boolean, f: (key: string) => void) { const now = useRef(f); now.current = f; useEffect(() => { if (!on) return; const k = (e: KeyboardEvent) => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector(".modal")) now.current(e.key); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [on]); }

/** Kind either way. A wrong answer costs nothing. */
function Why({ mark, good = "That's it", bad = "Not quite", children }: { mark?: Mark; good?: string; bad?: string; children: ReactNode }) {
  return <div role="status" className="fd-why-spot"><AnimatePresence>{mark && <motion.div className={`fd-why ${mark.right === null ? "" : mark.right ? "yes" : "no"}`} initial={{ opacity: 0, y: 22, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={pop}><b>{mark.right === false ? bad : good}</b><p>{children}</p></motion.div>}</AnimatePresence></div>;
}
const ring = (right: boolean) => play(right ? "right" : "wrong");

function Opts({ opts, a, on, mark, done, grid }: { opts: string[]; a: number; on: boolean; mark?: Mark; done: V<"choice">["done"]; grid?: boolean }) {
  const pick = (i: number) => { if (mark || i >= opts.length) return; ring(i === a); done(i === a, i); };
  useKeys(on && !mark, (k) => { const i = Number(k) - 1; if (i >= 0) pick(i); });
  return <div className={`fd-opts ${grid ? "grid" : ""}`}>{opts.map((o, i) => <motion.button key={o} disabled={!!mark} className={`opt ${mark ? (i === a ? "right" : i === mark.pick ? "wrong" : "off") : ""}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...pop, delay: i * 0.05 }} onClick={() => pick(i)}><span>{o}</span></motion.button>)}</div>;
}

function Story({ c, step, go }: V<"story">) {
  const n = c.steps.length, [text, pic] = c.steps[Math.min(step, n - 1)], move = (d: number) => { const to = Math.max(0, Math.min(n - 1, step + d)); if (to === step) return; play("flip"); go(to); };
  return <>
    <div className="fd-dots" role="img" aria-label={`Picture ${step + 1} of ${n}`}>{c.steps.map((_, i) => <i key={i} className={i <= step ? "on" : ""} />)}</div>
    <div className="fd-pic"><AnimatePresence mode="wait"><motion.div key={step} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.16 }}><Pic is={pic} /></motion.div></AnimatePresence>
      <button className="fd-zone back" aria-label="Previous picture" disabled={!step} onClick={() => move(-1)} /><button className="fd-zone" aria-label="Next picture" disabled={step >= n - 1} onClick={() => move(1)} /></div>
    <motion.p key={step} className="fd-big" aria-live="polite" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={glide}>{text}</motion.p>
    {step >= n - 1 && <button className="fd-link" onClick={() => { play("whoosh"); go(0); }}>Watch again</button>}
  </>;
}

const Choice = ({ c, on, mark, done }: V<"choice"> | V<"odd">) => <>{c.k === "odd" && <small className="fd-kind">Odd one out</small>}<h2 className="fd-q">{c.q}</h2><Opts opts={c.opts} a={c.a} on={on} mark={mark} done={done} /><Why mark={mark}>{c.why}</Why></>;

/** The clock is only for fun. When it runs out, nothing happens. */
const SECS = 15;
function Sum({ c, on, mark, done }: V<"sum">) {
  const [late, setLate] = useState(false), from = useRef(0), [quick, setQuick] = useState(false);
  useEffect(() => { if (!on || mark) return; from.current = performance.now(); setLate(false); const t = setTimeout(() => setLate(true), SECS * 1000); return () => clearTimeout(t); }, [on, !!mark]);
  return <><small className="fd-kind">In your head</small><h2 className="fd-q">{c.q}</h2>
    <div className="fd-clock" aria-hidden="true">{!mark && (late ? <span>No rush. The clock is only for fun.</span> : <i className={on ? "run" : ""} style={{ animationDuration: `${SECS}s` }} />)}</div>
    <Opts grid opts={c.opts} a={c.a} on={on} mark={mark} done={(r, i) => { setQuick(!!r && performance.now() - from.current < 6000); done(r, i); }} /><Why mark={mark} good={quick ? "Quick and right" : "That's it"}>{c.why}</Why></>;
}

function Truth({ c, on, mark, done }: V<"truth">) {
  const x = useMotionValue(0), rotate = useTransform(x, [-220, 220], [-14, 14]), lo = useTransform(x, [-100, -20], [1, 0]), ro = useTransform(x, [20, 100], [0, 1]);
  const say = (yes: boolean) => { if (mark) return; ring(yes === c.yes); done(yes === c.yes, +yes); };
  useKeys(on && !mark, (k) => { if (k === "ArrowLeft") say(false); if (k === "ArrowRight") say(true); });
  return <><small className="fd-kind">True or false?</small>
    <motion.div className={`fd-claim ${mark ? (c.yes ? "yes" : "no") : ""}`} style={{ x, rotate }} drag={mark ? false : "x"} dragSnapToOrigin dragElastic={0.7} dragConstraints={{ left: 0, right: 0 }} animate={{ scale: mark ? 0.97 : 1 }} transition={pop} onDragEnd={(_, i) => { if (i.offset.x < -80 || i.velocity.x < -600) say(false); else if (i.offset.x > 80 || i.velocity.x > 600) say(true); }}>
      <motion.i className="fd-stamp l" aria-hidden="true" style={{ opacity: lo }}>False</motion.i><motion.i className="fd-stamp r" aria-hidden="true" style={{ opacity: ro }}>True</motion.i>
      {mark && <motion.i className={`fd-stamp mid ${c.yes ? "r" : "l"}`} initial={{ scale: 2.2, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 1, rotate: -6 }} transition={pop}>{c.yes ? "True" : "False"}</motion.i>}
      <p>{c.line}</p></motion.div>
    <div className="fd-two">{[false, true].map((yes) => <button key={String(yes)} disabled={!!mark} className={`opt ${mark ? (yes === c.yes ? "right" : mark.pick === +yes ? "wrong" : "off") : ""}`} onClick={() => say(yes)}><span>{yes ? "True" : "False"}</span></button>)}</div>
    <Why mark={mark}>{c.why}</Why></>;
}

function Word({ c, mark, done }: V<"word">) {
  const [back, setBack] = useState(false);
  return <><small className="fd-kind">New word</small>
    <button className="fd-word" data-two onClick={() => { play("flip"); buzz("flip"); setBack(!back); if (!mark) done(null); }}><motion.span key={String(back)} initial={{ scaleX: 0.05 }} animate={{ scaleX: 1 }} transition={pop} className={back ? "back" : ""}>{back ? <><small>{c.word}</small><b>{c.means}.</b></> : <><strong>{c.word}</strong><em>Have a guess, then tap to see</em></>}</motion.span></button><span className="sr" role="status">{back ? `${c.word}: ${c.means}` : ""}</span></>;
}

function Who({ c, on, mark, done }: V<"who">) {
  const pick = (i: number) => { if (mark || i > 1) return; ring(i === c.a); done(i === c.a, i); };
  useKeys(on && !mark, (k) => { const i = Number(k) - 1; if (i >= 0) pick(i); });
  return <><h2 className="fd-q">One of them is wrong. Who?</h2><div className="fd-pair">{c.lines.map((l, i) => <motion.button key={l} disabled={!!mark} className={`fd-says ${i ? "flip" : ""} ${mark ? (i === c.a ? "caught" : "fine") : ""}`} initial={{ opacity: 0, x: i ? 40 : -40 }} animate={{ opacity: 1, x: 0 }} transition={{ ...glide, delay: i * 0.12 }} onClick={() => pick(i)}><Cast who={c.who[i]} size={76} /><span><small>{CAST[c.who[i]].name}</small>{l}</span></motion.button>)}</div><Why mark={mark} good="You caught it" bad="It was the other one">{c.why}</Why></>;
}

function Catch({ c, on, mark, done }: V<"catch">) {
  const pick = (i: number) => { if (mark || i >= c.lines.length) return; ring(i === c.a); done(i === c.a, i); };
  useKeys(on && !mark, (k) => { const i = Number(k) - 1; if (i >= 0) pick(i); });
  return <><h2 className="fd-q">Tap the part that's wrong</h2><div className="fd-scene"><motion.div animate={mark ? { rotate: [0, -7, 6, 0] } : {}} transition={{ duration: 0.4 }}><Cast who={c.who} size={96} /></motion.div><div>{c.lines.map((l, i) => <motion.button key={l} disabled={!!mark} className={`fd-bit ${mark ? (i === c.a ? "caught" : i === mark.pick ? "fine" : "off") : ""}`} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...pop, delay: 0.15 + i * 0.22 }} onClick={() => pick(i)}>{l}</motion.button>)}</div></div><Why mark={mark} good="You caught it" bad="That part's fine">{c.why}</Why></>;
}

function Bigger({ c, on, mark, done }: V<"bigger">) {
  const top = Math.max(...c.sides.map((s) => s.n)), pick = (i: number) => { if (mark || i > 1) return; ring(i === c.a); done(i === c.a, i); };
  useKeys(on && !mark, (k) => { const i = Number(k) - 1; if (i >= 0) pick(i); });
  return <><h2 className="fd-q">{c.q}</h2><div className="fd-sides">{c.sides.map((s, i) => <button key={s.label} disabled={!!mark} className={mark ? (i === c.a ? "win" : "lose") : ""} onClick={() => pick(i)}><i aria-hidden="true"><motion.u initial={false} animate={{ scaleY: mark ? Math.max(0.02, s.n / top) : 0 }} transition={{ ...glide, delay: i * 0.12 }} /></i><span><b>{s.label}</b>{mark && <motion.strong className="num" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...pop, delay: 0.2 }}>{s.show}</motion.strong>}</span></button>)}</div><Why mark={mark}>{c.why}</Why></>;
}

function Guess({ c, mark, done }: V<"number">) {
  const [v, set] = useState(mark?.pick ?? c.start), show = (n: number) => `${c.pre}${n.toLocaleString("en-US")}${c.post}`, span = c.max - c.min;
  return <><small className="fd-kind">Guess the number</small><h2 className="fd-q">{c.q}</h2><div className="fd-guess"><strong className="num">{mark ? <Count pre={c.pre} post={c.post} from={mark.pick} to={c.truth} /> : show(v)}</strong>
      <div className="fd-line"><Slider size="l" stops={false} bubble={show} disabled={!!mark} aria-label={c.q} getAriaValueText={show} value={v} min={c.min} max={c.max} step={c.step} color="var(--h)" onChange={(_, n) => set(n)} />{mark && <motion.i aria-hidden="true" style={{ left: `${((c.truth - c.min) / span) * 100}%` }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop} />}</div>
      {mark ? <p>You said <b className="num">{show(mark.pick)}</b></p> : <Btn full tone="hue" quiet onClick={() => { const ok = Math.abs(v - c.truth) <= c.near; ring(ok); done(ok, v); }}>Lock it in</Btn>}</div><Why mark={mark} good="So close, that counts" bad="Good guess. Now you know">{c.why}</Why></>;
}

function Case({ c, on, mark, done, step, go }: V<"case">) {
  const asks = step >= c.beats.length || !!mark;
  return <><div className="fd-file"><small>{c.place}</small><strong className="num">{c.year}</strong><b>{c.title}</b></div>
    {asks ? <><h2 className="fd-q">{c.q}</h2><Opts opts={c.opts} a={c.a} on={on} mark={mark} done={done} /><Why mark={mark}>{c.why}</Why></>
      : <><motion.p key={step} className="fd-big" aria-live="polite" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={glide}>{c.beats[step]}</motion.p><Btn full quiet tone="white" onClick={() => { play("flip"); go(step + 1); }}>{step ? "Then what?" : "What happened?"}</Btn><p className="fd-small">This really happened.</p></>}</>;
}

function Picture({ c, on, mark, done }: V<"picture">) {
  const pick = (i: number) => { if (mark || i > 1) return; ring(i === c.a); done(i === c.a, i); }; useKeys(on && !mark, (k) => { const i = Number(k) - 1; if (i >= 0) pick(i); });
  return <><small className="fd-kind">Which picture fits?</small><h2 className="fd-q">{c.line}</h2><div className="fd-pics">{c.pics.map((p, i) => <button key={p} disabled={!!mark} aria-label={`Picture ${i + 1}: ${p.replace(/^\w+ /, "").replace("->", "to")}`} className={mark ? (i === c.a ? "right" : i === mark.pick ? "wrong" : "off") : ""} onClick={() => pick(i)}><Pic is={p} /></button>)}</div><Why mark={mark}>{c.why}</Why></>;
}

/** Hold the button and the years tick by. Only the years: how much there is stays hidden until you let go. */
function Hold({ c, on, mark, done }: V<"hold">) {
  const [year, setYear] = useState(mark?.pick ?? 0), [held, hold] = useState(false), n = useRef(0), key = useRef(false), worth = (y: number) => Math.round(c.start * (1 + c.rate / 100) ** y), money = (v: number) => `${c.sign}${v.toLocaleString("en-US")}`, aim = Math.ceil(doubling(c.rate));
  const stop = () => { if (!held) return; hold(false); if (!n.current) return; const ok = Math.abs(n.current - aim) <= 1; ring(ok); done(ok, n.current); }, start = () => { if (mark || held) return; n.current = 0; setYear(0); play("on"); hold(true); };
  useEffect(() => { if (!held) return; const t = setInterval(() => { n.current++; setYear(n.current); play("tick"); if (n.current >= 40) stop(); }, 430); return () => clearInterval(t); }, [held]);
  useEffect(() => { if (!on) { hold(false); if (!mark) setYear(0); } }, [on]);
  return <><h2 className="fd-q">{money(c.start)} grows {c.rate}% a year. Hold the button, and let go when you think it has doubled.</h2>
    <div className={`fd-hold ${mark ? "over" : ""}`}><p className="num"><small>Year</small><strong>{mark?.pick ?? year}</strong></p>{mark ? <motion.p className="num" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={pop}><small>You have</small><strong>{money(worth(mark.pick))}</strong></motion.p>
      : <motion.button className={held ? "held" : ""} animate={{ scale: held ? 1.12 : 1 }} transition={pop} onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); start(); }} onPointerUp={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()} onKeyDown={(e) => { if (e.key !== " " && e.key !== "Enter") return; e.preventDefault(); e.stopPropagation(); key.current = true; if (!e.repeat) start(); }} onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); stop(); key.current = false; } }} onBlur={stop}
          onClick={(e) => { /* Screen readers click instead of holding, so the first click starts it and the next one stops it. */ if (e.detail === 0 && !key.current) { if (held) stop(); else start(); } }}>{held ? "Let go!" : "Hold"}</motion.button>}</div>
    <Why mark={mark} good="Perfect timing" bad={(mark?.pick ?? 0) < aim ? "A bit early" : "A bit late"}>{c.why}</Why></>;
}

/** A made-up price draws itself, and you sell when you like. There's no wrong answer. */
function Top({ c, on, mark, done }: V<"top">) {
  const last = c.line.length - 1, [i, set] = useState(mark?.pick ?? 0), at = useRef(0), calm = isCalm(), X = (k: number) => 14 + (k * 332) / last, Y = (v: number) => 176 - v * 1.6, upto = mark ? last : i, best = c.line.indexOf(Math.max(...c.line));
  const sell = (k: number) => { if (mark) return; play("sell"); done(null, k); };
  useEffect(() => { if (!on || mark) return; at.current = 0; set(0); const t = setInterval(() => { at.current++; set(at.current); if (at.current >= last) { clearInterval(t); sell(last); } }, calm ? 260 : 130); return () => clearInterval(t); }, [on, !!mark]);
  return <><small className="fd-kind">A made-up price</small><h2 className="fd-q">Sell when you think it's at the top</h2>
    <div className="fd-pic"><svg viewBox="0 0 360 190" className="fd-chart" aria-hidden="true"><path d={`M${c.line.slice(0, upto + 1).map((v, k) => `${X(k).toFixed(1)} ${Y(v).toFixed(1)}`).join("L")}`} />{mark && <circle cx={X(best)} cy={Y(c.line[best])} r="11" className="best" />}<circle cx={X(mark?.pick ?? i)} cy={Y(c.line[mark?.pick ?? i])} r="8" /></svg></div>
    {mark ? <p className="fd-big num">You sold at ${Math.round(c.line[mark.pick])}. The top was ${Math.round(c.line[best])}.</p> : <Btn full big quiet tone="white" onClick={() => sell(i)}>Sell now</Btn>}<Why mark={mark} good={mark && Math.abs(mark.pick - best) <= 1 ? "Right at the top. That was luck" : "Nobody hits it for long"}>{c.why}</Why></>;
}

export function CardView(p: V<Kind>) {
  switch (p.c.k) {
    case "story": return <Story {...p} c={p.c} />; case "choice": return <Choice {...p} c={p.c} />; case "odd": return <Choice {...p} c={p.c} />; case "sum": return <Sum {...p} c={p.c} />; case "truth": return <Truth {...p} c={p.c} />; case "word": return <Word {...p} c={p.c} />; case "who": return <Who {...p} c={p.c} />;
    case "catch": return <Catch {...p} c={p.c} />; case "bigger": return <Bigger {...p} c={p.c} />; case "number": return <Guess {...p} c={p.c} />; case "case": return <Case {...p} c={p.c} />; case "picture": return <Picture {...p} c={p.c} />; case "hold": return <Hold {...p} c={p.c} />; case "top": return <Top {...p} c={p.c} />;
  }
}
/** A friendly face when the cards are over. */
export const Bye = () => <Pip size={150} mood="happy" gaze={false} />;

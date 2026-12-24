import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, Reorder, motion } from "motion/react";
import { Bolt, Bulb, Check, Cheddar, Close, Halt, Lock, Next, Play, Redo } from "../../components/Icons";
import { growth } from "../../components/Fly";
import { Pip } from "../../components/Pip";
import { Bar, Btn, IconBtn, glide, hueVars, pop } from "../../components/ui";
import { Slider } from "../../m3/Slider";
import { buzz, confetti, isCalm, play } from "../../lib/juice";
import { CodeBox, paint } from "../CodeBox";
import { OopsNote } from "../OopsNote";
import { Pics } from "../Pics";
import { SNIPPETS } from "../pyedit";
import { runPython, warmPython, type Ran } from "../run";
import { useCode, winStep, type PathPay } from "../store";
import { Ticks } from "../Ticks";
import { quizzes } from "../trace";
import { Watch } from "../Watch";
import { answerOf, askFor, codeOf, judge, startOf, type Work } from "./judge";
import { after, countDone, ids, isOpen, nextStep } from "./progress";
import { CHAPTERS, STEPS, chapterOf, stepById, type PathStep } from "./steps";
import "../code.css";
import "./path.css";
export { CodePathCard } from "./CodePathCard";

const DO: Record<PathStep["kind"], string> = { predict: "Guess what it prints", fix: "Fix the bug", order: "Put it in order", blank: "Fill the gap", tweak: "Change a number", trace: "Walk through it", write: "Write it yourself" };
const Lines = ({ code }: { code: string }) => <ol className="wt-code" translate="no" aria-label="The program">{code.split("\n").map((l, i) => <li key={i}><i>{i + 1}</i><code className="code-line" dangerouslySetInnerHTML={{ __html: paint(l, "py").replace("___", '<b class="gap" role="img" aria-label="the gap">?</b>') }} /></li>)}</ol>;
/** Starts each new page at its heading, for eyes and for screen readers. */
function useTop() { const ref = useRef<HTMLHeadingElement>(null); useEffect(() => { ref.current?.closest(".pth")?.scrollTo({ top: 0 }); ref.current?.focus({ preventScroll: true }); }, []); return ref; }

/** Lines to drag, or to move with the arrow buttons. */
function Order({ step, value, set, locked }: { step: Extract<PathStep, { kind: "order" }>; value: number[]; set: (v: number[]) => void; locked: boolean }) {
  const swap = (i: number, d: number) => { const j = i + d; if (locked || j < 0 || j >= value.length) return; const v = [...value]; [v[i], v[j]] = [v[j], v[i]]; play("flip"); set(v); };
  return <Reorder.Group axis="y" values={value} onReorder={(v) => { if (!locked) { play("tick"); set(v); } }} className="pth-order" translate="no" aria-label="Lines to put in order">{value.map((n, i) => <Reorder.Item key={n} value={n} dragListener={!locked} transition={glide} whileDrag={{ scale: 1.03, zIndex: 5 }}><code className="code-line" dangerouslySetInnerHTML={{ __html: paint(step.lines[n], "py") }} />{!locked && <span><button type="button" aria-label={`Move line ${i + 1} up`} disabled={!i} onClick={() => swap(i, -1)}><Next size={18} /></button><button type="button" aria-label={`Move line ${i + 1} down`} disabled={i === value.length - 1} onClick={() => swap(i, 1)}><Next size={18} /></button></span>}</Reorder.Item>)}</Reorder.Group>;
}

/** One step, from the question to the reward. */
export function StepCard({ step, onNext, onMap }: { step: PathStep; onNext: () => void; onMap: () => void }) {
  const chapter = chapterOf(step.id), types = step.kind === "fix" || step.kind === "write", key = `path:${step.id}`, had = !!useCode((s) => s.path[step.id]);
  const [work, setWork] = useState<Work>(() => (types ? useCode.getState().drafts[key] ?? startOf(step) : startOf(step))), [ran, setRan] = useState<{ r: Ran; w: Work; code: string } | null>(null), [busy, setBusy] = useState(false), [tries, setTries] = useState(0), [hint, setHint] = useState(false), [shown, setShown] = useState(false), [slips, setSlips] = useState(0), [won, setWon] = useState<{ pay: PathPay | null } | null>(null), [see, setSee] = useState(false), [out, setOut] = useState<number[]>([]);
  const top = useTop(), wait = useRef<ReturnType<typeof setTimeout> | undefined>(undefined), stop = useRef<() => void>(() => {}), alive = useRef(true), turn = useRef(0), foot = useRef<HTMLDivElement>(null), fresh = !!ran && ran.code === codeOf(step, work), res = useMemo(() => (ran ? judge(step, ran.w, ran.r) : null), [step, ran]), quiz = useMemo(() => (step.kind === "trace" && ran ? quizzes(ran.r.steps, step.watch) : []), [step, ran]);
  useEffect(() => { alive.current = true; return () => { alive.current = false; stop.current(); }; }, []);
  const change = (w: Work) => { if (won) return; setWork(w); if (types) useCode.setState((s) => ({ drafts: { ...s.drafts, [key]: String(w) } })); };
  const win = useCallback((clean: boolean) => { const pay = winStep(step.id, clean, ids(chapterOf(step.id))); setWon({ pay }); play(pay?.chapter ? "level" : pay ? "win" : "right"); if (pay) confetti(pay.chapter ? 1.2 : 0.5); }, [step]);
  const go = async (w: Work): Promise<Ran | null> => { stop.current(); const me = ++turn.current, code = codeOf(step, w); setBusy(true); const j = runPython(askFor(step, w, true)); stop.current = j.stop; const r = await j.result; if (!alive.current || me !== turn.current) return null; setBusy(false); setRan({ r, w, code }); return r; };
  // The picture follows the slider, and a loop to walk through is run ahead of time.
  const live = step.kind === "tweak" || step.kind === "trace"; useEffect(() => { if (!live) return; wait.current = setTimeout(() => void go(work), step.kind === "tweak" ? 90 : 0); return () => clearTimeout(wait.current); }, [live, live && work]);
  useEffect(() => { if (won) { foot.current?.scrollIntoView({ block: "nearest", behavior: isCalm() ? "auto" : "smooth" }); if (matchMedia("(hover: hover)").matches) foot.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true }); } }, [won]);
  const check = async (w: Work = work) => {
    if (busy && !live) { play("off"); stop.current(); return; } clearTimeout(wait.current); setSee(false); play("tap"); buzz("press"); const r = fresh && ran && step.kind === "tweak" && w === work ? ran.r : await go(w); if (!r || r.error?.text === "Stopped.") return;
    if (judge(step, w, r).ok) { win(!shown && !(step.kind === "predict" && tries > 0)); return; } setTries(tries + 1); play("wrong"); if (step.kind === "predict" || step.kind === "blank") { setOut([...out, w as number]); setWork(-1); }
  };
  const reveal = () => { play("flip"); setShown(true); setWork(answerOf(step)); if (types) useCode.setState((s) => ({ drafts: { ...s.drafts, [key]: String(answerOf(step)) } })); };
  const again = () => { play("flip"); stop.current(); turn.current++; const w = startOf(step); setWork(w); if (types) useCode.setState((s) => ({ drafts: { ...s.drafts, [key]: String(w) } })); setRan(null); setBusy(false); setTries(0); setHint(false); setShown(false); setSlips(0); setWon(null); setSee(false); setOut([]); if (step.kind === "trace") void go(w); };
  const err = ran?.r.error ?? null, ready = step.kind === "predict" || step.kind === "blank" ? work !== -1 : typeof work !== "string" || !!work.trim(), pick = step.kind === "predict" ? step.options : step.kind === "blank" ? step.chips : [], result = !!ran && (live || fresh || pick.length > 0) && step.kind !== "trace", nextUp = after(step.id);
  return <motion.article className="pth-step" initial={isCalm() ? false : { opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={glide}>
    <header><span className="pth-kind">{DO[step.kind]}</span><h1 tabIndex={-1} ref={top}>{step.name}</h1><p><Ticks s={step.say} /></p></header>
    {(step.kind === "predict" || step.kind === "blank" || step.kind === "tweak") && <Lines code={step.kind === "predict" ? step.code : codeOf(step, work)} />}
    {step.kind === "tweak" && <div className="pth-knob"><b><code translate="no">{step.knob.name}</code> <span className="num">{String(work)}</span></b><Slider size="m" min={step.knob.min} max={step.knob.max} step={step.knob.step} value={Number(work)} disabled={!!won} aria-label={step.knob.name} onChange={(_, v) => change(v)} /></div>}
    {step.kind === "order" && <Order step={step} value={work as number[]} set={change} locked={!!won || busy} />}
    {types && <CodeBox lang="py" label="Your Python" value={String(work)} onChange={change} rows={step.kind === "write" ? 7 : 4} smart snippets={step.kind === "write" ? SNIPPETS : undefined} bad={err?.line && fresh ? { line: err.line } : null} onRun={() => { if (!won && ready) void check(); }} locked={!!won} />}
    {pick.length > 0 && !won && <div className={`pth-pick ${step.kind}`} role="group" aria-label={step.kind === "blank" ? "Pieces for the gap" : "What will it print?"}>{pick.map((o, i) => <button key={o} type="button" className="ripple" translate="no" aria-pressed={work === i} disabled={out.includes(i) || busy} onClick={() => { play("tick"); buzz("select"); change(i); }}>{o}</button>)}</div>}
    {step.kind === "trace" && (ran && !err ? <Watch key={ran.code + String(turn.current)} code={ran.code} steps={ran.r.steps} out={ran.r.main} quiz={quiz} ask={step.watch} onSlip={() => setSlips((n) => n + 1)} onEnd={() => { if (!won) win(slips < 2); }} /> : !err && <p className="pth-wait" role="status">Getting Python ready</p>)}
    {!won && step.kind !== "trace" && <div className="pth-go"><Btn big full disabled={!ready && !busy} onClick={() => void check()}>{busy && !live ? <><Halt size={20} /> Stop</> : step.kind === "tweak" ? <><Check size={20} /> That's my answer</> : <><Play size={20} /> Run it</>}</Btn>{!hint ? <button type="button" className="al-help ripple" onClick={() => { play("tap"); setHint(true); }}><Bulb size={20} /> Hint</button> : step.kind !== "predict" && !shown && tries > 0 ? <button type="button" className="al-help ripple" onClick={reveal}><Bulb size={20} /> Show me</button> : null}</div>}
    {step.kind === "trace" && !won && !hint && <button type="button" className="pth-small ripple" onClick={() => { play("tap"); setHint(true); }}><Bulb size={18} /> Hint</button>}
    {hint && !won && <motion.p className="pth-hint" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={glide}><Ticks s={step.hint} /></motion.p>}
    {err && (fresh || pick.length > 0 || step.kind === "trace") && <OopsNote e={err} plain={step.kind !== "write"} onFix={step.kind === "write" ? (line, fix) => { const l = String(work).split("\n"); l[line - 1] = fix; change(l.join("\n")); setRan(null); } : undefined} />}
    {result && <>{ran.r.pics.length > 0 && <Pics pics={ran.r.pics} />}{ran.r.main && <div className="pth-out"><small>It printed</small><pre className="py-out" translate="no">{ran.r.main}</pre></div>}</>}
    {result && !won && !err && tries > 0 && res && !res.ok && <div className="pth-checks" role="status">{step.kind === "predict" ? <p>Not that one. Look at what it really printed, then pick again.</p> : step.kind === "tweak" ? <p>Not there yet. Keep sliding, and watch the picture.</p> : <><b>Almost. Here's what I checked.</b><ul>{res.checks.map((c) => <li key={c.say} className={c.ok ? "ok" : "no"}>{c.ok ? <Check size={18} /> : <Close size={18} />}<span><Ticks s={c.say} />{c.why && <small>{c.why}</small>}</span></li>)}</ul></>}</div>}
    <div className="pth-end" ref={foot}>{won && <motion.div className="pth-won" role="status" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={pop}><Pip bust size={72} gaze={false} mood="happy" /><div><b>{won.pay?.chapter ? `Chapter finished: ${chapter.name}` : shown ? "Now you've seen how it goes" : "That's right"}</b><p>{step.learn}</p>{won.pay ? <span className="pth-pay num"><Bolt size={16} />+{won.pay.xp} <Cheddar size={16} />+{won.pay.cheddar}</span> : had && <span className="pth-pay">You finished this one before, so it doesn't pay again.</span>}</div></motion.div>}
      {won && <Btn big full tone="good" onClick={() => { play("go"); if (nextUp) onNext(); else onMap(); }}>{nextUp ? <>Next <Next size={20} /></> : "Back to the map"}</Btn>}
      {ran && step.kind !== "trace" && step.kind !== "tweak" && ran.r.steps.length > 0 && (won || err || tries > 0) && <Btn full tone="white" onClick={() => setSee(!see)}>{see ? "Hide the steps" : "Watch it run"}</Btn>}
      {see && ran && <Watch key={turn.current} code={ran.code} steps={ran.r.steps} out={ran.r.main} more={ran.r.more} error={err} />}
      {(won || (types && work !== startOf(step))) && <button type="button" className="pth-small ripple" onClick={again}><Redo size={18} /> Start this step again</button>}</div></motion.article>;
}

function Chapters({ onPick }: { onPick: (id: string) => void }) {
  const top = useTop(), done = useCode((s) => s.path), last = useCode((s) => s.pathAt), n = countDone(done), next = nextStep(done), here = stepById(last) && !done[last] && isOpen(done, last) ? stepById(last) : next;
  return <div className="pth-map"><div className="pth-top"><Pip size={118} mood={next ? "idle" : "happy"} /><div><h1 tabIndex={-1} ref={top}>Python for money</h1><p>{n ? `${n} of ${STEPS.length} steps done.` : "Start with one line. By the end you'll write a small backtest, which tries a rule on old prices."}</p></div></div>
    {n > 0 && <Bar big value={n / STEPS.length} label="Steps done" />}
    {here ? <Btn big full onClick={() => { play("go"); onPick(here.id); }}>{n ? `Go on: ${here.name}` : "Write your first line"}</Btn> : <p className="pth-hint">You've finished every step. Try the challenges in the Python lab next, or go back to any step here.</p>}
    <ol className="pth-chaps">{CHAPTERS.map((c, i) => { const got = countDone(done, c.steps); return <li key={c.id} style={hueVars(c.hue)} className={got === c.steps.length ? "full" : ""}><div><span className="pth-num num">{got === c.steps.length ? <Check size={22} /> : i + 1}</span><span><h2>{c.name}</h2><small>{c.line}</small></span><em className="num" aria-label={`${got} of ${c.steps.length} done`}>{got}/{c.steps.length}</em></div>
      <ol>{c.steps.map((s, k) => { const open = isOpen(done, s.id); return <li key={s.id}><button type="button" className={`ripple ${done[s.id] ? "done" : ""} ${s === here ? "on" : ""}`} disabled={!open} aria-label={`${s.name}. ${DO[s.kind]}${done[s.id] ? ". Done" : open ? "" : ". Locked"}`} title={s.name} onClick={() => { play("open"); onPick(s.id); }}>{done[s.id] ? <Check size={20} /> : open ? k + 1 : <Lock size={16} />}</button></li>; })}</ol></li>; })}</ol>
    <p className="pth-fine">Every price here is made up for practice, and nothing here tells you what to buy. The code runs on your own device in MicroPython, a small version of Python.</p></div>;
}

/** The Python path, full screen: a map of chapters, and one step at a time. */
export function CodePath({ onClose }: { onClose: () => void }) {
  const [at, setAt] = useState<string | null>(null), [grow] = useState(growth), step = at ? stepById(at) : undefined, ch = step && chapterOf(step.id), done = useCode((s) => s.path);
  const open = (id: string | null) => { setAt(id); if (id) useCode.setState({ pathAt: id }); }, out = () => { if (step) open(null); else onClose(); }, leave = useRef(out); leave.current = out;
  useEffect(() => { const free = warmPython(), key = (e: KeyboardEvent) => { if (e.key === "Escape") leave.current(); }; document.body.classList.add("locked"); addEventListener("keydown", key); return () => { free(); document.body.classList.remove("locked"); removeEventListener("keydown", key); }; }, []);
  return createPortal(<motion.div className="pth" role="dialog" aria-modal="true" aria-label="Python for money" style={ch ? hueVars(ch.hue) : undefined} {...grow}>
    <header className="pth-head"><IconBtn label={step ? "Back to the map" : "Close"} onClick={out}><Close size={22} /></IconBtn>{ch && step && <><b>{ch.name}</b><ol aria-label={`Step ${ch.steps.indexOf(step) + 1} of ${ch.steps.length}`}>{ch.steps.map((s) => <li key={s.id} className={`${done[s.id] ? "ok" : ""} ${s === step ? "on" : ""}`} />)}</ol></>}</header>
    <AnimatePresence mode="wait" initial={false}>{step ? <StepCard key={step.id} step={step} onNext={() => { const n = after(step.id); open(n ? n.id : null); }} onMap={() => open(null)} /> : <motion.div key="map" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }}><Chapters onPick={open} /></motion.div>}</AnimatePresence></motion.div>, document.body);
}

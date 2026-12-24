import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { Btn, Count, glide, pop } from "../components/ui";
import { Bolt, Lock } from "../components/Icons";
import { Pip } from "../components/Pip";
import { buzz, confetti, isCalm, play } from "../lib/juice";
import { dayKey } from "../store";
import { Dashes, Shell, Stars } from "./Shell";
import { GraphTask, Numbers } from "./GraphTask";
import { ABOUT, KINDS, LESSON, check, make, scoreDraw, solve, type Answer, type Kind, type Task } from "./graphs";
import { LEVELS, STANDING, drill, openKinds, opensAt, setFor, standing } from "./levels";
import { DAY_CAP, answered, finishDrill, finishLevel, openLevel, starsOf, useSharp, watched } from "./store";

interface Run { level: number | null; kind: Kind | null; tasks: Task[]; key: number }
interface End { right: number; stars: number; xp: number; opened: boolean }

/** Charts as a skill for the hands: drag, build, repair and mark them. */
export function GraphGym({ onClose }: { onClose: () => void }) {
  const [run, setRun] = useState<Run | null>(null), [got, setGot] = useState<boolean[]>([]), [end, setEnd] = useState<End | null>(null);
  const begin = (r: Omit<Run, "tasks" | "key">) => { const s = useSharp.getState(), seed = `${Date.now()}`; play("go"); setGot([]); setEnd(null); setRun({ ...r, key: Date.now(), tasks: r.kind ? drill(r.kind, openLevel(s), seed) : setFor(r.level ?? 1, seed, s.skills) }); };
  const home = () => { setRun(null); setEnd(null); setGot([]); };
  const next = (list: boolean[]) => {
    if (!run || list.length < run.tasks.length) return; const right = list.filter(Boolean).length, e: End = run.level ? { right, ...finishLevel(run.level, right) } : { right, stars: 0, xp: finishDrill(right), opened: false };
    setEnd(e); const good = run.level ? e.stars > 0 : right * 2 >= list.length; play(good ? "win" : "tap"); if (good) confetti(e.stars === 3 ? 1.4 : 0.7);
  };
  return <Shell name="Graph gym" hue="sky" onClose={onClose} onBack={run ? home : undefined} middle={run && !end ? <Dashes of={run.tasks.length} got={got} /> : undefined}>
    {!run ? <Home begin={begin} /> : end ? <Done run={run} end={end} got={got} begin={begin} home={home} /> : <Play key={run.key} run={run} onAnswer={(ok) => setGot((g) => [...g, ok])} got={got} onNext={next} />}</Shell>;
}

function Home({ begin }: { begin: (r: Omit<Run, "tasks" | "key">) => void }) {
  const s = useSharp(), open = openLevel(s), kinds = openKinds(open), fresh = Object.keys(s.stars).length === 0, paid = s.day === dayKey() ? s.paid : 0, here = useRef<HTMLButtonElement>(null);
  useEffect(() => { here.current?.scrollIntoView({ inline: "center", block: "nearest" }); }, []);
  return <main className="sharp-home"><div className="sharp-hello"><div><h1>Graph gym</h1><p>{fresh ? "Learn to read charts by touching them. It starts very easy." : `Level ${open} is next. Six short questions.`}</p></div><Pip mood="think" size={112} gaze={false} /></div>
    <Btn big full tone="hue" onClick={() => begin({ level: open, kind: null })}>{fresh ? "Start with level 1" : `Play level ${open}`}</Btn>
    <section><h2>Levels</h2><ol className="sharp-ladder">{Array.from({ length: LEVELS }, (_, i) => i + 1).map((l) => { const n = starsOf(s, l), shut = l > open, brings = KINDS.filter((k) => opensAt(k) === l); return <li key={l}><button ref={l === open ? here : undefined} className={`ripple ${l === open ? "now" : n ? "done" : ""}`} disabled={shut} onClick={() => begin({ level: l, kind: null })} aria-label={`Level ${l}. ${brings.map((k) => ABOUT[k].name).join(" and ") || "A mix of everything"}. ${shut ? "Locked" : `${n} of 3 stars`}`}><b className="num">{shut ? <Lock size={20} /> : l}</b><small>{brings.length ? ABOUT[brings[brings.length - 1]].name : "Harder mix"}</small><Stars n={n} size={14} /></button></li>; })}</ol><p className="muted">Four right out of six opens the next level.</p></section>
    <section><h2>Your chart skills</h2><p className="muted">Worked out from your last ten answers of each kind. Tap one to practise it.</p><ul className="sharp-map">{KINDS.map((k) => { const st = standing(s.skills[k]), shut = !kinds.includes(k), last = s.skills[k]?.last ?? []; return <li key={k}><button className={`ripple is-${shut ? "shut" : st.is}`} disabled={shut} onClick={() => begin({ level: null, kind: k })}><b>{ABOUT[k].name}</b><small>{shut ? `Opens at level ${opensAt(k)}` : st.of ? `${STANDING[st.is]}. ${st.right} of ${st.of} right` : ABOUT[k].line}</small><i aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <u key={i} className={last[i] === 1 ? "ok" : last[i] === 0 ? "no" : ""} />)}</i></button></li>; })}</ul></section>
    <p className="muted">Each level pays XP once. Practice pays 1 XP for a right answer, up to {DAY_CAP} a day. Today: {paid} of {DAY_CAP}.</p><p className="muted">Every chart here is made up for practice. Reading a chart tells you what happened. It can't tell you what a price will do next.</p></main>;
}

/** Three steps, the first time a kind of question turns up. */
function Example({ kind, onDone }: { kind: Kind; onDone: () => void }) {
  const [step, setStep] = useState(0), t = useMemo(() => make(kind, 1, "example-1"), [kind]), a = useMemo(() => solve(t), [t]);
  return <main className="sharp-play"><div className="sharp-ask"><small>Watch one first</small><h2>{ABOUT[kind].name}</h2></div>
    <div className="sharp-card" inert><p className="sharp-eg">{t.ask}</p><GraphTask key={step ? "after" : "before"} t={t} a={step ? a : null} set={() => {}} done={step === 2} /></div>
    <div className="sharp-foot-bar"><motion.p key={step} className="sharp-say" role="status" initial={isCalm() ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={glide}><b className="num">{step + 1}</b>{LESSON[kind][step]}</motion.p>{step === 2 && <p className="muted">{t.why}</p>}<div className="sharp-two">{step > 0 && <Btn tone="white" onClick={() => setStep(step - 1)}>Back a step</Btn>}<Btn tone="hue" onClick={() => { if (step < 2) { play("flip"); setStep(step + 1); } else { watched(kind); onDone(); } }}>{step < 2 ? "Next step" : "My turn"}</Btn></div></div></main>;
}

function Play({ run, got, onAnswer, onNext }: { run: Run; got: boolean[]; onAnswer: (ok: boolean) => void; onNext: (list: boolean[]) => void }) {
  const [i, setI] = useState(0), t = run.tasks[i], seen = useSharp((s) => s.seen), [again, setAgain] = useState(false), [a, setA] = useState<Answer | null>(null), [state, setState] = useState<"ask" | "miss" | "done">("ask"), [ok, setOk] = useState(false), [second, setSecond] = useState(false), top = useRef<HTMLHeadingElement>(null);
  useEffect(() => { top.current?.focus({ preventScroll: true }); top.current?.closest(".sharp")?.scrollTo({ top: 0 }); }, [i, again]);
  useEffect(() => { if (state !== "ask") [...document.querySelectorAll<HTMLElement>(".sharp-foot-bar .btn")].at(-1)?.focus({ preventScroll: true }); }, [state]);
  if (!seen.includes(t.kind) || again) return <Example key={t.kind} kind={t.kind} onDone={() => setAgain(false)} />;
  const test = () => {
    if (!a) return; const yes = check(t, a); play(yes ? "right" : "wrong", yes ? got.filter(Boolean).length : 0); buzz(yes ? "right" : "wrong");
    // Only the first try counts. The second one is for learning.
    if (!second) { answered(t.kind, yes); onAnswer(yes); setOk(yes); } if (yes || second || t.kind === "draw") setState("done"); else setState("miss");
  };
  const go = () => { if (i + 1 >= run.tasks.length) return onNext(got); setI(i + 1); setA(null); setState("ask"); setOk(false); setSecond(false); };
  const solved = state === "done" && a !== null && check(t, a), head = t.kind === "draw" && a && "path" in a ? (solved ? "An honest range" : scoreDraw(t, a.path, a.wide).caught > 0.8 ? "Too wide to be useful" : "Too sure of yourself") : solved ? (ok ? "Right" : "Got it this time") : "Here's how it works";
  return <main className="sharp-play"><div className="sharp-ask"><small>{ABOUT[t.kind].name}</small><h2 ref={top} tabIndex={-1}>{t.ask}</h2></div>
    <motion.div key={i} className="sharp-card" initial={isCalm() ? false : { opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={glide}><GraphTask t={t} a={a} set={setA} done={state === "done"} /></motion.div>
    <div className={`sharp-foot-bar ${state === "done" ? (solved ? "ok" : "no") : ""}`}><div role="status">{state === "done" && <motion.div className="sharp-why" initial={isCalm() ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={pop}><h3>{head}</h3><p>{t.why}</p></motion.div>}{state === "miss" && <div className="sharp-why"><h3>Not quite</h3><p>{LESSON[t.kind][1]}</p></div>}</div>
      {state === "ask" ? <div className="sharp-two"><Btn tone="white" onClick={() => setAgain(true)}>Show me how</Btn><Btn tone="hue" quiet disabled={!a} onClick={test}>Check</Btn></div> : state === "miss" ? <div className="sharp-two"><Btn tone="white" onClick={() => { setState("done"); }}>Show the answer</Btn><Btn tone="hue" onClick={() => { setSecond(true); setState("ask"); }}>Try again</Btn></div> : <Btn full tone="hue" onClick={go}>{i + 1 < run.tasks.length ? "Next" : "Finish"}</Btn>}</div>
    <Numbers t={t} /></main>;
}

function Done({ run, end, got, begin, home }: { run: Run; end: End; got: boolean[]; begin: (r: Omit<Run, "tasks" | "key">) => void; home: () => void }) {
  const lv = run.level, passed = end.stars > 0, slips = [...new Set(run.tasks.filter((_, i) => !got[i]).map((t) => ABOUT[t.kind].name.toLowerCase()))];
  return <main className="sharp-end"><motion.div initial={isCalm() ? false : { scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={pop}><Pip mood={passed || end.right >= 4 ? "happy" : "think"} size={150} gaze={false} /></motion.div>{lv && <Stars n={end.stars} size={44} />}
    <h1>{lv ? (passed ? (end.stars === 3 ? "All six right" : `Level ${lv} passed`) : "So close. Try again?") : ABOUT[run.kind!].name}</h1><p><b className="num">{end.right}</b> of <b className="num">{got.length}</b> right on the first try.</p>{slips.length > 0 && <p className="muted">Worth another look: {slips.join(", ")}.</p>}
    {end.xp > 0 ? <p className="sharp-xp"><Bolt size={24} /><Count to={end.xp} pre="+" /> XP</p> : <p className="muted">{lv ? (passed ? "No new stars, so no XP this time." : "Four right opens the next level.") : end.right ? "You've had all of today's practice XP. It still counts for your skill map." : "No XP this time. Every try still teaches your eye."}</p>}
    {lv && passed && lv < LEVELS ? <Btn big full tone="hue" onClick={() => begin({ level: lv + 1, kind: null })}>Play level {lv + 1}</Btn> : <Btn big full tone="hue" onClick={() => begin({ level: lv, kind: run.kind })}>Go again</Btn>}<Btn full tone="ghost" onClick={home}>Back to the gym</Btn></main>;
}

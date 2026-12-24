import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Btn, Segments, glide, pop } from "../components/ui";
import { Bulb, Check, Close, Halt, Next, Play } from "../components/Icons";
import { buzz, confetti, play } from "../lib/juice";
import { CodeBox } from "./CodeBox";
import { CHALLENGES, STAGES, challengeById, type Challenge } from "./challenges";
import { OopsNote } from "./OopsNote";
import { Pics } from "./Pics";
import { CodePathCard } from "./path/CodePathCard";
import { SNIPPETS } from "./pyedit";
import { runPython, type Ran } from "./run";
import { FREE, useCode, winChallenge } from "./store";
import { Ticks } from "./Ticks";
import { Watch } from "./Watch";
import "../alpha/alpha.css";
export { Ticks } from "./Ticks";
const CodePath = lazy(() => import("./path/CodePath").then((m) => ({ default: m.CodePath })));

/** Write Python, run it, see what it did. With a challenge it also marks the answer. */
export function PyBench({ task, onWin }: { task?: Challenge; onWin?: () => void }) {
  const st = useCode(), src = task ? st.drafts[task.id] ?? task.start : st.free, set = (v: string) => (task ? useCode.setState((s) => ({ drafts: { ...s.drafts, [task.id]: v } })) : useCode.setState({ free: v })), [out, setOut] = useState(""), [ran, setRan] = useState<Ran | null>(null), [busy, setBusy] = useState(false), [help, setHelp] = useState(0), [film, setFilm] = useState<{ r: Ran; code: string } | null>(null), stop = useRef<() => void>(() => {}), alive = useRef(true), asks = /\binput\s*\(/.test(src);
  useEffect(() => { alive.current = true; return () => { alive.current = false; stop.current(); }; }, []);
  const [feed, setFeed] = useState(task ? "500\n120" : st.inputs), won = !!ran && !ran.error && ran.tests.length > 0 && ran.tests.every((t) => t.ok), lit = useMemo(() => ran?.tests.filter((t) => t.ok).length ?? 0, [ran]);
  const watch = async () => { stop.current(); setBusy(true); buzz("press"); const code = src, j = runPython({ code, inputs: asks ? feed.split("\n") : [], tests: [], trace: true }); stop.current = j.stop; const r = await j.result; if (!alive.current) return; setBusy(false); setFilm({ r, code }); play("open"); };
  const run = async () => { stop.current(); setFilm(null); setBusy(true); setRan(null); setOut(""); buzz("press"); if (!task) useCode.setState({ inputs: feed }); const j = runPython({ code: src, inputs: asks ? feed.split("\n") : [], tests: task?.tests ?? [] }, (t) => { if (alive.current) setOut(t); }); stop.current = j.stop; const r = await j.result; if (!alive.current) return; setBusy(false); setRan(r); setOut(r.out); if (r.error) { play("wrong"); return; } if (!task) { play("pop"); return; } if (r.tests.every((t) => t.ok)) { play("win"); confetti(winChallenge(task.id) ? 1 : 0.4); onWin?.(); } else play("wrong"); };
  return <div className="al-bench"><CodeBox lang="py" label="Your Python" value={src} onChange={(v) => { set(v); if (ran?.error) setRan(null); }} bad={ran?.error?.line ? { line: ran.error.line } : null} rows={task ? 6 : 10} onRun={() => void run()} smart snippets={task ? undefined : SNIPPETS} />
    {asks && <label className="py-feed"><span>What you'd type, one answer on each line</span><textarea value={feed} rows={2} onChange={(e) => setFeed(e.target.value)} spellCheck={false} /></label>}
    <div className="al-go"><Btn big full disabled={!src.trim()} onClick={() => { if (busy) stop.current(); else void run(); }}>{busy ? <><Halt size={20} /> Stop</> : <><Play size={20} /> Run it</>}</Btn>{task ? <button className="al-help ripple" onClick={() => { play("tap"); setHelp(Math.min(2, help + 1)); if (help === 1) set(task.answer); }}><Bulb size={20} /> {help ? "Show me" : "Hint"}</button> : <button className="al-help ripple" onClick={() => { play("tap"); set(FREE); }}>Reset</button>}</div>
    {task && help > 0 && <p className="al-hint" translate="no">{task.hint}</p>}{ran?.error && <OopsNote e={ran.error} onFix={(line, fix) => { const l = src.split("\n"); l[line - 1] = fix; set(l.join("\n")); setRan(null); }} />}{ran && <Pics pics={ran.pics} />}{out && <pre className="py-out" translate="no" aria-label="What it printed">{out}</pre>}
    {ran && !film && !busy && <Btn full tone="white" onClick={() => void watch()}>Watch it run</Btn>}{film && film.code === src && <Watch code={film.code} steps={film.r.steps} out={film.r.main} more={film.r.more} error={film.r.error} />}
    {ran && !ran.error && !task && !out && !ran.pics.length && <p className="al-words">It ran, and printed nothing. Use print( ) to see a value.</p>}
    <AnimatePresence>{task && ran && !ran.error && <motion.div className={`al-say ${won ? "ok" : ""}`} role="status" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={pop}><b>{won ? "All tests pass" : `${lit} of ${ran.tests.length} tests pass`}</b>{won ? <p>{task.learn}</p> : <ul className="py-tests" translate="no">{ran.tests.map((t) => <li key={t.call} className={t.ok ? "ok" : "no"}>{t.ok ? <Check size={18} /> : <Close size={18} />}<span><code>{t.call}</code>{!t.ok && <small>{t.err || `gave ${t.mine}, wanted ${t.theirs}`}</small>}</span></li>)}</ul>}</motion.div>}</AnimatePresence></div>;
}
export function CodeLab() {
  const done = useCode((s) => s.done), [path, setPath] = useState(false), [tab, setTab] = useState<"learn" | "free">("learn"), [at, setAt] = useState((CHALLENGES.find((c) => !done[c.id]) ?? CHALLENGES[0]).id), c = challengeById(at)!, i = CHALLENGES.indexOf(c);
  return <div className="al"><CodePathCard onOpen={() => setPath(true)} /><Suspense>{path && <CodePath onClose={() => setPath(false)} />}</Suspense><Segments label="Section" value={tab} onChange={setTab} options={[{ id: "learn", label: "Challenges" }, { id: "free", label: "Free Python" }]} />
    {tab === "learn" ? <><div className="py-stages">{STAGES.map((s) => { const l = CHALLENGES.filter((x) => x.stage === s), n = l.filter((x) => done[x.id]).length; return <section key={s}><h3>{s} <small className="num">{n}/{l.length}</small></h3><ol className="al-path">{l.map((x) => <li key={x.id}><button className={`${x.id === at ? "on" : ""} ${done[x.id] ? "done" : ""}`} aria-label={`${x.name}${done[x.id] ? ", done" : ""}`} aria-current={x.id === at} onClick={() => { play("tick"); setAt(x.id); }}>{done[x.id] ? <Check size={18} /> : CHALLENGES.indexOf(x) + 1}</button></li>)}</ol></section>; })}</div>
      <motion.section key={c.id} className="card al-mission" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={glide}><h2>{c.name}</h2><p><Ticks s={c.say} /></p><PyBench key={c.id} task={c} />{done[c.id] && CHALLENGES[i + 1] && <Btn full tone="blue" onClick={() => { play("go"); setAt(CHALLENGES[i + 1].id); scrollTo({ top: 0, behavior: "smooth" }); }}>Next challenge <Next size={20} /></Btn>}</motion.section></>
      : <section className="card al-mission"><h2>Your own programs</h2><p>Real Python, on this device. input() works, numpy works, and <code translate="no">from market import prices</code> gives you 20 made-up days to play with. <code translate="no">plot(prices)</code> draws them.</p><PyBench key="free" /></section>}
    <section className="lab-notes"><p><b>What this teaches</b>The Python that quant and data jobs actually ask for, one function at a time.</p><p><b>Where the model lies</b>This is MicroPython, a small version made for tiny computers. Big libraries like pandas aren't here, and programs stop after 6 seconds.</p></section></div>;
}

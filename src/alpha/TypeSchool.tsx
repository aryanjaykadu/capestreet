import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Btn, glide, pop } from "../components/ui";
import { Bolt, Bulb, Check, Cheddar, Lock, Next, Redo, Star } from "../components/Icons";
import { Pip } from "../components/Pip";
import { paint, useSettled } from "../code/CodeBox";
import { buzz, confetti, play } from "../lib/juice";
import { AlphaBox } from "./AlphaBox";
import { CHAPTERS, DRILLS, chapterOf, drillById, type Chapter, type Drill } from "./drills";
import { FiveTable } from "./FiveTable";
import { treeScores } from "./five";
import { soFar } from "./help";
import { Oops } from "./lang";
import { mark, sample } from "./same";
import { keepSprint, passDrill, useAlpha, type Pay } from "./store";
import { added, aloud, begin, keyName, pace, press, starsOf, type Go, type Pace } from "./typing";
import "./school.css";

/** Type over ghost text. A wrong letter wobbles and waits, so nobody has to rub anything out. */
function TypeOver({ target, onStep, onDone }: { target: string; onStep?: (typed: string) => void; onDone: (g: Go) => void }) {
  const box = useRef<HTMLTextAreaElement>(null), [st, set] = useState({ target, g: begin() }), g = st.target === target ? st.g : begin(), [heard, say] = useState(""), left = target.slice(g.done), spot = g.done + (left.match(/^\s*/)?.[0].length ?? 0), next = target[spot] ?? "", signs = [...new Set(target.match(/[^\w\s]|_/g) ?? [])], over = g.done >= target.length;
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, []); useEffect(() => { onStep?.(target.slice(0, g.done)); }, [g.done, target]);
  const go = (text: string) => { if (over) return; const n = press(target, g, text, performance.now()); set({ target, g: n }); if (n.slips.length > g.slips.length) { play("drop"); buzz("no"); say(`That was ${keyName(n.wrong || text)}. You need ${keyName(target[n.slips.at(-1)!])}.`); } else if (n.done > g.done) { if (n.done >= target.length) { play("right"); onDone(n); } else play("key"); say(""); } };
  const bits = [...target].map((c, i) => { const done = i < g.done, slip = g.slips.includes(i), cls = i === spot ? `now ${g.wrong ? "bad" : ""}` : done ? (slip ? "slip" : "done") : ""; return <span key={`${i}${i === spot ? g.slips.length : ""}`} className={cls}>{c === "\n" ? "\n" : c}</span>; });
  return <div className="tp-over"><div className="tp-ghost"><pre aria-hidden="true" translate="no">{bits}</pre><textarea ref={box} value={target.slice(0, g.done)} aria-label={`Type this: ${aloud(target)}`} readOnly={over} rows={1} onChange={(e) => go(added(target.slice(0, g.done), e.target.value))} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); go("\n"); } }} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" enterKeyHint="next" /></div>
    <p className="tp-tell" role="status">{heard || (over ? "Done" : g.done ? "" : "Tap the line and copy the pale letters. Spaces are free.")}</p>
    {signs.length > 0 && <div className="code-keys tp-signs" role="group" aria-label="Signs">{signs.map((k) => <button key={k} type="button" className={k === next ? "next" : ""} aria-label={`Type ${keyName(k)}`} onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} onClick={() => { go(k); box.current?.focus({ preventScroll: true }); }}>{k}</button>)}</div>}</div>;
}
const Stars = ({ n }: { n: number }) => <span className="tp-stars" role="img" aria-label={`${n} of 3 stars`}>{[1, 2, 3].map((k) => <motion.i key={k} className={k <= n ? "on" : ""} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...pop, delay: k * 0.09 }}><Star size={22} /></motion.i>)}</span>;
const Tally = ({ p, best }: { p: Pace; best?: number }) => <p className="tp-tally"><span><b className="num">{Math.round(p.right * 100)}%</b> right first time</span>{p.speed > 0 && <span><b className="num">{p.speed}</b> keys a minute{best && best > p.speed ? `, best ${best}` : ""}</span>}</p>;

type Stage = "see" | "type" | "typed" | "memory" | "done";
const STEPS = ["See it", "Type it", "From memory"];
function DrillCard({ d, chapter, onNext }: { d: Drill; chapter: Chapter; onNext?: () => void }) {
  const was = useAlpha((s) => s.typed[d.id]), [stage, setStage] = useState<Stage>("see"), [typed, setTyped] = useState(""), [src, setSrc] = useState(""), [go, setGo] = useState<Pace | null>(null), [peek, setPeek] = useState(false), [aim, setAim] = useState(false), [err, setErr] = useState<Oops | null>(null), [tell, setTell] = useState(""), [tries, setTries] = useState(0), [won, setWon] = useState<{ pay: Pay | null; chapter: boolean } | null>(null), foot = useRef<HTMLDivElement>(null);
  const shown = stage === "see" || stage === "done" ? d.code : stage === "memory" ? src : typed, slow = useSettled(shown, stage === "memory" ? 180 : 0), live = useMemo(() => { const n = soFar(slow).live; return n && treeScores(n); }, [slow]), many = d.code.includes("\n"), at = stage === "see" ? 0 : stage === "type" || stage === "typed" ? 1 : 2;
  // On a computer, Enter should be enough to move on.
  useEffect(() => { if (stage !== "type" && stage !== "memory" && matchMedia("(hover: hover)").matches && stage !== "see") foot.current?.querySelector("button")?.focus({ preventScroll: true }); }, [stage]);
  const check = () => {
    setErr(null); buzz("press"); try { const m = mark(src, d.code); if (!m.ok) { setTries(tries + 1); setTell(m.text); play("wrong"); return; } const r = passDrill(d.id, { speed: go?.speed ?? 0, right: go?.right ?? 0, memory: peek ? 1 : 2 }, chapter.drills.map((x) => x.id)); setWon(r); setTell(""); setStage("done"); play(r.chapter ? "level" : "win"); confetti(r.chapter ? 1.2 : r.pay ? 0.6 : 0.25); }
    catch (e) { if (!(e instanceof Oops)) throw e; setTries(tries + 1); setTell(""); setErr(e); play("wrong"); }
  };
  const again = () => { setStage("type"); setTyped(""); setSrc(""); setGo(null); setPeek(false); setAim(false); setErr(null); setTell(""); setTries(0); setWon(null); };
  return <section className="card al-mission tp-card"><ol className="tp-steps" aria-label={`Step ${at + 1} of 3`}>{STEPS.map((s, i) => <li key={s} className={i < at || stage === "done" ? "ok" : i === at ? "on" : ""} aria-current={i === at ? "step" : undefined}>{s}</li>)}</ol>
    <div className="tp-say"><Pip bust size={62} gaze={false} mood={stage === "done" ? "happy" : tell || err ? "think" : "idle"} /><div><h2>{d.name}</h2><p>{d.say}</p></div></div>
    <div className="tp-cols"><div className="tp-left">
      {stage === "see" && <><div className="code tp-show" translate="no"><pre dangerouslySetInnerHTML={{ __html: paint(d.code, "alpha") }} /></div><p className="tp-tip">{d.tip}</p></>}
      {(stage === "type" || stage === "typed") && <TypeOver target={d.code} onStep={setTyped} onDone={(g) => { setGo(pace(g)); setStage("typed"); }} />}
      {stage === "typed" && go && <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={glide}><Tally p={go} best={was?.speed} /></motion.div>}
      {stage === "memory" && <><AlphaBox label="Write it from memory" value={src} onChange={(v) => { setSrc(v); setErr(null); setTell(""); }} rows={many ? 3 : 2} onRun={check} lines={many} err={err} focus quiet />{tell && <p className="al-err" role="alert">{tell}</p>}{peek && <p className="al-hint tp-peek" translate="no">{d.code}</p>}
        <div className="tp-help"><button className="ripple" aria-pressed={aim} onClick={() => { play("tick"); setAim(!aim); }}>{aim ? "Hide the numbers" : "Show the numbers I need"}</button>{!peek && tries > 0 && <button className="ripple" onClick={() => { play("tap"); setPeek(true); }}><Bulb size={18} /> Let me look</button>}</div></>}
      {stage === "done" && <motion.div className="al-say ok" role="status" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={pop}><Stars n={starsOf(was)} /><b>{won?.chapter ? "Chapter finished" : "You wrote that yourself"}</b><p>{src.replace(/\s/g, "").toLowerCase() === d.code.replace(/\s/g, "").toLowerCase() ? d.tip : "You wrote it your own way, and it gives the same scores. That counts."}</p>{won?.pay && <p className="tp-pay num"><Bolt size={16} />+{won.pay.xp} <Cheddar size={16} />+{won.pay.cheddar}</p>}</motion.div>}
    </div>
    <FiveTable cols={[...d.cols.slice(0, 2), ...(aim && stage === "memory" ? [["Aim for", d.code] as [string, string]] : [])]} live={live} label={stage === "see" ? "This line" : "Your line"} /></div>
    <div className="tp-foot" ref={foot}>{stage === "see" && <Btn big full onClick={() => { setStage("type"); setTyped(""); }}>Let me type it</Btn>}{stage === "typed" && <Btn big full onClick={() => { play("go"); setStage("memory"); }}>Now from memory</Btn>}{stage === "memory" && <Btn big full disabled={!src.trim()} onClick={check}>Check it</Btn>}
      {stage === "done" && (onNext ? <Btn big full tone="good" onClick={() => { play("go"); onNext(); }}>Next <Next size={20} /></Btn> : null)}{stage === "done" && <Btn full tone="ghost" onClick={again}><Redo size={18} /> Once more</Btn>}</div></section>;
}

/** Every line of a chapter in one go, against your own best. */
function Sprint({ chapter, onEnd }: { chapter: Chapter; onEnd: () => void }) {
  const best = useAlpha((s) => s.sprint[chapter.id]), [i, setI] = useState(0), sum = useRef({ hits: 0, slips: 0, ms: 0, best: best ?? 0 }), [end, setEnd] = useState<{ p: Pace; top: boolean } | null>(null), list = chapter.drills;
  const done = (g: Go) => { const s = sum.current; s.hits += Math.max(0, g.hits - 1); s.slips += g.slips.length; s.ms += g.to - g.from; if (i + 1 < list.length) { setI(i + 1); return; } const p: Pace = { speed: Math.round(s.hits / (Math.max(1000, s.ms) / 60_000)), right: s.hits / Math.max(1, s.hits + s.slips), clean: !s.slips }, top = keepSprint(chapter.id, p.speed); setEnd({ p, top }); play(top ? "win" : "star"); if (top) confetti(0.6); };
  return <section className="card al-mission tp-card"><div className="al-title"><h2>{chapter.name}: speed run</h2><span className="num">{Math.min(i + 1, list.length)}/{list.length}</span></div>{end ? <div className="al-say ok" role="status"><b>{end.top ? (sum.current.best ? "A new best" : "Your first time on the board") : "Run finished"}</b><Tally p={end.p} best={sum.current.best} /></div> : <><p>{list[i].say}</p><TypeOver target={list[i].code} onDone={done} /></>}
    <Btn full tone={end ? "accent" : "ghost"} onClick={onEnd}>{end ? "Back to the drills" : "Stop"}</Btn></section>;
}

export function TypeSchool({ onDone }: { /** Every drill is finished. */ onDone: () => void }) {
  const typed = useAlpha((s) => s.typed), [at, setAt] = useState(() => (DRILLS.find((x) => !typed[x.id]) ?? DRILLS[0]).id), [sprint, setSprint] = useState(false), d = drillById(at)!, ch = chapterOf(at), n = DRILLS.indexOf(d), all = DRILLS.filter((x) => typed[x.id]).length, row = useRef<HTMLDivElement>(null);
  useEffect(() => { const t = setTimeout(() => sample(), 700); return () => clearTimeout(t); }, []); useEffect(() => { row.current?.querySelector(".on")?.scrollIntoView({ block: "nearest", inline: "center" }); }, [ch]);
  const move = (id: string) => { setSprint(false); setAt(id); }, later = DRILLS[n + 1];
  return <>{!all && <p className="tp-intro">An alpha is one line that gives every company a number. You buy the high ones. You bet against the low ones, which means you gain if they fall. Start by typing a single word.</p>}
    <div className="tp-chaps" ref={row} role="group" aria-label="Chapters">{CHAPTERS.map((c, i) => { const got = c.drills.filter((x) => typed[x.id]).length; return <button key={c.id} className={c === ch ? "on" : ""} aria-pressed={c === ch} onClick={() => { play("tick"); move((c.drills.find((x) => !typed[x.id]) ?? c.drills[0]).id); }}><b>{i + 1}. {c.name}</b><small className="num">{got === c.drills.length ? "Finished" : `${got}/${c.drills.length}`}</small></button>; })}</div>
    <ol className="al-path tp-path" aria-label={ch.line}>{ch.drills.map((x, k) => { const open = !k || !!typed[x.id] || !!typed[ch.drills[k - 1].id], stars = starsOf(typed[x.id]); return <li key={x.id}><button className={`${x.id === at && !sprint ? "on" : ""} ${stars ? "done" : ""}`} disabled={!open} aria-current={x.id === at || undefined} aria-label={`${x.name}${stars ? `, ${stars} of 3 stars` : open ? "" : ", locked"}`} onClick={() => { play("tick"); move(x.id); }}>{stars === 3 ? <Star size={18} /> : stars ? <Check size={18} /> : open ? k + 1 : <Lock size={15} />}</button></li>; })}
      {ch.drills.every((x) => typed[x.id]) && <li><button className={sprint ? "on" : ""} aria-label="Speed run" onClick={() => { play("go"); setSprint(true); }}><Bolt size={20} /></button></li>}</ol>
    <AnimatePresence initial={false} mode="popLayout"><motion.div key={sprint ? `${ch.id}s` : at} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={glide}>{sprint ? <Sprint chapter={ch} onEnd={() => setSprint(false)} /> : <DrillCard d={d} chapter={ch} onNext={later ? () => move(later.id) : all === DRILLS.length ? onDone : undefined} />}</motion.div></AnimatePresence></>;
}

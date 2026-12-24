import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Btn, glide, pop } from "../components/ui";
import { Bolt, Check, Cheddar, Close, Redo, Streak } from "../components/Icons";
import { paint } from "../code/CodeBox";
import { buzz, confetti, play } from "../lib/juice";
import { useLab } from "../lab/store";
import { dayKey } from "../store";
import { AlphaBox } from "./AlphaBox";
import { FiveTable } from "./FiveTable";
import { scores } from "./five";
import { Oops } from "./lang";
import { dayBefore, puzzleOf } from "./puzzles";
import { mark } from "./same";
import { solveDay, streakOf, useAlpha, type Pay } from "./store";
import "./school.css";

const Code = ({ s }: { s: string }) => <code translate="no" dangerouslySetInnerHTML={{ __html: paint(s, "alpha").trimEnd() }} />;
function Puzzle({ day, real, onNew }: { day: string; real: boolean; onNew: () => void }) {
  const p = useMemo(() => puzzleOf(day), [day]), solved = useAlpha((s) => real && s.day.last === day), [out, setOut] = useState<number[]>([]), [won, setWon] = useState(solved), [pay, setPay] = useState<Pay | null>(null), [src, setSrc] = useState(solved ? p.answer : p.code), [err, setErr] = useState<Oops | null>(null), [tell, setTell] = useState(""), [miss, setMiss] = useState(0);
  const win = (first: boolean) => { setWon(true); setTell(""); setErr(null); const got = real ? solveDay(first, day) : null; setPay(got); play(got && useAlpha.getState().day.streak % 7 === 0 ? "level" : "win"); confetti(got ? 0.8 : 0.3); if (got) useLab.setState((s) => ({ paid: { ...s.paid, alpha: day } })); };
  const choose = (i: number) => { if (won || out.includes(i)) return; buzz("press"); if (i === p.a) win(!miss); else { setMiss(miss + 1); setOut([...out, i]); play("wrong"); setTell("Not that one. Have another look."); } };
  const check = () => { setErr(null); try { const m = mark(src, p.answer); if (m.ok) win(!miss); else { setMiss(miss + 1); setTell(m.text); play("wrong"); } } catch (e) { if (!(e instanceof Oops)) throw e; setMiss(miss + 1); setTell(""); setErr(e); play("wrong"); } };
  return <section className="card al-mission tp-card"><h2>{p.name}</h2><p className="tp-ask">{p.ask}</p>{p.code && p.a >= 0 && <div className="code tp-show" translate="no"><pre dangerouslySetInnerHTML={{ __html: paint(p.code, "alpha") }} /></div>}
    {p.panel && <FiveTable cols={p.cols} panel={p.panel} live={won ? scores(p.code, p.panel) : null} hide={!won} label="Score" />}
    {p.a >= 0 ? <div className={`tp-opts ${p.as}`} role="group" aria-label="Answers">{p.opts.map((o, i) => { const right = won && i === p.a, wrong = out.includes(i); return <button key={o} className={right ? "right" : wrong ? "wrong" : ""} disabled={won || wrong} onClick={() => choose(i)}>{p.as === "code" ? <Code s={o} /> : <span translate={p.panel ? "no" : undefined}>{o}</span>}{right ? <Check size={20} /> : wrong ? <Close size={20} /> : null}</button>; })}</div>
      : <><AlphaBox label="Finish the line" value={src} onChange={(v) => { if (won) return; setSrc(v); setErr(null); setTell(""); }} err={err} onRun={won ? undefined : check} />{!won && <Btn big full onClick={check}>Check it</Btn>}{miss > 1 && !won && <Btn full tone="ghost" onClick={() => { setSrc(p.answer); setMiss(miss + 1); }}>Show me</Btn>}</>}
    {tell && !won && <p className="al-err" role="alert">{tell}</p>}
    {won && <motion.div className="al-say ok" role="status" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={pop}><b>{miss ? "Got there" : "Right first time"}</b><p>{p.why}</p>{p.kind === "broken" && <p>Fixed, it reads <Code s={p.answer} /></p>}{pay && <p className="tp-pay num"><Bolt size={16} />+{pay.xp} <Cheddar size={16} />+{pay.cheddar}</p>}</motion.div>}
    {won && <Btn full tone="white" onClick={onNew}><Redo size={18} /> Play an older one</Btn>}</section>;
}
/** One small puzzle a day, the same for everyone. Older ones can be played for fun, but only today's counts. */
export function AlphaDay() {
  const today = dayKey(), day = useAlpha((s) => s.day), n = streakOf(day), [old, setOld] = useState(""), at = old || today;
  return <><section className="card tp-streak"><Streak size={44} off={!n} /><div><b className="num">{n === 1 ? "1 day" : `${n} days`}</b><small>{n ? (day.last === today ? "Your streak. Come back tomorrow" : "Your streak. Solve today's to keep it") : "Solve today's puzzle to start a streak"}</small></div>{day.best > 1 && <span className="num">Best {day.best}</span>}</section>
    <motion.div key={at} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={glide}>{old && <p className="tp-old">An older puzzle, for fun. <button onClick={() => { play("tap"); setOld(""); }}>Back to today</button></p>}<Puzzle key={at} day={at} real={!old} onNew={() => { play("flip"); setOld(dayBefore(today, 1 + Math.floor(Math.random() * 300))); }} /></motion.div></>;
}

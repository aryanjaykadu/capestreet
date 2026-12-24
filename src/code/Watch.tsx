import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { Back, Halt, Next, Play } from "../components/Icons";
import { pop } from "../components/ui";
import { buzz, isCalm, play } from "../lib/juice";
import { paint } from "./CodeBox";
import { ListBars } from "./Pics";
import type { Oops } from "./explain";
import { changed, looking, tell, type Quiz, type Step } from "./trace";

/** Steps through a finished run: which line, what's in each box, and what had been printed by then. With a quiz it stops and asks before a box changes. */
export function Watch({ code, steps, out, more, error, quiz = [], ask, onSlip, onEnd }: { code: string; steps: Step[]; /** Everything the program printed. */ out: string; more?: boolean; error?: Oops | null; quiz?: Quiz[]; /** The box the quiz is about. */ ask?: string; onSlip?: () => void; onEnd?: () => void }) {
  const [i, setI] = useState(0), [on, setOn] = useState(false), [solved, setSolved] = useState(0), [wrong, setWrong] = useState<string[]>([]), list = useRef<HTMLOListElement>(null), ended = useRef(false);
  const s = steps[i], last = i >= steps.length - 1, q = quiz[solved], stop = !!q && i === q.at - 1, moved = useMemo(() => changed(steps, i), [steps, i]), eyes = useMemo(() => looking(steps, i, code), [steps, i, code]), lines = useMemo(() => code.replace(/\s+$/, "").split("\n").map((l) => paint(l, "py")), [code]), line = stop ? steps[q.at].line : s?.line;
  const go = (n: number) => { if (n < 0 || n >= steps.length || (n > i && stop)) return; play(n > i ? "tick" : "flip"); setI(n); };
  useEffect(() => { if (!on) return; if (last || stop) { setOn(false); return; } const t = setTimeout(() => { play("tick"); setI((n) => Math.min(steps.length - 1, n + 1)); }, isCalm() ? 1300 : 850); return () => clearTimeout(t); }, [on, i, last, stop, steps.length]);
  useEffect(() => { if (last && !stop && solved >= quiz.length && !ended.current) { ended.current = true; onEnd?.(); } }, [last, stop, solved, quiz.length, onEnd]);
  // Only the code moves, never the page.
  useEffect(() => { const box = list.current, el = box?.querySelector<HTMLElement>(".on"); if (box && el && (el.offsetTop < box.scrollTop || el.offsetTop + el.offsetHeight > box.scrollTop + box.clientHeight)) box.scrollTop = el.offsetTop - box.clientHeight / 2; }, [line]);
  if (!s) return <p className="wt-none">There's nothing to step through here. Python stopped before the first line ran.</p>;
  const pick = (o: string) => { if (o !== q.right) { setWrong([...wrong, o]); play("wrong"); onSlip?.(); return; } play("right", solved); setWrong([]); setSolved(solved + 1); setI(q.at); };
  const shown = out.slice(0, last ? undefined : s.out), said = stop ? `Line ${line} runs next.` : tell(steps, i, code);
  return <div className="wt" role="group" aria-label="Watch it run">
    <ol className="wt-code" ref={list} translate="no" tabIndex={0} aria-label="The program">{lines.map((h, k) => <li key={k} className={line === k + 1 ? "on" : ""} aria-current={line === k + 1 ? "step" : undefined}><i>{k + 1}</i><code className="code-line" dangerouslySetInnerHTML={{ __html: h }} /></li>)}</ol>
    <p className="wt-say" role="status"><small>{s.fn && !stop ? `Inside ${s.fn}` : `Step ${i + 1} of ${steps.length}`}</small>{said}</p>
    <div className="wt-boxes">{s.boxes.map((b) => <div key={b.name} className={`wt-box ${moved.includes(b.name) && !stop ? "new" : ""} ${b.kind === "list" ? "list" : ""}`}><small translate="no">{b.name}</small>{b.nums && <ListBars box={b} at={eyes[b.name]} />}<motion.b key={`${b.show}${b.size}`} translate="no" initial={moved.includes(b.name) && !isCalm() ? { scale: 1.25 } : false} animate={{ scale: 1 }} transition={pop}>{b.show.length > 60 ? `${b.size || "Many"} items` : b.show}</motion.b></div>)}{!s.boxes.length && <p>No boxes yet. They show up when a name gets a value.</p>}</div>
    {stop ? <div className="wt-ask"><b>What will <code translate="no">{ask}</code> hold after this line?</b><div>{q.options.map((o) => <button key={o} type="button" className="ripple" disabled={wrong.includes(o)} onClick={() => pick(o)}>{o}</button>)}</div>{wrong.length > 0 && <p role="status">Not that one. Look at the boxes above and work out the line that's lit.</p>}</div>
      : <div className="wt-keys"><button type="button" className="ripple" aria-label="One step back" disabled={i === 0} onClick={() => { setOn(false); go(i - 1); }}><Back size={22} /></button><button type="button" className="ripple main" onClick={() => { if (last) { play("flip"); setI(0); setOn(!quiz.length); } else { play("tap"); buzz(); setOn(!on); } }}>{on ? <><Halt size={20} /> Pause</> : <><Play size={20} /> {last ? "From the start" : "Play"}</>}</button><button type="button" className="ripple" aria-label="One step on" disabled={last} onClick={() => { setOn(false); go(i + 1); }}><Next size={22} /></button></div>}
    {shown && <pre className="py-out" translate="no" aria-label="Printed so far">{shown}</pre>}
    {last && error && <p className="wt-none">It stopped here{error.line ? `, on line ${error.line}` : ""}. {error.text}</p>}{last && more && <p className="wt-none">Only the first {steps.length} steps are kept. The program itself ran on.</p>}</div>;
}

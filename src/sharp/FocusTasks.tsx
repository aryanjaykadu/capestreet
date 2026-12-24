import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Btn, pop } from "../components/ui";
import { TextField } from "../m3/kit";
import { buzz, isCalm, play } from "../lib/juice";
import { broken, gateScore, secs, type Bills, type Gate, type Headline, type Notice, type Round, type Total, type Watch } from "./focus";
import { say } from "./sums";

export interface Result { ok: boolean; /** Times to count, in milliseconds. */ ms: number[]; note: string }
interface Props<T extends Round = Round> { q: T; /** No clocks. */ slow: boolean; onEnd: (r: Result) => void }

function BillsView({ q, slow, onEnd }: Props<Bills>) {
  const from = useRef(performance.now()), done = useRef(false), tap = (row: number, digit: number) => { if (done.current) return; done.current = true; const ok = row === q.row && digit === q.digit, r = q.rows[q.row], took = performance.now() - from.current; onEnd({ ok, ms: ok && !slow ? [took] : [], note: `${r.label} was ${r.left} on the first bill and ${r.right} on the second.${ok && !slow ? ` You found it in ${secs(took)}.` : ""}` }); };
  return <div className="focus-bills"><section aria-label="First bill"><h3>{q.shop}</h3><small>Your order</small>{q.rows.map((r) => <p key={r.label}><span>{r.label}</span><b className="num">{[...r.left].map((x, i) => <i key={i}>{x}</i>)}</b></p>)}</section><section aria-label="Second bill"><h3>{q.shop}</h3><small>The bill they sent</small>{q.rows.map((r, k) => <p key={r.label}><span>{r.label}</span><b className="num">{[...r.right].map((x, i) => <button key={i} aria-label={`${r.label}, digit ${i + 1}: ${x}`} onClick={() => tap(k, i)}>{x}</button>)}</b></p>)}</section></div>;
}

/** Moves on by itself, or by a button when clocks are off. */
function useSteps(n: number, gap: number, slow: boolean, onOver: () => void): [number, () => void] {
  const [i, setI] = useState(0), over = useRef(onOver); over.current = onOver;
  useEffect(() => { if (slow || i >= n) return; const t = setTimeout(() => setI(i + 1), gap); return () => clearTimeout(t); }, [i, slow, n, gap]);
  useEffect(() => { if (i >= n) over.current(); }, [i, n]); return [i, () => setI((k) => Math.min(n, k + 1))];
}
function TotalView({ q, slow, onEnd }: Props<Total>) {
  const [ask, setAsk] = useState(false), [text, setText] = useState(""), [i, next] = useSteps(q.nums.length, q.gap, slow, () => setAsk(true));
  useEffect(() => { if (i < q.nums.length) play("tick"); }, [i]);
  if (!ask) { const v = q.nums[Math.min(i, q.nums.length - 1)]; return <div className="focus-stage"><motion.b key={i} className={`focus-num num ${v < 0 ? "down" : "up"}`} aria-live="assertive" initial={isCalm() ? false : { scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={pop}>{v < 0 ? "−" : "+"}{q.cur}{Math.abs(v)}</motion.b><small className="num">{Math.min(i + 1, q.nums.length)} of {q.nums.length}</small>{slow && <Btn tone="hue" onClick={next}>Next number</Btn>}</div>; }
  const typed = Number(text.replace(/[^\d]/g, "")), send = () => { if (!/\d/.test(text)) return; const ok = typed === q.a; onEnd({ ok, ms: [], note: `${q.nums.map((n, k) => `${n < 0 ? "− " : k ? "+ " : ""}${Math.abs(n)}`).join(" ")} = ${say(q.a, q.cur)}.` }); };
  return <form className="focus-stage" onSubmit={(e) => { e.preventDefault(); send(); }}><h2>What's the total?</h2><TextField label="Total" value={text} onChange={(v) => setText(v.slice(0, 6))} type="tel" auto="off" focus /><Btn type="submit" tone="hue" full disabled={!/\d/.test(text)} quiet>Check</Btn></form>;
}

function Options({ opts, onPick }: { opts: string[]; onPick: (i: number) => void }) { return <div className="focus-opts">{opts.map((o, i) => <button key={o} className="ripple num" onClick={() => { buzz("tap"); onPick(i); }}>{o}</button>)}</div>; }
function HeadlineView({ q, slow, onEnd }: Props<Headline>) {
  const [ask, setAsk] = useState(false); useEffect(() => { if (slow) return; const t = setTimeout(() => setAsk(true), q.show); return () => clearTimeout(t); }, [q, slow]);
  if (ask) return <div className="focus-stage"><h2>{q.ask}</h2><Options opts={q.opts} onPick={(i) => onEnd({ ok: i === q.a, ms: [], note: `The quiet line said ${q.ask.replace(" what?", "")} ${q.opts[q.a]}. The headline had no number in it at all.` })} /></div>;
  return <div className="focus-stage"><div className="focus-loud" aria-hidden="true">{q.loud}</div><div className="focus-quiet">{q.quiet.map((x) => <p key={x.label}>{x.label} <b className="num">{x.value}</b></p>)}</div>{slow && <Btn tone="hue" onClick={() => setAsk(true)}>I've got it</Btn>}</div>;
}

function GateView({ q, slow, onEnd }: Props<Gate>) {
  const [i, setI] = useState(0), taps = useRef<(number | null)[]>([]), from = useRef(performance.now()), [mark, setMark] = useState(false), note = q.notes[i], wait = useRef(0);
  useEffect(() => () => clearTimeout(wait.current), []);
  const go = (hit: boolean) => { if (taps.current.length > i) return; taps.current[i] = hit ? performance.now() - from.current : null; if (hit) { play("tap"); setMark(true); } wait.current = window.setTimeout(() => { setMark(false); if (i + 1 < q.notes.length) { from.current = performance.now(); setI(i + 1); } else { const s = gateScore(q, taps.current), bad = q.notes.find((n, k) => n.real !== (typeof taps.current[k] === "number")); onEnd({ ok: s.ok, ms: slow ? [] : q.notes.flatMap((n, k) => (n.real && taps.current[k] ? [taps.current[k]!] : [])), note: `${s.hits} real ones tapped, ${s.misses} missed, ${s.slips} ${s.slips === 1 ? "fake" : "fakes"} let through.${bad ? ` "${bad.text}" ${bad.why}` : ""} In real life, if you're not sure, open your bank's own app or call the number on your card.` }); } }, hit ? 420 : 0); };
  const latest = useRef(go); latest.current = go;
  useEffect(() => { if (slow) return; const t = setTimeout(() => latest.current(false), q.show); return () => clearTimeout(t); }, [i, slow, q]);
  return <div className="focus-stage"><small className="num">{i + 1} of {q.notes.length}</small><motion.div key={i} className={`focus-note ${mark ? "on" : ""}`} role="status" initial={isCalm() ? false : { y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={pop}><b>Harbour Bank</b><p>{note.text}</p></motion.div>{!slow && <i key={`t${i}`} className="focus-time" style={{ animationDuration: `${q.show}ms` }} />}<Btn big full tone="hue" quiet onClick={() => go(true)}>Looks real</Btn>{slow ? <Btn full tone="white" onClick={() => go(false)}>Leave it alone</Btn> : <p className="muted">If it looks fake, don't tap. It goes away by itself.</p>}</div>;
}

function WatchView({ q, slow, onEnd }: Props<Watch>) {
  const steps = q.rules[0].v.length, done = useRef(false), at = useRef(0), end = (r: Result) => { if (!done.current) { done.current = true; onEnd(r); } }, bad = q.rules[q.a], say = `${bad.name} was the one. Its rule was "${bad.say.toLowerCase()}", and it went from ${bad.v[q.when - 1]} to ${bad.v[q.when]}.`;
  const [i, next] = useSteps(steps, q.gap, slow, () => end({ ok: false, ms: [], note: `Time's up. ${say}` })), now = Math.min(i, steps - 1);
  useEffect(() => { if (i === q.when) at.current = performance.now(); if (i && i < steps) play("tick"); }, [i]);
  const tap = (k: number) => { const early = now < q.when, ok = !early && broken(q, now).includes(k), took = performance.now() - at.current; end({ ok, ms: ok && !slow ? [took] : [], note: early ? `Nothing had broken its rule yet. ${say}` : ok && !slow ? `${say} You caught it in ${secs(took)}.` : say }); };
  return <div className="focus-stage"><div className="focus-watch">{q.rules.map((x, k) => <button key={x.name} className="ripple" onClick={() => tap(k)} aria-label={`${x.name}, ${x.say.toLowerCase()}, now ${x.v[now]}`}><small>{x.name}</small><b className="num">{x.v[now]}</b><span>{x.say}</span></button>)}</div>{slow && now < steps - 1 && <Btn tone="hue" onClick={next}>Next prices</Btn>}<p className="sr" role="status">{slow ? q.rules.map((x) => `${x.name} ${x.v[now]}`).join(", ") : ""}</p></div>;
}

function NoticeView({ q, onEnd }: Props<Notice>) {
  const [at, setAt] = useState(-1), good = useRef(0);
  if (at < 0) return <div className="focus-stage"><article className="focus-paper"><h2>{q.title}</h2>{q.lines.map((l) => <p key={l}>{l}</p>)}</article><Btn full tone="hue" onClick={() => setAt(0)}>I've read it</Btn></div>;
  const z = q.quiz[at]; return <div className="focus-stage" key={at}><small className="num">{at + 1} of {q.quiz.length}</small><h2>{z.ask}</h2><Options opts={z.opts} onPick={(i) => { if (i === z.a) good.current++; if (at + 1 < q.quiz.length) { play("tap"); setAt(at + 1); } else onEnd({ ok: good.current === q.quiz.length, ms: [], note: `${good.current} of ${q.quiz.length} right. The notice said: ${q.lines.join(" ")}` }); }} /></div>;
}

export function FocusTask({ q, slow, onEnd }: Props) {
  switch (q.game) { case "bills": return <BillsView q={q} slow={slow} onEnd={onEnd} />; case "total": return <TotalView q={q} slow={slow} onEnd={onEnd} />; case "headline": return <HeadlineView q={q} slow={slow} onEnd={onEnd} />; case "gate": return <GateView q={q} slow={slow} onEnd={onEnd} />; case "watch": return <WatchView q={q} slow={slow} onEnd={onEnd} />; case "notice": return <NoticeView q={q} slow={slow} onEnd={onEnd} />; }
}

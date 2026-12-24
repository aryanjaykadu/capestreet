import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { Btn, glide } from "../components/ui";
import { play } from "../lib/juice";
import { feel } from "../lib/haptics";
import { After, Board, Dock, Grip, Hud, path, scale, staged, tall, useDrag, useLoop, useRun, type GameProps, type Rounds } from "./kit";
import { hit, slip } from "./heat";
import { clamp, near } from "./logic";
import { brokenBy, hashOf, lineScore, makeSlice, makeSlope, makeStatement, mined, type Block } from "./logic2";

/* ---- Mine a block, then catch the forger ---- */
const NAMES = ["Asha", "Ravi", "Mei", "Tom", "Zara", "Leo", "Noor", "Ines"];
export function Miner({ r, lv, brief, onEnd }: GameProps) {
  const zeros = lv > 9 && !brief ? 2 : 1, total = brief ? 3 : 4, rounds = brief ? 1 : 2, fresh = (prev: string): Block => { const [a, b] = r.mix(NAMES); return { from: a, to: b, amount: r.int(1, 90), prev, nonce: r.int(0, 900) }; };
  const [chain, setChain] = useState<Block[]>(() => [fresh("000000000000")]), [spin, setSpin] = useState(false), [guesses, setGuesses] = useState(0), [edit, setEdit] = useState<{ k: number; was: number } | null>(null), [picked, setPicked] = useState<boolean[]>([]), [shown, setShown] = useState(false), marks = useRef<number[]>([]), acc = useRef(0);
  const last = chain[chain.length - 1], done = mined(hashOf(last), zeros), all = chain.length === total && done;
  const turn = (n: number) => { let b = last, k = 0; while (k < n && !mined(hashOf(b), zeros)) { b = { ...b, nonce: b.nonce + 1 }; k++; } if (!k) return; setChain([...chain.slice(0, -1), b]); setGuesses((g) => g + k); if (mined(hashOf(b), zeros)) { setSpin(false); play("coin"); feel("win"); hit(0.7); } else play("tick"); };
  useLoop((dt) => { acc.current += dt; const every = zeros > 1 ? 0.03 : 0.09; if (acc.current > every) { acc.current = 0; turn(zeros > 1 ? 3 : 1); } }, spin && !done);
  const next = () => { play("whoosh"); if (chain.length < total) setChain([...chain, fresh(hashOf(last))]); else tamper(); };
  const tamper = () => { const k = r.int(0, total - 1); let v = r.int(100, 900); if (v === chain[k].amount) v++; setEdit({ k, was: v }); setPicked(Array(total).fill(false)); setShown(false); play("growl"); };
  const right = edit ? brokenBy(edit.k, total) : [];
  const check = () => { const ok = right.filter((x, i) => x === picked[i]).length / total; marks.current.push(ok); if (ok > 0.7) hit(ok); else slip(); setShown(true); play(ok === 1 ? "right" : "wrong"); };
  const go = () => { if (marks.current.length < rounds) { tamper(); return; } onEnd(0.25 + 0.75 * (marks.current.reduce((a, b) => a + b, 0) / marks.current.length), `It took ${guesses} guesses to mine ${total} blocks. Change one payment and that block's hash changes, so every later block points at something that no longer exists.`); };
  return (
    <Board>
      <div className="gm-brief"><b>{!edit ? `Find a hash that starts with ${zeros === 1 ? "a zero" : "two zeros"}.` : shown ? (right.every((x, i) => x === picked[i]) ? "Exactly. The damage runs forward." : "The damage runs forward from the edit.") : `Someone changed block ${edit.k + 1}. Tap every block that no longer fits.`}</b></div>
      <Hud items={[["Blocks", `${chain.length - (done ? 0 : 1)}/${total}`], ["Guesses", guesses], ["Rule", zeros === 1 ? "0…" : "00…"]]} />
      <div className="gx-chain">{chain.map((b, i) => { const h = hashOf(edit?.k === i ? { ...b, amount: edit.was } : b), ok = mined(hashOf(b), zeros), bad = shown && right[i]; return <div key={i} style={{ display: "contents" }}>{i > 0 && <i className={`gx-link ${bad ? "bad" : ""}`} />}
        <motion.button layout data-still disabled={!edit || shown} className={`gx-block ${bad ? "bad" : edit && !shown && picked[i] ? "pick" : ok && !edit ? "done" : ""}`} aria-pressed={edit ? picked[i] : undefined} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={glide} onClick={() => { play("pop"); setPicked(picked.map((x, k) => (k === i ? !x : x))); }}>
          <span><b>{b.from} pays {b.to} ${edit?.k === i ? <u>{edit.was}</u> : b.amount}</b><small>Block {i + 1}</small></span>
          <span><code>{mined(h, zeros) ? <><u>{h.slice(0, zeros)}</u>{h.slice(zeros)}</> : h}</code><small className="num">try {b.nonce}</small></span>
        </motion.button></div>; })}</div>
      <Dock>{!edit ? (done ? <Btn full tone="good" onClick={next}>{all ? "Seal the chain" : "Add the next block"}</Btn> : <div className="two"><Btn tone="white" quiet onClick={() => turn(1)}>One guess</Btn><Btn tone="hue" quiet onClick={() => setSpin(!spin)}>{spin ? "Pause" : "Keep guessing"}</Btn></div>)
        : shown ? <Btn full tone="hue" onClick={go}>{marks.current.length < rounds ? "Catch another" : "Finish"}</Btn> : <Btn full tone="hue" disabled={!picked.some(Boolean)} onClick={check}>These are broken</Btn>}</Dock>
    </Board>
  );
}

/* ---- Cook the books: one total is a lie ---- */
export const Audit = staged(AuditRound, 2, 5);
function AuditRound({ r, lv, g }: GameProps & { g: Rounds }) {
  const s = useMemo(() => makeStatement(r, lv), []), [hit, setHit] = useState<number | null>(null), limit = Math.max(16, 42 - lv), t = useRef(0), [, draw] = useState(0);
  const tap = (i: number) => { if (hit !== null) return; setHit(i); const ok = i === s.a; g.mark(ok ? clamp(1.05 - Math.max(0, t.current - limit * 0.35) / limit * 0.6, 0.6, 1) : 0, ok ? `${s.lines[s.a].name} should be ${s.truth}: ${s.how}.` : `The lie was in ${s.lines[s.a].name}. ${s.how}, and they wrote ${s.lines[s.a].v}.`); };
  useLoop((dt) => { t.current += dt; draw((n) => n + 1); if (t.current > limit && hit === null) { setHit(-1); g.mark(0, `Time's up. The lie was in ${s.lines[s.a].name}: ${s.how}, and they wrote ${s.lines[s.a].v}.`); } }, hit === null);
  return (
    <Board>
      <div className="gm-brief"><b>The plain lines are checked. One total was changed. Tap it.</b></div>
      <div className="gm-pips" aria-hidden="true"><i style={{ background: `linear-gradient(90deg, var(--h) ${100 - (100 * t.current) / limit}%, var(--well) 0)` }} /></div>
      <motion.div className="gx-sheet" initial={{ y: 60, rotate: -3, opacity: 0 }} animate={{ y: 0, rotate: 0, opacity: 1 }} transition={glide}><h3>{s.title}, in $ millions</h3>{s.lines.map((l, i) => (l.total ? <button key={i} data-still className={hit === null ? "" : i === s.a ? "ok" : i === hit ? "no" : ""} onClick={() => tap(i)}><span>{l.name}</span><span className="num">{l.v < 0 ? `(${-l.v})` : l.v}</span></button> : <div key={i}><span>{l.name}</span><span className="num">{l.v < 0 ? `(${-l.v})` : l.v}</span></div>))}</motion.div>
      {hit === null && <Dock>{g.pips()}<p className="gm-tip">Numbers in brackets are taken away.</p></Dock>}
      <After rounds={g} />
    </Board>
  );
}

/* ---- Draw the line, then see if it holds ---- */
export const DrawLine = staged(LineRound, 2, 4);
function LineRound({ r, lv, brief, g }: GameProps & { g: Rounds }) {
  const H = useMemo(() => tall(330, brief), []), s = useMemo(() => makeSlope(r, lv), []), n = s.pts.length, X = scale(0, n + s.after.length - 1, 16, 344), Y = scale(0, 100, H - 16, 16), I = scale(H - 16, 16, 0, 100), [ends, setEnds] = useState<[number, number]>(s.side > 0 ? [12, 12] : [90, 90]), [go, setGo] = useState(false), held = useRef(0), x1 = X(n - 1);
  const t = useRun(go, 1.7, () => { const k = lineScore(s, ends[0], ends[1]); g.mark(k, `${k > 0.75 ? "Your line runs right along the touches." : "The line should run through the points where price turned."} ${s.hold ? `This time the ${s.side > 0 ? "floor" : "ceiling"} held.` : `Then it broke. Good lines break too, which is why you still need a stop.`}`); });
  const drag = useDrag((x, y, first) => { if (first) held.current = x < 180 ? 0 : 1; setEnds((e) => (held.current ? [e[0], clamp(I(y), 1, 99)] : [clamp(I(y), 1, 99), e[1]])); }, () => play("tick"), !go);
  const shown = go ? s.after.slice(0, Math.ceil(t * s.after.length)) : [];
  return (
    <Board>
      <div className="gm-brief"><b>Price keeps turning at a hidden {s.side > 0 ? "floor" : "ceiling"}. Draw it.</b></div>
      <svg className="gm-art" viewBox={`0 0 360 ${H}`} {...drag}>
        <rect x={x1 + 4} y="8" width={360 - x1 - 12} height={H - 16} rx="16" fill="var(--card2)" />
        <path d={path(s.pts.map((p, i) => [X(i), Y(p)]))} fill="none" stroke="var(--h)" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
        {go && <path d={path([[x1, Y(s.pts[n - 1])], ...shown.map((p, i) => [X(n + i), Y(p)] as [number, number])])} fill="none" stroke={s.hold ? "var(--up)" : "var(--down)"} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />}
        {go && <path d={`M${X(0)} ${Y(s.a)}L${X(n + 7)} ${Y(s.a + s.b * (n + 7))}`} stroke="var(--ink)" strokeWidth="2.500" strokeDasharray="3 8" strokeLinecap="round" />}
        <path d={`M${X(0)} ${Y(ends[0])}L${X(n + 7)} ${Y(ends[0] + ((ends[1] - ends[0]) * (n + 7)) / (n - 1))}`} stroke="var(--butter-b)" strokeWidth="6" strokeLinecap="round" />
        {[0, 1].map((k) => <Grip key={k} x={k ? x1 : X(0) + 14} y={Y(ends[k])} label={k ? "Right end" : "Left end"} value={`${Math.round(ends[k])}`} nudge={(d) => setEnds((e) => (k ? [e[0], clamp(e[1] + d, 1, 99)] : [clamp(e[0] + d, 1, 99), e[1]]))} off={go} />)}
      </svg>
      {!go && <Dock>{g.pips()}<p className="gm-tip">Drag the left and right ends until the line touches the turning points.</p><Btn full tone="hue" onClick={() => { play("go"); setGo(true); }}>See what happens next</Btn></Dock>}
      <After rounds={g} />
    </Board>
  );
}

/* ---- Cut the pie: who owns what ---- */
export const CutPie = staged(PieRound, 2, 5);
function PieRound({ r, lv, tag, g }: GameProps & { g: Rounds }) {
  const q = useMemo(() => makeSlice(r, lv, tag), []), [v, setV] = useState(50), done = !!g.last, was = useRef(50), R = 104;
  const pt = (p: number, rad = R) => { const a = (p / 100) * Math.PI * 2 - Math.PI / 2; return [150 + Math.cos(a) * rad, 150 + Math.sin(a) * rad]; }, wedge = (p: number, rad = R) => { const [x, y] = pt(Math.min(99.9, p), rad); return `M150 150V${150 - rad}A${rad} ${rad} 0 ${p > 50 ? 1 : 0} 1 ${x} ${y}Z`; };
  const drag = useDrag((x, y) => { let p = ((Math.atan2(y - 150, x - 150) + Math.PI / 2) / (Math.PI * 2)) * 100; p = Math.round((p + 100) % 100); if (Math.abs(p - was.current) > 60) p = was.current > 50 ? 99 : 1; if (p !== was.current) { was.current = p; play("tick"); } setV(clamp(p, 1, 99)); }, undefined, !done);
  useEffect(() => { was.current = v; }, [v]);
  const [gx, gy] = pt(v, R + 4);
  return (
    <Board>
      <div className="gm-brief"><b>{q.ask}</b></div>
      <div className="gx-pie"><svg viewBox="0 0 300 300" {...drag}><circle cx="150" cy="150" r={R} fill="var(--hs)" /><path d={wedge(v)} fill="var(--b)" />{done && <path d={wedge(q.a, R + 12)} fill="none" stroke="var(--ink)" strokeWidth="4" strokeDasharray="4 9" strokeLinecap="round" strokeLinejoin="round" />}<circle cx="150" cy="150" r="48" fill="var(--bg)" /><text x="150" y="160" textAnchor="middle" fontSize="30" fontWeight="800" fill="var(--ink)">{v}%</text>{!done && <g role="slider" tabIndex={0} aria-label={`${q.who}'s slice`} aria-valuemin={1} aria-valuemax={99} aria-valuenow={v} className="grip" onKeyDown={(e) => { const d = /Up|Right/.test(e.key) ? 1 : /Down|Left/.test(e.key) ? -1 : 0; if (d) { e.preventDefault(); setV(clamp(v + d * (e.shiftKey ? 5 : 1), 1, 99)); } }}><circle cx={gx} cy={gy} r="17" fill="var(--ink)" /><circle cx={gx} cy={gy} r="6" fill="var(--card)" /></g>}</svg></div>
      <div className="gm-key"><span style={{ "--k": "var(--b)" } as never}>{q.who}: {v}%</span><span style={{ "--k": "var(--hs)" } as never}>Everyone else: {100 - v}%</span></div>
      {!done && <Dock>{g.pips()}<Btn full tone="hue" onClick={() => g.mark(near(v, q.a, 0.06, 0.45), q.note)}>Cut it</Btn></Dock>}
      <After rounds={g} />
    </Board>
  );
}

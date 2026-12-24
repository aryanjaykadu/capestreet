import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { build, saying } from "../alpha/ops";
import { Btn, glide, pop } from "../components/ui";
import { burst } from "../components/Fx";
import { buzz, isCalm, play } from "../lib/juice";
import { CountDown, useCount } from "./action";
import { extra, hit, isFire, slip, useHeat } from "./heat";
import { Board, Dock, useLoop, type GameProps } from "./kit";
import { room } from "./pen";
import { KINDS, MEANS, advance, bare, depth, drop, ended, falling, keysFor, makeWave, pickSignals, press, sourceOf, type, typerScore, type Kind, type Wave } from "./rules/typer";
import "./fun.css";

/** A tiny picture of the kind of company a signal picks. */
const Tiny = ({ v, bars, good }: { v: number[]; bars?: boolean; good: boolean }) => <svg viewBox="0 0 80 40" width="80" height="40" aria-hidden="true" style={{ color: good ? "var(--up)" : "var(--down)" }}>{bars ? v.map((h, i) => <rect key={i} x={40 - v.length * 9 + i * 18 + 2} y={38 - h * 34} width="14" height={h * 34} rx="4" fill="currentColor" />) : <path d={`M${v.map((h, i) => `${4 + (i * 72) / (v.length - 1)} ${36 - h * 32}`).join("L")}`} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />}</svg>;
const Likes = ({ kind }: { kind: Kind }) => { const k = KINDS[kind]; return <div className="fun-likes"><div><small>It buys</small><Tiny v={k.a} bars={k.bars} good /><b>{k.buys}</b></div><div><small>It bets against</small><Tiny v={k.b} bars={k.bars} good={false} /><b>{k.sells}</b></div></div>; };

/** Alpha typer: catch the falling pieces of a trading signal by typing or tapping them. */
export function Typer({ r, lv, brief, onEnd }: GameProps) {
  const n = brief ? 2 : 4, taps = useMemo(() => typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches, []), H = useMemo(() => room(252, brief, 176, 430), []), sigs = useMemo(() => pickSignals(r, lv, n), []), keys = useMemo(() => sigs.map((s) => keysFor(r, s, lv)), []), waves = useRef<Wave[]>([]);
  if (!waves.current.length) waves.current = sigs.map((s) => makeWave(r, s, lv, taps));
  const [i, setI] = useState(0), [read, setRead] = useState(false), [bad, setBad] = useState(""), [, draw] = useState(0), count = useCount(), yard = useRef<HTMLDivElement>(null), run = useRef(0), over = useRef(false), s = sigs[i], w = waves.current[i], total = sigs.reduce((a, x) => a + x.parts.length, 0);
  const spot = (k: number) => { const b = yard.current?.getBoundingClientRect(), p = w.pieces[k]; return b ? { x: b.left + 80 + p.x * (b.width - 160), y: b.top + Math.max(18, depth(w, k) * (H - 56)) } : undefined; };
  const caught = (k: number, high: number) => { const at = spot(k); play("coin", Math.min(7, run.current++)); buzz(10); hit(high < 0.6 ? 1 : 0.7, at); if (at) burst(at.x, at.y + 12, "", 0.6); };
  const miss = (key: string) => { run.current = 0; play("wrong"); slip(); setBad(key); setTimeout(() => setBad(""), 320); };
  const tap = (key: string) => { if (count || read || over.current) return; const d = falling(w).map((k) => [k, depth(w, k)] as const), k = press(w, key); if (k < 0) miss(key); else caught(k, d.find((x) => x[0] === k)![1]); draw((x) => x + 1); };
  const next = () => {
    if (over.current) return; if (i + 1 < n) { play("go"); setRead(false); setI(i + 1); return; }
    over.current = true; const p = waves.current.flatMap((x) => x.pieces).filter((x) => x.state === "got").length, last = sigs[n - 1]; onEnd(typerScore(waves.current), `You caught ${p} of ${total} pieces and wrote ${n} real signals. The last one buys "${KINDS[last.kind].buys.toLowerCase()}" and bets against "${KINDS[last.kind].sells.toLowerCase()}". It's an idea to test, not a sure thing.`);
  };
  useLoop((dt) => {
    const lost = advance(w, dt); if (lost.length) { run.current = 0; play("slam"); slip(spot(lost[0])); if (!isCalm()) yard.current?.animate([0, 5, -4, 2, 0].map((y) => ({ transform: `translateY(${y}px)` })), { duration: 220 }); }
    if (ended(w)) { const clean = w.pieces.every((p) => p.state === "got") && !w.wrong; setRead(true); play("star"); if (clean) { extra(150); burst(innerWidth / 2, innerHeight * 0.34, "CLEAN!", 1.5); } } draw((x) => x + 1);
  }, !count && !read);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; if (read) { if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); next(); } return; }
      if (e.key === "Backspace") { drop(w); draw((x) => x + 1); return; } if (e.key.length !== 1 || count) return; if (e.target instanceof HTMLButtonElement) e.target.blur(); e.preventDefault(); if (e.key === " " || e.repeat) return;
      const d = falling(w).map((x) => [x, depth(w, x)] as const), t = type(w, e.key); if (t.got >= 0) caught(t.got, d.find((x) => x[0] === t.got)?.[1] ?? 1); else if (t.ok) { play("key"); buzz(4); } else { play("no"); run.current = 0; } draw((x) => x + 1);
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  });
  const wide = keys[i].some((x) => x.length > 10), fire = isFire(useHeat.getState());
  return (
    <Board>
      <div className="fun-code"><small>Signal {i + 1} of {n}</small><code translate="no">{s.parts.map((p, k) => { const st = w.pieces[k].state; return <motion.span key={`${i}:${k}:${st}`} className={st || "wait"} initial={st === "got" && !isCalm() ? { scale: 1.5 } : false} animate={{ scale: 1 }} transition={pop}>{st ? p : "·".repeat(Math.min(4, p.trim().length))}</motion.span>; })}</code></div>
      {read ? (
        <motion.div className="fun-read" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={glide} aria-live="polite">
          <h2>What it does</h2><p>{s.say}</p><Likes kind={s.kind} /><p className="gm-tip"><b>Word by word:</b> {saying(build(sourceOf(s)).tree)}.</p>
          <p className="fun-small">A signal is an idea to test. It can be wrong.</p>
        </motion.div>
      ) : <>
        <div className={`fun-sky ${fire && !isCalm() ? "hot" : ""}`} ref={yard} style={{ height: H }} role="application" aria-label="Type the falling pieces, or press the matching keys below">
          <AnimatePresence>{w.pieces.map((p, k) => { if (p.state || w.t < p.at) return null; const typed = w.lock === k ? w.typed : 0, t = bare(p.text), y = Math.min(1, depth(w, k)); return (
            <motion.div key={`${i}:${k}`} className={`fun-piece ${y > 0.72 ? "low" : ""} ${w.lock === k ? "on" : ""}`} style={{ left: `calc(80px + ${p.x.toFixed(3)} * (100% - 160px))`, "--y": `${(y * (H - 56)).toFixed(1)}px` } as CSSProperties} exit={{ opacity: 0, scale: 1.4, transition: { duration: 0.12 } }}>
              {p.riddle ? <b className="say">{MEANS[p.text]}</b> : <b translate="no"><u>{t.slice(0, typed)}</u>{t.slice(typed)}</b>}{p.riddle ? <small translate="no">{typed ? t.slice(0, typed) : "Which piece is it?"}</small> : <small>{MEANS[p.text]}</small>}
            </motion.div>); })}</AnimatePresence>
          <i /><CountDown n={count} />
        </div>
        <Dock><div className={`fun-keys ${wide ? "" : "three"}`}>{keys[i].map((x) => <button key={x} data-still translate="no" className={bad === x ? "bad" : ""} onPointerDown={(e) => { e.preventDefault(); tap(x); }} onClick={(e) => { if (e.detail === 0) tap(x); }}>{x}</button>)}</div></Dock>
      </>}
      {read && <Dock><Btn full tone="hue" quiet onClick={next}>{i + 1 < n ? "Next signal" : "Finish"}</Btn></Dock>}
    </Board>
  );
}

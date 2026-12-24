import { Suspense, lazy, useEffect, useId, useMemo, useRef, useState } from "react";
import { Slider } from "../m3/Slider";
import { AnimatePresence, motion, useMotionValue, useTransform } from "motion/react";
import { CURVES, type Candle, type Exercise } from "../data/course";
import { buzz, play } from "../lib/juice";
import { pop } from "./ui";
import { GameCard } from "../games/GameCard";
import { Formula, rightFormula } from "../code/Formula";


const CodeCard = lazy(() => import("../code/CodeCard").then((m) => ({ default: m.CodeCard })));
export type Answer = number | string | string[] | { errors: number } | { score: number; note: string } | null;
type Of<T extends Exercise["t"]> = Extract<Exercise, { t: T }>;
interface V<T extends Exercise["t"]> { ex: Of<T>; value: Answer; set: (v: Answer, submit?: boolean) => void; locked: boolean; ok: boolean | null; }

export function grade(ex: Exercise, v: Answer): boolean {
  switch (ex.t) {
    case "teach": return true;
    case "pick": case "tap": case "swipe": return v === ex.a;
    case "slide": return typeof v === "number" && Math.abs(v - ex.a) <= ex.tol + 1e-9;
    case "num": return v !== null && v !== "" && Math.abs(Number(v) - ex.a) <= (ex.tol ?? 0.005);
    case "build": return Array.isArray(v) && v.length === ex.a.length && v.every((x, i) => x === ex.a[i]);
    case "match": return !!v && typeof v === "object" && "errors" in v && v.errors <= 1;
    case "formula": return typeof v === "string" && rightFormula(ex, v);
    case "play": case "code": return !!v && typeof v === "object" && "score" in v && v.score >= 0.55;
  }
}
export function isReady(ex: Exercise, v: Answer) {
  if (ex.t === "teach") return true;
  if (ex.t === "build") return Array.isArray(v) && v.length > 0;
  if (ex.t === "formula") return typeof v === "string" && v.trim().length > 2;
  if (ex.t === "num") return typeof v === "string" && v !== "" && v !== "." && Number.isFinite(Number(v));
  return v !== null;
}
export function answerText(ex: Exercise): string {
  switch (ex.t) {
    case "pick": return ex.opts[ex.a];
    case "swipe": return ex.a === "l" ? ex.l ?? "No" : ex.r ?? "Yes";
    case "slide": return CURVES[ex.curve].x(ex.a);
    case "num": return `${ex.pre ?? ""}${ex.a}${ex.post ? (ex.post.length > 1 ? " " : "") + ex.post : ""}`;
    case "build": return ex.a.join(" ");
    case "formula": return ex.a.replace(/\*/g, "×").replace(/\//g, "÷");
    case "tap": return `Candle ${ex.a + 1}`;
    default: return "";
  }
}
export function givenText(ex: Exercise, v: Answer): string {
  if (ex.t === "pick" && typeof v === "number") return ex.opts[v];
  if (ex.t === "swipe") return v === "l" ? ex.l ?? "No" : ex.r ?? "Yes";
  if (ex.t === "slide" && typeof v === "number") return CURVES[ex.curve].x(v);
  if (ex.t === "tap" && typeof v === "number") return `Candle ${v + 1}`;
  if (ex.t === "match") return "Mixed up some pairs";
  if (ex.t === "code") return "";
  if (ex.t === "play") return v && typeof v === "object" && "score" in v ? `Scored ${Math.round(v.score * 100)} out of 100` : "";
  return Array.isArray(v) ? v.join(" ") : String(v);
}
export const promptOf = (ex: Exercise) => ex.t === "teach" ? ex.title : ex.t === "swipe" ? ex.card : ex.t === "match" ? "Match the pairs." : ex.q;

/** How many steps a card has. Picture stories, new words and worked examples open up one tap at a time. */
export const stepsOf = (ex: Exercise) => (ex.t !== "teach" || !ex.prime ? 1 : ex.prime.k === "show" ? ex.prime.steps.length : ex.prime.k === "words" ? ex.prime.words.length : ex.prime.lines.length + 1);

/** `out` holds answers already ruled out, by a wrong try or by a hint. */
export function ExerciseView(p: { ex: Exercise; value: Answer; set: (v: Answer, submit?: boolean) => void; locked: boolean; ok: boolean | null; out?: number[] }) {
  switch (p.ex.t) {
    case "pick": return <Pick {...p} ex={p.ex} out={p.out ?? NONE} />;
    case "swipe": return <Swipe {...p} ex={p.ex} />;
    case "slide": return <Slide {...p} ex={p.ex} />;
    case "match": return <Match {...p} ex={p.ex} />;
    case "build": return <Build {...p} ex={p.ex} />;
    case "tap": return <Tap {...p} ex={p.ex} />;
    case "num": return <Num {...p} ex={p.ex} />;
    case "formula": return <Formula ex={p.ex} value={typeof p.value === "string" ? p.value : ""} set={p.set} locked={p.locked} ok={p.ok} />;
    case "code": return <Suspense fallback={<p className="muted center">Getting the editor</p>}><CodeCard lang={p.ex.lang} id={p.ex.id} done={p.locked} onEnd={(score, note) => p.set({ score, note }, true)} /></Suspense>;
    case "play": return <GameCard ex={p.ex} done={p.value && typeof p.value === "object" && "score" in p.value ? p.value.score : null} onEnd={(score, note) => p.set({ score, note }, true)} />;
    default: return null;
  }
}

const NONE: number[] = [];
function Pick({ ex, value, set, locked, ok, out }: V<"pick"> & { out: number[] }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { const i = Number(e.key) - 1; if (!locked && i >= 0 && i < ex.opts.length && !out.includes(i)) { play("tick"); set(i); } };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [locked, ex, out]);
  return (
    <div className="ex-stack" role="radiogroup" aria-label={ex.q}>
      {ex.opts.map((o, i) => {
        const state = locked && ok !== null ? (value === i ? (ok ? "right" : "wrong") : "") : value === i ? "on" : "";
        return (
          <motion.button key={o} role="radio" aria-checked={value === i} className={`opt ${state} ${out.includes(i) ? "out" : ""}`} disabled={locked || out.includes(i)}
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...pop, delay: i * 0.045 }}
            onClick={() => { play("tick"); buzz(5); set(i); }}>
            <kbd>{i + 1}</kbd><span>{o}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

function Swipe({ ex, value, set, locked, ok }: V<"swipe">) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-16, 16]);
  const lo = useTransform(x, [-110, -20], [1, 0]), ro = useTransform(x, [20, 110], [0, 1]);
  const l = ex.l ?? "No", r = ex.r ?? "Yes";
  const go = (side: "l" | "r") => { if (!locked) { play("tick"); buzz(12); set(side, true); } };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "ArrowLeft") go("l"); if (e.key === "ArrowRight") go("r"); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [locked]);
  return (
    <div className="swipe">
      <div className="swipe-deck">
        <span className="swipe-under u2" /><span className="swipe-under u1" />
        <motion.div className={`swipe-card ${ok === null ? "" : ok ? "right" : "wrong"}`} style={{ x, rotate }} drag={locked ? false : "x"} dragSnapToOrigin dragElastic={0.7} dragConstraints={{ left: 0, right: 0 }}
          initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1, x: locked ? (value === "l" ? -26 : 26) : 0 }} transition={pop}
          onDragEnd={(_, i) => { if (i.offset.x < -90 || i.velocity.x < -600) go("l"); else if (i.offset.x > 90 || i.velocity.x > 600) go("r"); }}>
          <motion.i className="stamp stamp-l" style={{ opacity: lo }}>{l}</motion.i>
          <motion.i className="stamp stamp-r" style={{ opacity: ro }}>{r}</motion.i>
          <p>{ex.card}</p>
        </motion.div>
      </div>
      <div className="swipe-btns">
        <button className={`opt opt-side ${locked && value === "l" ? (ok ? "right" : "wrong") : ""}`} disabled={locked} onClick={() => go("l")}><Arrow flip /> {l}</button>
        <button className={`opt opt-side ${locked && value === "r" ? (ok ? "right" : "wrong") : ""}`} disabled={locked} onClick={() => go("r")}>{r} <Arrow /></button>
      </div>
    </div>
  );
}
const Arrow = ({ flip }: { flip?: boolean }) => <svg width="20" height="20" viewBox="0 0 24 24" style={flip ? { transform: "scaleX(-1)" } : undefined} aria-hidden="true"><path d="M4 12h15M13 5.500 19.500 12 13 18.500" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>;

function Slide({ ex, value, set, locked, ok }: V<"slide">) {
  const c = CURVES[ex.curve];
  const v = typeof value === "number" ? value : ex.start;
  const W = 480, H = 210, P = 14;
  const geo = useMemo(() => {
    const xs = Array.from({ length: 81 }, (_, i) => ex.min + ((ex.max - ex.min) * i) / 80);
    const ys = xs.map(c.f);
    const lo = Math.min(...ys), hi = Math.max(...ys);
    const X = (x: number) => P + ((x - ex.min) / (ex.max - ex.min)) * (W - 2 * P);
    const Y = (y: number) => H - P - ((y - lo) / (hi - lo || 1)) * (H - 2 * P);
    const pts = xs.map((x, i) => `${X(x).toFixed(1)} ${Y(ys[i]).toFixed(1)}`);
    return { X, Y, lo, hi, line: `M${pts.join("L")}`, area: `M${X(ex.min)} ${H}L${pts.join("L")}L${X(ex.max)} ${H}Z` };
  }, [ex]);
  const y = c.f(v);
  const zero = geo.lo < -0.01 && geo.hi > 0;
  return (
    <div className="slide">
      <div className={`slide-read ${ok === null ? "" : ok ? "right" : "wrong"}`}><small>{c.yLabel}</small><b className="num">{c.y(y)}</b></div>
      <svg viewBox={`0 0 ${W} ${H}`} className="curve" aria-hidden="true">
        <defs><clipPath id="under"><rect x="0" y="0" width={geo.X(v)} height={H} /></clipPath></defs>
        <path d={geo.area} fill="var(--hs)" /><path d={geo.area} fill="var(--h)" opacity=".3" clipPath="url(#under)" />
        {zero && <path d={`M0 ${geo.Y(0)}H${W}`} stroke="var(--mute)" strokeWidth="2" strokeDasharray="3 7" strokeLinecap="round" />}
        <path d={geo.line} fill="none" stroke="var(--h)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        {locked && ok === false && <g><path d={`M${geo.X(ex.a)} 0V${H}`} stroke="var(--up)" strokeWidth="3" strokeDasharray="5 6" /><circle cx={geo.X(ex.a)} cy={geo.Y(c.f(ex.a))} r="8" fill="var(--up)" /></g>}
        <path d={`M${geo.X(v)} ${geo.Y(y)}V${H}`} stroke="var(--h)" strokeWidth="3" />
        <circle cx={geo.X(v)} cy={geo.Y(y)} r="13" fill="var(--card)" stroke="var(--h)" strokeWidth="6" />
      </svg>
      <Slider aria-label={ex.q} value={v} min={ex.min} max={ex.max} step={ex.step} disabled={locked} size="s" bubble={false} color="var(--h)" style={{ margin: "0 2.9%", width: "94.2%" }}
        getAriaValueText={c.x} onChange={(_, n) => set(n)} />
      <div className="slide-x">{c.x(v)}</div>
    </div>
  );
}

function Match({ ex, set, locked }: V<"match">) {
  const right = useMemo(() => shuffle(ex.pairs.map((_, i) => i)), [ex]);
  const [l, setL] = useState<number | null>(null), [r, setR] = useState<number | null>(null);
  const [done, setDone] = useState<number[]>([]), [bad, setBad] = useState<[number, number] | null>(null);
  const errors = useRef(0);
  useEffect(() => {
    if (l === null || r === null) return;
    if (l === r) {
      play("coin"); buzz(10);
      const next = [...done, l]; setDone(next); setL(null); setR(null);
      if (next.length === ex.pairs.length) setTimeout(() => set({ errors: errors.current }, true), 380);
    } else {
      errors.current++; play("wrong"); buzz([20, 40, 20]); setBad([l, r]);
      const t = setTimeout(() => { setBad(null); setL(null); setR(null); }, 420);
      return () => clearTimeout(t);
    }
  }, [l, r]);
  const cls = (i: number, on: boolean, side: 0 | 1) => `opt opt-tile ${done.includes(i) ? "gone" : bad?.[side] === i ? "wrong" : on ? "on" : ""}`;
  return (
    <div className="match">
      <div>{ex.pairs.map(([a], i) => <button key={a} className={cls(i, l === i, 0)} disabled={locked || done.includes(i) || !!bad} onClick={() => { play("tick"); setL(i); }}>{a}</button>)}</div>
      <div>{right.map((i) => <button key={i} className={cls(i, r === i, 1)} disabled={locked || done.includes(i) || !!bad} onClick={() => { play("tick"); setR(i); }}>{ex.pairs[i][1]}</button>)}</div>
    </div>
  );
}

function Build({ ex, value, set, locked, ok }: V<"build">) {
  /** Tiles fly within their own card only. When a card is asked again straight away, shared ids would leave the screen empty. */
  const own = useId();
  const used = Array.isArray(value) ? value : [];
  const bag = ex.tiles.filter((t) => !used.includes(t));
  return (
    <div className="build">
      <div className={`build-line ${ok === null ? "" : ok ? "right" : "wrong"}`}>
        <b>{ex.lead}</b>
        <AnimatePresence mode="popLayout">
          {used.map((t) => <motion.button layoutId={`${own}${t}`} key={t} className="tile on" disabled={locked} transition={pop} onClick={() => { play("tick"); set(used.filter((u) => u !== t)); }}>{t}</motion.button>)}
        </AnimatePresence>
        {!used.length && <span className="build-hint">Tap the tiles below</span>}
      </div>
      <div className="build-bag">
        {bag.map((t) => <motion.button layoutId={`${own}${t}`} key={t} className="tile" disabled={locked} transition={pop} onClick={() => { play("tick"); buzz(5); set([...used, t]); }}>{t}</motion.button>)}
      </div>
    </div>
  );
}

function Tap({ ex, value, set, locked, ok }: V<"tap">) {
  const W = 480, H = 250, n = ex.candles.length, slot = W / n;
  const hi = Math.max(...ex.candles.map((c) => c[1])), lo = Math.min(...ex.candles.map((c) => c[2]));
  const Y = (p: number) => 18 + ((hi - p) / (hi - lo)) * (H - 36);
  return (
    <div className="tapchart">
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Candlestick chart">
        {[0.25, 0.5, 0.75].map((g) => <path key={g} d={`M0 ${H * g}H${W}`} stroke="var(--line)" strokeWidth="2" />)}
        {ex.level !== undefined && <g><path d={`M0 ${Y(ex.level)}H${W}`} stroke="var(--accent)" strokeWidth="3.500" strokeDasharray="9 8" /><text x="6" y={Y(ex.level) + 21} className="tap-level">Stop ${ex.level}</text></g>}
        {ex.candles.map((c, i) => <CandleShape key={i} c={c} i={i} x={slot * i + slot / 2} w={slot * 0.46} Y={Y} H={H} slot={slot}
          on={value === i} state={locked ? (i === ex.a ? "right" : value === i && !ok ? "wrong" : "") : ""} onTap={() => { if (!locked) { play("tick"); buzz(6); set(i); } }} />)}
      </svg>
    </div>
  );
}
function CandleShape({ c: [o, h, l, cl], i, x, w, Y, H, slot, on, state, onTap }: { c: Candle; i: number; x: number; w: number; Y: (n: number) => number; H: number; slot: number; on: boolean; state: string; onTap: () => void }) {
  const up = cl >= o, fill = up ? "var(--up)" : "var(--down)", edge = fill;
  const top = Y(Math.max(o, cl)), h2 = Math.max(6, Math.abs(Y(o) - Y(cl)));
  return (
    <g className={`tapcandle ${on ? "on" : ""} ${state}`} role="button" tabIndex={0} aria-pressed={on} aria-label={`Candle ${i + 1}: open ${o}, high ${h}, low ${l}, close ${cl}`}
      onClick={onTap} onKeyDown={(e) => { if (e.key === " ") { e.preventDefault(); onTap(); } }}>
      <rect className="hit" x={x - slot / 2 + 3} y="3" width={slot - 6} height={H - 6} rx="16" />
      <motion.g initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ ...pop, delay: i * 0.06 }} style={{ transformOrigin: `${x}px ${Y((o + cl) / 2)}px`, transformBox: "view-box" as never }}>
        <path d={`M${x} ${Y(h)}V${Y(l)}`} stroke={edge} strokeWidth="6" strokeLinecap="round" />
        <rect x={x - w / 2} y={top} width={w} height={h2} rx="6" fill={fill} />
      </motion.g>
    </g>
  );
}

function Num({ ex, value, set, locked, ok }: V<"num">) {
  const v = typeof value === "string" ? value : "";
  const cur = useRef(v); cur.current = v;
  const press = (k: string) => {
    if (locked) return;
    const s = cur.current;
    if (k === "del") { play("tap"); return set(s.slice(0, -1)); }
    if ((k === "." && s.includes(".")) || s.length >= 9) return;
    play("tick"); buzz(5); set(s === "0" && k !== "." ? k : s + k);
  };
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (/^[0-9.]$/.test(e.key)) press(e.key); if (e.key === "Backspace") press("del"); };
    addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  }, [locked, ex]);
  return (
    <div className="numpad">
      <output className={`num-out ${ok === null ? "" : ok ? "right" : "wrong"}`}><small>{ex.pre}</small><b className="num">{v || <i>?</i>}</b><small>{ex.post}</small></output>
      <div className="keys">{["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "del"].map((k) => <button key={k} disabled={locked} onClick={() => press(k)} aria-label={k === "del" ? "Delete" : k === "." ? "Decimal point" : k}>{k === "del" ? "⌫" : k}</button>)}</div>
    </div>
  );
}

export function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

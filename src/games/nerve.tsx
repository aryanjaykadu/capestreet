import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Btn, glide, pop } from "../components/ui";
import { buzz, isCalm, play } from "../lib/juice";
import { feel } from "../lib/haptics";
import { After, Board, Dock, Hud, cash, path, scale, staged, tall, useLoop, type GameProps, type Rounds } from "./kit";
import { clamp } from "./logic";
import { N, averageCost, beatMark, bubbleScore, cushion, doublings, drop, makeTune, popAt, slide, stuck, tallest, towerScore, type Grid } from "./logic2";
import { CountDown, useCount } from "./action";
import { cool, extra, hit, slip } from "./heat";

/* ---- Double up: merge piles until one is huge ---- */
const TILE = ["#FFF1C9", "#FFDF8A", "#FFC83D", "#FF9F45", "#FF7657", "#FF5D9E", "#C78BFF", "#7FA6FF", "#5BD8E8", "#58E0A0", "#D6FF7A"];
const DIR: Record<string, number> = { ArrowLeft: 0, ArrowRight: 1, ArrowUp: 2, ArrowDown: 3 };
interface Piece { id: number; at: number; v: number; }
export function Merge({ r, lv, brief, onEnd }: GameProps) {
  const goal = brief ? 32 : lv < 6 ? 64 : lv < 12 ? 128 : 256, rate = 8, years = 72 / rate, ids = useRef(0), [grid, setGrid] = useState<Grid>(() => drop(drop(Array(N * N).fill(0), r), r)), [moves, setMoves] = useState(0), [hot, setHot] = useState<number[]>([]), over = useRef(false), from = useRef<{ x: number; y: number } | null>(null), pieces = useRef<Piece[]>([]);
  const best = Math.max(...grid), end = (won: boolean) => { if (over.current) return; over.current = true; const k = doublings(best); setTimeout(() => onEnd(won ? 1 : clamp(k / doublings(goal)) * 0.92, `Your biggest pile doubled ${k} times. At ${rate}% a year, money doubles about every ${years} years, so that's ${k * years} years of waiting. The last double added as much as all the others together.`), 500); };
  const go = (d: number) => {
    if (over.current) return; const m = slide(grid, d); if (!m.moved) { buzz("edge"); return; }
    setMoves((n) => n + 1); setHot(m.merged); play(m.merged.length ? "star" : "tick", Math.min(6, m.merged.length - 1)); if (m.merged.length) { hit(0.5); if (m.merged.length > 1) extra(60 * (m.merged.length - 1)); } else cool(); if (m.merged.length > 1) feel("rise");
    const next = drop(m.grid, r); setGrid(next);
    if (Math.max(...next) >= goal) { play("win"); end(true); } else if (stuck(next)) { play("wrong"); end(false); }
  };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key in DIR) { e.preventDefault(); go(DIR[e.key]); } }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); });
  // Every cell keeps a stable id per value and place, so new tiles pop in while others stay put.
  pieces.current = grid.flatMap((v, at) => { if (!v) return []; const old = pieces.current.find((p) => p.at === at && p.v === v); return [old ?? { id: ++ids.current, at, v }]; });
  return (
    <Board>
      <div className="gm-brief"><b>Swipe to merge equal piles. Reach {cash(goal * 1000)}.</b></div>
      <Hud items={[["Biggest pile", cash(best * 1000)], ["Doubled", `${doublings(best)}x`], ["That's", `${doublings(best) * years} years`]]} />
      <div className="gx-grid" onPointerDown={(e) => { from.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerUp={(e) => { const f = from.current; from.current = null; if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return; go(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 1) : dy < 0 ? 2 : 3); }}>
        {grid.map((_, i) => <i key={i} />)}
        <AnimatePresence>{pieces.current.map((p) => { const c = p.at % N, w = Math.floor(p.at / N); return <motion.div key={p.id} className="gx-tile" style={{ left: `calc(10px + ${c} * (25% - 3px))`, top: `calc(10px + ${w} * (25% - 3px))`, width: "calc(25% - 11px)", height: "calc(25% - 11px)", background: TILE[Math.min(TILE.length - 1, Math.log2(p.v))] }} initial={{ scale: hot.includes(p.at) ? 1.28 : 0.2, opacity: hot.includes(p.at) ? 1 : 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.05 } }} transition={pop}><b className="num">${p.v}k</b></motion.div>; })}</AnimatePresence>
      </div>
      <Dock><div className="gm-line"><span>{moves} moves. Swipe or use the arrow keys.</span><button className="gm-skip" onClick={() => end(false)}>Stop here</button></div></Dock>
    </Board>
  );
}

/* ---- Leverage tower: stack borrowed money, then let the market shake it ---- */
export const Tower = staged(TowerRound, 2, 4);
function TowerRound({ r, lv, brief, g }: GameProps & { g: Rounds }) {
  const H = useMemo(() => tall(330, brief, 290, 420), []), fall = useMemo(() => r.of(lv > 10 ? [9, 11, 14, 17, 19] : [12, 15, 19, 22, 30]), []), W = 150, bh = Math.min(34, (H - 120) / 9), [stack, setStack] = useState<{ x: number; w: number }[]>([{ x: 180 - W / 2, w: W }]), [phase, setPhase] = useState<"build" | "shake" | "done">("build"), t = useRef(0), [, draw] = useState(0), chips = useRef<{ x: number; y: number; w: number; vy: number }[]>([]);
  const top = stack[stack.length - 1], blocks = stack.length - 1, grip = blocks ? stack.slice(1).reduce((n, b) => n + b.w, 0) / (blocks * W) : 1, speed = 1.5 + blocks * 0.28 + lv * 0.035, x = 180 - top.w / 2 + Math.sin(t.current * speed) * 118;
  useLoop((dt) => { if (phase === "build") t.current += dt; chips.current = chips.current.map((c) => ({ ...c, vy: c.vy + 900 * dt, y: c.y + c.vy * dt })).filter((c) => c.y < H + 60); draw((n) => n + 1); }, phase !== "done");
  const place = () => {
    if (phase !== "build" || blocks >= 9) return; const a = Math.max(x, top.x), b = Math.min(x + top.w, top.x + top.w), w = b - a, y = H - 46 - (blocks + 1) * bh;
    if (w < 12) { play("wrong"); chips.current.push({ x, y, w: top.w, vy: 0 }); setPhase("done"); g.mark(0.12, "The block missed completely. In real life that's borrowing more than anyone will lend you."); return; }
    if (w > top.w * 0.95) { play("star", Math.min(7, blocks)); extra(100); setStack([...stack, { x: top.x, w: top.w }]); } else { play("slam"); chips.current.push({ x: x < top.x ? x : b, y, w: top.w - w, vy: 0 }); setStack([...stack, { x: a, w }]); }
  };
  const open = () => {
    setPhase("shake"); play("growl"); const safe = cushion(blocks, grip) > fall, best = tallest(fall);
    setTimeout(() => { setPhase("done"); if (!safe) play("burst"); g.mark(towerScore(blocks, grip, fall), safe ? (blocks === best ? `The market fell ${fall}% and you stood. ${blocks}x is as high as anyone could go: ${best + 1}x dies at a ${Math.round(100 / (best + 1))}% fall.` : `You stood through a ${fall}% fall. There was room for ${best}x if you stacked it neatly.`) : `At ${blocks}x${grip < 0.97 ? ", stacked a bit crooked," : ""} a ${cushion(blocks, grip).toFixed(0)}% fall takes everything. The market fell ${fall}%.`); }, isCalm() ? 200 : 1100);
  };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === " ") { e.preventDefault(); place(); } }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); });
  const dead = phase === "done" && blocks > 0 && cushion(blocks, grip) <= fall;
  return (
    <Board>
      <div className="gm-brief"><b>This market can fall {fall}% in a day. Build as high as you dare, then open the market.</b></div>
      <Hud items={[["Leverage", `${blocks}x`], ["Wiped out by", blocks ? `−${cushion(blocks, grip).toFixed(0)}%` : "Nothing", blocks && cushion(blocks, grip) <= fall + 3 ? "down" : ""], ["Stacking", `${Math.round(grip * 100)}%`]]} />
      <div className={`gx-build ${phase === "shake" ? "quake" : ""}`} onPointerDown={place} data-still role="button" aria-label="Drop the block" tabIndex={0}>
        <svg viewBox={`0 0 360 ${H}`}>
          <path d={`M0 ${H - 40}h360v40H0Z`} fill="#17122B" opacity=".5" />
          {stack.map((b, i) => <rect key={i} x={b.x + (dead ? (i % 2 ? 1 : -1) * i * 16 : 0)} y={dead && i ? H - 46 - bh + ((i * 7) % 12) : H - 46 - i * bh} width={b.w} height={bh - 3} rx="8" fill={i ? ["#FF5D9E", "#7B5CFF", "#2E9BFF", "#1FC58A", "#FFC83D"][i % 5] : "#17122B"} transform={dead && i ? `rotate(${(i % 2 ? 1 : -1) * (14 + i * 9)} ${b.x + b.w / 2} ${H - 46})` : undefined} style={{ transition: "all .45s cubic-bezier(.5,0,.8,.5)" }} />)}
          {phase === "build" && blocks < 9 && <rect x={x} y={H - 46 - (blocks + 1) * bh - 26} width={top.w} height={bh - 3} rx="8" fill={["#FF5D9E", "#7B5CFF", "#2E9BFF", "#1FC58A", "#FFC83D"][(blocks + 1) % 5]} />}
          {chips.current.map((c, i) => <rect key={i} x={c.x} y={c.y} width={Math.max(2, c.w)} height={bh - 3} rx="6" fill="#fff" opacity=".8" />)}
          <text x="180" y={H - 22} textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">Your own money</text>
        </svg>
      </div>
      {phase === "build" && <Dock>{g.pips()}<div className="two"><Btn tone="white" quiet disabled={blocks >= 9} onClick={place}>Drop a block</Btn><Btn tone="hue" quiet disabled={!blocks} onClick={open}>Open the market</Btn></div></Dock>}
      <After rounds={g} />
    </Board>
  );
}

/* ---- Ride the bubble: hold on, but not too long ---- */
export function Bubble({ r, brief, onEnd }: GameProps) {
  const n = brief ? 4 : 8, pops = useMemo(() => Array.from({ length: n }, () => popAt(r)), []), [sold, setSold] = useState<number[]>([]), [held, setHeld] = useState(false), [gone, setGone] = useState<number | null>(null), v = useRef(1), t = useRef(0), beat = useRef(0), [, draw] = useState(0), i = sold.length, wait = useRef(false);
  const finish = (all: number[]) => { const safe = all.filter((x) => x > 0).length; setTimeout(() => onEnd(bubbleScore(all, pops), `You got out in time ${safe} of ${n} times. Bubbles gave no warning, and half of them popped before ${[...pops].sort((a, b) => a - b)[Math.floor(n / 2)].toFixed(1)}x. A selling rule you set in advance beats waiting for a sign.`), 1100); };
  const settle = (x: number) => { wait.current = true; if (x) hit(clamp((x - 0.9) / 2.2, 0.1, 1)); else slip(); const all = [...sold, x]; setTimeout(() => { setSold(all); setGone(null); v.current = 1; t.current = 0; wait.current = false; if (all.length >= n) finish(all); }, 900); };
  const start = () => { if (wait.current || i >= n || held) return; v.current = 1; t.current = 0; setHeld(true); play("pop"); };
  const stop = () => { if (!held) return; setHeld(false); play("coin"); setGone(v.current); settle(v.current); };
  useLoop((dt) => { t.current += dt; v.current = Math.exp(t.current * 0.36); beat.current -= dt; if (beat.current <= 0) { beat.current = Math.max(0.12, 0.62 / v.current); feel(v.current > 2 ? "press" : "tick"); } if (v.current >= pops[i]) { setHeld(false); play("burst"); setGone(0); settle(0); } draw((k) => k + 1); }, held);
  const size = 0.7 + Math.log2(v.current + 0.4) * 0.72, bank = sold.reduce((a, b) => a + b, 0);
  return (
    <Board>
      <div className="gm-brief"><b>Hold to ride the bubble. Let go before it pops.</b></div>
      <Hud items={[["Round", `${Math.min(i + 1, n)} of ${n}`], ["Banked", cash(bank * 100)], ["Put in", cash(Math.min(n, i + (held ? 1 : 0)) * 100)]]} />
      <div className="gx-pond"><motion.div className={`gx-bub ${gone === 0 ? "gone" : ""}`} animate={{ scale: gone === 0 ? 1.4 : Math.min(2.8, size), rotate: held ? [0, 1.5, -1.5, 0] : 0 }} transition={gone === 0 ? pop : { scale: { duration: 0.08 }, rotate: { duration: 0.3, repeat: Infinity } }}><span style={{ transform: `scale(${1 / Math.max(1, Math.min(2.2, size))})` }}>{gone === 0 ? "Popped!" : `${v.current.toFixed(2)}x`}</span></motion.div></div>
      <div className="gx-dots">{pops.map((p, k) => <span key={k} className={sold[k] === undefined ? "" : sold[k] ? "ok" : "no"}>{sold[k] === undefined ? "·" : sold[k] ? `${sold[k].toFixed(1)}` : "0"}{sold[k] !== undefined && <small style={{ display: "block", fontSize: 10.5, opacity: 0.75 }}>of {p.toFixed(1)}</small>}</span>)}</div>
      <Dock><button className={`gx-hold ${held ? "held" : ""}`} data-still disabled={i >= n} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); start(); }} onPointerUp={stop} onPointerCancel={stop} onKeyDown={(e) => { if (e.key === " " && !e.repeat) { e.preventDefault(); start(); } }} onKeyUp={(e) => { if (e.key === " ") stop(); }} onContextMenu={(e) => e.preventDefault()}>{held ? "Let go to sell" : i >= n ? "Done" : "Hold to buy in"}</button></Dock>
    </Board>
  );
}

/* ---- Buy on the beat: the same amount, every time ---- */
export function Beat({ r, lv, brief, onEnd }: GameProps) {
  const n = brief ? 8 : 16, H = 250, gap = Math.max(0.62, 0.95 - lv * 0.015), prices = useMemo(() => makeTune(r, n), []), count = useCount(), t = useRef(-1.6), marks = useRef<(number | null)[]>(Array(n).fill(null)), ticked = useRef(-1), [, draw] = useState(0), [say, setSay] = useState<{ k: number; t: string } | null>(null), over = useRef(false), HIT = 92, px = 118;
  const X = (i: number) => HIT + ((i * gap - t.current) / gap) * px, Y = scale(10, 95, H - 34, 26);
  useLoop((dt) => {
    t.current += dt; const k = Math.floor(t.current / gap);
    if (k > ticked.current && k >= 0 && k < n + 1) { ticked.current = k; play("tick"); }
    const late = marks.current.findIndex((m, i) => m === null && t.current > i * gap + 0.29); if (late >= 0) { marks.current[late] = 0; slip(); setSay({ k: Math.random(), t: "Missed" }); }
    if (!over.current && t.current > (n - 1) * gap + 0.8) { over.current = true; const m = marks.current.map((x) => x ?? 0), bought = m.map((x) => x > 0), a = averageCost(prices, bought), plain = prices.reduce((x, y) => x + y, 0) / n; play("time"); setTimeout(() => onEnd(m.reduce((x, y) => x + y, 0) / n, a ? `You paid $${a.toFixed(2)} a unit on average. The average price was $${plain.toFixed(2)}. The same money buys more units when prices dip, so your cost ends up lower without any guessing.` : "No buys landed. Listen for the tick, then tap with it."), 500); }
    draw((x) => x + 1);
  }, count === 0);
  const tap = () => { if (count || over.current) return; const i = Math.round(t.current / gap); if (i < 0 || i >= n || marks.current[i] !== null) return; const m = beatMark(Math.abs(t.current - i * gap)); marks.current[i] = m; if (m >= 0.7) hit(m); else slip(); play(m >= 1 ? "star" : m ? "drop" : "wrong"); setSay({ k: Math.random(), t: m >= 1 ? "Perfect" : m >= 0.7 ? "Good" : m ? "Just about" : "Off beat" }); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === " " && !e.repeat) { e.preventDefault(); tap(); } }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); });
  const units = prices.reduce((s, p, i) => s + ((marks.current[i] ?? 0) > 0 ? 100 / p : 0), 0), spent = marks.current.filter((m) => (m ?? 0) > 0).length * 100;
  return (
    <Board>
      <div className="gm-brief"><b>$100 on every beat. Tap when the dot crosses the line.</b></div>
      <Hud items={[["Units", units.toFixed(1)], ["Spent", cash(spent)], ["Average cost", units ? `$${(spent / units).toFixed(2)}` : "–"]]} />
      <div className="gx-stage" onPointerDown={tap} data-still role="button" tabIndex={0} aria-label="Tap on the beat">
        <svg viewBox={`0 0 360 ${H}`}>
          <path d={path(prices.map((p, i) => [X(i), Y(p)]))} fill="none" stroke="#8E7BFF" strokeWidth="4" strokeLinejoin="round" />
          <path d={`M${HIT} 14V${H - 14}`} stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".9" />
          {prices.map((p, i) => { const x = X(i), m = marks.current[i]; if (x < -40 || x > 400) return null; const R = 7 + (100 / p) * 3.6; return <g key={i}><circle cx={x} cy={Y(p)} r={m ? R : 13} fill={m === null ? "#fff" : m >= 0.7 ? "#3DDC97" : m > 0 ? "#FFC83D" : "#FF6B6B"} opacity={m === 0 ? 0.6 : 1} /><text x={x} y={Y(p) + (p > 60 ? 34 : -20)} textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#fff">${p}</text></g>; })}
        </svg>
        <AnimatePresence>{say && <motion.b key={say.k} style={{ position: "absolute", left: 24, top: 18, color: "#fff", fontSize: 22 }} initial={{ opacity: 0, y: 12, scale: 0.7 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={pop}>{say.t}</motion.b>}</AnimatePresence>
        <CountDown n={count} />
      </div>
      <Dock><button className="gx-hold" data-still onPointerDown={tap}>Buy</button></Dock>
    </Board>
  );
}
export { glide };

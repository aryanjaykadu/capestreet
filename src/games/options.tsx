import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Btn, Segments, pop } from "../components/ui";
import { Slider } from "../m3/Slider";
import { isCalm, play } from "../lib/juice";
import { After, Board, Dock, Grip, Hud, cash, path, scale, staged, tall, useDrag, useLoop, type GameProps, type Rounds } from "./kit";
import { cool, hit } from "./heat";
import { CALL, PRICES, PUT, SHAPES, binom, cdf, clamp, expect, gauss, matches, mean, payoff, type Leg, type LegKind } from "./logic";

/* ---- Payoff builder: stack option legs until your line covers the dotted one ---- */
const LEGS: { id: LegKind; name: string }[] = [{ id: "buy call", name: "Buy call" }, { id: "sell call", name: "Sell call" }, { id: "buy put", name: "Buy put" }, { id: "sell put", name: "Sell put" }];
export const Payoff = staged(PayoffRound, 2, 4);
function PayoffRound({ r, lv, tag, brief, g }: GameProps & { g: Rounds }) {
  const H = useMemo(() => tall(500, brief, 220, 400), []), goal = useMemo(() => { const reach = lv < 3 && g.i < 2 ? 1 : Math.max(4, lv + 2 + g.i), fits = SHAPES.filter((s) => s.lv <= reach), mine = fits.filter((s) => s.tags.includes(tag)), pool = g.i === 0 && mine.length ? mine : fits.slice(-6); return r.of(pool); }, []);
  const [legs, setLegs] = useState<Leg[]>([]), [k, setK] = useState("100"), [moves, setMoves] = useState(0), won = matches(legs, goal.legs) && legs.length > 0;
  const X = scale(70, 130, 14, 346), Y = scale(-22, 22, H - 18, 14), target = path(PRICES.map((s) => [X(s), Y(clamp(payoff(goal.legs, s), -22, 22))])), mine = PRICES.map((s) => [X(s), Y(clamp(payoff(legs, s), -22, 22))] as [number, number]);
  useEffect(() => { if (won && !g.last) { play("pow"); const t = setTimeout(() => g.mark(clamp(1 - Math.max(0, moves - goal.legs.length) * 0.08, 0.6, 1), `${goal.name}. ${goal.note}`), 500); return () => clearTimeout(t); } }, [won]);
  const add = (l: Leg) => { if (g.last || legs.length >= 5) return; play("drop"); setLegs([...legs, l]); setMoves(moves + 1); };
  const cost = legs.reduce((n, l) => n + (l.kind === "buy call" ? CALL[l.k] : l.kind === "sell call" ? -CALL[l.k] : l.kind === "buy put" ? PUT[l.k] : l.kind === "sell put" ? -PUT[l.k] : 0), 0);
  return (
    <Board>
      <div className="gm-brief"><b>{goal.clue}</b></div>
      <svg className="gm-art" viewBox={`0 0 360 ${H}`}>
        <rect x="14" width="332" y={Y(22)} height={Y(0) - Y(22)} fill="var(--up)" opacity=".1" /><rect x="14" width="332" y={Y(0)} height={Y(-22) - Y(0)} fill="var(--down)" opacity=".1" />
        {[90, 100, 110].map((s) => <g key={s}><path d={`M${X(s)} 14V${H - 18}`} stroke="var(--line)" strokeDasharray="3 5" strokeWidth="1.500" /><text x={X(s)} y={H - 5} textAnchor="middle" className="gm-t">${s}</text></g>)}
        <path d={`M14 ${Y(0)}H346`} stroke="var(--ink)" strokeWidth="1.500" /><text x="18" y={Y(0) - 7} className="gm-t">Profit</text><text x="18" y={Y(0) + 17} className="gm-t">Loss</text>
        <path d={target} fill="none" stroke="var(--ink)" strokeWidth="4" strokeDasharray="1 9" strokeLinecap="round" />
        <motion.path animate={{ d: path(mine), stroke: won ? "var(--up)" : "var(--h)" }} initial={false} transition={{ duration: 0.35, ease: [0.34, 0.8, 0.34, 1] }} fill="none" strokeWidth="5.500" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      {!g.last && <Dock>{g.pips()}
        <div className="legs"><AnimatePresence>{legs.length === 0 && <p className="gm-tip">Match the dotted line. The stock is at $100 now.</p>}{legs.map((l, i) => <motion.button key={`${i}${l.kind}${l.k}`} layout initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={pop} className={`leg ${l.kind.startsWith("buy") ? "buy" : "sell"}`} aria-label={`Remove ${l.kind} ${l.k}`} onClick={() => { play("tick"); setLegs(legs.filter((_, x) => x !== i)); setMoves(moves + 1); }}>{l.kind.replace(/^\w/, (c) => c.toUpperCase())}{l.kind.includes("stock") ? "" : ` ${l.k}`}<i>×</i></motion.button>)}</AnimatePresence></div>
        <Segments value={k} onChange={setK} label="Strike price" options={[90, 100, 110].map((s) => ({ id: String(s), label: `$${s}` }))} />
        <div className="leg-pad">{LEGS.map((l) => <button key={l.id} className={l.id.startsWith("buy") ? "buy" : "sell"} onClick={() => add({ kind: l.id, k: +k })}><b>{l.name}</b><small className="num">{l.id.startsWith("buy") ? "pay" : "get"} ${(l.id.includes("call") ? CALL : PUT)[+k]}</small></button>)}<button className="wide" onClick={() => add({ kind: "buy stock", k: 100 })}><b>Own the stock</b></button></div>
        <div className="gm-line"><span>{legs.length ? (cost > 0 ? `Costs $${cost} in premiums` : cost < 0 ? `Pays you $${-cost} up front` : "Free to set up") : ""}</span>{moves > 3 && <button className="gm-skip" onClick={() => { setLegs(goal.legs); g.mark(0.2, `${goal.name}. ${goal.note}`); }}>Show me</button>}</div></Dock>}
      <After rounds={g} title={g.last && g.last.s >= 0.6 ? goal.name : undefined} />
    </Board>
  );
}

/* ---- Delta tightrope: keep a book of sold calls level while the price moves ---- */
export function Tightrope({ r, lv, brief, onEnd }: GameProps) {
  const H = useMemo(() => tall(430, brief, 250), []), more = H - 250, secs = brief ? 18 : 30, [on, setOn] = useState(false), [hedge, setHedge] = useState(500), sim = useRef({ s: 100, v: 0, t: 0, ok: 0, trail: [100] as number[], sec: 0 }), [, draw] = useState(0);
  const st = sim.current, left = Math.max(0.02, 1 - st.t / secs), vol = 0.1 + lv * 0.002, delta = cdf(Math.log(st.s / 100) / (vol * Math.sqrt(left)) + (vol * Math.sqrt(left)) / 2), need = Math.round(delta * 1000), net = hedge - need, tilt = clamp(net / 420, -1, 1) * 24, safe = Math.abs(net) < 110, over = st.t >= secs;
  useLoop((dt) => {
    const x = sim.current; if (x.t >= secs) return;
    x.v += (gauss(r) * 13 - x.v * 0.9 - (x.s - 100) * 0.35) * dt * (1.7 + lv * 0.03); x.s = clamp(x.s + x.v * dt * 2.1, 80, 120); x.t += dt; if (safe) x.ok += dt; const sec = Math.floor(x.t); if (sec > x.sec) { x.sec = sec; if (safe) hit(0.5); else cool(); }
    if (x.trail.length < x.t * 6) x.trail.push(x.s); draw((n) => n + 1); if (x.t >= secs) play("time");
  }, on && !over);
  const X = scale(0, secs * 6, 8, 352), Y = scale(84, 116, 104 + more, 10), share = st.ok / secs;
  return (
    <Board>
      <Hud items={[["Stock", cash(st.s, 2)], ["You need", `${need} shares`], ["Level for", `${Math.round((st.ok / Math.max(0.1, st.t)) * 100 || 0)}%`, safe ? "up" : "down"]]} />
      <svg className="gm-art" viewBox={`0 0 360 ${H}`}>
        <path d={`M8 ${Y(100)}H352`} stroke="var(--line)" strokeWidth="2" strokeDasharray="3 6" /><text x="352" y={Y(100) - 6} textAnchor="end" className="gm-t">Strike $100</text>
        <path d={path(st.trail.map((v, i) => [X(i), Y(v)]))} fill="none" stroke="var(--h)" strokeWidth="3.500" strokeLinejoin="round" strokeLinecap="round" />
        <g transform={`translate(0 ${more})`}><path d="M180 178L150 242H210Z" fill="var(--b)" />
        <g transform={`rotate(${tilt} 180 176)`}><rect x="40" y="170" width="280" height="12" rx="6" fill={safe ? "var(--up)" : "var(--down)"} /><rect x="42" y="138" width="60" height="32" rx="9" fill="var(--card2)" /><text x="72" y="159" textAnchor="middle" className="gm-t">Calls</text><rect x="258" y={170 - 20 - hedge / 28} width="60" height={20 + hedge / 28} rx="9" fill="var(--b)" /><text x="288" y="164" textAnchor="middle" className="gm-t" fill="var(--bt)" style={{ fill: "var(--bt)" }}>Shares</text>
          <circle cx={180 + tilt * 5} cy="158" r="12" fill="var(--butter-b)" /></g></g>
      </svg>
      <Dock>{over ? <Btn full tone="hue" onClick={() => onEnd(clamp(share / 0.62), `You stayed level ${Math.round(share * 100)}% of the time. A call's delta runs from 0 to 1 as the stock passes the strike, and it swings fastest near expiry. That speed is gamma, and it's why sellers of options have to keep trading.`)}>Close the book</Btn>
        : <><div className="gm-line"><span>Shares you hold</span><b className="num">{hedge}</b></div><Slider size="l" aria-label="Shares you hold" value={hedge} min={0} max={1000} step={10} quiet onChange={(_, n) => setHedge(n)} color={safe ? "var(--up)" : "var(--down)"} />
          {on ? <p className="gm-tip">{safe ? "Level. Keep following the delta." : net > 0 ? "Too many shares. A fall would hurt." : "Too few shares. A rise would hurt."}</p> : <><p className="gm-tip">You sold calls on 1,000 shares. Hold just enough stock to cancel their risk, as the price moves.</p><Btn full tone="hue" onClick={() => { play("go"); setOn(true); }}>Step on</Btn></>}</>}</Dock>
    </Board>
  );
}

/* ---- Drop zone: many futures, one fair price ---- */
type Drop = "price" | "tail" | "band" | "mean";
const ROWS = 10;
const ZONE: Record<string, Drop[]> = { value: ["price", "price"], pricing: ["price", "price"], iv: ["price", "price"], var: ["tail", "tail"], stats: ["band", "tail"], prob: ["band", "mean"], ev: ["mean", "mean"], infer: ["band", "tail"], strategy: ["tail", "mean"], drawdown: ["tail", "tail"] };
export const DropZone = staged(DropRound, 2, 4);
function DropRound({ r, lv, tag, brief, g }: GameProps & { g: Rounds }) {
  const H = useMemo(() => tall(470, brief, 280), []), gap = 14 + ((H - 280) * 0.5) / ROWS, floor = H - 40, roof = 22 + gap * ROWS, room = floor - roof;
  const q = useMemo(() => {
    const modes = ZONE[tag] ?? ["price", "band", "tail", "mean"], mode = modes[g.i % modes.length], step = mode === "price" ? (tag === "iv" ? [2, 5, 3, 6][g.i % 4] : r.int(2, 5)) : r.int(2, 5), strike = 100 + (r.int(-1, 1 + (lv > 8 ? 1 : 0)) * step * 2), p = mode === "mean" ? r.of([0.4, 0.5, 0.6]) : 0.5, probs = binom(ROWS, p);
    const pays = Array.from({ length: ROWS + 1 }, (_, i) => (mode === "price" ? Math.max(0, 100 + (i - 5) * 2 * step - strike) : mode === "mean" ? (i < 4 ? -r.int(1, 4) * 5 : i > 6 ? r.int(2, 8) * 5 : r.of([0, 5])) : 0)), truth = expect(probs, (i) => pays[i]);
    return { mode, step, strike, p, probs, pays, truth, balls: Array.from({ length: 140 }, () => Array.from({ length: ROWS }, () => r.n() < p)) };
  }, []);
  const bins = ROWS + 1, bx = (i: number) => 180 + (i - 5) * 31, at = (i: number) => 100 + (i - 5) * 2 * q.step;
  const [guess, setGuess] = useState(q.mode === "price" ? q.step : 0), [cut, setCut] = useState(5), [reach, setReach] = useState(1), [state, setState] = useState<"set" | "drop" | "end">("set"), cv = useRef<HTMLCanvasElement>(null), [piles, setPiles] = useState<number[]>(() => Array(bins).fill(0) as number[]);
  const max = Math.max(...q.pays, 5), lo = q.mode === "mean" ? Math.min(...q.pays) : 0;
  const settle = () => {
    setState("end"); const n = q.balls.length, ends = q.balls.map((b) => b.filter(Boolean).length);
    if (q.mode === "price" || q.mode === "mean") { const got = mean(ends.map((e) => q.pays[e])), room = Math.max(1.2, (max - lo) * 0.045), s = clamp(1 - (Math.abs(guess - q.truth) - room) / (room * 4)); g.mark(s, q.mode === "price" ? `Fair price ${cash(q.truth, 2)}. Across these ${n} futures the call paid ${cash(got, 2)} on average. An option is worth the average of everything it might pay${tag === "iv" ? `, so a wider spread of prices makes it dearer even though the stock hasn't moved` : ""}.` : `Expected value ${cash(q.truth, 2)}, and these ${n} drops averaged ${cash(got, 2)}. Multiply each result by its chance, then add them up.`); }
    else if (q.mode === "tail") { const share = q.probs.slice(0, cut).reduce((a, b) => a + b, 0), best = [0, 1, 2, 3, 4, 5].sort((a, b) => Math.abs(q.probs.slice(0, a).reduce((x, y) => x + y, 0) - 0.05) - Math.abs(q.probs.slice(0, b).reduce((x, y) => x + y, 0) - 0.05))[0], hit = ends.filter((e) => e < cut).length; g.mark(cut === best ? 1 : Math.abs(cut - best) === 1 ? 0.5 : 0, `${hit} of ${n} landed in your worst zone, and the true chance is ${(share * 100).toFixed(1)}%. The line nearest 5% sits just below ${cash(at(best))}. Value at risk marks where the bad days begin. It says nothing about how bad they get.`); }
    else { const share = q.probs.filter((_, i) => Math.abs(i - 5) <= reach).reduce((a, b) => a + b, 0), hit = ends.filter((e) => Math.abs(e - 5) <= reach).length; g.mark(reach === 1 ? 1 : reach === 2 ? 0.45 : 0.15, `Your band caught ${hit} of ${n}. The true chance is ${(share * 100).toFixed(0)}%. About two thirds of a bell curve sits within one standard deviation of the middle.`); }
  };
  const live = useRef({ t: 0, down: Array(bins).fill(0) as number[] });
  useLoop((dt) => {
    const c = cv.current, x = live.current; if (!c) return; const d = c.getContext("2d")!; x.t += dt * (isCalm() ? 40 : 1); d.clearRect(0, 0, 720, H * 2); d.save(); d.scale(2, 2);
    const css = getComputedStyle(c), ink = css.getPropertyValue("--h"), alt = css.getPropertyValue("--butter-b"), down = Array(bins).fill(0) as number[]; let busy = false;
    q.balls.forEach((b, i) => { const t = (x.t - i * 0.022) / 0.085; if (t < 0) { busy = true; return; } const row = Math.min(ROWS, Math.floor(t)), f = Math.min(1, t - row), k = b.slice(0, row).filter(Boolean).length;
      if (row >= ROWS) { down[k]++; return; } busy = true; const x0 = 180 + (k - row / 2) * 31, x1 = 180 + (k + (b[row] ? 1 : 0) - (row + 1) / 2) * 31; d.fillStyle = i % 2 ? ink : alt; d.beginPath(); d.arc(x0 + (x1 - x0) * f, 14 + (row + f) * gap - Math.sin(Math.PI * f) * 5, 4.2, 0, 7); d.fill(); });
    d.restore(); if (down.some((v, i) => v !== x.down[i])) { x.down = down; setPiles(down); if (Math.random() < 0.4) play("tick"); } if (!busy) settle();
  }, state === "drop");
  const drag = useDrag((x) => { if (q.mode === "tail") setCut(clamp(Math.round((x - 180) / 31 + 5.5), 0, 5)); if (q.mode === "band") setReach(clamp(Math.round(Math.abs(x - 180) / 31 - 0.5), 0, 4)); }, () => play("tick"), state === "set" && (q.mode === "tail" || q.mode === "band"));
  const lit = (i: number) => (q.mode === "tail" ? i < cut : q.mode === "band" ? Math.abs(i - 5) <= reach : q.pays[i] > 0), bad = (i: number) => q.mode === "tail" || q.pays[i] < 0;
  return (
    <Board>
      <div className="gm-brief"><b>{q.mode === "price" ? `140 possible futures. A call pays what lands above $${q.strike}. What's it worth today?` : q.mode === "tail" ? "Drag the line so only the worst 5% of days fall beyond it." : q.mode === "band" ? "Drag the band to catch about two thirds of the days." : `Each ball lands on a payout. What's the average?${q.p !== 0.5 ? ` The pegs lean ${q.p > 0.5 ? "right" : "left"}.` : ""}`}</b></div>
      <div className="gm-layers">
        <svg className="gm-art" viewBox={`0 0 360 ${H}`} {...drag}>
          {Array.from({ length: ROWS }, (_, a) => Array.from({ length: a + 1 }, (_, b) => <circle key={`${a}${b}`} cx={180 + (b - a / 2) * 31} cy={18 + a * gap} r="2.600" fill="var(--mute)" opacity=".6" />))}
          {Array.from({ length: bins }, (_, i) => { const h = Math.min(room - 4, piles[i] * (room / 39)); return <g key={i}><rect x={bx(i) - 14} y={roof} width="28" height={room} rx="7" fill={lit(i) ? (bad(i) ? "var(--down-soft)" : "var(--up-soft)") : q.pays[i] < 0 ? "var(--down-soft)" : "var(--card2)"} /><rect x={bx(i) - 14} y={floor - h} width="28" height={h} rx="7" fill={lit(i) ? (bad(i) ? "var(--down)" : "var(--up)") : q.pays[i] < 0 ? "var(--down)" : "var(--h)"} /><text x={bx(i)} y={floor + 16} textAnchor="middle" className="gm-t s">{q.mode === "mean" ? `${q.pays[i] < 0 ? "−" : ""}${Math.abs(q.pays[i])}` : at(i)}</text>{q.mode === "price" && q.pays[i] > 0 && <text x={bx(i)} y={floor + 32} textAnchor="middle" className="gm-t s up">+{q.pays[i]}</text>}</g>; })}
          {q.mode === "tail" && <g><path d={`M${bx(cut) - 15.5} ${roof - 12}V${floor + 4}`} stroke="var(--down)" strokeWidth="4" strokeLinecap="round" /><Grip flat x={bx(cut) - 15.5} y={roof - 12} label="Worst days start below" value={cash(at(cut))} nudge={(d) => setCut(clamp(cut + d, 0, 5))} off={state !== "set"} /></g>}
          {q.mode === "band" && <g><path d={`M${bx(5 - reach) - 15.5} ${roof - 12}V${floor + 4}M${bx(5 + reach) + 15.5} ${roof - 12}V${floor + 4}`} stroke="var(--up)" strokeWidth="4" strokeLinecap="round" /><Grip flat x={bx(5 + reach) + 15.5} y={roof - 12} label="Width of the band" value={`${cash(at(5 - reach))} to ${cash(at(5 + reach))}`} nudge={(d) => setReach(clamp(reach + d, 0, 4))} off={state !== "set"} /></g>}
        </svg><canvas ref={cv} width={720} height={H * 2} aria-hidden="true" />
      </div>
      {state === "set" && <Dock>{g.pips()}{(q.mode === "price" || q.mode === "mean") && <><div className="gm-line"><span>{q.mode === "price" ? "Your price" : "Your average"}</span><b className="num">{cash(guess, 2)}</b></div><Slider size="m" aria-label={q.mode === "price" ? "Your price" : "Your average"} value={guess} min={lo} max={q.mode === "price" ? Math.max(8, q.step * 5) : max} step={0.5} bubble={(v) => cash(v, 2)} onChange={(_, v) => setGuess(v)} color="var(--h)" /></>}<Btn full tone="hue" onClick={() => { play("whoosh"); live.current = { t: 0, down: Array(bins).fill(0) as number[] }; setState("drop"); }}>Drop 140 futures</Btn></Dock>}
      <After rounds={g} />
    </Board>
  );
}


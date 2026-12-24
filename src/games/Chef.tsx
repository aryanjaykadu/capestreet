import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Hero } from "../hero/Hero";
import { randomLook } from "../hero/types";
import { Btn, glide, pop } from "../components/ui";
import { burst } from "../components/Fx";
import { buzz, isCalm, play } from "../lib/juice";
import { extra } from "./heat";
import { After, Board, Dock, cash, staged, useLoop, type GameProps, type Rounds } from "./kit";
import { EMPTY, FOODS, FULL, count, makeOrders, patience, taste, yearOf, type Food, type Mix, type Order } from "./rules/chef";
import "./fun.css";

const HUE: Record<Food, string> = { shares: "blue", bonds: "mint", gold: "butter", cash: "pink" }, NAME: Record<Food, string> = { shares: "Shares", bonds: "Bonds", gold: "Gold", cash: "Cash" }, LINE: Record<Food, string> = { shares: "Big swings", bonds: "Steady", gold: "Own way", cash: "Never falls" };
const ICON: Record<Food, ReactNode> = {
  shares: <path d="M4 22l7-9 5 5L26 6M19 6h7v7" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />, bonds: <><rect x="4" y="5" width="22" height="20" rx="4" fill="currentColor" /><path d="M9 11h12M9 16h7" stroke="var(--k)" strokeWidth="2.6" strokeLinecap="round" /><circle cx="21" cy="20" r="3" fill="var(--k)" /></>,
  gold: <path d="M9 9h12l5 14H4Z" fill="currentColor" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />, cash: <><rect x="2" y="7" width="26" height="16" rx="4" fill="currentColor" /><circle cx="15" cy="15" r="4.2" fill="var(--k)" /></>,
};
const wedge = (a: number, b: number, R = 62) => { const p = (k: number) => { const t = (k / FULL) * Math.PI * 2 - Math.PI / 2; return `${(80 + Math.cos(t) * R).toFixed(2)} ${(80 + Math.sin(t) * R).toFixed(2)}`; }; return b - a >= FULL ? `M80 ${80 - R}A${R} ${R} 0 1 1 79.99 ${80 - R}Z` : `M80 80L${p(a)}A${R} ${R} 0 ${b - a > FULL / 2 ? 1 : 0} 1 ${p(b)}Z`; };
/** The pan is a pie chart: ten scoops go all the way round. */
function Pan({ mix, box, off, onTake }: { mix: Mix; box: RefObject<HTMLDivElement | null>; off: boolean; onTake: (f: Food) => void }) {
  const n = count(mix); let at = 0;
  return (
    <div className="fun-pan" ref={box}><motion.div key={n} initial={{ scale: isCalm() ? 1 : 1.05 }} animate={{ scale: 1 }} transition={pop}>
      <svg viewBox="0 0 236 160" role="img" aria-label={n ? `In the pan: ${FOODS.filter((f) => mix[f]).map((f) => `${mix[f] * 10}% ${f}`).join(", ")}` : "An empty pan"}>
        <rect x="146" y="68" width="86" height="24" rx="12" fill="#3A3150" /><circle cx="80" cy="80" r="77" fill="#3A3150" /><circle cx="80" cy="80" r="67" fill="#221B33" />
        {Array.from({ length: FULL }, (_, i) => <path key={i} d={wedge(i, i + 1)} fill="none" stroke="#fff" strokeWidth="1" opacity=".16" />)}
        {FOODS.map((f) => { if (!mix[f]) return null; const a = at, b = (at += mix[f]), t = ((a + b) / 2 / FULL) * Math.PI * 2 - Math.PI / 2, d = n === mix[f] && n === FULL ? 0 : 38; return <g key={f} onClick={() => !off && onTake(f)} style={{ cursor: off ? "default" : "pointer" }}><path d={wedge(a, b)} fill={`var(--${HUE[f]}-b)`} stroke="#221B33" strokeWidth="2.5" strokeLinejoin="round" /><text x={80 + Math.cos(t) * d} y={85 + Math.sin(t) * d} textAnchor="middle" fontSize="14" fontWeight="780" fill={`var(--${HUE[f]}-bt)`}>{mix[f] * 10}%</text></g>; })}
        {!n && <text x="80" y="85" textAnchor="middle" fontSize="14" fontWeight="680" fill="#fff">Add ten scoops</text>}
      </svg></motion.div></div>
  );
}
/** Tap to drop a scoop in, or drag it to the pan. */
function Tub({ f, n, off, pan, onAdd, nth }: { f: Food; n: number; off: boolean; pan: RefObject<HTMLDivElement | null>; onAdd: (f: Food) => void; nth: number }) {
  const from = useRef<{ x: number; y: number } | null>(null), drag = useRef(false), ghost = useRef<HTMLElement>(null);
  const move = (e: PointerEvent) => { const p = from.current; if (!p) return; const x = e.clientX - p.x, y = e.clientY - p.y; if (!drag.current && Math.hypot(x, y) < 10) return; drag.current = true; const s = ghost.current!.style; s.opacity = "1"; s.transform = `translate(${x}px, ${y}px) scale(1.15)`; };
  const drop = (e: PointerEvent, take: boolean) => { const s = ghost.current?.style; if (s) { s.opacity = "0"; s.transform = ""; } from.current = null; if (!drag.current || !take) return; const b = pan.current?.getBoundingClientRect(); if (b && e.clientX > b.left && e.clientX < b.right && e.clientY > b.top - 10 && e.clientY < b.bottom + 10) onAdd(f); };
  return (
    <button data-still className="fun-tub" disabled={off} style={{ background: `var(--${HUE[f]}-b)`, color: `var(--${HUE[f]}-bt)`, "--k": `var(--${HUE[f]}-b)` } as CSSProperties} aria-label={`Add a scoop of ${f}. ${LINE[f]}. ${n} in the pan. Key ${nth}.`}
      onPointerDown={(e) => { from.current = { x: e.clientX, y: e.clientY }; drag.current = false; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={move} onPointerUp={(e) => drop(e, true)} onPointerCancel={(e) => drop(e, false)}
      onClick={() => { if (drag.current) { drag.current = false; return; } onAdd(f); }}>
      <svg viewBox="0 0 30 30" width="26" height="26" aria-hidden="true">{ICON[f]}</svg><b>{NAME[f]}</b><small>{LINE[f]}</small><i ref={ghost} aria-hidden="true" style={{ background: `var(--${HUE[f]}-b)` }} />
    </button>
  );
}
const Years = ({ mix }: { mix: Mix }) => <div className="fun-years">{(["good", "bad"] as const).map((y) => { const v = yearOf(mix, y), end = Math.round(1000 * (1 + v / 100)); return <div key={y}><small>{y === "good" ? "Our good year" : "Our bad year"}</small><b className={`num ${v < 0 ? "down" : "up"}`}>{v < 0 ? "−" : "+"}{Math.abs(v).toFixed(0)}%</b><span className="num">$1,000 becomes {cash(end)}</span><i><motion.s style={{ background: v < 0 ? "var(--down)" : "var(--up)" }} initial={{ scaleX: 0 }} animate={{ scaleX: Math.min(1, Math.abs(v) / 30) }} transition={{ ...glide, delay: 0.2 }} /></i></div>; })}</div>;

const ROUNDS = [2, 5];
/** One set of customers for the whole game, so nobody comes in twice. */
const guests = new WeakMap<object, Order[]>();
/** Portfolio kitchen: cook the mix that fits the person, before they walk out. */
export const Chef = staged(ChefRound, ROUNDS[0], ROUNDS[1]);
function ChefRound({ r, lv, brief, g }: GameProps & { g: Rounds }) {
  const o = useMemo(() => { let all = guests.get(r); if (!all) guests.set(r, all = makeOrders(r, lv, brief ? ROUNDS[0] : ROUNDS[1])); return all[g.i % all.length]; }, []), look = useMemo(() => randomLook(), []), limit = patience(lv, brief), left = useRef(limit), bar = useRef<HTMLElement>(null), pan = useRef<HTMLDivElement>(null), [mix, setMix] = useState<Mix>(EMPTY), [bag, setBag] = useState<Food[]>([]), done = useRef(false), n = count(mix), over = !!g.last, fall = -yearOf(mix, "bad"), meter = lv < 6 || brief;
  const add = (f: Food) => { if (done.current) return; if (n >= FULL) { buzz("edge"); return; } play("drop", n); buzz(9); setMix({ ...mix, [f]: mix[f] + 1 }); setBag([...bag, f]); };
  const take = (f: Food) => { if (done.current || !mix[f]) return; play("off"); setMix({ ...mix, [f]: mix[f] - 1 }); const i = bag.lastIndexOf(f); setBag(bag.filter((_, k) => k !== i)); };
  const serve = () => {
    if (done.current || n < FULL) return; done.current = true; const t = taste(o, mix), bad = t.notes.filter((x) => !x.ok), good = t.notes.filter((x) => x.ok);
    if (t.score >= 0.95) burst(innerWidth / 2, innerHeight * 0.4, "DELICIOUS!", 1.5); if (t.score >= 0.6) extra((60 * left.current) / limit); g.mark(t.score, (bad.length ? bad.slice(0, 2) : good.slice(0, 2)).map((x) => x.text).join(" "));
  };
  const leave = () => { if (done.current) return; if (n >= FULL) { serve(); return; } done.current = true; play("time"); g.mark(0, `They got tired of waiting and left. ${o.years <= 3 ? "Money needed soon belongs in cash and bonds." : o.nerve ? "Weak nerves need fewer shares and more bonds and cash." : "A long wait leaves room for lots of shares."}`); };
  useLoop((dt) => { if (done.current) return; left.current -= dt; if (bar.current) { const k = Math.max(0, left.current / limit); bar.current.style.transform = `scaleX(${k})`; bar.current.dataset.low = String(k < 0.25); } if (left.current <= 0) leave(); }, !over);
  useEffect(() => { const k = (e: KeyboardEvent) => { const f = FOODS[Number(e.key) - 1]; if (f) add(f); else if (e.key === "Backspace" && bag.length) take(bag[bag.length - 1]); else if (e.key === "Enter" && n >= FULL && !over && !(e.target instanceof HTMLButtonElement)) serve(); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); });
  return (
    <Board>
      <motion.div className="fun-guest" initial={{ x: isCalm() ? 0 : 160, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={glide}>
        <span><Hero look={look} size={76} bust mood={over ? (g.last!.s >= 0.6 ? "happy" : "shock") : "think"} still /></span><p><b>{o.say}</b></p><i role="timer" aria-label="Patience"><s ref={bar} /></i>
      </motion.div>
      <Pan mix={mix} box={pan} off={over} onTake={take} />
      {!over && <>
        <p className="fun-meter" aria-live="polite">{meter ? (n ? <>Our bad year would take <b className={`num ${fall > 0 ? "down" : "up"}`}>{fall > 0 ? `${fall.toFixed(0)}%` : "nothing"}</b> so far</> : "Shares grow most and fall most. Bonds and cash are calm.") : "No meter from level 6. Trust what you've learned."}</p>
        <div className="fun-tubs">{FOODS.map((f, i) => <Tub key={f} f={f} n={mix[f]} off={n >= FULL} pan={pan} onAdd={add} nth={i + 1} />)}</div>
        <Dock>{g.pips()}<div className="two"><Btn tone="white" quiet disabled={!bag.length} onClick={() => take(bag[bag.length - 1])}>Take one out</Btn><Btn tone="hue" quiet disabled={n < FULL} onClick={serve}>{n < FULL ? `${n} of ${FULL} scoops` : "Serve it"}</Btn></div></Dock>
      </>}
      <AnimatePresence>{over && n > 0 && <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={glide}><Years mix={mix} /></motion.div>}</AnimatePresence>
      <After rounds={g} title={g.last && g.last.s >= 0.95 ? "Delicious" : g.last && g.last.s >= 0.6 ? "Tasty" : "Sent back"} />
      <p className="fun-small">Made-up people and made-up years. These are rules of thumb, not advice.</p>
    </Board>
  );
}

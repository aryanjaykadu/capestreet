import { useEffect, useRef, useState, type FC, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Rng } from "../tracks/kit";
import { Btn, glide, pop } from "../components/ui";
import { Check, Close } from "../components/Icons";
import { Shape } from "../m3/shapes";
import { buzz, isCalm, play } from "../lib/juice";
import "./games.css";
import "./action.css";
import { mean } from "./logic";
import { hit, pace, slip } from "./heat";

/** Every game gets the same three things and gives back a score from 0 to 1 with one sentence about why. */
export interface GameProps { r: Rng; lv: number; /** One short round inside a lesson. */ brief: boolean; tag: string; /** The full skill, when played inside a lesson. */ skill?: string; onEnd: (score: number, note: string) => void; }

export const cash = (n: number, d = 0) => `${n < 0 ? "−" : ""}$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })}`;
/** How tall a drawing can be so the whole game fits one screen. `rest` is what everything else needs, in pixels. */
export const tall = (rest: number, brief: boolean, min = 230, max = 420) => { const w = Math.min(520, innerWidth - 32); return Math.round(Math.max(min, Math.min(max, ((innerHeight - rest - (brief ? 90 : 84)) * 360) / w))); };
export const path = (p: [number, number][]) => (p.length ? "M" + p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") : "");
export const scale = (a: number, b: number, c: number, d: number) => (v: number) => c + ((v - a) / (b - a || 1)) * (d - c);

export const Board = ({ children, className = "" }: { children: ReactNode; className?: string }) => <div className={`gm ${className}`}>{children}</div>;
/** The line of numbers above a game. */
export const Hud = ({ items }: { items: [label: string, value: ReactNode, tone?: string][] }) => <div className="gm-hud">{items.map(([k, v, t]) => <div key={k}><small>{k}</small><b className={`num ${t ?? ""}`}>{v}</b></div>)}</div>;
export const Dock = ({ children }: { children: ReactNode }) => <div className="gm-dock">{children}</div>;

/** Pointer position in the picture's own units, for dragging things straight on a drawing. */
export function useDrag(move: (x: number, y: number, first: boolean) => void, end?: () => void, on = true) {
  const held = useRef(false);
  const at = (e: PointerEvent<SVGSVGElement>, first: boolean) => { const m = e.currentTarget.getScreenCTM(); if (!m) return; const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); move(q.x, q.y, first); };
  return {
    onPointerDown: (e: PointerEvent<SVGSVGElement>) => { if (!on) return; held.current = true; e.currentTarget.setPointerCapture(e.pointerId); buzz(6); at(e, true); },
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => { if (held.current && on) at(e, false); },
    onPointerUp: () => { if (held.current) { held.current = false; end?.(); } },
    onPointerCancel: () => { held.current = false; },
    style: { touchAction: on ? "none" : "auto", cursor: on ? "grab" : "default" } as const,
  };
}
/** A grip you can also move with the arrow keys. */
export function Grip({ x, y, label, value, nudge, off, flat }: { x: number; y: number; label: string; value: string; nudge: (d: number) => void; off?: boolean; flat?: boolean }) {
  const key = (e: KeyboardEvent) => { const d = e.key === "ArrowUp" || e.key === "ArrowRight" ? 1 : e.key === "ArrowDown" || e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); nudge(d * (e.shiftKey ? 5 : 1)); } };
  if (off) return null;
  return <g className="grip" role="slider" tabIndex={0} aria-label={label} aria-valuetext={value} aria-valuenow={0} transform={`translate(${x} ${y})`} onKeyDown={key}><rect x={flat ? -5 : -22} y={flat ? -22 : -5} width={flat ? 10 : 44} height={flat ? 44 : 10} rx="5" /><path d={flat ? "M-1.500-6v12M1.500-6v12" : "M-6-1.500h12M-6 1.500h12"} /></g>;
}

/** Calls `step` every frame with seconds since the last one, and rests while the page is hidden. */
export function useLoop(step: (dt: number) => void, on: boolean) {
  const f = useRef(step); f.current = step;
  useEffect(() => {
    if (!on) return;
    let id = 0, last = performance.now();
    const tick = (t: number) => { const dt = Math.min(0.1, (t - last) / 1000); last = t; if (!document.hidden) f.current(dt * pace()); id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id);
  }, [on]);
}
/** Runs 0 to 1 over `secs`, then calls `done`. Calm mode jumps to the end. */
export function useRun(on: boolean, secs: number, done?: () => void) {
  const [t, set] = useState(0), at = useRef(0), was = useRef(0);
  useEffect(() => { if (!on) { at.current = 0; was.current = 0; set(0); } }, [on]);
  useLoop(() => { if (at.current >= 1) return; const now = performance.now(), dt = was.current ? Math.min(0.4, (now - was.current) / 1000) : 0; was.current = now; at.current = isCalm() ? 1 : Math.min(1, at.current + dt / secs); set(at.current); if (at.current >= 1) done?.(); }, on);
  return t;
}

/** Keeps score over several rounds and ends the game. */
export function useRounds(total: number, onEnd: GameProps["onEnd"]) {
  const [i, setI] = useState(0), marks = useRef<number[]>([]), [last, setLast] = useState<{ s: number; note: string } | null>(null);
  return {
    i, total, last,
    mark: (s: number, note: string) => { marks.current.push(s); setLast({ s, note }); if (s >= 0.6) hit(s); else slip(); play(s >= 0.6 ? "right" : "wrong"); buzz(s >= 0.6 ? 14 : [30, 40, 30]); },
    next: () => { play("tap"); if (i + 1 >= total) onEnd(mean(marks.current), last?.note ?? ""); else { setLast(null); setI(i + 1); } },
    pips: () => <div className="gm-pips" aria-label={`Round ${Math.min(total, i + 1)} of ${total}`}>{Array.from({ length: total }, (_, k) => <i key={k} className={marks.current[k] === undefined ? (k === i ? "now" : "") : marks.current[k] >= 0.6 ? "ok" : "no"} />)}</div>,
  };
}
export type Rounds = ReturnType<typeof useRounds>;
/** Wraps one round of a game, starting each round fresh. */
export const staged = (Round: FC<GameProps & { g: Rounds }>, brief: number, full: number): FC<GameProps> => function Staged(p) { const g = useRounds(p.brief ? brief : full, (s, note) => p.onEnd(s, p.brief ? "" : note)); return <Round key={g.i} {...p} g={g} />; };

/** What just happened and why, after a round. */
export function After({ rounds: g, title, children }: { rounds: Rounds; title?: string; children?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), l = g.last, good = !!l && l.s >= 0.6, more = g.i + 1 < g.total;
  useEffect(() => { if (!l) return; const t = setTimeout(() => box.current?.scrollIntoView({ block: "nearest", behavior: isCalm() ? "auto" : "smooth" }), 260); return () => clearTimeout(t); }, [l]);
  return (
    <AnimatePresence>
      {l && (
        <motion.div ref={box} className={`gm-after ${good ? "ok" : "no"}`} aria-live="polite" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={glide}>
          <motion.span initial={{ scale: 0, rotate: -60 }} animate={{ scale: 1, rotate: 0 }} transition={pop}><Shape is={good ? "cookie9" : "cookie4"} size={46}>{good ? <Check size={24} /> : <Close size={22} />}</Shape></motion.span>
          <div><b>{title ?? (l.s >= 0.95 ? "Spot on" : good ? "Good" : l.s > 0.3 ? "Close" : "Not this time")}</b><p>{l.note}</p>{children}</div>
          <Btn full tone={good ? "good" : "bad"} quiet onClick={g.next}>{more ? "Next round" : "Finish"}</Btn>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

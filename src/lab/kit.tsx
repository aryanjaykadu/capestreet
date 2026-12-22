import { useEffect, useRef, useState, type ReactNode } from "react";
import Slider from "@mui/material/Slider";
import { isPlus, useGame } from "../store";
import { useNav } from "../nav";
import { buzz, play } from "../lib/juice";
import { FREE_RUNS, runsLeft, useLab } from "./store";

export function Dial({ label, value, min, max, step = 1, fmt = String, onChange, disabled }: { label: string; value: number; min: number; max: number; step?: number; fmt?: (v: number) => string; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <div className="lab-dial"><div><span>{label}</span><b className="num">{fmt(value)}</b></div>
      <Slider aria-label={label} value={value} min={min} max={max} step={step} disabled={disabled} getAriaValueText={fmt} onChange={(_, v) => { if (v !== value) { play("tick"); buzz(4); onChange(v as number); } }} /></div>
  );
}
export function Chips<T extends string>({ options, value, onChange, label, disabled }: { options: { id: T; label: string }[]; value: T | T[]; onChange: (v: T) => void; label: string; disabled?: boolean }) {
  const on = (id: T) => (Array.isArray(value) ? value.includes(id) : value === id);
  return <div className="lab-chips" role="group" aria-label={label}>{options.map((o) => <button key={o.id} disabled={disabled} className={on(o.id) ? "on" : ""} aria-pressed={on(o.id)} onClick={() => { play("tick"); buzz(6); onChange(o.id); }}>{o.label}</button>)}</div>;
}
export const Stat = ({ k, v, tone, sub }: { k: string; v: ReactNode; tone?: "up" | "down" | ""; sub?: string }) => <div className="lab-stat"><span>{k}</span><b className={`num ${tone ?? ""}`}>{v}</b>{sub && <small>{sub}</small>}</div>;
export const Notes = ({ teach, lie }: { teach: string; lie: string }) => <section className="lab-notes"><p><b>What this teaches</b>{teach}</p><p><b>Where the model lies</b>{lie}</p></section>;

/** Real pixel width, so chart text never gets stretched. */
export function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(330);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width)))); o.observe(ref.current!); return () => o.disconnect(); }, []);
  return [ref, w] as const;
}
export function ticks(lo: number, hi: number, n = 4) {
  const raw = (hi - lo) / n || 1, mag = 10 ** Math.floor(Math.log10(raw)), f = raw / mag, step = (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * mag, out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return out;
}
export const line = (pts: [number, number][]) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");
export const money = (n: number) => { const a = Math.abs(n), s = n < 0 ? "−" : ""; return a >= 1e9 ? `${s}$${(a / 1e9).toFixed(1)}B` : a >= 1e6 ? `${s}$${(a / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M` : a >= 1e4 ? `${s}$${(a / 1e3).toFixed(0)}k` : `${s}$${a.toLocaleString("en-US", { maximumFractionDigits: a < 10 ? 2 : 0 })}`; };
export const perc = (n: number, d = 1) => `${n < 0 ? "−" : ""}${Math.abs(n * 100).toFixed(d)}%`;
export const css = (name: string) => getComputedStyle(document.querySelector(".lab") ?? document.documentElement).getPropertyValue(name).trim();

export function RunsLeft() {
  const lab = useLab(), plus = useGame((g) => isPlus(g)), open = useNav((n) => n.open);
  const n = Math.max(0, runsLeft(lab));
  return plus ? <p className="muted center">Unlimited runs with Blue Chip.</p>
    : <p className="muted center">{n ? `${n} of ${FREE_RUNS} free data runs left today.` : "Today's free data runs are used up."} <button className="lab-link" onClick={() => { play("tap"); open({ paywall: true }); }}>Go unlimited</button></p>;
}
export const useAlive = () => { const a = useRef(true); useEffect(() => { a.current = true; return () => { a.current = false; }; }, []); return a; };

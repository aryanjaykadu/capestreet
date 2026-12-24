import { useRef, type PointerEvent, type ReactNode } from "react";
import { say, ticks } from "./sums";
import type { Form } from "./graphs";

/** The drawing board every chart shares: 360 wide, with room for numbers on the left and labels below. */
export const W = 360, L = 46, R = 350, T = 16, B = 198, H = 226;
export interface Room { l: number; r: number; t: number; b: number }
export const ROOM: Room = { l: L, r: R, t: T, b: B };
export const xAt = (i: number, n: number, o = ROOM) => o.l + 12 + (i * (o.r - o.l - 24)) / Math.max(1, n - 1);
export const nearX = (x: number, n: number, o = ROOM) => Math.max(0, Math.min(n - 1, Math.round(((x - o.l - 12) / (o.r - o.l - 24)) * (n - 1))));
export const slot = (i: number, n: number, o = ROOM) => o.l + ((o.r - o.l) * (i + 0.5)) / n;
export const inSlot = (x: number, n: number, o = ROOM) => Math.max(0, Math.min(n - 1, Math.floor(((x - o.l) / (o.r - o.l)) * n)));
export const yAt = (lo: number, hi: number, o = ROOM) => (v: number) => o.b - ((v - lo) / (hi - lo || 1)) * (o.b - o.t);
export const trace = (p: [number, number][]) => p.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

/** A chart you can put a finger on. Points come back in drawing units. */
export function Board({ children, onDrag, h = H, way = "x", label }: { children: ReactNode; onDrag?: (x: number, y: number, first: boolean) => void; h?: number; /** Which way the finger moves, so the page can still scroll the other way. */ way?: "x" | "both"; label: string }) {
  const held = useRef(false), send = (e: PointerEvent<SVGSVGElement>, first: boolean) => { const b = e.currentTarget.getBoundingClientRect(); if (b.width) onDrag?.(((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * h, first); };
  return <svg viewBox={`0 0 ${W} ${h}`} className={`sharp-svg ${onDrag ? `drag-${way}` : ""}`} role="img" aria-label={label} onPointerDown={onDrag && ((e) => { if (e.button) return; held.current = true; e.currentTarget.setPointerCapture(e.pointerId); send(e, true); })} onPointerMove={onDrag && ((e) => { if (held.current) send(e, false); })} onPointerUp={() => { held.current = false; }} onPointerCancel={() => { held.current = false; }}>{children}</svg>;
}
/** Grid lines and numbers up the side. */
export function Side({ lo, hi, cur = "", parts = 5, o = ROOM, right, at }: { lo: number; hi: number; cur?: string; parts?: number; o?: Room; right?: boolean; at?: number[] }) {
  const y = yAt(lo, hi, o); return <g className="sharp-side">{(at ?? ticks(lo, hi, parts)).map((v) => <g key={v}>{!right && <path d={`M${o.l} ${y(v)}H${o.r}`} className={v === 0 ? "zero" : ""} />}<text x={right ? o.r + 6 : o.l - 6} y={y(v) + 4.5} textAnchor={right ? "start" : "end"}>{say(v, cur)}</text></g>)}</g>;
}
export function Foot({ labels, line, o = ROOM, on }: { labels: string[]; line?: boolean; o?: Room; on?: number }) { const n = labels.length; return <g className="sharp-foot">{labels.map((l, i) => <text key={i} x={line ? xAt(i, n, o) : slot(i, n, o)} y={o.b + 19} textAnchor="middle" className={on === i ? "on" : ""}>{l}</text>)}</g>; }
/** A note with an arrow that points at part of the picture. */
export function Point({ x, y, text, tone = "up", low }: { x: number; y: number; text: string; tone?: "up" | "down"; /** Put the note under the point. */ low?: boolean }) {
  const w = Math.min(W - 8, text.length * 7.3 + 18), left = Math.max(4, Math.min(W - w - 4, x - w / 2)), under = low || y < 44, top = under ? y + 14 : y - 38;
  return <g className={`sharp-point ${tone}`}><path d={under ? `M${x} ${y + 5}l-7 10h14z` : `M${x} ${y - 5}l-7 -10h14z`} /><rect x={left} y={top} width={w} height="24" rx="12" /><text x={left + w / 2} y={top + 16.5} textAnchor="middle">{text}</text></g>;
}
export function Dots({ p, big }: { p: [number, number][]; big?: number }) { return <>{p.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === big ? 7 : 4} className="sharp-dot" />)}</>; }

/** One of several small charts to choose from. */
export function Mini({ form, labels, v, hi = 100 }: { form: Form; labels?: string[]; v: number[]; hi?: number }) {
  if (form === "table") return <span className="sharp-mini-table">{v.map((x, i) => <span key={i}><i>{labels?.[i]}</i><b className="num">{x}</b></span>)}</span>;
  const o = { l: labels ? 30 : 8, r: 176, t: 10, b: labels ? 96 : 104 }, y = yAt(0, hi, o), n = v.length;
  return <svg viewBox="0 0 180 116" className="sharp-svg" aria-hidden="true">{labels ? <Side lo={0} hi={hi} o={o} at={[0, 20, 40, 60, 80, 100]} /> : <path d={`M${o.l} ${o.b}H${o.r}`} className="sharp-base" />}
    {form === "bars" ? v.map((x, i) => <rect key={i} x={slot(i, n, o) - ((o.r - o.l) / n) * 0.32} width={((o.r - o.l) / n) * 0.64} y={y(x)} height={o.b - y(x)} rx="3" className="sharp-bar" />) : <><path d={trace(v.map((x, i) => [xAt(i, n, o), y(x)]))} className="sharp-line" />{labels && <Dots p={v.map((x, i) => [xAt(i, n, o), y(x)])} />}</>}
    {labels && <g className="sharp-foot">{labels.map((l, i) => <text key={i} x={form === "bars" ? slot(i, n, o) : xAt(i, n, o)} y={o.b + 15} textAnchor="middle">{l.slice(0, n > 5 ? 2 : 3)}</text>)}</g>}</svg>;
}

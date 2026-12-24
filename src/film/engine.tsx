import type { ReactNode } from "react";

/** A film is a drawing worked out from two numbers: the second it's at, and the knob the learner is holding.
 *  Nothing is recorded, so it can run backwards, stop anywhere, and tell a different story when the knob moves. */
export interface Beat { /** The second this line starts. */ at: number; say: string; }
export interface Knob { label: string; min: number; max: number; step: number; start: number; show: (v: number) => string; }
export interface Film { id: string; skill: string; title: string; secs: number; knob: Knob; beats: (k: number) => Beat[]; draw: (t: number, k: number) => ReactNode; }
export const W = 360, H = 250;

export const clamp = (x: number, lo = 0, hi = 1) => (x < lo ? lo : x > hi ? hi : x);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** How far through a stretch of time we are, from 0 to 1. */
export const span = (t: number, from: number, to: number) => clamp((t - from) / Math.max(0.0001, to - from));
export const smooth = (x: number) => x * x * (3 - 2 * x);
/** Goes a little too far and settles, the way things in this app move. */
export const spring = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3) * Math.cos(x * 7.2));
export const ease = (t: number, from: number, to: number) => smooth(span(t, from, to));
export const pops = (t: number, at: number, len = 0.55) => spring(span(t, at, at + len));
export const usd = (n: number, digits = 0) => `${n < 0 ? "−" : ""}$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
export const beatAt = (beats: Beat[], t: number) => { let i = 0; beats.forEach((b, j) => { if (t >= b.at) i = j; }); return i; };
/** The same seed always gives the same luck, so a film plays out the same way every time. */
export function luck(seed: number, run = 0): number { let h = (Math.imul(run + 1, 0x9e3779b1) ^ Math.imul(seed + 1, 0x85ebca6b)) | 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }

/* ---- the props ---- Every one takes plain numbers, so a scene reads like a list of what's on stage. */
const n1 = (n: number) => Math.round(n * 10) / 10;
export const Word = ({ x, y, children, size = 17, tone = "", at = "middle", o = 1 }: { x: number; y: number; children: ReactNode; size?: number; tone?: string; at?: "start" | "middle" | "end"; o?: number }) => <text x={n1(x)} y={n1(y)} textAnchor={at} fontSize={size} className={`fm-t ${tone}`} opacity={clamp(o)}>{children}</text>;
/** A bar standing on `y`. */
export const Bar = ({ x, y, w, h, tone = "", r = 6 }: { x: number; y: number; w: number; h: number; tone?: string; r?: number }) => (h < 0.5 ? null : <rect x={n1(x)} y={n1(y - h)} width={n1(w)} height={n1(h)} rx={Math.min(r, w / 2, h / 2)} className={`fm-b ${tone}`} />);
export const Coin = ({ x, y, r = 11, s = 1, tone = "", o = 1 }: { x: number; y: number; r?: number; s?: number; tone?: string; o?: number }) => (s <= 0.01 || o <= 0.01 ? null : <g transform={`translate(${n1(x)} ${n1(y)}) scale(${n1(s * 10) / 10})`} opacity={clamp(o)}><circle r={r} className={`fm-coin ${tone}`} /><path d={`M0 ${-r * 0.42}V${r * 0.42}`} className="fm-ink" strokeWidth={r * 0.26} /></g>);
/** A small person: a round head on a round body. */
export const Body = ({ x, y, s = 1, tone = "a", sad = false, o = 1 }: { x: number; y: number; s?: number; tone?: string; sad?: boolean; o?: number }) => <g transform={`translate(${n1(x)} ${n1(y)}) scale(${n1(s * 100) / 100})`} opacity={clamp(o)}><path d="M-19 0C-19-22-10-28 0-28S19-22 19 0Z" className={`fm-who ${tone}`} /><circle cy="-42" r="17" className="fm-face" /><circle cx="-5.5" cy="-43" r="2.3" className="fm-eye" /><circle cx="5.5" cy="-43" r="2.3" className="fm-eye" /><path d={sad ? "M-5-34Q0-38 5-34" : "M-5-36Q0-31 5-36"} className="fm-ink" fill="none" strokeWidth="2.4" /></g>;
export const Card = ({ x, y, w, h, children, tone = "", s = 1, turn = 0 }: { x: number; y: number; w: number; h: number; children?: ReactNode; tone?: string; s?: number; turn?: number }) => (s <= 0.01 ? null : <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1(turn)}) scale(${n1(s * 100) / 100})`}><rect x={-w / 2} y={-h / 2} width={w} height={h} rx={Math.min(14, h / 2.6)} className={`fm-card ${tone}`} />{children}</g>);
/** A line that draws itself. `upTo` is how much of it is showing. */
export function Path({ pts, upTo = 1, tone = "", w = 6, dash }: { pts: [number, number][]; upTo?: number; tone?: string; w?: number; dash?: string }) {
  const far = clamp(upTo) * (pts.length - 1), i = Math.floor(far), f = far - i; if (pts.length < 2 || far <= 0) return null; const show = pts.slice(0, i + 1); if (f > 0 && pts[i + 1]) show.push([mix(pts[i][0], pts[i + 1][0], f), mix(pts[i][1], pts[i + 1][1], f)]);
  return <path d={show.map(([x, y], j) => `${j ? "L" : "M"}${n1(x)} ${n1(y)}`).join("")} className={`fm-l ${tone}`} strokeWidth={w} strokeDasharray={dash} />;
}
export const Arrow = ({ x1, y1, x2, y2, upTo = 1, tone = "" }: { x1: number; y1: number; x2: number; y2: number; upTo?: number; tone?: string }) => { const u = clamp(upTo); if (u <= 0.02) return null; const x = mix(x1, x2, u), y = mix(y1, y2, u), a = Math.atan2(y2 - y1, x2 - x1), wing = (d: number) => `${n1(x - Math.cos(a + d) * 11)} ${n1(y - Math.sin(a + d) * 11)}`; return <path d={`M${n1(x1)} ${n1(y1)}L${n1(x)} ${n1(y)}M${wing(0.6)}L${n1(x)} ${n1(y)}L${wing(-0.6)}`} className={`fm-l ${tone}`} strokeWidth="5" />; };
export const Floor = ({ y = 212 }: { y?: number }) => <path d={`M18 ${y}H342`} className="fm-floor" />;

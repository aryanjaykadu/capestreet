import type { CSSProperties, ReactNode } from "react";
import { motion } from "motion/react";
import { glide, pop } from "./ui";
import "./prime.css";

/** Little teaching pictures, drawn from one line of text such as "bar Last year $5, This year $6". easy.txt holds them all. */
export const PICS = ["bar", "pie", "line", "swap", "split", "scale", "dots", "candle", "big", "list"] as const;
const num = (s: string) => Number(s.replace(/−/g, "-").replace(/[^\d.-]/g, "")) || 0;
/** "Year 1 $110" is the label "Year 1" and the value "$110". A few values carry a unit, as in "At ₹10 50 units". */
export const pairs = (s: string): [label: string, value: string, n: number][] => s.split(/,\s+/).map((x) => { const m = x.match(/^(.*?)\s+(\S*\d\S*(?: units)?)$/); return m ? [m[1], m[2], num(m[2])] : [x, "", 0]; });

/* Lines are lists of heights from 0 to 100, spread evenly from left to right. */
const wild = [30, 62, 20, 74, 36, 88, 44, 70, 24, 80, 52, 78], calm = [30, 33, 37, 41, 46, 50, 55, 59, 64, 69, 73, 78];
export const LINES: Record<string, number[][]> = {
  up: [[18, 26, 24, 38, 36, 52, 50, 66, 64, 82]], down: [[82, 70, 74, 56, 60, 44, 48, 30, 32, 16]], curve: [[12, 13, 15, 17, 20, 25, 32, 42, 57, 86]], crash: [[58, 66, 74, 84, 80, 30, 22, 14, 12]], flat: [[50, 52, 49, 51, 50, 49, 51, 50, 50]],
  wave: [[50, 70, 78, 66, 44, 26, 24, 40, 62, 76, 70, 52]], wild: [wild], bubble: [[14, 18, 26, 40, 62, 90, 58, 30, 18, 14]], dip: [[60, 68, 76, 72, 50, 32, 30, 42, 58, 72]], settle: [[92, 12, 80, 26, 68, 36, 60, 44, 54, 48, 51, 50, 50]],
  stairs: [[14, 34, 24, 50, 40, 66, 56, 84]], stairsdown: [[84, 64, 74, 48, 58, 32, 42, 14]], floor: [[80, 52, 22, 58, 74, 44, 22, 60, 78, 46, 22, 66]], ceiling: [[24, 52, 80, 46, 30, 58, 80, 42, 28, 60, 80, 40]],
  duo: [wild, calm], pair: [[20, 44, 38, 62, 54, 80], [12, 34, 30, 50, 46, 68]], mirror: [[24, 58, 34, 70, 40, 78], [76, 42, 66, 30, 60, 22]], put: [[86, 64, 42, 30, 30, 30, 30]], capped: [[28, 28, 28, 50, 74, 74, 74]], fan: [[50, 60, 76, 92], [50, 54, 62, 70], [50, 50, 48, 50], [50, 44, 36, 30], [50, 40, 24, 8]],
};
const X = (i: number, n: number) => 20 + (i * 320) / (n - 1), Y = (v: number) => 170 - v * 1.5;
function Line({ is }: { is: string }) {
  const all = LINES[is] ?? LINES.up, sharp = is === "put" || is === "capped", quiet = is === "duo";
  return (
    <svg viewBox="0 0 360 190" className="pic-svg">
      {is === "floor" && <path d={`M14 ${Y(20)}H346`} className="pic-guide" />}{is === "ceiling" && <path d={`M14 ${Y(82)}H346`} className="pic-guide" />}{sharp && <path d={`M14 ${Y(50)}H346`} className="pic-guide thin" />}
      {all.map((l, k) => { const main = quiet ? k === 1 : k === 0 || is === "fan", last = l.length - 1; return (
        <g key={k}>
          <motion.path d={`M${l.map((v, i) => `${X(i, l.length)} ${Y(v)}`).join("L")}`} className={`pic-line ${main ? "" : "two"} ${is === "fan" || (quiet && !k) ? "slim" : ""}`} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, delay: k * 0.12, ease: [0.4, 0, 0.3, 1] }} />
          {is !== "fan" && !(quiet && !k) && <motion.circle cx={X(last, l.length)} cy={Y(l[last])} r="9" className={`pic-dot ${main ? "" : "two"}`} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...pop, delay: 0.8 + k * 0.12 }} />}
        </g>); })}
    </svg>);
}

function Pie({ of }: { of: string }) {
  const [a, b] = of.split("/").map(Number), few = b <= 12, at = (t: number, r: number) => `${(100 + Math.sin(t * Math.PI * 2) * r).toFixed(2)} ${(95 - Math.cos(t * Math.PI * 2) * r).toFixed(2)}`;
  const slice = (from: number, to: number) => (to - from >= 0.999 ? "M100 9a86 86 0 1 0 .01 0Z" : `M100 95L${at(from, 86)}A86 86 0 ${to - from > 0.5 ? 1 : 0} 1 ${at(to, 86)}Z`);
  return <svg viewBox="0 0 200 190" className="pic-svg pic-pie">{(few ? Array.from({ length: b }, (_, i) => [i / b, (i + 1) / b, i < a] as const) : ([[0, a / b, true], [a / b, 1, false]] as const)).map(([f, t, on], i) => { const mid = (f + t) / 2, out = on && a < b ? 6 : 0; return <motion.path key={i} d={slice(f, t)} className={on ? "on" : ""} initial={{ scale: 0, x: 0, y: 0 }} animate={{ scale: 1, x: Math.sin(mid * Math.PI * 2) * out, y: -Math.cos(mid * Math.PI * 2) * out }} style={{ transformOrigin: "100px 95px" }} transition={{ ...pop, delay: i * 0.05 }} />; })}</svg>;
}

function Dots({ n, k }: { n: number; k: number }) {
  const cols = n <= 6 ? n : n <= 10 ? 5 : n === 36 ? 9 : n >= 100 ? 20 : 10, rows = Math.ceil(n / cols), gap = Math.min(300 / cols, 150 / rows, 54), r = gap * 0.36, left = 180 - ((cols - 1) * gap) / 2, top = 90 - ((rows - 1) * gap) / 2;
  // Spread the marked ones about, so it looks like chance and not a queue.
  const lit = new Set<number>(); for (let i = 0, at = Math.floor(n / 3); lit.size < k && i < n * 9; i++, at = (at + 7) % n) lit.add(lit.has(at) ? [...Array(n).keys()].find((x) => !lit.has(x))! : at);
  return <svg viewBox="0 0 360 180" className="pic-svg">{Array.from({ length: n }, (_, i) => <motion.circle key={i} cx={left + (i % cols) * gap} cy={top + Math.floor(i / cols) * gap} className={lit.has(i) ? "pic-pip on" : "pic-pip"} initial={{ r: 0 }} animate={{ r: lit.has(i) && k < n ? r * 1.15 : r }} transition={{ duration: 0.3, delay: Math.min(0.5, i * 0.012) + (lit.has(i) && k < n ? 0.3 : 0) }} />)}</svg>;
}

function Candle({ v }: { v: number[] }) {
  const [o, h, l, c] = v.map((x) => 172 - x * 1.6), up = c < o, tone = up ? "var(--up)" : "var(--down)", mark = (y: number, t: string, right: boolean) => <g key={t}><path d={right ? `M214 ${y}H236` : `M124 ${y}H146`} className="pic-tick" /><text x={right ? 244 : 116} y={y + 6} textAnchor={right ? "start" : "end"} className="pic-t">{t}</text></g>;
  return <svg viewBox="0 0 360 180" className="pic-svg"><motion.path d={`M180 ${h}V${l}`} stroke={tone} strokeWidth="9" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5 }} /><motion.rect x="150" width="60" rx="13" fill={tone} initial={{ y: o, height: 6 }} animate={{ y: Math.min(o, c), height: Math.abs(o - c) }} transition={{ ...glide, delay: 0.3 }} />{mark(h, "Highest", true)}{mark(l, "Lowest", true)}{mark(o, "Start", false)}{mark(c, "End", false)}</svg>;
}

const Chip = ({ children, tone = "", i = 0 }: { children: ReactNode; tone?: string; i?: number }) => <motion.span className={`pic-chip ${tone}`} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...pop, delay: i * 0.18 }}>{children}</motion.span>;

export function Pic({ is }: { is: string }) {
  const cut = is.indexOf(" "), kind = cut < 0 ? is : is.slice(0, cut), of = cut < 0 ? "" : is.slice(cut + 1);
  const body = (() => {
    switch (kind) {
      case "line": return <Line is={of} />;
      case "pie": return <Pie of={of} />;
      case "dots": { const [n, k] = of.split(" ").map(Number); return <Dots n={n} k={k} />; }
      case "candle": return <Candle v={of.split(" ").map(Number)} />;
      case "big": return <motion.strong className={`pic-big ${of.length > 15 ? "long" : ""}`} initial={{ scale: 0.5, opacity: 0, rotate: -4 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={pop}>{of}</motion.strong>;
      case "list": return <div className="pic-list">{of.split(/,\s+/).map((x, i) => <Chip key={x} i={i} tone={i % 2 ? "soft" : ""}>{x}</Chip>)}</div>;
      case "swap": { const [a, b] = of.split(" -> "); return <div className="pic-swap"><Chip tone="soft">{a}</Chip><motion.svg viewBox="0 0 40 24" width="46" initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ ...glide, delay: 0.25 }}><path d="M3 12h30M24 4l9 8-9 8" /></motion.svg><Chip i={2}>{b}</Chip></div>; }
      case "scale": { const m = of.match(/^(.*?) ([<=>]) (.*)$/)!, tilt = m[2] === "=" ? 0 : m[2] === "<" ? 9 : -9; return (
        <div className="pic-scale"><motion.div className="pic-beam" initial={{ rotate: -tilt }} animate={{ rotate: tilt }} transition={{ type: "spring", stiffness: 60, damping: 7, delay: 0.15 }}><motion.span initial={{ rotate: tilt }} animate={{ rotate: -tilt }} transition={{ type: "spring", stiffness: 60, damping: 7, delay: 0.15 }}>{m[1]}</motion.span><i /><motion.span className="on" initial={{ rotate: tilt }} animate={{ rotate: -tilt }} transition={{ type: "spring", stiffness: 60, damping: 7, delay: 0.15 }}>{m[3]}</motion.span></motion.div><svg viewBox="0 0 80 54" width="80"><path d="M40 2 74 52H6Z" /></svg></div>); }
      case "split": { const c = of.indexOf(": "), all = pairs(of.slice(c + 2)), sum = all.reduce((a, x) => a + x[2], 0); return (
        <div className="pic-split"><b className="num">{of.slice(0, c)}</b><div>{all.map(([l, , n], i) => <motion.i key={l} className={`c${i}`} initial={{ flexGrow: 0.001 }} animate={{ flexGrow: Math.max(n / sum, 0.03) }} transition={{ ...glide, delay: 0.1 + i * 0.12 }} />)}</div><ul>{all.map(([l, v], i) => <li key={l}><i className={`c${i}`} />{l}<b className="num">{v}</b></li>)}</ul></div>); }
      default: { const all = pairs(of), top = Math.max(...all.map((x) => Math.abs(x[2])), 0.0001); return (
        <div className={`pic-bars ${all.length > 4 ? "many" : ""}`} style={{ "--n": all.length } as CSSProperties}>{all.map(([l, v, n], i) => <div key={l}><b className="num">{v}</b><motion.i className={i === all.length - 1 ? "on" : ""} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ ...glide, delay: i * 0.16 }} style={{ height: `${Math.max(3, (Math.abs(n) / top) * 100)}%` }} /><span>{l}</span></div>)}</div>); }
    }
  })();
  return <div className="pic" aria-hidden="true">{body}</div>;
}

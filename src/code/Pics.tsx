import { useMemo } from "react";
import { TALL, WIDE, plan, short } from "./chart";
import type { Pic } from "./run";
import type { Box } from "./trace";

const side = (x: number) => (x < 40 ? "start" : x > WIDE - 40 ? "end" : "middle");
/** What the learner's code drew with plot(). */
export function Chart({ pic }: { pic: Pic }) {
  const p = useMemo(() => plan(pic), [pic]), n = pic.lines.length, said = pic.lines.map((l, k) => { const v = l.filter((x): x is number => x !== null); return v.length ? `${n > 1 ? `${pic.kind === "bars" ? "Set" : "Line"} ${k + 1}: ` : ""}${v.length} ${v.length === 1 ? "point" : "points"}, from ${short(v[0])} to ${short(v[v.length - 1])}, highest ${short(Math.max(...v))}, lowest ${short(Math.min(...v))}.` : ""; }).join(" "), named = pic.labels.length > 0 && pic.kind === "bars" && pic.labels.length <= 8, each = pic.kind === "bars" && p.bars.length <= 8;
  if (!p.high || !p.low) return null; const flat = p.high.v === p.low.v;
  return <figure className="pc"><svg viewBox={`0 0 ${WIDE} ${TALL}`} role="img" aria-label={`Your chart. ${said}`}>
    {p.zero !== null && <path className="pc-zero" d={`M0 ${p.zero}H${WIDE}`} />}
    {p.bars.map((b) => <g key={`${b.line}-${b.i}`}><rect className={`pc-l${b.line} ${n === 1 && b.v < 0 ? "neg" : ""}`} x={b.x} y={b.y} width={b.w} height={b.h} rx={Math.min(5, b.w / 3)} />{each && <text x={b.x + b.w / 2} y={b.v < 0 ? b.y + b.h + 13 : b.y - 6} textAnchor="middle">{short(b.v)}</text>}{named && b.line === 0 && pic.labels[b.i] && <text className="pc-name" x={b.x + (b.w * n) / 2} y={TALL - 4} textAnchor="middle">{pic.labels[b.i]}</text>}</g>)}
    {p.runs.map((l, k) => l.map((r, i) => (r.length < 2 ? <circle key={`${k}-${i}`} className={`pc-dot pc-l${k}`} cx={r[0].x} cy={r[0].y} r="5" /> : <polyline key={`${k}-${i}`} className={`pc-line pc-s${k}`} points={r.map((s) => `${s.x},${s.y}`).join(" ")} />)))}
    {pic.kind === "line" && <><circle className="pc-end" cx={p.high.x} cy={p.high.y} r="4.500" /><text x={p.high.x} y={p.high.y - 9} textAnchor={side(p.high.x)}>{short(p.high.v)}</text>{!flat && <><circle className="pc-end" cx={p.low.x} cy={p.low.y} r="4.500" /><text x={p.low.x} y={p.low.y + 18} textAnchor={side(p.low.x)}>{short(p.low.v)}</text></>}</>}
  </svg>{n > 1 && <figcaption>{pic.lines.map((_, k) => <span key={k}><i className={`pc-l${k}`} />{pic.kind === "bars" ? "Set" : "Line"} {k + 1}</span>)}</figcaption>}{pic.cut && <figcaption>Only the first 400 points are drawn.</figcaption>}</figure>;
}
export const Pics = ({ pics }: { pics: Pic[] }) => <>{pics.slice(0, 6).map((p, i) => <Chart key={i} pic={p} />)}</>;
/** A list of prices as little bars, with the one Python is looking at lit up. */
export function ListBars({ box, at }: { box: Box; at?: number }) {
  const nums = box.nums!, lo = Math.min(...nums), hi = Math.max(...nums), below = lo < 0, top = Math.max(0, hi), floor = below ? lo : lo > hi * 0.5 ? lo - (hi - lo || 1) * 0.6 : 0, span = top - floor || 1, w = 100 / nums.length, y = (v: number) => ((top - v) / span) * 40;
  return <svg className="wt-bars" viewBox="0 0 100 42" preserveAspectRatio="none" aria-hidden="true">{nums.map((v, i) => { const a = y(v), b = y(below ? 0 : floor); return <rect key={i} className={i === at ? "on" : ""} x={i * w + w * 0.1} width={w * 0.8} y={1 + Math.min(a, b)} height={Math.max(1.2, Math.abs(a - b))} />; })}</svg>;
}

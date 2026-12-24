import { useRef, useState, type ReactNode } from "react";
import { Segments } from "../components/ui";
import { Slider } from "../m3/Slider";
import { buzz, play } from "../lib/juice";
import { Board, Dots, Foot, L, Mini, Point, R, ROOM, Side, T, B, W, inSlot, nearX, slot, trace, xAt, yAt } from "./Plot";
import { PARTS, rose, scoreDraw, type Answer, type Average, type Bar4, type Candle, type Cause, type Cheat, type Draw, type Fall, type Fix, type Log, type Match, type Part, type Read, type Same, type Task, type Volume } from "./graphs";
import { clamp, say } from "./sums";

export interface TaskProps<T extends Task = Task> { t: T; a: Answer | null; set: (a: Answer) => void; /** The answer is in, so the picture shows what was right. */ done: boolean }
const num = (a: Answer | null) => (a && "n" in a ? a.n : null);
const tock = () => { play("tick"); buzz(4); };

/** Buttons for each choice, so nothing needs a drag or a sharp eye. */
function Choices({ names, on, set, done, right, label }: { names: string[]; on: number | null; set: (i: number) => void; done: boolean; right: number; label: string }) {
  return <div className="sharp-choices" role="group" aria-label={label}>{names.map((n, i) => <button key={i} className={`ripple ${on === i ? "on" : ""} ${done && i === right ? "ok" : done && on === i ? "no" : ""}`} aria-pressed={on === i} disabled={done} onClick={() => { play("tap"); set(i); }}>{n}{done && i === right && <span className="sr">, the right one</span>}</button>)}</div>;
}
const Row = ({ name, children }: { name: ReactNode; children: ReactNode }) => <div className="sharp-row"><span>{name}</span>{children}</div>;

function ReadView({ t, a, set, done }: TaskProps<Read>) {
  const n = t.v.length, find = t.over !== null, val = num(a), [cur, setCur] = useState(0), at = done ? t.at : find ? val ?? 0 : cur, y = yAt(0, t.hi), p = t.v.map((v, i): [number, number] => [xAt(i, n), y(v)]);
  const move = (x: number) => { const i = nearX(x, n); if (i === at) return; tock(); if (find) set({ n: i }); else setCur(i); };
  return <><p className="sharp-name">{t.name}</p><Board label={t.words} onDrag={done ? undefined : move}><Side lo={0} hi={t.hi} at={[0, 1, 2, 3, 4, 5].map((k) => (k * t.hi) / 5)} />{find && <path d={`M${L} ${y(t.over!)}H${R}`} className="sharp-rule" />}<path d={trace(p)} className="sharp-line" /><path d={`M${p[at][0]} ${B}V${T}`} className="sharp-cursor" />{(done || t.d <= 3) && !find && <path d={`M${p[at][0]} ${p[at][1]}H${L}`} className="sharp-guide" />}<Dots p={p} big={at} /><Foot labels={t.labels} line on={at} />{done && <Point x={p[t.at][0]} y={p[t.at][1]} text={`${t.labels[t.at]}: ${say(t.v[t.at])}`} />}</Board>
    {find ? <Row name={<>Cursor on <b>{t.labels[at]}</b></>}><Slider aria-label="Move the cursor" value={at} min={0} max={n - 1} disabled={done} bubble={false} getAriaValueText={(v) => `${t.labels[v]}, ${say(t.v[v])}`} onChange={(_, v) => set({ n: v })} /></Row>
      : <Row name={<>Your number: <b className="num sharp-big">{say(val ?? 0)}</b></>}><Slider aria-label={`The value for ${t.labels[t.at]}`} value={val ?? 0} min={0} max={t.hi} step={t.step} stops={false} disabled={done} bubble={false} getAriaValueText={(v) => say(v)} onChange={(_, v) => set({ n: v })} /></Row>}</>;
}

function MatchView({ t, a, set, done }: TaskProps<Match>) {
  const on = num(a); return <div className="sharp-grid" role="group" aria-label="Charts">{t.charts.map((v, i) => <button key={i} className={`sharp-pick ripple ${on === i ? "on" : ""} ${done && i === t.a ? "ok" : done && on === i ? "no" : ""}`} disabled={done} aria-pressed={on === i} aria-label={`Chart ${i + 1}. Starts at ${v[0]}, then ${v[3]}, ${v[6]}, ${v[9]}, ends at ${v[v.length - 1]}`} onClick={() => { play("tap"); set({ n: i }); }}><b className="num">{i + 1}</b><Mini form="line" v={v} /></button>)}</div>;
}

function FallView({ t, a, set, done }: TaskProps<Fall>) {
  const n = t.v.length, lo = 0, hi = Math.ceil(Math.max(...t.v) / 20) * 20, y = yAt(lo, hi), p = t.v.map((v, i): [number, number] => [xAt(i, n), y(v)]), start = useRef(0), mark = a && "from" in a ? a : null, one = mark ? Math.min(mark.from, mark.to) : null, two = mark ? Math.max(mark.from, mark.to) : null;
  const move = (x: number, _: number, first: boolean) => { const i = nearX(x, n); if (first) start.current = i; if (!first && mark && mark.to === i) return; tock(); set({ from: start.current, to: i }); };
  const every = n <= 11 ? 1 : n <= 20 ? 3 : 5;
  return <><p className="sharp-name">{t.name}</p><Board label={t.words} onDrag={done ? undefined : move}><Side lo={lo} hi={hi} cur={t.cur} parts={4} />{one !== null && two !== null && <><rect x={p[one][0]} width={Math.max(2, p[two][0] - p[one][0])} y={T} height={B - T} className="sharp-span" /><path d={trace(p.slice(one, two + 1))} className="sharp-line hot" /></>}<path d={trace(p)} className="sharp-line" />{one !== null && two !== null && <Dots p={[p[one], p[two]]} />}{done && <><path d={`M${p[t.from][0]} ${p[t.from][1]}H${p[t.to][0]}V${p[t.to][1]}`} className="sharp-guide" /><Point x={p[t.from][0]} y={p[t.from][1]} text={`High ${say(t.v[t.from], t.cur)}`} /><Point x={p[t.to][0]} y={p[t.to][1]} text={`Low ${say(t.v[t.to], t.cur)}`} tone="down" low={p[t.to][1] < B - 30} /></>}<g className="sharp-foot">{t.v.map((_, i) => (i % every === 0 ? <text key={i} x={xAt(i, n)} y={B + 19} textAnchor="middle">{i + 1}</text> : null))}</g></Board>
    <Row name={<>High, day <b className="num">{(one ?? 0) + 1}</b></>}><Slider aria-label="Day of the high" value={one ?? 0} min={0} max={n - 1} stops={false} disabled={done} bubble={false} getAriaValueText={(v) => `Day ${v + 1}, ${say(t.v[v], t.cur)}`} onChange={(_, v) => set({ from: v, to: Math.max(v, two ?? v) })} /></Row>
    <Row name={<>Low, day <b className="num">{(two ?? 0) + 1}</b></>}><Slider aria-label="Day of the low" value={two ?? 0} min={0} max={n - 1} stops={false} disabled={done} bubble={false} getAriaValueText={(v) => `Day ${v + 1}, ${say(t.v[v], t.cur)}`} onChange={(_, v) => set({ from: Math.min(v, one ?? v), to: v })} /></Row></>;
}

function SameView({ t, a, set, done }: TaskProps<Same>) {
  const on = num(a); return <><div className="sharp-source"><Mini form={t.show} labels={t.labels} v={t.v} hi={t.hi} /></div><div className="sharp-grid" role="group" aria-label="Choices">{t.opts.map((v, i) => <button key={i} className={`sharp-pick ripple ${on === i ? "on" : ""} ${done && i === t.a ? "ok" : done && on === i ? "no" : ""}`} disabled={done} aria-pressed={on === i} aria-label={`Choice ${i + 1}. ${t.labels.map((l, k) => `${l} ${v[k]}`).join(", ")}`} onClick={() => { play("tap"); set({ n: i }); }}><b className="num">{i + 1}</b><Mini form={t.as} labels={t.labels} v={v} hi={t.hi} /></button>)}</div></>;
}

function FixView({ t, a, set, done }: TaskProps<Fix>) {
  const foot = t.how === "foot", now = done ? t.good[0] : num(a) ?? t.start, lo = foot ? now : 0, hi = foot ? t.hi : now, y = yAt(lo, hi), n = t.v.length, from = useRef({ y: 0, n: 0 }), grip = foot ? B : T;
  const fit = (v: number) => clamp(Math.round(v / t.step) * t.step, t.range[0], t.range[1]);
  const move = (_: number, py: number, first: boolean) => { if (first) { from.current = { y: py, n: now }; return; } const v = fit(from.current.n - ((py - from.current.y) / (B - T)) * t.start); if (v !== now) { tock(); set({ n: v }); } };
  const p = t.v.map((v, i): [number, number] => [xAt(i, n), y(v)]);
  return <><Board label={t.words} onDrag={done ? undefined : move} way="both"><Side lo={lo} hi={hi} parts={4} at={foot ? [lo, lo + (hi - lo) / 2, hi] : undefined} /><svg x={L} y={T - 6} width={R - L} height={B - T + 6} viewBox={`${L} ${T - 6} ${R - L} ${B - T + 6}`}>{foot ? t.v.map((v, i) => <rect key={i} x={slot(i, n) - (R - L) / n * 0.3} width={(R - L) / n * 0.6} y={y(v)} height={Math.max(0, B - y(v))} rx="4" className="sharp-bar" />) : <path d={trace(p)} className="sharp-line" />}</svg>{foot && t.v.map((v, i) => <text key={i} x={slot(i, n)} y={B - y(v) > 24 ? y(v) + 17 : y(v) - 6} textAnchor="middle" className={B - y(v) > 24 ? "sharp-on" : "sharp-tag"}>{v}</text>)}<Foot labels={t.labels} line={!foot} />{!done && <g className="sharp-grip" transform={`translate(24 ${grip})`}><circle r="15" /><path d="M-5 -3l5-5 5 5M-5 3l5 5 5-5" /></g>}</Board>
    <Row name={<>{foot ? "Starts at" : "Goes up to"} <b className="num">{now}</b></>}><Slider aria-label={foot ? "Where the side starts" : "Where the side ends"} value={now} min={t.range[0]} max={t.range[1]} step={t.step} stops={false} disabled={done} bubble={false} onChange={(_, v) => set({ n: v })} /></Row></>;
}

function AverageView({ t, a, set, done }: TaskProps<Average>) {
  const o = { ...ROOM, l: 14, r: 346 }, x = (v: number) => o.l + 8 + (v / t.hi) * (o.r - o.l - 16), mid = t.want === "middle", val = num(a), top = 104, /* Three rows, so close pays never hide each other. */ row = (i: number) => top - (i % 3) * 16, lean = !mid && t.d <= 2 && val !== null && !done ? clamp((t.avg - val) * 0.12, -5, 5) : 0;
  const move = (px: number) => { const v = clamp(((px - o.l - 8) / (o.r - o.l - 16)) * t.hi, 0, t.hi); if (mid) { const i = t.v.reduce((k, q, j) => (Math.abs(q - v) < Math.abs(t.v[k] - v) ? j : k), 0); if (i !== val) { tock(); set({ n: i }); } } else if (Math.round(v) !== val) set({ n: Math.round(v) }); };
  return <><Board label={t.words} h={190} onDrag={done ? undefined : move}>
    <g style={{ transform: `rotate(${lean}deg)`, transformOrigin: `${x(val ?? 0)}px ${top + 12}px` }} className="sharp-plank"><path d={`M${o.l} ${top + 12}H${o.r}`} />{t.v.map((v, i) => <circle key={i} cx={x(v)} cy={row(i)} r={mid && val === i ? 9 : 6.5} className={mid && val === i ? "on" : ""} />)}</g>
    {!mid && val !== null && <path d={`M${x(val)} ${top + 14}l-13 22h26z`} className="sharp-wedge" />}
    <g className="sharp-foot">{[0, 50, 100, 150, 200].map((v) => <text key={v} x={clamp(x(v), 16, 340)} y={168} textAnchor="middle">{say(v, t.cur)}</text>)}</g>
    {done && <><Point x={x(t.v[t.mid])} y={row(t.mid) - 6} text={`Middle ${say(t.v[t.mid], t.cur)}`} /><path d={`M${x(t.avg)} ${top + 14}l-13 22h26z`} className="sharp-wedge ok" /><text x={clamp(x(t.avg), 60, 300) + 18} y={top + 34} className="sharp-tag">Average {say(Math.round(t.avg), t.cur)}</text></>}</Board>
    {mid ? <Row name={<>{val === null ? "Nobody picked" : <>Earns <b className="num">{say(t.v[val], t.cur)}</b></>}</>}><Slider aria-label="Person, from lowest to highest pay" value={val ?? 0} min={0} max={t.v.length - 1} disabled={done} bubble={false} getAriaValueText={(v) => `Person ${v + 1} of ${t.v.length}, ${say(t.v[v], t.cur)}`} onChange={(_, v) => set({ n: v })} /></Row>
      : <Row name={<>Wedge at <b className="num">{say(val ?? 0, t.cur)}</b></>}><Slider aria-label="Where the plank balances" value={val ?? 0} min={0} max={t.hi} stops={false} disabled={done} bubble={false} getAriaValueText={(v) => say(v, t.cur)} onChange={(_, v) => set({ n: v })} /></Row>}</>;
}

function CheatView({ t, a, set, done }: TaskProps<Cheat>) {
  const on = a && "part" in a ? a.part : null, o = { l: L, r: t.right ? 306 : R, t: 44, b: 196 }, n = t.v.length, y = yAt(t.lo, t.hi, o), h = t.strip ? 296 : 226, line = t.v.map((v, i): [number, number] => [xAt(i, n, o), y(v)]), y2 = t.right ? yAt(t.right.lo, t.right.hi, o) : null, wide = t.wide ?? [1, 1], big = Math.max(...wide), rad = (i: number) => (66 * wide[i]) / big;
  const zone: Partial<Record<Part, [number, number, number, number]>> = { title: [6, 6, 348, 28], left: [2, 36, L - 4, 168], bottom: [o.l - 8, 200, o.r - o.l + 12, 24], right: [o.r + 2, 36, W - o.r - 4, 168], shape: [o.l, 38, o.r - o.l, 160], window: [6, 230, 348, 64] };
  const tap = (p: Part) => { if (!done) { play("tap"); set({ part: p }); } }, spot = zone[t.a], sv = t.strip, sx = (i: number) => 16 + (i * 328) / Math.max(1, (sv?.v.length ?? 2) - 1), sy = (v: number) => 286 - v * 0.42;
  return <><Board label={t.words} h={h}><text x="180" y="25" textAnchor="middle" className="sharp-title">{t.title}</text>
    {t.form !== "coins" && <Side lo={t.lo} hi={t.hi} parts={4} o={o} at={[0, 0.25, 0.5, 0.75, 1].map((k) => +(t.lo + (t.hi - t.lo) * k).toFixed(1))} />}
    {t.form === "bars" && t.v.map((v, i) => <g key={i}><rect x={slot(i, n, o) - 42} width="84" y={y(v)} height={Math.max(0, o.b - y(v))} rx="5" className="sharp-bar" /><text x={slot(i, n, o)} y={Math.max(o.t + 10, y(v) + 18)} textAnchor="middle" className="sharp-on">{v}</text></g>)}
    {t.form === "line" && <><path d={trace(line)} className="sharp-line" /><Dots p={line} /></>}
    {t.right && y2 && <><Side lo={t.right.lo} hi={t.right.hi} o={o} right at={[0, 0.5, 1].map((k) => +(t.right!.lo + (t.right!.hi - t.right!.lo) * k).toFixed(1))} /><path d={trace(t.right.v.map((v, i) => [xAt(i, n, o), y2(v)]))} className="sharp-line two" /></>}
    {t.form === "coins" && t.v.map((v, i) => <g key={i}><circle cx={i ? 246 : 106} cy={o.b - rad(i)} r={rad(i)} className="sharp-coin" /><text x={i ? 246 : 106} y={o.b - rad(i) + 5} textAnchor="middle" className="sharp-on dark">${v}</text></g>)}
    {t.form === "coins" ? <g className="sharp-foot"><text x="106" y="217" textAnchor="middle">{t.labels[0]}</text><text x="246" y="217" textAnchor="middle">{t.labels[1]}</text></g> : <Foot labels={t.labels} line={t.form === "line"} o={o} />}
    {sv && <><rect x={sx(sv.a)} width={sx(sv.b) - sx(sv.a)} y="238" height="52" className="sharp-span" /><path d={trace(sv.v.map((v, i) => [sx(i), sy(v)]))} className="sharp-line slim" /></>}
    {!done && t.parts.map((p) => { const z = zone[p]; return z && <rect key={p} x={z[0]} y={z[1]} width={z[2]} height={z[3]} rx="10" className={`sharp-zone ${on === p ? "on" : ""}`} onClick={() => tap(p)} />; })}
    {done && spot && <rect x={spot[0]} y={spot[1]} width={spot[2]} height={spot[3]} rx="10" className="sharp-zone ok" />}</Board>
    {t.right && <p className="sharp-key"><span><i className="a" />{t.name}, left side</span><span><i className="b" />{t.right.name}, right side</span></p>}{sv && <p className="sharp-name">Bottom strip: all {sv.v.length} weeks. The chart shows the shaded part.</p>}
    <Choices label="Parts of the chart" names={t.parts.map((p) => PARTS[p])} on={on === null ? null : t.parts.indexOf(on)} set={(i) => set({ part: t.parts[i] })} done={done} right={t.parts.indexOf(t.a)} /></>;
}

/** Hollow for a rise and solid for a fall, so colour is never the only clue. */
function Stick({ b, x, w, y }: { b: Bar4; x: number; w: number; y: (v: number) => number }) { const up = rose(b), top = y(Math.max(b.o, b.c)), low = y(Math.min(b.o, b.c)); return <g className={`sharp-stick ${up ? "rise" : "sink"}`}><path d={`M${x} ${y(b.h)}V${top}M${x} ${low}V${y(b.l)}`} /><rect x={x - w / 2} width={w} y={top} height={Math.max(2, low - top)} rx="2" /></g>; }
function VolumeView({ t, a, set, done }: TaskProps<Volume>) {
  const n = t.days.length, on = num(a), o = { ...ROOM, b: 122 }, lo = Math.min(...t.days.map((d) => d.l)) - 2, hi = Math.max(...t.days.map((d) => d.h)) + 2, y = yAt(lo, hi, o), v = (x: number) => 200 - x * 0.5, w = ((R - L) / n) * 0.58, avg = t.vol.reduce((p, q) => p + q, 0) / n, lit = done ? t.a : on;
  const move = (x: number) => { const i = inSlot(x, n); if (i !== on) { tock(); set({ n: i }); } };
  return <><Board label={t.words} onDrag={done ? undefined : move}><Side lo={lo} hi={hi} parts={4} o={o} />{lit !== null && <rect x={slot(lit, n) - (R - L) / n / 2} width={(R - L) / n} y={T - 8} height={192} rx="6" className="sharp-span" />}{t.days.map((b, i) => <g key={i}><Stick b={b} x={slot(i, n)} w={w} y={y} /><rect x={slot(i, n) - w / 2} width={w} y={v(t.vol[i])} height={200 - v(t.vol[i])} rx="2" className="sharp-vol" /></g>)}{(t.want === "thin" || t.want === "thick") && <path d={`M${L} ${v(avg)}H${R}`} className="sharp-rule" />}<g className="sharp-foot"><text x={L - 6} y="182" textAnchor="end">Vol</text>{t.days.map((_, i) => (n <= 10 || i % 2 === 0 ? <text key={i} x={slot(i, n)} y="218" textAnchor="middle">{i + 1}</text> : null))}</g>{done && <Point x={slot(t.a, n)} y={149} text={`Day ${t.a + 1}: ${t.vol[t.a]} thousand`} />}</Board>
    <p className="sharp-key"><span><i className="rise" />Hollow: rose</span><span><i className="sink" />Solid: fell</span>{(t.want === "thin" || t.want === "thick") && <span>Dashed: average volume</span>}</p>
    <Row name={<>{on === null ? "No day picked" : <>Day <b className="num">{on + 1}</b></>}</>}><Slider aria-label="Day" value={on ?? 0} min={0} max={n - 1} stops={false} disabled={done} bubble={false} getAriaValueText={(i) => `Day ${i + 1}, ${rose(t.days[i]) ? "rose" : "fell"} from ${t.days[i].o} to ${t.days[i].c}, volume ${t.vol[i]} thousand`} onChange={(_, i) => set({ n: i })} /></Row></>;
}

const FOUR = [["o", "Open"], ["h", "High"], ["l", "Low"], ["c", "Close"]] as const;
function CandleView({ t, a, set, done }: TaskProps<Candle>) {
  const [mine, setMine] = useState<Partial<Bar4>>({}), [on, setOn] = useState<keyof Bar4>("o"), got: Partial<Bar4> = done ? t.a : a && "o" in a ? a : mine, y = yAt(t.lo, t.hi), n = t.ticks.length, o = { ...ROOM, r: 246 }, p = t.ticks.map((v, i): [number, number] => [xAt(i, n, o), y(v)]), X = 304;
  const put = (v: number) => { const x = clamp(Math.round(v), t.lo, t.hi); if (got[on] === x) return; const next = { ...got, [on]: x }; setMine(next); if (FOUR.every(([k]) => next[k] !== undefined)) set(next as Bar4); };
  const move = (_: number, py: number) => { const v = Math.round(t.lo + ((B - py) / (B - T)) * (t.hi - t.lo)); if (clamp(v, t.lo, t.hi) !== got[on]) tock(); put(v); };
  const { o: op, h, l, c } = got, all = op !== undefined && h !== undefined && l !== undefined && c !== undefined;
  return <><Board label={t.words} onDrag={done ? undefined : move} way="both"><Side lo={t.lo} hi={t.hi} cur="$" at={Array.from({ length: t.hi - t.lo + 1 }, (_, i) => t.lo + i).filter((v) => (v - t.lo) % 2 === 0)} /><path d={trace(p)} className="sharp-line" /><Dots p={p} />{t.d <= 2 && p.map(([x, py], i) => <text key={i} x={x} y={py - 9} textAnchor="middle" className="sharp-tag">{t.ticks[i]}</text>)}<g className="sharp-foot"><text x={p[0][0]} y={B + 19} textAnchor="middle">First</text><text x={p[n - 1][0]} y={B + 19} textAnchor="middle">Last</text><text x={X} y={B + 19} textAnchor="middle">Candle</text></g>
      {all ? <Stick b={got as Bar4} x={X} w={40} y={y} /> : null}{FOUR.map(([k, name]) => { const v = got[k], twin = k === "h" ? c === v : k === "o" ? l === v : false, hid = (k === "c" && h === v) || (k === "l" && op === v); return v === undefined ? null : <g key={k} className={`sharp-peg ${on === k && !done ? "on" : ""}`}><path d={`M${X - 26} ${y(v)}H${X + 26}`} /><text x={k === "o" || k === "l" ? X - 30 : X + 30} y={y(v) + 4} textAnchor={k === "o" || k === "l" ? "end" : "start"}>{hid ? "" : twin ? (k === "h" ? "H, C" : "O, L") : name[0]}</text></g>; })}</Board>
    <div className="sharp-choices four" role="group" aria-label="Part of the candle to set">{FOUR.map(([k, name]) => <button key={k} className={`ripple ${on === k && !done ? "on" : ""}`} aria-pressed={on === k} disabled={done} onClick={() => { play("tap"); setOn(k); }}><span>{name}</span><b className="num">{got[k] === undefined ? "?" : `$${got[k]}`}</b></button>)}</div>
    <Row name={<>Set the {FOUR.find(([k]) => k === on)![1].toLowerCase()}</>}><Slider aria-label={`Candle ${FOUR.find(([k]) => k === on)![1].toLowerCase()}`} value={got[on] ?? t.lo} min={t.lo} max={t.hi} disabled={done} bubble={false} getAriaValueText={(v) => `$${v}`} onChange={(_, v) => put(v)} /></Row></>;
}

function DrawView({ t, a, set, done }: TaskProps<Draw>) {
  const m = t.next.length, k = t.past.length, all = k + m, y = yAt(t.lo, t.hi), x = (i: number) => xAt(i, all), last = t.past[k - 1], got = a && "path" in a ? a : null, path = got?.path ?? t.next.map(() => last), wide = got?.wide ?? 5, prev = useRef(0), end = path[m - 1];
  const move = (px: number, py: number, first: boolean) => { const i = clamp(Math.round(((px - x(k)) / (x(all - 1) - x(k))) * (m - 1)), 0, m - 1), v = Math.round(clamp(t.lo + ((B - py) / (B - T)) * (t.hi - t.lo), t.lo, t.hi)), next = [...path]; if (first) prev.current = i; const from = Math.min(prev.current, i), was = next[prev.current]; for (let q = from; q <= Math.max(prev.current, i); q++) next[q] = q === i || prev.current === i ? v : was + ((v - was) * (q - prev.current)) / (i - prev.current); for (let q = i + 1; q < m; q++) next[q] = v; if (i !== prev.current) tock(); prev.current = i; set({ path: next, wide }); };
  const band = (sign: number): [number, number][] => path.map((v, i) => [x(k + i), y(clamp(v + sign * wide * Math.sqrt((i + 1) / m), t.lo, t.hi))]), now: [number, number] = [x(k - 1), y(last)], s = done && got ? scoreDraw(t, got.path, got.wide) : null;
  return <><Board label={t.words} onDrag={done ? undefined : move} way="both"><Side lo={t.lo} hi={t.hi} parts={5} /><path d={`M${now[0]} ${T}V${B}`} className="sharp-cursor" /><path d={`${trace([now, ...band(1)])}${band(-1).reverse().map(([p, q]) => `L${p.toFixed(1)} ${q.toFixed(1)}`).join("")}Z`} className="sharp-fan" />{done && t.others.slice(0, 24).map((q, i) => <path key={i} d={trace([now, ...q.map((v, j): [number, number] => [x(k + j), y(v)])])} className="sharp-ghost" />)}<path d={trace(t.past.map((v, i) => [x(i), y(v)]))} className="sharp-line" /><path d={trace([now, ...path.map((v, i): [number, number] => [x(k + i), y(v)])])} className="sharp-line guess" />{done && <><path d={trace([now, ...t.next.map((v, i): [number, number] => [x(k + i), y(v)])])} className="sharp-line two" /><Dots p={[[x(all - 1), y(t.next[m - 1])]]} /></>}<g className="sharp-foot"><text x={x(3)} y={B + 19} textAnchor="middle">What happened</text><text x={x(k + (m - 1) / 2)} y={B + 19} textAnchor="middle">Next</text></g></Board>
    {s ? <><p className="sharp-key"><span><i className="b" />What came next</span><span><i className="g" />Other futures from the same coin</span></p><div className="sharp-facts"><div><b className="num">{s.score}</b><small>Score of 100</small></div><div><b className="num">{Math.round(s.caught * 100)}%</b><small>Futures inside. Aim for 80%</small></div><div><b className="num">{Math.round(s.close * 100)}%</b><small>How close, mostly luck</small></div></div></>
      : <><Row name={<>Ends at <b className="num">{Math.round(end)}</b></>}><Slider aria-label="Where your line ends" value={Math.round(end)} min={t.lo} max={t.hi} stops={false} disabled={done} bubble={false} onChange={(_, v) => set({ path: t.next.map((_, i) => last + ((v - last) * (i + 1)) / m), wide })} /></Row><Row name={<>Range <b className="num">±{wide}</b></>}><Slider aria-label="How wide your range is, each way" value={wide} min={0} max={t.maxWide} stops={false} disabled={done} bubble={false} getAriaValueText={(v) => `${v} each way`} onChange={(_, v) => set({ path, wide: v })} /></Row></>}</>;
}

const Shape = ({ g, x, y }: { g: number; x: number; y: number }) => (g === 0 ? <circle cx={x} cy={y} r="5.500" className="g0" /> : g === 1 ? <rect x={x - 5} y={y - 5} width="10" height="10" className="g1" /> : <path d={`M${x} ${y - 6.5}l6.500 11.500h-13z`} className="g2" />);
/** The straight line that fits a cloud of dots best. */
function through(p: { x: number; y: number }[]) { const n = p.length, a = p.reduce((s, q) => s + q.x, 0) / n, b = p.reduce((s, q) => s + q.y, 0) / n, xx = p.reduce((s, q) => s + (q.x - a) ** 2, 0), k = xx ? p.reduce((s, q) => s + (q.x - a) * (q.y - b), 0) / xx : 0, l = Math.min(...p.map((q) => q.x)), r = Math.max(...p.map((q) => q.x)); return [l, b + k * (l - a), r, b + k * (r - a)]; }
function CauseView({ t, a, set, done }: TaskProps<Cause>) {
  const on = done ? t.a : num(a), lens = on === null ? null : t.lenses[on], o = { ...ROOM, l: 26, b: 200 }, x = (v: number) => o.l + (v / 100) * (o.r - o.l), y = yAt(0, 100, o), groups = lens ? lens.groups.map((_, g) => t.dots.filter((_, i) => lens.of[i] === g)) : [t.dots];
  return <><Board label={t.words}><path d={`M${o.l} ${o.t}V${o.b}H${o.r}`} className="sharp-base" /><g className="sharp-foot"><text x={(o.l + o.r) / 2} y="219" textAnchor="middle">{t.x}, more to the right</text><text transform={`translate(16 ${(o.t + o.b) / 2}) rotate(-90)`} textAnchor="middle">{t.y}</text></g><g className={lens ? "sharp-cloud" : "sharp-cloud plain"}>{t.dots.map((p, i) => <Shape key={i} g={lens ? lens.of[i] : 0} x={x(p.x)} y={y(p.y)} />)}{groups.map((q, g) => { const [x1, y1, x2, y2] = through(q); return <path key={g} d={`M${x(x1)} ${y(y1)}L${x(x2)} ${y(y2)}`} className={`fit f${g}`} />; })}</g></Board>
    <p className="sharp-key">{lens ? lens.groups.map((g, i) => <span key={g}><svg width="14" height="14" viewBox="-7 -7 14 14" className="sharp-cloud" aria-hidden="true"><Shape g={i} x={0} y={0} /></svg>{g}</span>) : <span>One line through every dot. Now sort them.</span>}</p>
    <Choices label="Sort the dots by" names={t.lenses.map((l) => l.name)} on={num(a)} set={(i) => set({ n: i })} done={done} right={t.a} /></>;
}

function LogView({ t, a, set, done }: TaskProps<Log>) {
  const [mode, setMode] = useState<"money" | "percent">("money"), pc = mode === "percent", n = t.v.length, k = t.names.length, step = 10 ** Math.floor(Math.log10(t.hi)), top = Math.ceil(t.hi / step) * step, marks = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].filter((v) => v <= t.hi * 1.3), y = pc ? (v: number) => yAt(Math.log(5), Math.log(t.hi * 1.15))(Math.log(v)) : yAt(0, top), p = t.v.map((v, i): [number, number] => [xAt(i, n), y(v)]), on = num(a);
  const move = (x: number) => { const i = clamp(Math.floor(((x - p[0][0]) / (p[n - 1][0] - p[0][0])) * k), 0, k - 1); if (i !== on) { tock(); set({ n: i }); } };
  return <><Segments label="Scale" value={mode} onChange={setMode} options={[{ id: "money", label: "Dollar scale" }, { id: "percent", label: "Percent scale" }]} />
    <Board label={t.words} onDrag={done ? undefined : move}>{pc ? <g className="sharp-side">{marks.map((v) => <g key={v}><path d={`M${L} ${y(v)}H${R}`} /><text x={L - 6} y={y(v) + 4.5} textAnchor="end">${v}</text></g>)}</g> : <Side lo={0} hi={top} cur="$" parts={4} />}{t.names.map((s, i) => { const l = p[i * t.per][0], r = p[(i + 1) * t.per][0]; return <g key={s}><rect x={l} width={r - l} y={T} height={B - T} className={`sharp-zone soft ${done && i === t.a ? "ok" : on === i ? "on" : ""}`} /><text x={(l + r) / 2} y={B + 19} textAnchor="middle" className="sharp-letter">{s}</text></g>; })}<path d={trace(p)} className="sharp-line" /><Dots p={t.names.map((_, i) => p[i * t.per]).concat([p[n - 1]])} />{done && <Point x={(p[t.a * t.per][0] + p[(t.a + 1) * t.per][0]) / 2} y={(p[t.a * t.per][1] + p[(t.a + 1) * t.per][1]) / 2} text={`${say(Math.round(t.v[t.a * t.per]), "$")} to ${say(Math.round(t.v[(t.a + 1) * t.per]), "$")}`} />}</Board>
    <Choices label="Stretch" names={t.names} on={on} set={(i) => set({ n: i })} done={done} right={t.a} /></>;
}

export function GraphTask(p: TaskProps) {
  const t = p.t, q = p as never;
  switch (t.kind) {
    case "read": return <ReadView {...(q as TaskProps<Read>)} />; case "match": return <MatchView {...(q as TaskProps<Match>)} />; case "fall": return <FallView {...(q as TaskProps<Fall>)} />; case "same": return <SameView {...(q as TaskProps<Same>)} />;
    case "fix": return <FixView {...(q as TaskProps<Fix>)} />; case "average": return <AverageView {...(q as TaskProps<Average>)} />; case "cheat": return <CheatView {...(q as TaskProps<Cheat>)} />; case "volume": return <VolumeView {...(q as TaskProps<Volume>)} />;
    case "candle": return <CandleView {...(q as TaskProps<Candle>)} />; case "draw": return <DrawView {...(q as TaskProps<Draw>)} />; case "cause": return <CauseView {...(q as TaskProps<Cause>)} />; case "log": return <LogView {...(q as TaskProps<Log>)} />;
  }
}
/** The same facts as a table, for anyone who'd rather read than look. */
export function Numbers({ t }: { t: Task }) {
  return <details className="sharp-numbers"><summary>Show the numbers as a table</summary><p>{t.words}</p><div><table><thead><tr>{t.table.head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead><tbody>{t.table.rows.map((r, i) => <tr key={i}>{r.map((c, k) => <td key={k} className="num">{c}</td>)}</tr>)}</tbody></table></div></details>;
}

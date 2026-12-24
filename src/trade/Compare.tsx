import { useEffect, useMemo, useState } from "react";
import { buzz, play } from "../lib/juice";
import { Btn, Sheet } from "../components/ui";
import { Close, Plus, Search } from "../components/Icons";
import { Loading } from "../m3/shapes";
import { dayText, ratio, signed, size, thin, together, yearly, type Point } from "./glance";
import { MOST, daysWith, pick, useCloses, useShelf } from "./shelf";
import { useFeed, useLiveFeed } from "./store";
import { listing, search, short } from "./symbols";
import { Mono } from "./parts";
import { PeriodSwitch } from "./Companies";
import "./companies.css";

const DASH = ["", "9 5", "2 5", "12 5 2 5"], EXTRA: Record<string, string> = { "^FCHI": "CAC 40", "FTSEMIB.MI": "FTSE MIB", "^KS11": "KOSPI", "^STI": "Straits Times" }, nameOf = (s: string) => listing(s)?.n ?? EXTRA[s] ?? short(s);
const Key = ({ slot }: { slot: number }) => <svg className="cp-key" viewBox="0 0 22 6" aria-hidden="true"><path d="M1.500 3H20.500" stroke={`var(--l${slot})`} strokeWidth="3" strokeLinecap="round" strokeDasharray={DASH[slot]} /></svg>;
/** Round numbers for the lines behind the chart. */
export function ticks(lo: number, hi: number): number[] { const raw = (hi - lo) / 3 || 1, ten = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map((x) => x * ten).find((x) => x >= raw)!, out: number[] = []; for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(+v.toFixed(6)); return out; }

export function CompareSheet() { const open = useShelf((s) => s.compare); return <Sheet open={open} onClose={() => useShelf.setState({ compare: false })} title="Side by side" wide>{open && <Compare />}</Sheet>; }

/** Up to four names on one chart, all starting at 100 on the same day. */
export function Compare() {
  const { picks, period } = useShelf(), key = picks.map((p) => p.s).sort().join(","), { closes, last, bad, retry } = useCloses(useMemo(() => key.split(",").filter(Boolean), [key])), quotes = useFeed((f) => picks.map((p) => f.quotes[p.s]?.price ?? 0).join()), [adding, setAdding] = useState(false), [at, setAt] = useState<number | null>(null);
  useLiveFeed(picks.map((p) => p.s)); useEffect(() => setAt(null), [key, period]);
  const all = useMemo(() => { const q = useFeed.getState().quotes; return together(picks.flatMap((p) => { const c = (closes ?? last)?.find((x) => x.symbol === p.s); return c ? [{ ...c, days: daysWith(c.days, q[p.s]) }] : []; }), period, Date.now() / 1000); }, [closes, last, key, period, quotes]);
  const rows = all?.rows.map((r) => ({ ...r, slot: picks.find((p) => p.s === r.g.symbol)?.slot ?? 0 })) ?? [], lost = closes ? picks.filter((p) => !closes.some((c) => c.symbol === p.s)) : [];
  return (
    <div className="cp"><PeriodSwitch />
      <div className="cp-names">{picks.map((p) => <button key={p.s} className="ripple" aria-label={`Take out ${nameOf(p.s)}`} onClick={() => { play("off"); buzz(8); pick(p.s); }}><Key slot={p.slot} /><span>{nameOf(p.s)}</span><Close size={13} /></button>)}{picks.length < MOST && !adding && <button className="add ripple" onClick={() => { play("open"); buzz(6); setAdding(true); }}><Plus size={16} />Add</button>}</div>
      {adding && picks.length < MOST && <Add onDone={() => setAdding(false)} />}
      {bad ? <div className="tr-empty"><p>The price source isn't answering right now.</p><Btn small tone="white" onClick={retry}>Try again</Btn></div>
        : !picks.length ? <p className="tr-veil">Add a name to start.</p> : !rows.length ? closes ? <p className="tr-veil">No past prices came back for these.</p> : <div className="tr-veil"><Loading size={48} /></div> : <>
          <Lines rows={rows} at={at} onAt={setAt} />
          {all!.late && <p className="tr-tip">Prices for {nameOf(all!.late)} only begin on {dayText(all!.from)}, so everyone starts there. That keeps it fair.</p>}
          <table className="cp-table"><thead><tr><th>Name</th><th>Change</th>{rows.some((r) => yearly(r.g) !== null) && <th>A year</th>}<th>Worst fall</th><th>Average day</th></tr></thead>
            <tbody>{rows.map(({ g, slot }) => { const r = ratio(g), y = yearly(g); return <tr key={g.symbol}><th scope="row"><span><Key slot={slot} />{nameOf(g.symbol)}</span></th><td className={`num ${r > 0 ? "tr-up" : r < 0 ? "tr-down" : ""}`}>{signed(r)}</td>{y !== null && <td className="num">{signed(y)}</td>}<td className="num">{g.fall < 0.0005 ? "None" : signed(-g.fall)}</td><td className="num">{size(g.swing)}</td></tr>; })}</tbody></table></>}
      {lost.length > 0 && <p className="tr-src">No past prices came back for {lost.map((p) => nameOf(p.s)).join(" and ")}.</p>}
      <p className="tr-src">Each price is measured in its own currency. 120 means it's 20% above where it started. All of this is the past, and none of it is advice.</p>
    </div>);
}

function Lines({ rows, at, onAt }: { rows: { g: { symbol: string; first: number }; days: Point[]; slot: number }[]; at: number | null; onAt: (t: number | null) => void }) {
  const W = 600, H = 240, lines = useMemo(() => rows.map((r) => ({ ...r, pts: thin(r.days, 260).map(([t, c]): Point => [t, (c / r.g.first) * 100]) })), [rows.map((r) => `${r.g.symbol}${r.days.length}${r.days.at(-1)?.[1]}${r.days[0][0]}`).join()]);
  const t0 = Math.min(...lines.map((l) => l.pts[0][0])), t1 = Math.max(...lines.map((l) => l.pts.at(-1)![0])), vs = lines.flatMap((l) => l.pts.map((p) => p[1])), lo = Math.min(...vs, 100), hi = Math.max(...vs, 100), pad = (hi - lo) * 0.06 || 1, x = (t: number) => ((t - t0) / (t1 - t0 || 1)) * W, y = (v: number) => H - ((v - lo + pad) / (hi - lo + 2 * pad)) * H;
  const t = at ?? t1, read = lines.map((l) => ({ s: l.g.symbol, v: ((l.days.findLast((d) => d[0] <= t) ?? l.days[0])[1] / l.g.first) * 100 })), text = read.map((r) => `${nameOf(r.s)} ${r.v.toFixed(1)}`).join(", ");
  return (
    <div className="cp-chart"><div className="cp-plot">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">{ticks(lo, hi).filter((v) => v !== 100).map((v) => <path key={v} className="grid" d={`M0 ${y(v)}H${W}`} />)}<path className="base" d={`M0 ${y(100)}H${W}`} />
        {lines.map((l) => <path key={l.g.symbol} d={l.pts.map((p, i) => `${i ? "L" : "M"}${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`).join("")} style={{ stroke: `var(--l${l.slot})`, strokeDasharray: DASH[l.slot] }} />)}{at !== null && <path className="scrub" d={`M${x(at)} 0V${H}`} />}</svg>
      {[...ticks(lo, hi).filter((v) => Math.abs(y(v) - y(100)) > 16), 100].map((v) => <em key={v} className="num" style={{ top: `${(y(v) / H) * 100}%` }}>{v.toLocaleString("en-US")}</em>)}
      <input type="range" min={t0} max={t1} step={86_400} value={t} aria-label="Date on the chart" aria-valuetext={`${dayText(t)}: ${text}`} onChange={(e) => onAt(+e.target.value)} onPointerMove={(e) => { if (e.pointerType !== "mouse") return; const b = e.currentTarget.getBoundingClientRect(); onAt(t0 + Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)) * (t1 - t0)); }} onPointerLeave={() => onAt(null)} /></div>
      <div className="cp-dates"><span>{dayText(t0)}</span>{at !== null && <b>{dayText(at)}</b>}<span>{dayText(t1)}</span></div>
      <div className="cp-names" aria-hidden="true">{lines.map((l, i) => <span key={l.g.symbol} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 14 }}><Key slot={l.slot} /><b className="num">{read[i].v.toFixed(1)}</b>{short(l.g.symbol)}</span>)}</div></div>);
}

function Add({ onDone }: { onDone: () => void }) {
  const [q, setQ] = useState(""), picks = useShelf((s) => s.picks), hits = q.trim() ? search(q).filter((l) => !picks.some((p) => p.s === l.s)).slice(0, 8) : [];
  return <div className="cp-add"><div className="tr-field"><Search size={20} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tata, NVDA, bitcoin, gold" aria-label="Find a name to add" autoFocus /></div>
    {hits.length > 0 ? <div className="tr-rows">{hits.map((l) => <div key={l.s} className="tr-row"><button className="tr-hit ripple" onClick={() => { play("pop"); buzz(8); pick(l.s); onDone(); }}><Mono s={l.s} size={36} /><span className="tr-id"><b>{l.n}</b><small>{short(l.s)}</small></span></button></div>)}</div> : q.trim() && <p className="tr-src">Nothing on the list matches "{q.trim()}".</p>}</div>;
}

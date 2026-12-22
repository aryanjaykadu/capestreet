import { useMemo, useState } from "react";
import { Btn, Segments } from "../components/ui";
import { play } from "../lib/juice";
import { useNav } from "../nav";
import { getHistory } from "../trade/feed";
import { align, barsPerYear, correlation, covariance, frontier, maxSharpe, mean, minVariance, portReturn, portVol, returns, rng, setWeight, sum } from "./math";
import { Chips, Dial, Notes, RunsLeft, Stat, line, perc, ticks, useAlive, useWidth } from "./kit";
import { canRun, claim, spendRun } from "./store";

const PICKS: [string, string][] = [["AAPL", "Apple"], ["MSFT", "Microsoft"], ["NVDA", "Nvidia"], ["JPM", "JPMorgan"], ["XOM", "Exxon"], ["KO", "Coca-Cola"], ["JNJ", "J&J"], ["WMT", "Walmart"], ["TSLA", "Tesla"], ["SPY", "S&P 500 fund"], ["GLD", "Gold fund"], ["TLT", "Long bonds"], ["BTC-USD", "Bitcoin"]];
const COLS = ["--lab-blue", "--lab-pink", "--lab-butter", "--lab-mint", "--lab-lilac", "--lab-navy"].map((c) => `var(${c})`);
const nice = (s: string) => s.replace("-USD", "");
interface Data { syms: string[]; mu: number[]; cov: number[][]; corr: number[][]; days: number; from: string; to: string; }

export function Portfolio() {
  const [syms, setSyms] = useState(["AAPL", "XOM", "GLD", "TLT"]), [span, setSpan] = useState<"5y" | "1y">("5y"), [rf, setRf] = useState(0.04);
  const [d, setD] = useState<Data | null>(null), [w, setW] = useState<number[]>([]), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const alive = useAlive();
  const toggle = (s: string) => setSyms((x) => (x.includes(s) ? x.filter((y) => y !== s) : x.length < 6 ? [...x, s] : x));
  const run = async () => {
    if (!canRun()) { play("growl"); return useNav.getState().open({ paywall: true }); }
    setBusy(true); setErr("");
    const h = await Promise.all(syms.map((s) => getHistory(s, span).catch(() => [])));
    if (!alive.current) return;
    setBusy(false);
    const bad = syms.filter((_, i) => h[i].length < 40);
    if (bad.length) return setErr(`No price history came back for ${bad.map(nice).join(", ")}. Swap it out or try again. This didn't use a run.`);
    const a = align(h);
    if (a.days.length < 40) return setErr("Those tickers don't share enough trading days to compare.");
    spendRun();
    const rows = a.closes.map(returns), py = span === "5y" ? 52 : Math.min(252, barsPerYear(a.days.map((x) => ({ t: Date.parse(x) / 1000 })))), cov = covariance(rows, py), mu = rows.map((x) => mean(x) * py);
    setD({ syms, mu, cov, corr: correlation(cov), days: a.days.length, from: a.days[0], to: a.days[a.days.length - 1] }); setW(syms.map(() => 1 / syms.length)); play("bell"); claim("portfolio", 25, 15);
  };
  return (
    <>
      <div className="lab-cols flip"><div className="lab-col">
      <section className="card lab-stack"><h2>Pick 3 to 6</h2>
        <Chips label="Tickers" value={syms} disabled={busy} onChange={toggle} options={PICKS.map(([id, label]) => ({ id, label }))} />
        <Segments id="port-span" value={span} onChange={setSpan} options={[{ id: "5y", label: "5 years, weekly" }, { id: "1y", label: "1 year, daily" }]} />
        <Btn full tone="blue" disabled={busy || syms.length < 3} onClick={() => void run()}>{busy ? "Fetching real prices" : syms.length < 3 ? `Pick ${3 - syms.length} more` : `Study these ${syms.length}`}</Btn><RunsLeft />
        {err && <p className="down" role="alert">{err}</p>}</section>
      {d && w.length === d.syms.length && <section className="card lab-dials lab-late"><h2>Drag the weights</h2>{d.syms.map((s, i) => <div key={s} style={{ color: COLS[i] }}><Dial label={PICKS.find((p) => p[0] === s)?.[1] ?? s} value={Math.round(w[i] * 1000) / 1000} min={0} max={1} step={0.01} fmt={(x) => perc(x, 0)} onChange={(x) => setW(setWeight(w, i, x))} /></div>)}<Dial label="Return on safe cash" value={rf} min={0} max={0.08} step={0.0025} fmt={(x) => perc(x, 2)} onChange={setRf} /></section>}
      </div><div className="lab-col">{d && w.length === d.syms.length ? <Mix d={d} w={w} setW={setW} rf={rf} /> : <section className="card lab-empty"><b>Your mix lands here</b><p>Every dot will be a different blend of what you picked, placed by its real risk and return.</p></section>}</div></div>
      <Notes teach="Mixing things that don't move together cuts risk without cutting return as much. It's the closest thing to a free lunch in investing." lie="It treats past returns as if they'll repeat. They won't, and the best mix on paper swings wildly with small changes. In a crash, most things fall together." />
    </>
  );
}
function Mix({ d, w, setW, rf }: { d: Data; w: number[]; setW: (w: number[]) => void; rf: number }) {
  const [ref, W] = useWidth(), H = 270, B = 24, L = 36;
  const { mv, ms, fr, dots } = useMemo(() => {
    const r = rng(11), dots = Array.from({ length: 450 }, () => { const x = d.mu.map(() => (-Math.log(1 - r())) ** 1.4), t = sum(x) || 1, q = x.map((v) => v / t); return [portVol(q, d.cov), portReturn(q, d.mu)] as const; });
    return { mv: minVariance(d.cov), ms: maxSharpe(d.mu, d.cov, rf), fr: frontier(d.mu, d.cov), dots };
  }, [d, rf]);
  const vols = d.mu.map((_, i) => Math.sqrt(d.cov[i][i])), v = portVol(w, d.cov), r = portReturn(w, d.mu), vmax = Math.max(...vols) * 1.1, vmin = Math.max(0, portVol(mv, d.cov) * 0.6), rs = [...d.mu, ...fr.map((f) => f.r), 0], rlo = Math.min(...rs), rhi = Math.max(...rs), pad = (rhi - rlo) * 0.12;
  const X = (x: number) => L + ((x - vmin) / (vmax - vmin)) * (W - L - 12), Y = (y: number) => (H - B) * (1 - (y - rlo + pad) / (rhi - rlo + 2 * pad));
  const star = (q: number[]) => [X(portVol(q, d.cov)), Y(portReturn(q, d.mu))] as const, [ax, ay] = star(mv), [bx, by] = star(ms), wavg = w.reduce((s, x, i) => s + x * vols[i], 0);
  const go = (q: number[]) => { play("coin"); setW(q); };
  return (
    <>
      <section className="card lab-stack"><h2>Your mix</h2>
        <div className="lab-mixbar">{w.map((x, i) => <i key={d.syms[i]} style={{ width: `${x * 100}%`, background: COLS[i] }} />)}</div>
        <div className="lab-stats"><Stat k="Return a year" v={perc(r)} tone={r >= 0 ? "up" : "down"} /><Stat k="Volatility" v={perc(v)} /><Stat k="Sharpe ratio" v={((r - rf) / v).toFixed(2).replace("-", "−")} /><Stat k="Saved by mixing" v={perc(wavg - v)} sub="of volatility" /></div>
        <div className="lab-chart" ref={ref}><svg width={W} height={H} role="img" aria-label="Risk and return of your mix and the best possible mixes">
          {ticks(rlo, rhi, 4).map((t) => <g key={t}><path d={`M${L} ${Y(t)}H${W}`} stroke="var(--line)" strokeWidth="1.5" /><text x="0" y={Y(t) + 4}>{perc(t, 0)}</text></g>)}{ticks(vmin, vmax, 4).map((t) => <text key={t} x={X(t)} y={H - 4} textAnchor="middle">{perc(t, 0)}</text>)}
          {dots.map(([a, b], i) => <circle key={i} cx={X(a)} cy={Y(b)} r="2" fill="var(--lab-lilac)" opacity=".45" />)}
          <path d={line(fr.map((f) => [X(f.v), Y(f.r)]))} fill="none" stroke="var(--lab-line)" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" />
          {d.mu.map((m, i) => { const x = X(vols[i]), end = x > W - 60; return <g key={i}><circle cx={x} cy={Y(m)} r="6" fill={COLS[i]} stroke="var(--card)" strokeWidth="2" /><text className="strong" x={end ? x - 10 : x + 10} y={Y(m) + 4} textAnchor={end ? "end" : "start"}>{nice(d.syms[i])}</text></g>; })}
          <rect x={ax - 5} y={ay - 5} width="10" height="10" rx="2" fill="var(--card)" stroke="var(--lab-blue)" strokeWidth="3" /><rect x={bx - 5} y={by - 5} width="10" height="10" rx="2" fill="var(--card)" stroke="var(--lab-butter)" strokeWidth="3" transform={`rotate(45 ${bx} ${by})`} />
          <circle cx={X(v)} cy={Y(r)} r="9" fill="var(--ink)" stroke="var(--card)" strokeWidth="3" /></svg>
          <div className="lab-key"><span><i style={{ background: "var(--ink)" }} />You</span><span><i style={{ background: "var(--lab-blue)" }} />Least risk</span><span><i style={{ background: "var(--lab-butter)" }} />Best ratio</span><span className="lab-at">Risk goes right, return goes up</span></div></div>
        <div className="lab-three"><Btn small tone="white" onClick={() => go(mv)}>Least risk</Btn><Btn small tone="white" onClick={() => go(ms)}>Best ratio</Btn><Btn small tone="white" onClick={() => go(w.map(() => 1 / w.length))}>Equal</Btn></div>
      </section>
      <section className="card lab-stack lab-last"><h2>What moves together</h2>
        <div className="lab-corr" style={{ gridTemplateColumns: `auto repeat(${d.syms.length}, 1fr)` }}><span />{d.syms.map((s) => <b key={s}>{nice(s)}</b>)}{d.corr.map((row, i) => [<b key={`h${i}`}>{nice(d.syms[i])}</b>, ...row.map((c, j) => <span key={`${i}${j}`} className="num" style={{ background: `color-mix(in srgb, ${c >= 0 ? "var(--lab-pink)" : "var(--lab-blue)"} ${Math.round(Math.abs(c) * 70)}%, var(--card2))` }}>{c.toFixed(2).replace("-", "−")}</span>)])}</div>
        <p className="muted">1 means they move in step, 0 means no link, below 0 means they tend to move opposite ways. Built from {d.days} real prices each, {d.from.slice(0, 4)} to {d.to.slice(0, 4)}. Dividends aren't included.</p></section>
    </>
  );
}

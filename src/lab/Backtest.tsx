import { useMemo, useState } from "react";
import { Btn, Segments, usd } from "../components/ui";
import { play } from "../lib/juice";
import { useNav } from "../nav";
import { getHistory } from "../trade/feed";
import { barsPerYear, bestParams, clamp, signals, simulate, statsOf, type Bar, type Params, type Result, type Stats, type StratId } from "./math";
import { Chips, Dial, Notes, RunsLeft, line, money, perc, ticks, useAlive, useWidth } from "./kit";
import { canRun, claim, spendRun } from "./store";

const SYMS = ["SPY", "AAPL", "NVDA", "TSLA", "KO", "BTC-USD"];
type Span = "5y" | "1y";
interface Dials { a?: [string, number, number, number]; b?: [string, number, number, number]; }
const STRAT: Record<StratId, { name: string; say: string; dials: (weekly: boolean) => Dials; start: (weekly: boolean) => Params }> = {
  sma: { name: "Moving averages", say: "Own it while the short average is above the long one.", dials: (w) => (w ? { a: ["Short average", 2, 20, 1], b: ["Long average", 10, 60, 1] } : { a: ["Short average", 3, 50, 1], b: ["Long average", 20, 120, 5] }), start: (w) => (w ? { a: 10, b: 40 } : { a: 20, b: 50 }) },
  rsi: { name: "Buy the dip", say: "Buy when RSI says oversold. Sell once it recovers.", dials: () => ({ a: ["Buy when RSI drops below", 10, 50, 1], b: ["Sell when RSI rises above", 50, 90, 1] }), start: () => ({ a: 35, b: 60 }) },
  momentum: { name: "Momentum", say: "Own it only if it's up on where it was.", dials: (w) => ({ a: ["Compare with this long ago", w ? 2 : 5, w ? 60 : 150, 1], b: ["Needs to be up by", 0, 15, 1] }), start: (w) => (w ? { a: 26, b: 0 } : { a: 60, b: 0 }) },
  breakout: { name: "Breakout", say: "Buy a new high. Sell a new low.", dials: (w) => ({ a: ["High of the last", w ? 3 : 5, w ? 52 : 80, 1], b: ["Low of the last", 2, w ? 26 : 40, 1] }), start: (w) => (w ? { a: 20, b: 10 } : { a: 40, b: 20 }) },
  hold: { name: "Buy and hold", say: "Buy once and do nothing. The one to beat.", dials: () => ({}), start: () => ({ a: 0, b: 0 }) },
};
interface Out { bars: Bar[]; sym: string; span: Span; s: StratId; p: Params; cost: number; res: Result; hold: Result; split: number; train: Stats; test: Stats; all: Stats; bh: Stats; tuned: boolean; }

export function Backtest() {
  const [sym, setSym] = useState("SPY"), [typed, setTyped] = useState(""), [span, setSpan] = useState<Span>("5y");
  const [s, setS] = useState<StratId>("sma"), [p, setP] = useState<Params>(STRAT.sma.start(true)), [cost, setCost] = useState(10);
  const [out, setOut] = useState<Out | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [tried, setTried] = useState(0);
  const alive = useAlive(), weekly = span === "5y", unit = weekly ? "weeks" : "days", d = STRAT[s].dials(weekly);
  const fmt = (k: "a" | "b") => (v: number) => (s === "rsi" ? String(v) : s === "momentum" && k === "b" ? `${v}%` : `${v} ${unit}`);
  const stale = !!out && (out.sym !== sym || out.span !== span || out.s !== s || out.p.a !== p.a || out.p.b !== p.b || out.cost !== cost);

  const run = async (tune: boolean) => {
    if (!canRun()) { play("growl"); return useNav.getState().open({ paywall: true }); }
    setBusy(true); setErr("");
    const bars = await getHistory(sym, span).catch(() => []);
    if (!alive.current) return;
    setBusy(false);
    if (bars.length < 80) return setErr(bars.length ? `${sym} only has ${bars.length} bars, which is too few to test fairly.` : `No price history came back for ${sym}. Check the ticker or try again. This didn't use a run.`);
    spendRun();
    const split = Math.floor(bars.length * 0.7), py = barsPerYear(bars);
    let q = p;
    if (tune) { const b = bestParams(bars, s, cost, split, weekly); q = b.params; setP(q); setTried((t) => t + b.tried); } else setTried((t) => t + 1);
    const res = simulate(bars, signals(bars, s, q), cost), hold = simulate(bars, signals(bars, "hold", q), cost);
    const cut = (r: Result, a: number, b: number) => statsOf(r.equity.slice(a, b), r.pos.slice(a, b), py);
    setOut({ bars, sym, span, s, p: q, cost, res, hold, split, train: cut(res, 0, split + 1), test: cut(res, split, bars.length), all: cut(res, 0, bars.length), bh: cut(hold, 0, bars.length), tuned: tune });
    play("bell"); claim("backtest", 25, 15);
  };
  return (
    <>
      <div className="lab-cols flip"><div className="lab-col">
      <section className="card lab-stack"><h2>What to test on</h2>
        <Chips label="Ticker" value={sym} disabled={busy} onChange={(x) => { setSym(x); setTyped(""); }} options={[...new Set([...SYMS, sym])].map((x) => ({ id: x, label: x.replace("-USD", "") }))} />
        <form className="lab-form" onSubmit={(e) => { e.preventDefault(); const t = typed.trim().toUpperCase(); if (t) { setSym(t); setTyped(""); play("tick"); } }}><input value={typed} maxLength={12} aria-label="Another ticker" placeholder="Another ticker, like MSFT" onChange={(e) => setTyped(e.target.value.replace(/[^a-zA-Z0-9.^-]/g, ""))} /><Btn small type="submit" tone="white" disabled={!typed.trim()}>Use it</Btn></form>
        <Segments id="lab-span" value={span} onChange={(v) => { setSpan(v); setP(STRAT[s].start(v === "5y")); }} options={[{ id: "5y", label: "5 years, weekly" }, { id: "1y", label: "1 year, daily" }]} />
      </section>
      <section className="card lab-stack"><h2>The rule</h2>
        <Chips label="Strategy" value={s} disabled={busy} onChange={(x) => { setS(x); setP(STRAT[x].start(weekly)); setTried(0); }} options={(Object.keys(STRAT) as StratId[]).map((id) => ({ id, label: STRAT[id].name }))} />
        <p className="muted">{STRAT[s].say}</p>
        {(["a", "b"] as const).map((k) => d[k] && <Dial key={s + k + span} label={d[k][0]} min={d[k][1]} max={d[k][2]} step={d[k][3]} value={clamp(p[k], d[k][1], d[k][2])} fmt={fmt(k)} disabled={busy} onChange={(v) => setP({ ...p, [k]: v })} />)}
        {s === "sma" && p.a >= p.b && <p className="down">The short average should be shorter than the long one.</p>}
        <Dial label="Cost of each trade" value={cost} min={0} max={100} step={5} fmt={(v) => `${(v / 100).toFixed(2)}%`} disabled={busy} onChange={setCost} />
        <Btn full tone="blue" disabled={busy || (s === "sma" && p.a >= p.b)} onClick={() => void run(false)}>{busy ? "Fetching real prices" : `Test on ${sym.replace("-USD", "")}`}</Btn>
        {s !== "hold" && <Btn full tone="white" disabled={busy} onClick={() => void run(true)}>Find the best settings</Btn>}
        <RunsLeft />{err && <p className="down" role="alert">{err}</p>}
      </section>
      </div><div className="lab-col">{out ? <Report o={out} stale={stale} tried={tried} /> : <section className="card lab-empty"><b>Your results land here</b><p>The rule learns on the first 70% of prices, then gets judged on the 30% it never saw.</p></section>}</div></div>
      <Notes teach="A rule only counts if it works on prices it has never seen, after costs, and better than doing nothing." lie="It fills every order at the next open with no slippage, ignores dividends and tax, and you're testing tickers you already know survived." />
    </>
  );
}

function Report({ o, stale, tried }: { o: Out; stale: boolean; tried: number }) {
  const [ref, W] = useWidth(), H = 250, B = 34;
  const [at, setAt] = useState<number | null>(null);
  const n = o.bars.length, date = (i: number) => new Date(o.bars[i].t * 1000).toLocaleDateString("en-US", { month: "short", year: "numeric" });
  const [lo, hi] = useMemo(() => { const a = [...o.res.equity, ...o.hold.equity]; const x = Math.min(...a), y = Math.max(...a); return [x - (y - x) * 0.06, y + (y - x) * 0.06]; }, [o]);
  const X = (i: number) => (i / (n - 1)) * W, Y = (v: number) => (H - B) * (1 - (v - lo) / (hi - lo)), i = at ?? n - 1;
  const path = (e: number[]) => line(e.map((v, k) => [X(k), Y(v)]));
  const bands = o.res.trades.map((t) => [t.in, t.out] as const), held = o.s === "hold";
  const gap = o.train.sharpe - o.test.sharpe, beat = o.all.total - o.bh.total;
  const word = held ? "This is the benchmark. Every other rule has to beat it to be worth the effort."
    : !o.res.trades.length ? "The rule never traded, so there's nothing to judge. Try looser settings."
    : gap > 0.4 ? `${o.tuned ? "Looks overfitted." : "It got worse on prices it hadn't seen."} The Sharpe ratio fell from ${o.train.sharpe.toFixed(2)} on the first 70% to ${o.test.sharpe.toFixed(2)} on the unseen 30%.`
    : o.test.sharpe > o.train.sharpe + 0.6 ? "It did better on unseen prices than on the first stretch. That can be luck or an easier market, so don't read much into it."
    : o.test.sharpe < 0.3 ? "It earned little for its risk, on old prices and on ones it hadn't seen."
    : "It behaved about the same on prices it hadn't seen. That's a good sign, but one stock isn't proof.";
  const rows: [string, (s: Stats) => string][] = [["Total return", (s) => perc(s.total, Math.abs(s.total) >= 1 ? 0 : 1)], ["Per year", (s) => perc(s.cagr)], ["Volatility", (s) => perc(s.vol)], ["Sharpe ratio", (s) => s.sharpe.toFixed(2).replace("-", "−")], ["Worst drop", (s) => perc(s.dd)], ["Invested", (s) => perc(s.exposure, 0)]];
  return (
    <section className={`card lab-stack ${stale ? "lab-stale" : ""}`}>
      <div className="lab-now"><div><span>{o.sym.replace("-USD", "")}, $10,000 became</span><b className="num">{usd(o.res.equity[n - 1], 0)}</b></div>{!held && <p className={beat >= 0 ? "up" : "down"}><b>{Math.round(Math.abs(beat) * 100)} points {beat >= 0 ? "ahead of" : "behind"}</b> buy and hold</p>}</div>
      {stale && <p className="muted">Settings changed since this test. Run it again to update.</p>}
      <div className="lab-chart" ref={ref}><svg width={W} height={H} role="img" aria-label="Strategy value against buy and hold" onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); setAt(clamp(Math.round(((e.clientX - b.left) / b.width) * (n - 1)), 0, n - 1)); }} onPointerLeave={() => setAt(null)}>
        <rect x={X(o.split)} y="0" width={W - X(o.split)} height={H - B} fill="var(--lab-butter)" opacity=".15" />
        {ticks(lo, hi, 4).map((v) => <g key={v}><path d={`M0 ${Y(v)}H${W}`} stroke="var(--line)" strokeWidth="1.5" /><text x="3" y={Y(v) - 4}>{money(v)}</text></g>)}
        <path d={path(o.hold.equity)} fill="none" stroke="var(--mute)" strokeWidth="2" opacity=".75" />{!held && <path d={path(o.res.equity)} fill="none" stroke="var(--lab-line)" strokeWidth="3" strokeLinejoin="round" />}
        {bands.map(([a, b], k) => <rect key={k} x={X(a)} y={H - B + 5} width={Math.max(1.5, X(b) - X(a))} height="7" rx="3" fill="var(--lab-mint)" />)}
        <text x={X(o.split) + 6} y="15">{W - X(o.split) < 110 ? "Unseen" : "Unseen prices"}</text><text x="2" y={H - 4}>{date(0)}</text><text x={W - 2} y={H - 4} textAnchor="end">{date(n - 1)}</text>
        {at !== null && <path d={`M${X(i)} 0V${H - B}`} stroke="var(--ink)" opacity=".4" strokeWidth="1.5" />}
      </svg><div className="lab-key">{!held && <span><i style={{ background: "var(--lab-line)" }} />Your rule <b className="num">{money(o.res.equity[i])}</b></span>}<span><i style={{ background: "var(--mute)" }} />Hold <b className="num">{money(o.hold.equity[i])}</b></span><span className="lab-at">{at === null ? "Green bar: invested" : date(i)}</span></div></div>
      <div className="lab-table"><table><thead><tr><th><span className="sr">Measure</span></th><th>First 70%</th><th>Unseen 30%</th><th>All</th><th>Hold</th></tr></thead><tbody>{rows.map(([k, f]) => <tr key={k}><th scope="row">{k}</th>{[o.train, o.test, o.all, o.bh].map((x, j) => <td key={j} className="num">{f(x)}</td>)}</tr>)}</tbody></table></div>
      <p>{word}{!held && o.res.trades.length > 0 && o.res.trades.length < 10 ? ` With only ${o.res.trades.length} ${o.res.trades.length === 1 ? "trade" : "trades"}, luck could explain all of it.` : ""}{o.tuned ? " The settings were chosen using the first 70% only." : ""}{tried > 12 ? ` You've now tried ${tried} sets of settings. The more you try, the likelier the winner is just lucky.` : ""}</p>
      <p className="muted">{o.res.trades.length} {o.res.trades.length === 1 ? "trade" : "trades"}{o.res.trades.length ? `, ${Math.round((100 * o.res.trades.filter((t) => t.ret > 0).length) / o.res.trades.length)}% winners` : ""}, {usd(o.res.costs, 0)} paid in costs. Signals read the close and trade at the next open. {n} real {o.span === "5y" ? "weekly" : "daily"} bars.</p>
    </section>
  );
}

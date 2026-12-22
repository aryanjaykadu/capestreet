import { useEffect, useMemo, useRef, useState } from "react";
import { Btn, Count, IconBtn, usd } from "../components/ui";
import { Close } from "../components/Icons";
import { buzz, play } from "../lib/juice";
import { getHistory, getQuotes } from "../trade/feed";
import { barsPerYear, clamp, gauss, normPdf, payoff, profile, realisedVol, rng, valueNow, type Leg } from "./math";
import { Chips, Dial, Notes, Stat, line, money, perc, ticks, useAlive, useWidth } from "./kit";
import { claim } from "./store";

type Tpl = "call" | "put" | "covered" | "protective" | "vertical" | "straddle" | "strangle" | "condor" | "custom";
const TPL: Record<Exclude<Tpl, "custom">, { name: string; say: string; wide?: boolean; make: (k: number, w: number) => Leg[] }> = {
  call: { name: "Call", say: "A bet that the price rises past the strike before time runs out.", make: (k) => [{ kind: "call", side: 1, strike: k, qty: 1 }] },
  put: { name: "Put", say: "A bet that the price falls below the strike before time runs out.", make: (k) => [{ kind: "put", side: 1, strike: k, qty: 1 }] },
  covered: { name: "Covered call", say: "Own 100 shares and sell someone the upside above the strike.", make: (k) => [{ kind: "stock", side: 1, strike: 0, qty: 1 }, { kind: "call", side: -1, strike: k, qty: 1 }] },
  protective: { name: "Protective put", say: "Own 100 shares and pay for a floor under them.", make: (k) => [{ kind: "stock", side: 1, strike: 0, qty: 1 }, { kind: "put", side: 1, strike: k, qty: 1 }] },
  vertical: { name: "Vertical", say: "A cheaper call, paid for by giving up gains above a second strike.", wide: true, make: (k, w) => [{ kind: "call", side: 1, strike: k, qty: 1 }, { kind: "call", side: -1, strike: k + w, qty: 1 }] },
  straddle: { name: "Straddle", say: "Pays if the price moves a lot, whichever way it goes.", make: (k) => [{ kind: "call", side: 1, strike: k, qty: 1 }, { kind: "put", side: 1, strike: k, qty: 1 }] },
  strangle: { name: "Strangle", say: "A cheaper straddle that needs an even bigger move.", wide: true, make: (k, w) => [{ kind: "put", side: 1, strike: k - w, qty: 1 }, { kind: "call", side: 1, strike: k + w, qty: 1 }] },
  condor: { name: "Iron condor", say: "Collects a payment and keeps it if the price stays put.", wide: true, make: (k, w) => [{ kind: "put", side: 1, strike: k - 2 * w, qty: 1 }, { kind: "put", side: -1, strike: k - w, qty: 1 }, { kind: "call", side: -1, strike: k + w, qty: 1 }, { kind: "call", side: 1, strike: k + 2 * w, qty: 1 }] },
};
const STOCKS = ["AAPL", "NVDA", "MSFT", "TSLA", "AMZN", "SPY", "BTC-USD"];
const stepFor = (s: number) => { const raw = s * 0.01, m = 10 ** Math.floor(Math.log10(raw)), f = raw / m; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * m; };
const snap = (v: number, s: number) => +(Math.round(v / s) * s).toFixed(4);
/** Downside trades start just below the price, upside ones just above, and neutral ones on it. */
const strikeFor = (t: Tpl, px: number, s: number) => snap(px * (t === "put" || t === "protective" ? 0.95 : t === "straddle" || t === "strangle" || t === "condor" ? 1 : 1.05), s);
const lim = (n: number) => (n === Infinity ? "No limit" : n === -Infinity ? "No limit" : money(n * 100));

export function OptionsLab() {
  const [tpl, setTpl] = useState<Tpl>("call");
  const [S, setS] = useState(100), [K, setK] = useState(105), [w, setW] = useState(10);
  const [days, setDays] = useState(45), [gone, setGone] = useState(0), [iv, setIv] = useState(0.3), [r, setR] = useState(0.04);
  const [mine, setMine] = useState<Leg[]>([]);
  const [base, setBase] = useState(100);
  const [load, setLoad] = useState<{ sym: string; msg: string; busy?: boolean; bad?: boolean } | null>(null);
  const [run, setRun] = useState<{ path: number[]; i: number } | null>(null);
  const [tally, setTally] = useState({ n: 0, won: 0, last: 0, at: 0 });
  const alive = useAlive(), raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const st = stepFor(base), T = days / 365;
  const legs = useMemo(() => (tpl === "custom" ? mine : TPL[tpl].make(K, w)), [tpl, mine, K, w]);
  const m = { spot: S, T, r, vol: iv };
  const p = useMemo(() => profile(legs, m), [legs, S, T, r, iv]);
  const live = run ? run.path[run.i] : S, passed = run ? run.i / (run.path.length - 1) : gone;
  const now = valueNow(legs, live, T * (1 - passed), r, iv, p.cost) * 100;
  const flat = Math.abs(now) < 0.005;
  const locked = !!run && run.i < run.path.length - 1;
  const touch = <A,>(f: (v: A) => void) => (v: A) => { setRun(null); f(v); };

  const pick = (id: Tpl) => { setRun(null); setTally({ n: 0, won: 0, last: 0, at: 0 }); if (id === "custom") setMine(legs.length ? legs : TPL.call.make(K, w)); else setK(strikeFor(id, S, st)); setTpl(id); };
  const edit = (i: number, c: Partial<Leg>) => { setRun(null); setMine(mine.map((l, k) => (k === i ? { ...l, ...c } : l))); };
  const real = async (sym: string) => {
    setRun(null); setLoad({ sym, msg: `Fetching ${sym}`, busy: true });
    const [q, h] = await Promise.all([getQuotes([sym]).catch(() => []), getHistory(sym, "6mo").catch(() => [])]);
    if (!alive.current) return;
    if (!q[0]) return setLoad({ sym, msg: `No price came back for ${sym}, so nothing changed.`, bad: true });
    const px = q[0].price, s = stepFor(px), v = h.length > 30 ? realisedVol(h.map((b) => b.c), barsPerYear(h)) : null, k = strikeFor(tpl, px, s);
    setBase(px); setS(+px.toFixed(2)); setK(k); setW(snap(px * 0.08, s) || s); if (v) setIv(clamp(Math.round(v * 100) / 100, 0.05, 1.5));
    if (tpl === "custom") setMine((ls) => ls.map((l) => ({ ...l, strike: l.kind === "stock" ? 0 : snap((l.strike / S) * px, s) })));
    setLoad({ sym, msg: `${q[0].name} at ${usd(px)} from ${q[0].source}. ${v ? `Volatility set to ${perc(v, 0)}, how much it really moved over six months. Listed options may price in something different.` : "There wasn't enough history to measure its volatility, so that slider didn't move."}` });
    play("bell");
  };
  const forward = () => {
    const n = 90, dt = T / n, z = gauss(rng(Date.now())), path = [S];
    for (let i = 0; i < n; i++) path.push(path[i] * Math.exp((r - iv * iv / 2) * dt + iv * Math.sqrt(dt) * z()));
    setGone(0); play("tap");
    const t0 = performance.now();
    const tick = (t: number) => {
      const i = Math.min(n, Math.floor(((t - t0) / 2600) * n)); setRun({ path, i });
      if (i < n) { raf.current = requestAnimationFrame(tick); return; }
      const end = payoff(legs, path[n], p.cost) * 100; play(end > 0 ? "win" : "wrong"); buzz(end > 0 ? [12, 40, 12] : 30);
      setTally((x) => ({ n: x.n + 1, won: x.won + (end > 0 ? 1 : 0), last: end, at: path[n] })); claim("options");
    };
    raf.current = requestAnimationFrame(tick);
  };

  return (
    <>
      <div className="lab-cols"><div className="lab-col">
      <section className="card lab-stack">
        <Chips label="Strategy" value={tpl} onChange={pick} disabled={locked} options={[...(Object.keys(TPL) as Exclude<Tpl, "custom">[]).map((id) => ({ id: id as Tpl, label: TPL[id].name })), { id: "custom", label: "Custom" }]} />
        <p className="muted">{tpl === "custom" ? "Build anything from up to six legs." : TPL[tpl].say}</p>
        <Payoff legs={legs} cost={p.cost} S={live} T={T} left={1 - passed} r={r} iv={iv} be={p.breakevens} entry={S} path={run ? run.path.slice(0, run.i + 1) : undefined} />
        <div className="lab-now"><div><span>{run ? (locked ? `Day ${Math.round(passed * days)} of ${days}` : "At expiry") : gone ? `If day ${Math.round(gone * days)} came with no price move` : "Worth right now"}</span><b className={`num ${flat ? "" : now > 0 ? "up" : "down"}`}>{flat ? "$0" : `${now > 0 ? "+" : "−"}${usd(Math.abs(now), Math.abs(now) >= 1000 ? 0 : 2)}`}</b></div>
          <Btn tone="blue" disabled={locked || !legs.length} onClick={forward}>{locked ? "Time is passing" : "Play to expiry"}</Btn></div>
        {tally.n > 0 && !locked && <p className="lab-tally">Ended at <b>{usd(tally.at)}</b>. You {tally.last >= 0 ? "made" : "lost"} <b className={tally.last >= 0 ? "up" : "down"}>{usd(Math.abs(tally.last))}</b>. That's {tally.won} of {tally.n} in profit, against odds of {perc(p.pop, 0)}.</p>}
        <div className="lab-stats"><Stat k={p.cost >= 0 ? "You pay" : "You collect"} v={money(Math.abs(p.cost) * 100)} /><Stat k="Most you can make" v={lim(p.maxGain)} tone="up" /><Stat k="Most you can lose" v={lim(p.maxLoss)} tone="down" /><Stat k="Chance of profit" v={<Count to={p.pop * 100} from={p.pop * 100} time={0.3} post="%" />} /></div>
        <p className="muted">{p.breakevens.length ? `Breaks even at ${p.breakevens.map((b) => usd(b)).join(" and ")}.` : "No breakeven price."} Dollar amounts are for one contract, which covers 100 shares.</p>
      </section>

      {tpl === "custom" && <section className="card lab-stack"><h2>Legs</h2>
        {mine.map((l, i) => (
          <div className="lab-leg" key={i}>
            <button className={l.side > 0 ? "long" : "short"} aria-label={`Leg ${i + 1} direction`} onClick={() => { play("tick"); edit(i, { side: l.side > 0 ? -1 : 1 }); }}>{l.side > 0 ? "Buy" : "Sell"}</button>
            <button aria-label={`Leg ${i + 1} type`} onClick={() => { play("tick"); const kind = l.kind === "call" ? "put" : l.kind === "put" ? "stock" : "call"; edit(i, { kind, strike: kind === "stock" ? 0 : l.strike || K }); }}>{l.kind === "stock" ? "Shares" : l.kind === "call" ? "Call" : "Put"}</button>
            <span className="lab-step">{l.kind === "stock" ? <b>100 shares</b> : <><button aria-label="Lower strike" onClick={() => { play("tick"); edit(i, { strike: Math.max(st, snap(l.strike - st, st)) }); }}>−</button><b className="num">{usd(l.strike, st < 1 ? 2 : 0)}</b><button aria-label="Raise strike" onClick={() => { play("tick"); edit(i, { strike: snap(l.strike + st, st) }); }}>+</button></>}</span>
            <button className="num" aria-label={`Leg ${i + 1} quantity ${l.qty}`} onClick={() => { play("tick"); edit(i, { qty: (l.qty % 5) + 1 }); }}>×{l.qty}</button>
            <IconBtn label={`Remove leg ${i + 1}`} onClick={() => { setRun(null); setMine(mine.filter((_, k) => k !== i)); }}><Close size={14} /></IconBtn>
          </div>))}
        <Btn small tone="white" disabled={mine.length >= 6 || locked} onClick={() => setMine([...mine, { kind: "call", side: 1, strike: K, qty: 1 }])}>Add a leg</Btn>
        <p className="muted">Tap a box to change it. Quantity goes from 1 to 5.</p></section>}
      </div><div className="lab-col">
      <section className="card lab-stack"><h2>Load a real price</h2>
        <Chips label="Real stock" value={load && !load.bad ? load.sym : ""} disabled={load?.busy || locked} onChange={(s) => void real(s)} options={STOCKS.map((s) => ({ id: s, label: s.replace("-USD", "") }))} />
        {load && <p className={load.bad ? "down" : "muted"} role="status">{load.msg}</p>}</section>

      <section className="card lab-dials"><h2>Market</h2>
        <Dial label="Stock price" value={S} min={+(base * 0.5).toFixed(2)} max={+(base * 1.5).toFixed(2)} step={+(st / 10).toFixed(4)} fmt={(v) => usd(v)} onChange={touch(setS)} disabled={locked} />
        {tpl !== "custom" && <Dial label={tpl === "strangle" || tpl === "condor" ? "Centre" : "Strike"} value={K} min={snap(base * 0.6, st)} max={snap(base * 1.4, st)} step={st} fmt={(v) => usd(v)} onChange={touch(setK)} disabled={locked} />}
        {tpl !== "custom" && TPL[tpl].wide && <Dial label="Gap between strikes" value={w} min={st} max={snap(base * 0.25, st)} step={st} fmt={(v) => usd(v)} onChange={touch(setW)} disabled={locked} />}
        <Dial label="Days to expiry" value={days} min={1} max={365} onChange={touch(setDays)} disabled={locked} />
        <Dial label="Days already gone" value={Math.round(gone * days)} min={0} max={days} onChange={touch((v: number) => setGone(v / days))} disabled={locked} />
        <Dial label="Implied volatility" value={iv} min={0.05} max={1.5} step={0.01} fmt={(v) => perc(v, 0)} onChange={touch(setIv)} disabled={locked} />
        <Dial label="Interest rate" value={r} min={0} max={0.1} step={0.0025} fmt={(v) => perc(v, 2)} onChange={touch(setR)} disabled={locked} />
      </section>


      <section className="card lab-stack"><h2>Greeks</h2>
        <div className="lab-greeks">
          <Greek n="Delta" v={(p.greeks.delta * 100).toFixed(1)} say="Acts like holding this many shares." />
          <Greek n="Gamma" v={(p.greeks.gamma * 100).toFixed(2)} say="How much delta shifts for each $1 move." />
          <Greek n="Theta" v={usd(p.greeks.theta * 100)} say="Gained or lost each day from time alone." />
          <Greek n="Vega" v={usd(p.greeks.vega * 100)} say="Change if volatility rises one point." />
          <Greek n="Rho" v={usd(p.greeks.rho * 100)} say="Change if rates rise one point." />
        </div></section>
      </div></div>
      <Notes teach="An option's price is a mix of direction, time and volatility. You can be right about the stock and still lose to the clock." lie="Black-Scholes assumes smooth moves and one steady volatility. Real prices jump, volatility differs by strike, and US stock options can be exercised early." />
    </>
  );
}
const Greek = ({ n, v, say }: { n: string; v: string; say: string }) => <div><b>{n}</b><strong className="num">{v.replace("-", "−")}</strong><small>{say}</small></div>;

function Payoff({ legs, cost, S, T, left, r, iv, be, entry, path }: { legs: Leg[]; cost: number; S: number; T: number; left: number; r: number; iv: number; be: number[]; entry: number; path?: number[] }) {
  const [ref, W] = useWidth(), H = 236, B = 24;
  const [at, setAt] = useState<number | null>(null);
  const ks = legs.filter((l) => l.kind !== "stock").map((l) => l.strike);
  const half = clamp(2.4 * iv * Math.sqrt(T), 0.14, 0.75);
  const lo = Math.max(0, Math.min(entry * (1 - half), ...ks.map((k) => k * 0.95))), hi = Math.max(entry * (1 + half), ...ks.map((k) => k * 1.05), ...(path ?? []).map((x) => x * 1.02));
  const xs = useMemo(() => { const a = Array.from({ length: 121 }, (_, i) => lo + ((hi - lo) * i) / 120); return [...a, ...ks.filter((k) => k > lo && k < hi), ...be.filter((k) => k > lo && k < hi)].sort((a, b) => a - b); }, [lo, hi, legs, be]);
  const end = xs.map((x) => payoff(legs, x, cost) * 100), now = xs.map((x) => valueNow(legs, x, T * left, r, iv, cost) * 100);
  let y0 = Math.min(...end, ...now, 0), y1 = Math.max(...end, ...now, 0);
  // Without shares, the premium sets the scale. Zoom to it so an unlimited side can't flatten the rest.
  if (!legs.some((l) => l.kind === "stock")) { const near = Math.max(1, Math.abs(cost) * 100) * 3.2; y1 = Math.min(y1, near); y0 = Math.max(y0, -near); }
  const pad = (y1 - y0 || 1) * 0.1; y0 -= pad; y1 += pad;
  const X = (x: number) => ((x - lo) / (hi - lo)) * W, Y = (y: number) => clamp((H - B) * (1 - (y - y0) / (y1 - y0)), -40, H + 40), Z = Y(0);
  const pts = (ys: number[]) => xs.map((x, i) => [X(x), Y(ys[i])] as [number, number]);
  const sd = iv * Math.sqrt(T), bell = xs.map((x) => [X(x), H - B - 46 * normPdf((Math.log(Math.max(x, 1e-6) / entry) - (r - iv * iv / 2) * T) / sd) / 0.4] as [number, number]);
  const cur = at ?? S, py = valueNow(legs, cur, T * left, r, iv, cost) * 100, pe = payoff(legs, cur, cost) * 100;
  const area = `${line(pts(end))}L${W} ${Z}L0 ${Z}Z`;
  return (
    <div ref={ref} className="lab-chart">
      <svg width={W} height={H} role="img" aria-label="Profit and loss by stock price" onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); setAt(clamp(lo + ((e.clientX - b.left) / b.width) * (hi - lo), lo, hi)); }} onPointerLeave={() => setAt(null)}>
        <defs><clipPath id="lab-pos"><rect x="0" y="0" width={W} height={Math.max(0, Z)} /></clipPath><clipPath id="lab-neg"><rect x="0" y={Z} width={W} height={Math.max(0, H - B - Z)} /></clipPath><clipPath id="lab-box"><rect x="0" y="0" width={W} height={H - B} /></clipPath></defs>
        <path d={`${line(bell)}L${W} ${H - B}L0 ${H - B}Z`} fill="var(--lab-lilac)" opacity=".2" />
        <path d={area} fill="var(--lab-up)" opacity=".26" clipPath="url(#lab-pos)" /><path d={area} fill="var(--lab-down)" opacity=".24" clipPath="url(#lab-neg)" />
        <path d={`M0 ${Z}H${W}`} stroke="var(--mute)" strokeWidth="1.5" opacity=".6" />
        <g clipPath="url(#lab-box)"><path d={line(pts(end))} fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" /><path d={line(pts(now))} fill="none" stroke="var(--lab-blue)" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" /></g>
        {be.filter((b) => b > lo && b < hi).map((b) => <circle key={b} cx={X(b)} cy={Z} r="5" fill="var(--card)" stroke="var(--ink)" strokeWidth="2.5" />)}
        <path d={`M${X(cur)} 0V${H - B}`} stroke="var(--lab-line)" strokeWidth="2" opacity=".55" /><circle cx={X(cur)} cy={clamp(Y(py), 6, H - B - 6)} r="8" fill="var(--lab-line)" stroke="var(--card)" strokeWidth="3" />
        {ticks(lo, hi, W > 480 ? 6 : 4).map((v) => <text key={v} x={clamp(X(v), 20, W - 20)} y={H - 5} textAnchor="middle">{money(v)}</text>)}
        <text x="4" y="14">{money(y1 - pad)}</text>{y0 + pad < 0 && <text x="4" y={H - B - 6}>{money(y0 + pad)}</text>}
      </svg>
      <div className="lab-key"><span><i style={{ background: "var(--ink)" }} />At expiry <b className="num">{money(pe)}</b></span><span><i className="dots" />Today <b className="num">{money(py)}</b></span><span className="lab-at">at <b className="num">{usd(cur)}</b></span></div>
    </div>
  );
}

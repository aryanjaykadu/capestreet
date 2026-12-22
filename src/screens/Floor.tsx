import { useEffect, useMemo, useState } from "react";
import Slider from "@mui/material/Slider";
import { AnimatePresence, motion } from "motion/react";
import { NEWS, START_CASH, TICKERS, TICK_MS, biggestShare, last, newBook, step, worth, type Market } from "../lib/market";
import { useGame } from "../store";
import { useNav } from "../nav";
import { confetti, play } from "../lib/juice";
import { Cast } from "../components/Cast";
import { Check, Spark } from "../components/Icons";
import { AskPip } from "../components/AskPip";
import { Btn, Count, Price, Sheet, pct, usd } from "../components/ui";

const MISSIONS = [
  { id: "m1", name: "Buy something. Anything.", pay: 15, ok: (g: G) => g.book.trades.length > 0 },
  { id: "m2", name: "Hold three different tickers", pay: 20, ok: (g: G) => Object.keys(g.book.pos).length >= 3 },
  { id: "m3", name: "Invest half your cash with no ticker over 30%", pay: 30, ok: (g: G) => { const w = worth(g.book, g.market); return g.book.cash < w / 2 && biggestShare(g.book, g.market).share <= 0.3; } },
  { id: "m4", name: "Sell a position at a profit", pay: 25, ok: (g: G) => g.book.trades.some((t) => (t.gain ?? 0) > 0) },
];
type G = ReturnType<typeof useGame.getState>;

export function Floor() {
  const g = useGame();
  const ai = useNav((n) => n.status?.ai);
  const { market: m, book } = g;
  const [sym, setSym] = useState("NEST");
  const [ticket, setTicket] = useState<"buy" | "sell" | null>(null);
  const [review, setReview] = useState(false);
  const [reset, setReset] = useState(false);

  useEffect(() => {
    // Catch up on a little of the time away, then trade live.
    let mk = useGame.getState().market;
    const missed = Math.min(40, Math.floor((Date.now() - mk.at) / TICK_MS));
    for (let i = 0; i < missed; i++) mk = step(mk);
    if (missed) useGame.setState({ market: mk });
    const t = setInterval(() => { if (!document.hidden) useGame.setState((s) => ({ market: step(s.market) })); }, TICK_MS);
    return () => clearInterval(t);
  }, []);

  const t = TICKERS.find((x) => x.sym === sym)!;
  const total = worth(book, m), gain = total - START_CASH;
  const px = last(m, sym), first = m.prices[sym][0];
  const held = book.pos[sym];
  const big = biggestShare(book, m);
  const news = m.news[0];
  return (
    <div className="page floor">
      <header className="page-head"><div><h1>Trading floor</h1><p>Practice money, invented companies, real lessons.</p></div></header>

      <section className="card worth">
        <div><small>Your fund is worth</small><strong>{<Count to={total} pre="$" time={0.6} from={total} />}</strong><b className={gain >= 0 ? "up" : "down"}>{usd(gain)} ({pct(gain / START_CASH)})</b></div>
        <Allocation g={g} total={total} />
        {big.share > 0.5 && <p className="warn">{Math.round(big.share * 100)}% of your fund is in {big.sym}. One bad headline and you'll feel it.</p>}
      </section>

      {news && (
        <AnimatePresence mode="wait"><motion.section key={news.tick} className="card news" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 380, damping: 28 }}>
          <Cast who="vix" size={64} /><div><b>{NEWS[news.i].text}</b><p>{NEWS[news.i].lesson}</p></div>
        </motion.section></AnimatePresence>
      )}

      <section className="card quote" style={{ "--h": t.hue } as never}>
        <header><div><h2>{t.name}</h2><p className="muted">{t.sym}. {t.line}</p></div><div className="quote-px"><strong className="num">{usd(px)}</strong><b className={px >= first ? "up" : "down"}>{pct(px / first - 1)}</b></div></header>
        <PriceChart m={m} sym={sym} cost={held ? held.cost / held.qty : undefined} />
        {held && <p className="held">You hold <b className="num">{held.qty.toFixed(2)}</b> shares, {held.qty * px >= held.cost ? "up" : "down"} <b className={held.qty * px >= held.cost ? "up" : "down"}>{usd(Math.abs(held.qty * px - held.cost))}</b></p>}
        <div className="two"><Btn full tone="blue" onClick={() => setTicket("buy")}>Buy</Btn><Btn full tone="white" disabled={!held} onClick={() => setTicket("sell")}>Sell</Btn></div>
      </section>

      <section className="tickers">
        {TICKERS.map((x) => { const p = m.prices[x.sym], ch = p[p.length - 1] / p[0] - 1; return (
          <button key={x.sym} className={`ticker ${x.sym === sym ? "on" : ""}`} style={{ "--h": x.hue } as never} aria-pressed={x.sym === sym} onClick={() => { play("tick"); setSym(x.sym); }}>
            <span><b>{x.sym}</b><small>{book.pos[x.sym] ? usd(book.pos[x.sym].qty * last(m, x.sym), 0) + " held" : x.name}</small></span><Spark2 p={p} /><span className="ticker-px"><b className="num">{usd(last(m, x.sym))}</b><small className={ch >= 0 ? "up" : "down"}>{pct(ch)}</small></span>
          </button>); })}
      </section>

      <section className="card"><h2>Floor missions</h2>
        {MISSIONS.map((x) => { const paid = g.missions.includes(x.id), ok = x.ok(g); return (
          <div key={x.id} className={`quest ${paid ? "paid" : ""}`}><div><b>{x.name}</b></div>{paid ? <Check size={22} color="#5BAF90" /> : ok ? <Btn small tone="good" onClick={() => { g.claimMission(x.id, x.pay); play("coin"); confetti(0.35); }}>Claim <Price n={x.pay} /></Btn> : <Price n={x.pay} />}</div>); })}
      </section>

      <section className="card grizz-review"><Cast who="grizz" size={92} mad={big.share > 0.5} /><div><h2>Get roasted by a professional</h2><p>AI reads your actual positions and trades, then tells you which habit will hurt you first.</p>
        <Btn small disabled={!book.trades.length || !ai} onClick={() => setReview(true)}><Spark size={18} /> {!ai ? "AI not connected" : book.trades.length ? "Review my trades" : "Make a trade first"}</Btn></div></section>

      {book.trades.length > 0 && <section className="card"><h2>Recent trades</h2><ul className="trades">{book.trades.slice(0, 6).map((x) => <li key={x.at}><b className={x.side === "buy" ? "side-buy" : "side-sell"}>{x.side === "buy" ? "Bought" : "Sold"}</b><span>{x.qty.toFixed(2)} {x.sym} at {usd(x.price)}</span>{x.gain !== undefined && <b className={x.gain >= 0 ? "up" : "down"}>{x.gain >= 0 ? "+" : ""}{usd(x.gain)}</b>}</li>)}</ul><Btn small tone="ghost" onClick={() => setReset(true)}>Start over with $10,000</Btn></section>}

      <Ticket side={ticket} sym={sym} onClose={() => setTicket(null)} />
      <Sheet open={reset} onClose={() => setReset(false)}><div className="center-sheet"><h2>Start the fund over?</h2><p>This clears your positions and trade history. Lessons, XP and cheddar stay.</p><Btn full tone="bad" onClick={() => { g.set({ book: newBook() }); setReset(false); }}>Clear my trades</Btn><Btn full tone="ghost" onClick={() => setReset(false)}>Keep them</Btn></div></Sheet>
      <AskPip open={review} onClose={() => setReview(false)} kind="book" title="Grizz reviews your fund" opener="Review my trading. What habit will hurt me first?"
        context={review ? JSON.stringify({ fund_value: Math.round(total), started_with: START_CASH, cash: Math.round(book.cash), positions: Object.entries(book.pos).map(([s, p]) => ({ ticker: s, value: Math.round(p.qty * last(m, s)), share_of_fund_pct: Math.round((100 * p.qty * last(m, s)) / total), gain_pct: +((p.qty * last(m, s) / p.cost - 1) * 100).toFixed(1), about: TICKERS.find((q) => q.sym === s)!.line })), last_trades_newest_first: book.trades.slice(0, 20).map((x) => ({ side: x.side, ticker: x.sym, dollars: Math.round(x.qty * x.price), realised_gain: x.gain === undefined ? undefined : Math.round(x.gain) })), recent_news: m.news.slice(0, 3).map((n) => NEWS[n.i].text) }) : ""} />
    </div>
  );
}

function Allocation({ g, total }: { g: G; total: number }) {
  const rows = [...Object.entries(g.book.pos).map(([s, p]) => ({ s, v: p.qty * last(g.market, s), c: TICKERS.find((t) => t.sym === s)!.hue })), { s: "Cash", v: g.book.cash, c: "var(--line)" }];
  return (
    <div className="alloc"><div className="alloc-bar">{rows.map((r) => <motion.i key={r.s} layout style={{ background: r.c, flexGrow: Math.max(0.004, r.v / total) }} title={`${r.s} ${Math.round((100 * r.v) / total)}%`} />)}</div>
      <div className="alloc-key">{rows.map((r) => <span key={r.s}><i style={{ background: r.c }} />{r.s} <b className="num">{Math.round((100 * r.v) / total)}%</b></span>)}</div></div>
  );
}

const Spark2 = ({ p }: { p: number[] }) => {
  const lo = Math.min(...p), hi = Math.max(...p);
  return <svg viewBox="0 0 80 30" className="sparkline" aria-hidden="true"><path d={"M" + p.map((v, i) => `${((i / (p.length - 1)) * 80).toFixed(1)} ${(27 - ((v - lo) / (hi - lo || 1)) * 24).toFixed(1)}`).join("L")} fill="none" stroke="var(--h)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>;
};

function PriceChart({ m, sym, cost }: { m: Market; sym: string; cost?: number }) {
  const p = m.prices[sym], W = 640, H = 220, n = p.length;
  const [at, setAt] = useState<number | null>(null);
  const lo0 = Math.min(...p), hi0 = Math.max(...p), pad = (hi0 - lo0 || 1) * 0.12, lo = lo0 - pad, hi = hi0 + pad;
  const X = (i: number) => (i / (n - 1)) * (W - 16) + 4, Y = (v: number) => H - ((v - lo) / (hi - lo)) * H;
  const line = "M" + p.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join("L");
  const i = at === null ? n - 1 : Math.min(at, n - 1);
  const inside = cost !== undefined && cost > lo && cost < hi;
  return (
    <div className="chart"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${sym} price, now ${usd(p[n - 1])}, low ${usd(lo0)}, high ${usd(hi0)}`}
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1))))); }} onPointerLeave={() => setAt(null)}>
      <defs><linearGradient id="pc" x1="0" y1="0" x2="0" y2="1"><stop stopColor="var(--h)" stopOpacity=".32" /><stop offset="1" stopColor="var(--h)" stopOpacity="0" /></linearGradient></defs>
      <path d={`${line}L${X(n - 1)} ${H}L4 ${H}Z`} fill="url(#pc)" />
      {m.news.map((x) => { const k = n - 1 - (m.tick - x.tick); return k > 0 && NEWS[x.i].hits[sym] ? <g key={x.tick}><path d={`M${X(k)} 0V${H}`} stroke="var(--mute)" strokeWidth="2" strokeDasharray="3 7" /><circle cx={X(k)} cy={Y(p[k])} r="7" fill="var(--card)" stroke="var(--h)" strokeWidth="4" /></g> : null; })}
      {inside && <path d={`M0 ${Y(cost!)}H${W}`} stroke="var(--ink)" strokeWidth="2" strokeDasharray="8 7" opacity=".5" />}
      <path d={line} fill="none" stroke="var(--h)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      {at !== null && <path d={`M${X(i)} 0V${H}`} stroke="var(--ink)" strokeWidth="2" opacity=".35" />}
      <circle className={at === null ? "live" : ""} cx={X(i)} cy={Y(p[i])} r="8" fill="var(--h)" stroke="var(--card)" strokeWidth="4" />
    </svg>
      <div className="chart-foot">{at !== null ? <span>{n - 1 - i === 0 ? "Now" : `${n - 1 - i} ticks ago`}: <b className="num">{usd(p[i])}</b></span> : <span>Low <b className="num">{usd(lo0)}</b>, high <b className="num">{usd(hi0)}</b></span>}{inside && <span>Dashed line: your average cost</span>}</div></div>
  );
}

function Ticket({ side, sym, onClose }: { side: "buy" | "sell" | null; sym: string; onClose: () => void }) {
  const g = useGame();
  const [share, setShare] = useState(25);
  const [mode, setMode] = useState(side);
  useEffect(() => { if (side) { setMode(side); setShare(side === "sell" ? 100 : 25); } }, [side]);
  const px = last(g.market, sym), held = g.book.pos[sym]?.qty ?? 0;
  const buying = (side ?? mode) !== "sell";
  const qty = buying ? (g.book.cash * (share / 100)) / px : held * (share / 100);
  const total = worth(g.book, g.market);
  const after = ((held + (buying ? qty : -qty)) * px) / total;
  const hint = useMemo(() => (after > 0.6 ? "That's most of your fund in one place." : after > 0.35 ? "A big slice. Be sure you mean it." : "A size you could sleep with."), [after > 0.6, after > 0.35]);
  return (
    <Sheet open={!!side} onClose={onClose} title={`${buying ? "Buy" : "Sell"} ${sym}`}>
      <div className="ticket">
        <strong className="num ticket-sum">{usd(qty * px)}</strong><p className="muted"><span className="num">{qty.toFixed(2)}</span> shares at about {usd(px)}</p>
        <Slider aria-label={buying ? "Percent of cash to spend" : "Percent of shares to sell"} value={share} min={1} max={100} onChange={(_, v) => { play("tick"); setShare(v as number); }} getAriaValueText={(v) => `${v}%`} />
        <div className="chips">{[10, 25, 50, 100].map((v) => <button key={v} className={share === v ? "on" : ""} onClick={() => { play("tick"); setShare(v); }}>{v === 100 ? "All" : `${v}%`}</button>)}</div>
        <p className="ticket-after">{sym} would be <b className="num">{Math.max(0, Math.round(after * 100))}%</b> of your fund. {buying && hint}</p>
        <Btn full tone={buying ? "blue" : "accent"} disabled={!(qty * px >= 0.01)} onClick={() => { if (g.doTrade(buying ? "buy" : "sell", sym, buying ? Math.min(qty, g.book.cash / px) : Math.min(qty, held), px)) { play("bell"); onClose(); } }}>{buying ? "Buy" : "Sell"} {sym}</Btn>
      </div>
    </Sheet>
  );
}

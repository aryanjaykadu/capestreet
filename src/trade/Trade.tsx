import { useEffect, useMemo, useRef, useState } from "react";
import Slider from "@mui/material/Slider";
import { AnimatePresence, motion } from "motion/react";
import { dayKey, isPlus, useGame } from "../store";
import { useNav } from "../nav";
import { buzz, confetti, play } from "../lib/juice";
import { Bar, Btn, Count, Price, Segments, Sheet, pop, usd } from "../components/ui";
import { Check, Chip, Lock, Star } from "../components/Icons";
import { Floor } from "../screens/Floor";
import { Chart } from "./Chart";
import { Ticket } from "./Ticket";
import { FREE_ORDERS, LIMITS, PACK, PACK_PRICE, buyingPower, equity, exposure, tokensLeft, winRate, type Account, type Side } from "./engine";
import { marksOf, useFeed, useLiveFeed, useTrade } from "./store";
import type { Quote } from "./feed";
import { change, freshness, gain, money, qty, when } from "./format";
import { listing, search, short, tradable, type Kind } from "./symbols";
import "./trade.css";

export function Trade() {
  const [view, setView] = useState<"live" | "sim">("live");
  return (
    <div className="tr-root">
      <Segments id="tr-view" value={view} onChange={setView} options={[{ id: "live", label: "Live market" }, { id: "sim", label: "Simulator" }]} />
      <motion.div key={view} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={pop}>{view === "live" ? <Live /> : <Floor />}</motion.div>
    </div>
  );
}

function Live() {
  const s = useTrade();
  const acc = s.accounts.find((a) => a.id === s.active);
  const symbols = useMemo(() => [...new Set([s.sym, ...s.watch, ...s.accounts.flatMap((a) => [...Object.keys(a.pos), ...a.orders.map((o) => o.sym)])])], [s.sym, s.watch, s.accounts]);
  useLiveFeed(symbols);
  const [side, setSide] = useState<Side>("buy");
  const [ticket, setTicket] = useState(false);
  const chart = useRef<HTMLDivElement>(null);
  const [adding, setAdding] = useState(false);
  const look = (x: string) => { play("tick"); buzz(5); s.look(x); chart.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  if (!acc) return <OpenAccount />;
  return (
    <div className="page tr-page">
      <Wallet acc={acc} onAdd={() => setAdding(true)} />
      <div ref={chart} className="tr-anchor"><Instrument acc={acc} onTrade={(d) => { setSide(d); setTicket(true); }} /></div>
      <Watchlist onPick={look} />
      <Desk acc={acc} onPick={look} />
      <p className="tr-foot">Practice money on real prices. Nothing here is advice. Waiting orders are checked while Cape Street is open on your screen.</p>
      <Ticket open={ticket} side={side} sym={s.sym} account={acc} onClose={() => setTicket(false)} />
      <Sheet open={adding} onClose={() => setAdding(false)} title="Open another account"><OpenForm onDone={() => setAdding(false)} /></Sheet>
    </div>
  );
}

/* ---------- Opening an account ---------- */
const toCash = (v: number, max: number) => { const raw = 1000 * (max / 1000) ** (v / 100), p = 10 ** Math.floor(Math.log10(raw) - 1); return Math.min(max, Math.max(1000, Math.round(raw / (p * 5)) * p * 5)); };
function OpenForm({ onDone }: { onDone?: () => void }) {
  const plus = useGame((g) => isPlus(g)), open = useTrade((s) => s.open), count = useTrade((s) => s.accounts.length);
  const max = LIMITS[plus ? "plus" : "free"].max;
  const [cash, setCash] = useState(10_000);
  const at = (100 * Math.log(cash / 1000)) / Math.log(max / 1000);
  const mood = cash <= 5000 ? "Every dollar counts at this size. Good practice for real life." : cash <= 25_000 ? "Close to a real first portfolio." : cash <= 100_000 ? "Room to spread across ten or more names." : "Fund manager money. Sizing matters more than picking.";
  return (
    <div className="tr-open">
      <div className="tr-stack"><small>Starting cash</small><strong><Count to={cash} from={cash} pre="$" time={0.35} /></strong><p>{mood}</p></div>
      <Slider aria-label="Starting cash" value={at} min={0} max={100} step={0.5} getAriaValueText={() => usd(cash, 0)} onChange={(_, v) => { const n = toCash(v as number, max); if (n !== cash) { play("tick"); buzz(4); setCash(n); } }} />
      <div className="tr-ends num"><span>$1,000</span><span>{usd(max, 0)}</span></div>
      <div className="tr-quick">{[1000, 10_000, 50_000, 100_000].map((v) => <button key={v} aria-pressed={cash === v} onClick={() => { play("tick"); setCash(v); }}>{v >= 1e6 ? `$${v / 1e6}M` : `$${v / 1000}K`}</button>)}
        <button className={plus ? "" : "locked"} aria-pressed={cash === 1_000_000} onClick={() => { if (plus) { play("tick"); setCash(1_000_000); } else useNav.getState().open({ paywall: true }); }}>{!plus && <Lock size={14} />} $1M</button></div>
      <Btn full onClick={() => { if (open(count ? `Account ${count + 1}` : "Main account", cash)) { play("bell"); confetti(0.7); onDone?.(); } }}>Open with {usd(cash, 0)}</Btn>
      {!plus && <p className="tr-src">Blue Chip raises this to $10 million and gives you three accounts.</p>}
    </div>
  );
}
function OpenAccount() {
  const quotes = useFeed((f) => f.quotes), stream = useFeed((f) => f.stream);
  return (
    <div className="page tr-page">
      <header className="page-head"><div><h1>Trade the real market</h1><p>Practice money, real prices. Pick how much you start with.</p></div></header>
      <section className="card"><OpenForm /></section>
      <div className="tr-tape" aria-label="Real prices right now">{["BTC-USD", "NVDA", "SPY", "RELIANCE.NS"].map((x) => { const q = quotes[x]; return <div key={x}><b>{short(x)}</b>{q ? <><span className="num">{money(q.price, q.currency)}</span><small className={q.changePct >= 0 ? "tr-up" : "tr-down"}>{change(q.changePct)}</small><i>{freshness(q, stream).label}</i></> : <span className="tr-dim">Loading</span>}</div>; })}</div>
      <p className="tr-foot">Crypto streams from Coinbase. Stocks and funds come from Yahoo Finance. Nothing here is advice.</p>
    </div>
  );
}

/* ---------- Account header ---------- */
function Wallet({ acc, onAdd }: { acc: Account; onAdd: () => void }) {
  const f = useFeed(), g = useGame(), s = useTrade();
  const marks = marksOf(f), value = equity(acc, marks), total = value - acc.start, plus = isPlus(g), left = tokensLeft(s.tokens, dayKey()), rate = winRate(acc);
  const unpriced = Object.keys(acc.pos).filter((x) => !marks[x]);
  const [more, setMore] = useState(false), [wipe, setWipe] = useState(false);
  return (
    <section className="card tr-wallet">
      <header>
        <div className="tr-tabs">{s.accounts.length > 1 ? s.accounts.map((a) => <button key={a.id} aria-pressed={a.id === acc.id} onClick={() => { play("tick"); s.pick(a.id); }}>{a.name}</button>) : <span>{acc.name}</span>}</div>
        <button className="tr-link" onClick={() => { play("tap"); setWipe(true); }}>Manage</button>
      </header>
      <div className="tr-worth"><strong><Count key={acc.id} to={value} from={value} pre="$" digits={2} time={0.4} /></strong><b className={`num ${Math.abs(total) < 0.005 ? "tr-dim" : total > 0 ? "tr-up" : "tr-down"}`}>{gain(total)} ({change((total / acc.start) * 100)})</b><Curve acc={acc} now={value} /></div>
      {unpriced.length > 0 && <p className="tr-src">Waiting for a real price on {unpriced.map(short).join(", ")}. Shown at cost until then.</p>}
      <div className="tr-stats">
        <div><small>Cash free</small><b className="num">{usd(buyingPower(acc, marks), 0)}</b></div>
        <div><small>Invested</small><b className="num">{usd(exposure(acc, marks), 0)}</b></div>
        <div><small>Banked</small><b className={`num ${acc.realised ? (acc.realised > 0 ? "tr-up" : "tr-down") : ""}`}>{acc.realised ? gain(acc.realised) : "$0"}</b></div>
        <div><small>Win rate</small><b className="num">{rate === null ? "None yet" : `${Math.round(rate * 100)}%`}</b></div>
      </div>
      <button className="tr-tokens" onClick={() => { play("tap"); plus ? useNav.getState().open({ toast: "Blue Chip: unlimited orders." }) : setMore(true); }}>
        <Chip size={24} /><span><b>{plus ? "Unlimited orders" : `${left} ${left === 1 ? "order" : "orders"} left today`}</b>{!plus && <Bar value={left / FREE_ORDERS} color="var(--accent)" label="Orders left today" />}</span>{!plus && <em>Get more</em>}
      </button>
      <Sheet open={more} onClose={() => setMore(false)} title="Order tokens">
        <div className="tr-more"><p>Opening a trade costs one token. You get {FREE_ORDERS} free every day. Closing a position is always free, so you're never stuck in one.</p>
          <Btn full disabled={g.cheddar < PACK_PRICE} onClick={() => { if (s.buyTokens()) { play("coin"); confetti(0.3); setMore(false); } }}>{PACK} more orders <Price n={PACK_PRICE} /></Btn>
          {g.cheddar < PACK_PRICE && <p className="tr-src">You have {g.cheddar} cheddar. Lessons and quests pay more.</p>}
          <Btn full tone="blue" onClick={() => { setMore(false); useNav.getState().open({ paywall: true }); }}><Chip size={22} /> Unlimited with Blue Chip</Btn></div>
      </Sheet>
      <Sheet open={wipe} onClose={() => setWipe(false)} title={acc.name}>
        <div className="tr-more"><p>Opened with {usd(acc.start, 0)} on {new Date(acc.curve[0][0]).toLocaleDateString([], { month: "long", day: "numeric" })}. {acc.fills.filter((x) => !x.dead).length} trades so far.</p>
          <Btn full tone="blue" onClick={() => { setWipe(false); if (s.accounts.length < LIMITS[plus ? "plus" : "free"].accounts) onAdd(); else if (!plus) useNav.getState().open({ paywall: true }); else useNav.getState().open({ toast: "You already have all three accounts." }); }}>{!plus && <Lock size={18} />} Open another account</Btn>
          <Btn full tone="bad" onClick={() => { s.close(acc.id); setWipe(false); play("growl"); }}>Close this account and start over</Btn>
          <p className="tr-src">Closing erases its positions, orders and history. It can't be undone.</p></div>
      </Sheet>
    </section>
  );
}
function Curve({ acc, now }: { acc: Account; now: number }) {
  const v = [...acc.curve.map((c) => c[1]), now], lo = Math.min(...v), hi = Math.max(...v), W = 130, H = 46, y = (x: number) => H - 4 - ((x - lo) / (hi - lo || 1)) * (H - 8);
  if (v.length < 3 || hi - lo < acc.start * 1e-6) return null;
  return <svg className={now >= acc.start ? "tr-up" : "tr-down"} viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="Your fund over time"><path d={"M" + v.map((x, i) => `${((i / (v.length - 1)) * (W - 8) + 2).toFixed(1)} ${y(x).toFixed(1)}`).join("L")} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" /><circle cx={W - 6} cy={y(now)} r="4" fill="currentColor" /></svg>;
}

/* ---------- Chart and buttons ---------- */
function Badge({ q }: { q: Quote }) { const stream = useFeed((f) => f.stream), x = freshness(q, stream); return <span className={`tr-badge ${x.tone}`} title={x.detail}><i />{x.label}</span>; }
function Instrument({ acc, onTrade }: { acc: Account; onTrade: (s: Side) => void }) {
  const f = useFeed(), { sym, watch, star } = useTrade();
  const q = f.quotes[sym], held = acc.pos[sym], marks = marksOf(f), k = marks[sym], perUsd = q && k ? q.price / k.px : 1, on = watch.includes(sym);
  const lines = useMemo(() => [...(held ? [{ price: held.avg * perUsd, label: "Your cost", tone: "avg" as const }] : []), ...acc.orders.filter((o) => o.sym === sym && o.at).map((o) => ({ price: o.at! * perUsd, label: `${o.side} ${o.type}`, tone: o.side }))], [held, acc.orders, sym, Math.round(perUsd * 100)]);
  const pl = held && k ? held.qty * (k.px - held.avg) : 0, name = listing(sym)?.n ?? q?.name ?? sym, index = sym.startsWith("^");
  return (
    <section className="card tr-inst">
      <header><div className="tr-name"><h2>{name}</h2><p>{short(sym)}{q?.exchange ? `, ${q.exchange}` : ""}</p></div>
        <div className="tr-corner">{q && <Badge q={q} />}<button className="tr-star" aria-pressed={on} aria-label={on ? "Remove from watchlist" : "Add to watchlist"} onClick={() => { play("tick"); buzz(8); star(sym); }}><Star size={26} /></button></div></header>
      <div className="tr-quote">{q ? <><strong className="num"><Flash v={q.price}>{money(q.price, q.currency, index)}</Flash></strong><b className={`num ${q.changePct >= 0 ? "tr-up" : "tr-down"}`}>{change(q.changePct)}</b></> : <span className="tr-dim">{f.missing.includes(sym) ? "No price came back from the source" : "Fetching a real price"}</span>}</div>
      <Chart quote={q} symbol={sym} lines={lines} />
      {q && <p className="tr-src">{freshness(q, f.stream).detail}. {q.live ? "Change is over 24 hours." : "Change is since the previous close."}</p>}
      {held && <div className="tr-held"><span>You're {held.qty > 0 ? "holding" : "short"} <b className="num">{qty(held.qty)}</b></span><b className={`num ${pl >= 0 ? "tr-up" : "tr-down"}`}>{k ? gain(pl) : "No price"}</b></div>}
      {tradable(sym)
        ? <div className="two"><Btn full tone="good" disabled={!k} onClick={() => onTrade("buy")}>{held && held.qty < 0 ? "Buy back" : "Buy"}</Btn><Btn full tone="accent" disabled={!k} onClick={() => onTrade("sell")}>{held && held.qty > 0 ? "Sell" : "Short"}</Btn></div>
        : <p className="tr-tip">An index is a score, not something you can buy. To trade it, look for a fund that tracks it, like SPY or NIFTYBEES.</p>}
    </section>
  );
}
/** Tints a number for a moment when the real price moves. */
function Flash({ v, children }: { v: number; children: React.ReactNode }) {
  const prev = useRef(v), n = useRef(0), dir = useRef("");
  if (v !== prev.current) { dir.current = v > prev.current ? "tr-flash-up" : "tr-flash-down"; n.current++; prev.current = v; }
  return <span key={n.current} className={`tr-flash ${dir.current}`}>{children}</span>;
}

/* ---------- Watchlist ---------- */
const KINDS: ("All" | Kind)[] = ["All", "Crypto", "US stock", "India", "ETF", "Index"];
function Watchlist({ onPick }: { onPick: (s: string) => void }) {
  const { watch, sym, star } = useTrade(), f = useFeed();
  const [q, setQ] = useState(""), [kind, setKind] = useState<(typeof KINDS)[number]>("All"), [find, setFind] = useState(false);
  const found = search(q).filter((l) => kind === "All" || l.k === kind);
  return (
    <section className="card tr-watch">
      <header><h2>Watchlist</h2><button className="tr-link" onClick={() => { play("tap"); setFind(true); }}>Add</button></header>
      <div className="tr-rows">{watch.map((s) => { const x = f.quotes[s], up = (x?.changePct ?? 0) >= 0; return (
        <button key={s} className={`tr-row ${s === sym ? "on" : ""}`} onClick={() => onPick(s)}>
          <span className="tr-id"><b>{short(s)}</b><small>{listing(s)?.n ?? x?.name ?? s}</small></span>
          {x ? <><Spark q={x} /><span className="tr-px"><b className="num"><Flash v={x.price}>{money(x.price, x.currency, s.startsWith("^"))}</Flash></b><small className={`num ${up ? "tr-up" : "tr-down"}`}>{change(x.changePct)}</small></span></> : <span className="tr-dim">{f.missing.includes(s) ? "No price" : "Loading"}</span>}
        </button>); })}
        {!watch.length && <p className="tr-tip">Nothing here yet. Add a few names to follow.</p>}</div>
      <p className="tr-src">Crypto is live from Coinbase{f.stream ? "" : " (reconnecting)"}. The rest is from Yahoo Finance and refreshes every 20 seconds.</p>
      <Sheet open={find} onClose={() => setFind(false)} title="Find a market" wide>
        <div className="tr-find"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or ticker" aria-label="Search markets" autoFocus />
          <div className="tr-quick">{KINDS.map((x) => <button key={x} aria-pressed={kind === x} onClick={() => { play("tick"); setKind(x); }}>{x}</button>)}</div>
          <div className="tr-rows tr-results">{found.map((l) => { const on = watch.includes(l.s); return <div key={l.s} className="tr-row"><button className="tr-id" onClick={() => { setFind(false); onPick(l.s); }}><b>{short(l.s)}</b><small>{l.n}</small></button><button className="tr-add" aria-pressed={on} aria-label={on ? `Remove ${l.n}` : `Add ${l.n}`} onClick={() => { play("tick"); buzz(6); star(l.s); }}>{on ? <><Check size={16} color="currentColor" /> Watching</> : "Watch"}</button></div>; })}
            {!found.length && <p className="tr-tip">No match in the list. Try a company name like Tesla or a ticker like SPY.</p>}</div></div>
      </Sheet>
    </section>
  );
}
function Spark({ q }: { q: Quote }) {
  const p = [...(q.spark ?? []), q.price], lo = Math.min(...p, q.prevClose), hi = Math.max(...p, q.prevClose), y = (v: number) => 27 - ((v - lo) / (hi - lo || 1)) * 24;
  return <svg viewBox="0 0 80 30" className={`tr-spark ${q.changePct >= 0 ? "tr-up" : "tr-down"}`} aria-hidden="true">{p.length > 2 && <><path d={`M0 ${y(q.prevClose)}H80`} stroke="var(--mute)" strokeWidth="1" strokeDasharray="2 4" opacity=".6" /><path d={"M" + p.map((v, i) => `${((i / (p.length - 1)) * 80).toFixed(1)} ${y(v).toFixed(1)}`).join("L")} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></>}</svg>;
}

/* ---------- Positions, orders, history ---------- */
function Desk({ acc, onPick }: { acc: Account; onPick: (s: string) => void }) {
  const f = useFeed(), { cancel } = useTrade(), marks = marksOf(f);
  const [tab, setTab] = useState<"pos" | "ord" | "his">("pos");
  const pos = Object.entries(acc.pos), prev = useRef(acc.orders.length);
  useEffect(() => { if (acc.orders.length > prev.current) setTab("ord"); prev.current = acc.orders.length; }, [acc.orders.length]);
  return (
    <section className="card tr-desk">
      <Segments id="tr-desk" value={tab} onChange={setTab} options={[{ id: "pos", label: `Positions${pos.length ? ` ${pos.length}` : ""}` }, { id: "ord", label: `Orders${acc.orders.length ? ` ${acc.orders.length}` : ""}` }, { id: "his", label: "History" }]} />
      <div className="tr-rows"><AnimatePresence initial={false} mode="popLayout">
        {tab === "pos" && pos.map(([s, p]) => { const k = marks[s], pl = k ? p.qty * (k.px - p.avg) : null; return (
          <motion.button layout key={s} className="tr-row" onClick={() => onPick(s)} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
            <span className="tr-id"><b>{short(s)} {p.qty < 0 && <em>Short</em>}</b><small className="num">{qty(p.qty)} at {money(p.avg)}</small></span>
            <span className="tr-px"><b className="num">{k ? usd(Math.abs(p.qty) * k.px) : "No price"}</b>{pl !== null && <small className={`num ${pl >= 0 ? "tr-up" : "tr-down"}`}>{gain(pl)} ({change((pl / (Math.abs(p.qty) * p.avg)) * 100)})</small>}</span></motion.button>); })}
        {tab === "ord" && acc.orders.map((o) => <motion.div layout key={o.id} className="tr-row" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }}>
          <span className="tr-id"><b>{o.side === "buy" ? "Buy" : "Sell"} {short(o.sym)}</b><small>{o.type === "market" ? `${qty(o.qty)}, fills at the open` : `${qty(o.qty)}, ${o.type} at ${money(o.at!)}`}</small></span>
          <button className="tr-add" onClick={() => { play("tap"); buzz(8); cancel(o.id); }}>Cancel</button></motion.div>)}
        {tab === "his" && acc.fills.map((x) => <motion.div layout key={x.id + x.when} className={`tr-row ${x.dead ? "dead" : ""}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <span className="tr-id"><b>{x.side === "buy" ? "Bought" : "Sold"} {short(x.sym)}</b><small className="num">{qty(x.qty)} at {money(x.px)}</small><small>{when(x.when)}</small>{x.note && <small>{x.note}</small>}</span>
          <span className="tr-px">{x.gain !== undefined ? <b className={`num ${x.gain >= 0 ? "tr-up" : "tr-down"}`}>{gain(x.gain)}</b> : <b className="num">{usd(x.qty * x.px)}</b>}</span></motion.div>)}
      </AnimatePresence></div>
      {tab === "pos" && !pos.length && <p className="tr-tip">No positions yet. Bitcoin trades all day and night, so it's a good first order.</p>}
      {tab === "ord" && !acc.orders.length && <p className="tr-tip">No orders waiting. Limit and stop orders sit here until a real price reaches them.</p>}
      {tab === "his" && !acc.fills.length && <p className="tr-tip">Every fill lands here with its price and profit.</p>}
    </section>
  );
}

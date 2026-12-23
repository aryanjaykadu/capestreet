import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import type { Hue } from "../data/course";
import { play, buzz } from "../lib/juice";
import { Btn, Chips, Count, Segments, pop } from "../components/ui";
import { startSkill } from "../games/cases/next";
import { getHistory, type PriceBar } from "./feed";
import { buyingPower, dayGain, exposure, isDay, symOf, winRate, type Account, type Fill, type Marks } from "./engine";
import { brief, cash, change, currency, gain, money, qty, tone, when } from "./format";
import { isIndia, listing, short, unitOf } from "./symbols";
import { useAccount, useFeed, useTrade } from "./store";
import { Empty, Flash, Mono, openStock, useDesk } from "./parts";
import { checkUp, report, split, toCsv, type Cut } from "./review";

export function Portfolio() {
  const { acc, cur, marks, value } = useAccount(), [tab, setTab] = useState<"hold" | "orders" | "report">("hold"), prev = useRef(acc?.orders.length ?? 0);
  useEffect(() => { const n = acc?.orders.length ?? 0; if (n > prev.current && tab === "report") setTab("orders"); prev.current = n; }, [acc?.orders.length]);
  if (!acc) return null;
  const waiting = acc.orders.length + (acc.plans?.length ?? 0);
  return (
    <div className="page tr-page">
      <Worth acc={acc} cur={cur} marks={marks} value={value} />
      <Segments value={tab} onChange={setTab} label="Portfolio" options={[{ id: "hold", label: "Holdings" }, { id: "orders", label: `Orders${waiting ? ` (${waiting})` : ""}` }, { id: "report", label: "Report" }]} />
      <motion.div key={tab} className="page" style={{ padding: 0 }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={pop}>
        {tab === "hold" ? <><Holdings acc={acc} cur={cur} marks={marks} /><Mix acc={acc} marks={marks} value={value} cur={cur} /></> : tab === "orders" ? <Orders acc={acc} cur={cur} /> : <Results acc={acc} cur={cur} marks={marks} />}
      </motion.div>
    </div>);
}

/** Today's gain over every holding, in the account's money. */
export function useToday(acc: Account, marks: Marks) {
  return useMemo(() => { const { quotes } = useFeed.getState(); return Object.keys(acc.pos).reduce((n, k) => { const s = symOf(k), q = quotes[s], m = marks[s]; if (!q || !m) return n; const r = m.px / q.price; return n + dayGain(acc, k, m.px, q.prevClose * r, q.start ?? new Date().setHours(0, 0, 0, 0)); }, 0); }, [acc, marks]);
}

function Worth({ acc, cur, marks, value }: { acc: Account; cur: string; marks: Marks; value: number }) {
  const total = value - acc.start, today = useToday(acc, marks), held = Object.keys(acc.pos), paper = held.reduce((n, k) => { const m = marks[symOf(k)]; return m ? n + acc.pos[k].qty * (m.px - acc.pos[k].avg) : n; }, 0), blind = [...new Set(held.map(symOf))].filter((s) => !marks[s]), c = currency(cur);
  return (
    <section className="tr-worth">
      <small>{acc.name} is worth</small>
      <strong><Count key={acc.id} to={value} from={value} pre={c.sign} locale={c.loc} digits={cur === "JPY" || cur === "KRW" ? 0 : 2} time={0.4} /></strong>
      <div className="tr-two"><span><small>Today</small><b className="num">{gain(today, cur)}</b></span><span><small>Since you started</small><b className="num">{gain(total, cur)} ({change((total / acc.start) * 100)})</b></span></div>
      <Growth acc={acc} cur={cur} value={value} />
      {blind.length > 0 && <p>Waiting for a real price on {blind.map(short).join(", ")}. Shown at cost until then.</p>}
      <div className="tr-four"><Fact label="Invested">{brief(exposure(acc, marks), cur)}</Fact><Fact label="Free cash">{brief(buyingPower(acc, marks), cur)}</Fact><Fact label="Profit on paper">{gain(paper, cur)}</Fact><Fact label="Profit banked">{gain(acc.realised, cur)}</Fact></div>
    </section>);
}
const Fact = ({ label, children }: { label: string; children: ReactNode }) => <div><small>{label}</small><b className="num">{children}</b></div>;

/** The fund against the same money left in an index the whole time. */
function Growth({ acc, cur, value }: { acc: Account; cur: string; value: number }) {
  const idx = cur === "INR" ? "^NSEI" : "^GSPC", name = cur === "INR" ? "Nifty 50" : "S&P 500", t0 = acc.curve[0][0], age = (Date.now() - t0) / 86_400_000, range = age < 4 ? "5d" : age < 28 ? "1mo" : age < 180 ? "6mo" : age < 360 ? "1y" : "5y";
  const [bars, setBars] = useState<PriceBar[]>([]), [at, setAt] = useState<number | null>(null), svg = useRef<SVGSVGElement>(null);
  useEffect(() => { let dead = false; void getHistory(idx, range).then((b) => { if (!dead) setBars(b); }); return () => { dead = true; }; }, [idx, range]);
  const now = Math.max(Date.now(), t0 + 60_000), pts = useMemo(() => [...acc.curve, [now, value] as [number, number]], [acc.curve, value]);
  const bench = useMemo(() => { const start = [...bars].reverse().find((b) => b.t * 1000 <= t0) ?? bars[0]; return start ? [[t0, acc.start] as [number, number], ...bars.filter((b) => b.t * 1000 > t0).map((b) => [b.t * 1000, (acc.start * b.c) / start.c] as [number, number])] : []; }, [bars, t0, acc.start]);
  if (pts.length < 3 && bench.length < 2) return <p>Your fund's chart starts drawing with your first trade.</p>;
  const W = 600, H = 170, all = [...pts, ...bench].map((p) => p[1]), lo = Math.min(...all), hi = Math.max(...all), pad = Math.max((hi - lo) * 0.12, acc.start * 0.0004), x = (t: number) => ((t - t0) / (now - t0)) * W, y = (v: number) => H - ((v - lo + pad) / (hi - lo + 2 * pad)) * H;
  const path = (p: [number, number][]) => p.map(([t, v], i) => `${i ? "L" : "M"}${x(t).toFixed(1)} ${y(v).toFixed(1)}`).join(""), near = (p: [number, number][], t: number) => [...p].reverse().find((q) => q[0] <= t) ?? p[0];
  const move = (e: PointerEvent) => { const r = svg.current!.getBoundingClientRect(); setAt(t0 + Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (now - t0)); }, t = at ?? now, mine = near(pts, t), them = bench.length ? near(bench, t) : null, pc = (v: number) => change((v / acc.start - 1) * 100);
  return (
    <figure className="tr-growth">
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`Your fund ${pc(value)}${them ? `, the ${name} ${pc(them[1])}` : ""}`} onPointerDown={move} onPointerMove={move} onPointerLeave={() => setAt(null)}>
        <path d={`M0 ${y(acc.start)}H${W}`} className="base" />{bench.length > 1 && <path d={path(bench)} className="them" />}<path d={path(pts)} className="mine" />{at !== null && <path d={`M${x(t)} 0V${H}`} className="scrub" />}</svg>
      <figcaption><span><i className="mine" />You <b className="num">{pc(mine[1])}</b></span>{them && <span><i className="them" />{name} <b className="num">{pc(them[1])}</b></span>}<small>{at === null ? `Since ${new Date(t0).toLocaleDateString([], { day: "numeric", month: "short" })}` : when(t)}</small></figcaption>
    </figure>);
}

const SORTS = [{ id: "size", label: "Biggest" }, { id: "today", label: "Today" }, { id: "gain", label: "Profit" }, { id: "name", label: "A to Z" }] as const;
function Holdings({ acc, cur, marks }: { acc: Account; cur: string; marks: Marks }) {
  const [by, setBy] = useState<(typeof SORTS)[number]["id"]>("size"), quotes = useFeed.getState().quotes;
  const rows = Object.entries(acc.pos).map(([k, p]) => { const s = symOf(k), m = marks[s], q = quotes[s], px = m?.px ?? p.avg; return { k, s, p, m, q, v: Math.abs(p.qty) * px, pl: p.qty * (px - p.avg), day: q?.changePct ?? 0 }; });
  rows.sort((a, b) => (by === "size" ? b.v - a.v : by === "gain" ? b.pl - a.pl : by === "today" ? b.day - a.day : short(a.s).localeCompare(short(b.s))));
  if (!rows.length) return <Empty title="Nothing here yet"><>Your holdings show up here with live prices. <button className="tr-link" onClick={() => useDesk.setState({ room: "markets" })}>Browse the markets</button></></Empty>;
  return (
    <section className="card tr-list">
      <h2>{rows.length} {rows.length === 1 ? "holding" : "holdings"}</h2>
      {rows.length > 2 && <Chips roll value={by} onChange={setBy} label="Sort by" options={[...SORTS]} />}
      <div className="tr-rows">{rows.map(({ k, s, p, m, q, v, pl }) => <motion.div layout key={k} className="tr-row"><button className="tr-hit ripple" onClick={() => openStock(s)}>
        <Mono s={s} /><span className="tr-id"><b>{listing(s)?.n ?? q?.name ?? short(s)}</b><small className="num">{p.qty < 0 && <em className="short">Short</em>}{isDay(k) && <em>Today only</em>}{qty(Math.abs(p.qty))} {unitOf(s, Math.abs(p.qty))} at {money(p.avg, cur)}</small></span>
        <span className="tr-px"><b className="num">{m ? <Flash v={m.px}>{cash(v, cur, v >= 1e5 ? 0 : 2)}</Flash> : "No price"}</b>{m && <small className={`num ${tone(pl)}`}>{gain(pl, cur)}</small>}{m && <small className={`num ${tone(pl)}`}>{change((pl / (Math.abs(p.qty) * p.avg)) * 100)}</small>}</span></button></motion.div>)}</div>
    </section>);
}

const HUES: Hue[] = ["blue", "butter", "magenta", "mint", "lilac"];
const paint = (id: string, i: number) => (id === "cash" ? "var(--well)" : id === "rest" ? "var(--mute)" : `var(--${HUES[i]}-h)`);
function Mix({ acc, marks, value, cur }: { acc: Account; marks: Marks; value: number; cur: string }) {
  const [by, setBy] = useState<Cut>("sector"), parts = split(acc, marks, by), sum = parts.reduce((n, p) => n + p.v, 0) || 1, [on, setOn] = useState<string | null>(null);
  if (!Object.keys(acc.pos).length) return null;
  const R = 70, C = 2 * Math.PI * R, sel = parts.find((p) => p.id === on) ?? parts[0]; let run = 0;
  return (
    <section className="card tr-list">
      <h2>Where your money is</h2>
      <Segments value={by} onChange={(v) => { setBy(v); setOn(null); }} label="Split by" options={[{ id: "sector", label: "Sector" }, { id: "holding", label: "Holding" }, { id: "region", label: "Country" }]} />
      <div className="tr-mix"><svg viewBox="0 0 180 180" role="img" aria-label={parts.map((p) => `${p.label} ${Math.round((100 * p.v) / sum)}%`).join(", ")}>
        {parts.map((p, i) => { const len = (p.v / sum) * C, off = run; run += len; return <motion.circle key={`${by}${p.id}`} cx="90" cy="90" r={R} fill="none" stroke={paint(p.id, i)} strokeWidth={sel?.id === p.id ? 32 : 24} initial={{ strokeDasharray: `0 ${C}` }} animate={{ strokeDasharray: `${Math.max(1, len - (parts.length > 1 ? 3 : 0))} ${C}` }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} strokeDashoffset={-off} transform="rotate(-90 90 90)" onPointerEnter={() => setOn(p.id)} onClick={() => setOn(p.id)} style={{ cursor: "pointer", transition: "stroke-width var(--fast)" }} />; })}
        <text x="90" y="90" className="num" textAnchor="middle">{Math.round((100 * (sel?.v ?? 0)) / sum)}%</text><text x="90" y="108" textAnchor="middle" className="s">{sel && sel.label.length > 15 ? `${sel.label.slice(0, 14)}…` : sel?.label}</text></svg>
        <ul>{parts.map((p, i) => <li key={p.id}><button aria-pressed={sel?.id === p.id} onClick={() => { play("tick"); buzz(4); setOn(p.id); }}><i style={{ background: paint(p.id, i) }} /><span>{p.label}</span><b className="num">{brief(p.v, cur)}</b></button></li>)}</ul></div>
      {value < sum * 0.98 && <p className="tr-src">Shorts count at their full size, because that's what's at risk.</p>}
    </section>);
}

/* ---------- Orders and history ---------- */
function Orders({ acc, cur }: { acc: Account; cur: string }) {
  const { cancel, unplan } = useTrade(), quotes = useFeed((f) => f.quotes), [n, setN] = useState(15), [show, setShow] = useState<"all" | "sold" | "div">("all"), list = acc.fills.filter((f) => show === "all" || (show === "div" ? f.paid !== undefined : f.gain !== undefined));
  const save = () => { const a = document.createElement("a"), url = URL.createObjectURL(new Blob(["\ufeff" + toCsv(acc)], { type: "text/csv" })); a.href = url; a.download = `cape-street-${acc.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000); play("coin"); };
  return <>
    <section className="card tr-list"><h2>Waiting to fill</h2>{acc.orders.length ? <div className="tr-rows">{acc.orders.map((o) => { const q = quotes[o.sym]; return <div key={o.id} className="tr-row"><button className="tr-hit ripple" onClick={() => openStock(o.sym)}><Mono s={o.sym} /><span className="tr-id"><b>{o.pair ? (o.type === "limit" ? "Target for" : "Stop for") : o.side === "buy" ? "Buy" : "Sell"} {short(o.sym)}</b><small className="num">{qty(o.qty)} {o.type === "market" ? "when the market opens" : `at ${money(o.at!, o.local && q ? q.currency : cur)}`}</small>{q && o.type !== "market" && <small className="num">Now {money(q.price, q.currency)}</small>}</span></button><button className="tr-add" onClick={() => { play("tap"); buzz(8); cancel(o.id); }}>Cancel</button></div>; })}</div> : <p className="muted">Limit, stop and target orders wait here until a real price reaches them.</p>}</section>
    {(acc.plans?.length ?? 0) > 0 && <section className="card tr-list"><h2>Regular buys</h2><div className="tr-rows">{acc.plans!.map((p) => <div key={p.id} className="tr-row"><button className="tr-hit ripple" onClick={() => openStock(p.sym)}><Mono s={p.sym} /><span className="tr-id"><b>{cash(p.amount, cur, 0)} every {p.every}</b><small>{short(p.sym)}, next {new Date(p.next).toLocaleDateString([], { day: "numeric", month: "short" })}, {p.made} done</small></span></button><button className="tr-add" onClick={() => { play("tap"); unplan(p.id); }}>Stop</button></div>)}</div></section>}
    <section className="card tr-list"><div className="tr-head"><h2>History</h2>{acc.fills.length > 0 && <Btn small tone="ghost" onClick={save}>Save as CSV</Btn>}</div>
      {acc.fills.length > 5 && <Chips value={show} onChange={setShow} label="Show" options={[{ id: "all", label: "Everything" }, { id: "sold", label: "Closed trades" }, { id: "div", label: "Dividends" }]} />}
      {list.length ? <div className="tr-rows">{list.slice(0, n).map((f) => <Past key={f.id + f.when} f={f} cur={cur} />)}</div> : <p className="muted">{acc.fills.length ? "None yet." : "Every trade lands here with its price, charges and profit."}</p>}
      {list.length > n && <Btn full tone="white" onClick={() => setN(n + 40)}>Show more</Btn>}</section></>;
}
const Past = ({ f, cur }: { f: Fill; cur: string }) => <div className={`tr-row ${f.dead ? "dead" : ""}`}><button className="tr-hit ripple" onClick={() => openStock(f.sym)}><span className="tr-id"><b>{f.paid !== undefined ? "Dividend from" : f.dead ? "Note on" : f.side === "buy" ? "Bought" : "Sold"} {short(f.sym)}</b>{!!f.qty && f.paid === undefined && <small className="num">{qty(f.qty)} at {money(f.px, cur)}{f.day ? ", same day" : ""}</small>}<small>{when(f.when)}{f.note ? `. ${f.note}` : ""}</small></span><span className="tr-px">{f.paid !== undefined ? <b className={`num ${tone(f.paid)}`}>{gain(f.paid, cur)}</b> : f.dead ? null : f.gain !== undefined ? <b className={`num ${tone(f.gain)}`}>{gain(f.gain, cur)}</b> : <b className="num">{cash(f.qty * f.px, cur)}</b>}{!!f.fee && <small className="num">{cash(f.fee, cur)} charges</small>}</span></button></div>;

/* ---------- Report ---------- */
function Results({ acc, cur, marks }: { acc: Account; cur: string; marks: Marks }) {
  const now = Date.now(), r = report(acc, marks, now), checks = checkUp(acc, marks, now), rate = winRate(acc);
  const y0 = (() => { const d = new Date(now); return new Date(d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1, 3, 1).getTime(); })(), taxed = acc.fills.filter((f) => isIndia(f.sym) && f.gain !== undefined && !f.day && f.when >= y0).reduce((n, f) => n + f.gain!, 0);
  if (!r.trades) return <Empty title="Your report starts with your first trade">It covers your win rate, your best and worst trades, what charges cost you, and a check-up on how you've spread your money.</Empty>;
  return <>
    {checks.length > 0 && <section className="card tr-list"><h2>Check-up</h2><div className="tr-checks">{checks.map((c) => <div key={c.title} className={c.ok ? "ok" : "no"}><i aria-hidden="true">{c.ok ? <svg viewBox="0 0 24 24" width="20" height="20"><path d="m5 12.500 4.500 4.500L19 7.500" /></svg> : <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 6v7m0 4.500v.1" /></svg>}</i><span><b>{c.title}</b><p>{c.line}</p>{!c.ok && <Btn small tone="ghost" onClick={() => startSkill(c.skills)}>Learn to fix it</Btn>}</span></div>)}</div></section>}
    <section className="card tr-list"><h2>Your record</h2>
      <div className="tr-four"><Fact label="Win rate">{rate === null ? "No closed trades" : `${Math.round(rate * 100)}%`}</Fact><Fact label="Trades">{r.trades}</Fact>
        {r.closed > 0 && <><Fact label="Average win">{r.avgWin ? <span className="tr-up">{gain(r.avgWin, cur)}</span> : "None yet"}</Fact><Fact label="Average loss">{r.avgLoss ? <span className="tr-down">{gain(r.avgLoss, cur)}</span> : "None yet"}</Fact></>}
        {r.best && <Fact label="Best trade">{short(r.best.sym)} <span className={tone(r.best.gain)}>{gain(r.best.gain, cur)}</span></Fact>}{r.worst && r.closed > 1 && <Fact label="Worst trade">{short(r.worst.sym)} <span className={tone(r.worst.gain)}>{gain(r.worst.gain, cur)}</span></Fact>}
        <Fact label="Deepest fall">{(r.deepest * 100).toFixed(1)}%</Fact><Fact label="Yearly return">{r.yearly === null ? `In ${Math.max(1, Math.ceil(30 - r.days))} days` : change(r.yearly * 100)}</Fact></div>
      {rate !== null && r.closed < 20 && <p className="tr-src">{r.closed} closed {r.closed === 1 ? "trade is" : "trades are"} too few to tell skill from luck. Twenty or more starts to mean something.</p>}</section>
    <section className="card tr-list"><h2>What it cost you</h2>
      <div className="tr-four"><Fact label="Charges paid">{acc.fees ? cash(acc.charged ?? 0, cur) : "Switched off"}</Fact><Fact label="Dividends received">{cash(acc.dividends ?? 0, cur)}</Fact>{taxed > 0 && <Fact label="Tax you'd owe in India">{cash(taxed * 0.208, cur)}</Fact>}</div>
      {taxed > 0 && <p className="tr-src">20% plus 4% cess on shares sold within a year, counted since April. Keep them longer than a year and it drops to 12.5%, with the first ₹1.25 lakh free. An estimate, not tax advice.</p>}</section></>;
}

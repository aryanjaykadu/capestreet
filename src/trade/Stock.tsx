import { NewsFor } from "../live/Live";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { growth } from "../components/Fly";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { play } from "../lib/juice";
import { Slider } from "../m3/Slider";
import { Btn, IconBtn, Sheet } from "../components/ui";
import { Back } from "../components/Icons";
import { startSkill } from "../games/cases/next";
import { Chart } from "./Chart";
import { charges } from "./fees";
import { convert, dayGain, isDay, keyOf, type Side } from "./engine";
import { brief, cash, change, freshness, gain, minor, money, qty, tone } from "./format";
import { LISTINGS, isFx, isGoods, isIndia, listing, regionOf, sectorOf, short, tradable, unitOf } from "./symbols";
import { useAccount, useFeed, useLiveFeed, useTrade } from "./store";
import { partedOf } from "./glance";
import { Quick } from "./Quick";
import { useShelf } from "./shelf";
import { Badge, Flash, Mono, Row, StarBtn, useDesk } from "./parts";

export function StockLayer() {
  const s = useDesk((d) => d.stock);
  return createPortal(<AnimatePresence>{s && <Stock key={s} s={s} />}</AnimatePresence>, document.body);
}
const close = () => { play("tap"); useDesk.setState({ stock: "" }); };

function Stock({ s }: { s: string }) {
  const [grow] = useState(growth);
  const { acc, cur, marks } = useAccount(), q = useFeed((f) => f.quotes[s]), missing = useFeed((f) => f.missing.includes(s)), per = useFeed((f) => f.perUsd), stream = useFeed((f) => f.stream);
  const it = listing(s), peers = useMemo(() => (it?.g ? LISTINGS.filter((l) => l.k === it.k && l.g === it.g && l.s !== s).slice(0, 5) : []), [s]);
  useLiveFeed([s, ...peers.map((p) => p.s)]);
  const [bell, setBell] = useState(false), alerts = useTrade((t) => t.alerts).filter((a) => a.sym === s), orders = acc?.orders.filter((o) => o.sym === s) ?? [], plans = acc?.plans?.filter((p) => p.sym === s) ?? [], cancel = useTrade((t) => t.cancel), unplan = useTrade((t) => t.unplan);
  useEffect(() => { document.body.classList.add("locked"); const k = (e: KeyboardEvent) => { const d = useDesk.getState(); if (e.key === "Escape" && !d.ticket && !d.plan && !d.find && !bell && !useShelf.getState().compare) close(); }; addEventListener("keydown", k); return () => { removeEventListener("keydown", k); document.body.classList.remove("locked"); }; }, [bell]);
  const name = it?.n ?? q?.name ?? short(s), index = s.startsWith("^"), rate = q ? convert(1, q.currency, cur, per) : null, mine = [keyOf({ sym: s }), keyOf({ sym: s, day: true })].filter((k) => acc?.pos[k]);
  const lines = useMemo(() => [...(rate ? mine.map((k) => ({ price: acc!.pos[k].avg / rate, label: isDay(k) ? "Same-day cost" : "Your cost", tone: "avg" as const })) : []), ...orders.filter((o) => o.at).map((o) => ({ price: o.local ? o.at! : o.at! / (rate ?? 1), label: o.pair ? (o.type === "limit" ? "Target" : "Stop") : `${o.side === "buy" ? "Buy" : "Sell"} ${o.type}`, tone: o.side }))], [acc?.pos, acc?.orders, s, rate && +rate.toPrecision(3)]);
  const trade = (side: Side) => useDesk.setState({ ticket: { sym: s, side } }), move = q ? q.price - q.prevClose : 0, buyFee = q && acc?.fees ? charges(s, "buy", 1e5, false, minor(q.currency)[0] !== cur) : [];
  // After a spin-off, the past year's high belongs to a bigger company.
  const torn = (partedOf(s)?.at ?? 0) * 1000 > Date.now() - 366 * 86_400_000;
  const short_ = mine.length > 0 && mine.every((k) => acc!.pos[k].qty < 0);
  return (
    <motion.div className="tr-stock" role="dialog" aria-modal="true" aria-label={name} {...grow}>
      <header><IconBtn label="Back" tone="standard" onClick={close}><Back size={24} /></IconBtn><b>{short(s)}</b>{q && <IconBtn label="Set a price alert" tone="standard" pressed={alerts.length > 0} onClick={() => setBell(true)}><Bell on={alerts.length > 0} /></IconBtn>}<StarBtn s={s} /></header>
      <main><div className="tr-cols">
        <div className="tr-col">
          <div className="tr-title"><Mono s={s} size={60} /><div><h1>{name}</h1><p>{sectorOf(s) === "Other" ? regionOf(s) : sectorOf(s)}{q?.exchange ? `, ${q.exchange}` : ""}</p></div></div>
          {q ? <div className="tr-quote"><strong className="num"><Flash v={q.price}>{money(q.price, q.currency, index)}</Flash></strong>{q.split ? <b className="tr-dim">Split today</b> : <b className={`num ${tone(move)}`}>{`${move < 0 ? "−" : "+"}${money(Math.abs(move), q.currency, true)}`} ({change(q.changePct)})</b>}<Badge q={q} />{q.split && <p className="tr-split">{q.split > 1 ? `Every share became ${+q.split.toFixed(2)} today, so each one costs less. Nobody got richer or poorer, and there's no fair change to show until tomorrow.` : "Shares were merged today, so each one costs more. There's no fair change to show until tomorrow."}</p>}</div> : <p className="tr-dim">{missing ? "No price came back from the source" : "Fetching a real price"}</p>}
          <Chart quote={q} symbol={s} lines={lines} />
          {q && <p className="tr-src">{freshness(q, stream).detail}. {q.live ? "Change is over 24 hours." : "Change is since the last close."}</p>}
        </div>
        <div className="tr-col">
          {acc && mine.map((k) => { const p = acc.pos[k], m = marks[s], pl = m ? p.qty * (m.px - p.avg) : null, today = q && rate ? dayGain(acc, k, q.price * rate, q.prevClose * rate, q.start ?? new Date().setHours(0, 0, 0, 0)) : null; return (
            <section key={k} className="tr-mine"><h2>{p.qty < 0 ? "You're short" : "You hold"} {qty(Math.abs(p.qty))} {unitOf(s, Math.abs(p.qty))}{isDay(k) ? ", for today" : ""}</h2>
              <div className="tr-four"><Fact label="Worth">{m ? cash(Math.abs(p.qty) * m.px, cur, 0) : "No price"}</Fact><Fact label="Average cost">{money(p.avg, cur)}</Fact><Fact label="Profit">{pl === null ? "No price" : <span className={tone(pl)}>{gain(pl, cur)}</span>}</Fact><Fact label="Today">{today === null ? "No price" : <span className={tone(today)}>{gain(today, cur)}</span>}</Fact></div></section>); })}
          {(orders.length > 0 || plans.length > 0) && <section className="card tr-list"><h2>Waiting</h2><div className="tr-rows">
            {orders.map((o) => <div key={o.id} className="tr-row"><span className="tr-id"><b>{o.pair ? (o.type === "limit" ? "Target" : "Stop") : `${o.side === "buy" ? "Buy" : "Sell"} ${qty(o.qty)}`}</b><small>{o.type === "market" ? "Fills when the market opens" : `${o.pair ? `${o.side === "sell" ? "Sells" : "Buys"} ${qty(o.qty)} at` : `${o.type === "limit" ? "Limit" : "Stop"} at`} ${money(o.at!, o.local && q ? q.currency : cur)}`}</small></span><button className="tr-add" onClick={() => { play("tap"); cancel(o.id); }}>Cancel</button></div>)}
            {plans.map((p) => <div key={p.id} className="tr-row"><span className="tr-id"><b>{cash(p.amount, cur, 0)} every {p.every}</b><small>Next on {new Date(p.next).toLocaleDateString([], { day: "numeric", month: "long" })}. {p.made} so far</small></span><button className="tr-add" onClick={() => { play("tap"); unplan(p.id); }}>Stop</button></div>)}</div></section>}
          <Quick s={s} name={name} q={q} peers={peers.map((p) => p.s)} />
          {q && (q.lo || q.ylo) && <section className="card tr-ranges2">{q.lo && q.hi ? <Range label={q.live ? "Last 24 hours" : "Today"} lo={q.lo} hi={q.hi} at={q.price} cur={q.currency} index={index} /> : null}{q.ylo && q.yhi && !torn ? <Range label="Past year" lo={q.ylo} hi={q.yhi} at={q.price} cur={q.currency} index={index} /> : null}</section>}
          {q && <section className="card"><div className="tr-four"><Fact label={q.live ? "24 hours ago" : "Last close"}>{money(q.prevClose, q.currency, index)}</Fact>{q.vol ? <><Fact label={`${q.live ? "Coins" : "Shares"} traded`}>{brief(q.vol, q.currency, false)}</Fact>{!index && <Fact label="Money traded">{brief(q.price * q.vol, q.currency)}</Fact>}</> : null}{minor(q.currency)[0] !== cur && rate && !index ? <Fact label={`In ${cur}`}>{money(q.price * rate, cur)}</Fact> : null}{q.yhi && !index && !torn ? <Fact label="Below its high">{Math.max(0, (1 - q.price / q.yhi) * 100).toFixed(1)}%</Fact> : null}</div></section>}
          {tradable(s) && !isFx(s) && !isGoods(s) && <section className="tr-sip"><div><h2>Buy a little, often</h2><p>Put in the same amount every week or month, whatever the price is doing.</p></div><Btn small tone="blue" onClick={() => useDesk.setState({ plan: s })}>Set it up</Btn></section>}
          <NewsFor s={s} />
          <Explain s={s} fees={buyFee.length > 0} />
          {peers.length > 0 && <section className="card tr-list"><h2>{it?.k === "ETF" ? `More funds from ${it.g === "US" ? "the US" : it.g}` : `More in ${it?.g?.toLowerCase().replace(/^us$/, "US").replace(/^uk$/, "the UK").replace(/^asia$/, "Asia").replace(/^europe$/, "Europe")}`}</h2><div className="tr-rows">{peers.map((p) => <Row key={p.s} s={p.s} l={p} />)}</div></section>}
        </div>
      </div></main>
      {tradable(s) && <footer><div>{acc ? <><Btn full big tone="bad" disabled={!q} onClick={() => trade("sell")}>{mine.some((k) => acc.pos[k].qty > 0) ? "Sell" : "Short"}</Btn><Btn full big tone="good" disabled={!q} onClick={() => trade("buy")}>{short_ ? "Buy back" : "Buy"}</Btn></> : <Btn full big onClick={() => useDesk.setState({ stock: "", accounts: true })}>Open an account to trade</Btn>}</div></footer>}
      {q && <AlertSheet open={bell} s={s} price={q.price} cur={q.currency} onClose={() => setBell(false)} />}
    </motion.div>);
}
const Fact = ({ label, children }: { label: string; children: ReactNode }) => <div><small>{label}</small><b className="num">{children}</b></div>;
const Bell = ({ on }: { on: boolean }) => <svg width="24" height="24" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7ZM10 20.500h4" /></svg>;
function Range({ label, lo, hi, at, cur, index }: { label: string; lo: number; hi: number; at: number; cur: string; index: boolean }) {
  const p = Math.max(0, Math.min(1, (at - lo) / (hi - lo || 1)));
  return <div className="tr-range"><b>{label}</b><div role="img" aria-label={`${Math.round(p * 100)}% of the way from low to high`}><i style={{ width: `${p * 100}%` }} /><em style={{ left: `${p * 100}%` }} /></div><span className="num"><small>{money(lo, cur, index)}</small><small>{money(hi, cur, index)}</small></span></div>;
}

/** One useful idea for the kind of thing on screen, with a lesson behind it. */
function Explain({ s, fees }: { s: string; fees: boolean }) {
  const k = listing(s)?.k, x: [string, string, string[]] = s.startsWith("^") ? ["An index is a score", "It averages many companies, so nobody can buy it directly. A fund that copies it is the way in, like NIFTYBEES or SPY.", ["money.index"]]
    : k === "Crypto" ? ["Coins have no earnings", "Nothing pays you for holding one, so its price rests on what the next buyer will pay. That's why the swings are so big.", ["risk.bitcoin", "risk.crypto"]]
    : isFx(s) ? ["Two prices in one", "A currency only has a price in another currency. When the rupee weakens, one dollar costs more of them.", ["economy.fx"]]
    : isGoods(s) ? ["This follows a futures price", "Real buyers trade contracts that expire. Here you hold the thing itself, so there's no expiry to worry about.", ["economy.commod"]]
    : k === "ETF" ? ["One buy, many holdings", "A fund spreads your money for you. The fee comes out of its price a little every day, so you never see a bill.", ["money.index", "money.fees"]]
    : isIndia(s) && fees ? ["Small trades pay more", "Selling costs a flat ₹15.34 on top of tax. On a ₹1,000 trade that's 1.5% gone. On ₹1 lakh it hardly shows.", ["money.fees", "risk.exec"]]
    : ["Is it cheap or expensive?", "The share price alone can't tell you. Compare it with what the company earns, which is what the P/E ratio does.", ["stocks.pe"]];
  return <section className="tr-learn"><h2>{x[0]}</h2><p>{x[1]}</p><Btn small tone="white" onClick={() => startSkill(x[2])}>Take the lesson</Btn></section>;
}

function AlertSheet({ open, s, price, cur, onClose }: { open: boolean; s: string; price: number; cur: string; onClose: () => void }) {
  const { warn, unwarn, alerts } = useTrade(), [p, setP] = useState(5), at = price * (1 + p / 100), mine = alerts.filter((a) => a.sym === s);
  return <Sheet open={open} onClose={onClose} title={`Tell me when ${short(s)} hits`}><div className="tr-ticket">
    <p className={`tr-big num ${p > 0 ? "tr-up" : "tr-down"}`}>{money(at, cur, s.startsWith("^"))}</p>
    <Slider size="m" centered aria-label="Alert price" value={p} min={-25} max={25} step={0.5} color={p >= 0 ? "var(--up-fill)" : "var(--down-fill)"} onChange={(_, v) => setP(v)} getAriaValueText={(v) => `${v > 0 ? "+" : ""}${v}%`} />
    <Btn full big disabled={!p} onClick={() => { warn(s, +at.toPrecision(6), p > 0); play("on"); onClose(); }}>Set the alert</Btn>
    {mine.length > 0 && <div className="tr-rows">{mine.map((a) => <div key={a.id} className="tr-row"><span className="tr-id"><b className="num">{a.up ? "Rises to" : "Falls to"} {money(a.at, cur, s.startsWith("^"))}</b></span><button className="tr-add" onClick={() => { play("tap"); unwarn(a.id); }}>Remove</button></div>)}</div>}
    <p className="tr-src">Alerts ring while Cape Street is open.</p></div></Sheet>;
}

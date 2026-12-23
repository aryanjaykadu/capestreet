import { WatchBtn } from "../ads/Ad";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Slider } from "../m3/Slider";
import { PERKS } from "../data/capes";
import { capeOf, dayKey, useGame } from "../store";
import { useNav } from "../nav";
import { buzz, play } from "../lib/juice";
import { Btn, Segments, Sheet, Toggle, glide } from "../components/ui";
import { buyingPower, equity, fillPrice, floorTo, keyOf, maxQty, reduces, signed, tokensLeft, type OrderType, type Side } from "./engine";
import { feeOf, markOf, useAccount, useFeed, useTrade } from "./store";
import { charges, totalOf } from "./fees";
import { cash, freshness, minor, money, qty as fmtQty } from "./format";
import { isIndia, listing, lotOf, short, unitOf } from "./symbols";
import { useDesk } from "./parts";

export function Ticket() {
  const t = useDesk((d) => d.ticket), [last, setLast] = useState(t);
  useEffect(() => { if (t) setLast(t); }, [t]);
  const close = () => useDesk.setState({ ticket: null });
  return <Sheet open={!!t} onClose={close} title={last ? listing(last.sym)?.n ?? short(last.sym) : ""}>{last && <Form key={`${last.sym}${last.side}`} sym={last.sym} side={last.side} onClose={close} />}</Sheet>;
}

function Form({ sym, side, onClose }: { sym: string; side: Side; onClose: () => void }) {
  const { acc, cur, marks: own } = useAccount(), q = useFeed((f) => f.quotes[sym]), per = useFeed((f) => f.perUsd), stream = useFeed((f) => f.stream), g = useGame(), place = useTrade((s) => s.place), tokens = useTrade((s) => s.tokens);
  const india = isIndia(sym), lot = lotOf(sym), whole = lot >= 1;
  const held = (d: boolean) => acc?.pos[keyOf({ sym, day: d })]?.qty ?? 0;
  const [dir, setDir] = useState<Side>(side), [day, setDay] = useState(() => (side === "sell" ? !held(false) && india : held(false) === 0 && held(true) < 0));
  const [type, setType] = useState<OrderType>("market"), [text, setText] = useState<string | null>(null), [share, setShare] = useState(10);
  const [at, setAt] = useState(q ? String(+q.price.toPrecision(6)) : ""), [exits, setExits] = useState(false), [win, setWin] = useState(6), [lose, setLose] = useState(3), [error, setError] = useState("");
  const marks = useMemo(() => ({ ...own, [sym]: markOf(q, per, cur) }), [own, q, per, cur, sym]);
  const have = held(day), closing = have !== 0 && Math.sign(have) !== Math.sign(signed(dir, 1));
  useEffect(() => { setText(null); setShare(closing ? 100 : 10); setError(""); }, [dir, day, closing]);
  const k = marks[sym];
  if (!acc) return null;
  if (!q || !k) return <p className="tr-tip">There's no real price for {short(sym)} right now, so orders are off. It comes back as soon as the source answers.</p>;

  const rate = feeOf(acc, { sym, side: dir, day }, 1e5, k) / 1e5, most = floorTo(closing ? Math.abs(have) : maxQty(acc, marks, sym, dir, day, rate), lot);
  const n = text !== null ? Math.min(1e12, +text || 0) : whole && !closing ? Math.min(most, Math.max(1, Math.round((most * share) / 100))) : share === 100 ? most : floorTo((most * share) / 100, lot);
  const toAcc = k.px / q.price, price = type === "limit" && +at > 0 ? +at : fillPrice(dir, q.price), value = n * price * toAcc;
  const list = acc.fees ? charges(sym, dir, n * price, day, minor(q.currency)[0] !== cur) : [], fee = totalOf(list) * toAcc, back = acc.fees ? totalOf(charges(sym, dir === "buy" ? "sell" : "buy", n * price, day, minor(q.currency)[0] !== cur)) * toAcc : 0;
  const local = +at, bad = type !== "market" && !(local > 0), wrongSide = type !== "market" && !bad && (type === "limit") === (dir === "buy" ? local > q.price : local < q.price);
  const up = dir === "buy" ? 1 : -1, base = type === "market" || bad ? q.price : local, target = base * (1 + (up * win) / 100), stop = base * (1 - (up * lose) / 100);
  const order = { sym, side: dir, type, qty: n, local: true, ...(day ? { day } : {}), ...(type !== "market" ? { at: local } : {}), ...(exits && !closing ? { target, stop } : {}) };
  const free = reduces(acc, order), each = PERKS[capeOf(g)].orders, plus = each === Infinity, left = tokensLeft(tokens, dayKey(), each), worth = equity(acc, marks), stake = worth > 0 ? (Math.abs(have + signed(dir, n)) * k.px) / worth : 0;
  const noShort = india && dir === "sell" && !day && !closing, over = n > most * (1 + 1e-9), verb = closing ? (have > 0 ? "Sell" : "Buy back") : dir === "buy" ? "Buy" : "Short";
  const set = (v: number) => { setText(String(Math.max(0, Math.min(most, v)))); setError(""); play("tick"); buzz(4); };
  const send = () => {
    const e = place(order);
    if (e) { setError(e); play("wrong"); buzz([20, 40, 20]); return; }
    if (type !== "market" || !k.open) useNav.getState().open({ toast: type === "market" ? "Queued. It fills on the first real price after the market opens." : "Order placed. It fills when a real price gets there." });
    onClose();
  };
  return (
    <div className="tr-ticket">
      <Segments value={dir} onChange={setDir} label="Side" options={[{ id: "buy", label: have < 0 ? "Buy back" : "Buy" }, { id: "sell", label: have > 0 ? "Sell" : "Short" }]} />
      {india && <Segments value={day ? "day" : "hold"} onChange={(v) => setDay(v === "day")} label="How long" options={[{ id: "hold", label: "Keep it" }, { id: "day", label: "Same day" }]} />}
      {day && <p className="tr-tip">{closing ? "This closes your same-day trade." : "Same-day trades close by themselves at 3:30 pm India time. Taxes are lower, and you're allowed to short."}</p>}
      <div className="tr-amount">
        {whole && <button className="tr-step ripple" aria-label="One fewer" disabled={n <= 0} onClick={() => set(Math.ceil(n) - 1)}>−</button>}
        <label><input inputMode="decimal" aria-label={`Number of ${unitOf(sym)}`} value={text ?? String(+n.toFixed(6))} style={{ width: `${Math.max(2, (text ?? String(+n.toFixed(6))).length) + 0.6}ch` }} onChange={(e) => { setText(e.target.value.replace(whole ? /\D/g : /[^\d.]/g, "").slice(0, 12)); setError(""); }} /><small>{unitOf(sym, n)}</small></label>
        {whole && <button className="tr-step ripple" aria-label="One more" disabled={n >= most} onClick={() => set(Math.floor(n) + 1)}>+</button>}
      </div>
      <p className="tr-value num">{cash(value, cur)}{minor(q.currency)[0] !== cur && <> <span>({money(n * price, q.currency)})</span></>}</p>
      <Slider size="m" aria-label="Order size" value={most ? Math.min(100, text !== null ? (n / most) * 100 : share) : 0} min={0} max={100} stops={false} color={dir === "buy" ? "var(--up-fill)" : "var(--down-fill)"} bubble={(v) => `${Math.round(v)}%`} onChange={(_, v) => { setText(null); setShare(v); setError(""); }} getAriaValueText={(v) => `${Math.round(v)}% of what you can ${closing ? "close" : "trade"}`} />
      <div className="tr-quick">{[10, 25, 50, 100].map((v) => <button key={v} aria-pressed={text === null && share === v} onClick={() => { play("tick"); buzz(5); setText(null); setShare(v); }}>{v === 100 ? "All" : `${v}%`}</button>)}</div>
      <Segments value={type} onChange={(x) => { setType(x); setError(""); }} label="Order type" options={[{ id: "market", label: "Market" }, { id: "limit", label: "Limit" }, { id: "stop", label: "Stop" }]} />
      {type !== "market" && <label className="tr-at"><span>{type === "limit" ? (dir === "buy" ? "Buy at or below" : "Sell at or above") : dir === "buy" ? "Buy once it rises to" : "Sell once it falls to"}</span><input inputMode="decimal" value={at} aria-label="Trigger price" onChange={(e) => { setAt(e.target.value.replace(/[^\d.]/g, "")); setError(""); }} /><small>{q.currency}</small></label>}
      {!closing && <div className="tr-exits"><div className="tr-switch"><span><b>Plan the way out</b><small>Set a target and a stop now. Whichever comes first closes the trade.</small></span><Toggle checked={exits} onChange={setExits} label="Set a target and a stop" /></div>
        <AnimatePresence initial={false}>{exits && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={glide} style={{ overflow: "hidden" }}><div className="tr-plan">
          <div><span>Target <b className="num">{money(target, q.currency)}</b></span><em className="num tr-up">+{cash((value * win) / 100, cur, 0)}</em></div><Slider aria-label="Target" value={win} min={1} max={30} step={0.5} color="var(--up-fill)" onChange={(_, v) => setWin(v)} getAriaValueText={(v) => `${v}% away`} />
          <div><span>Stop <b className="num">{money(stop, q.currency)}</b></span><em className="num tr-down">−{cash((value * lose) / 100, cur, 0)}</em></div><Slider aria-label="Stop" value={lose} min={0.5} max={20} step={0.5} color="var(--down-fill)" onChange={(_, v) => setLose(v)} getAriaValueText={(v) => `${v}% away`} />
          <p>{win / lose >= 1 ? `You risk 1 to make ${(win / lose).toFixed(1)}. Being right ${Math.ceil((100 * lose) / (win + lose))}% of the time breaks even.` : `You risk more than you stand to make. You'd need to be right ${Math.ceil((100 * lose) / (win + lose))}% of the time.`}</p>
        </div></motion.div>}</AnimatePresence></div>}
      <dl className="tr-facts">
        <div><dt>{closing ? "You'll get about" : "Free cash"}</dt><dd className="num">{cash(closing && have > 0 ? value - fee : buyingPower(acc, marks), cur, 0)}</dd></div>
        <div><dt>{short(sym)} after this</dt><dd className="num">{(stake * 100).toFixed(stake > 0.1 || !stake ? 0 : 1)}% of your fund</dd></div>
        {!closing && value > 0 && <div><dt>To get ahead, it must move</dt><dd className="num">{(((fee + back) / value) * 100 + 0.05).toFixed(2)}%</dd></div>}
        {!plus && <div><dt>Orders left today</dt><dd>{free ? "Closing is free" : left}</dd></div>}
      </dl>
      {acc.fees && list.length > 0 && <details className="tr-fees"><summary>Charges <b className="num">{cash(fee, cur)}</b></summary>{list.map((c) => <div key={c.name}><span>{c.name}<small>{c.why}</small></span><b className="num">{cash(c.amount * toAcc, cur)}</b></div>)}</details>}
      {noShort && <p className="tr-tip">You don't hold any {short(sym)}. In India you can only short within one day, so switch to Same day.</p>}
      {!closing && dir === "sell" && !noShort && <p className="tr-tip">Shorting means selling borrowed shares and buying them back later. You profit if the price falls, and losses have no ceiling.</p>}
      {!k.open && <p className="tr-tip">{day && !closing ? "This market is closed. Same-day trades start when it opens." : `This market is closed. Your order waits${type === "market" ? " and fills on the first real price after it opens" : ""}.`}</p>}
      {wrongSide && <p className="tr-tip">That price has already been reached, so this would fill straight away.</p>}
      {over && <p className="tr-tip">{closing ? `You only hold ${fmtQty(Math.abs(have))}.` : `Your free cash covers ${fmtQty(most)} at most.`}</p>}
      {!closing && whole && most < 1 && <p className="tr-tip">One share costs {cash(k.px, cur)}, which is more than your free cash.</p>}
      {error && <p className="tr-error" role="alert">{error}</p>}
      {!plus && !free && left === 0 && <WatchBtn full what="orders" />}
        {!plus && !free && left === 0
        ? <Btn full big tone="blue" onClick={() => { onClose(); useNav.getState().open({ paywall: true }); }}>Get unlimited orders</Btn>
        : <Btn full big tone={dir === "buy" ? "good" : "bad"} disabled={!(n > 0) || bad || over || noShort || (day && !closing && !k.open)} onClick={send}>{type === "market" ? (k.open ? `${verb} ${fmtQty(n)} ${short(sym)}` : `Queue ${verb.toLowerCase()} for the open`) : `Place ${type} order`}</Btn>}
      <p className="tr-src">{freshness(q, stream).detail}. A 0.05% gap between buying and selling is built into the price.</p>
    </div>);
}

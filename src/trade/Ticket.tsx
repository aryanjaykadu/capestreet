import { useEffect, useState } from "react";
import Slider from "@mui/material/Slider";
import { dayKey, isPlus, useGame } from "../store";
import { useNav } from "../nav";
import { buzz, play } from "../lib/juice";
import { Btn, Segments, Sheet, usd } from "../components/ui";
import { equity, fillPrice, maxQty, reduces, signed, tokensLeft, type Account, type OrderType, type Side } from "./engine";
import { marksOf, useFeed, useTrade } from "./store";
import { freshness, money, qty as fmtQty } from "./format";
import { short } from "./symbols";

export function Ticket({ open, side, sym, account, onClose }: { open: boolean; side: Side; sym: string; account: Account; onClose: () => void }) {
  const f = useFeed(), g = useGame(), place = useTrade((s) => s.place), tokens = useTrade((s) => s.tokens);
  const [dir, setDir] = useState<Side>(side);
  const [type, setType] = useState<OrderType>("market");
  const [share, setShare] = useState(25);
  const [at, setAt] = useState("");
  const [error, setError] = useState("");
  const q = f.quotes[sym], marks = marksOf(f), k = marks[sym], held = account.pos[sym]?.qty ?? 0;
  const closing = (d: Side) => held !== 0 && Math.sign(held) !== Math.sign(signed(d, 1));
  useEffect(() => { if (open) { setDir(side); setType("market"); setShare(closing(side) ? 100 : 25); setAt(q ? String(+q.price.toPrecision(6)) : ""); setError(""); } }, [open, side, sym]);

  // Selling something you hold sizes against the holding. Everything else sizes against buying power.
  const exit = closing(dir), most = exit ? Math.abs(held) : maxQty(account, marks, sym, dir), n = most * (share / 100);
  const px = k ? fillPrice(dir, k.px) : 0, value = n * px, perLocal = q && k ? k.px / q.price : 0;
  const local = Number(at), order = { sym, side: dir, type, qty: n, ...(type !== "market" ? { at: local * perLocal } : {}) };
  const free = !!k && reduces(account, order), plus = isPlus(g), left = tokensLeft(tokens, dayKey());
  const worth = equity(account, marks), after = Math.abs(held + signed(dir, n)) * (k?.px ?? 0), stake = worth > 0 ? after / worth : 0;
  const bad = type !== "market" && !(local > 0);
  const wrongSide = type !== "market" && q && !bad && (type === "limit") === (dir === "buy" ? local > q.price : local < q.price);
  const name = exit ? (held > 0 ? "Sell" : "Buy back") : dir === "buy" ? "Buy" : "Short";
  const risk = stake * 10;
  const send = () => {
    const e = place(order);
    if (e) { setError(e); play("wrong"); buzz([20, 40, 20]); return; }
    if (type !== "market" || !k?.open) useNav.getState().open({ toast: type === "market" ? "Queued. It fills on the first real price after the market opens." : "Order placed. It fills when a real price gets there." });
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title={`${name} ${short(sym)}`}>
      <div className="tr-ticket">
        <Segments id="tr-dir" value={dir} onChange={(d) => { setDir(d); setShare(closing(d) ? 100 : 25); setError(""); }} options={[{ id: "buy", label: held < 0 ? "Buy back" : "Buy" }, { id: "sell", label: held > 0 ? "Sell" : "Short" }]} />
        {q && k ? <>
          <div className="tr-size"><strong className="num">{usd(value)}</strong><p className="num">{fmtQty(n)} {short(sym)} at about {money(fillPrice(dir, q.price), q.currency)}</p></div>
          <Slider aria-label="Order size" value={share} min={1} max={100} onChange={(_, v) => { play("tick"); setShare(v as number); setError(""); }} getAriaValueText={(v) => `${v}%`} />
          <div className="tr-quick">{[10, 25, 50, 100].map((v) => <button key={v} aria-pressed={share === v} onClick={() => { play("tick"); buzz(5); setShare(v); }}>{v === 100 ? "All" : `${v}%`}</button>)}</div>
          <Segments id="tr-type" value={type} onChange={(t) => { setType(t); setError(""); }} options={[{ id: "market", label: "Market" }, { id: "limit", label: "Limit" }, { id: "stop", label: "Stop" }]} />
          {type !== "market" && <label className="tr-at"><span>{type === "limit" ? (dir === "buy" ? "Buy at or below" : "Sell at or above") : dir === "buy" ? "Buy once it rises to" : "Sell once it falls to"}</span><input inputMode="decimal" value={at} aria-label="Trigger price" onChange={(e) => { setAt(e.target.value.replace(/[^\d.]/g, "")); setError(""); }} /><small>{q.currency}</small></label>}
          <dl className="tr-facts">
            <div><dt>{short(sym)} after this</dt><dd className="num">{Math.round(stake * 100)}% of your fund</dd></div>
            <div><dt>If it moves 10% against you</dt><dd className="num">{stake < 0.005 ? "No risk left" : `−${usd((worth * risk) / 100)} (${risk.toFixed(1)}%)`}</dd></div>
            <div><dt>Spread, 0.05%</dt><dd className="num">{usd(value * 0.00025)}</dd></div>
            <div><dt>Orders left today</dt><dd>{plus ? "Unlimited" : free ? "Closing is free" : left}</dd></div>
          </dl>
          {!exit && dir === "sell" && <p className="tr-tip">Shorting means selling borrowed shares and buying them back later. You profit if the price falls, and losses have no ceiling.</p>}
          {type === "market" && !k.open && <p className="tr-tip">This market is closed. Your order waits and fills on the first real price after it opens.</p>}
          {wrongSide && <p className="tr-tip">That price has already been reached, so this would fill straight away.</p>}
          {error && <p className="tr-error" role="alert">{error}</p>}
          {!plus && !free && left === 0
            ? <Btn full tone="blue" onClick={() => { onClose(); useNav.getState().open({ paywall: true }); }}>Get unlimited orders</Btn>
            : <Btn full tone={dir === "buy" ? "good" : "accent"} disabled={!(value >= 0.01) || bad} onClick={send}>{type === "market" ? (k.open ? `${name} ${short(sym)}` : `Queue ${name.toLowerCase()} for the open`) : `Place ${type} order`}</Btn>}
          <p className="tr-src">{freshness(q, f.stream).label}. {freshness(q, f.stream).detail}.</p>
        </> : <p className="tr-tip">There's no real price for {short(sym)} right now, so orders are off. It comes back as soon as the source answers.</p>}
      </div>
    </Sheet>
  );
}

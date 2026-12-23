import { useEffect, useState } from "react";
import { WatchBtn } from "../ads/Ad";
import { Slider } from "../m3/Slider";
import { PERKS } from "../data/capes";
import { capeOf, dayKey, useGame } from "../store";
import { useNav } from "../nav";
import { buzz, confetti, play } from "../lib/juice";
import { Bar, Btn, Count, Price, Sheet, Toggle } from "../components/ui";
import { Chip, Lock } from "../components/Icons";
import { LIMITS, PACK, PACK_PRICE, equity, tokensLeft } from "./engine";
import { CURRENCIES, brief, cash, currency, homeCurrency } from "./format";
import { curOf, marksOf, useFeed, useTrade } from "./store";
import { useDesk } from "./parts";

const round = (raw: number) => { const p = 10 ** Math.floor(Math.log10(raw) - 1); return Math.round(raw / (p * 5)) * p * 5; };
export function OpenForm({ onDone }: { onDone?: () => void }) {
  const plus = useGame((g) => capeOf(g) > 1), kid = useGame((g) => g.kid), open = useTrade((s) => s.open), count = useTrade((s) => s.accounts.length), used = useTrade((s) => s.accounts).map(curOf), home = homeCurrency();
  const [cur, setCur] = useState(used.includes(home) ? (home === "USD" ? "INR" : "USD") : home), [fees, setFees] = useState(true), [v, setV] = useState(50), [all, setAll] = useState(false);
  const c = currency(cur), lim = LIMITS[plus ? "plus" : "free"], min = lim.min * c.scale, max = lim.max * c.scale, start = Math.min(max, Math.max(min, round(min * (max / min) ** (v / 100)))), size = start / c.scale;
  const mood = size <= 3000 ? "Every bit counts at this size. Good practice for real life." : size <= 25_000 ? "Close to a real first portfolio." : size <= 100_000 ? "Room to spread across ten or more names." : "Fund manager money. Sizing matters more than picking.";
  const shown = all ? CURRENCIES : [...new Set([home, "INR", "USD", "EUR", "GBP", "AED"])].slice(0, 5).map(currency);
  return (
    <div className="tr-open">
      <div className="tr-curs" role="group" aria-label="Currency">{shown.map((x) => <button key={x.id} aria-pressed={cur === x.id} className="ripple" onClick={() => { play("tick"); buzz(5); setCur(x.id); }}><b>{x.sign.trim().length > 2 ? x.id : x.sign}</b><small>{x.sign.trim().length > 2 ? x.name.split(" ").pop() : x.id}</small></button>)}{!all && <button className="ripple" onClick={() => { play("tick"); setAll(true); }}><b>+{CURRENCIES.length - shown.length}</b><small>More</small></button>}</div>
      <div className="tr-stack"><small>Start with</small><strong><Count key={cur} to={start} from={start} pre={c.sign} locale={c.loc} time={0.3} /></strong><p>{mood}</p></div>
      <Slider size="l" aria-label="Starting cash" value={v} min={0} max={100} stops={false} bubble={false} getAriaValueText={() => cash(start, cur, 0)} onChange={(_, x) => setV(x)} />
      <div className="tr-ends num"><span>{brief(min, cur)}</span><span>{brief(max, cur)}</span></div>
      <div className="tr-switch"><span><b>Real charges and taxes</b><small>Trades cost what they'd cost at a real broker.</small></span><Toggle checked={fees} onChange={setFees} label="Real charges and taxes" /></div>
      <Btn full big onClick={() => { if (open(`${c.name.split(" ").pop()!.replace(/^./, (x) => x.toUpperCase())} account${used.includes(cur) ? ` ${count + 1}` : ""}`, start, cur, fees)) { play("bell"); confetti(0.7); onDone?.(); } }}>Open my account</Btn>
      {!plus && !kid && <p className="tr-src">A Gold Cape starts at up to {brief(LIMITS.plus.max * c.scale, cur)} and gives you six accounts.</p>}
    </div>);
}

/** Every account in one place: switch, open, rename, tune, close, and top up orders. */
export function AccountSheet() {
  const open = useDesk((d) => d.accounts), s = useTrade(), f = useFeed(), g = useGame(), perk = PERKS[capeOf(g)], plus = perk.orders === Infinity, top = capeOf(g) === 3 || g.kid, [view, setView] = useState<"list" | "new" | "wipe">("list"), acc = s.accounts.find((a) => a.id === s.active), left = tokensLeft(s.tokens, dayKey(), perk.orders), room = s.accounts.length < perk.accounts;
  const close = () => useDesk.setState({ accounts: false });
  useEffect(() => { if (open) setView(s.accounts.length ? "list" : "new"); }, [open]);
  return (
    <Sheet open={open} onClose={close} title={view === "new" ? "Open an account" : view === "wipe" ? `Close ${acc?.name}?` : "Your accounts"}>
      {view === "new" ? <OpenForm onDone={close} /> : view === "wipe" && acc ? <div className="tr-more"><p>This erases its {Object.keys(acc.pos).length} holdings, waiting orders and history. It can't be undone.</p><Btn full tone="bad" onClick={() => { s.close(acc.id); play("growl"); close(); }}>Close it for good</Btn><Btn full tone="white" onClick={() => setView("list")}>Keep it</Btn></div> : <div className="tr-more">
        <div className="tr-accs" role="radiogroup" aria-label="Account">{s.accounts.map((a) => { const v = equity(a, marksOf(f, curOf(a))), up = v / a.start - 1; return <button key={a.id} role="radio" aria-checked={a.id === s.active} className="ripple" onClick={() => { play("tick"); buzz(5); s.pick(a.id); }}><i>{currency(curOf(a)).sign.trim().slice(0, 3)}</i><span><b>{a.name}</b><small className="num">{cash(v, curOf(a), 0)}</small></span><em className={`num ${Math.abs(up) < 5e-5 ? "" : up > 0 ? "tr-up" : "tr-down"}`}>{up < 0 ? "−" : "+"}{Math.abs(up * 100).toFixed(2)}%</em></button>; })}</div>
        <Btn full tone="blue" onClick={() => { if (room) setView("new"); else if (!top) { close(); useNav.getState().open({ paywall: true }); } else useNav.getState().open({ toast: `You already have all ${perk.accounts} accounts.` }); }}>{!room && !top && <Lock size={18} />} Open another account</Btn>
        {acc && <><label className="tr-name"><span>Name</span><input value={acc.name} maxLength={24} onChange={(e) => s.tune(acc.id, { name: e.target.value })} onBlur={() => { if (!acc.name.trim()) s.tune(acc.id, { name: "My account" }); }} /></label>
          <div className="tr-switch"><span><b>Real charges and taxes</b><small>Applies to new trades in {acc.name}.</small></span><Toggle checked={!!acc.fees} onChange={(v) => s.tune(acc.id, { fees: v })} label="Real charges and taxes" /></div></>}
        <div className="tr-tokens"><Chip size={28} /><span><b>{plus ? "Unlimited orders" : `${left} ${left === 1 ? "order" : "orders"} left today`}</b>{!plus && <Bar value={Math.min(1, left / perk.orders)} label="Orders left today" />}<small>{plus ? "That's your cape at work." : `${perk.orders} free every day. Closing a trade never costs one.`}</small></span></div>
        {!plus && !g.kid && <WatchBtn full what="orders" />}
        {!plus && <div className="two"><Btn tone="white" disabled={g.cheddar < PACK_PRICE} onClick={() => { if (s.buyTokens()) { play("coin"); confetti(0.3); } }}>{PACK} more <Price n={PACK_PRICE} /></Btn>{!g.kid && <Btn tone="white" onClick={() => { close(); useNav.getState().open({ paywall: true }); }}>Unlimited</Btn>}</div>}
        {acc && <Btn full tone="ghost" onClick={() => setView("wipe")}>Close {acc.name}</Btn>}</div>}
    </Sheet>);
}

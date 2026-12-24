import { useMemo } from "react";
import { motion } from "motion/react";
import { play } from "../lib/juice";
import { PullToRefresh } from "../m3/kit";
import { Btn, Segments, pop } from "../components/ui";
import { Search } from "../components/Icons";
import { Floor } from "../screens/Floor";
import { cash, change, currency, gain, tone } from "./format";
import { heldSyms, refresh, useAccount, useLiveFeed, useTrade } from "./store";
import { AccountSheet } from "./Accounts";
import { Companies } from "./Companies";
import { CompareSheet } from "./Compare";
import { Find, Markets } from "./Market";
import { Portfolio, useToday } from "./Portfolio";
import { PlanSheet } from "./Plan";
import { StockLayer } from "./Stock";
import { Ticket } from "./Ticket";
import { Empty, Row, useDesk, type Room } from "./parts";
import type { Account, Marks } from "./engine";
import { Live } from "../live/Live";
import "./trade.css";

export function Trade() {
  const room = useDesk((d) => d.room), { acc, cur, marks, value } = useAccount(), watch = useTrade((s) => s.watch), accounts = useTrade((s) => s.accounts), alerts = useTrade((s) => s.alerts);
  // Holdings, orders and alerts stay priced whichever part is open.
  const always = useMemo(() => [...accounts.flatMap(heldSyms), ...alerts.map((a) => a.sym), ...(room === "watch" ? watch : []), cur === "INR" ? "^NSEI" : "^GSPC"], [accounts, alerts, watch, room, cur]);
  useLiveFeed(always);
  return (
    <div className="tr-root">
      {!acc ? <div className="page tr-page" style={{ paddingBottom: 0 }}><header className="page-head"><div><h1>Trade the real market</h1><p>Practice money, real prices from India, the US and beyond.</p></div></header><Btn full big onClick={() => useDesk.setState({ accounts: true })}>Open a practice account</Btn></div>
        : room !== "sim" && room !== "folio" && room !== "names" && <Top acc={acc} cur={cur} marks={marks} value={value} />}
      <Segments value={room} onChange={(r: Room) => useDesk.setState({ room: r })} label="Trade" options={[{ id: "live", label: "Live" }, { id: "markets", label: "Markets" }, { id: "names", label: "Companies" }, { id: "watch", label: "Following" }, ...(acc ? [{ id: "folio" as const, label: "Portfolio" }] : []), { id: "sim", label: "Simulator" }]} />
      <motion.div key={room} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={pop}>{room === "live" ? <PullToRefresh onRefresh={refresh}><Live /></PullToRefresh> : room === "markets" ? <PullToRefresh onRefresh={refresh}><Markets /></PullToRefresh> : room === "names" ? <Companies /> : room === "watch" ? <Following /> : room === "folio" ? <><Portfolio /></> : <Floor />}</motion.div>
      {room === "folio" && acc && <div className="tr-manage"><Btn tone="white" onClick={() => useDesk.setState({ accounts: true })}>Accounts and settings</Btn></div>}
      <StockLayer /><CompareSheet /><Find /><Ticket /><PlanSheet /><AccountSheet />
    </div>);
}

function Top({ acc, cur, marks, value }: { acc: Account; cur: string; marks: Marks; value: number }) {
  const today = useToday(acc, marks);
  return <button className="tr-top ripple" onClick={() => { play("tap"); useDesk.setState({ accounts: true }); }} aria-label={`${acc.name}, ${cash(value, cur)}. Switch account`}><i>{currency(cur).sign.trim().slice(0, 3)}</i><span><small>{acc.name}</small><b className="num">{cash(value, cur, value >= 1e5 ? 0 : 2)}</b></span>{Object.keys(acc.pos).length > 0 && <em className={`num ${tone(today)}`}>{gain(today, cur)}<small>{change((today / (value - today)) * 100)} today</small></em>}<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg></button>;
}

function Following() {
  const watch = useTrade((s) => s.watch);
  return <div className="page tr-page"><button className="tr-search ripple" onClick={() => { play("tap"); useDesk.setState({ find: true }); }}><Search size={22} />Add a company, fund or coin</button>
    {watch.length ? <section className="card tr-list"><div className="tr-rows">{watch.map((s) => <Row key={s} s={s} star />)}</div></section> : <Empty title="You're not following anything">Tap the star on any market and it shows up here.</Empty>}</div>;
}

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Btn, Chips, Segments, glide } from "../components/ui";
import { Next } from "../components/Icons";
import { Loading } from "../m3/shapes";
import { buzz, play } from "../lib/juice";
import { useGame } from "../store";
import { startLevel } from "../screens/start";
import { SKILLS } from "../tracks";
import { change, tone } from "../trade/format";
import { LISTINGS, short } from "../trade/symbols";
import { curOf, heldSyms, useFeed, useLiveFeed, useTrade } from "../trade/store";
import { openStock } from "../trade/parts";
import { ago, groupsOf, jumps, namedIn, readMarket, sortOf, type Jump } from "./read";
import { useNews, type Story } from "./news";
import "./live.css";

type Place = "in" | "us";
const PLACES = { in: { kind: "India", index: "^NSEI", fear: "^INDIAVIX", more: ["^BSESN", "^NSEBANK"], name: "India" }, us: { kind: "US stock", index: "^GSPC", fear: "^VIX", more: ["^IXIC", "^DJI"], name: "United States" } } as const;
const left = (ms: number) => { const m = Math.max(0, Math.floor(ms / 60_000)), h = Math.floor(m / 60); return h >= 48 ? `${Math.floor(h / 24)} days` : h ? `${h} h ${m % 60} min` : `${m} min`; };

/** What's happening right now: the day in plain words, prices as they move, and the news with help reading it. */
export function Live() {
  const acc = useTrade((s) => s.accounts.find((a) => a.id === s.active)), [at, setAt] = useState<Place>(acc && curOf(acc) !== "INR" ? "us" : "in"), p = PLACES[at], list = useMemo(() => LISTINGS.filter((l) => l.k === p.kind), [p]), syms = useMemo(() => [p.index, p.fear, ...p.more, ...list.map((l) => l.s)], [p, list]);
  useLiveFeed(syms); const quotes = useFeed((f) => f.quotes), ix = quotes[p.index], points = useMemo(() => readMarket(list, quotes, p.index, p.fear), [list, quotes, p]), groups = useMemo(() => groupsOf(list, quotes), [list, quotes]), [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 20_000); return () => clearInterval(t); }, []);
  const most = Math.max(0.5, ...groups.map((g) => Math.abs(g.move)));
  return <div className="page tr-page lv"><Segments value={at} onChange={setAt} label="Country" options={[{ id: "in", label: "India" }, { id: "us", label: "United States" }]} />
    <section className={`lv-now ${ix?.open ? "on" : ""}`} aria-live="off"><i aria-hidden="true" /><div><b>{ix ? (ix.open ? "The market is open" : "The market is closed") : "Checking the market"}</b><small>{!ix ? "One moment" : ix.open ? (ix.end && ix.end > now ? `Closes in ${left(ix.end - now)}` : "Prices refresh every 15 seconds") : ix.opensAt && ix.opensAt > now ? `Opens in ${left(ix.opensAt - now)}` : "These are the last prices"}</small></div>{ix && <strong className={`num ${tone(ix.changePct)}`}>{change(ix.changePct)}</strong>}</section>
    <section className="card lv-read"><h2>{ix?.open ? "Right now, in plain words" : "The last day, in plain words"}</h2>{points.length ? <ul>{points.map((x) => <li key={x.why}><b>{x.title}</b><p>{x.why}</p></li>)}</ul> : <div className="loading"><Loading size={48} /></div>}</section>
    {ix?.open && <Moving key={at} syms={syms} />}
    {groups.length > 1 && <section className="card lv-groups"><h2>Who's up and who's down</h2><ul>{groups.map((g) => <li key={g.name}><span>{g.name}</span><i className={g.move >= 0 ? "up" : "down"}><motion.u initial={false} animate={{ scaleX: Math.abs(g.move) / most }} transition={glide} /></i><b className={`num ${tone(g.move)}`}>{change(g.move)}</b></li>)}</ul><p className="tr-src">The average move of the companies in each group that Cape Street lists.</p></section>}
    <News place={at} now={now} />
    <p className="tr-foot">Prices come from Yahoo Finance and can be a few minutes late. Practice money only. Nothing here is advice.</p></div>;
}
/** Prices that have just changed. Each refresh is compared with the one before it. */
function Moving({ syms }: { syms: string[] }) {
  const quotes = useFeed((f) => f.quotes), was = useRef<Record<string, number>>({}), [rows, setRows] = useState<Jump[]>([]);
  useEffect(() => { const j = Object.keys(was.current).length ? jumps(was.current, quotes, syms, Date.now()) : []; was.current = Object.fromEntries(syms.flatMap((s) => (quotes[s] ? [[s, quotes[s]!.price]] : []))); if (j.length) setRows((r) => [...j, ...r.filter((x) => !j.some((y) => y.s === x.s))].slice(0, 6)); }, [quotes, syms]);
  return <section className="card lv-moving"><h2>Just moved</h2>{rows.length ? <ul><AnimatePresence mode="popLayout" initial={false}>{rows.map((r) => <motion.li layout key={r.s} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={glide}><button onClick={() => openStock(r.s)}><b>{short(r.s)}</b><span className={`num ${tone(r.d)}`}>{change(r.d)}</span></button></motion.li>)}</AnimatePresence></ul> : <p className="muted">Watching. Moves show up here as they happen.</p>}<p className="tr-src">Change since the last refresh, not since yesterday.</p></section>;
}

function News({ place, now }: { place: Place; now: number }) {
  const { news, state, again } = useNews(`region=${place}`), [by, setBy] = useState<"all" | "mine" | "facts" | "official">("all"), [n, setN] = useState(8), [open, setOpen] = useState(""), watch = useTrade((s) => s.watch), accounts = useTrade((s) => s.accounts), mine = useMemo(() => new Set([...watch, ...accounts.flatMap(heldSyms)]), [watch, accounts]);
  const rows = useMemo(() => news.map((s) => ({ s, sort: sortOf(s.title), names: namedIn(s.title) })), [news]), shown = rows.filter((r) => by === "all" || (by === "official" ? r.s.official : by === "facts" ? !r.sort.opinion : r.names.some((x) => mine.has(x)))), guess = rows.filter((r) => r.sort.opinion).length;
  return <section className="lv-news"><div className="lv-head"><h2>News, with help reading it</h2><p className="muted">{state === "ready" && rows.length ? `${guess} of these ${rows.length} headlines are somebody's opinion. Tap one to see what it means.` : "Headlines from newspapers and regulators."}</p></div>
    <Chips roll value={by} onChange={(x) => { setBy(x); setN(8); }} label="Show" options={[{ id: "all", label: "All" }, { id: "mine", label: "My companies" }, { id: "facts", label: "Skip opinions" }, { id: "official", label: "Official" }]} />
    {state === "loading" ? <div className="loading"><Loading size={48} /></div> : state === "failed" ? <section className="card"><p>The news isn't loading right now.</p><Btn small onClick={again}>Try again</Btn></section> : !shown.length ? <section className="card"><p>{by === "mine" ? "Nothing here names a company you follow or hold." : "Nothing to show right now."}</p></section>
      : <ul className="lv-list">{shown.slice(0, n).map((r) => <Item key={r.s.id} {...r} now={now} open={open === r.s.id} onToggle={() => { play("flip"); buzz("select"); setOpen(open === r.s.id ? "" : r.s.id); }} />)}</ul>}
    {shown.length > n && <Btn full tone="white" onClick={() => setN(n + 10)}>Show more</Btn>}</section>;
}
function Item({ s, sort, names, now, open, onToggle }: { s: Story; sort: ReturnType<typeof sortOf>; names: string[]; now: number; open: boolean; onToggle: () => void }) {
  const kid = useGame((g) => g.kid), quotes = useFeed((f) => f.quotes), topic = SKILLS.get(sort.skill);
  return <li className={open ? "open" : ""}><button className="lv-title" aria-expanded={open} onClick={onToggle}><span><i className={sort.opinion ? "op" : s.official ? "of" : ""}>{s.official ? "Official" : sort.label}</i><small>{s.by}, {ago(s.at, now)}</small></span><b lang="en" translate="no">{s.title}</b></button>
    {names.length > 0 && <div className="lv-names">{names.map((x) => <button key={x} onClick={() => openStock(x)}>{short(x)}{quotes[x] && <em className={`num ${tone(quotes[x]!.changePct)}`}>{change(quotes[x]!.changePct)}</em>}</button>)}</div>}
    <AnimatePresence initial={false}>{open && <motion.div className="lv-more" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}><div><h3>What it usually means</h3><p>{sort.means}</p><h3>Ask yourself</h3><p>{sort.ask}</p>{names.length > 0 && <p className="tr-src">The price beside a name is today's move. It may have nothing to do with this headline.</p>}<div className="lv-acts">{topic && <Btn small onClick={() => startLevel(`${sort.skill}:1`)}>Learn {topic.name}</Btn>}{!kid && <a className="btn btn-tonal btn-sm ripple focus-ring-outer" href={s.url} target="_blank" rel="noopener noreferrer nofollow">Read it at {s.by}<Next size={16} /></a>}</div></div></motion.div>}</AnimatePresence></li>;
}
/** A few headlines about one company, for its own page. */
export function NewsFor({ s }: { s: string }) {
  const india = /\.(NS|BO)$/.test(s), us = /^[A-Z]{1,5}$/.test(s), { news, state } = useNews(india ? "region=in" : us ? `symbol=${s}` : null), [open, setOpen] = useState(""), rows = news.map((x) => ({ s: x, sort: sortOf(x.title), names: namedIn(x.title) })).filter((r) => !india || r.names.includes(s)).slice(0, 4);
  if (state !== "ready" || !rows.length) return null;
  return <section className="lv-news"><h2>In the news</h2><ul className="lv-list">{rows.map((r) => <Item key={r.s.id} {...r} names={r.names.filter((x) => x !== s)} now={Date.now()} open={open === r.s.id} onToggle={() => { play("flip"); setOpen(open === r.s.id ? "" : r.s.id); }} />)}</ul></section>;
}

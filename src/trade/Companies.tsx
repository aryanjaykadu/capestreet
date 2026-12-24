import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { buzz, play } from "../lib/juice";
import { Btn, Chips, Segments, pop } from "../components/ui";
import { Check, Close, Search } from "../components/Icons";
import { Menu } from "../m3/kit";
import { Loading } from "../m3/shapes";
import { money } from "./format";
import { PERIODS, SORTS, arrange, middle, periodOf, ratio, sentence, signed, type Period, type SortId } from "./glance";
import { MOST, pick, useList, useShelf, useSums, withQuote, type Shelf } from "./shelf";
import { curOf, useFeed, useLiveFeed, useTrade } from "./store";
import { LISTINGS, listing, search, sectorsOf, short, type Listing } from "./symbols";
import { Flash, Mono, Spark, openStock, useDesk } from "./parts";
import "./companies.css";

const KINDS: { id: Shelf; label: string }[] = [{ id: "India", label: "India" }, { id: "US stock", label: "United States" }, { id: "World", label: "World" }, { id: "ETF", label: "Funds" }, { id: "Crypto", label: "Crypto" }, { id: "Currency", label: "Currencies" }, { id: "Commodity", label: "Gold and oil" }, { id: "Index", label: "Indexes" }, { id: "all", label: "Everything" }];
const CHUNK = 20;
/** The setting that everything on screen follows. */
export function PeriodSwitch() { const period = useShelf((s) => s.period); return <Segments value={period} onChange={(p: Period) => useShelf.setState({ period: p })} label="Period" options={PERIODS} />; }

/** Every name in one list, summed up over one period. */
export function Companies() {
  const { period, sort, kind: chosen, picking } = useShelf(), home = useTrade((s) => { const a = s.accounts.find((x) => x.id === s.active); return a && curOf(a) !== "INR" ? "US stock" : "India"; }), kind: Shelf = chosen || home;
  const [sector, setSector] = useState("all"), [q, setQ] = useState(""), late = useDeferredValue(q), [menu, setMenu] = useState(false), [n, setN] = useState(2);
  const { ready, got, failed, of, retry } = useList(kind, period), done = useSums((s) => s.done);
  const pool = useMemo(() => { const hit = late.trim() ? new Set(search(late).map((l) => l.s)) : null; return LISTINGS.filter((l) => !hit || hit.has(l.s)); }, [late]);
  const list = useMemo(() => pool.filter((l) => (kind === "all" || l.k === kind) && (sector === "all" || l.g === sector)), [pool, kind, sector]);
  // The order is worked out when something is chosen or a pack arrives, never on a tick, so rows don't jump under a finger.
  const wait = sort !== "name" && !ready, quoted = useFeed((f) => list.length <= 60 && list.every((l) => f.quotes[l.s] || f.missing.includes(l.s)));
  const shown = useMemo(() => { const { by } = useSums.getState(), { quotes } = useFeed.getState(); return arrange(list, sort, (s) => withQuote(by[`${period}|${s}`], quotes[s])); }, [list, sort, period, done, quoted]);
  useEffect(() => setN(2), [kind, sector, late, sort, period]);

  // Live prices only for rows on or near the screen.
  const box = useRef<HTMLDivElement>(null), more = useRef<HTMLDivElement>(null), [near, setNear] = useState("0");
  useEffect(() => {
    const seen = new Set<string>(); let t = 0; if (!box.current) return;
    const o = new IntersectionObserver((es) => { for (const e of es) { const i = (e.target as HTMLElement).dataset.chunk!; if (e.isIntersecting) seen.add(i); else seen.delete(i); } clearTimeout(t); t = window.setTimeout(() => setNear([...seen].sort().join(",")), 400); }, { rootMargin: "200px 0px" });
    for (const el of box.current.querySelectorAll("[data-chunk]")) o.observe(el);
    return () => { o.disconnect(); clearTimeout(t); };
  }, [shown, n, wait]);
  useLiveFeed(useMemo(() => near.split(",").filter(Boolean).flatMap((i) => shown.slice(+i * CHUNK, (+i + 1) * CHUNK)).slice(0, 100).map((l) => l.s), [near, shown]));
  const left = shown.length - n * CHUNK;
  useEffect(() => { if (left <= 0 || !more.current) return; const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) setN((x) => x + 2); }, { rootMargin: "900px 0px" }); o.observe(more.current); return () => o.disconnect(); }, [left]);

  const total = LISTINGS.filter((l) => kind === "all" || l.k === kind).length, sectors = kind === "all" ? [] : sectorsOf(kind), sorted = SORTS.find((x) => x.id === sort)!;
  return (
    <div className="page tr-page co-page">
      <div className="co-period"><PeriodSwitch /></div>
      <div className="tr-field"><Search size={20} /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tata, NVDA, bitcoin, gold" aria-label="Search companies" />{q && <button className="co-x" aria-label="Clear the search" onClick={() => { play("tick"); buzz(5); setQ(""); }}><Close size={16} /></button>}</div>
      <Chips roll value={kind} onChange={(k) => { setSector("all"); useShelf.setState({ kind: k }); }} label="Country or type" options={KINDS} />
      {sectors.length > 1 && <Chips roll value={sector} onChange={setSector} label="Sector" options={[{ id: "all", label: "Every sector" }, ...sectors.map((s) => ({ id: s, label: s }))]} />}
      <div className="co-tools"><p role="status">{shown.length === total ? `${total} names` : `${shown.length} of ${total} names`}</p>
        <button className="co-tool ripple" aria-pressed={picking} onClick={() => { play(picking ? "off" : "on"); buzz(8); useShelf.setState({ picking: !picking }); }}>Compare</button>
        <span className="co-sort"><button className="co-tool ripple" aria-haspopup="menu" aria-expanded={menu} aria-label={`Sort by ${sorted.label}`} onClick={() => setMenu(true)}>{sorted.label}<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg></button>
          <Menu open={menu} onClose={() => setMenu(false)} label="Sort by" items={SORTS.map((x) => ({ ...x, on: x.id === sort }))} onPick={(id) => useShelf.setState({ sort: id as SortId })} /></span></div>
      {picking && <p className="tr-tip">Tap up to four names, then see them on one chart.</p>}
      {failed > 0 && <section className="card co-fail"><p>{got ? "Some numbers didn't arrive. The names are all here." : "The price source isn't answering. The names are here, and the numbers will follow."}</p><Btn small tone="white" onClick={retry}>Try again</Btn></section>}
      {ready && got > 0 && <Mood list={shown} period={period} />}
      {wait ? <div className="co-wait" role="status"><Loading size={48} /><p>Reading {of} packs of prices to put them in order</p></div>
        : !shown.length ? <Nothing q={late} kind={kind} elsewhere={pool.length} narrowed={sector !== "all"} onWiden={() => { setSector("all"); if (sector === "all") useShelf.setState({ kind: "all" }); }} />
        : <section className="card tr-list co-list" ref={box} aria-label="Companies">{Array.from({ length: Math.min(n, Math.ceil(shown.length / CHUNK)) }, (_, i) => <div key={i} data-chunk={i} className="tr-rows">{shown.slice(i * CHUNK, (i + 1) * CHUNK).map((l) => <CoRow key={l.s} l={l} period={period} picking={picking} settled={ready} />)}</div>)}
          {left > 0 && <div ref={more}><Btn full tone="white" onClick={() => setN(n + 2)}>Show {Math.min(CHUNK * 2, left)} more</Btn></div>}</section>}
      <p className="tr-foot">Prices come from Yahoo Finance, and coins on screen from Coinbase. Changes leave out dividends. This is what happened, not what comes next, and none of it is advice.</p>
      <Tray />
    </div>);
}

/** How the whole list did, so one company's number has something to stand next to. */
function Mood({ list, period }: { list: Listing[]; period: Period }) {
  const by = useSums((s) => s.by), xs = list.flatMap((l) => { const g = by[`${period}|${l.s}`]; return g && !g.young ? [ratio(g)] : []; }), mid = middle(xs); if (xs.length < 4 || mid === null) return null;
  const up = xs.filter((x) => x > 0).length, down = xs.filter((x) => x < 0).length;
  return <section className="card co-mood"><h2>{up} rose, {down} fell</h2><div className="tr-breadth" role="img" aria-label={`${up} of ${xs.length} rose ${periodOf(period).over}`}><i className="up" style={{ flexGrow: up || 0.01 }} /><i style={{ flexGrow: Math.max(xs.length - up - down, 0.01) }} /><i className="down" style={{ flexGrow: down || 0.01 }} /></div><p className="muted">Line them up from worst to best, and the one in the middle did <b className="num">{signed(mid)}</b> {periodOf(period).over}.</p></section>;
}

const CoRow = memo(function CoRow({ l, period, picking, settled }: { l: Listing; period: Period; picking: boolean; settled: boolean }) {
  const q = useFeed((f) => f.quotes[l.s]), base = useSums((s) => s.by[`${period}|${l.s}`]), g = useMemo(() => withQuote(base, q), [base, q?.price, q?.at]), on = useShelf((s) => s.picks.some((p) => p.s === l.s)), [nope, setNope] = useState(0);
  const words = g && sentence(g, period), r = g ? ratio(g) : 0, price = q?.price ?? g?.last;
  const tap = () => { if (!picking) return openStock(l.s); if (pick(l.s)) { play(on ? "off" : "pop"); buzz(8); } else { play("wrong"); buzz(20); setNope((x) => x + 1); } };
  return (
    <motion.div className="tr-row co-row" key={nope} animate={nope ? { x: [0, -7, 6, -3, 0] } : undefined} transition={{ duration: 0.3 }}>
      <button className="co-hit ripple" onClick={tap} aria-pressed={picking ? on : undefined}>
        <span className="co-face">{picking ? <i className={`co-tick ${on ? "on" : ""}`}>{on && <Check size={24} />}</i> : <Mono s={l.s} />}</span>
        <span className="tr-id"><b>{l.n}</b><small>{short(l.s)}{l.g ? `, ${l.g}` : ""}</small></span>
        <span className="tr-px">{price ? <b className="num"><Flash v={price}>{money(price, q?.currency ?? g!.currency, l.s[0] === "^")}</Flash></b> : <b className="co-ghost" />}{g ? <small className={`num ${Math.abs(r) < 0.0005 ? "tr-dim" : r > 0 ? "tr-up" : "tr-down"}`}>{signed(r)}</small> : !settled && <small className="co-ghost" />}</span>
        <span className="co-say">{words ? <><span>{words[0]}</span> <span>{words[1]}</span></> : settled ? "No numbers came back for this period." : <i className="co-ghost" />}</span>
        <span className="co-line">{g && <Spark q={{ spark: g.line.slice(0, -1).map((x) => x[1]), price: g.last, prevClose: g.first, changePct: r }} w={84} h={32} />}</span>
      </button>
    </motion.div>);
});

function Nothing({ q, kind, elsewhere, narrowed, onWiden }: { q: string; kind: Shelf; elsewhere: number; narrowed: boolean; onWiden: () => void }) {
  return <div className="tr-empty co-none"><h3>{q.trim() ? `Nothing here matches "${q.trim()}"` : "Nothing here"}</h3><p>{elsewhere ? "It's on the list, but outside the group you picked." : "It isn't on this list. Search covers every exchange."}</p>
    <div>{elsewhere > 0 && (narrowed || kind !== "all") && <Btn small onClick={onWiden}>Look wider</Btn>}<Btn small tone="white" onClick={() => useDesk.setState({ find: true })}>Search every exchange</Btn></div></div>;
}

/** The names picked so far, waiting at the bottom of the screen. */
function Tray() {
  const { picks, picking } = useShelf();
  return <div className="co-tray"><AnimatePresence>{picking && picks.length > 0 && <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }} transition={pop}>
    <span className="co-faces">{picks.map((p) => <button key={p.s} aria-label={`Take out ${listing(p.s)?.n ?? short(p.s)}`} onClick={() => { play("off"); buzz(8); pick(p.s); }}><Mono s={p.s} size={36} /></button>)}<small className="num">{picks.length} of {MOST}</small></span>
    <Btn disabled={picks.length < 2} onClick={() => useShelf.setState({ compare: true })}>Compare</Btn></motion.div>}</AnimatePresence></div>;
}

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { buzz, play } from "../lib/juice";
import { Btn, Chips, Segments, Sheet, glide } from "../components/ui";
import { Search } from "../components/Icons";
import { Loading } from "../m3/shapes";
import { findSymbols } from "./feed";
import { convert } from "./engine";
import { CURRENCIES, brief, change, currency, freshness, money } from "./format";
import { LISTINGS, listing, search, sectorsOf, short, type Kind, type Listing } from "./symbols";
import { curOf, useFeed, useLiveFeed, useTrade } from "./store";
import { Flash, Mono, Row, Spark, openStock, useDesk } from "./parts";
import { treemap } from "./treemap";
import { SponsorSlot } from "../ads/Sponsor";

type Region = "in" | "us" | "world" | "fund" | "crypto" | "fx" | "goods";
const REGIONS: { id: Region; label: string; kind: Kind; idx: string[]; all: string; many: string }[] = [
  { id: "in", label: "India", kind: "India", idx: ["^NSEI", "^BSESN", "^NSEBANK", "^CNXIT", "^INDIAVIX"], all: "All Indian shares", many: "Indian shares" },
  { id: "us", label: "United States", kind: "US stock", idx: ["^GSPC", "^IXIC", "^DJI", "^VIX"], all: "All US shares", many: "US shares" },
  { id: "world", label: "World", kind: "World", idx: ["^FTSE", "^GDAXI", "^N225", "^HSI"], all: "Foreign shares", many: "foreign shares" },
  { id: "fund", label: "Funds", kind: "ETF", idx: [], all: "Index, gold and bond funds", many: "funds" },
  { id: "crypto", label: "Crypto", kind: "Crypto", idx: [], all: "All coins", many: "coins" },
  { id: "fx", label: "Currencies", kind: "Currency", idx: [], all: "Exchange rates", many: "currency pairs" },
  { id: "goods", label: "Gold and oil", kind: "Commodity", idx: [], all: "Metals, energy and food", many: "commodities" },
];
export const REGION_SYMS = (r: Region) => { const x = REGIONS.find((z) => z.id === r)!; return [...x.idx, ...LISTINGS.filter((l) => l.k === x.kind).map((l) => l.s)]; };

export function Markets() {
  const acc = useTrade((s) => s.accounts.find((a) => a.id === s.active)), [id, setId] = useState<Region>(acc && curOf(acc) !== "INR" ? "us" : "in"), r = REGIONS.find((x) => x.id === id)!;
  const list = useMemo(() => LISTINGS.filter((l) => l.k === r.kind), [r]), syms = useMemo(() => REGION_SYMS(id), [id]);
  useLiveFeed(syms);
  const ready = useFeed((f) => list.filter((l) => f.quotes[l.s]).length), failed = useFeed((f) => f.loaded && list.every((l) => f.missing.includes(l.s)));
  return (
    <div className="page tr-page">
      <button className="tr-search ripple" onClick={() => { play("tap"); useDesk.setState({ find: true }); }}><Search size={22} />Search any company, fund or coin</button>
      <Chips roll value={id} onChange={setId} label="Market" options={REGIONS} />
      {r.idx.length > 0 && <div className="tr-strip">{r.idx.map((s) => <Index key={s} s={s} />)}</div>}
      {failed ? <section className="card"><h2>No prices right now</h2><p className="muted">The price source isn't answering. Cape Street asks again every 15 seconds.</p></section>
        : ready < Math.min(4, list.length) ? <div className="loading"><Loading size={56} /></div> : <>
          {(id === "in" || id === "us" || id === "crypto") && <Heat key={id} list={list} many={r.many} />}
          {id === "fx" && <Exchange />}
          {(id === "in" || id === "us") && <Movers list={list} />}
          <SponsorSlot place="trade" />
          <All key={`all${id}`} list={list} title={r.all} />
        </>}
      <p className="tr-foot">{id === "crypto" ? "Prices stream live from Coinbase." : "Prices come from Yahoo Finance and refresh every 15 seconds. Some exchanges send theirs a few minutes late."} Practice money only. Nothing here is advice.</p>
    </div>
  );
}

function Index({ s }: { s: string }) {
  const q = useFeed((f) => f.quotes[s]);
  return <button className="tr-index ripple" onClick={() => openStock(s)}><small>{short(s)}</small>{q ? <><b className="num"><Flash v={q.price}>{q.price.toLocaleString(currency(q.currency).loc, { maximumFractionDigits: q.price > 1000 ? 0 : 2 })}</Flash></b><span><em className={`num ${q.changePct >= 0 ? "tr-up" : "tr-down"}`}>{change(q.changePct)}</em><Spark q={q} w={52} h={24} /></span></> : <span className="tr-dim">Loading</span>}</button>;
}

/* ---------- Heat map ---------- */
const heat = (move: number, coin: boolean) => { const p = coin ? move / 2.5 : move; const a = Math.abs(p), d = p >= 0 ? "up" : "down"; return a < 0.15 ? "h0" : a < 1 ? `h1 ${d}` : a < 2.5 ? `h2 ${d}` : `h3 ${d}`; };
function Heat({ list, many }: { list: Listing[]; many: string }) {
  const [sector, setSector] = useState("all"), sectors = useMemo(() => [...new Set(list.map((l) => l.g).filter((g): g is string => !!g))], [list]);
  // Sizes come from money traded, which barely moves between refreshes, so tiles only need laying out when prices reload.
  const quotes = useFeed((f) => f.quotes), stream = useFeed((f) => f.stream), box = useRef<HTMLDivElement>(null), [w, setW] = useState(0);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(e.contentRect.width)); if (box.current) o.observe(box.current); return () => o.disconnect(); }, []);
  const all = list.flatMap((l) => { const q = quotes[l.s]; return q ? [{ l, q, v: q.price * (q.vol ?? 0) }] : []; }), up = all.filter((x) => x.q.changePct > 0).length, down = all.filter((x) => x.q.changePct < 0).length;
  const shown = all.filter((x) => sector === "all" || x.l.g === sector).sort((a, b) => b.v - a.v).slice(0, w > 600 ? 44 : 20), H = w > 600 ? 440 : 400;
  const tiles = treemap(shown.map((x) => ({ v: Math.sqrt(x.v), it: x })), w, H), first = all[0]?.q;
  return (
    <section className="card tr-heat">
      <div className="tr-head"><div><h2>{up > down ? `${up} rising, ${down} falling` : `${down} falling, ${up} rising`}</h2><p className="muted">{first ? freshness(first, stream).detail.replace(/^[^,]+, /, "").replace(/^last/, "Last").replace(/^trading/, "Trading") : ""}</p></div></div>
      <div className="tr-breadth" role="img" aria-label={`${up} of ${all.length} ${many} are up today`}><i className="up" style={{ flexGrow: up || 0.01 }} /><i style={{ flexGrow: Math.max(all.length - up - down, 0.01) }} /><i className="down" style={{ flexGrow: down || 0.01 }} /></div>
      {sectors.length > 0 && <Chips roll value={sector} onChange={setSector} label="Sector" options={[{ id: "all", label: "Everything" }, ...sectors.map((s) => ({ id: s, label: s }))]} />}
      <div className="tr-map" ref={box} style={{ height: H }}>
        {tiles.map((t) => { const n = short(t.it.l.s), tall = t.h > t.w * 1.25 && (t.w - 14) / (n.length * 0.74) < 9, fs = tall ? Math.min(18, (t.h - 14) / (n.length * 0.74), t.w / 1.8) : Math.min(26, (t.w - 14) / (n.length * 0.74), t.h / 2.6); return (
          <motion.button key={t.it.l.s} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={glide} className={heat(t.it.q.changePct, t.it.l.k === "Crypto")} style={{ left: t.x, top: t.y, width: t.w - 3, height: t.h - 3 }} onClick={() => openStock(t.it.l.s)} aria-label={`${t.it.l.n}, ${change(t.it.q.changePct)}`} title={`${t.it.l.n} ${change(t.it.q.changePct)}`}>
            {fs >= 8 && <><b className={tall ? "up-text" : ""} style={{ fontSize: fs }}>{n}</b>{!tall && t.h > fs * 2.6 && t.w > 52 && <span className="num" style={{ fontSize: Math.max(11.5, fs * 0.62) }}>{change(t.it.q.changePct)}</span>}</>}</motion.button>); })}
      </div>
      <p className="tr-src">Bigger tiles had more money change hands today. Stronger colour means a bigger move.</p>
    </section>);
}

function Movers({ list }: { list: Listing[] }) {
  const [by, setBy] = useState<"up" | "down" | "busy">("up"), sig = useFeed((f) => list.map((l) => f.quotes[l.s]?.at ?? 0).join());
  const top = useMemo(() => { const { quotes } = useFeed.getState(), a = list.filter((l) => quotes[l.s] && !quotes[l.s].split), v = (l: Listing) => { const q = quotes[l.s]; return by === "up" ? q.changePct : by === "down" ? -q.changePct : q.price * (q.vol ?? 0); }; return a.sort((x, y) => v(y) - v(x)).slice(0, 5); }, [sig, by, list]);
  const quotes = useFeed((f) => f.quotes);
  return (
    <section className="card tr-list">
      <h2>Biggest movers</h2>
      <Segments value={by} onChange={setBy} label="Sort movers" options={[{ id: "up", label: "Rising" }, { id: "down", label: "Falling" }, { id: "busy", label: "Most traded" }]} />
      <div className="tr-rows">{top.map((l) => { const q = quotes[l.s]; return <Row key={l.s} s={l.s} l={l} note={by === "busy" && q?.vol ? `${brief(q.price * q.vol, q.currency)} traded` : undefined} />; })}</div>
    </section>);
}

function All({ list, title }: { list: Listing[]; title: string }) {
  const sectors = sectorsOf(list[0].k), [g, setG] = useState("all"), [n, setN] = useState(12), shown = list.filter((l) => g === "all" || l.g === g);
  return (
    <section className="card tr-list">
      <h2>{title}</h2>
      {sectors.length > 1 && <Chips roll value={g} onChange={(x) => { setG(x); setN(12); }} label="Group" options={[{ id: "all", label: `All ${list.length}` }, ...sectors.map((s) => ({ id: s, label: s }))]} />}
      <div className="tr-rows">{shown.slice(0, n).map((l) => <Row key={l.s} s={l.s} l={l} star />)}</div>
      {shown.length > n && <Btn full tone="white" onClick={() => setN(n + 30)}>Show {Math.min(30, shown.length - n)} more</Btn>}
    </section>);
}

/* ---------- Currency converter ---------- */
function Exchange() {
  const home = useTrade((s) => { const a = s.accounts.find((x) => x.id === s.active); return a ? curOf(a) : "INR"; });
  const [from, setFrom] = useState(home === "USD" ? "INR" : "USD"), [to, setTo] = useState(home), [n, setN] = useState("100");
  useLiveFeed([from, to].filter((c) => c !== "USD").map((c) => `USD${c}=X`));
  const q = useFeed((f) => f.quotes), per = useFeed((f) => f.perUsd), rates = { ...per, ...Object.fromEntries([from, to].flatMap((c) => (q[`USD${c}=X`] ? [[c, q[`USD${c}=X`].price]] : []))) };
  const got = convert(+n || 0, from, to, rates), one = convert(1, from, to, rates);
  const Pick = ({ v, set, label }: { v: string; set: (c: string) => void; label: string }) => <select value={v} aria-label={label} onChange={(e) => { play("tick"); set(e.target.value); }}>{CURRENCIES.map((c) => <option key={c.id} value={c.id}>{c.id}</option>)}</select>;
  return (
    <section className="card tr-fx">
      <h2>What's it worth?</h2>
      <div className="tr-swap"><label><input inputMode="decimal" value={n} aria-label="Amount" onChange={(e) => setN(e.target.value.replace(/[^\d.]/g, "").slice(0, 12))} /><Pick v={from} set={setFrom} label="From" /></label>
        <button className="tr-flip ripple" aria-label="Swap" onClick={() => { play("whoosh"); buzz(8); setFrom(to); setTo(from); }}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 4v15m0 0-4-4m4 4 4-4M16 20V5m0 0-4 4m4-4 4 4" /></svg></button>
        <label className="out"><output className="num">{got === null ? "Loading" : got.toLocaleString(currency(to).loc, { maximumFractionDigits: 2 })}</output><Pick v={to} set={setTo} label="To" /></label></div>
      {one !== null && <p className="tr-src">1 {currency(from).name} is {money(one, to)}. This is the market's middle rate. Banks and cards usually give you 1% to 4% less.</p>}
    </section>);
}

/* ---------- Search ---------- */
export function Find() {
  const open = useDesk((d) => d.find), [q, setQ] = useState(""), [more, setMore] = useState<Listing[]>([]), [state, setState] = useState<"idle" | "busy" | "fail">("idle");
  const own = q.trim() ? search(q).slice(0, 12) : [], extra = more.filter((m) => !own.some((l) => l.s === m.s));
  useEffect(() => {
    setMore([]); if (q.trim().length < 2) return setState("idle");
    let dead = false; setState("busy");
    const t = setTimeout(() => findSymbols(q.trim()).then((h) => { if (dead) return; setMore(h.map((x) => listing(x.s) ?? { s: x.s, n: x.n, x: x.x, g: x.g, k: x.t === "Fund" ? "ETF" : x.t === "Index" ? "Index" : x.t === "Currency" ? "Currency" : /\.(NS|BO)$/.test(x.s) ? "India" : x.s.includes(".") ? "World" : "US stock" })); setState("idle"); }, () => { if (!dead) setState("fail"); }), 260);
    return () => { dead = true; clearTimeout(t); };
  }, [q]);
  const go = (l: Listing) => { if (!listing(l.s)) useTrade.getState().learnName(l); openStock(l.s); };
  const line = (l: Listing) => <Hit key={l.s} l={l} onClick={() => go(l)} />;
  return (
    <Sheet open={open} onClose={() => useDesk.setState({ find: false })} title="Find a market" wide>
      <div className="tr-find"><div className="tr-field"><Search size={20} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tata, NVDA, bitcoin, gold" aria-label="Search markets" autoFocus /></div>
        {!q.trim() ? <div className="tr-ideas">{["Tata", "Bank", "HAL", "NVIDIA", "Gold", "Bitcoin", "Zomato", "Railway"].map((x) => <button key={x} className="fchip ripple" onClick={() => { play("tick"); setQ(x); }}><span>{x}</span></button>)}</div>
          : <div className="tr-rows tr-results">{own.map(line)}{extra.length > 0 && <h3>On every exchange</h3>}{extra.map(line)}
            {state === "busy" && <p className="tr-src">Searching every exchange</p>}{state === "fail" && <p className="tr-src">The wider search didn't answer. These are from Cape Street's own list.</p>}
            {state === "idle" && !own.length && !extra.length && <p className="tr-tip">Nothing matches "{q}". Try the company's full name or its ticker.</p>}</div>}</div>
    </Sheet>);
}
const PLACE: Partial<Record<Kind, string>> = { India: "NSE", "US stock": "United States", ETF: "Fund", Crypto: "Coin", Index: "Index", Currency: "Currency pair", Commodity: "Commodity", World: "Foreign share" };
function Hit({ l, onClick }: { l: Listing; onClick: () => void }) { return <div className="tr-row"><button className="tr-hit ripple" onClick={onClick}><Mono s={l.s} /><span className="tr-id"><b>{l.n}</b><small>{short(l.s)}, {l.x || PLACE[l.k]}</small></span></button></div>; }

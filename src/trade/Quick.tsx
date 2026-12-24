import { useMemo, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { buzz, play } from "../lib/juice";
import { Btn, Count, glide } from "../components/ui";
import { Loading } from "../m3/shapes";
import type { Quote } from "./feed";
import { currency, minor, money } from "./format";
import { alongside, below, bumpy, cut, dayText, glance, grown, homeOf, partedOf, place, ratio, sentence, signed, size, yearly, years, type Glance } from "./glance";
import { compareWith, daysWith, useCloses, useShelf } from "./shelf";
import { useFeed, useLiveFeed } from "./store";
import { tradable } from "./symbols";
import { PeriodSwitch } from "./Companies";
import "./companies.css";

const shade = (x: number) => (Math.abs(x) < 0.0005 ? undefined : x > 0 ? "tr-up" : "tr-down");
const span = (from: number, to: number) => { const d = Math.max(1, Math.round((to - from) / 86_400)); return d < 60 ? `${d} ${d === 1 ? "day" : "days"}` : d < 730 ? `${Math.round(d / 30.4)} months` : `${(d / 365.25).toFixed(1)} years`; };
interface Tile { id: string; label: string; main: ReactNode; line?: ReactNode; why: string; wide?: boolean; }

/** What a price did over the chosen period, in plain words. It only ever looks back. */
export function Quick({ s, name, q, peers }: { s: string; name: string; q?: Quote; peers: string[] }) {
  const period = useShelf((x) => x.period), home = homeOf(s), { closes, bad, retry } = useCloses(home ? [s, home.s] : [s]), hq = useFeed((f) => (home ? f.quotes[home.s] : undefined));
  useLiveFeed(home ? [home.s] : []);
  const raw = closes?.find((x) => x.symbol === s), days = useMemo(() => (raw ? daysWith(raw.days, q) : []), [raw, q?.price, q?.at]), ix = useMemo(() => daysWith(closes?.find((x) => x.symbol === home?.s)?.days ?? [], hq), [closes, hq?.price]);
  const now = Date.now() / 1000, g = useMemo(() => glance(cut(days, period, now), { symbol: s, currency: raw?.currency, period, now }), [days, period]), them = useMemo(() => (g ? alongside(ix, g) : null), [g, ix]);
  const yrs = useMemo(() => years(days, now, !!glance(days, { period: "5y", now })?.young), [days]), parted = partedOf(s);
  return <>
    <section className="card qa"><h2>Quick analysis</h2><PeriodSwitch />
      {g && raw ? <Body key={s} g={g} them={them} home={home?.n} name={name} s={s} parted={parted && parted.at > g.firstAt ? parted : null} />
        : closes || bad ? <><p className="muted">{bad ? "The price source isn't answering right now." : "There aren't enough past prices for this one."}</p>{bad && <Btn small tone="white" onClick={retry}>Try again</Btn>}</> : <div className="qa-busy"><Loading size={48} /></div>}
      {g && <Btn full tone="white" onClick={() => compareWith([s, ...(home ? [home.s] : []), ...peers.slice(0, 1)])}>Compare with others</Btn>}
    </section>
    {yrs.length > 0 && <Years list={yrs} />}
  </>;
}

function Body({ g, them, home, name, s, parted }: { g: Glance; them: Glance | null; home?: string; name: string; s: string; parted: { at: number; what: string } | null }) {
  const period = useShelf((x) => x.period), [open, setOpen] = useState(""), index = s[0] === "^", px = (n: number) => money(n, g.currency, index), r = ratio(g), rate = yearly(g), at = place(g), words = sentence(g, period), lead = them && r - ratio(them), times = them?.swing ? g.swing / them.swing : 0;
  const tiles: Tile[] = [
    { id: "got", label: "What it returned", main: <span className={shade(r)}>{signed(r)}</span>, line: g.young ? `Since ${dayText(g.firstAt)}` : undefined, why: `It went from ${px(g.first)} on ${dayText(g.firstAt)} to ${px(g.last)}. That's the change in price, and it leaves out any dividends.` },
    ...(rate !== null ? [{ id: "rate", label: "As a yearly rate", main: <span className={shade(rate)}>{signed(rate)}</span>, line: "a year", why: "If it had moved by the same share every single year, this is the rate that ends in the same place. Real years jump around a lot more." }] : []),
    ...(them && lead !== null && home ? [{ id: "home", label: `Against ${/^(Nifty|S&P|FTSE|DAX|Nikkei|Hang|CAC)/.test(home) ? "the " : ""}${home}`, main: Math.abs(lead) < 0.0005 ? "Level" : `${size(lead).replace("%", "")} ${size(lead) === "1%" ? "point" : "points"} ${lead > 0 ? "ahead" : "behind"}`, line: `${home} ${signed(ratio(them))}`, why: `Over the same dates, ${home} did ${signed(ratio(them))} and this did ${signed(r)}. Comparing the two shows how much was this one, and how much was the whole market moving.` }] : []),
    { id: "fall", label: "Worst fall", main: g.fall < 0.0005 ? "None" : <span className="tr-down">{signed(-g.fall)}</span>, line: g.fall < 0.0005 ? undefined : g.backAt ? `Back after ${span(g.bottomAt, g.backAt)}` : `Still ${size(below(g))} below`, why: g.fall < 0.0005 ? "It never closed lower than a day before it." : `From its top on ${dayText(g.topAt)} down to ${dayText(g.bottomAt)}. ${g.backAt ? `It was back at the old price on ${dayText(g.backAt)}.` : "It hasn't been back to that top since."} Anyone who bought at the top sat through all of it.` },
    { id: "day", label: "Wildest day", main: <span className={shade(g.jump)}>{signed(g.jump)}</span>, line: dayText(g.jumpAt), why: "The biggest move between one day's close and the next, up or down. A day like this can undo months of small ones." },
    { id: "days", label: "Days it rose", main: `${g.rose} of ${g.moves}`, line: g.moves ? `${Math.round((g.rose / g.moves) * 100)}% of days` : undefined, why: "Even prices that climb for years fall on nearly half of all days. One red day says very little." },
    { id: "bump", label: "How bumpy", main: bumpy(g.swing), line: `${size(g.swing)} on an average day`, wide: (rate !== null) === !!(them && home), why: `Add up the size of each day's move, ignore up or down, and divide by the days.${times && home ? ` ${home} moved ${size(them!.swing)}, so this was ${times < 0.95 || times > 1.05 ? `${times.toFixed(1)} times as bumpy` : "just as bumpy"}.` : ""}` },
    ...(at !== null ? [{ id: "place", label: "Where today's price sits", wide: true, main: at > 0.995 ? "At its highest close" : at < 0.005 ? "At its lowest close" : `${Math.round(at * 100)}% of the way up`, line: <><span className="qa-track" aria-hidden="true"><i style={{ left: `${at * 100}%` }} /></span><span className="qa-ends num"><small>Low {px(g.low)}</small><small>High {px(g.high)}</small></span></>, why: `The lowest close was on ${dayText(g.lowAt)} and the highest on ${dayText(g.highAt)}. This says where the price is, not where it's going.` }] : []),
  ];
  const [cur] = minor(g.currency), sign = currency(cur), ten = grown(g);
  return <>
    <p className="qa-say"><span>{words[0]}</span> <span>{words[1]}</span></p>
    {parted && <p className="qa-note">On {dayText(parted.at)}, {parted.what}. Holders got shares in what left, so that day's drop isn't counted as a loss here.</p>}
    <div className="qa-tiles">{tiles.map((t) => <button key={t.id} className={`qa-tile ripple ${t.wide ? "qa-wide" : ""}`} aria-expanded={open === t.id} onClick={() => { play(open === t.id ? "close" : "open"); buzz(6); setOpen(open === t.id ? "" : t.id); }}><small>{t.label}</small><b className="num">{t.main}</b>{t.line && <span className="num">{t.line}</span>}{open === t.id && <motion.span className="qa-why" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={glide}>{t.why}</motion.span>}</button>)}</div>
    <p className="tr-src">Tap any box to see what it means.</p>
    {!/VIX$/.test(s) && <div className="qa-grown"><small>{sign.sign}{(10_000).toLocaleString(sign.loc)} {tradable(s) ? "put in" : "that followed it exactly"} on {dayText(g.firstAt)} would now be</small><strong><Count to={ten} from={10_000} pre={sign.sign} locale={sign.loc} time={0.7} /></strong><p>That's the past in {name}, not a promise. Charges, tax and dividends are left out.</p></div>}
  </>;
}

/** Each calendar year as a bar from the middle: right for a rise, left for a fall. */
function Years({ list }: { list: ReturnType<typeof years> }) {
  const most = Math.max(...list.map((y) => Math.abs(y.change)), 0.05);
  return <section className="card qa"><div><h2>Year by year</h2><p className="muted">Each row starts from the last close of the year before.</p></div>
    <table className="qa-years"><thead className="sr"><tr><th>Year</th><th>Bar</th><th>Change</th></tr></thead><tbody>{list.map((y, i) => <tr key={y.year}><th scope="row"><span className="num">{y.year}</span>{(y.now || y.part) && <> <small>{y.now ? "so far" : "part"}</small></>}</th>
      <td aria-hidden="true"><span className="qa-bar"><motion.i className={y.change < 0 ? "neg" : ""} style={{ width: `${(Math.abs(y.change) / most) * 50}%` }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ ...glide, delay: i * 0.05 }} /></span></td><td className={`num ${shade(y.change) ?? ""}`}>{signed(y.change)}</td></tr>)}</tbody></table></section>;
}

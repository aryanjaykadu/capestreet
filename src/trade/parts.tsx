import { useRef, type CSSProperties, type ReactNode } from "react";
import { create } from "zustand";
import type { Hue } from "../data/course";
import { buzz, play } from "../lib/juice";
import { Star } from "../components/Icons";
import { hueVars } from "../components/ui";
import type { Quote } from "./feed";
import type { Side } from "./engine";
import { change, freshness, money } from "./format";
import { listing, sectorOf, short, type Listing } from "./symbols";
import { useFeed, useTrade } from "./store";

export type Room = "live" | "markets" | "names" | "watch" | "folio" | "sim";
/** What's open on the Trade tab. Not saved, so a reload always starts clean. */
export const useDesk = create<{ room: Room; stock: string; ticket: { sym: string; side: Side } | null; plan: string; find: boolean; accounts: boolean }>()(() => ({ room: "live", stock: "", ticket: null, plan: "", find: false, accounts: false }));
export const openStock = (stock: string) => { play("tap"); buzz(6); useDesk.setState({ stock, find: false }); };

/** Tints a number for a moment when the real price moves. */
export function Flash({ v, children }: { v: number; children: ReactNode }) {
  const prev = useRef(v), n = useRef(0), dir = useRef("");
  if (v !== prev.current) { dir.current = v > prev.current ? "tr-flash-up" : "tr-flash-down"; n.current++; prev.current = v; }
  return <span key={n.current} className={`tr-flash ${dir.current}`}>{children}</span>;
}
export function Badge({ q }: { q: Quote }) { const stream = useFeed((f) => f.stream), x = freshness(q, stream); return <span className={`tr-badge ${x.tone}`} title={x.detail}><i />{x.label}</span>; }
export function Spark({ q, w = 72, h = 28 }: { q: Pick<Quote, "spark" | "price" | "prevClose" | "changePct">; w?: number; h?: number }) {
  const p = [...(q.spark ?? []), q.price], lo = Math.min(...p, q.prevClose), hi = Math.max(...p, q.prevClose), y = (v: number) => h - 3 - ((v - lo) / (hi - lo || 1)) * (h - 6);
  if (p.length < 3) return <span className="tr-spark" style={{ width: w }} />;
  return <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} className={`tr-spark ${q.changePct >= 0 ? "tr-up" : "tr-down"}`} aria-hidden="true"><path d={`M0 ${y(q.prevClose)}H${w}`} stroke="var(--line)" strokeWidth="1.500" strokeDasharray="2 4" /><path d={"M" + p.map((v, i) => `${((i / (p.length - 1)) * (w - 3) + 1.5).toFixed(1)} ${y(v).toFixed(1)}`).join("L")} fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

const HUES: Hue[] = ["blue", "butter", "magenta", "mint", "lilac", "pink"];
const FORMS = ["square", "cookie9", "clover4", "cookie7", "circle", "gem", "clover8"];
const pick = (s: string, n: number) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % n;
/** A company's initials on a shape. Its colour is its sector, so neighbours in a list look related. */
export function Mono({ s, size = 44 }: { s: string; size?: number }) {
  const name = listing(s)?.n ?? short(s), sector = sectorOf(s), ini = name.replace(/[^A-Za-z0-9& ]/g, "").split(/\s+/).filter((w) => w && w !== "&" && w !== "of").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return <span className="tr-mono" aria-hidden="true" style={{ ...hueVars(HUES[pick(sector, HUES.length)]), "--sz": `${size}px`, clipPath: `var(--shape-${FORMS[pick(sector + "x", FORMS.length)]})` } as CSSProperties}>{ini || short(s)[0]}</span>;
}

export function StarBtn({ s }: { s: string }) {
  const on = useTrade((t) => t.watch.includes(s)), star = useTrade((t) => t.star);
  return <button className="tr-star" aria-pressed={on} aria-label={on ? `Stop following ${listing(s)?.n ?? short(s)}` : `Follow ${listing(s)?.n ?? short(s)}`} onClick={() => { play("tick"); buzz(8); star(s); }}><Star size={24} /></button>;
}
/** One market in a list. It listens only to its own price. */
export function Row({ s, l, star, note }: { s: string; l?: Listing; star?: boolean; note?: ReactNode }) {
  const q = useFeed((f) => f.quotes[s]), missing = useFeed((f) => f.missing.includes(s)), it = l ?? listing(s);
  return (
    <div className={`tr-row ${star ? "starred" : ""}`}>
      <button className="tr-hit ripple" onClick={() => openStock(s)}>
        <Mono s={s} /><span className="tr-id"><b>{it?.n ?? q?.name ?? short(s)}</b><small>{note ?? <>{short(s)}{it?.x ? `, ${it.x}` : ""}</>}</small></span>
        {q ? <><Spark q={q} /><span className="tr-px"><b className="num"><Flash v={q.price}>{money(q.price, q.currency, s.startsWith("^"))}</Flash></b>{q.split ? <small className="tr-dim">Split today</small> : <small className={`num ${q.changePct >= 0 ? "tr-up" : "tr-down"}`}>{change(q.changePct)}</small>}</span></> : <span className="tr-dim">{missing ? "No price" : "Loading"}</span>}
      </button>
      {star && <StarBtn s={s} />}
    </div>);
}
export const Empty = ({ title, children }: { title: string; children: ReactNode }) => <div className="tr-empty"><h3>{title}</h3><p>{children}</p></div>;

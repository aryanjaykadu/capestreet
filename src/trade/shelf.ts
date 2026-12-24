import { kept } from "../lib/kept";
import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getCloses, getGlances, type Closes, type Quote } from "./feed";
import { freshen, newest, type Glance, type Period, type Point, type SortId } from "./glance";
import { LISTINGS, type Kind } from "./symbols";

export type Shelf = Kind | "all";
/** One period for the whole app: the list, a company's page and the comparison all follow it. `slot` is a line's colour, and it stays with the name. */
interface ShelfState { period: Period; sort: SortId; /** Empty until someone picks, so the list can start at home. */ kind: Shelf | ""; picks: { s: string; slot: number }[]; picking: boolean; compare: boolean; }
export const useShelf = create<ShelfState>()(persist(() => ({ period: "1y", sort: "name", kind: "", picks: [], picking: false, compare: false }) as ShelfState, { name: "capestreet-companies", merge: kept, partialize: (s) => ({ period: s.period, sort: s.sort, kind: s.kind }) as ShelfState }));
export const MOST = 4;
/** Adds or removes a name from the comparison. False when it's full. */
export function pick(s: string): boolean {
  const { picks } = useShelf.getState(), had = picks.some((p) => p.s === s); if (!had && picks.length >= MOST) return false;
  useShelf.setState({ picks: had ? picks.filter((p) => p.s !== s) : [...picks, { s, slot: [0, 1, 2, 3].find((n) => !picks.some((p) => p.slot === n))! }] }); return true;
}
export const compareWith = (list: string[]) => useShelf.setState({ picks: [...new Set(list)].slice(0, MOST).map((s, slot) => ({ s, slot })), compare: true });

/** Fixed packs of forty, in order of name. Every visitor asks for the same ones, so one answer serves them all. */
export const PACKS = [...new Set(LISTINGS.map((l) => l.k))].flatMap((k) => { const all = LISTINGS.filter((l) => l.k === k).sort((a, b) => a.n.localeCompare(b.n, "en", { sensitivity: "base" })).map((l) => l.s); return Array.from({ length: Math.ceil(all.length / 40) }, (_, i) => ({ k, syms: all.slice(i * 40, i * 40 + 40) })); });

interface Sums { by: Record<string, Glance>; /** When each pack arrived, or 0 if it failed. */ done: Record<string, number>; }
export const useSums = create<Sums>()(() => ({ by: {}, done: {} }));
const busy = new Set<string>(), fresh = (at: number | undefined, p: Period) => !!at && Date.now() - at < (p === "5d" ? 300_000 : 900_000);
async function load(i: number, p: Period) {
  const key = `${p}|${i}`; if (busy.has(key) || fresh(useSums.getState().done[key], p)) return; busy.add(key);
  try { const r = await getGlances(PACKS[i].syms, p); useSums.setState((s) => ({ by: { ...s.by, ...Object.fromEntries(r.glances.map((g) => [`${p}|${g.symbol}`, g])) }, done: { ...s.done, [key]: Date.now() } })); }
  catch { useSums.setState((s) => ({ done: { ...s.done, [key]: s.done[key] || 0 } })); }
  busy.delete(key);
}
/** Fetches what a list needs, two packs at a time. */
export function useList(kind: Shelf, p: Period) {
  const ids = PACKS.flatMap((x, i) => (kind === "all" || x.k === kind ? [i] : [])), done = useSums((s) => s.done), [round, again] = useState(0);
  useEffect(() => { let dead = false; const q = [...ids]; const work = async () => { for (let i = q.shift(); i !== undefined && !dead; i = q.shift()) await load(i, p); }; void work(); void work(); return () => { dead = true; }; }, [kind, p, round]);
  const got = ids.filter((i) => done[`${p}|${i}`]).length, failed = ids.filter((i) => done[`${p}|${i}`] === 0).length;
  return { ready: got + failed === ids.length, got, failed, of: ids.length, retry: () => { useSums.setState((s) => ({ done: Object.fromEntries(Object.entries(s.done).filter(([, at]) => at)) })); again((n) => n + 1); } };
}
/** A glance with the price on screen worked in. On the day of a split there's nothing fair to add. */
export const withQuote = (g: Glance | undefined, q: Quote | undefined) => (g && q && !q.split ? freshen(g, q.price, q.at / 1000) : g);
/** The same for daily closes. */
export const daysWith = (days: Point[], q: Quote | undefined) => (q && !q.split && days.length && Math.abs(q.price / days[days.length - 1][1] - 1) <= 0.25 ? newest(days, q.price, q.at / 1000) : days);

export function useCloses(symbols: string[]) {
  const key = symbols.join(","), [got, set] = useState<{ key: string; v: Closes[] | null; bad: boolean }>({ key: "", v: null, bad: false }), [round, again] = useState(0);
  useEffect(() => { if (!key) return; let dead = false; getCloses(key.split(",")).then((v) => !dead && set({ key, v, bad: false }), () => !dead && set({ key, v: null, bad: true })); return () => { dead = true; }; }, [key, round]);
  return { closes: got.key === key ? got.v : null, /** The last answer, kept on screen while a new one loads. */ last: key ? got.v : null, bad: got.key === key && got.bad, retry: () => { set({ key: "", v: null, bad: false }); again((n) => n + 1); } };
}

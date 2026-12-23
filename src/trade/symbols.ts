import { CRYPTO } from "./feed";
import { FOREX, FUNDS, GOODS, INDEXES, INDIA, US, WORLD } from "./universe";

export type Kind = "Crypto" | "US stock" | "India" | "World" | "ETF" | "Index" | "Currency" | "Commodity";
/** `g` is the sector, or the region for funds and foreign shares. */
export interface Listing { s: string; n: string; k: Kind; g?: string; x?: string; }
const rows = (k: Kind, list: string, g?: string, tail = ""): Listing[] => list.split("|").map((x) => { const i = x.indexOf(":"); return { s: x.slice(0, i) + tail, n: x.slice(i + 1), k, ...(g ? { g } : {}) }; });
const groups = (k: Kind, all: Record<string, string>, tail = "") => Object.entries(all).flatMap(([g, l]) => rows(k, l, g, tail));
export const LISTINGS: Listing[] = [
  ...groups("India", INDIA, ".NS"), ...groups("US stock", US), ...groups("World", WORLD), ...groups("ETF", FUNDS),
  ...Object.entries(CRYPTO).map(([s, n]) => ({ s, n, k: "Crypto" as const })), ...rows("Index", INDEXES), ...rows("Currency", FOREX), ...rows("Commodity", GOODS),
];
const BY = new Map(LISTINGS.map((l) => [l.s, l]));
/** Names found by searching the whole market. The store fills this in, so they survive a reload. */
export const FOUND = new Map<string, Listing>();
export const listing = (s: string) => BY.get(s) ?? FOUND.get(s);
export const sectorsOf = (k: Kind) => [...new Set(LISTINGS.filter((l) => l.k === k).map((l) => l.g).filter((g): g is string => !!g))];

/** You can watch an index, but nobody can buy one directly. */
export const tradable = (s: string) => !s.startsWith("^");
const NICK: Record<string, string> = { "^GSPC": "S&P 500", "^IXIC": "NASDAQ", "^DJI": "DOW", "^NSEI": "NIFTY 50", "^BSESN": "SENSEX", "^NSEBANK": "BANK NIFTY", "^CNXIT": "NIFTY IT", "^INDIAVIX": "INDIA VIX", "^FTSE": "FTSE 100", "^N225": "NIKKEI", "^GDAXI": "DAX", "^HSI": "HANG SENG", "^VIX": "VIX", "GC=F": "GOLD", "SI=F": "SILVER", "HG=F": "COPPER", "CL=F": "US OIL", "BZ=F": "BRENT", "NG=F": "GAS", "ZW=F": "WHEAT", "KC=F": "COFFEE", "CC=F": "COCOA" };
export const short = (s: string) => NICK[s] ?? s.replace(/-USD$|\.(NS|BO|L|DE|PA|MI|T|HK|KS|SI|AX|TO)$/, "").replace(/^([A-Z]{3})([A-Z]{3})=X$/, "$1/$2").replace(/=X$/, "").replace("^", "");

export const isIndia = (s: string) => /\.(NS|BO)$/.test(s);
export const isFx = (s: string) => s.endsWith("=X");
export const isGoods = (s: string) => s.endsWith("=F");
/** Smallest amount you can trade. India and most of the world sell whole shares only. */
export const lotOf = (s: string) => (s in CRYPTO ? 0.000001 : isFx(s) ? 1 : isGoods(s) ? 0.01 : s.includes(".") ? 1 : 0.0001);
export const unitOf = (s: string, n = 2) => { const one = n === 1; return s in CRYPTO ? short(s) : isFx(s) ? s.slice(0, 3) : isGoods(s) ? (one ? "unit" : "units") : one ? "share" : "shares"; };
export const regionOf = (s: string) => { const l = listing(s); return s in CRYPTO ? "Crypto" : isIndia(s) ? "India" : isFx(s) ? "Currencies" : isGoods(s) ? "Commodities" : l?.k === "World" ? l.g! : s.includes(".") ? "World" : "US"; };
export const sectorOf = (s: string) => { const l = listing(s); return s in CRYPTO ? "Crypto" : isFx(s) ? "Currencies" : isGoods(s) ? "Commodities" : l?.k === "ETF" ? "Funds" : l?.k === "World" ? "Foreign shares" : l?.g ?? "Other"; };

export const DEFAULT_WATCH = ["RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "NIFTYBEES.NS", "NVDA", "AAPL", "TSLA", "SPY", "BTC-USD", "ETH-USD"];
export function search(q: string): Listing[] {
  const t = q.trim().toLowerCase();
  if (!t) return LISTINGS;
  const rank = (l: Listing) => { const n = l.n.toLowerCase(), s = l.s.toLowerCase(); return short(l.s).toLowerCase() === t ? 0 : s.startsWith(t) || short(l.s).toLowerCase().startsWith(t) ? 1 : n.startsWith(t) ? 2 : n.includes(` ${t}`) ? 3 : n.includes(t) || s.includes(t) ? 4 : l.k.toLowerCase().includes(t) || l.g?.toLowerCase().includes(t) ? 5 : 9; };
  return LISTINGS.map((l) => [rank(l), l] as const).filter(([r]) => r < 9).sort((a, b) => a[0] - b[0]).map(([, l]) => l);
}

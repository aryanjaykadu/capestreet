import { mend, type Glance, type Period, type Point } from "./glance";

/** Real prices. Crypto comes straight from Coinbase, everything else from Yahoo through our own API. */
export interface Quote {
  symbol: string; name: string; price: number; prevClose: number; changePct: number; currency: string; at: number; source: string;
  /** True only when prices stream in as trades happen. */
  live: boolean;
  /** When a trade last streamed in for this one. */ flow?: number;
  /** New shares for each old one, on the day a share splits. There's no fair change to show that day. */ split?: number;
  open?: boolean; opensAt?: number; /** Today's trading session. */ start?: number; end?: number; hi?: number; lo?: number; vol?: number; yhi?: number; ylo?: number; exchange?: string; spark?: number[];
}
/** How far a price has moved since the last close, in percent. */
export const moved = (q: Pick<Quote, "prevClose" | "split">, price: number) => (q.split ? 0 : (price / q.prevClose - 1) * 100);
export interface PriceBar { t: number; o: number; h: number; l: number; c: number; v: number; }
export type Range = "1d" | "5d" | "1mo" | "6mo" | "1y" | "5y";

export const CRYPTO: Record<string, string> = {
  "BTC-USD": "Bitcoin", "ETH-USD": "Ethereum", "SOL-USD": "Solana", "XRP-USD": "XRP", "DOGE-USD": "Dogecoin", "ADA-USD": "Cardano", "AVAX-USD": "Avalanche", "LINK-USD": "Chainlink", "LTC-USD": "Litecoin", "BCH-USD": "Bitcoin Cash", "DOT-USD": "Polkadot", "SUI-USD": "Sui", "NEAR-USD": "NEAR", "UNI-USD": "Uniswap", "AAVE-USD": "Aave", "SHIB-USD": "Shiba Inu",
};
export const isCrypto = (s: string) => s in CRYPTO;
const CB = "https://api.exchange.coinbase.com";
const get = async (url: string) => { const r = await fetch(url, { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };

/** Coinbase sends candles newest first as [time, low, high, open, close, volume]. */
export const parseCandles = (rows: number[][]): PriceBar[] => rows.map(([t, l, h, o, c, v]) => ({ t, o, h, l, c, v })).sort((a, b) => a.t - b.t);

export function parseCryptoStats(symbol: string, s: { open: string; last: string; high?: string; low?: string; volume?: string }, candles: number[][] = [], now = Date.now()): Quote | null {
  const price = +s.last, prevClose = +s.open;
  if (!(price > 0) || !(prevClose > 0)) return null;
  return { symbol, name: CRYPTO[symbol] ?? symbol, price, prevClose, changePct: (price / prevClose - 1) * 100, currency: "USD", at: now, source: "Coinbase", live: true, open: true, exchange: "Coinbase", ...(s.high && s.low ? { hi: +s.high, lo: +s.low } : {}), ...(s.volume ? { vol: +s.volume } : {}), spark: parseCandles(candles).slice(-48).filter((_, i) => i % 2 === 0).map((b) => b.c) };
}

async function cryptoQuote(symbol: string) {
  const start = new Date(Date.now() - 86_400_000).toISOString(), end = new Date().toISOString();
  const [s, c] = await Promise.all([get(`${CB}/products/${symbol}/stats`), get(`${CB}/products/${symbol}/candles?granularity=3600&start=${start}&end=${end}`).catch(() => [])]);
  return parseCryptoStats(symbol, s, c);
}

/** Resolves with the quotes that could be read. A symbol with no real price is left out, never guessed. */
export async function getQuotes(symbols: string[]): Promise<Quote[]> {
  const list = [...new Set(symbols.map((s) => s.toUpperCase()))];
  const coins = list.filter(isCrypto), rest = list.filter((s) => !isCrypto(s));
  const [a, b] = await Promise.all([
    Promise.all(coins.map((s) => cryptoQuote(s).catch(() => null))),
    rest.length ? get(`/api/quotes?symbols=${encodeURIComponent(rest.sort().join(","))}`).then((r) => r.quotes as Quote[], () => []) : [],
  ]);
  const by = new Map([...a, ...b].filter((q): q is Quote => !!q).map((q) => [q.symbol, q]));
  return list.flatMap((s) => by.get(s) ?? []);
}

export interface Hit { s: string; n: string; x: string; t: string; g?: string; }
/** Looks a name up across every exchange the price source covers. */
export const findSymbols = (q: string): Promise<Hit[]> => get(`/api/search?q=${encodeURIComponent(q)}`).then((r) => r.hits as Hit[]);
export interface CorpEvent { t: number; /** Cash paid per share, in the share's own currency. */ cash?: number; /** New shares for each old one. */ split?: number; }
export const getEvents = (symbol: string): Promise<CorpEvent[]> => get(`/api/events?symbol=${encodeURIComponent(symbol)}`).then((r) => r.events as CorpEvent[]);

const CB_RANGE: Record<Range, [days: number, step: number]> = { "1d": [1, 300], "5d": [5, 3600], "1mo": [30, 21600], "6mo": [182, 86400], "1y": [365, 86400], "5y": [1825, 86400] };

/** Rolls daily bars into weekly ones. */
export function weekly(bars: PriceBar[]): PriceBar[] {
  const out: PriceBar[] = [];
  for (const b of bars) {
    const w = Math.floor((b.t + 259_200) / 604_800), last = out[out.length - 1];
    if (last && Math.floor((last.t + 259_200) / 604_800) === w) { last.h = Math.max(last.h, b.h); last.l = Math.min(last.l, b.l); last.c = b.c; last.v += b.v; } else out.push({ ...b });
  }
  return out;
}

const cache = new Map<string, { at: number; bars: Promise<PriceBar[]> }>();
/** Oldest bar first, `t` in seconds. Resolves to an empty list when there is no data. */
export function getHistory(symbol: string, range: Range): Promise<PriceBar[]> {
  const s = symbol.toUpperCase(), key = `${s}|${range}`, hit = cache.get(key);
  if (hit && Date.now() - hit.at < (range === "1d" ? 30_000 : 300_000)) return hit.bars;
  const bars = (isCrypto(s) ? cryptoHistory(s, range) : get(`/api/history?symbol=${encodeURIComponent(s)}&range=${range}`).then((r) => mend(s, r.bars as PriceBar[]))).catch(() => { cache.delete(key); return []; });
  cache.set(key, { at: Date.now(), bars });
  return bars;
}
async function cryptoHistory(s: string, range: Range) {
  const [days, step] = CB_RANGE[range], end = Date.now(), span = 290 * step * 1000, from = end - days * 86_400_000;
  const parts: [number, number][] = [];
  for (let a = from; a < end; a += span) parts.push([a, Math.min(end, a + span)]);
  const rows = await Promise.all(parts.map(([a, b]) => get(`${CB}/products/${s}/candles?granularity=${step}&start=${new Date(a).toISOString()}&end=${new Date(b).toISOString()}`) as Promise<number[][]>));
  const bars = [...new Map(parseCandles(rows.flat()).map((b) => [b.t, b])).values()];
  return range === "5y" ? weekly(bars) : bars;
}

/** Sums for up to forty names over one period. */
export const getGlances = (symbols: string[], period: Period): Promise<{ glances: Glance[]; missing: string[] }> => get(`/api/glance?symbols=${encodeURIComponent(symbols.join(","))}&range=${period}`);
export interface Closes { symbol: string; currency: string; days: Point[]; }
const closes = new Map<string, { at: number; v: Promise<Closes[]> }>();
/** Five years of daily closes for up to five names. One answer covers every period, so switching is instant. */
export function getCloses(symbols: string[]): Promise<Closes[]> {
  const key = symbols.join(","), hit = closes.get(key); if (hit && Date.now() - hit.at < 600_000) return hit.v;
  const v = get(`/api/glance?symbols=${encodeURIComponent(key)}&range=5y&full=1`).then((r) => r.glances as Closes[]); v.catch(() => closes.delete(key));
  if (closes.size > 40) closes.clear(); closes.set(key, { at: Date.now(), v }); return v;
}

export interface Tick { symbol: string; price: number; at: number; }
export function parseTick(raw: string): Tick | null {
  try {
    const m = JSON.parse(raw) as { type?: string; product_id?: string; price?: string; time?: string };
    const price = Number(m.price), at = Date.parse(m.time ?? "");
    return m.type === "ticker" && m.product_id && price > 0 && at ? { symbol: m.product_id, price, at } : null;
  } catch { return null; }
}

/** Streams real crypto trades and reconnects by itself. Returns a stop function. */
export function streamCrypto(symbols: string[], onTick: (t: Tick) => void, onStatus: (up: boolean) => void): () => void {
  let ws: WebSocket | null = null, tries = 0, stopped = false, timer = 0, heard = Date.now();
  const connect = () => {
    if (stopped) return;
    ws = new WebSocket("wss://ws-feed.exchange.coinbase.com");
    ws.onopen = () => { heard = Date.now(); ws?.send(JSON.stringify({ type: "subscribe", product_ids: symbols, channels: ["ticker", "heartbeat"] })); };
    ws.onmessage = (e) => { heard = Date.now(); const t = parseTick(e.data as string); if (t) { tries = 0; onStatus(true); onTick(t); } };
    ws.onclose = () => { onStatus(false); if (!stopped) timer = window.setTimeout(connect, Math.min(20_000, 800 * 2 ** tries++)); };
    ws.onerror = () => ws?.close();
  };
  if (symbols.length) connect();
  // A socket can die without closing. Heartbeats arrive every second, so silence means it's gone.
  const watch = window.setInterval(() => { if (ws?.readyState === WebSocket.OPEN && Date.now() - heard > 15_000) ws.close(); }, 5000);
  return () => { stopped = true; clearTimeout(timer); clearInterval(watch); ws?.close(); };
}

import { mendDays, newest, suspicious, unsplit, type Point } from "../../src/trade/glance.js";
/** Reads delayed stock, ETF, index and currency prices from Yahoo's chart endpoint. No key needed. */
export const RANGES = { "1d": "5m", "5d": "15m", "1mo": "60m", "6mo": "1d", "1y": "1d", "5y": "1wk" } as const;
export type RangeId = keyof typeof RANGES;
export const okSymbol = (s: string) => /^[A-Z0-9^][A-Z0-9.&=-]{0,19}$/.test(s);

export interface ApiQuote { symbol: string; name: string; price: number; prevClose: number; changePct: number; currency: string; at: number; source: string; live: boolean; open: boolean; opensAt?: number; start?: number; end?: number; hi?: number; lo?: number; vol?: number; yhi?: number; ylo?: number; exchange: string; spark: number[]; /** New shares for each old one, on the day a share splits. Yesterday's price means nothing that day. */ split?: number; }
export interface ApiBar { t: number; o: number; h: number; l: number; c: number; v: number; }

type Num = number | null | undefined;
export interface YahooChart {
  meta: { symbol: string; currency?: string; shortName?: string; longName?: string; fullExchangeName?: string; regularMarketPrice?: number; regularMarketTime?: number; regularMarketDayHigh?: number; regularMarketDayLow?: number; regularMarketVolume?: number; fiftyTwoWeekHigh?: number; fiftyTwoWeekLow?: number; previousClose?: number; chartPreviousClose?: number; currentTradingPeriod?: { regular?: { start: number; end: number } } };
  timestamp?: number[];
  events?: YahooEvents;
  indicators: { quote: { open?: Num[]; high?: Num[]; low?: Num[]; close?: Num[]; volume?: Num[] }[] };
}

/** Yahoo leaves gaps as nulls. A bar with any price missing is dropped, never filled in. */
export function parseBars(r: YahooChart): ApiBar[] {
  const q = r.indicators.quote[0] ?? {};
  return (r.timestamp ?? []).flatMap((t, i) => {
    const o = q.open?.[i], h = q.high?.[i], l = q.low?.[i], c = q.close?.[i];
    return o && h && l && c ? [{ t, o, h, l, c, v: q.volume?.[i] ?? 0 }] : [];
  });
}

/** On a split, the source can take days to redo old prices. Until then a chart shows a crash that never happened, so everything before it is divided here. If the prices already line up, nothing is touched. */
export function evenOut(bars: ApiBar[], splits: YahooEvents["splits"] = {}): ApiBar[] {
  let out = bars; for (const s of Object.values(splits)) { const n = s.numerator / s.denominator, k = out.findIndex((b) => b.t >= s.date); if (!(n > 0) || n === 1 || k < 1) continue; const jump = out[k - 1].c / out[k].o, root = Math.sqrt(n); if (n > 1 ? jump > root : jump < root) out = out.map((b, i) => (i < k ? { t: b.t, o: b.o / n, h: b.h / n, l: b.l / n, c: b.c / n, v: b.v * n } : b)); } return out;
}
/** New shares for each old one if this share split in the session the quote is from. */
export function splitIn(q: Pick<ApiQuote, "start" | "at">, splits: YahooEvents["splits"] = {}): number | undefined { const s = Object.values(splits).find((x) => Math.abs(x.date * 1000 - (q.start ?? q.at)) < 12 * 3_600_000 && x.numerator !== x.denominator); return s && s.numerator / s.denominator; }

export function parseQuote(r: YahooChart, now = Date.now()): ApiQuote | null {
  const m = r.meta, price = m.regularMarketPrice, prev = m.previousClose ?? m.chartPreviousClose;
  if (!price || !m.regularMarketTime || !prev) return null;
  const s = now / 1000, reg = m.currentTradingPeriod?.regular;
  // The schedule alone would call a holiday "open", so the last trade has to be recent too.
  const open = !!reg && s >= reg.start && s < reg.end && s - m.regularMarketTime < 2400;
  const closes = (r.indicators.quote[0]?.close ?? []).filter((c): c is number => !!c), step = Math.max(1, Math.ceil(closes.length / 36));
  return {
    symbol: m.symbol, name: m.shortName || m.longName || m.symbol, price, prevClose: prev, changePct: (price / prev - 1) * 100,
    currency: m.currency ?? "USD", at: m.regularMarketTime * 1000, source: "Yahoo Finance", live: false, open,
    ...(reg && s < reg.start ? { opensAt: reg.start * 1000 } : {}), ...(reg ? { start: reg.start * 1000, end: reg.end * 1000 } : {}),
    ...(m.regularMarketDayHigh && m.regularMarketDayLow ? { hi: m.regularMarketDayHigh, lo: m.regularMarketDayLow } : {}), ...(m.regularMarketVolume ? { vol: m.regularMarketVolume } : {}), ...(m.fiftyTwoWeekHigh && m.fiftyTwoWeekLow ? { yhi: m.fiftyTwoWeekHigh, ylo: m.fiftyTwoWeekLow } : {}), exchange: m.fullExchangeName ?? "",
    spark: closes.filter((_, i) => i % step === 0 || i === closes.length - 1),
  };
}

const cache = new Map<string, { at: number; r: YahooChart | null }>();
export async function chart(symbol: string, range: string, interval: string, ttl: number): Promise<YahooChart | null> {
  const key = `${symbol}|${range}|${interval}`, hit = cache.get(key), now = Date.now();
  if (hit && now - hit.at < ttl) return hit.r;
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}&includePrePost=false&events=split`;
  const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(7000) });
  if (!res.ok && res.status !== 404) throw new Error(`Price source answered ${res.status}`);
  const j = (await res.json()) as { chart?: { result?: YahooChart[] | null } };
  const r = j.chart?.result?.[0] ?? null;
  if (cache.size > 600) cache.clear();
  cache.set(key, { at: now, r });
  return r;
}

const HEAD = { headers: { "user-agent": "Mozilla/5.0" } };
const sparks = new Map<string, { at: number; q: ApiQuote }>();
/** Prices for many symbols at once, twenty to a request, kept for a few seconds so visitors share them. */
export async function sparkQuotes(symbols: string[], ttl = 12_000): Promise<ApiQuote[]> {
  const now = Date.now(), need = symbols.filter((s) => now - (sparks.get(s)?.at ?? 0) > ttl), packs = Array.from({ length: Math.ceil(need.length / 20) }, (_, i) => need.slice(i * 20, i * 20 + 20));
  if (sparks.size > 3000) sparks.clear();
  await Promise.all(packs.map(async (p) => {
    const res = await fetch(`https://query1.finance.yahoo.com/v7/finance/spark?symbols=${p.map(encodeURIComponent).join(",")}&range=1d&interval=15m`, { ...HEAD, signal: AbortSignal.timeout(8000) }).catch(() => null);
    const j = res?.ok ? ((await res.json().catch(() => null)) as { spark?: { result?: { symbol: string; response?: YahooChart[] }[] } } | null) : null;
    for (const x of j?.spark?.result ?? []) { const r = x.response?.[0], q = r && parseQuote(r); if (q) sparks.set(x.symbol, { at: now, q: { ...q, symbol: x.symbol } }); }
  }));
  // A share that seems to jump or crash has often just been split. Those few are looked at again.
  await Promise.all(need.map((s) => sparks.get(s)).filter((x) => x?.at === now && Math.abs(x.q.changePct) > 12 && !/^\^|=/.test(x.q.symbol)).slice(0, 12).map(async (x) => { const r = await chart(x!.q.symbol, "5d", "1d", 3_600_000).catch(() => null), n = r && splitIn(x!.q, r.events?.splits); if (n) x!.q = { ...x!.q, split: n, prevClose: x!.q.price, changePct: 0, spark: x!.q.spark }; }));
  // An older price is still a real one, and it carries its own time. After ten minutes it's left out.
  return symbols.flatMap((s) => { const hit = sparks.get(s); return hit && now - hit.at < 600_000 ? [hit.q] : []; });
}

export interface ApiHit { s: string; n: string; x: string; t: string; g?: string; }
const TYPES: Record<string, string> = { EQUITY: "Share", ETF: "Fund", INDEX: "Index", CURRENCY: "Currency" };
export const parseHits = (rows: { symbol?: string; longname?: string; shortname?: string; exchDisp?: string; quoteType?: string; sector?: string }[]): ApiHit[] =>
  rows.flatMap((r) => (r.symbol && okSymbol(r.symbol) && TYPES[r.quoteType ?? ""] ? [{ s: r.symbol, n: r.longname || r.shortname || r.symbol, x: r.exchDisp ?? "", t: /\bETF\b|BeES|Index Fund/i.test(r.longname || r.shortname || "") ? "Fund" : TYPES[r.quoteType!], ...(r.sector ? { g: r.sector } : {}) }] : []));
export async function findHits(q: string): Promise<ApiHit[]> {
  const res = await fetch(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=20&newsCount=0`, { ...HEAD, signal: AbortSignal.timeout(7000) });
  if (!res.ok) throw new Error(`Search answered ${res.status}`);
  return parseHits(((await res.json()) as { quotes?: [] }).quotes ?? []);
}

export interface ApiEvent { t: number; cash?: number; split?: number; }
export interface YahooEvents { dividends?: Record<string, { amount: number; date: number }>; splits?: Record<string, { date: number; numerator: number; denominator: number }>; }
export const parseEvents = (e: YahooEvents = {}): ApiEvent[] => [
  ...Object.values(e.dividends ?? {}).flatMap((d) => (d.amount > 0 ? [{ t: d.date * 1000, cash: d.amount }] : [])),
  ...Object.values(e.splits ?? {}).flatMap((s) => (s.numerator > 0 && s.denominator > 0 ? [{ t: s.date * 1000, split: s.numerator / s.denominator }] : [])),
].sort((a, b) => a.t - b.t);
export async function findEvents(symbol: string): Promise<ApiEvent[]> {
  const res = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1y&interval=1d&events=div%2Csplit`, { ...HEAD, signal: AbortSignal.timeout(7000) });
  if (!res.ok) throw new Error(`Price source answered ${res.status}`);
  return parseEvents(((await res.json()) as { chart?: { result?: { events?: YahooEvents }[] } }).chart?.result?.[0]?.events);
}

/* ---- Many prices over a longer stretch, for the company list ---- */
/** What to ask for, and how long an answer stays good: minutes for days, hours for years. */
export const SPANS = { "5d": { interval: "15m", keep: 300_000 }, "1mo": { interval: "1d", keep: 900_000 }, "6mo": { interval: "1d", keep: 3_600_000 }, "1y": { interval: "1d", keep: 7_200_000 }, "5y": { interval: "1d", keep: 21_600_000 } } as const;
/** Two coins go by another name at this source. The plain name is a different coin there. */
const ALIAS: Record<string, string> = { "SUI-USD": "SUI20947-USD", "UNI-USD": "UNI7083-USD" };
export interface Closes { currency: string; /** One close a day, oldest first. */ days: Point[]; /** Every price that came back, for drawing. */ line: Point[]; }
const KNOWN = /^\^|=|-USD$/;

/** Turns one answer into daily closes. The source often leaves the newest day empty, so its latest price is put there. */
export function parseCloses(r: YahooChart & { meta: { gmtoffset?: number } }, short: boolean, splits: { at: number; n: number }[] = []): Closes {
  const m = r.meta, close = r.indicators.quote[0]?.close ?? [], pts = (r.timestamp ?? []).flatMap((t, i): Point[] => { const c = close[i]; return c ? [[t, c]] : []; });
  if (short && pts.length && m.chartPreviousClose) pts.unshift([pts[0][0] - 86_400, m.chartPreviousClose]);
  const line = unsplit(pts, splits), price = m.regularMarketPrice ?? 0, at = m.regularMarketTime ?? 0, end = line[line.length - 1];
  if (!short) { const days = newest(line, price, at); return { currency: m.currency ?? "USD", days, line: days }; }
  const days = new Map<number, Point>(), off = m.gmtoffset ?? 0; for (const x of line) days.set(Math.floor((x[0] + off) / 86_400), x);
  if (price && end && at >= end[0]) { days.set(Math.floor((at + off) / 86_400), [at, price]); line[line.length - 1] = [at, price]; }
  return { currency: m.currency ?? "USD", days: [...days.values()], line };
}

const kept = new Map<string, { at: number; v: Closes | null }>();
/** Closes for many symbols, twenty to a request. `shaky` means some couldn't be asked about, so the answer shouldn't be kept for long. */
export async function closes(symbols: string[], range: keyof typeof SPANS): Promise<{ got: Map<string, Closes>; shaky: boolean }> {
  const now = Date.now(), { interval, keep } = SPANS[range], key = (s: string) => `${s}|${range}`, need = symbols.filter((s) => now - (kept.get(key(s))?.at ?? 0) > keep), packs = Array.from({ length: Math.ceil(need.length / 20) }, (_, i) => need.slice(i * 20, i * 20 + 20));
  let shaky = false; if (kept.size > 2000) kept.clear();
  await Promise.all(packs.map(async (p) => {
    const res = await fetch(`https://query1.finance.yahoo.com/v7/finance/spark?symbols=${p.map((s) => encodeURIComponent(ALIAS[s] ?? s)).join(",")}&range=${range}&interval=${interval}`, { ...HEAD, signal: AbortSignal.timeout(12_000) }).catch(() => null);
    const j = res?.ok ? ((await res.json().catch(() => null)) as { spark?: { result?: { symbol: string; response?: YahooChart[] }[] } } | null) : null, rows = j?.spark?.result; if (!rows) { shaky = true; return; }
    const by = new Map(rows.map((x) => [x.symbol, x.response?.[0]]));
    await Promise.all(p.map(async (s) => {
      const r = by.get(ALIAS[s] ?? s); let v = r ? parseCloses(r, range === "5d") : null;
      if (v) v = { ...v, days: mendDays(s, v.days), line: mendDays(s, v.line) };
      // These prices come without split dates, so a share with a huge step in it is looked up by itself. If that fails, it's left out rather than shown as a crash.
      if (r && v && !KNOWN.test(s) && suspicious(v.days)) {
        const e = await chart(s, range, range === "5d" || range === "1mo" ? "1d" : "3mo", 21_600_000).catch(() => undefined); if (!e) { shaky = true; return; }
        const splits = Object.values(e.events?.splits ?? {}).map((x) => ({ at: x.date, n: x.numerator / x.denominator })).sort((a, b) => a.at - b.at);
        if (splits.length) { v = parseCloses(r, range === "5d", splits); v = { ...v, days: mendDays(s, v.days), line: mendDays(s, v.line) }; }
      }
      kept.set(key(s), { at: now, v: v && v.days.length > 1 ? v : null });
    }));
  }));
  // An older answer is still true for its own dates, so it fills in for up to a day.
  return { got: new Map(symbols.flatMap((s) => { const h = kept.get(key(s)); return h?.v && now - h.at < 86_400_000 ? [[s, h.v] as const] : []; })), shaky };
}

export const reply = (data: unknown, status = 200, maxAge = 0) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": status === 200 && maxAge ? `public, max-age=0, s-maxage=${maxAge}, stale-while-revalidate=${maxAge * 2}` : "no-store" } });

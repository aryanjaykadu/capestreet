/** Reads delayed stock, ETF, index and currency prices from Yahoo's chart endpoint. No key needed. */
export const RANGES = { "1d": "5m", "5d": "15m", "1mo": "60m", "6mo": "1d", "1y": "1d", "5y": "1wk" } as const;
export type RangeId = keyof typeof RANGES;
export const okSymbol = (s: string) => /^[A-Z0-9^][A-Z0-9.&=-]{0,19}$/.test(s);

export interface ApiQuote { symbol: string; name: string; price: number; prevClose: number; changePct: number; currency: string; at: number; source: string; live: boolean; open: boolean; opensAt?: number; exchange: string; spark: number[]; }
export interface ApiBar { t: number; o: number; h: number; l: number; c: number; v: number; }

type Num = number | null | undefined;
export interface YahooChart {
  meta: { symbol: string; currency?: string; shortName?: string; longName?: string; fullExchangeName?: string; regularMarketPrice?: number; regularMarketTime?: number; previousClose?: number; chartPreviousClose?: number; currentTradingPeriod?: { regular?: { start: number; end: number } } };
  timestamp?: number[];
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

export function parseQuote(r: YahooChart, now = Date.now()): ApiQuote | null {
  const m = r.meta, price = m.regularMarketPrice, prev = m.previousClose ?? m.chartPreviousClose;
  if (!price || !m.regularMarketTime || !prev) return null;
  const s = now / 1000, reg = m.currentTradingPeriod?.regular;
  // The schedule alone would call a holiday "open", so the last trade has to be recent too.
  const open = !!reg && s >= reg.start && s < reg.end && s - m.regularMarketTime < 2400;
  const closes = parseBars(r).map((b) => b.c), step = Math.max(1, Math.ceil(closes.length / 36));
  return {
    symbol: m.symbol, name: m.shortName || m.longName || m.symbol, price, prevClose: prev, changePct: (price / prev - 1) * 100,
    currency: m.currency ?? "USD", at: m.regularMarketTime * 1000, source: "Yahoo Finance", live: false, open,
    ...(reg && s < reg.start ? { opensAt: reg.start * 1000 } : {}), exchange: m.fullExchangeName ?? "",
    spark: closes.filter((_, i) => i % step === 0 || i === closes.length - 1),
  };
}

const cache = new Map<string, { at: number; r: YahooChart | null }>();
export async function chart(symbol: string, range: string, interval: string, ttl: number): Promise<YahooChart | null> {
  const key = `${symbol}|${range}|${interval}`, hit = cache.get(key), now = Date.now();
  if (hit && now - hit.at < ttl) return hit.r;
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}&includePrePost=false`;
  const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(7000) });
  if (!res.ok && res.status !== 404) throw new Error(`Price source answered ${res.status}`);
  const j = (await res.json()) as { chart?: { result?: YahooChart[] | null } };
  const r = j.chart?.result?.[0] ?? null;
  if (cache.size > 600) cache.clear();
  cache.set(key, { at: now, r });
  return r;
}

export const reply = (data: unknown, status = 200, maxAge = 0) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": status === 200 && maxAge ? `public, max-age=0, s-maxage=${maxAge}, stale-while-revalidate=${maxAge * 2}` : "no-store" } });

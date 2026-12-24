/** The sums behind the company list and "Quick analysis". Everything here describes the past. It has no imports, so the server and the tests use the same code. */

/** A moment in seconds, and the closing price then. */
export type Point = [t: number, c: number];
export type Period = "5d" | "1mo" | "6mo" | "1y" | "5y";
export const PERIODS: { id: Period; label: string; /** Finishes "Up 12% ..." */ over: string; ago: string }[] = [
  { id: "5d", label: "5 days", over: "in 5 days", ago: "5 days ago" }, { id: "1mo", label: "1 month", over: "in a month", ago: "a month ago" }, { id: "6mo", label: "6 months", over: "in 6 months", ago: "6 months ago" },
  { id: "1y", label: "1 year", over: "in a year", ago: "a year ago" }, { id: "5y", label: "5 years", over: "in 5 years", ago: "5 years ago" },
];
const MONTHS: Record<Period, number> = { "5d": 0, "1mo": 1, "6mo": 6, "1y": 12, "5y": 60 };
export const periodOf = (p: Period) => PERIODS.find((x) => x.id === p)!;

export interface Glance {
  symbol: string; currency: string;
  /** About forty closes, evenly spaced. */ line: Point[];
  first: number; firstAt: number; last: number; lastAt: number; high: number; highAt: number; low: number; lowAt: number;
  /** The biggest fall from a top, 0 to 1, with that top, its bottom, and when the old price came back (null if it hasn't). */
  fall: number; top: number; topAt: number; bottomAt: number; backAt: number | null;
  /** Days that ended higher, out of `moves` days. */ rose: number; moves: number;
  /** The biggest one-day move, up or down. */ jump: number; jumpAt: number;
  /** The average size of a day's move, ignoring up or down. */ swing: number;
  /** Its prices start later than the period does. */ young?: boolean;
}

const DAY = 86_400, dayOf = (t: number) => Math.floor(t / DAY);
export const ratio = (g: Pick<Glance, "first" | "last">) => g.last / g.first - 1;
const clean = (pts: Point[]) => pts.filter(([t, c]) => Number.isFinite(t) && Number.isFinite(c) && c > 0);
/** Up to `n` points, evenly spaced, always with the first and the last. */
export const thin = (pts: Point[], n = 40): Point[] => (pts.length <= n ? pts : Array.from({ length: n }, (_, i) => pts[Math.round((i * (pts.length - 1)) / (n - 1))]));

/** Midnight at the start of a period. A month back from 31 March is the last day of February. */
export function startOf(p: Period, now: number): number {
  const d = new Date(now * 1000), y = d.getUTCFullYear(), m = d.getUTCMonth() - MONTHS[p], last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return Date.UTC(y, m, Math.min(d.getUTCDate(), last)) / 1000;
}
/** The part of a list of daily closes that belongs to a period. Five days means five moves, so it needs six closes. */
export function cut(days: Point[], p: Period, now: number): Point[] {
  if (p === "5d") return days.slice(-6);
  const from = startOf(p, now); return days.filter(([t]) => t >= from);
}
/** Puts the newest price on the end, or in place of today's unfinished one. */
export function newest(days: Point[], price: number, at: number): Point[] {
  const last = days[days.length - 1]; if (!(price > 0) || !(at > 0) || (last && dayOf(at) < dayOf(last[0]))) return days;
  return last && dayOf(last[0]) === dayOf(at) ? [...days.slice(0, -1), [at, price]] : [...days, [at, price]];
}

/** Sums up daily closes, oldest first. `line` can be a finer set of prices, for drawing only. Null when there's nothing to compare. */
export function glance(days: Point[], o: { symbol?: string; currency?: string; line?: Point[]; period?: Period; now?: number } = {}): Glance | null {
  const p = clean(days); if (p.length < 2) return null;
  const [firstAt, first] = p[0], [lastAt, last] = p[p.length - 1];
  let high = first, highAt = firstAt, low = first, lowAt = firstAt, fall = 0, top = first, topAt = firstAt, bottomAt = firstAt, backAt: number | null = null, peak = first, peakAt = firstAt, rose = 0, moves = 0, jump = 0, jumpAt = firstAt, sum = 0;
  for (let i = 1; i < p.length; i++) {
    const [t, c] = p[i], [was, b] = p[i - 1], move = c / b - 1;
    // After a long break in the data, a move covers many days, so it isn't counted as one day's.
    if (t - was <= 10 * DAY) { moves++; sum += Math.abs(move); if (move > 0) rose++; if (Math.abs(move) > Math.abs(jump)) { jump = move; jumpAt = t; } }
    if (c > high) { high = c; highAt = t; } if (c < low) { low = c; lowAt = t; }
    if (c >= peak) { peak = c; peakAt = t; }
    const drop = 1 - c / peak; if (drop > fall + 1e-12) { fall = drop; top = peak; topAt = peakAt; bottomAt = t; backAt = null; } else if (fall > 0 && backAt === null && c >= top) backAt = t;
  }
  const from = o.period && o.now ? startOf(o.period, o.now) : 0, young = o.period === "5d" ? p.length < 5 : from > 0 && firstAt - from > Math.max(12 * DAY, (o.now! - from) * 0.05);
  return { symbol: o.symbol ?? "", currency: o.currency ?? "USD", line: thin(clean(o.line ?? p)), first, firstAt, last, lastAt, high, highAt, low, lowAt, fall, top, topAt, bottomAt, backAt, rose, moves, jump, jumpAt, swing: moves ? sum / moves : 0, ...(young ? { young } : {}) };
}

/** Moves a glance on to a newer price. One that suddenly looks completely different is a split or a mix-up, so it waits for the next full check. */
export function freshen(g: Glance, price: number, at: number): Glance {
  if (!(price > 0) || !(at > g.lastAt) || Math.abs(price / g.last - 1) > 0.25) return g;
  const n = { ...g, last: price, lastAt: at, line: [...g.line.slice(0, -1), [at, price] as Point] };
  if (price > g.high) { n.high = price; n.highAt = at; } if (price < g.low) { n.low = price; n.lowAt = at; }
  if (g.backAt === null && g.fall > 0 && price >= g.top) n.backAt = at;
  const drop = 1 - price / n.high; if (drop > g.fall) { n.fall = drop; n.top = n.high; n.topAt = n.highAt; n.bottomAt = at; n.backAt = null; }
  return n;
}

/* ---- Old prices that need lining up ---- */
/** The source adjusts old prices for splits by itself, but not when a company hands its holders shares in a business it splits off, and once it got a split half right. The few cases on Cape Street's list are written down here. `keep` is the share of the old price that stayed. */
const MENDS: Record<string, { on: string; keep: number; what?: string }> = {
  "TMPV.NS": { on: "2025-10-14", keep: 395.45 / 660.75, what: "Tata Motors split off its truck and bus business" },
  "VEDL.NS": { on: "2026-04-30", keep: 271.55 / 773.6, what: "Vedanta split off four of its businesses" },
  "TRENT.NS": { on: "2026-01-01", keep: 2 / 3 },
};
export const partedOf = (s: string) => { const m = MENDS[s]; return m?.what ? { at: Date.parse(m.on) / 1000, what: m.what } : null; };
interface Bar { t: number; o: number; h: number; l: number; c: number; v: number; }
/** Scales the prices from before a known date, unless the source has lined them up by now. Works on days or weeks. */
export function mend<B extends Bar>(s: string, bars: B[]): B[] {
  const m = MENDS[s]; if (!m) return bars;
  const on = Date.parse(m.on) / 1000; let k = bars.findIndex((b) => b.t >= on), split = false;
  // In weekly prices, the week that holds the date starts before it.
  if (bars.length > 1 && bars[1].t - bars[0].t > 5 * DAY) { const j = (k < 0 ? bars.length : k) - 1; if (j > 0 && on - bars[j].t < 7 * DAY && bars[j].t < on) { k = j; split = true; } }
  if (k < 1 || bars[k].c / bars[k - 1].c > (1 + m.keep) / 2) return bars;
  return bars.map((b, i) => (i < k ? { ...b, o: b.o * m.keep, h: b.h * m.keep, l: b.l * m.keep, c: b.c * m.keep, v: b.v / m.keep } : i === k && split ? { ...b, o: b.o * m.keep, h: Math.max(b.o * m.keep, b.c), l: Math.min(b.o * m.keep, b.l) } : b));
}
export const mendDays = (s: string, days: Point[]): Point[] => (MENDS[s] ? mend(s, days.map(([t, c]) => ({ t, o: c, h: c, l: c, c, v: 0 }))).map((b) => [b.t, b.c]) : days);
/** Lines up closes around splits. The step usually sits on the split's own date, but the source has been known to leave it earlier. */
export function unsplit(days: Point[], splits: { at: number; n: number }[]): Point[] {
  let out = days;
  for (const { at, n } of splits) {
    if (!(n > 0) || n === 1) continue;
    const step = (i: number) => out[i - 1][1] / out[i][1], root = Math.sqrt(n), here = out.findIndex(([t]) => t >= at);
    let k = here > 0 && (n > 1 ? step(here) > root : step(here) < root) ? here : -1;
    if (k < 0 && Math.abs(Math.log(n)) > 0.35) for (let i = 1; i < (here < 0 ? out.length : here); i++) if (Math.abs(step(i) / n - 1) < 0.05) k = i;
    if (k > 0) { const edge = k; out = out.map(([t, c], i) => (i < edge ? [t, c / n] : [t, c])); }
  }
  return out;
}
/** Whether a list holds a step so big that it may be a split: any size over 28%, or over 12% in the last fortnight. */
export const suspicious = (days: Point[]) => days.some(([t, c], i) => { if (!i) return false; const r = c / days[i - 1][1]; return r < 0.72 || r > 1.4 || (t > days[days.length - 1][0] - 14 * DAY && Math.abs(r - 1) > 0.12); });

/* ---- Longer looks ---- */
/** The same growth as a steady yearly rate. Only makes sense for more than a year. */
export function yearly(g: Pick<Glance, "first" | "last" | "firstAt" | "lastAt">): number | null { const y = (g.lastAt - g.firstAt) / (365.25 * DAY); return y > 1.05 ? (g.last / g.first) ** (1 / y) - 1 : null; }
/** Where the price sits between the lowest close (0) and the highest (1). Null when it never moved. */
export const place = (g: Pick<Glance, "last" | "low" | "high">) => (g.high > g.low ? (g.last - g.low) / (g.high - g.low) : null);
export const below = (g: Glance) => 1 - g.last / g.top;

export interface Year { year: number; change: number; from: number; to: number; /** This year isn't over. */ now?: boolean; /** Prices started during this year. */ part?: boolean; }
/** Each calendar year's change, newest first, counted from the last close of the year before. */
export function years(days: Point[], now: number, young = false): Year[] {
  const p = clean(days), ends = new Map<number, number>(), y = (t: number) => new Date(t * 1000).getUTCFullYear(), out: Year[] = []; if (p.length < 2) return out;
  for (const [t, c] of p) ends.set(y(t), c);
  const born = y(p[0][0]), begun = ends.get(born)!;
  if (young && p[0][1] && begun) out.push({ year: born, change: begun / p[0][1] - 1, from: p[0][1], to: begun, part: true });
  for (const [k, c] of ends) { const was = ends.get(k - 1); if (was) out.push({ year: k, change: c / was - 1, from: was, to: c }); }
  return out.map((x) => (x.year === y(now) ? { ...x, now: true } : x)).sort((a, b) => b.year - a.year);
}
export const grown = (g: Pick<Glance, "first" | "last">, amount = 10_000) => (amount * g.last) / g.first;

/** What another price did over the same dates as this one. Null if it doesn't cover them. */
export function alongside(days: Point[], g: Pick<Glance, "firstAt" | "lastAt">): Glance | null {
  const p = clean(days), a = dayOf(g.firstAt), z = dayOf(g.lastAt), i = p.findLastIndex(([t]) => dayOf(t) <= a), k = p.findLastIndex(([t]) => dayOf(t) <= z);
  return i < 0 || k <= i || a - dayOf(p[i][0]) > 6 || z - dayOf(p[k][0]) > 6 ? null : glance(p.slice(i, k + 1));
}
/** Cuts several lists to the dates they all have, so each one starts at 100 on the same day. */
export function together(all: { symbol: string; currency: string; days: Point[] }[], p: Period, now: number): { from: number; /** Who set the start, if someone's prices began late. */ late?: string; rows: { g: Glance; days: Point[] }[] } | null {
  const c = all.map((x) => ({ ...x, days: cut(clean(x.days), p, now) })).filter((x) => x.days.length > 1); if (!c.length) return null;
  const last = c.reduce((a, b) => (b.days[0][0] > a.days[0][0] ? b : a)), from = last.days[0][0], early = Math.min(...c.map((x) => x.days[0][0]));
  const rows = c.flatMap((x) => { const i = x.days.findLastIndex(([t]) => dayOf(t) <= dayOf(from)), days = x.days.slice(Math.max(0, i)), g = glance(days, { symbol: x.symbol, currency: x.currency, period: p, now }); return g ? [{ g, days }] : []; });
  return rows.length ? { from, ...(p !== "5d" && from - early > 12 * DAY ? { late: last.symbol } : {}), rows } : null;
}

/* ---- Words ---- */
/** A size with no sign: 34%, 3.4%, 1,204%. */
export function size(x: number): string { const a = Math.abs(x) * 100, r = a >= 9.95 ? Math.round(a) : Math.round(a * 10) / 10; return `${r.toLocaleString("en-US")}%`; }
/** The same with its sign, for a column of numbers: +34.2%, −3.1%, +1,204%. */
export function signed(x: number): string { const a = Math.abs(x) * 100, d = a >= 999.5 ? 0 : 1, v = a.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }); return Number(v.replace(/,/g, "")) === 0 ? "0.0%" : `${x < 0 ? "−" : "+"}${v}%`; }
export const monthYear = (t: number) => new Date(t * 1000).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
export const dayText = (t: number, year = true) => new Date(t * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(year ? { year: "numeric" } : {}), timeZone: "UTC" });

/** One sentence in two halves, so each half can be translated by itself. */
export function sentence(g: Glance, p: Period): [string, string] {
  const r = ratio(g), x = periodOf(p), over = g.young ? `since its prices here began in ${monthYear(g.firstAt)}` : x.over, still = Math.abs(r) < (p === "5d" ? 0.003 : 0.01);
  const lead = still ? `Almost where it was ${g.young ? `when its prices here began in ${monthYear(g.firstAt)}` : x.ago},` : r >= 2 ? `Grew to ${(1 + r).toFixed(1)} times its price ${over},` : r >= 1 ? `More than doubled ${over},` : `${r > 0 ? "Up" : "Down"} ${size(r)} ${over},`;
  if (p === "5d" && g.moves) return [lead, `rising on ${g.rose} of ${g.moves} days.`];
  const off = 1 - g.last / g.high, up = g.last / g.low - 1;
  if (still) return [lead, g.fall >= 0.05 ? `after a fall of ${size(g.fall)} in between.` : "with only small moves in between."];
  if (r > 0) return [lead, off >= 0.1 ? `but ${size(off)} below its top.` : g.fall >= 0.05 ? `with a fall of ${size(g.fall)} on the way.` : g.fall >= 0.0005 ? `with no fall bigger than ${size(g.fall)}.` : "without a single fall."];
  return [lead, up >= 0.1 ? `but ${size(up)} above its lowest point.` : up < 0.03 ? "and close to its lowest point." : `with a worst fall of ${size(g.fall)}.`];
}
/** Bumpiness in words, from the size of an average day's move. Whole-market funds sit near 0.7%, big companies near 1.3%, coins near 3%. */
export const bumpy = (swing: number) => (swing < 0.0035 ? "Very calm" : swing < 0.009 ? "Calm" : swing < 0.016 ? "About average" : swing < 0.024 ? "Bumpy" : swing < 0.035 ? "Wild" : "Very wild");

/* ---- Sorting ---- */
export type SortId = "name" | "up" | "down" | "calm" | "wild" | "high" | "low";
export const SORTS: { id: SortId; label: string }[] = [{ id: "name", label: "A to Z" }, { id: "up", label: "Rose most" }, { id: "down", label: "Fell most" }, { id: "calm", label: "Calmest" }, { id: "wild", label: "Wildest" }, { id: "high", label: "Nearest its high" }, { id: "low", label: "Nearest its low" }];
/** Smaller comes first. */
const RANK: Record<Exclude<SortId, "name">, (g: Glance) => number> = { up: (g) => -ratio(g), down: ratio, calm: (g) => g.swing, wild: (g) => -g.swing, high: (g) => -g.last / g.high, low: (g) => g.last / g.low };
/** Names with no numbers yet go last, in order of name. */
export function arrange<T extends { s: string; n: string }>(list: T[], by: SortId, of: (s: string) => Glance | undefined): T[] {
  const az = [...list].sort((a, b) => a.n.localeCompare(b.n, "en", { sensitivity: "base" })); if (by === "name") return az;
  const v = new Map(az.map((l) => { const g = of(l.s); return [l.s, g ? RANK[by](g) : Infinity]; })); return az.sort((a, b) => { const x = v.get(a.s)!, y = v.get(b.s)!; return x === y ? 0 : x - y; });
}
export function middle(xs: number[]): number | null { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }

/** The index a price is usually measured against at home. Coins go against Bitcoin. Currencies and goods have none. */
const HOME: Record<string, [string, string]> = { NS: ["^NSEI", "Nifty 50"], BO: ["^BSESN", "Sensex"], L: ["^FTSE", "FTSE 100"], DE: ["^GDAXI", "DAX"], PA: ["^FCHI", "CAC 40"], MI: ["FTSEMIB.MI", "FTSE MIB"], T: ["^N225", "Nikkei 225"], HK: ["^HSI", "Hang Seng"], KS: ["^KS11", "KOSPI"], SI: ["^STI", "Straits Times"], TO: ["^GSPTSE", "TSX"], AX: ["^AXJO", "ASX 200"], AS: ["^AEX", "AEX"], MC: ["^IBEX", "IBEX 35"], SW: ["^SSMI", "SMI"], SA: ["^BVSP", "Bovespa"], TW: ["^TWII", "TAIEX"] };
export function homeOf(s: string): { s: string; n: string } | null {
  const pair = /-USD$/.test(s) ? ["BTC-USD", "Bitcoin"] : /=[XF]$/.test(s) || /VIX$/.test(s) ? null : s === "^NSEBANK" || s === "^CNXIT" ? HOME.NS : s === "^IXIC" || s === "^DJI" ? ["^GSPC", "S&P 500"] : s[0] === "^" ? null : HOME[/\.([A-Z]+)$/.exec(s)?.[1] ?? ""] ?? (s.includes(".") ? null : ["^GSPC", "S&P 500"]);
  return pair && pair[0] !== s ? { s: pair[0], n: pair[1] } : null;
}

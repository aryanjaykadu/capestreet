/** A small simulated market. The companies are invented and so are the prices. */
export interface Ticker { sym: string; name: string; start: number; vol: number; beta: number; drift: number; hue: string; line: string; }
export const TICKERS: Ticker[] = [
  { sym: "NEST", name: "Nest Egg 500 Fund", start: 120, vol: 0.0008, beta: 1, drift: 0.00006, hue: "#6B9BD1", line: "An index fund. Boring on purpose." },
  { sym: "CHDR", name: "Cheddar Holdings", start: 64, vol: 0.0018, beta: 0.7, drift: 0.00004, hue: "#D9A53C", line: "Steady demand. People like cheese." },
  { sym: "BLUE", name: "Blue Chip Bank", start: 88, vol: 0.002, beta: 1.1, drift: 0.00004, hue: "#5468A8", line: "Earns more when rates rise." },
  { sym: "QNTM", name: "Quantum Acorn", start: 210, vol: 0.0042, beta: 1.7, drift: 0.00009, hue: "#9A86CF", line: "Big profits, promised for 2035." },
  { sym: "PUFF", name: "Puffin Airlines", start: 32, vol: 0.0034, beta: 1.3, drift: 0.00002, hue: "#62B597", line: "Hates expensive fuel." },
  { sym: "MOON", name: "Lunar Dairy", start: 9, vol: 0.0085, beta: 1.6, drift: 0, hue: "#B5527F", line: "No revenue. Great memes." },
];

export interface NewsItem { text: string; hits: Record<string, number>; lesson: string; }
export const NEWS: NewsItem[] = [
  { text: "Central bank raises interest rates", hits: { QNTM: -0.05, BLUE: 0.03, MOON: -0.06, NEST: -0.012 }, lesson: "Far-off profits get discounted harder, so growth stocks usually feel it most." },
  { text: "Fuel prices spike 12%", hits: { PUFF: -0.06, NEST: -0.005 }, lesson: "Fuel is one of an airline's biggest costs." },
  { text: "Lunar Dairy trends on every feed at once", hits: { MOON: 0.14 }, lesson: "Attention moved the price. Nothing about the business changed." },
  { text: "Cheddar Holdings beats earnings, lifts dividend", hits: { CHDR: 0.045 }, lesson: "Beating expectations matters more than the raw number." },
  { text: "Quantum Acorn delays its flagship nut", hits: { QNTM: -0.08 }, lesson: "A high price tag needs high delivery." },
  { text: "Travel bookings hit a record", hits: { PUFF: 0.055, NEST: 0.004 }, lesson: "More seats sold on the same fixed costs means fatter margins." },
  { text: "Inflation cools more than expected", hits: { QNTM: 0.045, NEST: 0.012, MOON: 0.04, BLUE: -0.01 }, lesson: "Lower inflation raises hopes of lower rates." },
  { text: "Founder of Lunar Dairy sells half his shares", hits: { MOON: -0.13 }, lesson: "Insider selling isn't always bad news, but this crowd was running on faith." },
  { text: "Two small banks wobble, depositors nervous", hits: { BLUE: -0.05, NEST: -0.008 }, lesson: "Fear spreads between companies that look alike. That's correlation." },
];

export interface Market { prices: Record<string, number[]>; tick: number; at: number; news: { i: number; tick: number }[]; }
export const TICK_MS = 1600;
const KEEP = 90;

const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

export function newMarket(): Market {
  let m: Market = { prices: Object.fromEntries(TICKERS.map((t) => [t.sym, [t.start]])), tick: 0, at: Date.now(), news: [] };
  for (let i = 0; i < KEEP; i++) m = step(m, i % 34 === 20);
  return m;
}

export function step(m: Market, forceNews = false): Market {
  const world = gauss() * 0.0011;
  const tick = m.tick + 1;
  const sinceNews = tick - (m.news[0]?.tick ?? 0);
  let news = m.news;
  let hits: Record<string, number> = {};
  if (forceNews || (sinceNews > 18 && Math.random() < 0.05)) {
    const recent = new Set(m.news.slice(0, 4).map((n) => n.i));
    const pool = NEWS.map((_, i) => i).filter((i) => !recent.has(i));
    const i = pool[Math.floor(Math.random() * pool.length)];
    hits = NEWS[i].hits;
    news = [{ i, tick }, ...m.news].slice(0, 6);
  }
  const prices = Object.fromEntries(TICKERS.map((t) => {
    const past = m.prices[t.sym];
    const r = t.drift + t.beta * world + t.vol * gauss() + (hits[t.sym] ?? 0);
    return [t.sym, [...past, Math.max(0.05, past[past.length - 1] * Math.exp(r))].slice(-KEEP)];
  }));
  return { prices, tick, at: Date.now(), news };
}

export const last = (m: Market, sym: string) => m.prices[sym][m.prices[sym].length - 1];

export interface Position { qty: number; cost: number; }
export interface Trade { sym: string; side: "buy" | "sell"; qty: number; price: number; at: number; gain?: number; }
export interface Book { cash: number; pos: Record<string, Position>; trades: Trade[]; }
export const START_CASH = 10_000;
export const newBook = (): Book => ({ cash: START_CASH, pos: {}, trades: [] });

/** Returns the new book, or null when the trade isn't possible. */
export function trade(book: Book, side: "buy" | "sell", sym: string, qty: number, price: number): Book | null {
  if (!(qty > 0) || !(price > 0)) return null;
  const held = book.pos[sym] ?? { qty: 0, cost: 0 };
  const pos = { ...book.pos };
  let gain: number | undefined;
  let cash = book.cash;
  if (side === "buy") {
    if (qty * price > cash + 1e-6) return null;
    cash = Math.max(0, cash - qty * price);
    pos[sym] = { qty: held.qty + qty, cost: held.cost + qty * price };
  } else {
    if (qty > held.qty + 1e-9) return null;
    const avg = held.cost / held.qty;
    gain = (price - avg) * qty;
    cash += qty * price;
    const left = held.qty - qty;
    if (left < 1e-6) delete pos[sym];
    else pos[sym] = { qty: left, cost: avg * left };
  }
  return { cash, pos, trades: [{ sym, side, qty, price, at: Date.now(), gain }, ...book.trades].slice(0, 60) };
}

export const worth = (b: Book, m: Market) => b.cash + Object.entries(b.pos).reduce((n, [s, p]) => n + p.qty * last(m, s), 0);
export function biggestShare(b: Book, m: Market) {
  const total = worth(b, m);
  return Object.entries(b.pos).reduce((best, [s, p]) => {
    const share = (p.qty * last(m, s)) / total;
    return share > best.share ? { sym: s, share } : best;
  }, { sym: "", share: 0 });
}

/** Paper trading maths. Pure functions, everything in US dollars. */
export type Side = "buy" | "sell";
export type OrderType = "market" | "limit" | "stop";
/** `px` is the live price in dollars, `at` when it was printed, `open` whether that market is trading. */
export interface Mark { px: number; at: number; open: boolean; }
export type Marks = Record<string, Mark | undefined>;
export interface Position { qty: number; avg: number; }
export interface Order { id: string; sym: string; side: Side; type: OrderType; qty: number; at?: number; placed: number; /** Placed to close a holding, so it must never open a new one. */ exit?: boolean; }
export interface Fill { id: string; sym: string; side: Side; type: OrderType; qty: number; px: number; when: number; gain?: number; note?: string; dead?: boolean; }
export interface Account { id: string; name: string; start: number; cash: number; pos: Record<string, Position>; orders: Order[]; fills: Fill[]; curve: [t: number, v: number][]; realised: number; wins: number; losses: number; }

/** 0.05% between the buying and selling price, half on each side. */
export const SPREAD = 0.0005;
/** Shorts are bought back when your fund drops under this share of what you owe. */
export const MAINTENANCE = 0.3;
const EPS = 1e-6;

export const newAccount = (id: string, name: string, start: number, now = Date.now()): Account => ({ id, name, start, cash: start, pos: {}, orders: [], fills: [], curve: [[now, start]], realised: 0, wins: 0, losses: 0 });
export const fillPrice = (side: Side, px: number) => px * (side === "buy" ? 1 + SPREAD / 2 : 1 - SPREAD / 2);
const px = (a: Account, m: Marks, s: string) => m[s]?.px ?? a.pos[s].avg;
export const equity = (a: Account, m: Marks) => Object.keys(a.pos).reduce((v, s) => v + a.pos[s].qty * px(a, m, s), a.cash);
export const exposure = (a: Account, m: Marks) => Object.keys(a.pos).reduce((v, s) => v + Math.abs(a.pos[s].qty) * px(a, m, s), 0);
/** No borrowing: everything you hold, long and short, has to fit inside what the fund is worth. */
export const buyingPower = (a: Account, m: Marks) => Math.max(0, equity(a, m) - exposure(a, m));
export const signed = (side: Side, qty: number) => (side === "buy" ? qty : -qty);
/** True when the order only shrinks what you hold. Those are free and always allowed. */
export const reduces = (a: Account, o: Pick<Order, "sym" | "side" | "qty">) => { const h = a.pos[o.sym]?.qty ?? 0; return h !== 0 && Math.sign(h) !== Math.sign(signed(o.side, 1)) && o.qty <= Math.abs(h) + EPS; };
/** The most you can trade on one side right now, counting the position you'd close first. */
export function maxQty(a: Account, m: Marks, sym: string, side: Side): number {
  const mark = m[sym]; if (!mark) return 0;
  const h = a.pos[sym]?.qty ?? 0, closing = h !== 0 && Math.sign(h) !== Math.sign(signed(side, 1)) ? Math.abs(h) : 0;
  return closing + (buyingPower(a, m) + closing * mark.px) / (fillPrice("buy", mark.px) * (1 + SPREAD));
}

/** Books a trade at a price. Returns null when the fund can't carry it. */
export function book(a: Account, o: Pick<Order, "id" | "sym" | "side" | "type" | "qty">, price: number, when: number, m: Marks, note?: string): Account | null {
  if (!(o.qty > 0) || !(price > 0)) return null;
  const d = signed(o.side, o.qty), old = a.pos[o.sym] ?? { qty: 0, avg: 0 }, qty = old.qty + d;
  const closed = old.qty !== 0 && Math.sign(old.qty) !== Math.sign(d) ? Math.min(Math.abs(old.qty), o.qty) : 0;
  const gain = closed ? closed * (price - old.avg) * Math.sign(old.qty) : undefined;
  const flat = Math.abs(qty) * price < 0.005;
  const flipped = !flat && closed > 0 && Math.sign(qty) !== Math.sign(old.qty);
  const avg = closed ? (flipped ? price : old.avg) : (Math.abs(old.qty) * old.avg + o.qty * price) / Math.abs(qty);
  const pos = { ...a.pos }; if (flat) delete pos[o.sym]; else pos[o.sym] = { qty, avg };
  const next: Account = {
    ...a, cash: a.cash - d * price, pos, realised: a.realised + (gain ?? 0), wins: a.wins + (gain !== undefined && gain > 0 ? 1 : 0), losses: a.losses + (gain !== undefined && gain <= 0 ? 1 : 0),
    fills: [{ id: o.id, sym: o.sym, side: o.side, type: o.type, qty: o.qty, px: price, when, ...(gain !== undefined ? { gain } : {}), ...(note ? { note } : {}) }, ...a.fills].slice(0, 200),
  };
  if (!reduces(a, o) && exposure(next, m) > equity(next, m) * (1 + SPREAD) + 0.01) return null;
  return next;
}

/** Whether a resting order can trade on this price. */
export function crosses(o: Order, k: Mark): boolean {
  if (!k.open || k.at < o.placed) return false;
  if (o.type === "market") return true;
  if (o.at === undefined) return false;
  if (o.type === "limit") return o.side === "buy" ? fillPrice("buy", k.px) <= o.at : fillPrice("sell", k.px) >= o.at;
  return o.side === "buy" ? k.px >= o.at : k.px <= o.at;
}

/** Checks one symbol's resting orders against one real price. */
export function settle(a: Account, sym: string, m: Marks): { account: Account; filled: Fill[] } {
  const k = m[sym]; if (!k || !a.orders.some((o) => o.sym === sym)) return { account: a, filled: [] };
  let acc = a; const filled: Fill[] = [];
  for (const o of a.orders) {
    if (o.sym !== sym || !crosses(o, k)) continue;
    acc = { ...acc, orders: acc.orders.filter((x) => x.id !== o.id) };
    const price = fillPrice(o.side, k.px), room = maxQty(acc, m, sym, o.side);
    // Prices move while an order waits. A small gap trims the order, a big one cancels it.
    const h = acc.pos[sym]?.qty ?? 0, left = h !== 0 && Math.sign(h) !== Math.sign(signed(o.side, 1)) ? Math.abs(h) : 0;
    const qty = o.exit ? Math.min(o.qty, left) : o.qty <= room ? o.qty : room >= o.qty * 0.8 ? room : 0;
    const done = qty ? book(acc, { ...o, qty }, price, k.at, m, qty < o.qty ? (o.exit ? "Trimmed to what you still held" : "Trimmed to fit your buying power") : undefined) : null;
    if (done) { acc = done; filled.push(done.fills[0]); }
    else acc = { ...acc, fills: [{ id: o.id, sym, side: o.side, type: o.type, qty: o.qty, px: price, when: k.at, note: o.exit ? "Cancelled. Nothing left to close" : "Cancelled. Not enough buying power", dead: true }, ...acc.fills] };
  }
  return { account: acc, filled };
}

/** Buys back every short that has a price once losses eat the safety margin. */
export function marginCall(a: Account, m: Marks): Account | null {
  const shorts = Object.keys(a.pos).filter((s) => a.pos[s].qty < 0 && m[s]?.open);
  const owed = Object.keys(a.pos).filter((s) => a.pos[s].qty < 0).reduce((v, s) => v - a.pos[s].qty * px(a, m, s), 0);
  if (!shorts.length || equity(a, m) >= owed * MAINTENANCE) return null;
  return shorts.reduce((acc, s) => book(acc, { id: `mc${s}${m[s]!.at}`, sym: s, side: "buy", type: "market", qty: -acc.pos[s].qty }, fillPrice("buy", m[s]!.px), m[s]!.at, m, "Margin call. Short bought back") ?? acc, a);
}

export function plot(a: Account, v: number, t: number, gapMs = 60_000): Account {
  const last = a.curve[a.curve.length - 1];
  if (last && t - last[0] < gapMs) return a;
  // Thin older points instead of dropping them, so the curve always starts at day one.
  const curve = a.curve.length >= 300 ? a.curve.filter((_, i) => i === 0 || i % 2 === 0 || i > 260) : a.curve;
  return { ...a, curve: [...curve, [t, v]] };
}
export const winRate = (a: Account) => (a.wins + a.losses ? a.wins / (a.wins + a.losses) : null);

/** Local price to dollars. `perUsd` is how many units of the currency one dollar buys. */
export const toUsd = (price: number, currency: string, perUsd: Record<string, number>) => (currency === "USD" ? price : currency === "GBp" ? (perUsd.GBP ? price / 100 / perUsd.GBP : null) : perUsd[currency] ? price / perUsd[currency] : null);

export const FREE_ORDERS = 10, PACK = 5, PACK_PRICE = 40;
export interface Tokens { day: string; used: number; extra: number; }
export const tokensLeft = (t: Tokens, day: string) => (t.day === day ? Math.max(0, FREE_ORDERS - t.used) + t.extra : FREE_ORDERS + t.extra);
/** Spends today's free orders first, then bought ones. Null when there are none left. */
export function spendToken(t: Tokens, day: string): Tokens | null {
  const now = t.day === day ? t : { day, used: 0, extra: t.extra };
  if (now.used < FREE_ORDERS) return { ...now, used: now.used + 1 };
  return now.extra > 0 ? { ...now, extra: now.extra - 1 } : null;
}
export const LIMITS = { free: { min: 1000, max: 100_000, accounts: 1 }, plus: { min: 1000, max: 10_000_000, accounts: 3 } };

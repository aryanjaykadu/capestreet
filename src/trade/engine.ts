/** Paper trading maths. Pure functions. Every amount is in the account's own currency unless it says otherwise. */
export type Side = "buy" | "sell";
export type OrderType = "market" | "limit" | "stop";
/** `px` is the live price in the account's currency and `lp` in the market's own. `at` is when it was printed, `open` whether that market is trading. */
export interface Mark { px: number; at: number; open: boolean; lp?: number; start?: number; end?: number; }
export type Marks = Record<string, Mark | undefined>;
/** `on` is when a same-day position was opened. */
export interface Position { qty: number; avg: number; on?: number; }
export interface Order {
  id: string; sym: string; side: Side; type: OrderType; qty: number; at?: number; placed: number;
  /** Placed to close a holding, so it must never open a new one. */ exit?: boolean;
  /** Same-day trade: it closes itself when the market does. */ day?: boolean;
  /** `at`, `target` and `stop` are in the market's own currency. */ local?: boolean;
  /** Smallest tradable amount. */ lot?: number;
  /** Exits to place once this fills. */ target?: number; stop?: number;
  /** Orders sharing this cancel each other. */ pair?: string;
}
export interface Fill { id: string; sym: string; side: Side; type: OrderType; qty: number; px: number; when: number; gain?: number; note?: string; dead?: boolean; day?: boolean; fee?: number; /** Dividends: cash paid in. */ paid?: number; }
/** Buys the same amount on a schedule. */
export interface Plan { id: string; sym: string; amount: number; every: "week" | "month"; next: number; made: number; }
export interface Account {
  id: string; name: string; start: number; cash: number; pos: Record<string, Position>; orders: Order[]; fills: Fill[]; curve: [t: number, v: number][]; realised: number; wins: number; losses: number;
  /** Older accounts have none of these. They stay in dollars with no charges. */
  cur?: string; fees?: boolean; charged?: number; plans?: Plan[]; dividends?: number; /** When each holding was last checked for splits and dividends. */ seen?: Record<string, number>;
}
export type FeeOf = (a: Account, o: Pick<Order, "sym" | "side" | "day">, value: number, k: Mark) => number;

/** 0.05% between the buying and selling price, half on each side. */
export const SPREAD = 0.0005;
/** Shorts are bought back when your fund drops under this share of what you owe. */
export const MAINTENANCE = 0.3;
const EPS = 1e-6;

export const newAccount = (id: string, name: string, start: number, now = Date.now(), cur = "USD", fees = false): Account => ({ id, name, start, cash: start, pos: {}, orders: [], fills: [], curve: [[now, start]], realised: 0, wins: 0, losses: 0, cur, fees });
/** Same-day positions are kept apart from long-term ones, so their key carries a mark. */
export const keyOf = (o: { sym: string; day?: boolean }) => (o.day ? `${o.sym}~d` : o.sym);
export const symOf = (key: string) => key.replace(/~d$/, "");
export const isDay = (key: string) => key.endsWith("~d");
export const fillPrice = (side: Side, px: number) => px * (side === "buy" ? 1 + SPREAD / 2 : 1 - SPREAD / 2);
const px = (a: Account, m: Marks, k: string) => m[symOf(k)]?.px ?? a.pos[k].avg;
export const equity = (a: Account, m: Marks) => Object.keys(a.pos).reduce((v, s) => v + a.pos[s].qty * px(a, m, s), a.cash);
export const exposure = (a: Account, m: Marks) => Object.keys(a.pos).reduce((v, s) => v + Math.abs(a.pos[s].qty) * px(a, m, s), 0);
/** No borrowing: everything you hold, long and short, has to fit inside what the fund is worth. */
export const buyingPower = (a: Account, m: Marks) => Math.max(0, equity(a, m) - exposure(a, m));
export const signed = (side: Side, qty: number) => (side === "buy" ? qty : -qty);
export const floorTo = (qty: number, lot = 0) => (lot ? +(Math.floor(qty / lot + 1e-7) * lot).toFixed(6) : qty);
/** True when the order only shrinks what you hold. Those are free and always allowed. */
export const reduces = (a: Account, o: Pick<Order, "sym" | "side" | "qty" | "day">) => { const h = a.pos[keyOf(o)]?.qty ?? 0; return h !== 0 && Math.sign(h) !== Math.sign(signed(o.side, 1)) && o.qty <= Math.abs(h) + EPS; };
/** The most you can trade on one side right now, counting the position you'd close first. `rate` is the share lost to charges. */
export function maxQty(a: Account, m: Marks, sym: string, side: Side, day = false, rate = 0): number {
  const mark = m[sym]; if (!mark) return 0;
  const h = a.pos[keyOf({ sym, day })]?.qty ?? 0, closing = h !== 0 && Math.sign(h) !== Math.sign(signed(side, 1)) ? Math.abs(h) : 0;
  return closing + (buyingPower(a, m) + closing * mark.px) / (fillPrice("buy", mark.px) * (1 + SPREAD + rate));
}

/** Books a trade at a price. Returns null when the fund can't carry it. */
export function book(a: Account, o: Pick<Order, "id" | "sym" | "side" | "type" | "qty" | "day">, price: number, when: number, m: Marks, note?: string, fee = 0): Account | null {
  if (!(o.qty > 0) || !(price > 0)) return null;
  const key = keyOf(o), d = signed(o.side, o.qty), old = a.pos[key] ?? { qty: 0, avg: 0 }, qty = old.qty + d;
  const closed = old.qty !== 0 && Math.sign(old.qty) !== Math.sign(d) ? Math.min(Math.abs(old.qty), o.qty) : 0;
  const gain = closed ? closed * (price - old.avg) * Math.sign(old.qty) : undefined;
  const flat = Math.abs(qty) < EPS || Math.abs(qty) * price < 0.005;
  const flipped = !flat && closed > 0 && Math.sign(qty) !== Math.sign(old.qty);
  const avg = closed ? (flipped ? price : old.avg) : (Math.abs(old.qty) * old.avg + o.qty * price) / Math.abs(qty);
  const pos = { ...a.pos }; if (flat) delete pos[key]; else pos[key] = { qty, avg, ...(o.day ? { on: flipped ? when : old.on ?? when } : {}) };
  const next: Account = {
    ...a, cash: a.cash - d * price - fee, pos, realised: a.realised + (gain ?? 0), wins: a.wins + (gain !== undefined && gain > 0 ? 1 : 0), losses: a.losses + (gain !== undefined && gain <= 0 ? 1 : 0), ...(fee ? { charged: (a.charged ?? 0) + fee } : {}),
    fills: [{ id: o.id, sym: o.sym, side: o.side, type: o.type, qty: o.qty, px: price, when, ...(gain !== undefined ? { gain } : {}), ...(note ? { note } : {}), ...(o.day ? { day: true } : {}), ...(fee ? { fee } : {}) }, ...a.fills].slice(0, 600),
  };
  if (!reduces(a, o) && exposure(next, m) > equity(next, m) * (1 + SPREAD) + 0.01) return null;
  return next;
}

/** Whether a resting order can trade on this price. */
export function crosses(o: Order, k: Mark): boolean {
  if (!k.open || k.at < o.placed) return false;
  if (o.type === "market") return true;
  if (o.at === undefined) return false;
  const p = o.local ? k.lp ?? k.px : k.px;
  if (o.type === "limit") return o.side === "buy" ? fillPrice("buy", p) <= o.at : fillPrice("sell", p) >= o.at;
  return o.side === "buy" ? p >= o.at : p <= o.at;
}

/** Tidies up after a fill: places the target and stop it asked for, and drops orders that no longer have anything to close. */
export function after(a: Account, o: Order, qty: number, when: number): Account {
  let orders = a.orders.filter((x) => x.id !== o.id && !(o.pair && x.pair === o.pair));
  const key = keyOf(o);
  if (!a.pos[key]) orders = orders.filter((x) => !(x.exit && keyOf(x) === key));
  else if (!o.exit && (o.target || o.stop)) {
    const base = { sym: o.sym, side: o.side === "buy" ? ("sell" as const) : ("buy" as const), qty, placed: when, exit: true, day: o.day, local: o.local, lot: o.lot, pair: o.id };
    orders = [...(o.target ? [{ ...base, id: `${o.id}t`, type: "limit" as const, at: o.target }] : []), ...(o.stop ? [{ ...base, id: `${o.id}s`, type: "stop" as const, at: o.stop }] : []), ...orders];
  }
  return orders.length === a.orders.length && orders.every((x, i) => x === a.orders[i]) ? a : { ...a, orders };
}

/** Checks one symbol's resting orders against one real price. */
export function settle(a: Account, sym: string, m: Marks, feeOf?: FeeOf): { account: Account; filled: Fill[] } {
  const k = m[sym]; if (!k || !a.orders.some((o) => o.sym === sym)) return { account: a, filled: [] };
  let acc = a; const filled: Fill[] = [];
  for (const o of a.orders) {
    // An earlier fill in this loop may have cancelled its partner.
    if (o.sym !== sym || !acc.orders.includes(o) || !crosses(o, k)) continue;
    acc = { ...acc, orders: acc.orders.filter((x) => x !== o) };
    const price = fillPrice(o.side, k.px), rate = feeOf?.(acc, o, 1e5, k) ?? 0, room = floorTo(maxQty(acc, m, sym, o.side, o.day, rate / 1e5), o.lot);
    // Prices move while an order waits. A small gap trims the order, a big one cancels it.
    const h = acc.pos[keyOf(o)]?.qty ?? 0, left = h !== 0 && Math.sign(h) !== Math.sign(signed(o.side, 1)) ? Math.abs(h) : 0;
    const qty = o.exit ? Math.min(o.qty, left) : o.qty <= room ? o.qty : room >= o.qty * 0.8 ? room : 0;
    const done = qty ? book(acc, { ...o, qty }, price, k.at, m, qty < o.qty ? (o.exit ? "Trimmed to what you still held" : "Trimmed to fit your buying power") : o.pair ? (o.type === "limit" ? "Target reached" : "Stop hit") : undefined, feeOf?.(acc, o, qty * price, k)) : null;
    if (done) { acc = after(done, o, qty, k.at); filled.push(done.fills[0]); }
    else acc = { ...acc, fills: [{ id: o.id, sym, side: o.side, type: o.type, qty: o.qty, px: price, when: k.at, note: o.exit ? "Cancelled. Nothing left to close" : "Cancelled. Not enough buying power", dead: true }, ...acc.fills] };
  }
  return { account: acc, filled };
}

/** Buys back every short that has a price once losses eat the safety margin. */
export function marginCall(a: Account, m: Marks): Account | null {
  const shorts = Object.keys(a.pos).filter((s) => a.pos[s].qty < 0 && m[symOf(s)]?.open);
  const owed = Object.keys(a.pos).filter((s) => a.pos[s].qty < 0).reduce((v, s) => v - a.pos[s].qty * px(a, m, s), 0);
  if (!shorts.length || equity(a, m) >= owed * MAINTENANCE) return null;
  return shorts.reduce((acc, s) => { const k = m[symOf(s)]!; return book(acc, { id: `mc${s}${k.at}`, sym: symOf(s), day: isDay(s), side: "buy", type: "market", qty: -acc.pos[s].qty }, fillPrice("buy", k.px), k.at, m, "Margin call. Short bought back") ?? acc; }, a);
}

/** Same-day positions whose session is over. `same` is true when the current price still belongs to that session. */
export const endedDays = (a: Account, m: Marks, now: number) => Object.keys(a.pos).filter(isDay).flatMap((key) => { const k = m[symOf(key)], on = a.pos[key].on ?? 0; return k?.end !== undefined && k.start !== undefined && (on < k.start || now >= k.end) ? [{ key, on, same: on >= k.start }] : []; });
/** Closes a same-day position and cancels its orders. */
export function closeDay(a: Account, key: string, price: number, when: number, m: Marks, feeOf?: FeeOf): Account {
  const p = a.pos[key]; if (!p) return a;
  const o = { id: `eod${key}${when}`, sym: symOf(key), day: true, side: p.qty > 0 ? ("sell" as const) : ("buy" as const), type: "market" as const, qty: Math.abs(p.qty) }, k = m[o.sym];
  const done = book(a, o, fillPrice(o.side, price), when, m, "Closed when the market did", k && feeOf?.(a, o, o.qty * price, k)) ?? a;
  return { ...done, orders: done.orders.filter((x) => keyOf(x) !== key) };
}

export const later = (t: number, every: Plan["every"]) => { const d = new Date(t); if (every === "week") d.setDate(d.getDate() + 7); else { const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + 1); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); } return d.getTime(); };
/** Makes any regular buys that are due and can trade now. Missed dates aren't made up, because the old price is gone. */
export function runPlans(a: Account, m: Marks, now: number, lotOf: (s: string) => number, feeOf?: FeeOf): { account: Account; filled: Fill[] } {
  let acc = a; const filled: Fill[] = [];
  for (const p of a.plans ?? []) {
    const k = m[p.sym]; if (p.next > now || !k?.open) continue;
    let next = p.next; while (next <= now) next = later(next, p.every);
    const price = fillPrice("buy", k.px), rate = (feeOf?.(acc, { sym: p.sym, side: "buy" }, p.amount, k) ?? 0) / p.amount, qty = floorTo(Math.min(p.amount / (price * (1 + rate)), maxQty(acc, m, p.sym, "buy", false, rate)), lotOf(p.sym));
    const o = { id: `${p.id}-${p.next}`, sym: p.sym, side: "buy" as const, type: "market" as const, qty }, done = qty > 0 ? book(acc, o, price, k.at, m, "Regular buy", feeOf?.(acc, o, qty * price, k)) : null;
    if (done) { acc = done; filled.push(done.fills[0]); }
    else acc = { ...acc, fills: [{ ...o, qty: 0, px: price, when: now, note: buyingPower(acc, m) < price ? "Regular buy skipped. Not enough free cash" : "Regular buy skipped. The amount is less than one share", dead: true }, ...acc.fills] };
    acc = { ...acc, plans: acc.plans!.map((x) => (x.id === p.id ? { ...x, next, made: x.made + (done ? 1 : 0) } : x)) };
  }
  return { account: acc, filled };
}

/** Applies a split or dividend to what was held on that day. `rate` turns the share's currency into the account's. */
export function corporate(a: Account, sym: string, e: { t: number; cash?: number; split?: number }, rate: number, lot = 0): Account {
  const p = a.pos[sym]; if (!p) return a;
  const since = a.fills.filter((f) => f.sym === sym && !f.day && !f.dead && !f.paid && f.when >= e.t).reduce((n, f) => n + signed(f.side, f.qty), 0), held = p.qty - since;
  if (Math.abs(held) < EPS) return a;
  const base = { id: `${e.split ? "split" : "div"}${sym}${e.t}`, sym, side: "buy" as const, type: "market" as const, when: e.t };
  if (a.fills.some((f) => f.id === base.id)) return a;
  if (e.split) {
    // Any part-share left over is paid out at cost, the way registrars do it.
    const raw = held * e.split, kept = Math.sign(raw) * floorTo(Math.abs(raw), lot), avg = p.avg / e.split, qty = kept + since;
    if (Math.abs(qty) < EPS) return a;
    return { ...a, cash: a.cash + (raw - kept) * avg, pos: { ...a.pos, [sym]: { ...p, qty, avg: (held * p.avg + since * p.avg) / (raw + since) } }, orders: a.orders.map((o) => (o.sym === sym && o.placed < e.t ? { ...o, qty: floorTo(o.qty * e.split!, lot), ...(o.at ? { at: o.at / e.split! } : {}), ...(o.target ? { target: o.target / e.split! } : {}), ...(o.stop ? { stop: o.stop / e.split! } : {}) } : o)), fills: [{ ...base, qty: Math.abs(kept), px: avg, note: `Share split, ${+e.split.toFixed(3)} for 1`, dead: true }, ...a.fills] };
  }
  const paid = held * (e.cash ?? 0) * rate;
  return paid ? { ...a, cash: a.cash + paid, dividends: (a.dividends ?? 0) + paid, fills: [{ ...base, qty: Math.abs(held), px: (e.cash ?? 0) * rate, paid, note: paid > 0 ? "Dividend" : "Dividend owed on a short" }, ...a.fills] } : a;
}

/** What today did to each holding. Shares bought today count from the price you paid. */
export function dayGain(a: Account, key: string, last: number, prev: number, since: number): number {
  const p = a.pos[key]; if (!p) return 0;
  const fresh = a.fills.filter((f) => f.sym === symOf(key) && !!f.day === isDay(key) && !f.dead && !f.paid && f.when >= since).reduce((n, f) => n + signed(f.side, f.qty), 0);
  const newer = Math.sign(fresh) === Math.sign(p.qty) ? Math.sign(p.qty) * Math.min(Math.abs(fresh), Math.abs(p.qty)) : 0;
  return (p.qty - newer) * (last - prev) + newer * (last - p.avg);
}

export function plot(a: Account, v: number, t: number, gapMs = 60_000): Account {
  const last = a.curve[a.curve.length - 1];
  if (last && t - last[0] < gapMs) return a;
  // Thin older points instead of dropping them, so the curve always starts at day one.
  const curve = a.curve.length >= 300 ? a.curve.filter((_, i) => i === 0 || i % 2 === 0 || i > 260) : a.curve;
  return { ...a, curve: [...curve, [t, v]] };
}
export const winRate = (a: Account) => (a.wins + a.losses ? a.wins / (a.wins + a.losses) : null);

/** Local price to dollars. `perUsd` is how many units of the currency one dollar buys. Pence and US cents are hundredths. */
export function toUsd(price: number, currency: string, perUsd: Record<string, number>): number | null {
  if (currency === "USD") return price;
  if (currency === "USX") return price / 100;
  const cur = currency === "GBp" ? "GBP" : currency, r = perUsd[cur];
  return r ? price / (currency === "GBp" ? 100 : 1) / r : null;
}
export function convert(n: number, from: string, to: string, perUsd: Record<string, number>): number | null {
  if (from === to) return n;
  const d = toUsd(n, from, perUsd);
  return d === null ? null : to === "USD" ? d : perUsd[to] ? d * perUsd[to] : null;
}

export const FREE_ORDERS = 10, PACK = 5, PACK_PRICE = 40;
export interface Tokens { day: string; used: number; extra: number; }
export const tokensLeft = (t: Tokens, day: string, each: number = FREE_ORDERS) => (t.day === day ? Math.max(0, each - t.used) + t.extra : each + t.extra);
/** Spends today's free orders first, then bought ones. Null when there are none left. */
export function spendToken(t: Tokens, day: string, each: number = FREE_ORDERS): Tokens | null {
  const now = t.day === day ? t : { day, used: 0, extra: t.extra };
  if (now.used < each) return { ...now, used: now.used + 1 };
  return now.extra > 0 ? { ...now, extra: now.extra - 1 } : null;
}
/** In dollars. Other currencies multiply by their own scale. */
export const LIMITS = { free: { min: 1000, max: 100_000, accounts: 2 }, plus: { min: 1000, max: 10_000_000, accounts: 6 } };

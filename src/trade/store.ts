import { useEffect, useMemo } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { PERKS } from "../data/capes";
import { capeOf, dayKey, useGame } from "../store";
import { useNav } from "../nav";
import { buzz, play } from "../lib/juice";
import { getEvents, getHistory, getQuotes, isCrypto, streamCrypto, type Quote } from "./feed";
import { listenTo } from "./stream";
import { DEFAULT_WATCH, FOUND, isFx, isIndia, lotOf, short, tradable, type Listing } from "./symbols";
import { charges, totalOf } from "./fees";
import { currency, minor, money } from "./format";
import { LIMITS, PACK, PACK_PRICE, after, book, closeDay, convert, corporate, endedDays, equity, fillPrice, marginCall, newAccount, plot, reduces, runPlans, settle, spendToken, symOf, type Account, type FeeOf, type Fill, type Mark, type Marks, type Order, type Plan, type Tokens } from "./engine";

interface FeedState { quotes: Record<string, Quote>; perUsd: Record<string, number>; stream: boolean; loaded: boolean; missing: string[]; }
/** Prices are never saved. After a reload nothing shows until a real one arrives. */
export const useFeed = create<FeedState>()(() => ({ quotes: {}, perUsd: {}, stream: false, loaded: false, missing: [] }));

export function markOf(q: Quote | undefined, perUsd: Record<string, number>, cur = "USD"): Mark | undefined {
  const px = q && convert(q.price, q.currency, cur, perUsd);
  return q && px ? { px, at: q.at, open: q.open !== false, lp: q.price, start: q.start, end: q.end } : undefined;
}
export const marksOf = (f: Pick<FeedState, "quotes" | "perUsd">, cur = "USD", only?: string[]): Marks => Object.fromEntries((only ?? Object.keys(f.quotes)).map((s) => [s, markOf(f.quotes[s], f.perUsd, cur)]));
export const curOf = (a: Account) => a.cur ?? "USD";
export const heldSyms = (a: Account) => [...new Set([...Object.keys(a.pos).map(symOf), ...a.orders.map((o) => o.sym), ...(a.plans ?? []).map((p) => p.sym)])];

/** Charges for a trade, in the account's currency. Accounts that opted out pay none. */
export const feeOf: FeeOf = (a, o, value, k) => {
  if (!a.fees || !k.lp) return 0;
  const rate = k.px / k.lp, q = useFeed.getState().quotes[o.sym];
  return totalOf(charges(o.sym, o.side, value / rate, !!o.day, !!q && minor(q.currency)[0] !== curOf(a))) * rate;
};

export interface Alert { id: string; sym: string; at: number; up: boolean; }
interface TradeState {
  accounts: Account[]; active: string; watch: string[]; tokens: Tokens; known: Record<string, Listing>; alerts: Alert[];
  open: (name: string, start: number, cur?: string, fees?: boolean) => boolean; close: (id: string) => void; pick: (id: string) => void; tune: (id: string, p: Partial<Pick<Account, "name" | "fees">>) => void;
  star: (sym: string) => void; learnName: (l: Listing) => void;
  place: (o: Omit<Order, "id" | "placed">) => string | null; cancel: (id: string) => void; buyTokens: () => boolean;
  plan: (p: Omit<Plan, "id" | "made">) => void; unplan: (id: string) => void; warn: (sym: string, at: number, up: boolean) => void; unwarn: (id: string) => void;
}
let seq = 0;
const id = () => `${Date.now().toString(36)}${(seq++).toString(36)}`;
const paid = (n: number) => { if (n) useGame.getState().reward({ xp: 5 * n, quest: "trade" }); };
const cheer = (fs: Fill[]) => {
  if (!fs.length) return;
  const f = fs[0]; play(f.side === "buy" ? "buy" : "sell");
  useNav.getState().open({ toast: `${f.side === "buy" ? "Bought" : "Sold"} ${f.qty < 10 ? +f.qty.toFixed(4) : +f.qty.toFixed(2)} ${short(f.sym)}${fs.length > 1 ? ` and ${fs.length - 1} more` : ""}.` });
};

export const useTrade = create<TradeState>()(persist((set, get) => {
  const edit = (accId: string, f: (a: Account) => Account) => set((s) => ({ accounts: s.accounts.map((a) => (a.id === accId ? f(a) : a)) }));
  return {
    accounts: [], active: "", watch: DEFAULT_WATCH, tokens: { day: "", used: 0, extra: 0 }, known: {}, alerts: [],
    open: (name, start, cur = "USD", fees = true) => {
      const l = LIMITS[capeOf(useGame.getState()) > 1 ? "plus" : "free"], k = currency(cur).scale;
      if (get().accounts.length >= PERKS[capeOf(useGame.getState())].accounts || start < l.min * k || start > l.max * k) return false;
      const a = newAccount(id(), name, start, Date.now(), cur, fees);
      set((s) => ({ accounts: [...s.accounts, a], active: a.id }));
      return true;
    },
    close: (x) => set((s) => { const accounts = s.accounts.filter((a) => a.id !== x); return { accounts, active: s.active === x ? accounts[0]?.id ?? "" : s.active }; }),
    pick: (active) => set({ active }),
    tune: (x, p) => edit(x, (a) => ({ ...a, ...p })),
    star: (sym) => set((s) => ({ watch: s.watch.includes(sym) ? s.watch.filter((x) => x !== sym) : [sym, ...s.watch].slice(0, 60) })),
    learnName: (l) => { FOUND.set(l.s, l); if (!get().known[l.s]) set((s) => ({ known: { ...s.known, [l.s]: l } })); },
    place: (o) => {
      const s = get(), f = useFeed.getState(), acc = s.accounts.find((a) => a.id === s.active);
      if (!acc) return "Open an account first.";
      const marks = marksOf(f, curOf(acc)), k = marks[o.sym];
      if (!tradable(o.sym)) return "This one can only be watched, not traded.";
      if (!k) return "There's no real price for this right now, so the order wasn't placed.";
      if (k.open && Date.now() - k.at > (isCrypto(o.sym) ? 150_000 : 45 * 60_000)) return "That price is too old to trade on. Wait for a fresh one.";
      const exit = reduces(acc, o), each = PERKS[capeOf(useGame.getState())].orders, free = each === Infinity || exit, tokens = free ? s.tokens : spendToken(s.tokens, dayKey(), each);
      if (!exit && o.side === "sell" && isIndia(o.sym) && !o.day) return "Indian rules only let you short within one day. Switch to Same day.";
      if (o.day && !exit && !k.open) return "Same-day trades need the market to be open.";
      if (!tokens) return "You're out of orders for today.";
      const order: Order = { ...o, id: id(), placed: Date.now(), lot: lotOf(o.sym), ...(exit ? { exit, target: undefined, stop: undefined } : {}) };
      if (o.type === "market" && k.open) {
        const price = fillPrice(o.side, k.px), done = book(acc, order, price, Date.now(), marks, undefined, feeOf(acc, o, o.qty * price, k));
        if (!done) return "That's more than your fund can carry.";
        set({ tokens }); edit(acc.id, () => plot(after(done, order, o.qty, Date.now()), equity(done, marks), Date.now(), 0)); paid(1); cheer([done.fills[0]]);
        return null;
      }
      set({ tokens }); edit(acc.id, (a) => ({ ...a, orders: [order, ...a.orders] })); play("tick"); buzz(10);
      return null;
    },
    cancel: (oid) => set((s) => ({ accounts: s.accounts.map((a) => ({ ...a, orders: a.orders.filter((o) => o.id !== oid) })) })),
    buyTokens: () => {
      if (useGame.getState().cheddar < PACK_PRICE) return false;
      useGame.getState().reward({ cheddar: -PACK_PRICE });
      set((s) => ({ tokens: { ...s.tokens, extra: s.tokens.extra + PACK } }));
      return true;
    },
    plan: (p) => edit(get().active, (a) => ({ ...a, plans: [...(a.plans ?? []), { ...p, id: id(), made: 0 }] })),
    unplan: (x) => edit(get().active, (a) => ({ ...a, plans: (a.plans ?? []).filter((p) => p.id !== x) })),
    warn: (sym, at, up) => set((s) => ({ alerts: [{ id: id(), sym, at, up }, ...s.alerts].slice(0, 30) })),
    unwarn: (x) => set((s) => ({ alerts: s.alerts.filter((a) => a.id !== x) })),
  };
}, { name: "capestreet-trade", onRehydrateStorage: () => (s) => { for (const l of Object.values(s?.known ?? {})) FOUND.set(l.s, l); } }));

/** Runs resting orders, regular buys, alerts and margin checks against prices that just arrived. */
export function run(symbols: string[], f: Pick<FeedState, "quotes" | "perUsd">, now = Date.now()) {
  const s = useTrade.getState(); let changed = false; const all: Fill[] = [], by = new Map<string, Marks>();
  const accounts = s.accounts.map((a) => {
    const cur = curOf(a), mine = heldSyms(a); if (!mine.length) return a;
    const marks = by.get(cur) ?? marksOf(f, cur); by.set(cur, marks);
    let acc = a;
    for (const sym of symbols) { const r = settle(acc, sym, marks, feeOf); acc = r.account; all.push(...r.filled); }
    if (acc.plans?.length) { const r = runPlans(acc, marks, now, lotOf, feeOf); acc = r.account; all.push(...r.filled); }
    for (const e of endedDays(acc, marks, now)) if (e.same) { const k = marks[symOf(e.key)]!; acc = closeDay(acc, e.key, k.px, k.at, marks, feeOf); useNav.getState().open({ toast: `Market closed, so your same-day ${short(symOf(e.key))} trade is closed too.` }); }
    const called = marginCall(acc, marks);
    if (called) { acc = called; useNav.getState().open({ toast: "Margin call. Your shorts were bought back." }); play("thunder"); }
    if (Object.keys(acc.pos).every((p) => marks[symOf(p)])) acc = plot(acc, equity(acc, marks), now, acc === a ? 60_000 : 0);
    if (acc !== a) changed = true;
    return acc;
  });
  const rang = s.alerts.filter((x) => { const q = symbols.includes(x.sym) && f.quotes[x.sym]; return q && (x.up ? q.price >= x.at : q.price <= x.at); });
  if (changed || rang.length) useTrade.setState({ ...(changed ? { accounts } : {}), ...(rang.length ? { alerts: s.alerts.filter((x) => !rang.includes(x)) } : {}) });
  if (rang.length) { const x = rang[0]; play("alert"); useNav.getState().open({ toast: `${short(x.sym)} ${x.up ? "rose to" : "fell to"} ${money(x.at, f.quotes[x.sym].currency, x.sym.startsWith("^"))}.` }); }
  if (all.length) { paid(all.length); cheer(all); }
}

/** Things that happened while the app was closed: same-day trades that should have ended, splits and dividends. */
const busy = new Set<string>();
async function catchUp() {
  const now = Date.now(), f = useFeed.getState();
  const edit = (accId: string, g: (a: Account) => Account) => useTrade.setState((s) => ({ accounts: s.accounts.map((a) => (a.id === accId ? g(a) : a)) }));
  for (const a of useTrade.getState().accounts) {
    const cur = curOf(a), marks = marksOf(f, cur, heldSyms(a));
    for (const e of endedDays(a, marks, now)) {
      const sym = symOf(e.key), job = `${a.id}${e.key}`; if (e.same || busy.has(job)) continue;
      busy.add(job);
      const day = new Date(e.on).toDateString(), old = now - e.on < 4.5 * 86_400_000 ? "5d" : "1mo", bars = (await getHistory(sym, old)).filter((b) => new Date(b.t * 1000).toDateString() === day), last = bars[bars.length - 1], k = marks[sym]!;
      edit(a.id, (x) => closeDay(x, e.key, last && k.lp ? last.c * (k.px / k.lp) : k.px, last ? last.t * 1000 : k.at, marks, feeOf));
      busy.delete(job);
    }
    for (const sym of Object.keys(a.pos)) {
      if (sym.includes("~") || isCrypto(sym) || isFx(sym) || sym.endsWith("=F")) continue;
      const seen = a.seen?.[sym] ?? Math.min(now, ...a.fills.filter((x) => x.sym === sym && !x.dead).map((x) => x.when)), job = `${a.id}${sym}ev`, k = marks[sym];
      if (!k?.lp || now - (a.seen?.[sym] ?? 0) < 6 * 3_600_000 || busy.has(job)) continue;
      busy.add(job);
      try {
        const ev = (await getEvents(sym)).filter((e) => e.t > seen && e.t <= now), rate = k.px / k.lp;
        edit(a.id, (x) => ({ ...ev.reduce((y, e) => corporate(y, sym, e, rate, lotOf(sym)), x), seen: { ...x.seen, [sym]: now } }));
        if (ev.length) useNav.getState().open({ toast: `${short(sym)} ${ev[ev.length - 1].split ? "split its shares. Your holding is adjusted" : "paid you a dividend"}.` });
      } catch { /* The source didn't answer. It's tried again with the next prices. */ }
      busy.delete(job);
    }
  }
}

/** Asks for every price on screen again, right now. */
export const refresh = () => pull(Object.keys(useFeed.getState().quotes).filter((s) => !isCrypto(s)).slice(0, 220));

async function pull(symbols: string[]) {
  if (!symbols.length) return;
  const have = useFeed.getState();
  // Every currency on screen needs its dollar rate: the ones prices are quoted in, and the ones accounts are held in.
  const fx = new Set([...symbols.map((s) => (isIndia(s) ? "INR" : have.quotes[s] && minor(have.quotes[s].currency)[0])), ...useTrade.getState().accounts.map(curOf)].filter((c): c is string => !!c && c !== "USD"));
  const got = await getQuotes([...symbols, ...[...fx].map((c) => `${c}=X`)]);
  const perUsd = { ...useFeed.getState().perUsd }, rates = got.filter((q) => /^[A-Z]{3}=X$/.test(q.symbol)), fresh = got.filter((q) => !/^[A-Z]{3}=X$/.test(q.symbol));
  for (const q of rates) perUsd[q.symbol.slice(0, 3)] = q.price;
  const lost = [...new Set(fresh.map((q) => minor(q.currency)[0]))].filter((c) => c !== "USD" && !perUsd[c]);
  if (lost.length) for (const q of await getQuotes(lost.map((c) => `${c}=X`))) perUsd[q.symbol.slice(0, 3)] = q.price;
  // A streamed price is newer than anything a poll returns, so keep it.
  const quotes = { ...useFeed.getState().quotes };
  for (const q of fresh) { const old = quotes[q.symbol]; quotes[q.symbol] = old && old.live && useFeed.getState().stream && old.at > q.at - 5000 ? { ...q, price: old.price, at: old.at, changePct: (old.price / q.prevClose - 1) * 100 } : old && !old.live && old.at > q.at ? { ...q, price: old.price, at: old.at, flow: old.flow, open: old.open, changePct: (old.price / q.prevClose - 1) * 100 } : { ...q, flow: old?.flow }; }
  useFeed.setState((f) => ({ quotes, perUsd, loaded: true, missing: [...f.missing.filter((m) => !symbols.includes(m)), ...symbols.filter((s) => !fresh.some((q) => q.symbol === s) && !quotes[s])] }));
  run(fresh.map((q) => q.symbol), { quotes, perUsd });
  void catchUp();
}

/** Keeps every symbol on screen, held or on order supplied with real prices while the page is visible. */
export function useLiveFeed(symbols: string[]) {
  const key = [...new Set(symbols)].sort().join(",");
  useEffect(() => {
    const list = key.split(",").filter(Boolean), coins = list.filter(isCrypto), rest = list.filter((s) => !isCrypto(s));
    let dead = false; const buf = new Map<string, { last: Quote; lo: number; hi: number }>();
    void pull(list).then(() => !dead && useFeed.setState({ loaded: true }));
    // Prices that stream in, and markets that are shut, only need a look once a minute.
    let round = 0; const slow = setInterval(() => { if (document.hidden) return; const f = useFeed.getState().quotes, all = ++round % 4 === 0; void pull(rest.filter((s) => all || !f[s] || (f[s].open !== false && Date.now() - (f[s].flow ?? 0) > 20_000))); }, 15_000);
    const back = () => { if (!document.hidden) void pull(list); }; document.addEventListener("visibilitychange", back);
    const mute = listenTo(rest, (t) => {
      const q = buf.get(t.symbol)?.last ?? useFeed.getState().quotes[t.symbol]; if (!q || t.hours !== 1 || t.at < q.at || (q.end !== undefined && t.at > q.end + 60_000)) return;
      // A price that suddenly looks completely different is a mix-up, not a trade. The next full check decides.
      if (Math.abs(t.price / q.price - 1) > 0.25) return;
      const last = { ...q, price: t.price, at: t.at, flow: Date.now(), open: true, changePct: (t.price / q.prevClose - 1) * 100, hi: Math.max(q.hi ?? t.price, t.price), lo: Math.min(q.lo ?? t.price, t.price), ...(t.vol ? { vol: t.vol } : {}) }, b = buf.get(t.symbol);
      buf.set(t.symbol, { last, lo: Math.min(b?.lo ?? t.price, t.price), hi: Math.max(b?.hi ?? t.price, t.price) });
    });
    // The day's opening price rolls forward, and this also covers for a dropped stream.
    const coinPoll = setInterval(() => { if (!document.hidden && (!useFeed.getState().stream || Date.now() % 60_000 < 10_000)) void pull(coins); }, 10_000);
    const stop = streamCrypto(coins, (t) => {
      const q = useFeed.getState().quotes[t.symbol]; if (!q) return;
      const last = { ...q, price: t.price, at: t.at, changePct: (t.price / q.prevClose - 1) * 100 }, b = buf.get(t.symbol);
      buf.set(t.symbol, { last, lo: Math.min(b?.lo ?? t.price, t.price), hi: Math.max(b?.hi ?? t.price, t.price) });
    }, (up) => { if (coins.length && useFeed.getState().stream !== up) useFeed.setState({ stream: up }); });
    // Trades arrive many times a second. Paint a few times a second, but test orders against the extremes too.
    const paint = setInterval(() => {
      if (!buf.size) return;
      const now = [...buf.entries()]; buf.clear();
      const f = useFeed.getState(), quotes = { ...f.quotes }; for (const [s, b] of now) quotes[s] = b.last;
      useFeed.setState({ quotes });
      const accounts = useTrade.getState().accounts;
      for (const [s, b] of now) if (accounts.some((a) => a.orders.some((o) => o.sym === s))) for (const price of [b.lo, b.hi]) run([s], { perUsd: f.perUsd, quotes: { ...quotes, [s]: { ...quotes[s], price } } });
      run(now.map(([s]) => s), { quotes, perUsd: f.perUsd });
    }, 400);
    return () => { dead = true; clearInterval(slow); clearInterval(coinPoll); clearInterval(paint); document.removeEventListener("visibilitychange", back); mute(); stop(); };
  }, [key]);
}

/** The open account with its live prices, redrawn only when one of its own prices moves. */
export function useAccount() {
  const acc = useTrade((s) => s.accounts.find((a) => a.id === s.active)), cur = acc ? curOf(acc) : "USD";
  const syms = acc ? heldSyms(acc) : [], sig = useFeed((f) => syms.map((s) => f.quotes[s]?.price ?? "").join() + (f.perUsd[cur] ?? ""));
  const marks = useMemo(() => marksOf(useFeed.getState(), cur, syms), [sig, acc, cur]);
  return { acc, cur, marks, value: acc ? equity(acc, marks) : 0 };
}

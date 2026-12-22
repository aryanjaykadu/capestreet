import { useEffect } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { dayKey, isPlus, useGame } from "../store";
import { useNav } from "../nav";
import { buzz, play } from "../lib/juice";
import { getQuotes, isCrypto, streamCrypto, type Quote } from "./feed";
import { DEFAULT_WATCH, short, tradable } from "./symbols";
import { PACK, PACK_PRICE, book, equity, fillPrice, marginCall, newAccount, plot, reduces, settle, spendToken, toUsd, type Account, type Fill, type Mark, type Marks, type Order, type Tokens } from "./engine";

interface FeedState { quotes: Record<string, Quote>; perUsd: Record<string, number>; stream: boolean; loaded: boolean; missing: string[]; }
/** Prices are never saved. After a reload nothing shows until a real one arrives. */
export const useFeed = create<FeedState>()(() => ({ quotes: {}, perUsd: {}, stream: false, loaded: false, missing: [] }));

export function markOf(q: Quote | undefined, perUsd: Record<string, number>): Mark | undefined {
  const px = q && toUsd(q.price, q.currency, perUsd);
  return q && px ? { px, at: q.at, open: q.open !== false } : undefined;
}
export const marksOf = (f: Pick<FeedState, "quotes" | "perUsd">): Marks => Object.fromEntries(Object.entries(f.quotes).map(([s, q]) => [s, markOf(q, f.perUsd)]));

interface TradeState {
  accounts: Account[]; active: string; watch: string[]; sym: string; tokens: Tokens;
  open: (name: string, start: number) => boolean; close: (id: string) => void; pick: (id: string) => void;
  look: (sym: string) => void; star: (sym: string) => void;
  place: (o: Omit<Order, "id" | "placed">) => string | null; cancel: (id: string) => void; buyTokens: () => boolean;
}
let seq = 0;
const id = () => `${Date.now().toString(36)}${(seq++).toString(36)}`;
const paid = (n: number) => { if (n) useGame.getState().reward({ xp: 5 * n, quest: "trade" }); };
const cheer = (fs: Fill[]) => {
  if (!fs.length) return;
  play("bell"); buzz([20, 40, 20]);
  const f = fs[0]; useNav.getState().open({ toast: `${f.side === "buy" ? "Bought" : "Sold"} ${f.qty < 10 ? +f.qty.toFixed(4) : +f.qty.toFixed(2)} ${short(f.sym)}${fs.length > 1 ? ` and ${fs.length - 1} more` : ""}.` });
};

export const useTrade = create<TradeState>()(persist((set, get) => {
  const edit = (accId: string, f: (a: Account) => Account) => set((s) => ({ accounts: s.accounts.map((a) => (a.id === accId ? f(a) : a)) }));
  return {
    accounts: [], active: "", watch: DEFAULT_WATCH, sym: "BTC-USD", tokens: { day: "", used: 0, extra: 0 },
    open: (name, start) => {
      const plus = isPlus(useGame.getState());
      if (get().accounts.length >= (plus ? 3 : 1) || start < 1000 || start > (plus ? 1e7 : 1e5)) return false;
      const a = newAccount(id(), name, start);
      set((s) => ({ accounts: [...s.accounts, a], active: a.id }));
      return true;
    },
    close: (x) => set((s) => { const accounts = s.accounts.filter((a) => a.id !== x); return { accounts, active: s.active === x ? accounts[0]?.id ?? "" : s.active }; }),
    pick: (active) => set({ active }),
    look: (sym) => set({ sym }),
    star: (sym) => set((s) => ({ watch: s.watch.includes(sym) ? s.watch.filter((x) => x !== sym) : [...s.watch, sym].slice(0, 30) })),
    place: (o) => {
      const s = get(), acc = s.accounts.find((a) => a.id === s.active), marks = marksOf(useFeed.getState()), k = marks[o.sym];
      if (!acc) return "Open an account first.";
      if (!tradable(o.sym)) return "This one can only be watched, not traded.";
      if (!k) return "There's no real price for this right now, so the order wasn't placed.";
      if (k.open && Date.now() - k.at > (isCrypto(o.sym) ? 150_000 : 45 * 60_000)) return "That price is too old to trade on. Wait for a fresh one.";
      const exit = reduces(acc, o), free = isPlus(useGame.getState()) || exit, tokens = free ? s.tokens : spendToken(s.tokens, dayKey());
      if (!tokens) return "You're out of orders for today.";
      const order: Order = { ...o, id: id(), placed: Date.now(), ...(exit ? { exit } : {}) };
      if (o.type === "market" && k.open) {
        const done = book(acc, order, fillPrice(o.side, k.px), Date.now(), marks);
        if (!done) return "That's more than your fund can carry.";
        set({ tokens }); edit(acc.id, () => plot(done, equity(done, marks), Date.now(), 0)); paid(1); cheer([done.fills[0]]);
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
  };
}, { name: "capestreet-trade" }));

/** Runs resting orders and margin checks against prices that just arrived. */
export function run(symbols: string[], marks: Marks) {
  const s = useTrade.getState(); let changed = false; const all: Fill[] = [];
  const accounts = s.accounts.map((a) => {
    let acc = a;
    for (const sym of symbols) { const r = settle(acc, sym, marks); acc = r.account; all.push(...r.filled); }
    const called = marginCall(acc, marks);
    if (called) { acc = called; useNav.getState().open({ toast: "Margin call. Your shorts were bought back." }); play("growl"); }
    if (Object.keys(acc.pos).every((p) => marks[p])) acc = plot(acc, equity(acc, marks), Date.now(), acc === a ? 60_000 : 0);
    if (acc !== a) changed = true;
    return acc;
  });
  if (changed) useTrade.setState({ accounts });
  if (all.length) { paid(all.length); cheer(all); }
}

const FX: Record<string, string> = { INR: "INR=X", GBP: "GBP=X", GBp: "GBP=X", JPY: "JPY=X", EUR: "EUR=X" };
async function pull(symbols: string[]) {
  if (!symbols.length) return;
  const have = useFeed.getState().quotes;
  const fx = new Set(symbols.map((s) => (s.endsWith(".NS") ? "INR" : have[s]?.currency)).filter((c): c is string => !!c && c in FX));
  const got = await getQuotes([...symbols, ...[...fx].map((c) => FX[c])]);
  const perUsd = { ...useFeed.getState().perUsd };
  for (const c of fx) { const q = got.find((x) => x.symbol === FX[c]); if (q) perUsd[c === "GBp" ? "GBP" : c] = q.price; }
  const fresh = got.filter((q) => !q.symbol.endsWith("=X"));
  // A streamed price is newer than anything a poll returns, so keep it.
  const quotes = { ...useFeed.getState().quotes };
  for (const q of fresh) { const old = quotes[q.symbol]; quotes[q.symbol] = old && old.live && useFeed.getState().stream && old.at > q.at - 5000 ? { ...q, price: old.price, at: old.at, changePct: (old.price / q.prevClose - 1) * 100 } : q; }
  useFeed.setState((f) => ({ quotes, perUsd, loaded: true, missing: [...f.missing.filter((m) => !symbols.includes(m)), ...symbols.filter((s) => !fresh.some((q) => q.symbol === s) && !quotes[s])] }));
  run(fresh.map((q) => q.symbol), marksOf({ quotes, perUsd }));
}

/** Keeps every symbol on screen, held or on order supplied with real prices while the page is visible. */
export function useLiveFeed(symbols: string[]) {
  const key = [...new Set(symbols)].sort().join(",");
  useEffect(() => {
    const list = key.split(",").filter(Boolean), coins = list.filter(isCrypto), rest = list.filter((s) => !isCrypto(s));
    let dead = false; const buf = new Map<string, { last: Quote; lo: number; hi: number }>();
    void pull(list).then(() => !dead && useFeed.setState({ loaded: true }));
    const slow = setInterval(() => { if (!document.hidden) void pull(rest); }, 20_000);
    // The day's opening price rolls forward, and this also covers for a dropped stream.
    const coinPoll = setInterval(() => { if (!document.hidden && (!useFeed.getState().stream || Date.now() % 60_000 < 10_000)) void pull(coins); }, 10_000);
    const stop = streamCrypto(coins, (t) => {
      const q = useFeed.getState().quotes[t.symbol]; if (!q) return;
      const last = { ...q, price: t.price, at: t.at, changePct: (t.price / q.prevClose - 1) * 100 }, b = buf.get(t.symbol);
      buf.set(t.symbol, { last, lo: Math.min(b?.lo ?? t.price, t.price), hi: Math.max(b?.hi ?? t.price, t.price) });
    }, (up) => { if (useFeed.getState().stream !== up) useFeed.setState({ stream: up }); });
    // Trades arrive many times a second. Paint four times a second, but test orders against the extremes too.
    const paint = setInterval(() => {
      if (!buf.size) return;
      const now = [...buf.entries()]; buf.clear();
      const quotes = { ...useFeed.getState().quotes }; for (const [s, b] of now) quotes[s] = b.last;
      useFeed.setState({ quotes });
      const marks = marksOf({ quotes, perUsd: useFeed.getState().perUsd }), accounts = useTrade.getState().accounts;
      for (const [s, b] of now) for (const px of accounts.some((a) => a.orders.some((o) => o.sym === s)) ? [b.lo, b.hi] : []) run([s], { ...marks, [s]: { ...marks[s]!, px } });
      run(now.map(([s]) => s), marks);
    }, 250);
    return () => { dead = true; clearInterval(slow); clearInterval(coinPoll); clearInterval(paint); stop(); };
  }, [key]);
}

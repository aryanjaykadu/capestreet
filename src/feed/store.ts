import { kept } from "../lib/kept";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { dayKey, useGame } from "../store";
import { PAY, cardsToday, tally } from "./day";
import type { Card } from "./deck";

interface Kept { day: string; n: number; paid: number; /** Kept whole, newest first, so a saved card never changes. */ saved: Card[]; /** Cards seen lately, oldest first. */ seen: string[]; /** Sittings so far. Each one gets its own seed. */ sits: number; salt: string; /** Reads every card out loud. */ aloud: boolean; /** Has swiped at least once. */ swiped: boolean; }
const KEEP_SAVED = 60, KEEP_SEEN = 160;
export const useFeed = create<Kept>()(persist((): Kept => ({ day: "", n: 0, paid: 0, saved: [], seen: [], sits: 0, salt: Math.random().toString(36).slice(2, 8), aloud: false, swiped: false }), { name: "capestreet-feed", merge: kept }));

/** How many cards were finished today. */
export const useCardsToday = (): number => useFeed((s) => cardsToday(s, dayKey()));
export const seedOf = (s: Pick<Kept, "salt" | "sits">) => `${s.salt}:${s.sits}`;

/** Counts a finished card. True when it earned the small reward. */
export function finished(): boolean {
  const { next, pay } = tally(useFeed.getState(), dayKey()); useFeed.setState(next);
  if (pay) useGame.getState().reward(PAY); return pay;
}
/** Remembers what was shown, so the next sitting starts with something else. */
export function endSitting(ids: string[]) { if (ids.length) useFeed.setState((s) => ({ sits: s.sits + 1, seen: [...s.seen.filter((x) => !ids.includes(x)), ...ids].slice(-KEEP_SEEN) })); }
/** Saves a card, or takes it back out. True when it's now saved. */
export function keep(c: Card, on?: boolean): boolean {
  const has = useFeed.getState().saved.some((x) => x.id === c.id), want = on ?? !has; if (want === has) return has;
  useFeed.setState((s) => ({ saved: want ? [c, ...s.saved].slice(0, KEEP_SAVED) : s.saved.filter((x) => x.id !== c.id) })); return want;
}

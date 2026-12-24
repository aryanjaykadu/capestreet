import { kept } from "../lib/kept";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { HeroLook } from "../hero/types";
import { useGame } from "../store";
import { FLOOR, PRIZE, START, change, placeOf, rankOf, reset, seasonOf, type Outcome } from "./rank";

export interface Past { at: number; who: string; look?: HeroLook; bot: boolean; out: Outcome; mine: number; theirs: number; d: number; points: number; }
interface ClashState { points: number; peak: number; games: number; wins: number; run: number; bestRun: number; season: string; name: string; past: Past[]; /** Set while a ranked match is on, so closing the page doesn't dodge a loss. */ live: { them: number; bot: boolean; who: string } | null; told: boolean; }
const A = ["Swift", "Bold", "Lucky", "Quiet", "Sharp", "Brave", "Cosmic", "Turbo", "Golden", "Sneaky", "Mighty", "Clever", "Electric", "Frosty", "Velvet", "Rapid"], B = ["Candle", "Bull", "Bear", "Ledger", "Cheddar", "Rocket", "Penny", "Cape", "Index", "Hedge", "Coupon", "Falcon", "Tiger", "Comet", "Margin", "Dividend"];
/** Strangers see a made-up name and never the one on your profile. */
export const madeUp = (r = Math.random) => `${A[Math.floor(r() * A.length)]} ${B[Math.floor(r() * B.length)]} ${10 + Math.floor(r() * 90)}`;
const fresh = (): ClashState => ({ points: START, peak: START, games: 0, wins: 0, run: 0, bestRun: 0, season: seasonOf(), name: madeUp(), past: [], live: null, told: false });
export const useClash = create<ClashState>()(persist(fresh, { name: "capestreet-clash", merge: kept }));

/** Turns the page to a new season when the month has changed, and pays for the last one. */
export function turnSeason(now = Date.now()): { prize: number; rank: string } | null {
  const s = useClash.getState(), next = seasonOf(now); if (s.season === next) return null; const played = s.games > 0 && s.past.some((p) => seasonOf(p.at) === s.season), rank = rankOf(s.peak), prize = played ? PRIZE[rank.id] : 0, p = reset(s.points);
  useClash.setState({ season: next, points: p, peak: p }); if (prize) useGame.getState().reward({ cheddar: prize }); return prize ? { prize, rank: rank.name } : null;
}
export interface Settled { d: number; before: number; after: number; up: boolean; down: boolean; xp: number; cheddar: number; }
export function settle(o: { out: Outcome; who: string; look?: HeroLook; them: number; bot: boolean; mine: number; theirs: number }): Settled {
  const s = useClash.getState(), d = change(s.points, o.them, o.out, s.games, o.bot), before = s.points, after = Math.max(FLOOR, before + d), a = placeOf(before), b = placeOf(after), run = o.out === "win" ? s.run + 1 : 0, moved = after === before ? 0 : a.label === b.label ? 0 : Math.sign(after - before);
  const xp = (o.out === "win" ? 30 : o.out === "draw" ? 18 : 10) >> (o.bot ? 1 : 0), cheddar = (o.out === "win" ? 20 : 6) >> (o.bot ? 1 : 0); useGame.getState().reward({ xp, cheddar });
  useClash.setState({ points: after, peak: Math.max(s.peak, after), games: s.games + 1, wins: s.wins + (o.out === "win" ? 1 : 0), run, bestRun: Math.max(s.bestRun, run), live: null, past: [{ at: Date.now(), who: o.who, look: o.look, bot: o.bot, out: o.out, mine: o.mine, theirs: o.theirs, d: after - before, points: after }, ...s.past].slice(0, 30) });
  return { d: after - before, before, after, up: moved > 0, down: moved < 0, xp, cheddar };
}
/** Leaving in the middle counts as a loss, whether by the button or by closing the page. */
export function walkedOut(): boolean { const l = useClash.getState().live; if (!l) return false; settle({ out: "lose", who: l.who, them: l.them, bot: l.bot, mine: 0, theirs: 0 }); return true; }

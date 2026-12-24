import { useGame } from "../store";
import { SITTING, deal, type Card, type Person } from "./deck";
import { seedOf, useFeed } from "./store";

const HOUR = 3_600_000;
/** Whoever is playing. Rounded to the hour, so the preview on Learn is the card that really comes first. */
export const personNow = (): Person => { const g = useGame.getState(); return { done: g.done, mem: g.mem, kid: g.kid, now: Math.floor(Date.now() / HOUR) * HOUR, seen: useFeed.getState().seen }; };
export const dealNow = (n = SITTING, had: Card[] = [], who = personNow(), seed = seedOf(useFeed.getState())) => deal(who, seed, n, had);

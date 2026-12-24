import type { Who } from "../components/Cast";
import type { GameId } from "./ids";

/** Twenty levels for every game, each with a rival to beat. Every fifth one is a boss, and the two before it bend the rules. */
export const LEVELS = 20;
export type Twist = "gold" | "fast" | "hot" | "boss";
export const TWISTS: Record<Twist, { name: string; say: string }> = {
  gold: { name: "Gold rush", say: "Every point counts double." }, fast: { name: "Fast lane", say: "Everything moves quicker." },
  hot: { name: "Hot hands", say: "You start with a ×2 combo." }, boss: { name: "Boss level", say: "Grizz is here, and Grizz is good." },
};
/** Games that run on a clock, so they can be sped up or slowed down. */
export const TIMED = new Set<GameId>(["flight", "whack", "slice", "tower", "beat", "bubble", "books", "tightrope", "tug", "typer", "chef", "snake", "runner"]);
export const twistOf = (id: GameId, level: number): Twist | null => (level % 5 === 0 ? "boss" : level % 5 === 3 ? "gold" : level % 5 === 4 ? (TIMED.has(id) ? "fast" : "hot") : null);
const FOES: Who[] = ["duck", "hog", "nana", "cat", "vix", "sigma"];
export const rivalOf = (level: number): Who => (level % 5 === 0 ? "grizz" : FOES[(level - 1 + Math.floor(level / 5)) % FOES.length]);

/** What a good run is worth in each game before the finishing bonus. Rivals are measured against it. */
const PAR: Record<GameId, number> = {
  flight: 1300, whack: 3300, slice: 2400, flip: 1900, merge: 2000, beat: 2800, bubble: 1100, tightrope: 1700, books: 1600, banker: 900, miner: 1400, timing: 300, paycheck: 800, avalanche: 700, stakes: 700, tug: 2200, typer: 2600, chef: 1250, snake: 1400, runner: 1250,
  book: 1500, inbox: 1500, seesaw: 1500, pile: 1500, audit: 1500, split: 1500, cloud: 2000,
  forge: 1000, stops: 1000, payoff: 1000, drop: 1000, crowd: 1000, lineup: 1000, pour: 1000, belief: 1000, line: 1000, tower: 1000,
};
export function targetOf(id: GameId, level: number): number {
  const t = twistOf(id, level), base = PAR[id] * (0.32 + 0.035 * level) * (t === "gold" ? 1.8 : t === "hot" ? 1.35 : 1) + 1000 * (0.42 + 0.02 * level);
  return Math.round((base * (t === "boss" ? 1.12 : 1)) / 10) * 10;
}

/** Things to bring along. The first one each day is free. */
export type Boost = "shield" | "slow" | "double";
export const BOOSTS: { id: Boost; name: string; say: string; price: number }[] = [
  { id: "shield", name: "Shield", say: "Your first two slips don't break the combo", price: 15 },
  { id: "slow", name: "Slow time", say: "Everything moves a little slower", price: 20 },
  { id: "double", name: "Double", say: "Twice the points this round", price: 30 },
];
/** A gift for passing certain levels for the first time. */
export const giftFor = (level: number) => (level === 20 ? 250 : level % 5 === 0 ? 60 + level * 4 : 10);

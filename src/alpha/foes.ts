import type { Who } from "../components/Cast";
import { practiceMarket } from "./market";
import { reportOf } from "./runs";

/** The street's own characters, weakest first. Each has one real signal, and their results come from the same simulator as yours. */
export interface Foe { who: Who; level: number; idea: string; src: string; /** What to learn from it, shown after a race. */ lesson: string; }
export const FOES: Foe[] = [
  { who: "cat", level: 1, idea: "Buys whatever fell the hardest today, and changes everything again tomorrow.", src: "-returns", lesson: "It swaps nearly everything every day, so trading costs eat it alive." },
  { who: "duck", level: 2, idea: "Bets against anything that rose this month.", src: "rank(-close / delay(close, 20))", lesson: "It worked in the practice years. Then the habit it relied on faded." },
  { who: "hog", level: 3, idea: "Buys the losers of the last two weeks.", src: "rank(-ts_mean(returns, 10))", lesson: "Bounces were real until everyone chased them. A busy signal needs a big edge to pay its costs." },
  { who: "nana", level: 4, idea: "Likes calm companies whose price barely moves.", src: "rank(-ts_std(returns, 60))", lesson: "Calm is cheap to hold, but calm alone isn't an edge here." },
  { who: "vix", level: 5, idea: "Follows whoever hit a new high most recently.", src: "rank(-days_since_high(close, 60))", lesson: "It did nothing in the practice years and did well in the hidden one. That's what luck can look like." },
  { who: "grizz", level: 6, idea: "Buys cheap, small companies nobody talks about.", src: "rank(value) + rank(-cap)", lesson: "Cheapness is slow, and it kept working. Size added very little." },
  { who: "sigma", level: 7, idea: "Mixes three slow ideas and compares each company with its own sector.", src: "sector_neutral(2 * rank(value) + rank(profit) + rank(delay(close, 20) / delay(close, 120)))", lesson: "Several honest ideas, sector taken out, very little trading." },
];
export const foeOf = (who: string) => FOES.find((f) => f.who === who)!;
export const foeSharpe = (who: string) => reportOf(foeOf(who).src).exam.sharpe;

export interface Race { mine: number[]; theirs: number[]; mySharpe: number; theirSharpe: number; won: boolean; tie: boolean; empty: boolean; }
const grow = (d: number[]) => { let v = 1; return [1, ...d.map((x) => (v *= 1 + x))]; };
/** Runs both through the hidden year. The better Sharpe there wins. Throws advice if your line doesn't run. */
export function race(src: string, who: string): Race { const a = reportOf(src), b = reportOf(foeOf(who).src), cut = practiceMarket().split - 1, x = a.exam.sharpe, y = b.exam.sharpe, tie = !a.empty && Math.abs(x - y) < 0.005; return { mine: grow(a.daily.slice(cut)), theirs: grow(b.daily.slice(cut)), mySharpe: x, theirSharpe: y, tie, won: !a.empty && !tie && x > y, empty: a.empty }; }

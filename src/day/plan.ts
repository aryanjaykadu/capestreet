import { gameFor, type GameId } from "../games/ids";

/** Three small things to do today. One teaches, one is for fun, one makes it stick. */
export type StepId = "learn" | "play" | "keep";
export interface Step { id: StepId; title: string; line: string; done: boolean; }
export interface DayFacts {
  /** Lessons, reviews and quick cards finished today. */ lessons: number; reviews: number; cards: number;
  /** Games played today. */ games: number;
  /** Skills fading right now. */ due: number;
  /** The lesson that comes next, as "stocks.pe:4", and what it's called. */ next: string; nextName: string;
  /** What each game is called. */ gameName: (id: GameId) => string;
}
/** Enough quick cards to count as today's practice. */
export const CARDS = 5;
export const PRIZE = 25;

/** The game that goes with the next lesson, so today's fun is about today's idea. */
export function gameToday(next: string): GameId { const [skill, lv] = next.split(":"); return gameFor(skill, Number(lv) || 1) ?? "tug"; }

export function planOf(f: DayFacts): Step[] {
  return [
    { id: "learn", title: f.nextName, line: f.lessons ? "Today's lesson is done" : "A new idea, in about three minutes", done: f.lessons > 0 },
    { id: "play", title: `Play ${f.gameName(gameToday(f.next))}`, line: f.games ? "Played today" : "The same idea, as a game", done: f.games > 0 },
    f.due > 0 && !f.reviews && f.cards < CARDS
      ? { id: "keep", title: `Review ${f.due === 1 ? "one skill" : `${Math.min(f.due, 99)} skills`}`, line: "Before they fade", done: false }
      : { id: "keep", title: "Five quick cards", line: f.reviews || f.cards >= CARDS ? "Your memory thanks you" : f.cards ? `${f.cards} of ${CARDS} so far` : "Swipe, tap, remember", done: f.reviews > 0 || f.cards >= CARDS },
  ];
}
/** The step to do now, or null when the day is done. */
export const nowOf = (s: Step[]): Step | null => s.find((x) => !x.done) ?? null;

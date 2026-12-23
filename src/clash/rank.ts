/** Ranks. One number goes up when you win and down when you lose, by more when the other player was better. */
export interface Rank { id: string; name: string; from: number; color: string; dark: string; }
export const RANKS: Rank[] = [
  { id: "bronze", name: "Bronze", from: 0, color: "#D08A54", dark: "#8A4F28" }, { id: "silver", name: "Silver", from: 1000, color: "#B9C4D6", dark: "#67748C" }, { id: "gold", name: "Gold", from: 1200, color: "#FFC93C", dark: "#A66A00" },
  { id: "platinum", name: "Platinum", from: 1400, color: "#6FD8C8", dark: "#1F7D74" }, { id: "diamond", name: "Diamond", from: 1600, color: "#7FB4FF", dark: "#2B58B8" }, { id: "legend", name: "Legend", from: 1800, color: "#B58CFF", dark: "#5B31B0" },
];
export const START = 900, FLOOR = 100;
/** A bot can teach you, but it can't carry you past Gold. */
export const BOT_CEILING = 1300;
export const rankOf = (p: number) => [...RANKS].reverse().find((r) => p >= r.from)!;
export interface Place { rank: Rank; /** 3, 2 or 1, where 1 is nearly there. Legend has none. */ step: number; /** Progress through this step, 0 to 1. */ into: number; next: number; label: string; }
export function placeOf(p: number): Place {
  const rank = rankOf(p), i = RANKS.indexOf(rank), end = RANKS[i + 1]?.from; if (!end) return { rank, step: 0, into: 1, next: p, label: rank.name };
  const low = i ? rank.from : 700, size = (end - low) / 3, k = Math.max(0, Math.min(2, Math.floor((p - low) / size)));
  return { rank, step: 3 - k, into: Math.max(0, Math.min(1, (p - low - k * size) / size)), next: Math.ceil(low + (k + 1) * size), label: `${rank.name} ${["I", "II", "III"][2 - k]}` };
}
export type Outcome = "win" | "lose" | "draw";
/** Elo. New players move faster, so they reach the right rank in about ten games. */
export function change(me: number, them: number, out: Outcome, games: number, bot: boolean): number {
  const want = 1 / (1 + 10 ** ((them - me) / 400)), got = out === "win" ? 1 : out === "draw" ? 0.5 : 0, k = (games < 10 ? 56 : 32) * (bot ? 0.5 : 1), raw = Math.round(k * (got - want));
  const d = out === "win" ? Math.max(1, raw) : out === "lose" ? Math.min(-1, raw) : raw; if (bot && d > 0) return Math.max(0, Math.min(d, BOT_CEILING - me));
  return Math.max(d, FLOOR - me);
}
/** Seasons are calendar months. A new one pulls everyone part of the way back to the start, so there's always something to climb. */
export const seasonOf = (now = Date.now()) => { const d = new Date(now); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
export const reset = (p: number) => Math.round(START + (p - START) * 0.6);
export const PRIZE: Record<string, number> = { bronze: 40, silver: 80, gold: 140, platinum: 220, diamond: 320, legend: 500 };
export const daysLeft = (now = Date.now()) => { const d = new Date(now), end = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime(); return Math.ceil((end - now) / 86_400_000); };

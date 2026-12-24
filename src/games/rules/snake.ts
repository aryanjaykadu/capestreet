import type { Rng } from "../../tracks/kit";
import type { Dir } from "../pen";
import { clamp } from "../logic";

/** The rules of Compound snake. The tail is your money: one piece for every $100, and each lap of the clock pays interest on all of it. */
export const N = 15, PIECE = 100, SEED = 300;
export interface Rules { rate: number; laps: number; /** Steps in one lap of the clock. */ lap: number; /** Steps a second. */ speed: number; coin: number; fees: number; debts: number; walls: boolean; }
export const rulesOf = (lv: number, brief: boolean, tag = ""): Rules => ({ rate: brief ? 0.3 : 0.2, laps: brief ? 5 : 8, lap: 30, speed: brief ? 5 + Math.min(10, lv) * 0.12 : 4.8 + lv * 0.25, coin: 40, fees: Math.min(7, 1 + Math.floor(lv / 3)), debts: tag === "debt" || lv >= 5 ? (lv >= 13 && !brief ? 2 : 1) : 0, walls: !brief && lv >= 8 });
export interface Trap { at: number; /** What a debt has grown to. Fees take a tenth instead. */ owed: number; }
export interface Game {
  rule: Rules; /** Every square the head has been on, newest first. */ path: number[]; len: number; dir: Dir; turns: Dir[]; coin: number; traps: Trap[]; steps: number;
  /** Coins you put in, and what interest has added. Together they're the tail. */ own: number; grown: number; bank: number; laps: number[]; crashes: number; bites: number; eaten: number; over: boolean;
}
export type Ev = { kind: "coin" | "fee" | "debt" | "lap" | "crash" | "end"; v: number; at: number };
export const money = (g: Game) => g.own + g.grown;
export const debt = (g: Game) => g.traps.reduce((n, t) => n + t.owed, 0);
export const total = (g: Game) => Math.max(0, g.bank + money(g) - debt(g));
export const lengthOf = (m: number) => 1 + Math.max(1, Math.ceil(m / PIECE - 1e-9));
export const bodyOf = (g: Game) => g.path.slice(0, g.len);
const MOVE: Record<Dir, [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }, BACK: Record<Dir, Dir> = { left: "right", right: "left", up: "down", down: "up" };
/** The next square that way, or −1 for a wall. Without walls you come out on the other side. */
export function toward(at: number, d: Dir, walls: boolean): number { const [dx, dy] = MOVE[d], x = (at % N) + dx, y = Math.floor(at / N) + dy; if (walls && (x < 0 || y < 0 || x >= N || y >= N)) return -1; return ((y + N) % N) * N + ((x + N) % N); }
export function gap(a: number, b: number, walls: boolean): number { const f = (p: number, q: number) => { const d = Math.abs(p - q); return walls ? d : Math.min(d, N - d); }; return f(a % N, b % N) + f(Math.floor(a / N), Math.floor(b / N)); }
export const DIRS: Dir[] = ["left", "right", "up", "down"];
/** The first turn of the shortest way there, or null when it's walled in. */
export function route(from: number, to: number, shut: Set<number>, walls: boolean): Dir | null {
  const seen = new Set([from]); let edge: [number, Dir | null][] = [[from, null]];
  while (edge.length) { const next: typeof edge = []; for (const [at, first] of edge) for (const d of DIRS) { const n = toward(at, d, walls); if (n < 0 || seen.has(n)) continue; if (n === to) return first ?? d; if (shut.has(n)) continue; seen.add(n); next.push([n, first ?? d]); } edge = next; }
  return null;
}
/** A free square, away from the head, that can still be reached. */
function place(g: Game, r: Rng, away: number, trap: boolean): number {
  const walls = g.rule.walls, head = g.path[0], body = bodyOf(g), shut = new Set([...body, ...g.traps.map((t) => t.at)]);
  for (let k = 0; k < 60; k++) {
    const at = r.int(0, N * N - 1); if (shut.has(at) || at === g.coin || gap(at, head, walls) < away || (trap && gap(at, g.coin, walls) < 2)) continue;
    if (trap) { if (route(head, g.coin, new Set([...shut, at]), walls)) return at; } else if (route(head, at, shut, walls)) return at;
  }
  return -1;
}
/** Fees move every lap. Debts stay where they are and grow. */
function lay(g: Game, r: Rng) { g.traps = g.traps.filter((t) => t.owed); const want = g.traps.length + g.rule.fees; while (g.traps.length < want) { const at = place(g, r, 4, true); if (at < 0) break; g.traps.push({ at, owed: 0 }); } }
const START = 7 * N + 5, line = () => Array.from({ length: 5 }, (_, i) => START - i);
export function newGame(rule: Rules, r: Rng): Game {
  const g: Game = { rule, path: line(), len: lengthOf(SEED), dir: "right", turns: [], coin: START + 4, traps: [], steps: 0, own: SEED, grown: 0, bank: 0, laps: [], crashes: 0, bites: 0, eaten: 0, over: false };
  for (let i = 0; i < rule.debts; i++) { const at = place(g, r, 4, true); if (at >= 0) g.traps.push({ at, owed: 100 }); } lay(g, r); return g;
}
/** Up to two turns wait in line, so quick corners work. */
export function turn(g: Game, d: Dir): boolean { const was = g.turns.at(-1) ?? g.dir; if (g.over || g.turns.length > 1 || d === was || d === BACK[was]) return false; g.turns.push(d); return true; }
/** Puts everything but the first $300 somewhere safe, where it stops growing. */
export function save(g: Game): number { const m = money(g), put = Math.max(0, m - SEED); if (!put || g.over) return 0; g.bank += put; g.own *= SEED / m; g.grown *= SEED / m; g.len = Math.min(g.len, lengthOf(SEED)); return put; }
const cut = (g: Game, v: number) => { const m = money(g), k = m > 0 ? Math.max(0, m - v) / m : 0; g.own *= k; g.grown *= k; if (money(g) < PIECE) g.own += PIECE - money(g); };

export function tick(g: Game, r: Rng): Ev[] {
  if (g.over) return []; const out: Ev[] = []; if (g.turns.length) g.dir = g.turns.shift()!;
  const to = toward(g.path[0], g.dir, g.rule.walls), len = Math.min(lengthOf(money(g)), g.len + 1);
  if (to < 0 || g.path.slice(0, len - 1).includes(to)) {
    out.push({ kind: "crash", v: money(g), at: g.path[0] }); g.crashes++; g.own = SEED; g.grown = 0; g.path = line(); g.len = lengthOf(SEED); g.dir = "right"; g.turns = [];
    if (bodyOf(g).includes(g.coin) || g.coin === START + 1) g.coin = place(g, r, 3, false); g.traps = g.traps.filter((t) => t.owed && gap(t.at, START, g.rule.walls) > 4); lay(g, r);
  } else {
    g.path.unshift(to); g.len = len; g.path.length = Math.min(g.path.length, N * N);
    if (to === g.coin) { g.own += g.rule.coin; g.eaten++; out.push({ kind: "coin", v: g.rule.coin, at: to }); const at = place(g, r, 3, false); g.coin = at < 0 ? place(g, r, 1, false) : at; }
    const i = g.traps.findIndex((t) => t.at === to);
    if (i >= 0) { const t = g.traps[i], v = Math.min(money(g), t.owed || money(g) * 0.1); cut(g, v); g.traps.splice(i, 1); if (!t.owed) g.bites++; out.push({ kind: t.owed ? "debt" : "fee", v, at: to }); g.len = Math.min(g.len, lengthOf(money(g))); }
  }
  g.steps++;
  if (g.steps % g.rule.lap === 0) {
    const v = money(g) * g.rule.rate; g.grown += v; g.laps.push(v); out.push({ kind: "lap", v, at: g.path[0] }); g.traps.forEach((t) => { t.owed *= 1.3; }); if (g.coin < 0) g.coin = place(g, r, 1, false); lay(g, r);
    if (g.laps.length >= g.rule.laps) { g.over = true; out.push({ kind: "end", v: total(g), at: g.path[0] }); }
  }
  return out;
}
/** What a careful player ends up with: a few coins every lap, never bitten, never banked early. */
export function goalOf(r: Rules): number { let m = SEED; for (let i = 0; i < r.laps; i++) m = (m + r.coin * (r.walls ? 1.85 : 2.7)) * (1 + r.rate); return m - r.debts * 260; }
export const snakeScore = (g: Game) => clamp(total(g) / goalOf(g.rule)) ** 0.75;

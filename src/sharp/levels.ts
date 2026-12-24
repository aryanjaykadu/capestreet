import { rng } from "../tracks/kit";
import { KINDS, make, type Kind, type Task } from "./graphs";
import { clamp } from "./sums";

export const LEVELS = 15, PER_SET = 6, PASS = 4;
/** The level where a kind first shows up. The first two arrive together. */
export const opensAt = (k: Kind) => Math.max(1, KINDS.indexOf(k));
export const openKinds = (level: number) => KINDS.filter((k) => opensAt(k) <= level);
/** Every kind starts gently, then gets harder every second level. */
export const hardness = (k: Kind, level: number) => clamp(1 + Math.floor((level - opensAt(k)) / 2), 1, 5);

/** The latest answers of one kind, newest last. 1 is right, 0 is wrong. */
export interface Skill { last: number[]; n: number }
export const RECENT = 10;
export type Standing = "new" | "early" | "shaky" | "growing" | "strong";
export const STANDING: Record<Standing, string> = { new: "Not tried yet", early: "Too early to say", shaky: "Needs practice", growing: "Getting there", strong: "Strong" };
const clean = (s?: Skill) => (Array.isArray(s?.last) ? s.last.filter((x) => x === 0 || x === 1).slice(-RECENT) : []);
/** Only real answers count, and under four of them is too few to judge. */
export function standing(s?: Skill): { is: Standing; right: number; of: number } { const l = clean(s), right = l.filter(Boolean).length, of = l.length, r = right / Math.max(1, of); return { right, of, is: !of ? "new" : of < 4 ? "early" : r < 0.5 ? "shaky" : r >= 0.8 && of >= 6 ? "strong" : "growing" }; }
export const addTo = (s: Skill | undefined, ok: boolean): Skill => ({ last: [...clean(s), ok ? 1 : 0].slice(-RECENT), n: (s?.n || 0) + 1 });

/** Six questions for a level: the new kind twice, then older ones, with the shaky ones first in line. */
export function setFor(level: number, seed: string, skills: Partial<Record<Kind, Skill>> = {}): Task[] {
  const lv = clamp(Math.round(level) || 1, 1, LEVELS), r = rng(`set:${lv}:${seed}`), open = openKinds(lv), fresh = open.filter((k) => opensAt(k) === lv);
  const need = (k: Kind) => { const s = standing(skills[k]); return (s.of ? s.right / s.of : 0.4) + r.n() * 0.7; }, older = open.filter((k) => !fresh.includes(k)).map((k) => ({ k, w: need(k) })).sort((a, b) => a.w - b.w).map((x) => x.k);
  const kinds: Kind[] = lv === 1 ? ["read", "match", "read", "match", "read", "match"] : fresh.length ? [fresh[0], ...older.slice(0, 2), fresh[0], ...older.slice(2, 4)] : older.slice(0, PER_SET);
  for (let i = 0; kinds.length < PER_SET; i++) kinds.push(older[i % older.length] ?? "read");
  return kinds.map((k, i) => make(k, hardness(k, lv), `${seed}:${i}`));
}
/** A round of one kind, at the difficulty someone has reached. */
export const drill = (k: Kind, level: number, seed: string): Task[] => Array.from({ length: PER_SET }, (_, i) => make(k, hardness(k, level), `${seed}:${i}`));
export const starsFor = (right: number, of = PER_SET) => (right >= of ? 3 : right >= of - 1 ? 2 : right >= Math.min(PASS, of) ? 1 : 0);

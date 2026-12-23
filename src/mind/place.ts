import type { Exercise } from "../data/course";
import { buildLevel, type Track } from "../tracks";
import type { Sure } from "./engine";

/** Finds where someone should start in a track, so they never sit through what they already know. */
export interface Shot { skill: string; hard: boolean; right: boolean; sure: Sure; }
export interface Probe { skill: string; hard: boolean; }

/** A lucky guess doesn't count as knowing it. */
const knows = (s?: Shot) => !!s && s.right && s.sure > 0;
const of = (shots: Shot[], skill: string, hard: boolean) => shots.find((s) => s.skill === skill && s.hard === hard);
/** The skills come easiest first. Get one and a harder question follows. Miss three skills in a row and we stop. */
export function nextProbe(skills: string[], shots: Shot[]): Probe | null {
  let missed = 0;
  for (const skill of skills) {
    const first = of(shots, skill, false);
    if (!first) return missed >= 3 ? null : { skill, hard: false };
    if (!knows(first)) { missed++; continue; }
    missed = 0;
    if (!of(shots, skill, true)) return { skill, hard: true };
  }
  return null;
}
/** One medium question skips 5 levels, a hard one as well skips 10. The top half of every skill still has to be earned. */
export const skipsOf = (shots: Shot[], skill: string) => (!knows(of(shots, skill, false)) ? 0 : knows(of(shots, skill, true)) ? 10 : 5);
export function placement(track: Pick<Track, "skills">, shots: Shot[]) {
  const rows = track.skills.map((s) => ({ id: s.id, name: s.name, skip: skipsOf(shots, s.id), asked: !!of(shots, s.id, false) }));
  const start = rows.find((r) => r.skip === 0) ?? [...rows].sort((a, b) => a.skip - b.skip)[0];
  return { rows, total: rows.reduce((n, r) => n + r.skip, 0), start: { ...start, level: start.skip + 1 } };
}

type Pick4 = Extract<Exercise, { t: "pick" }>;
/** Four options every time, so a guess is right a quarter of the time and not half. */
export function probeQuestion({ skill, hard }: Probe, seed: number): Pick4 {
  for (let k = 0; k < 40; k++) {
    const all = buildLevel(skill, hard ? 17 : 8, seed + k * 101).ex.filter((e): e is Pick4 => e.t === "pick" && e.opts.length === 4);
    if (all.length) return all[(seed + k) % all.length];
  }
  throw new Error(`No question for ${skill}`);
}

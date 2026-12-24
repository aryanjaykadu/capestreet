import { SWAP } from "./lang";

/** Typing over ghost text. Wrong letters never go in, so there's nothing to rub out. */
export interface Go { /** How many letters are done. */ done: number; hits: number; /** Where each slip happened. */ slips: number[]; /** The last wrong letter, until the next right one. */ wrong: string; from: number; to: number; }
export const begin = (): Go => ({ done: 0, hits: 0, slips: [], wrong: "", from: 0, to: 0 });
const white = (c: string) => /\s/.test(c);
/** Takes whatever arrived, whether that's one key or a whole word from a phone's suggestions. Spaces are free: miss them out or add extra, and nothing happens. */
export function press(target: string, g: Go, text: string, now: number): Go {
  let { done, hits, wrong } = g; const slips = [...g.slips]; for (const raw of text) for (const c of SWAP[raw] ?? raw) {
    if (done >= target.length) break; if (white(c)) { if (white(target[done])) { while (done < target.length && white(target[done])) done++; wrong = ""; } continue; }
    let i = done; while (i < target.length && white(target[i])) i++; if (target[i]?.toLowerCase() === c.toLowerCase()) { done = i + 1; hits++; wrong = ""; } else { slips.push(i); wrong = c; }
  }
  while (done < target.length && !target.slice(done).trim()) done++;
  const real = [...text].some((c) => !white(c)); return { done, hits, slips, wrong, from: g.from || (real ? now : 0), to: real ? now : g.to };
}
/** What a text box now holds that it didn't before. Phones often send the whole box again instead of one key. */
export function added(was: string, now: string): string { let a = 0; while (a < was.length && a < now.length && was[a] === now[a]) a++; let b = 0; while (b < was.length - a && b < now.length - a && was[was.length - 1 - b] === now[now.length - 1 - b]) b++; return now.slice(a, now.length - b); }
export interface Pace { speed: number; right: number; clean: boolean; }
/** Keys a minute, and the share that were right first time. Very short lines have no fair speed, so the clock never reads less than half a second. */
export function pace(g: Go): Pace { const keys = g.hits + g.slips.length, mins = Math.max(500, g.to - g.from) / 60_000; return { speed: g.hits > 1 ? Math.min(999, Math.round((g.hits - 1) / mins)) : 0, right: keys ? g.hits / keys : 0, clean: keys > 0 && !g.slips.length }; }

const NAMES: Record<string, string> = { "(": "open bracket", ")": "close bracket", ",": "comma", "-": "minus", "+": "plus", "*": "star", "/": "slash", ">": "more than sign", "<": "less than sign", "=": "equals", "_": "underscore", ".": "point", "&": "and sign", "\n": "new line", "#": "hash", "?": "question mark", ":": "colon", " ": "space" };
/** The name of one key, for reading aloud. */
export const keyName = (c: string) => NAMES[c] ?? c;
/** A line of code as words, because screen readers skip most signs. */
export const aloud = (src: string) => src.replace(/[^\w\s]|_|\n/g, (c) => ` ${keyName(c)}, `).replace(/\s+/g, " ").trim().replace(/,$/, "");
/** One star for typing it, one for a clean run, one for writing it from memory without looking. */
export interface Mark { at: number; speed: number; right: number; memory: 0 | 1 | 2; }
export const starsOf = (m?: Mark) => (m ? 1 + +(m.right >= 0.95) + +(m.memory === 2) : 0);

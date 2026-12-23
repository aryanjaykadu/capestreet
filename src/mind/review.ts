import { UNITS, findLesson as inTower, unitOf, type Exercise, type Lesson } from "../data/course";
import { SKILL_NAMES, buildLevel, parseLevelId } from "../tracks";
import type { MistakeRef } from "../store";
import { dueNow, recall, type Mems } from "./engine";

/** Tower lessons are written by hand. Track levels are built on demand, and a new seed gives new questions on the same skill. */
export const findLesson = (id: string, seed = 0): Lesson | undefined => { const p = parseLevelId(id); return p ? buildLevel(p.skillId, p.level, seed) : inTower(id); };
/** The skill a lesson tests: "options.greeks" for track levels, "u3" for a Tower floor. */
export const keyOf = (lessonId: string) => parseLevelId(lessonId)?.skillId ?? unitOf(lessonId)?.id ?? "";
export const keyName = (key: string) => SKILL_NAMES[key] ?? UNITS.find((u) => u.id === key)?.title ?? "This skill";

export interface Dealt { ex: Exercise; ref: MistakeRef; }
interface Past { done: Record<string, number>; mistakes: MistakeRef[]; mem: Mems; }

const asked = (e: Exercise) => (e.t === "teach" ? "" : e.t === "swipe" ? e.card : e.t === "match" ? JSON.stringify(e.pairs) : e.q);
const topOf = (done: Past["done"], skill: string) => Object.keys(done).reduce((n, id) => { const p = parseLevelId(id); return p?.skillId === skill ? Math.max(n, p.level) : n; }, 0);

/** Every skill someone has started, the ones slipping away first. Skills with no measured memory yet come after those that are due. */
export function queue({ done, mem }: Pick<Past, "done" | "mem">, now: number): string[] {
  const due = dueNow(mem, now), started = [...new Set(Object.keys(done).map(keyOf))].filter((k) => k && !(k in mem));
  const rest = Object.entries(mem).filter(([k]) => !due.includes(k)).sort((a, b) => recall(a[1], now) - recall(b[1], now)).map(([k]) => k);
  return [...due, ...started, ...rest];
}
/** How many skills need a review today. */
export const dueCount = (g: Pick<Past, "mem">, now: number) => dueNow(g.mem, now).length;

/** A new question on a skill, at the highest level reached. The same seed always gives the same question. */
export function freshOn(key: string, done: Past["done"], seed: number, skip: Set<string> = new Set(), fits: (e: Exercise) => boolean = () => true): Dealt | null {
  const tower = UNITS.find((u) => u.id === key);
  const pool: Dealt[] = tower
    ? tower.lessons.flatMap((l) => l.ex.map((ex, i) => ({ ex, ref: { lesson: l.id, i } })))
    : (() => { const id = `${key}:${Math.max(1, topOf(done, key))}`; return (findLesson(id, seed)?.ex ?? []).map((ex, i) => ({ ex, ref: { lesson: id, i, seed } })); })();
  const open = pool.filter((c) => c.ex.t !== "teach" && c.ex.t !== "play" && c.ex.t !== "code" && !skip.has(asked(c.ex)) && fits(c.ex));
  return open.length ? open[(seed * 7 + key.length) % open.length] : null;
}

/** A review: blind spots first, then what is fading, mixed so no skill comes twice in a row when it can be helped. */
export function dealReview(g: Past, now: number, n = 8, focus?: string): Dealt[] {
  const seed = 1 + (Math.floor(now / 1000) % 1_000_000), out: Dealt[] = [], skip = new Set<string>();
  const add = (c: Dealt | null) => { if (c && out.length < n) { out.push(c); skip.add(asked(c.ex)); } };
  const old = [...g.mistakes].filter((m) => !focus || keyOf(m.lesson) === focus).sort((a, b) => Number(b.sure === 2) - Number(a.sure === 2));
  for (const m of old.slice(0, Math.ceil(n / 2))) { const ex = findLesson(m.lesson, m.seed)?.ex[m.i]; if (ex && ex.t !== "teach") add({ ex, ref: m }); }
  const keys = focus ? [focus] : queue(g, now);
  if (!keys.length) keys.push(UNITS[0].id);
  for (let round = 0; out.length < n && round < n * 2; round++) for (const [k, key] of keys.slice(0, n).entries()) add(freshOn(key, g.done, seed + round * 31 + k, skip));
  // Mixing topics is harder in the moment and sticks better, so pull neighbours on the same skill apart.
  for (let i = 1; i < out.length; i++) if (keyOf(out[i].ref.lesson) === keyOf(out[i - 1].ref.lesson)) { const j = out.findIndex((c, x) => x > i && keyOf(c.ref.lesson) !== keyOf(out[i - 1].ref.lesson)); if (j > 0) [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/** A question small enough for a widget: a prompt and up to four answers. */
export interface Quick { key: string; skill: string; q: string; opts: string[]; a: number; why: string; }
const small = (e: Exercise) => (e.t === "pick" && e.opts.length <= 4 && e.q.length < 190) || (e.t === "swipe" && e.card.length < 190);
export function quickOn(key: string, done: Past["done"], seed: number, skip?: Set<string>): Quick | null {
  const ex = freshOn(key, done, seed, skip, small)?.ex;
  if (!ex || (ex.t !== "pick" && ex.t !== "swipe")) return null;
  const base = { key, skill: keyName(key), why: ex.why };
  return ex.t === "pick" ? { ...base, q: ex.q, opts: ex.opts, a: ex.a } : { ...base, q: ex.card, opts: [ex.l ?? "No", ex.r ?? "Yes"], a: ex.a === "l" ? 0 : 1 };
}
/** A run of quick questions, starting with whatever is slipping most. */
export function quickDeck(g: Pick<Past, "done" | "mem">, now: number, n: number, seed = 1 + (Math.floor(now / 1000) % 1_000_000)): Quick[] {
  const keys = queue(g, now), out: Quick[] = [], skip = new Set<string>();
  const from = keys.length ? keys : ["money.inflation", "money.compound", UNITS[0].id];
  for (let i = 0; out.length < n && i < n * 5; i++) { const c = quickOn(from[i % from.length], g.done, seed + i * 13, skip); if (c) { out.push(c); skip.add(c.q); } }
  return out;
}

import type { Hue } from "../data/course";
import type { Who } from "../components/Cast";
import { dueNow, recall, type Answered, type Mems } from "../mind/engine";
import { SKILLS, TRACKS, parseLevelId, trackOf } from "../tracks";
import { EASY } from "../tracks/easy";
import { rng, type Rng } from "../tracks/kit";
import { BITS, type Body, type Kind } from "./bits";
export * from "./day";

/** Picks the cards. Nothing in here touches the screen or the clock: the same person and the same seed always get the same cards. */
export type Card = Body & { id: string; skill: string; /** What it teaches. No fact comes up twice in a sitting. */ facts: string[]; /** Finance words it leans on. */ needs: string[]; tag?: "new" | "fading" | "going"; };
export interface Person { done: Record<string, number>; mem: Mems; kid: boolean; now: number; /** Cards seen lately, oldest first. */ seen?: string[]; }

/** Cards in one sitting before the friendly stop. */
export const SITTING = 20;

/* ---- Topics ---- */
const EASE: Record<string, number> = { money: 0, india: 0.5, stocks: 1, earn: 1, life: 1, mindset: 1.5, accounts: 3, startups: 3, charts: 3, economy: 3, risk: 4, trading: 4, crypto: 5, quant: 6, alphas: 6, options: 6 };
const ORDER = TRACKS.flatMap((t) => t.skills.map((s, i) => ({ id: s.id, rung: (EASE[t.id] ?? 3) + i * 0.5 }))).filter((x) => EASY[x.id]?.steps.length).sort((a, b) => a.rung - b.rung);
/** How far up the ladder a topic sits. Low is plain, high is hard. */
const RUNG = new Map(ORDER.map((x) => [x.id, x.rung]));
export const rungOf = (skill: string) => RUNG.get(skill) ?? 99;
export const TOPICS = ORDER.map((x) => x.id);
/** Under-13s don't meet borrowing to trade, betting or coins here. */
const GROWN = new Set(["options", "crypto", "trading", "alphas"]), GROWN_TOO = new Set(["risk.leverage", "risk.bitcoin", "risk.crypto", "stocks.short", "quant.kelly", "india.markets"]);
export const forKids = (skill: string) => !GROWN.has(skill.split(".")[0]) && !GROWN_TOO.has(skill);
const ROUGH = /\b(bets?|betting|gambl\w*|bitcoin|crypto|leverage|fraud|prison|futures)\b/i;
export const hueOf = (skill: string): Hue => trackOf(skill)?.hue ?? "blue";
export const nameOf = (skill: string) => SKILLS.get(skill)?.name ?? "Money";

const topOf = (done: Person["done"]) => { const out: Record<string, number> = {}; for (const id of Object.keys(done)) { const p = parseLevelId(id); if (p) out[p.skillId] = Math.max(out[p.skillId] ?? 0, p.level); } return out; };
/** The next level someone hasn't cleared, for the "Learn this properly" button. */
export function lessonFor(skill: string, done: Person["done"]) { const n = SKILLS.has(skill) ? 20 : 0; for (let i = 1; i <= n; i++) if (!(`${skill}:${i}` in done)) return `${skill}:${i}`; return n ? `${skill}:${n}` : null; }

/** Which topics to deal from: a few that are fading, a few underway and a few new ones about as hard as what they know. */
export function topicsFor(p: Person, r: Rng): { fading: string[]; going: string[]; fresh: string[] } {
  const ok = (s: string) => SKILLS.has(s) && !!EASY[s] && (!p.kid || forKids(s)), top = topOf(p.done), started = [...new Set([...Object.keys(top), ...Object.keys(p.mem)])].filter(ok);
  const due = new Set(dueNow(p.mem, p.now)), slip = (s: string) => (p.mem[s] ? recall(p.mem[s], p.now) : 1), fading = started.filter((s) => due.has(s) || slip(s) < 0.92).sort((a, b) => slip(a) - slip(b)).slice(0, 4);
  const going = r.mix(started.filter((s) => !fading.includes(s))).slice(0, 3), reach = Math.max(1, ...started.map((s) => rungOf(s) + Math.min(1, (top[s] ?? 0) * 0.15)));
  const near = TOPICS.filter((s) => ok(s) && !started.includes(s) && rungOf(s) <= reach + 0.5), pool = near.length ? near : TOPICS.filter((s) => ok(s) && !started.includes(s));
  // Someone brand new gets a handful of the plainest topics, so they can go a little deeper in each.
  return { fading, going, fresh: started.length ? r.mix(pool.slice(0, 6)).slice(0, fading.length + going.length < 3 ? 3 : 2) : pool.slice(0, 5) };
}

/* ---- Cards ---- */
const LETTERS = (s: string) => ` ${s.toLowerCase().replace(/[^a-z0-9&/%-]+/g, " ")} `;
let words: { word: string; key: string; skill: string }[] | null = null;
const used = new Map<string, string[]>();
/** Every finance word a sentence leans on, whichever topic it belongs to. */
export function wordsUsed(text: string): string[] { let u = used.get(text); if (!u) used.set(text, u = findWords(text)); return u; }
function findWords(text: string): string[] { words ??= [...SKILLS.values()].flatMap((s) => s.terms.map(([word]) => ({ word, key: LETTERS(word).trim(), skill: s.id }))); const t = LETTERS(text); return [...new Set([...words.filter((w) => t.includes(` ${w.key} `) || t.includes(` ${w.key}s `)).map((w) => w.word), ...(text.match(/\b[A-Z][A-Z&/]*[A-Z]\b/g) ?? [])])]; }
const FACES: Who[] = ["grizz", "sigma", "nana", "vix", "duck", "cat", "hog"];
const SUM = /^−?[$₹£]?\d[\d,.]*%?( [a-z]+)?$/, digits = (s: string) => new Set(s.match(/\d[\d,.]*\d|\d/g) ?? []);
const PICTURED = /^(bar|split|swap) /;
let drawings: { skill: string; pic: string; kind: string; nums: Set<string> }[] | null = null;
const pictures = () => (drawings ??= TOPICS.flatMap((skill) => EASY[skill].steps.filter((x) => PICTURED.test(x[1])).map(([, pic]) => ({ skill, pic, kind: pic.split(" ")[0], nums: digits(pic) }))));

/** Every card one topic can make from its own story, warm-up questions, words and myths. */
export function cardsOf(skill: string, r: Rng): Card[] {
  const e = EASY[skill], s = SKILLS.get(skill), out: Card[] = []; if (!s) return out;
  const add = (id: string, b: Body, facts: string[], needs: string[] = []) => out.push({ ...b, id: `${skill}/${id}`, skill, facts: facts.map((f) => `${skill}/${f}`), needs });
  if (e?.steps.length) add("story", { k: "story", steps: e.steps }, ["story"]);
  e?.ask.forEach((a, i) => {
    const all = [a.right, ...a.wrong];
    if (all.length > 1 && all.every((x) => SUM.test(x)) && /\d/.test(a.q)) { const opts = r.mix(all); add(`sum${i}`, { k: "sum", q: a.q, opts, a: opts.indexOf(a.right), why: a.why }, [`ask${i}`]); }
    else { const opts = r.mix(all.slice(0, 2)); add(`ask${i}`, { k: "choice", q: a.q, opts, a: opts.indexOf(a.right), why: a.why }, [`ask${i}`]); }
  });
  e?.steps.forEach(([line, pic], i) => {
    if (!PICTURED.test(pic)) return; const said = digits(line), drawn = digits(pic); if (!said.size || ![...said].every((d) => drawn.has(d))) return;
    // The other picture has to be the same kind and show none of the numbers in the sentence, so only one can be right.
    const kind = pic.split(" ")[0], rest = pictures().filter((x) => x.skill !== skill && x.kind === kind && x.nums.size > 1 && ![...x.nums].some((d) => said.has(d))); if (!rest.length) return; const other = r.of(rest).pic;
    const pics = r.mix([pic, other]) as [string, string]; add(`pic${i}`, { k: "picture", line, pics, a: pics.indexOf(pic), why: "Match the numbers in the sentence with the numbers in the picture." }, [`pic${i}`]);
  });
  s.terms.forEach(([word, means], i) => add(`word${i}`, { k: "word", word, means }, [`word${i}`]));
  s.myths.forEach(([line, legit, why], i) => add(`truth${i}`, { k: "truth", line, yes: !!legit, why }, [`myth${i}`], wordsUsed(`${line} ${why}`)));
  const yes = s.myths.map((x, i) => ({ x, i })).filter((m) => m.x[1]), no = s.myths.map((x, i) => ({ x, i })).filter((m) => !m.x[1]);
  if (yes.length && no.length) { const y = r.of(yes), n = r.of(no), [p, q] = r.mix(FACES), a = r.n() < 0.5 ? 0 : 1, lines = (a ? [y.x[0], n.x[0]] : [n.x[0], y.x[0]]) as [string, string]; add(`who${y.i}${n.i}`, { k: "who", who: [p, q], lines, a, why: n.x[2] }, [`myth${y.i}`, `myth${n.i}`], wordsUsed(`${lines.join(" ")} ${n.x[2]}`)); }
  return out;
}
const bitCards = (r: Rng): Card[] => BITS.filter((b) => SKILLS.has(b.skill)).map((b) => { const body = b.make(r), tail = body.k === "sum" ? `/${body.q.match(/\d+/g)?.join("-")}` : ""; return { ...body, id: `${b.fact}${tail}`, skill: b.skill, facts: [b.fact], needs: [] }; });

/** How often each kind should turn up in a sitting. */
const WANT: Record<Kind, number> = { story: 4, choice: 4, truth: 3, word: 3, who: 1.5, catch: 2, odd: 1.5, bigger: 1.5, number: 1.5, sum: 2, case: 1, picture: 1.5, hold: 1, top: 0.6 };

/** Deals `n` cards. `had` is what this sitting has already shown, so carrying on never repeats anything. */
export function deal(p: Person, seed: string, n = SITTING, had: Card[] = []): Card[] {
  const r = rng(`feed:${seed}:${had.length}`), { fading, going, fresh } = topicsFor(p, r), top = topOf(p.done), late = p.seen ?? [], seen = new Map(late.map((id, i) => [id, (i + 1) / late.length]));
  const facts = new Set(had.flatMap((c) => c.facts)), told = new Set([...late, ...had.map((c) => c.id)].filter((id) => id.endsWith("/story")).map((id) => id.slice(0, -6)));
  const taught = new Set(had.flatMap((c) => (c.k === "word" ? [c.word] : []))), known = (c: Card) => (top[c.skill] ?? 0) >= 4 || c.needs.every((w) => taught.has(w));
  const weight = new Map([...fading.map((s) => [s, 1.5] as const), ...going.map((s) => [s, 1] as const), ...fresh.map((s) => [s, 1] as const)]), started = new Set([...fading, ...going, ...Object.keys(top), ...Object.keys(p.mem)]);
  const reach = Math.max(1.5, ...[...weight.keys()].map(rungOf)), safe = (c: Card) => !p.kid || (forKids(c.skill) && !ROUGH.test(JSON.stringify(c)));
  const tag = (s: string): Card["tag"] => (fading.includes(s) ? "fading" : started.has(s) ? "going" : "new");
  let pool = [...[...weight.keys()].flatMap((s) => cardsOf(s, r)), ...bitCards(r).filter((c) => weight.has(c.skill) || c.k === "hold" || c.k === "top" || rungOf(c.skill) <= reach + (c.k === "case" ? 3 : 0))].filter((c) => safe(c) && isWhole(c));
  const out: Card[] = [], kinds: Partial<Record<Kind, number>> = {}, topics: Record<string, number> = {};
  while (out.length < n) {
    pool = pool.filter((c) => !c.facts.some((f) => facts.has(f)));
    const last = out.at(-1) ?? had.at(-1), bit = (c: Card) => !c.id.startsWith(`${c.skill}/`);
    // A new topic opens with its story. Nothing else about it comes before that.
    const open = pool.filter((c) => known(c) && (bit(c) || c.k === "story" || started.has(c.skill) || told.has(c.skill)));
    let from = open.filter((c) => c.k !== last?.k);
    if (!from.length) {
      // Out of cards on these topics, so bring in the next ones up the ladder.
      const more = TOPICS.filter((s) => !weight.has(s) && (!p.kid || forKids(s))).slice(0, 4); if (!more.length) { if (!open.length) break; from = open; }
      else { for (const s of more) weight.set(s, 1); pool.push(...more.flatMap((s) => cardsOf(s, r)).filter((c) => safe(c) && isWhole(c))); continue; }
    }
    let best = from[0], low = Infinity;
    for (const c of from) {
      const cost = ((kinds[c.k] ?? 0) + 0.5) / WANT[c.k] * 1.6 + ((topics[c.skill] ?? 0) + (bit(c) ? 0.6 : 0)) / (weight.get(c.skill) ?? 0.8) * 0.45 + (seen.get(c.id) ?? 0) * 3 + (seen.has(c.id) ? 1.5 : 0) + (c.skill === last?.skill && last?.k !== "story" ? 0.8 : 0) - (last?.k === "story" && c.skill === last.skill && !bit(c) && (c.k === "choice" || c.k === "sum" || c.k === "picture") ? 1.6 : 0) + (!out.length && !had.length && c.k !== "story" ? 5 : 0) + (!out.length && !had.length && !started.size ? rungOf(c.skill) * 0.7 : 0) + r.n() * 0.5;
      if (cost < low) { low = cost; best = c; }
    }
    const c: Card = { ...best, tag: tag(best.skill) }; out.push(c); c.facts.forEach((f) => facts.add(f)); kinds[c.k] = (kinds[c.k] ?? 0) + 1; topics[c.skill] = (topics[c.skill] ?? 0) + 1;
    if (c.k === "story") told.add(c.skill); if (c.k === "word") taught.add(c.word);
  }
  return out;
}

/* ---- Checks ---- */
const said = (x: unknown): x is string => typeof x === "string" && x.trim().length > 0 && !/undefined|NaN|\[object/.test(x), picks = (o: unknown, a: unknown, lo: number, hi: number) => Array.isArray(o) && o.length >= lo && o.length <= hi && o.every(said) && new Set(o).size === o.length && Number.isInteger(a) && (a as number) >= 0 && (a as number) < o.length;
/** Can this card be shown? Saved cards from older versions go through here as well. */
export function isWhole(x: unknown): x is Card {
  if (!x || typeof x !== "object") return false; const c = x as Card;
  if (!said(c.id) || !SKILLS.has(c.skill) || !Array.isArray(c.facts)) return false;
  switch (c.k) {
    case "story": return Array.isArray(c.steps) && c.steps.length > 1 && c.steps.every((s) => Array.isArray(s) && said(s[0]) && said(s[1]));
    case "choice": return said(c.q) && said(c.why) && picks(c.opts, c.a, 2, 3);
    case "sum": case "odd": return said(c.q) && said(c.why) && picks(c.opts, c.a, 2, 4);
    case "truth": return said(c.line) && said(c.why) && typeof c.yes === "boolean";
    case "word": return said(c.word) && said(c.means);
    case "who": return said(c.why) && picks(c.lines, c.a, 2, 2) && Array.isArray(c.who) && c.who.length === 2 && c.who[0] !== c.who[1] && c.who.every((w) => FACES.includes(w));
    case "catch": return said(c.why) && picks(c.lines, c.a, 3, 3) && FACES.includes(c.who);
    case "bigger": return said(c.q) && said(c.why) && picks(c.sides?.map((s) => s.label), c.a, 2, 2) && c.sides.every((s) => s.n > 0 && said(s.show)) && c.sides[c.a].n > c.sides[1 - c.a].n;
    case "number": return said(c.q) && said(c.why) && c.max > c.min && c.step > 0 && c.near > 0 && c.truth >= c.min && c.truth <= c.max && c.start >= c.min && c.start <= c.max && Math.abs(c.start - c.truth) > c.near;
    case "case": return said(c.title) && said(c.q) && said(c.why) && Array.isArray(c.beats) && c.beats.length === 3 && c.beats.every(said) && picks(c.opts, c.a, 2, 3);
    case "picture": return said(c.line) && said(c.why) && picks(c.pics, c.a, 2, 2);
    case "hold": return c.start > 0 && c.rate > 0 && c.rate <= 50 && said(c.why);
    case "top": return said(c.why) && Array.isArray(c.line) && c.line.length > 10 && c.line.every(Number.isFinite);
    default: return false;
  }
}
/** What goes to the memory engine. A guess or a bit of fun isn't proof of anything, and a case only counts for a topic someone has already begun. */
export function filed(c: Card, right: boolean | null, p: Pick<Person, "done" | "mem">): Answered | null {
  if (right === null || c.k === "number" || c.k === "hold" || c.k === "top" || c.k === "story" || c.k === "word") return null;
  const begun = c.skill in p.mem || Object.keys(p.done).some((id) => id.startsWith(`${c.skill}:`)), own = c.id.startsWith(`${c.skill}/`);
  return own || begun ? { key: c.skill, right } : null;
}

/** What the read-aloud button says for a card. */
export function sayOf(c: Card, step = 0, done = false): string {
  const list = (o: string[]) => o.map((x) => x.replace(/[.!?]$/, "")).join(", or ");
  switch (c.k) {
    case "story": return c.steps[Math.min(step, c.steps.length - 1)][0];
    case "word": return done ? `${c.word}. ${c.means}.` : `Do you know this one? ${c.word}.`;
    case "case": return done ? c.why : step < c.beats.length ? c.beats[step] : `${c.q} ${list(c.opts)}?`;
    case "hold": return done ? c.why : `${c.sign}${c.start.toLocaleString("en-US")} grows ${c.rate}% a year. Press and hold. Let go when you think it has doubled.`;
    case "top": return done ? c.why : "Here's a made-up price. Press sell when you think it's at the top.";
    case "truth": return done ? c.why : `True or false? ${c.line}`;
    case "who": return done ? c.why : `Who's wrong? ${c.lines.join(" ")}`;
    case "catch": return done ? c.why : `Which part is wrong? ${c.lines.join(" ")}`;
    case "picture": return done ? c.why : `Which picture fits? ${c.line}`;
    case "bigger": return done ? c.why : `${c.q} ${list(c.sides.map((s) => s.label))}?`;
    case "number": return done ? c.why : c.q;
    default: return done ? c.why : `${c.q} ${list(c.opts)}?`;
  }
}
/** One line for the saved list and the preview. */
export function lineOf(c: Card): string {
  switch (c.k) {
    case "story": return c.steps[0][0]; case "truth": case "picture": return c.line; case "word": return c.word; case "who": case "catch": return c.lines[0]; case "case": return c.title;
    case "bigger": return `${c.sides[0].label}, or ${c.sides[1].label}?`; case "hold": return `How long until ${c.sign}${c.start.toLocaleString("en-US")} doubles at ${c.rate}% a year?`; case "top": return "Can you sell at the top?"; default: return c.q;
  }
}

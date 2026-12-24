import type { Exercise, Lesson, Prime } from "../data/course";
import { answerText } from "../components/Exercises";
import { EASY } from "./easy";
import { effort } from "./effort";
import { GENTLE } from "./gentle";
import { SKILLS, alike, buildLevel, kinOf, parseLevelId } from "./index";

/** Turns a plain list of questions into a gentle lesson: show it, name the new words, work one through, then ask.
 *  Only the cards with an \`i\` are the lesson's own questions, so saved mistakes keep pointing at the right one. */
export interface Step { ex: Exercise; i: number | null; }

/** Tower lessons borrow the story of the skill they're about. */
const STORY: Record<string, string> = {
  u1l1: "money.inflation", u1l2: "money.compound", u1l3: "money.debt", u2l1: "stocks.basics", u2l2: "stocks.orders", u2l3: "money.index", u3l1: "stocks.candles", u3l2: "charts.trend", u3l3: "charts.proof",
  u4l1: "risk.sizing", u4l2: "risk.leverage", u4l3: "stocks.beta", u5l1: "stocks.pe", u5l2: "stocks.dcf", u5l3: "economy.bonds", u6l1: "options.calls", u6l2: "options.value", u6l3: "options.hedge", u7l1: "quant.ev", u7l2: "quant.stats", u7l3: "quant.infer",
};

const prime = (title: string, p: Prime): Step => ({ ex: { t: "teach", title, body: "", prime: p }, i: null });
const warm = (skill: string): Step[] => EASY[skill].ask.map((a, n) => {
  const at = (skill.length + n * 2) % (a.wrong.length + 1), opts = [...a.wrong]; opts.splice(at, 0, a.right);
  return { ex: { t: "pick", q: a.q, opts, a: at, why: a.why }, i: null };
});

const seen = (e: Exercise): string => { switch (e.t) { case "pick": return [e.q, ...e.opts].join(" | "); case "swipe": return e.card; case "match": return e.pairs.map((p) => p[0]).join(" | "); case "build": return [e.q, e.lead, ...e.a].join(" | "); case "num": case "slide": case "tap": return e.q; default: return ""; } };
/** "Stock split" is also just "split". Everyday last words such as "price" don't count. */
const PLAIN = new Set("price prices value rate rates ratio risk cost costs fund funds market order orders return returns model growth option average trade trading sale income account interest money stock share shares asset point level date line test round years yield loan profit study months stop".split(" "));
const has = (text: string, word: string): boolean => { const last = word.split(" ").at(-1)!; return hit(text, word) || (last !== word && last.length > 4 && !PLAIN.has(last.toLowerCase()) && hit(text, last)); };
const hit = (text: string, word: string) => new RegExp(`(^|[^\\w])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}s?($|[^\\w])`, "i").test(text);
/** The topic's own words that a question leans on. */
export const wordsIn = (skill: string, e: Exercise) => (SKILLS.get(skill)?.terms ?? []).filter(([w]) => has(seen(e), w));

/** Fewer answers to choose from, keeping the ones that use words already met. */
function ease(e: Exercise, keep: number, known: Set<string>, skill: string): Exercise {
  if (e.t !== "pick" || e.opts.length <= keep) return e;
  const strange = (o: string) => (SKILLS.get(skill)?.terms ?? []).filter(([w, d]) => (has(o, w) || d === o) && !known.has(w)).length;
  const wrong = e.opts.map((o, i) => ({ o, i })).filter((x) => x.i !== e.a).sort((a, b) => strange(a.o) - strange(b.o) || a.i - b.i).slice(0, keep - 1);
  const left = [...wrong, { o: e.opts[e.a], i: e.a }].sort((a, b) => a.i - b.i);
  return alike(e, { ...e, opts: left.map((x) => x.o), a: left.findIndex((x) => x.i === e.a) });
}

const sentences = (s: string) => s.split(/(?<=[.!?])\s+(?=[A-Z0-9$₹−])/).map((x) => x.trim()).filter(Boolean);
const sorted = new WeakMap<Exercise, Exercise[]>();
const byEase = (e: Exercise) => { let k = sorted.get(e); if (!k) sorted.set(e, k = kinOf(e).map((x) => [effort(x), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1])); return k; };
/** The same kind of sum, already solved, with the roundest numbers on offer. Never one that comes out the same. */
export function workedFor(e: Exercise): Prime | null {
  const x = e.t === "pick" || e.t === "num" ? byEase(e).find((k) => (k.t === "pick" || k.t === "num") && k.q !== e.q && answerText(k) !== answerText(e)) : null;
  return x && (x.t === "pick" || x.t === "num") && /\d/.test(x.q) && /\d/.test(x.why) ? { k: "watch", q: x.q, lines: sentences(x.why).slice(0, 3), a: answerText(x) } : null;
}
/** Swaps a sum for one with friendlier numbers. */
const plainer = (e: Exercise): Exercise => { const x = e.t === "pick" || e.t === "num" ? byEase(e)[0] : null; return x && effort(x) < effort(e) ? alike(e, x) : e; };
const sum = (e: Exercise) => (e.t === "pick" || e.t === "num") && /\d/.test(e.q) && !!workedFor(e);

/** After this level, every word of the topic counts as met. */
const LEARNED = 6;
const met = new Map<string, Set<string>>();
/** Words this skill has already explained in the levels below. */
function metBefore(skill: string, level: number): Set<string> {
  const key = `${skill}:${level}`, had = met.get(key); if (had) return had;
  const out = level <= 1 ? new Set<string>() : new Set(metBefore(skill, level - 1));
  if (level > 1) for (const s of guide(buildLevel(skill, level - 1))) if (s.ex.t === "teach" && s.ex.prime?.k === "words") for (const [w] of s.ex.prime.words) out.add(w);
  met.set(key, out); return out;
}

export function guide(l: Lesson): Step[] {
  const p = parseLevelId(l.id), own: Step[] = l.ex.map((ex, i) => ({ ex, i }));
  if (!p) {
    const skill = STORY[l.id]; if (!skill) return own;
    const out: Step[] = [prime(SKILLS.get(skill)!.name, { k: "show", steps: EASY[skill].steps, skill }), ...warm(skill)];
    for (const s of own) { if (s.ex.t === "match") out.push(prime("New words", { k: "words", words: s.ex.pairs })); out.push(s); }
    return out;
  }
  const { skillId: skill, level } = p, known = level > LEARNED ? new Set(SKILLS.get(skill)!.terms.map((t) => t[0])) : new Set(metBefore(skill, level)), out: Step[] = [];
  let mine = own;
  if (level <= GENTLE) {
    // Early levels keep only their plainest questions, and at least one of them is a sum.
    const ask = own.filter((s) => s.ex.t !== "teach" && s.ex.t !== "play" && s.ex.t !== "code" && s.ex.t !== "formula"), cost = (s: Step) => wordsIn(skill, ease(s.ex, 3, known, skill)).length + (s.ex.t === "match" ? 2 : 0) + (s.ex.t === "num" || s.ex.t === "slide" ? 1 : 0);
    const easy = [...ask].sort((a, b) => cost(a) - cost(b) || a.i! - b.i!), first = easy.find((s) => sum(s.ex)), keep = new Set([...(first ? [first] : []), ...easy.filter((s) => s !== first)].slice(0, level === 1 ? 3 : 5));
    mine = own.filter((s) => keep.has(s) || !ask.includes(s)).filter((s) => level > 1 || s.ex.t !== "teach");
    if (level === 1) out.push(prime(SKILLS.get(skill)!.name, { k: "show", steps: EASY[skill].steps, skill }), ...warm(skill));
  }
  let shown = false;
  for (const s of mine) {
    const ex = level <= GENTLE ? ease(plainer(s.ex), 3, known, skill) : s.ex, fresh = wordsIn(skill, ex).filter(([w]) => !known.has(w));
    if (fresh.length) { out.push(prime(fresh.length > 1 ? "New words" : "New word", { k: "words", words: fresh })); fresh.forEach(([w]) => known.add(w)); }
    if (!shown && (level <= 5 || level % 5 === 1) && sum(ex)) { out.push(prime("Watch one first", workedFor(ex)!)); shown = true; }
    out.push({ ex, i: s.i });
  }
  return out;
}

/** A nudge that helps without giving the answer away. */
export function nudge(e: Exercise, lesson?: string): string {
  const x = e.t === "pick" || e.t === "num" ? workedFor(e) : null;
  if (x?.k === "watch") return `Same idea, other numbers: ${x.lines.join(" ")}`;
  switch (e.t) {
    case "num": { const round = (n: number) => { const k = 10 ** Math.floor(Math.log10(Math.max(n, 0.01))); return +(Math.round((n / k) * 2) / 2 * k).toPrecision(3); }; return `It's between ${e.pre ?? ""}${round(e.a * 0.6)} and ${e.pre ?? ""}${round(e.a * 1.6)}.`; }
    case "build": case "formula": return `It starts with “${e.t === "build" ? e.a[0] : e.a.match(/[a-z]+|\d+/i)?.[0]}”.`;
    case "tap": return `Look in the ${e.a < e.candles.length / 2 ? "left" : "right"} half.`;
    case "swipe": { const p = lesson ? parseLevelId(lesson) : null, skill = p?.skillId ?? (lesson ? STORY[lesson] : ""); const t = skill ? SKILLS.get(skill)?.teach[0] : null; return t ? `Remember: ${t[2]}` : ""; }
    default: return "";
  }
}

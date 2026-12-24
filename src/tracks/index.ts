import type { Exercise, Hue } from "../data/course";
import type { Quote } from "../trade/feed";
import { ASK, gameFor } from "../games/ids";
import { PCT2, USD2, ask, m, nn, pc, rng, show, type Gen, type Rng, type SkillDef, type TrackDef } from "./kit";
import { money } from "./money";
import { stocks } from "./stocks";
import { options } from "./options";
import { quant } from "./quant";
import { economy } from "./economy";
import { risk } from "./risk";
import { india } from "./india";
import { crypto } from "./crypto";
import { charts } from "./charts";
import { accounts } from "./accounts";
import { startups } from "./startups";
import { mindset } from "./mindset";
import { trading } from "./trading";
import { alphas } from "./alphas";
import { life } from "./life";
import { earn } from "./earn";
import { handsFor } from "./hands";
import { effort } from "./effort";

export interface Skill { id: string; name: string; line: string; levels: number; real?: string; }
export interface Track { id: string; name: string; line: string; hue: Hue; icon: string; skills: Skill[]; }
export interface Level { id: string; title: string; ex: Exercise[]; }

export const LEVELS_PER_SKILL = 20;
const DEFS: TrackDef[] = [money, india, stocks, charts, trading, options, accounts, quant, alphas, economy, risk, crypto, startups, mindset, life, earn].filter((t) => t.skills.length);
export const SKILLS = new Map<string, SkillDef>(DEFS.flatMap((t) => t.skills.map((s) => [s.id, s] as const)));

export const TRACKS: Track[] = DEFS.map(({ skills, ...t }) => ({ ...t, skills: skills.map(({ id, name, line, real }) => ({ id, name, line, real, levels: LEVELS_PER_SKILL })) }));
export const LEVEL_COUNT = TRACKS.reduce((n, t) => n + t.skills.reduce((k, s) => k + s.levels, 0), 0);
/** Hand-made question templates: concept questions, term questions and number generators. Teaching cards are not counted. */
export const TEMPLATE_COUNT = [...SKILLS.values()].reduce((n, s) => n + s.myths.length + s.facts.length + s.gens.length + 3, 0);

export const SKILL_NAMES: Record<string, string> = Object.fromEntries([...SKILLS.values()].map((s) => [s.id, s.name]));
/** Every term the app teaches, with its meaning. The learner explains these to Pip, and the judge model was trained on them. */
export interface Idea { id: string; skillId: string; term: string; meaning: string; }
export const IDEAS: Idea[] = [...SKILLS.values()].flatMap((s) => s.terms.map(([term, meaning], i) => ({ id: `${s.id}/${i}`, skillId: s.id, term, meaning })));
export const ideasIn = (skillId: string) => IDEAS.filter((i) => i.skillId === skillId);

export function parseLevelId(id: string): { skillId: string; level: number } | null {
  const [, skillId, n] = id.match(/^([a-z]+\.[a-z]+):(\d+)$/) ?? [];
  const level = Number(n);
  return SKILLS.has(skillId) && level >= 1 && level <= LEVELS_PER_SKILL ? { skillId, level } : null;
}
export const levelTitle = (skillId: string, level: number) => `${SKILLS.get(skillId)?.name ?? "Lesson"} ${level}`;
export const trackOf = (skillId: string) => TRACKS.find((t) => t.skills.some((s) => s.id === skillId));

const promptKey = (e: Exercise) => (e.t === "teach" ? e.title : e.t === "swipe" ? e.card : e.t === "match" ? "match" : e.q);

/** Match pairs, "which word means this" and "what does this word mean", all from one glossary. */
const glossary = (terms: SkillDef["terms"]): Gen[] => {
  const pick = (r: Rng, q: string, right: string, rest: string[], why: string): Exercise => { const opts = r.mix([right, ...r.mix(rest).slice(0, 3)]); return { t: "pick", q, opts, a: opts.indexOf(right), why }; };
  return [
    (r) => { const p = r.mix(terms).slice(0, 4); return { t: "match", pairs: p.map(([a, b]) => [a, b]), why: `${p[0][0]}: ${p[0][1].charAt(0).toLowerCase()}${p[0][1].slice(1)}.` }; },
    (r) => { const [t, d] = r.of(terms); return pick(r, `Which term fits? ${d}.`, t, terms.filter((x) => x[0] !== t).map((x) => x[0]), `That's ${t}. ${d}.`); },
    (r) => { const [t, d] = r.of(terms); return pick(r, `What does "${t}" mean?`, d, terms.filter((x) => x[0] !== t).map((x) => x[1]), `${t}: ${d.charAt(0).toLowerCase()}${d.slice(1)}.`); },
  ];
};

/** The same kind of question with other numbers. Worked examples and hints use these. */
const KIN = new WeakMap<Exercise, () => Exercise[]>();
export const kinOf = (e: Exercise): Exercise[] => KIN.get(e)?.() ?? [];
/** A trimmed copy of a question is still the same kind of question. */
export const alike = <T extends Exercise>(from: Exercise, to: T): T => { const f = KIN.get(from); if (f) KIN.set(to, f); return to; };

const PLAIN = new Map<string, Gen[]>();
/** A topic's sums from plainest to trickiest, judged by what they really ask of you. */
function plainest(s: SkillDef): Gen[] {
  let g = PLAIN.get(s.id); if (g) return g; const r = rng(`${s.id}:plain`), cost = (f: Gen) => { let n = 0; for (let i = 0; i < 6; i++) n += effort(f(r, 1)); return n; };
  PLAIN.set(s.id, g = s.gens.map((f) => [cost(f), f] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1])); return g;
}

/** Builds one level. The same seed always gives the same questions. */
export function buildLevel(skillId: string, level: number, seed = 0): Level {
  const s = SKILLS.get(skillId);
  if (!s) throw new Error(`Unknown skill ${skillId}`);
  const lv = Math.max(1, Math.min(LEVELS_PER_SKILL, Math.round(level)));
  const r = rng(`${skillId}:${lv}:${seed}`), band = Math.floor((lv - 1) / 5), opens = (lv - 1) % 5 === 0;
  const ex: Exercise[] = [], used = new Set<string>();
  if (opens) { const [title, big, body] = s.teach[band]; ex.push({ t: "teach", title, big, body }); }
  const total = opens ? 6 : 7, concepts = [4, 3, 3, 2][band];
  /** Templates run easy to hard, so pick the ones nearest this level, with some shuffle. */
  const near = (gs: Gen[]) => gs.map((g, i) => ({ g, s: Math.abs(i / Math.max(1, gs.length - 1) - (lv - 1) / (LEVELS_PER_SKILL - 1)) + r.n() * 0.85 })).sort((a, b) => a.s - b.s).map((x) => x.g);
  const take = (gs: Gen[], n: number) => {
    const out: Exercise[] = [];
    for (let round = 0; out.length < n && round < 12; round++) for (const g of near(gs)) {
      if (out.length >= n) break;
      const e = g(r, lv), k = promptKey(e);
      if (used.has(k)) continue;
      used.add(k); out.push(e);
      KIN.set(e, () => { const all: Exercise[] = [], had = new Set([k]); for (let i = 1; i <= 30; i++) { const x = g(rng(`${skillId}:${lv}:${seed}:again${i}`), lv), p = promptKey(x); if (x.t === e.t && !had.has(p)) { had.add(p); all.push(x); } } return all; });
    }
    return out;
  };
  const myths: Gen[] = s.myths.map(([card, legit, why]) => () => ({ t: "swipe", card, l: "Myth", r: "Legit", a: legit ? "r" : "l", why }));
  const soft = take(r.mix([...myths, ...glossary(s.terms), ...s.facts]), concepts), hard = take(lv <= 3 ? plainest(s).slice(0, lv + 1) : s.gens, total - soft.length);
  // Alternate ideas and arithmetic so no level feels like a worksheet.
  while (soft.length || hard.length) { if (soft.length) ex.push(soft.shift()!); if (hard.length) ex.push(hard.shift()!); }
  ex.push(...handsFor(skillId, lv));
  const game = gameFor(skillId, lv);
  if (game) ex.push({ t: "play", game, skill: skillId, level: lv, seed, q: ASK[game], why: "This one lives in Play too, with longer and harder rounds." });
  return { id: `${skillId}:${lv}`, title: levelTitle(skillId, lv), ex };
}

/** "Today's market", built from real quotes. Rows with missing or silly numbers are ignored. */
export function liveLevel(quotes: Quote[], seed = 0): Level {
  const good = quotes.filter((q, i) => q && q.symbol && Number.isFinite(q.price) && q.price > 0 && Number.isFinite(q.prevClose) && q.prevClose > 0 && Math.abs(q.price / q.prevClose - 1) < 0.6 && quotes.findIndex((x) => x.symbol === q.symbol) === i)
    .map((q) => ({ ...q, ch: (q.price / q.prevClose - 1) * 100 }));
  const id = "live:today", title = "Today's market";
  const r = rng(`${id}:${seed}:${good.map((q) => q.symbol + q.price).join()}`);
  const ex: Exercise[] = [{ t: "teach", title: "Real prices, right now", big: good.length ? `${good.length} live tickers` : undefined, body: "These questions use real market prices. Percent change always compares the latest price with the previous close." }];
  if (!good.length) return { id, title, ex: [{ ...ex[0], body: "Market prices aren't available right now. Try again in a minute." } as Exercise] };
  const mixed = r.mix(good), money2 = (v: number) => m(v, v < 1 ? 4 : 2);
  const usd = mixed.filter((q) => q.currency === "USD" && q.price >= 1);
  const why = (q: (typeof good)[number]) => `${money2(q.price)} ÷ ${money2(q.prevClose)} − 1 = ${pc(q.ch)}.`;
  for (const q of usd.slice(0, 2)) ex.push(ask(r, 1, `${q.symbol} last closed at ${money2(q.prevClose)}. Now it's ${money2(q.price)}. What's the percent change?`, q.ch, [-q.ch, q.price - q.prevClose, q.ch / 10, (1 - q.prevClose / q.price) * 100 + 0.5], PCT2, why(q), "pick"));
  const byMove = [...good].sort((a, b) => Math.abs(b.ch) - Math.abs(a.ch)).slice(0, 4);
  if (byMove.length === 4 && Math.abs(byMove[0].ch) - Math.abs(byMove[1].ch) > 0.02) {
    const opts = r.mix(byMove.map((q) => q.symbol));
    ex.push({ t: "pick", q: "Which of these has moved the most today, up or down?", opts, a: opts.indexOf(byMove[0].symbol), why: `${byMove[0].symbol} is at ${pc(byMove[0].ch)}. ${byMove[1].symbol} comes next at ${pc(byMove[1].ch)}. Direction doesn't matter when you measure size.` });
  }
  const own = usd[2] ?? usd[0];
  if (own) { const n = r.int(3, 40); ex.push(ask(r, 1, `You own ${n} of ${own.symbol} at ${money2(own.price)}. What are they worth?`, n * own.price, [n * own.prevClose, n * own.price * 10, own.price + n], USD2, `${n} × ${money2(own.price)} = ${m(n * own.price)}.`, "pick")); }
  const gain = usd[3] ?? usd[usd.length - 1];
  if (gain && Math.abs(gain.ch) > 0.05) { const n = r.int(5, 50, 5), g = n * (gain.price - gain.prevClose); ex.push(ask(r, 1, `You held ${n} of ${gain.symbol} from the last close (${money2(gain.prevClose)}) until now (${money2(gain.price)}). What did you make or lose?`, g, [-g, n * gain.price, gain.price - gain.prevClose], USD2, `${n} × (${money2(gain.price)} − ${money2(gain.prevClose)}) = ${m(g)}.`, "pick")); }
  const up = mixed.find((q) => Math.abs(q.ch) > 0.05);
  if (up) ex.push({ t: "swipe", card: `${up.symbol} is trading above its previous close.`, l: "Myth", r: "Legit", a: up.ch > 0 ? "r" : "l", why: why(up) });
  const cash = usd[1] ?? usd[0];
  if (cash) { const b = Math.max(1000, Math.ceil((cash.price * 2) / 1000) * 1000), k = Math.floor(b / cash.price); ex.push(ask(r, 1, `You have ${m(b)}. How many whole units of ${cash.symbol} can you buy at ${money2(cash.price)}?`, k, [k + 1, Math.floor(cash.price), k * 2], { d: 0 }, `${m(b)} ÷ ${money2(cash.price)} = ${nn(b / cash.price)}, so ${show(k, { d: 0 })} whole.`, "pick")); }
  if (good.length >= 3) { const n = good.filter((q) => q.ch > 0).length, share = (100 * n) / good.length; ex.push(ask(r, 1, `${n} of the ${good.length} tickers on this board are up. What share is that?`, share, [100 - share, n, (100 * n) / (good.length + 5)], { post: "%", d: 0 }, `${n} ÷ ${good.length} = ${pc(share, 0)}. Traders call this breadth.`, "pick")); }
  return { id, title, ex };
}

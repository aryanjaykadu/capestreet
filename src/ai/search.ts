import { TRACKS } from "../tracks";
import { embed, similar } from "./index";
import { PLAIN } from "./plain";

export interface Found { skillId: string; name: string; score: number; }
interface Doc { skillId: string; name: string; texts: string[]; }

/** Term lists live next to each track. The glob keeps this working while tracks are added. */
const files = import.meta.glob("../tracks/{money,stocks,options,quant,economy,risk,india,crypto,charts,accounts,startups,mindset,trading,alphas,life,earn}.ts", { eager: true }) as Record<string, Record<string, unknown>>;
const terms = new Map<string, [string, string][]>();
for (const f of Object.values(files)) for (const v of Object.values(f)) for (const s of (v as { skills?: { id: string; terms?: [string, string][] }[] })?.skills ?? []) terms.set(s.id, s.terms ?? []);

export const TERMS: ReadonlyMap<string, [string, string][]> = terms;
export const DOCS: Doc[] = TRACKS.flatMap((t) => t.skills.map((s) => ({
  skillId: s.id, name: s.name, texts: [`${s.name}. ${s.line}`, `${t.name}: ${s.name}`, PLAIN[s.id] ?? "", ...(terms.get(s.id) ?? []).map(([a, b]) => `${a}: ${b}`)],
})));

const STOP = new Set("a an and are as at be by do does for from how i in is it me my of on or so that the this to what when why with work works learn about explain teach lesson".split(" "));
const stem = (w: string) => w.replace(/ies$/, "y").replace(/(ing|ed|es|s)$/, "");
const words = (s: string) => [...new Set(s.toLowerCase().match(/[a-z0-9]+/g) ?? [])].filter((w) => !STOP.has(w)).map(stem).filter((w) => w.length > 1);

/** Plain word matching. Used on its own when the meaning model can't load, and to sharpen it when it can. */
export function byWords(topic: string): Found[] {
  const want = words(topic);
  if (!want.length) return [];
  return DOCS.map((d) => {
    const title = new Set(words(`${d.skillId.split(".")[1]} ${d.name}`)), rest = new Set(words(d.texts.join(" ")));
    return { skillId: d.skillId, name: d.name, score: want.reduce((n, w) => n + (title.has(w) ? 1 : rest.has(w) ? 0.55 : 0), 0) / want.length };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
}

let index: Promise<number[][][]> | null = null;
const build = () => (index ??= (async () => {
  // Two short texts for each skill: its own words, and the words people use. Small batches keep the first search quick.
  const texts = DOCS.flatMap((d) => [`${d.texts[0]} ${d.texts.slice(3).map((t) => t.split(":")[0]).join(", ")}`.slice(0, 220), d.texts[2] || d.name]), flat: number[][] = [];
  for (let i = 0; i < texts.length; i += 16) flat.push(...await embed(texts.slice(i, i + 16)));
  const out = DOCS.map((_, i) => [flat[i * 2], flat[i * 2 + 1]]);
  return out;
})().catch((e) => { index = null; throw e; }));

const LIMIT = 4000;
/** Finds the skills closest in meaning to any topic, best first. "Going broke" finds risk without sharing a word. */
export async function findLessons(topic: string): Promise<Found[]> {
  const t = topic.trim().slice(0, 200), plain = byWords(t);
  if (!t) return [];
  try {
    // If the index is still being built, answer with plain words now. It carries on for the next search.
    const slow = new Promise<never>((_, no) => setTimeout(() => no(new Error("slow")), plain.length ? LIMIT : 45_000));
    const [vectors, [q]] = await Promise.race([build().then(async (v) => [v, await embed([t])] as const), slow]);
    const literal = new Map(plain.map((p) => [p.skillId, p.score]));
    return DOCS.map((d, i) => {
      const s = vectors[i].map((v) => similar(q, v)).sort((a, b) => b - a);
      const best = 0.85 * s[0] + 0.15 * (s[1] ?? s[0]);
      return { skillId: d.skillId, name: d.name, score: +(best + 0.2 * (literal.get(d.skillId) ?? 0)).toFixed(3) };
    }).sort((a, b) => b.score - a.score).filter((x) => x.score > 0.28).slice(0, 8);
  } catch { return plain.slice(0, 8); }
}

import { TRACKS } from "../tracks";
import { embed, similar } from "./index";

export interface Found { skillId: string; name: string; score: number; }
interface Doc { skillId: string; name: string; texts: string[]; }

/** Term lists live next to each track. The glob keeps this working while tracks are added. */
const files = import.meta.glob("../tracks/{money,stocks,options,quant,economy,risk}.ts", { eager: true }) as Record<string, Record<string, unknown>>;
const terms = new Map<string, [string, string][]>();
for (const f of Object.values(files)) for (const v of Object.values(f)) for (const s of (v as { skills?: { id: string; terms?: [string, string][] }[] })?.skills ?? []) terms.set(s.id, s.terms ?? []);

export const DOCS: Doc[] = TRACKS.flatMap((t) => t.skills.map((s) => ({
  skillId: s.id, name: s.name, texts: [`${s.name}. ${s.line}`, `${t.name}: ${s.name}`, ...(terms.get(s.id) ?? []).map(([a, b]) => `${a}: ${b}`)],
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
  const flat = await embed(DOCS.flatMap((d) => d.texts));
  let i = 0;
  return DOCS.map((d) => flat.slice(i, (i += d.texts.length)));
})().catch((e) => { index = null; throw e; }));

/** Finds the skills closest in meaning to any topic, best first. "Going broke" finds risk without sharing a word. */
export async function findLessons(topic: string): Promise<Found[]> {
  const t = topic.trim().slice(0, 200), plain = byWords(t);
  if (!t) return [];
  try {
    const vectors = await build(), [q] = await embed([t]);
    const literal = new Map(plain.map((p) => [p.skillId, p.score]));
    return DOCS.map((d, i) => {
      const s = vectors[i].map((v) => similar(q, v)).sort((a, b) => b - a);
      const best = 0.75 * s[0] + 0.125 * ((s[1] ?? s[0]) + (s[2] ?? s[0]));
      return { skillId: d.skillId, name: d.name, score: +(best + 0.2 * (literal.get(d.skillId) ?? 0)).toFixed(3) };
    }).sort((a, b) => b.score - a.score).filter((x) => x.score > 0.28).slice(0, 8);
  } catch { return plain.slice(0, 8); }
}

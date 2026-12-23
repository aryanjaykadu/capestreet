// Writes the words and first questions the Android widgets start with. Run with `npm run android`, which then builds the app.
import { writeFile } from "node:fs/promises";
import { createServer } from "vite";
const vite = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error", cacheDir: "node_modules/.vite-scripts", optimizeDeps: { noDiscovery: true, include: [] } });
const { IDEAS, SKILL_NAMES } = await vite.ssrLoadModule("/src/tracks/index.ts"), { quickOn } = await vite.ssrLoadModule("/src/mind/review.ts"), { DEFAULT_WATCH, listing, short } = await vite.ssrLoadModule("/src/trade/symbols.ts");
const skills = Object.keys(SKILL_NAMES), deck = [];
for (let i = 0; deck.length < 40 && i < 900; i++) { const c = quickOn(`${skills[(i * 7) % skills.length]}`, {}, 1 + i * 31, new Set(deck.map((x) => x.q))); if (c && c.q.length < 110 && c.why.length < 160 && c.opts.length <= 4 && c.opts.every((o) => o.length < 44)) deck.push({ key: c.key, skill: c.skill, q: c.q, opts: c.opts, a: c.a, why: c.why }); }
const ideas = IDEAS.filter((x) => x.meaning.length <= 110).map(({ term, meaning, skillId }) => ({ term, meaning, skill: SKILL_NAMES[skillId] }));
await vite.close();
await writeFile("android/app/src/main/assets/starter.json", JSON.stringify({ v: 1, goal: 30, xp: 0, streak: 0, due: 0, deck, ideas, watch: ["^NSEI", ...DEFAULT_WATCH].map((s) => ({ s, k: short(s), n: listing(s)?.n ?? short(s) })), alerts: [] }));
console.log(deck.length, "questions and", ideas.length, "words are ready for the widgets.");

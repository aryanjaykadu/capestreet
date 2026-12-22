/** Open-source models on this device, helping the coach. They never set a scripted score and never state its facts. */
import { chat, embed, similar, useBrain } from "../ai";
import type { Who } from "../components/Cast";
import { judgeForm, onTable, quoteAt, type CoachTurn, type CoachVerdict, type Near, type Turns, type Verdict } from "./coach";
import { MODELS } from "./models";
import { SCRIPTS } from "./script";

const late = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error("Too slow")), ms))]);

const goodOnes = (scene: string, key: string) => { const [r, e] = key.split(".").map(Number); return [...MODELS[scene][key][0], SCRIPTS[scene].rounds[r][e]!.why]; };
/** Loads the meaning model and the scene's example answers while the curtain is still going up. */
export const warmUp = (scene: string) => { if (MODELS[scene]) void embed(Object.keys(MODELS[scene]).flatMap((k) => [...goodOnes(scene, k), ...MODELS[scene][k][1]])).catch(() => {}); };

/** How near a line is to good and poor answers. Undefined means "rules only". */
export async function nearness(scene: string, before: Turns, text: string): Promise<Near | undefined> {
  if (useBrain.getState().sense !== "ready") return undefined;
  try {
    const key = onTable(scene, before), good = goodOnes(scene, key), poor = MODELS[scene][key][1];
    const [me, ...rest] = await late(embed([text, ...good, ...poor]), 1500);
    const s = rest.map((v) => similar(me, v));
    return { good: Math.max(...s.slice(0, good.length)), poor: Math.max(...s.slice(good.length)) };
  } catch { return undefined; }
}

const VOICE: Record<Who, string> = {
  grizz: "Grizz, a gruff bear who runs a hedge fund, hates optimism and is secretly kind",
  sigma: "Dr. Sigma, a calm, precise frog who runs a quant desk and jokes with a straight face",
  nana: "Nana Yield, a warm, sharp old sheep who calls people dear and notices everything",
  vix: "Vix, a quick, sly fox who writes for a financial paper",
  duck: "Bill Short, a deadpan duck on the risk desk who expects disaster",
  cat: "Dead Cat Bounce, a dramatic cat who can play any part",
  hog: "Spike, a prickly, funny hedgehog on a friendly first dinner date",
};
const PRAISE = /\b(correct|exactly|excellent|perfect|well done|spot on|impress\w*|brilliant|great (answer|point|job)|good (answer|point|job)|you'?re right|nailed)\b/i;
const PAN = /\b(wrong|incorrect|not (right|correct|quite)|mistake|nonsense|terrible)\b/i;

/** Tidies a small model's line and drops it if it asks questions, invents numbers or contradicts the coach. */
export function cleanLine(raw: string, verdict: Verdict, known: string): string | null {
  const t = raw.replace(/[*_#`]/g, "").replace(/^\s*["“]?[A-Z][\w. ]{1,18}:\s*/, "").replace(/^\s*["“]|["”]\s*$/g, "").replace(/\([^)]*\)/g, "").replace(/\s*[—–]\s*/g, ", ").replace(/\p{Extended_Pictographic}/gu, "").replace(/\s+/g, " ").trim();
  const kept = (t.match(/[^.!?]+[.!?]+/g) ?? []).map((s) => s.trim()).filter((s) => !s.endsWith("?")).slice(0, 2).join(" ");
  const facts = new Set(known.match(/\d+(\.\d+)?/g) ?? []);
  if (kept.length < 12 || kept.split(" ").length > 45) return null;
  if ((kept.match(/\d+(\.\d+)?/g) ?? []).some((n) => !facts.has(n))) return null;
  if (verdict === "solid" ? PAN.test(kept) : PRAISE.test(kept)) return null;
  return kept;
}

/** The character reacts in its own words, then asks the coach's question exactly as written. Returns the coach's line if anything goes wrong. */
export async function improvise(who: Who, said: string, r: CoachTurn): Promise<string> {
  if (useBrain.getState().chat !== "ready" || !r.note) return r.line;
  const c = new AbortController(), stop = setTimeout(() => c.abort(), 6000);
  const how = { solid: "The answer was good. Be won over, a little against your will.", shaky: "The answer was only half there. Tease them for it.", wrong: "The answer was wrong. Be let down, but funny about it.", dodge: "They dodged the question. Call that out." }[r.note.verdict];
  try {
    const raw = await chat([
      { role: "system", content: `You are ${VOICE[who]}. You are acting in a short comedy scene. Reply with one or two short sentences, under 25 words in total, reacting to what the other person just said. Mention something specific they said. No questions, no advice, no numbers, no emoji, no stage directions.` },
      { role: "user", content: `They said: "${said.slice(0, 400)}"\n${how}\nIn your own words, make this point: "${r.react}"` },
    ], { maxTokens: 70, temperature: 0.7, signal: c.signal });
    const line = cleanLine(raw, r.note.verdict, said);
    return line ? `${line}${r.ask ? ` ${r.ask}` : ""}` : r.line;
  } catch { return r.line; } finally { clearTimeout(stop); }
}

/* Scenes the learner makes up. The language model plays the part and gives an opinion; the rules check the form. */
const story = (turns: Turns) => turns.map((t) => `${t.who === "user" ? "Learner" : "You"}: ${t.text}`).join("\n");
const part = (custom: string) => `You are acting in a scene that teaches money and business. The learner described it like this: "${custom.slice(0, 300)}". Play the other person in it. Stay in character, be funny and fair, and keep it about money, markets or business. Plain words, no emoji.`;
async function ask<T>(system: string, user: string, schema: object, maxTokens: number): Promise<T> {
  const raw = await late(chat([{ role: "system", content: system }, { role: "user", content: user }], { schema, maxTokens, temperature: 0.5 }), 60_000);
  try { return JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)) as T; } catch { throw new Error("The actor forgot the line. Try again."); }
}
const S = { type: "string" } as const;
const obj = (properties: Record<string, object>) => ({ type: "object", properties, required: Object.keys(properties) });

export async function customTurn(custom: string, turns: Turns, last: boolean): Promise<CoachTurn> {
  if (!turns.length) {
    const { line } = await ask<{ line: string }>(part(custom), "Open the scene. One or two short sentences, ending in one pointed question.", obj({ line: S }), 120);
    return { line, react: line, ask: "", mood: "calm", bluff: 50, note: null };
  }
  const mine = turns.filter((t) => t.who === "user").map((t) => t.text), text = mine[mine.length - 1];
  const r = await ask<{ verdict: Verdict; fix: string; line: string }>(part(custom),
    `${story(turns)}\n\nJudge the learner's last line. verdict: "solid" if it is correct and specific, "shaky" if vague, "wrong" if false, "dodge" if it avoids the question. fix: one sentence under 25 words saying what was right or what was missing. line: your next line in character, under 45 words, ${last ? "ending the scene with no question" : "ending in one new question"}.`,
    obj({ verdict: { type: "string", enum: ["solid", "shaky", "wrong", "dodge"] }, fix: S, line: S }), 240);
  const form = judgeForm(text, mine.slice(0, -1));
  const verdict: Verdict = form.verdict === "dodge" ? "dodge" : r.verdict in { solid: 1, shaky: 1, wrong: 1, dodge: 1 } ? r.verdict : "shaky";
  const bluff = Math.round({ solid: 14, shaky: 52, wrong: 84, dodge: 92 }[verdict] * 0.6 + form.bluff * 0.4);
  return { line: r.line, react: r.line, ask: "", mood: verdict === "solid" ? "impressed" : verdict === "shaky" ? "skeptical" : "angry", bluff, note: { verdict, quote: form.quote || quoteAt(text), fix: r.fix } };
}

export async function customVerdict(custom: string, turns: Turns): Promise<CoachVerdict> {
  const v = await ask<{ headline: string; nailed: string; gap: string; why: string }>(part(custom),
    `${story(turns)}\n\nThe scene is over. headline: a funny one line review of the learner, under 14 words. nailed: the one thing the learner understood best, under 8 words. gap: the money or business topic they were weakest on, 2 to 4 words. why: one sentence on what they should learn about it.`,
    obj({ headline: S, nailed: S, gap: S, why: S }), 200);
  return { headline: v.headline.replace(/^["“]|["”]$/g, ""), nailed: v.nailed ? [v.nailed] : [], gaps: v.gap ? [{ topic: v.gap, why: v.why }] : [], drill: v.gap };
}

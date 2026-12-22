import { z } from "zod";
import { CUSTOM, SCENES, SCENE_TURNS } from "../src/data/scenes.js";
import { HttpError, TEACHER, ask, body, fail, json, limit, str } from "./_lib/claude.js";
import { realQuote } from "./_lib/checks.js";

const Turn = z.object({
  line: z.string().describe("what your character says next, under 55 words, ending in one question or challenge"),
  mood: z.enum(["calm", "impressed", "skeptical", "angry", "amused"]),
  bluff: z.number().int().describe("0 to 100 for the learner's latest reply only. 0: correct, specific and reasoned. 50: vague or partly right. 100: wrong or empty jargon. An honest 'I don't know' with sensible reasoning is about 35"),
  note: z.object({
    verdict: z.enum(["solid", "shaky", "wrong", "dodge"]),
    quote: z.string().describe("3 to 12 words copied exactly from the learner's latest reply"),
    fix: z.string().describe("out of character: what was right, or the correction, under 30 words"),
  }),
});
const Verdict = z.object({
  headline: z.string().describe("one line in your character's voice summing up the performance, under 20 words"),
  nailed: z.array(z.string()).describe("0 to 3 things they really got right, each under 18 words. Empty if nothing was"),
  gaps: z.array(z.object({ topic: z.string().describe("2 to 5 words"), why: z.string().describe("what they missed, under 25 words") })).describe("0 to 3 gaps, most important first"),
  drill: z.string().describe("the single best topic for a short practice lesson, 3 to 10 words"),
});

export async function POST(req: Request) {
  try {
    limit(req, "larp", 40);
    const b = await body(req);
    const custom = str(b.custom, 300);
    const scene = b.scene === "custom" ? CUSTOM : SCENES.find((s) => s.id === b.scene);
    if (!scene || (scene === CUSTOM && custom.length < 8)) throw new HttpError(400, "Describe the scene first.");
    const turns = (Array.isArray(b.turns) ? b.turns : []).slice(0, SCENE_TURNS * 2 + 2).map((t) => ({ who: t?.who === "user" ? "learner" : "you", text: str(t?.text, 900) })).filter((t) => t.text);
    const opening = scene === CUSTOM && turns.length === 0;
    if (!opening && turns.at(-1)?.who !== "learner" && b.final !== true) throw new HttpError(400, "Say something first.");

    const system = `${TEACHER}\n\nThis is the LARP Room, where the learner role-plays being a finance professional and finds out what they really understand.
${scene.brief}
Stay in character in your lines and out of character in notes. Judge finance content, not acting or spelling. Never invent something the learner said.`;
    const stage = `${custom && scene === CUSTOM ? `<scene_from_learner>${custom}</scene_from_learner>\n` : ""}<transcript>\n${turns.map((t) => `${t.who}: ${t.text}`).join("\n")}\n</transcript>`;

    if (b.final === true) {
      if (!turns.some((t) => t.who === "learner")) throw new HttpError(400, "Say something first.");
      return json(await ask(Verdict, { effort: "medium", signal: req.signal, system, prompt: `${stage}\n\nThe scene is over. Judge the learner's whole performance.` }));
    }
    const out = await ask(Turn, {
      effort: "low", signal: req.signal, system,
      prompt: opening ? `${stage}\n\nNobody has spoken yet. Open the scene in character. If the scene isn't about money or business, bend it until it is. Set bluff to 50 and leave quote empty.` : `${stage}\n\nReply to the learner's latest line and judge that line.`,
    });
    const said = turns.at(-1)?.text ?? "";
    return json({ ...out, bluff: Math.max(0, Math.min(100, out.bluff)), note: opening ? null : { ...out.note, quote: realQuote(out.note.quote, said) ? out.note.quote : "" } });
  } catch (e) { return fail(e); }
}

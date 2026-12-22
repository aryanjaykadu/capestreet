import { HttpError, TEACHER, ask, body, explain, fail, limit, str } from "./_lib/claude.js";
import { Draft, Solved, agrees, toExercise, wellFormed } from "./_lib/checks.js";

/**
 * Writes a playable lesson on any finance topic in two passes.
 * One call writes it. A second call answers the questions without the key.
 * Only questions where both agree reach the player.
 */
export async function POST(req: Request) {
  try {
    limit(req, "forge", 10);
    const b = await body(req);
    const topic = str(b.topic, 160), level = str(b.level, 60) || "beginner";
    if (topic.length < 3) throw new HttpError(400, "Tell the forge what you want to learn.");

    const enc = new TextEncoder();
    return new Response(new ReadableStream({
      async start(c) {
        const send = (e: unknown) => c.enqueue(enc.encode(JSON.stringify(e) + "\n"));
        try {
          send({ stage: "writing" });
          const draft = await ask(Draft, {
            effort: "medium", signal: req.signal,
            system: `${TEACHER}\n\nYou write short, playable lessons. Every question must be answerable from the two teaching cards plus basic arithmetic, with exactly one defensible answer. Wrong options should be mistakes a real beginner makes. Do not use live prices or claims about current events. Invent companies for examples.`,
            prompt: `Write a lesson for a learner at this level: ${level}.\n<topic>${topic}</topic>`,
          });
          if (!draft.on_topic) throw new HttpError(422, "The forge only makes lessons about money, markets and the maths behind them.");
          const good = draft.questions.filter(wellFormed);
          send({ stage: "checking", count: good.length });
          const check = await ask(Solved, {
            effort: "medium", signal: req.signal,
            system: "You check finance quiz questions before learners see them. Solve each one yourself from scratch. Flag any question that is ambiguous, wrong or missing information. Be strict: a flagged question costs nothing, a wrong one misleads someone.",
            prompt: JSON.stringify(good.map((q, id) => ({ id, kind: q.kind, question: q.q, options: q.kind === "choice" ? q.options : undefined, unit: q.unit || undefined }))),
          });
          const kept = good.filter((q, i) => agrees(q, check.answers.find((a) => a.id === i))).slice(0, 6);
          if (kept.length < 4) throw new HttpError(502, "Too many of those questions failed the fact check, so the forge threw them out. Try a narrower topic.");
          const teach = draft.teach.slice(0, 2).map((t) => ({ t: "teach" as const, title: t.title, big: t.big.length <= 24 ? t.big : undefined, body: t.body }));
          const qs = kept.map((q) => toExercise(q));
          const ex = teach.length > 1 ? [teach[0], ...qs.slice(0, 2), teach[1], ...qs.slice(2)] : [...teach, ...qs];
          send({ stage: "done", title: draft.title.slice(0, 48), ex, dropped: draft.questions.length - kept.length });
        } catch (e) { if (!req.signal.aborted) send({ stage: "error", error: explain(e).message }); }
        try { c.close(); } catch { /* the player left */ }
      },
    }), { headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" } });
  } catch (e) { return fail(e); }
}

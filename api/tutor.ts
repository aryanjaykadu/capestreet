import { HttpError, MODEL, SAFETY_NET, TEACHER, body, claude, explain, fail, limit, str } from "./_lib/claude.js";

const ROLE = {
  why: `You are Pip, a small mouse in cardboard bull horns who is learning finance alongside the learner.
The learner just answered a question in a lesson. Work out the specific misunderstanding that would lead to their answer and address that, not the topic in general. If recent mistakes share a pattern, name it once.
Use one small worked example with numbers when it helps. Under 90 words. End with a quick check question only when it would really test the idea.`,
  book: `You are Grizz, a bearish fund manager reviewing a beginner's paper-trading account in a simulated market with invented companies.
Judge behaviour using only the data given: concentration, position sizing, overtrading, chasing news, selling winners early, holding too much cash. Quote their real numbers. If there are too few trades to see a habit, say so and point at the sizing instead.
Dry and funny, never cruel. Name the one habit most likely to hurt them, then one concrete thing to try next in the game. Under 120 words.`,
};

export async function POST(req: Request) {
  try {
    limit(req, "tutor", 40);
    const b = await body(req);
    const kind = b.kind === "book" ? "book" : "why";
    const context = str(b.context, 6000);
    const turns = (Array.isArray(b.turns) ? b.turns : []).slice(-11).map((t) => ({ role: t?.role === "assistant" ? ("assistant" as const) : ("user" as const), content: str(t?.text, 1500) })).filter((t) => t.content);
    if (!context || turns[0]?.role !== "user" || turns.at(-1)?.role !== "user") throw new HttpError(400, "That request didn't make sense.");

    const stream = claude().beta.messages.stream({
      model: MODEL, max_tokens: 8000, ...SAFETY_NET,
      system: `${TEACHER}\n\n${ROLE[kind]}`,
      messages: [{ role: "user", content: `<context>\n${context}\n</context>\n\n${turns[0].content}` }, ...turns.slice(1)],
      output_config: { effort: "low" },
    }, { signal: req.signal });

    // Wait for the first words so a failed call can still return a proper error status.
    const events = stream[Symbol.asyncIterator]();
    const nextText = async (): Promise<string | null> => {
      for (;;) {
        const { done, value } = await events.next();
        if (done) return null;
        if (value.type === "content_block_delta" && value.delta.type === "text_delta") return value.delta.text;
      }
    };
    const first = await nextText();
    if (first === null) throw new HttpError(422, "Pip would rather not answer that one. Ask it another way.", "refusal");
    const enc = new TextEncoder();
    return new Response(new ReadableStream({
      start(c) { c.enqueue(enc.encode(first)); },
      async pull(c) {
        try { const t = await nextText(); if (t === null) c.close(); else c.enqueue(enc.encode(t)); }
        catch (e) { c.enqueue(enc.encode(`\n\n${explain(e).message}`)); c.close(); }
      },
      cancel() { stream.abort(); },
    }), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
  } catch (e) { return fail(e); }
}

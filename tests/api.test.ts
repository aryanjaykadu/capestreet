import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { agrees, realQuote, toExercise, wellFormed, type Question } from "../api/_lib/checks";

/** A stand-in for the Claude API. It checks our requests and the way we handle replies, not the model's quality. */
let server: Server;
let replies: ((body: any) => { status?: number; json?: unknown; sse?: string[] })[] = [];
const seen: any[] = [];
const message = (text: string, stop_reason = "end_turn") => ({ json: { id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-6", content: text ? [{ type: "text", text }] : [], stop_reason, usage: { input_tokens: 1, output_tokens: 1 } } });

beforeAll(async () => {
  server = createServer(async (req, res) => {
    let raw = ""; for await (const c of req) raw += c;
    const body = JSON.parse(raw || "{}");
    seen.push({ url: req.url, headers: req.headers, body });
    const r = replies.shift()?.(body) ?? { status: 500, json: { type: "error", error: { type: "api_error", message: "unexpected call" } } };
    if (r.sse) { res.writeHead(200, { "content-type": "text/event-stream" }); for (const e of r.sse) res.write(e); return res.end(); }
    res.writeHead(r.status ?? 200, { "content-type": "application/json" }); res.end(JSON.stringify(r.json));
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.ANTHROPIC_API_KEY = "test-placeholder";
  delete process.env.CLAUDE_MODEL;
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterAll(() => { server.close(); });
beforeEach(() => { replies = []; seen.length = 0; });

let visitor = 0;
const post = (body: unknown, ip = `10.0.0.${++visitor}`) => new Request("http://localhost/api/x", { method: "POST", body: JSON.stringify(body), headers: { "x-real-ip": ip } });
const question = (n: number, over: Partial<Question> = {}): Question => ({ kind: "choice", q: `Question ${n}?`, options: ["a", "b", "c", "d"], correct_option: 1, correct_number: 0, unit: "", why: "Because.", ...over });
const draft = (questions: Question[], on_topic = true) => ({ on_topic, title: "Short selling", teach: [{ title: "One", big: "1", body: "First." }, { title: "Two", big: "2", body: "Second." }], questions });

describe("lesson forge", () => {
  const read = async (r: Response) => (await r.text()).trim().split("\n").map((l) => JSON.parse(l));

  it("drops questions the blind solver disagrees with, and never shows it the answers", async () => {
    const { POST } = await import("../api/forge");
    const qs = [question(0), question(1), question(2), question(3), question(4), question(5, { kind: "number", options: [], correct_option: 0, correct_number: 12.5, unit: "$" }), question(6, { kind: "truefalse", options: [], correct_option: 1 })];
    replies = [
      () => message(JSON.stringify(draft(qs))),
      () => message(JSON.stringify({ answers: qs.map((q, id) => ({ id, option: id === 1 ? 3 : q.correct_option, number: q.correct_number, flawed: id === 2 })) })),
    ];
    const events = await read(await POST(post({ topic: "short selling" })));
    expect(events.map((e) => e.stage)).toEqual(["writing", "checking", "done"]);
    const { ex, dropped } = events[2];
    expect(dropped).toBe(2);
    expect(ex.filter((e: any) => e.t !== "teach").map((e: any) => e.q ?? e.card)).toEqual(["Question 0?", "Question 3?", "Question 4?", "Question 5?", "Question 6?"]);
    for (const e of ex) if (e.t === "pick") expect(e.opts[e.a]).toBe("b");
    const blind = JSON.stringify(seen[1].body.messages);
    expect(blind).not.toContain("correct"); expect(blind).not.toContain("Because");
  });

  it("refuses to serve a lesson when too few questions survive", async () => {
    const { POST } = await import("../api/forge");
    const qs = [0, 1, 2, 3, 4].map((n) => question(n));
    replies = [() => message(JSON.stringify(draft(qs))), () => message(JSON.stringify({ answers: qs.map((_, id) => ({ id, option: id < 2 ? 1 : 0, number: 0, flawed: false })) }))];
    expect((await read(await POST(post({ topic: "options" })))).at(-1)).toMatchObject({ stage: "error", error: expect.stringContaining("fact check") });
  });

  it("turns away topics that aren't about money", async () => {
    const { POST } = await import("../api/forge");
    replies = [() => message(JSON.stringify(draft([], false)))];
    expect((await read(await POST(post({ topic: "how to knit" })))).at(-1).stage).toBe("error");
  });

  it("sends a request the current API accepts", async () => {
    const { POST } = await import("../api/forge");
    replies = [() => message(JSON.stringify(draft([], false)))];
    await read(await POST(post({ topic: "bonds" })));
    const { body, headers } = seen[0];
    expect(body.model).toBe("claude-opus-5-6");
    expect(body.output_config.effort).toBe("medium");
    expect(body.output_config.format.type).toBe("json_schema");
    expect(body.fallbacks).toBe("default");
    expect(headers["anthropic-beta"]).toContain("server-side-fallback-2026-07-01");
    for (const gone of ["temperature", "top_p", "top_k", "thinking", "tool_choice"]) expect(body).not.toHaveProperty(gone);
  });
});

describe("LARP room", () => {
  const turn = (over = {}) => ({ line: "Go on.", mood: "skeptical", bluff: 140, note: { verdict: "shaky", quote: "margins are great", fix: "Say which margin." }, ...over });
  const body = { scene: "pitch", turns: [{ who: "npc", text: "Pitch me." }, { who: "user", text: "Trust me, margins are great!" }] };

  it("clamps the score and keeps only real quotes", async () => {
    const { POST } = await import("../api/larp");
    replies = [() => message(JSON.stringify(turn())), () => message(JSON.stringify(turn({ bluff: 20, note: { verdict: "wrong", quote: "revenue tripled", fix: "x" } })))];
    const a = await (await POST(post(body))).json();
    expect([a.bluff, a.note.quote]).toEqual([100, "margins are great"]);
    const b = await (await POST(post(body))).json();
    expect([b.bluff, b.note.quote]).toEqual([20, ""]);
  });
  it("retries once when the output never matched the schema", async () => {
    const { POST } = await import("../api/larp");
    replies = [() => message("", "schema_enforcement_failed"), () => message(JSON.stringify(turn()))];
    expect((await POST(post(body))).status).toBe(200);
    expect(seen).toHaveLength(2);
  });
  it("explains refusals, bad keys and bad input without leaking details", async () => {
    const { POST } = await import("../api/larp");
    replies = [() => message("", "refusal")];
    expect((await POST(post(body))).status).toBe(422);
    replies = [() => ({ status: 401, json: { type: "error", error: { type: "authentication_error", message: "invalid x-api-key secret-detail" } } })];
    const r = await POST(post(body));
    expect(r.status).toBe(503);
    expect(await r.text()).not.toContain("secret-detail");
    expect((await POST(post({ scene: "nope", turns: [] }))).status).toBe(400);
    expect((await POST(post({ scene: "custom", custom: "hi", turns: [] }))).status).toBe(400);
  });
});

describe("tutor", () => {
  const ask = { kind: "why", context: "{}", turns: [{ role: "user", text: "Why?" }] };
  it("streams plain text", async () => {
    const { POST } = await import("../api/tutor");
    const ev = (type: string, data: object) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
    replies = [() => ({ sse: [
      ev("message_start", { message: { ...message("").json, stop_reason: null } }), ev("content_block_start", { index: 0, content_block: { type: "text", text: "" } }),
      ...["Think ", "of cheese."].map((text) => ev("content_block_delta", { index: 0, delta: { type: "text_delta", text } })),
      ev("content_block_stop", { index: 0 }), ev("message_delta", { delta: { stop_reason: "end_turn" }, usage: { output_tokens: 3 } }), ev("message_stop", {}),
    ] })];
    const r = await POST(post(ask));
    expect(await r.text()).toBe("Think of cheese.");
  });
  it("limits one visitor without blocking others", async () => {
    const { POST } = await import("../api/tutor");
    let last = 200;
    for (let i = 0; i < 41; i++) last = (await POST(post({ kind: "why" }, "9.9.9.9"))).status;
    expect(last).toBe(429);
    expect((await POST(post({ kind: "why" }, "9.9.9.8"))).status).toBe(400);
  });
});

describe("fact checks", () => {
  it("rejects malformed questions", () => {
    expect(wellFormed(question(1))).toBe(true);
    expect(wellFormed(question(1, { options: ["a", "A", "b", "c"] }))).toBe(false);
    expect(wellFormed(question(1, { correct_option: 4 }))).toBe(false);
    expect(wellFormed(question(1, { kind: "number", correct_number: -4 }))).toBe(false);
  });
  it("allows rounding, not wrong numbers", () => {
    const q = question(1, { kind: "number", correct_number: 33.33 });
    const a = { id: 0, option: 0, flawed: false };
    expect(agrees(q, { ...a, number: 33.3333 })).toBe(true);
    expect(agrees(q, { ...a, number: 34 })).toBe(false);
    expect(agrees(q, undefined)).toBe(false);
  });
  it("keeps the right answer right after shuffling", () => {
    for (let i = 0; i < 50; i++) { const e = toExercise(question(1)); if (e.t === "pick") expect(e.opts[e.a]).toBe("b"); }
  });
  it("matches quotes loosely but honestly", () => {
    expect(realQuote("Margins are GREAT", "trust me: margins are great!")).toBe(true);
    expect(realQuote("margins are bad", "margins are great")).toBe(false);
  });
});

describe("checkout", () => {
  it("prices come from the server and unknown items are refused", async () => {
    const { POST, GET } = await import("../api/checkout");
    const real = globalThis.fetch;
    process.env.STRIPE_SECRET_KEY = "sk_test_placeholder";
    let sent = "";
    vi.stubGlobal("fetch", async (url: string, init: any) => { sent = `${url} ${init.body ?? ""}`; return Response.json(init.method === "POST" ? { url: "https://checkout.stripe.com/x" } : { payment_status: "unpaid", metadata: { item: "wheel" } }); });
    expect(await (await POST(post({ item: "plus", usd: 0.01 }))).json()).toEqual({ url: "https://checkout.stripe.com/x" });
    expect(decodeURIComponent(sent)).toContain("[unit_amount]=499");
    expect((await POST(post({ item: "constructor" }))).status).toBe(400);
    expect(await (await GET(new Request("http://localhost/api/checkout?session_id=cs_test_abc"))).json()).toMatchObject({ paid: false });
    vi.stubGlobal("fetch", real);
    delete process.env.STRIPE_SECRET_KEY;
  });
});

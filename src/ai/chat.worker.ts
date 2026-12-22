import { CreateMLCEngine, hasModelInCache, type MLCEngineInterface } from "@mlc-ai/web-llm";
import type { ChatJob, ChatReply } from "./protocol";

/** Runs the language model off the main thread, so the game never stutters while it thinks. */
let engine: MLCEngineInterface | null = null;
let current = 0;
const dropped = new Set<number>();
const say = (m: ChatReply) => postMessage(m);

async function load(id: string, cachedOnly: boolean) {
  if (engine) return say({ type: "ready" });
  if (cachedOnly && !(await hasModelInCache(id))) return say({ type: "missing" });
  engine = await CreateMLCEngine(id, { initProgressCallback: (p) => say({ type: "progress", at: p.progress, text: p.text }) });
  say({ type: "ready" });
}

async function run(j: Extract<ChatJob, { type: "chat" }>) {
  if (dropped.delete(j.n)) return;
  current = j.n;
  let all = "", tps = 0;
  const stream = await engine!.chat.completions.create({
    messages: j.messages, stream: true, stream_options: { include_usage: true }, max_tokens: j.maxTokens, temperature: j.temperature, top_p: 0.9, frequency_penalty: 0.2,
    ...(j.schema ? { response_format: { type: "json_object" as const, schema: j.schema } } : {}),
  });
  for await (const c of stream) {
    const t = c.choices[0]?.delta?.content;
    if (t) { all += t; say({ type: "text", n: j.n, all }); }
    if (c.usage) tps = c.usage.extra?.decode_tokens_per_s ?? 0;
  }
  current = 0;
  if (!dropped.delete(j.n)) say({ type: "done", n: j.n, all, tps });
}

self.onmessage = async ({ data }: MessageEvent<ChatJob>) => {
  if (data.type === "abort") {
    dropped.add(data.n);
    if (current === data.n) await engine?.interruptGenerate();
    return;
  }
  const n = data.type === "chat" ? data.n : 0;
  try { await (data.type === "load" ? load(data.id, data.cachedOnly) : run(data)); }
  catch (e) { current = 0; say({ type: "fail", n, error: String((e as Error)?.message ?? e) }); }
};

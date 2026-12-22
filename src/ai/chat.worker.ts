import { CreateMLCEngine, hasModelInCache, type MLCEngineInterface } from "@mlc-ai/web-llm";
import type { ChatJob, ChatReply } from "./protocol";

/** Runs the language model off the main thread, so the game never stutters while it thinks. */
let engine: MLCEngineInterface | null = null;
let current = 0;
const dropped = new Set<number>();
const say = (m: ChatReply) => postMessage(m);
/** With thinking off, Qwen3 still opens with an empty thinking block. */
const spoken = (s: string) => s.replace(/^\s*<think>[\s\S]*?<\/think>\s*/, "").replace(/^\s*<(t(h(i(n(k(>[\s\S]*)?)?)?)?)?)?$/, "");

async function load(id: string, cachedOnly: boolean) {
  if (engine) return say({ type: "ready" });
  if (cachedOnly && !(await hasModelInCache(id))) return say({ type: "missing" });
  engine = await CreateMLCEngine(id, { initProgressCallback: (p) => say({ type: "progress", at: p.progress, text: p.text }) });
  // The first reply on a new device compiles the graphics code, which can take a while. Do it behind the progress bar.
  say({ type: "progress", at: 1, text: "Compiling shaders" });
  await engine.chat.completions.create({ messages: [{ role: "user", content: "Hi" }], max_tokens: 1, extra_body: { enable_thinking: false } });
  say({ type: "ready" });
}

async function run(j: Extract<ChatJob, { type: "chat" }>) {
  if (dropped.delete(j.n)) return;
  current = j.n;
  let all = "", tps = 0;
  const stream = await engine!.chat.completions.create({
    messages: j.messages, stream: true, stream_options: { include_usage: true }, max_tokens: j.maxTokens, temperature: j.temperature, top_p: 0.9, extra_body: { enable_thinking: false },
    ...(j.schema ? { response_format: { type: "json_object" as const, schema: j.schema } } : {}),
  });
  for await (const c of stream) {
    const t = c.choices[0]?.delta?.content;
    if (t) { all += t; const s = spoken(all); if (s) say({ type: "text", n: j.n, all: s }); }
    if (c.usage) tps = c.usage.extra?.decode_tokens_per_s ?? 0;
  }
  current = 0;
  if (!dropped.delete(j.n)) say({ type: "done", n: j.n, all: spoken(all), tps });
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

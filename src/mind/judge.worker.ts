import { AutoModelForSequenceClassification, AutoTokenizer, env, type PreTrainedModel, type PreTrainedTokenizer } from "@huggingface/transformers";

/** Runs Cape Judge, the small model trained for this app. Its weights ship with the app, so nothing is fetched from anywhere else. */
env.allowLocalModels = true; env.allowRemoteModels = false; env.useBrowserCache = false; env.localModelPath = "/"; // A full web address here makes the library think the tokenizer is missing.
let ready: Promise<[PreTrainedTokenizer, PreTrainedModel]> | null = null;
self.onmessage = async ({ data }: MessageEvent<{ n: number; a: string[]; b: string[] }>) => {
  try {
    ready ??= Promise.all([AutoTokenizer.from_pretrained("judge/1"), AutoModelForSequenceClassification.from_pretrained("judge/1", { dtype: "q8", device: "wasm" })]);
    const [tok, model] = await ready;
    if (!data.a.length) return postMessage({ n: data.n, p: [] });
    const { logits } = await model(tok(data.a, { text_pair: data.b, padding: true, truncation: true, max_length: 160 }));
    const p = (logits.tolist() as number[][]).map((row) => { const top = Math.max(...row), e = row.map((x) => Math.exp(x - top)), sum = e.reduce((x, y) => x + y, 0); return e.map((x) => x / sum); });
    postMessage({ n: data.n, p });
  } catch (e) { ready = null; postMessage({ n: data.n, error: String((e as Error)?.message ?? e) }); }
};

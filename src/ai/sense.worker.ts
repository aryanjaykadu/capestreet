import { pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";
import { SENSE_MODEL } from "./models";

/** Turns sentences into vectors on the processor, so it works on any phone or laptop. */
let pipe: Promise<FeatureExtractionPipeline> | null = null;
self.onmessage = async ({ data }: MessageEvent<{ n: number; texts: string[] }>) => {
  try {
    pipe ??= pipeline("feature-extraction", SENSE_MODEL.id, { dtype: "q8", device: "wasm" }) as Promise<FeatureExtractionPipeline>;
    const out = await (await pipe)(data.texts, { pooling: "mean", normalize: true });
    postMessage({ n: data.n, vectors: out.tolist() as number[][] });
  } catch (e) { pipe = null; postMessage({ n: data.n, error: String((e as Error)?.message ?? e) }); }
};

/** Open-source models, downloaded once from Hugging Face and kept by the browser.
    Picked by testing five on this app's own prompts: Qwen3 1.7B was the only one that never got the finance wrong. */
export const CHAT_MODEL = {
  name: "Qwen3 1.7B", by: "Alibaba Qwen", licence: "Apache 2.0", mb: 984,
  /** f16 is faster. Some graphics chips can't do it, so they get the f32 build. */
  f16: "Qwen3-1.7B-q4f16_1-MLC", f32: "Qwen3-1.7B-q4f32_1-MLC",
};
export const SENSE_MODEL = { id: "Xenova/all-MiniLM-L6-v2", name: "MiniLM", by: "Sentence Transformers", licence: "Apache 2.0", mb: 23 };

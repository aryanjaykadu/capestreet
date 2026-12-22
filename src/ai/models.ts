/** Open-source models, downloaded once from Hugging Face and kept by the browser. */
export const CHAT_MODEL = {
  name: "Qwen2.5 1.5B", by: "Alibaba Qwen", licence: "Apache 2.0", mb: 880,
  /** f16 is faster. Some graphics chips can't do it, so they get the f32 build. */
  f16: "Qwen2.5-1.5B-Instruct-q4f16_1-MLC", f32: "Qwen2.5-1.5B-Instruct-q4f32_1-MLC",
};
export const SENSE_MODEL = { id: "Xenova/all-MiniLM-L6-v2", name: "MiniLM", by: "Sentence Transformers", licence: "Apache 2.0", mb: 23 };

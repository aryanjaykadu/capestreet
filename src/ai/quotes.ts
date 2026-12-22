const squash = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}%$.]+/gu, " ").trim();
/** Keeps a quote only when the learner really said it. */
export const realQuote = (quote: string, said: string) => { const q = squash(quote); return q.length > 3 && squash(said).includes(q); };

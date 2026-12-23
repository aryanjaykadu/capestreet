import { chat, useBrain } from "../ai";
import { vetted } from "../ai/guard";
import { factsOf, pipMessages, tidy, type Kind, type Turn } from "../ai/pip";
export type { Turn } from "../ai/pip";

/** `ai` is always true now: the coach, search and explanations run on this device and need no server. */
export interface Status { ai: boolean; pay: "off" | "test" | "live"; }
export class AiError extends Error { constructor(message: string, public code = "error") { super(message); } }

export const getStatus = (): Promise<Status> => fetch("/api/status").then((r) => r.json()).then((s) => ({ ai: true, pay: s.pay ?? "off" })).catch(() => ({ ai: true, pay: "off" }));

/** Pip or Grizz answers on this device. Sentences appear only after their sums pass the checks in guard.ts; a bad one is thrown away and tried again. */
export async function askPip(body: { kind: Kind; context: string; turns: Turn[] }, onText: (t: string) => void, signal?: AbortSignal) {
  if (useBrain.getState().chat !== "ready") throw new AiError("The brain is still asleep.", "asleep");
  const facts = factsOf(body.kind, body.context, body.turns.length === 1), messages = pipMessages(body.kind, body.context, body.turns);
  for (let attempt = 0; attempt < 3; attempt++) {
    const all = await chat(messages, { maxTokens: 150, temperature: 0.3 + attempt * 0.25, signal, onText: (t) => { const { ok } = vetted(tidy(t), facts); if (ok) onText(ok); } });
    const { ok } = vetted(tidy(all, true), facts);
    if (ok.split(" ").length >= 6) return ok;
    onText("");
  }
  throw new AiError("My sums didn't check out, so I threw that answer away. Trust the one above, or try again.", "unsure");
}

export type Verdict = "solid" | "shaky" | "wrong" | "dodge";
export interface ActTurn { line: string; mood: "calm" | "impressed" | "skeptical" | "angry" | "amused"; bluff: number; note: { verdict: Verdict; quote: string; fix: string } | null; }
export interface ActVerdict { headline: string; nailed: string[]; gaps: { topic: string; why: string }[]; drill: string; }

export async function checkout(item: string): Promise<{ url: string }> {
  const res = await fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ item }) })
    .catch(() => { throw new AiError("Can't reach the server. Check your connection and try again.", "offline"); });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new AiError(j.error ?? "Something went wrong on the server. Try again in a moment.", j.code);
  return j;
}
export const confirmCheckout = (id: string): Promise<{ paid: boolean; kind: string; cheddar: number; cape?: 1 | 2 | 3 }> =>
  fetch(`/api/checkout?session_id=${encodeURIComponent(id)}`).then((r) => { if (!r.ok) throw new AiError("Couldn't confirm that payment yet."); return r.json(); });

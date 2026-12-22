import { chat, useBrain } from "../ai";
import { pipMessages, tidy, type Kind, type Turn } from "../ai/pip";
export type { Turn } from "../ai/pip";

/** `ai` is always true now: the coach, search and explanations run on this device and need no server. */
export interface Status { ai: boolean; pay: "off" | "test" | "live"; }
export class AiError extends Error { constructor(message: string, public code = "error") { super(message); } }

export const getStatus = (): Promise<Status> => fetch("/api/status").then((r) => r.json()).then((s) => ({ ai: true, pay: s.pay ?? "off" })).catch(() => ({ ai: true, pay: "off" }));

/** Pip or Grizz answers from the lesson's own answer key, using the model on this device. */
export async function askPip(body: { kind: Kind; context: string; turns: Turn[] }, onText: (t: string) => void, signal?: AbortSignal) {
  if (useBrain.getState().chat !== "ready") throw new AiError("The brain is still asleep.", "asleep");
  const all = await chat(pipMessages(body.kind, body.context, body.turns), { maxTokens: 170, temperature: 0.3, signal, onText: (t) => onText(tidy(t)) });
  const text = tidy(all, true);
  if (!text) throw new AiError("Pip lost their train of thought. Try again.");
  return text;
}

export type Verdict = "solid" | "shaky" | "wrong" | "dodge";
export interface LarpTurn { line: string; mood: "calm" | "impressed" | "skeptical" | "angry" | "amused"; bluff: number; note: { verdict: Verdict; quote: string; fix: string } | null; }
export interface LarpVerdict { headline: string; nailed: string[]; gaps: { topic: string; why: string }[]; drill: string; }

export async function checkout(item: string): Promise<{ url: string }> {
  const res = await fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ item }) })
    .catch(() => { throw new AiError("Can't reach the server. Check your connection and try again.", "offline"); });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new AiError(j.error ?? "Something went wrong on the server. Try again in a moment.", j.code);
  return j;
}
export const confirmCheckout = (id: string): Promise<{ paid: boolean; kind: string; cheddar: number }> =>
  fetch(`/api/checkout?session_id=${encodeURIComponent(id)}`).then((r) => { if (!r.ok) throw new AiError("Couldn't confirm that payment yet."); return r.json(); });

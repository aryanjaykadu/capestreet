import type { Exercise } from "../data/course";

export interface Status { ai: boolean; pay: "off" | "test" | "live"; }
export class AiError extends Error { constructor(message: string, public code = "error") { super(message); } }

async function post(path: string, body: unknown, signal?: AbortSignal) {
  let res: Response;
  try { res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal }); }
  catch (e) { if ((e as Error).name === "AbortError") throw e; throw new AiError("Can't reach the server. Check your connection and try again.", "offline"); }
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    throw new AiError(j.error ?? "Something went wrong on the server. Try again in a moment.", j.code);
  }
  return res;
}

export const getStatus = (): Promise<Status> => fetch("/api/status").then((r) => r.json()).catch(() => ({ ai: false, pay: "off" }));

export interface Turn { role: "user" | "assistant"; text: string; }
export async function askPip(body: { kind: "why" | "book"; context: string; turns: Turn[] }, onText: (t: string) => void, signal?: AbortSignal) {
  const res = await post("/api/tutor", body, signal);
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
  let all = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    all += value;
    onText(all);
  }
  if (!all.trim()) throw new AiError("Pip lost their train of thought. Try again.");
  return all;
}

export type Verdict = "solid" | "shaky" | "wrong" | "dodge";
export interface LarpTurn { line: string; mood: "calm" | "impressed" | "skeptical" | "angry" | "amused"; bluff: number; note: { verdict: Verdict; quote: string; fix: string } | null; }
export interface LarpVerdict { headline: string; nailed: string[]; gaps: { topic: string; why: string }[]; drill: string; }
export interface LarpBody { scene: string; custom?: string; turns: { who: "user" | "npc"; text: string }[]; }
export const larpTurn = (b: LarpBody): Promise<LarpTurn> => post("/api/larp", b).then((r) => r.json());
export const larpVerdict = (b: LarpBody): Promise<LarpVerdict> => post("/api/larp", { ...b, final: true }).then((r) => r.json());

export type ForgeEvent =
  | { stage: "writing" } | { stage: "checking"; count: number }
  | { stage: "done"; title: string; ex: Exercise[]; dropped: number }
  | { stage: "error"; error: string };
export async function forge(topic: string, level: string, onEvent: (e: ForgeEvent) => void, signal?: AbortSignal) {
  const res = await post("/api/forge", { topic, level }, signal);
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "", ended = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += value;
    const lines = buf.split("\n");
    buf = lines.pop()!;
    for (const l of lines) if (l.trim()) {
      const e = JSON.parse(l) as ForgeEvent;
      if (e.stage === "error") throw new AiError(e.error);
      if (e.stage === "done") ended = true;
      onEvent(e);
    }
  }
  if (!ended) throw new AiError("The forge went cold halfway through. Try again.");
}

export const checkout = (item: string): Promise<{ url: string }> => post("/api/checkout", { item }).then((r) => r.json());
export const confirmCheckout = (id: string): Promise<{ paid: boolean; kind: string; cheddar: number }> =>
  fetch(`/api/checkout?session_id=${encodeURIComponent(id)}`).then((r) => { if (!r.ok) throw new AiError("Couldn't confirm that payment yet."); return r.json(); });

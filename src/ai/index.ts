import { create } from "zustand";
import { CHAT_MODEL } from "./models";
import type { ChatJob, ChatReply } from "./protocol";

/** The brain: open-source models that run in this browser. Nothing you type leaves the device, and there is no API key. */
export interface Brain {
  /** The language model that writes lines and explanations. Needs WebGPU. */
  chat: "off" | "loading" | "ready" | "unsupported" | "error"; progress: number; note: string;
  /** The small model that understands meaning. Runs everywhere. */
  sense: "off" | "loading" | "ready" | "error";
  /** Set once the language model has been saved on this device. */
  saved?: boolean;
  /** Words per second is roughly three quarters of this. */
  speed?: number;
}
export const useBrain = create<Brain>(() => ({ chat: "off", progress: 0, note: "", sense: "off" }));
export interface Msg { role: "system" | "user" | "assistant"; content: string; }
export interface ChatOpts { onText?: (all: string) => void; maxTokens?: number; temperature?: number; signal?: AbortSignal; /** JSON schema the reply must follow. */ schema?: object; }

const set = useBrain.setState;
const KEY = "capestreet-brain";
const saved = { get: () => { try { return localStorage.getItem(KEY); } catch { return null; } }, set: (v: string | null) => { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch { /* private mode */ } } };

/* The language model */
let worker: Worker | null = null;
let waking: Promise<void> | null = null;
let settle: { ok: () => void; no: (e: Error) => void } | null = null;
let jobs = 0;
const open = new Map<number, { onText?: (all: string) => void; ok: (all: string) => void; no: (e: Error) => void }>();
const tell = (j: ChatJob) => worker?.postMessage(j);

/** "Fetching param cache[12/30]: 310MB fetched. 35% completed" becomes something a person would say. */
export function progressNote(text: string, at: number) {
  const mb = text.match(/(\d+)\s*MB (fetched|loaded)/i);
  if (/shader|compil/i.test(text)) return "Warming up the graphics chip";
  if (/finish/i.test(text)) return "Awake";
  if (/cache/i.test(text) && /load/i.test(text) && !/fetch/i.test(text)) return "Loading from this device";
  return mb && mb[2].toLowerCase() === "fetched" ? `${mb[1]} of ${CHAT_MODEL.mb} MB` : `${Math.round(at * 100)}%`;
}

function stopWorker(why: Error) {
  worker?.terminate(); worker = null; waking = null;
  for (const j of open.values()) j.no(why);
  open.clear();
}

function hear({ data: m }: MessageEvent<ChatReply>) {
  if (m.type === "progress") return set({ progress: Math.max(useBrain.getState().progress, m.at), note: progressNote(m.text, m.at) });
  if (m.type === "ready") { set({ chat: "ready", progress: 1, note: "Awake", saved: true }); return settle?.ok(); }
  if (m.type === "missing") { saved.set(null); set({ chat: "off", progress: 0, note: "", saved: false }); settle?.no(new Error("Not downloaded yet.")); return stopWorker(new Error("Not downloaded yet.")); }
  if (m.type === "text") return open.get(m.n)?.onText?.(m.all);
  if (m.type === "done") { if (m.tps) set({ speed: Math.round(m.tps) }); open.get(m.n)?.ok(m.all.trim()); return void open.delete(m.n); }
  console.warn("brain", m.error);
  if (m.n) { open.get(m.n)?.no(new Error("The brain lost its train of thought. Try again.")); open.delete(m.n); if (/device|lost|dispose/i.test(m.error)) { stopWorker(new Error(m.error)); set({ chat: "off", progress: 0, note: "" }); } return; }
  const note = /quota|storage/i.test(m.error) ? "There isn't enough free space in this browser." : /fetch|network/i.test(m.error) ? "The download was interrupted. It picks up where it stopped." : /memory|device|buffer/i.test(m.error) ? "This graphics chip ran out of memory." : "It didn't start. Try again.";
  set({ chat: "error", note }); settle?.no(new Error(note)); stopWorker(new Error(note));
}

async function pickBuild(): Promise<string | null> {
  const gpu = (navigator as { gpu?: { requestAdapter(): Promise<{ features: { has(f: string): boolean } } | null> } }).gpu;
  const a = await gpu?.requestAdapter().catch(() => null);
  return a ? (a.features.has("shader-f16") ? CHAT_MODEL.f16 : CHAT_MODEL.f32) : null;
}

function wake(cachedOnly: boolean): Promise<void> {
  return (waking ??= (async () => {
    const id = await pickBuild();
    if (!id) { set({ chat: "unsupported", note: "This browser has no WebGPU. Chrome, Edge and recent Safari do." }); throw new Error("This browser can't run the language model."); }
    set({ chat: "loading", progress: 0, note: cachedOnly ? "Loading from this device" : "Starting" });
    if (!cachedOnly) void navigator.storage?.persist?.().catch(() => {});
    worker = new Worker(new URL("./chat.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = hear;
    await new Promise<void>((ok, no) => {
      settle = { ok, no };
      worker!.onerror = () => { set({ chat: "error", note: "It didn't start. Try again." }); no(new Error("It didn't start. Try again.")); stopWorker(new Error("stopped")); };
      tell({ type: "load", id, cachedOnly });
    });
    saved.set(id);
  })().catch((e) => { waking = null; throw e; }));
}

/** Downloads the language model once. After that it loads from this device, online or not. */
export const wakeBrain = (): Promise<void> => wake(false);

export async function chat(messages: Msg[], o: ChatOpts = {}): Promise<string> {
  if (useBrain.getState().chat !== "ready") { if (!waking) throw new Error("Wake the brain first."); await waking; }
  if (o.signal?.aborted) throw new DOMException("Stopped", "AbortError");
  const n = ++jobs;
  return new Promise<string>((ok, no) => {
    open.set(n, { onText: o.onText, ok, no });
    o.signal?.addEventListener("abort", () => { if (!open.delete(n)) return; tell({ type: "abort", n }); no(new DOMException("Stopped", "AbortError")); }, { once: true });
    tell({ type: "chat", n, messages, maxTokens: o.maxTokens ?? 220, temperature: o.temperature ?? 0.4, schema: o.schema && JSON.stringify(o.schema) });
  });
}

/* The meaning model */
let senser: Worker | null = null;
let asks = 0;
const waiting = new Map<number, { ok: (v: number[][]) => void; no: (e: Error) => void }>();
const known = new Map<string, number[]>();

/** Turns texts into unit vectors, so meaning can be compared. Downloads a small model on first use. */
export async function embed(texts: string[]): Promise<number[][]> {
  const fresh = [...new Set(texts)].filter((t) => !known.has(t));
  if (fresh.length) {
    if (!senser) {
      set({ sense: "loading" });
      senser = new Worker(new URL("./sense.worker.ts", import.meta.url), { type: "module" });
      senser.onmessage = ({ data }: MessageEvent<{ n: number; vectors?: number[][]; error?: string }>) => {
        const w = waiting.get(data.n); waiting.delete(data.n);
        if (data.vectors) { set({ sense: "ready" }); w?.ok(data.vectors); } else { console.warn("sense", data.error); set({ sense: "error" }); w?.no(new Error("The meaning model didn't load.")); }
      };
      senser.onerror = () => { senser = null; set({ sense: "error" }); for (const w of waiting.values()) w.no(new Error("The meaning model didn't load.")); waiting.clear(); };
    }
    // Small batches keep memory low on phones.
    for (let i = 0; i < fresh.length; i += 32) {
      const part = fresh.slice(i, i + 32), n = ++asks;
      const v = await new Promise<number[][]>((ok, no) => { waiting.set(n, { ok, no }); senser!.postMessage({ n, texts: part }); });
      part.forEach((t, k) => known.set(t, v[k]));
    }
  }
  const out = texts.map((t) => known.get(t)!);
  if (known.size > 3000) known.clear();
  return out;
}
export const similar = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);

// A model that is already on this device wakes up by itself. A new download always waits for a tap.
if (typeof window !== "undefined" && saved.get()) {
  set({ saved: true });
  setTimeout(() => void wake(true).catch(() => {}), 2500);
}

/** Speaking lines and hearing them, using what the browser already has. */
import { useSyncExternalStore } from "react";
import type { Who } from "../components/Cast";

const KEY = "capestreet-voices", heard = new Set<() => void>();
let on = false;
try { on = localStorage.getItem(KEY) === "1"; } catch { /* private mode */ }
export const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;
export const hush = () => { if (canSpeak) speechSynthesis.cancel(); };
export function setVoices(v: boolean) { on = v; try { localStorage.setItem(KEY, v ? "1" : "0"); } catch { /* private mode */ } if (!v) hush(); heard.forEach((f) => f()); }
export const useVoices = () => useSyncExternalStore((f) => { heard.add(f); return () => heard.delete(f); }, () => on, () => false);

const TONE: Record<Who, [pitch: number, rate: number]> = { grizz: [0.45, 0.95], sigma: [0.8, 0.92], nana: [1.45, 0.9], vix: [1.15, 1.12], duck: [0.65, 0.88], cat: [1.3, 1], hog: [1.25, 1.08] };
export function speak(who: Who, text: string) {
  if (!on || !canSpeak) return;
  hush();
  const u = new SpeechSynthesisUtterance(text);
  [u.pitch, u.rate] = TONE[who]; u.lang = "en-US";
  const mine = speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
  if (mine.length) u.voice = mine[Object.keys(TONE).indexOf(who) % mine.length];
  speechSynthesis.speak(u);
}

interface Heard { results: ArrayLike<ArrayLike<{ transcript: string }>>; }
interface Ears { lang: string; interimResults: boolean; continuous: boolean; onresult: ((e: Heard) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null; start(): void; stop(): void; }
const Rec = (typeof window === "undefined" ? undefined : (window as unknown as Record<string, unknown>).SpeechRecognition ?? (window as unknown as Record<string, unknown>).webkitSpeechRecognition) as (new () => Ears) | undefined;
export const canHear = !!Rec;
/** Starts listening. Returns a function that stops it. */
export function listen(onText: (t: string) => void, onEnd: (problem: string) => void): () => void {
  const r = new Rec!();
  let problem = "";
  r.lang = navigator.language?.startsWith("en") ? navigator.language : "en-US"; r.interimResults = true; r.continuous = true;
  r.onresult = (e) => onText(Array.from(e.results).map((x) => x[0].transcript).join(" ").replace(/\s+/g, " ").trim());
  r.onerror = (e) => { problem = e.error === "not-allowed" ? "The microphone is blocked. Allow it in your browser's site settings." : e.error === "network" ? "Your browser's speech service is offline. You can still type." : e.error === "no-speech" ? "I didn't hear anything. Try again." : ""; };
  r.onend = () => onEnd(problem);
  r.start();
  return () => r.stop();
}

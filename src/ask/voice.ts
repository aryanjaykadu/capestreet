import { aloud, breaths, type Say } from "./think";

/** Pip's mouth and ears, using what the browser already has. */
export const canTalk = typeof window !== "undefined" && "speechSynthesis" in window;
interface Heard { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>; }
interface Ears { lang: string; interimResults: boolean; continuous: boolean; processLocally?: boolean; onresult: ((e: Heard) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null; start(): void; stop(): void; abort(): void; }
type Maker = (new () => Ears) & { available?: (o: { langs: string[]; processLocally: boolean }) => Promise<string>; install?: (o: { langs: string[]; processLocally: boolean }) => Promise<boolean> };
const Rec = (typeof window === "undefined" ? undefined : (window as unknown as Record<string, unknown>).SpeechRecognition ?? (window as unknown as Record<string, unknown>).webkitSpeechRecognition) as Maker | undefined;
export const canHear = !!Rec;
const codeOf = (l: Say) => (l === "hi" ? "hi-IN" : typeof navigator !== "undefined" && navigator.language?.startsWith("en") ? navigator.language : "en-IN");
/** Newer browsers can turn speech into text without sending it anywhere. "ready", "download" or "no". */
export async function privateEars(l: Say): Promise<"ready" | "download" | "no"> { try { const a = await Rec?.available?.({ langs: [codeOf(l)], processLocally: true }); return a === "available" ? "ready" : a === "downloadable" || a === "downloading" ? "download" : "no"; } catch { return "no"; } }
export const getPrivateEars = async (l: Say) => { try { return !!(await Rec?.install?.({ langs: [codeOf(l)], processLocally: true })); } catch { return false; } };

/** Listens for one question and stops by itself when you stop talking. */
export function hear(l: Say, local: boolean, on: { text: (t: string) => void; done: (t: string, problem: string) => void }): () => void {
  const r = new Rec!(); let said = "", problem = "", over = false; const finish = () => { if (over) return; over = true; on.done(said, problem); };
  r.lang = codeOf(l); r.interimResults = true; r.continuous = false; if (local) r.processLocally = true;
  r.onresult = (e) => { said = Array.from(e.results).map((x) => x[0].transcript).join(" ").replace(/\s+/g, " ").trim(); on.text(said); };
  r.onerror = (e) => { problem = e.error === "not-allowed" || e.error === "service-not-allowed" ? "The microphone is blocked. Allow it in your browser's site settings, or type instead." : e.error === "network" ? "Your browser's speech service is offline. You can type instead." : e.error === "audio-capture" ? "I can't find a microphone. You can type instead." : ""; };
  r.onend = finish; try { r.start(); } catch { problem = "The microphone is busy. Try again."; finish(); }
  return () => { try { r.stop(); } catch { finish(); } };
}

let turn = 0;
export const quiet = () => { turn++; if (canTalk) speechSynthesis.cancel(); };
const good = /natural|google|neerja|ravi|swara|heera|samantha|premium|enhanced/i;
function voiceFor(l: Say) { const want = l === "hi" ? ["hi"] : ["en-IN", "en-GB", "en-US", "en"], all = speechSynthesis.getVoices(); for (const w of want) { const v = all.filter((x) => x.lang.replace("_", "-").toLowerCase().startsWith(w.toLowerCase())); if (v.length) return v.find((x) => good.test(x.name)) ?? v[0]; } return undefined; }
export const speaks = (l: Say) => canTalk && !!voiceFor(l);
/** Reads an answer out loud, a breath at a time. Tells the page which breath is being said, so the words can light up and the mouth can move. */
export function talk(text: string, l: Say, on: { part?: (i: number) => void; beat?: () => void; end: () => void }) {
  quiet(); const mine = turn, parts = breaths(text), v = canTalk ? voiceFor(l) : undefined; if (!canTalk || !parts.length) { on.end(); return; }
  let i = 0; const next = () => {
    if (mine !== turn) return; if (i >= parts.length) { on.end(); return; } const u = new SpeechSynthesisUtterance(aloud(parts[i], l)); u.lang = v?.lang ?? (l === "hi" ? "hi-IN" : "en-IN"); if (v) u.voice = v; u.pitch = 1.32; u.rate = l === "hi" ? 0.95 : 0.98; let moved = false; const go = () => { if (moved) return; moved = true; clearTimeout(stuck); i++; next(); };
    // Some browsers forget to say they've finished. Nobody should be left waiting for that.
    const stuck = setTimeout(go, 3000 + parts[i].length * 130); on.part?.(i); u.onboundary = () => on.beat?.(); u.onend = go; u.onerror = go; speechSynthesis.speak(u); };
  next();
}
/** iPhones only let a page talk after a tap has made it say something. */
export const wakeVoice = () => { if (!canTalk) return; speechSynthesis.getVoices(); const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); };

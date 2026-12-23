import { useSyncExternalStore } from "react";

/** Languages. `words` is an interface written by hand. Lessons stay in English unless the browser has its own on-device translator (Chrome and Edge on computers).
 *  Small open translation models were tried and dropped: they turned "lent" into "borrowed" and "free cash flow" into "cash at no charge", which would teach people wrong things. */
export interface Language { id: string; name: string; english: string; code: string; words?: () => Promise<{ default: Record<string, string> }>; sample: string; }
export const LANGUAGES: Language[] = [
  { id: "en", name: "English", english: "English", code: "en", sample: "Let's play" },
  { id: "hi", name: "हिन्दी", english: "Hindi", code: "hi", words: () => import("./words/hi"), sample: "चलो खेलें" },
  { id: "hinglish", name: "Hinglish", english: "Hindi in English letters", code: "hi", words: () => import("./words/hinglish"), sample: "Chalo khelte hain" },
  { id: "es", name: "Español", english: "Spanish", code: "es", words: () => import("./words/es"), sample: "¡A jugar!" },
  { id: "fr", name: "Français", english: "French", code: "fr", sample: "On joue !" },
  { id: "de", name: "Deutsch", english: "German", code: "de", sample: "Los geht's" },
  { id: "id", name: "Bahasa Indonesia", english: "Indonesian", code: "id", sample: "Ayo main" },
  { id: "ru", name: "Русский", english: "Russian", code: "ru", sample: "Поиграем" },
  { id: "vi", name: "Tiếng Việt", english: "Vietnamese", code: "vi", sample: "Chơi nào" },
  { id: "zh", name: "中文", english: "Chinese", code: "zh", sample: "开始玩吧" },
  { id: "mr", name: "मराठी", english: "Marathi", code: "mr", sample: "चला खेळूया" },
  { id: "bn", name: "বাংলা", english: "Bengali", code: "bn", sample: "চলো খেলি" },
  { id: "ta", name: "தமிழ்", english: "Tamil", code: "ta", sample: "விளையாடலாம்" },
  { id: "te", name: "తెలుగు", english: "Telugu", code: "te", sample: "ఆడుదాం" },
  { id: "gu", name: "ગુજરાતી", english: "Gujarati", code: "gu", sample: "ચાલો રમીએ" },
  { id: "kn", name: "ಕನ್ನಡ", english: "Kannada", code: "kn", sample: "ಆಡೋಣ" },
];
export const languageOf = (id: string) => LANGUAGES.find((l) => l.id === id) ?? LANGUAGES[0];

/* ---- Keys ---- "5 of 12 levels" and "7 of 9 levels" are the same sentence, so numbers become {0}, {1}. */
const NUM = /\d+(?:[.,]\d+)*/g;
export function split(s: string): { key: string; nums: string[] } { const nums: string[] = []; return { key: s.replace(NUM, (n) => `{${nums.push(n) - 1}}`), nums }; }
export const join = (t: string, nums: string[]) => t.replace(/\{(\d+)\}/g, (_, i) => nums[+i] ?? "");
/** Only real words are worth translating, not "$4.20", "P/E" or a ticker. */
export const wordy = (s: string) => /[a-z]{2,}/.test(s) || /\b[A-Z][a-z]+\b/.test(s);
const digits = (s: string) => (s.match(/\d+/g) ?? []).sort().join();
/** A machine's translation is only used when every number survived and it isn't rambling. */
export function sane(from: string, to: string) {
  const a = from.trim(), b = to.trim();
  if (!b || digits(a) !== digits(b)) return false;
  if ((a.match(/%/g) ?? []).length !== (b.match(/%|٪|％/g) ?? []).length) return false;
  if ((a.match(/[$₹€£]/g) ?? []).length !== (b.match(/[$₹€£]/g) ?? []).length) return false;
  if (b.length > a.length * 3.2 + 24) return false;
  const w = b.split(/\s+/); for (let i = 3; i < w.length; i++) if (w[i] === w[i - 1] && w[i] === w[i - 2] && w[i] === w[i - 3]) return false;
  return true;
}

let lang = LANGUAGES[0], words: Record<string, string> = {}, version = 0, deep = false, plain = false;
const made = new Map<string, string>(), no = new Set<string>(), waiting = new Set<string>(), watchers = new Set<() => void>();
const tell = () => { version++; watchers.forEach((f) => f()); };
/** Shows the English underneath for a moment, to check a translation. */
export const showEnglish = (on: boolean) => { if (plain !== on) { plain = on; tell(); } };
export const showingEnglish = () => plain;
export const active = () => lang.id !== "en";
export const current = () => lang;
export const subscribe = (f: () => void) => { watchers.add(f); return () => { watchers.delete(f); }; };
export const useWords = () => useSyncExternalStore(subscribe, () => version, () => version);

/** Everything the app has shown while collecting, for writing the word lists. Development only. */
const seen: Set<string> | null = import.meta.env.DEV && typeof location !== "undefined" && location.search.includes("collect") ? new Set() : null;
if (seen) (window as unknown as { __seen: Set<string> }).__seen = seen;
export const collecting = () => !!seen;

/** Translates one piece of text, or gives it back unchanged and asks the device to work on it. */
export function t(s: string): string {
  if (seen && wordy(s)) seen.add(split(s.trim()).key);
  if (!active() || plain) return s;
  const text = s.trim(); if (!text || !wordy(text)) return s;
  const { key, nums } = split(text), hit = words[key] ?? words[key.replace(/\.$/, "")];
  let out = hit !== undefined ? join(hit, nums) : made.get(text);
  if (out === undefined) { if (deep && !no.has(text) && !waiting.has(text)) { waiting.add(text); if (waiting.size > 120) waiting.delete(waiting.values().next().value!); schedule(); } return s; }
  if (hit !== undefined && words[key] === undefined && text.endsWith(".")) out += lang.code === "hi" && lang.id === "hi" ? "।" : ".";
  const i = s.indexOf(text); return s.slice(0, i) + out + s.slice(i + text.length);
}

/* ---- The device's own translator ---- */
type Engine = (texts: string[]) => Promise<string[]>;
/** The newest text on the page goes first, so what someone is looking at never waits behind the last screen. */
let engine: Engine | null = null, timer = 0, busy = false;
const store = () => `cs-lang-${lang.id}`;
function remember() { try { localStorage.setItem(store(), JSON.stringify([...made].slice(-2500))); } catch { /* no room, so it just translates again next time */ } }
function schedule() { if (!timer && engine) timer = window.setTimeout(run, 60); }
async function run() {
  timer = 0; if (busy || !engine || !waiting.size) return;
  busy = true; const mine = lang, batch = [...waiting].slice(-4), use = engine;
  try {
    const out = await use(batch);
    if (mine === lang) { batch.forEach((s, i) => { waiting.delete(s); if (sane(s, out[i] ?? "")) made.set(s, out[i].trim()); else no.add(s); }); tell(); remember(); }
  } catch { batch.forEach((s) => { waiting.delete(s); no.add(s); }); }
  busy = false; if (waiting.size) schedule();
}

interface ChromeTranslator { translate: (s: string) => Promise<string>; }
interface TranslatorApi { availability: (o: { sourceLanguage: string; targetLanguage: string }) => Promise<string>; create: (o: { sourceLanguage: string; targetLanguage: string; monitor?: (m: EventTarget) => void }) => Promise<ChromeTranslator>; }
const chrome = () => (globalThis as unknown as { Translator?: TranslatorApi }).Translator;
/** Whether this browser can translate into a language by itself. */
export async function canDeep(l: Language): Promise<boolean> {
  if (l.id === "en" || l.id === "hinglish") return false;
  try { const a = await chrome()?.availability({ sourceLanguage: "en", targetLanguage: l.code }); return !!a && a !== "unavailable"; } catch { return false; }
}
/** Starts translating lessons on this device. Must be called from a tap the first time, because it may download. */
export async function goDeep(progress: (p: number) => void): Promise<boolean> {
  const l = lang; if (!(await canDeep(l))) return false;
  const tr = await chrome()!.create({ sourceLanguage: "en", targetLanguage: l.code, monitor: (m) => m.addEventListener("downloadprogress", (e) => progress((e as unknown as { loaded: number }).loaded)) });
  engine = (x) => Promise.all(x.map((s) => tr.translate(s)));
  if (l !== lang) return false;
  deep = true; tell(); return true;
}
export const isDeep = () => deep;

/** Switches the app's language. Resolves when the words are ready. */
export async function setLanguage(id: string) {
  const l = languageOf(id); if (l === lang) return;
  const w = l.words ? (await l.words()).default : {};
  lang = l; words = w; engine = null; deep = false; made.clear(); no.clear(); waiting.clear();
  if (typeof document !== "undefined") document.documentElement.lang = l.id === "hinglish" ? "hi-Latn" : l.code;
  try { for (const [a, b] of JSON.parse(localStorage.getItem(store()) ?? "[]") as [string, string][]) made.set(a, b); } catch { /* start fresh */ }
  tell();
}

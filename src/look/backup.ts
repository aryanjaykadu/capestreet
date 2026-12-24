import { levelOf } from "../data/items";
import { dayKey, fresh } from "../store";

/** A backup is one JSON file. Friends and chats are left out because they hold the private code other people use to reach you. */
const KEYS = ["capestreet-v1", "capestreet-hero", "capestreet-trade", "capestreet-lab", "capestreet-play", "capestreet-alpha", "capestreet-code", "capestreet-founder", "capestreet-crash", "capestreet-sharp", "capestreet-day"] as const;
type Key = (typeof KEYS)[number];
type Saved = Partial<Record<Key, { state: Record<string, unknown>; version?: number }>>;
export interface Backup { app: "cape-street"; made: number; saved: Saved; }
export interface About { made: number; name: string; level: number; cleared: number; streak: number; }

const plain = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const kind = (v: unknown) => (Array.isArray(v) ? "list" : v === null ? "null" : typeof v);
/** Every number in the file has to be a real one, all the way down. */
const sound = (v: unknown, depth = 0): boolean => depth < 12 && (typeof v === "number" ? Number.isFinite(v) : Array.isArray(v) ? v.every((x) => sound(x, depth + 1)) : plain(v) ? Object.values(v).every((x) => sound(x, depth + 1)) : true);

export function pack(read: (k: string) => string | null, now: number): string {
  const saved: Saved = {};
  for (const k of KEYS) { const raw = read(k); if (raw) saved[k] = JSON.parse(raw); }
  return JSON.stringify({ app: "cape-street", made: now, saved } satisfies Backup);
}

/** Checks a file someone picked. Fields of the wrong kind are dropped, and the app falls back to its defaults for those. */
export function unpack(text: string): { backup: Backup; about: About } | null {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return null; }
  if (!plain(raw) || raw.app !== "cape-street" || !plain(raw.saved)) return null;
  const base = fresh() as unknown as Record<string, unknown>, saved: Saved = {};
  for (const k of KEYS) {
    const s = raw.saved[k];
    if (!plain(s) || !plain(s.state) || !sound(s.state)) continue;
    const state = k === "capestreet-v1" ? Object.fromEntries(Object.entries(s.state).filter(([f, v]) => Object.hasOwn(base, f) && kind(v) === kind(base[f]))) : s.state;
    saved[k] = { state, version: typeof s.version === "number" ? s.version : 0 };
  }
  const main = saved["capestreet-v1"]?.state as Partial<ReturnType<typeof fresh>> | undefined;
  if (!main || !plain(main.done)) return null;
  const hero = saved["capestreet-hero"]?.state.name, made = typeof raw.made === "number" && Number.isFinite(raw.made) ? raw.made : 0;
  return { backup: { app: "cape-street", made, saved }, about: { made, name: typeof hero === "string" && hero.trim() ? hero.slice(0, 22) : "Captain Compound", level: levelOf(main.xp ?? 0).level, cleared: Object.keys(main.done).length, streak: main.streak ?? 0 } };
}

export function saveBackup() {
  const url = URL.createObjectURL(new Blob([pack((k) => localStorage.getItem(k), Date.now())], { type: "application/json" })), a = document.createElement("a");
  a.href = url; a.download = `cape-street-${dayKey()}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const UNDO = "capestreet-undo", DAY = 86_400_000;
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
/** Swaps everything over and keeps what was there for a day. If the device runs out of room halfway, it all goes back and this returns false. */
export function swapIn(b: Backup, store: Store, now: number): boolean {
  const was = KEYS.map((k) => [k, store.getItem(k)] as const);
  try {
    store.setItem(UNDO, pack((k) => store.getItem(k), now));
    for (const k of KEYS) { const s = b.saved[k]; if (s) store.setItem(k, JSON.stringify(s)); else store.removeItem(k); }
    return true;
  } catch {
    store.removeItem(UNDO);
    for (const k of KEYS) store.removeItem(k);
    for (const [k, v] of was) if (v !== null) store.setItem(k, v);
    return false;
  }
}
/** What the last restore replaced, for a day. After that, going back would lose more than it saves. */
export function replaced(store: Store, now: number): Backup | null {
  try {
    const b = JSON.parse(store.getItem(UNDO) ?? "null") as Backup | null;
    if (b && now - b.made < DAY) return b;
    if (b) store.removeItem(UNDO);
  } catch { /* storage is blocked, or the copy is damaged */ }
  return null;
}
export function putBack(b: Backup, store: Store) {
  for (const k of KEYS) { const s = b.saved[k]; if (s) store.setItem(k, JSON.stringify(s)); else store.removeItem(k); }
  store.removeItem(UNDO);
}
/** Both reload straight away, so no part of the running app can write the old progress back. */
export const restore = (b: Backup) => { const ok = swapIn(b, localStorage, Date.now()); if (ok) location.reload(); return ok; };
/** Even asking for storage throws in a browser that blocks it. */
export const lastRestore = () => { try { return replaced(localStorage, Date.now()); } catch { return null; } };
export const undoRestore = (b: Backup) => { putBack(b, localStorage); location.reload(); };

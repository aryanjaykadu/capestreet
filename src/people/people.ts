import { create } from "zustand";
import { useGame } from "../store";
import { useHero } from "../hero/store";
import { DEFAULT_LOOK, type HeroLook } from "../hero/types";
import type { Way } from "./ways";

/** Everyone who uses this device. Each person has their own progress, hero, trades and friends, kept in a box while someone else plays. */
export type Age = "u10" | "10" | "13" | "18" | "25";
export interface Person { /** The band they picked on the way in. People who joined before we asked have none, and had already said they were 13 or older. */ age?: Age; id: string; name: string; handle: string; bio: string; banner: number; look: HeroLook; made: number; last: number; guest?: boolean; email?: string; /** The last digits only, such as "ending 3210". */ phone?: string; /** The online account this profile belongs to. */ cloud?: string; via: "device" | Way; /** The passkey that locks this profile. */ key?: string; }
interface People { now: string; list: Person[]; }
export const PARTS = ["capestreet-v1", "capestreet-hero", "capestreet-trade", "capestreet-lab", "capestreet-squad", "capestreet-play", "capestreet-ask", "capestreet-clash", "capestreet-crash", "capestreet-sharp", "capestreet-alpha", "capestreet-code", "capestreet-founder", "capestreet-bell", "capestreet-day", "capestreet-feed", "capestreet-companies"] as const;
const HOME = "capestreet-people", box = (id: string) => `capestreet-box-${id}`;
export type Disk = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const cleanHandle = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9_.]/g, "").slice(0, 18);
export const cleanName = (s: string) => s.replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trimStart().slice(0, 22);
export const goodEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());

export function read(disk: Disk): People {
  try { const p = JSON.parse(disk.getItem(HOME) ?? "null") as People | null; if (p && Array.isArray(p.list)) return { now: p.list.some((x) => x.id === p.now) ? p.now : "", list: p.list.filter((x) => x && typeof x.id === "string") }; } catch { /* damaged, so start again */ }
  return { now: "", list: [] };
}
const write = (disk: Disk, p: People) => disk.setItem(HOME, JSON.stringify(p));

/** Someone who played before profiles existed keeps everything: their progress simply becomes their profile. */
export function adopt(disk: Disk, now: number): People {
  const p = read(disk); if (p.now || p.list.length) return p;
  try {
    const main = JSON.parse(disk.getItem("capestreet-v1") ?? "null") as { state?: { onboarded?: boolean } } | null; if (!main?.state?.onboarded) return p;
    const hero = JSON.parse(disk.getItem("capestreet-hero") ?? "null") as { state?: { name?: string; look?: HeroLook } } | null, name = cleanName(hero?.state?.name ?? "") || "Captain Compound";
    const one: Person = { id: `p${now.toString(36)}`, name, handle: cleanHandle(name), bio: "", banner: 0, look: hero?.state?.look ?? DEFAULT_LOOK, made: now, last: now, guest: true, via: "device" }, next = { now: one.id, list: [one] };
    write(disk, next); return next;
  } catch { return p; }
}
/** Puts the current person's things in their box. If there's no room, nothing changes and it returns false. */
export function park(disk: Disk, id: string): boolean {
  const all = JSON.stringify(Object.fromEntries(PARTS.map((k) => [k, disk.getItem(k)]))), was = PARTS.map((k) => [k, disk.getItem(k)] as const);
  for (const k of PARTS) disk.removeItem(k);
  try { disk.setItem(box(id), all); return true; } catch { for (const [k, v] of was) if (v !== null) disk.setItem(k, v); return false; }
}
/** Takes someone's things out of their box. */
export function unpark(disk: Disk, id: string) {
  const raw = disk.getItem(box(id)); disk.removeItem(box(id)); if (!raw) return;
  const v = JSON.parse(raw) as Record<string, string | null>; for (const k of PARTS) if (typeof v[k] === "string") disk.setItem(k, v[k]!);
}
/** Changes who is playing. `to` is "" to sign out. */
export function change(disk: Disk, to: string, now: number): boolean {
  const p = read(disk); if (p.now === to) return true;
  if (p.now) { if (!park(disk, p.now)) return false; } else for (const k of PARTS) disk.removeItem(k);
  if (to) unpark(disk, to);
  write(disk, { now: to, list: p.list.map((x) => (x.id === to ? { ...x, last: now } : x)) }); return true;
}
export function add(disk: Disk, one: Person): boolean { const p = read(disk); write(disk, { ...p, list: [...p.list, one] }); return change(disk, one.id, one.made); }
export function forget(disk: Disk, id: string) { const p = read(disk); disk.removeItem(box(id)); if (p.now === id) for (const k of PARTS) disk.removeItem(k); write(disk, { now: p.now === id ? "" : p.now, list: p.list.filter((x) => x.id !== id) }); }

const start = (): People => { try { return adopt(localStorage, Date.now()); } catch { return { now: "", list: [] }; } };
export const usePeople = create<People>()(() => (typeof localStorage === "undefined" ? { now: "", list: [] } : start()));
export const useMe = () => usePeople((s) => s.list.find((p) => p.id === s.now));
export const me = () => { const s = usePeople.getState(); return s.list.find((p) => p.id === s.now); };
/** Under-13s play on this device only: no ads, no chat with strangers, no buying and no cloud account. */
export const young = (p = me()) => p?.age === "u10" || p?.age === "10";
export const useYoung = () => usePeople((s) => young(s.list.find((p) => p.id === s.now)));
/** Every switch reloads the page, so no part of the running app can write one person's progress into another's. */
const again = () => { location.hash = ""; location.reload(); };
export const switchTo = (id: string) => { const ok = change(localStorage, id, Date.now()); if (ok) again(); return ok; };
export const signOut = () => switchTo("");
export const removePerson = (id: string) => { const mine = usePeople.getState().now === id; forget(localStorage, id); if (mine) again(); else usePeople.setState(read(localStorage)); };
export function edit(p: Partial<Person>) {
  const s = usePeople.getState(), list = s.list.map((x) => (x.id === s.now ? { ...x, ...p } : x)); try { write(localStorage, { now: s.now, list }); } catch { return; }
  usePeople.setState({ list }); if (p.name) useHero.getState().rename(p.name);
}
export const newPerson = (p: Partial<Person>): Person => { const now = Date.now(), name = cleanName(p.name ?? "") || "Captain Compound"; return { id: `p${now.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, name, handle: cleanHandle(p.handle || name) || "captain", bio: "", banner: Math.floor(Math.random() * 6), look: DEFAULT_LOOK, made: now, last: now, via: "device", ...p, ...(p.name ? { name } : {}) }; };
/** Starts a new person right here, with no reload, because nobody is signed in yet. If the device has no room to put someone else's progress away, nothing changes. */
export function begin(p: Partial<Person>): Person {
  const one = newPerson(p); const { lang } = useGame.getState().settings, was = me(); if (was && !change(localStorage, "", Date.now())) return was; add(localStorage, one); useGame.getState().reset(); useGame.getState().tune({ lang }); useGame.getState().set({ kid: young(one) }); useHero.setState({ name: one.name, look: one.look, owned: [] }); usePeople.setState(read(localStorage)); return one;
}

/* ---- Locking a profile with Face ID, a fingerprint or the device's PIN ---- */
const b64 = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))), bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const canLock = async () => { try { return !!window.PublicKeyCredential && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch { return false; } };
export async function lock(): Promise<boolean> {
  const who = me(); if (!who) return false;
  try {
    const c = (await navigator.credentials.create({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: "Cape Street" }, user: { id: new TextEncoder().encode(who.id), name: who.handle, displayName: who.name }, pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required" }, timeout: 60_000 } })) as PublicKeyCredential | null;
    if (!c) return false; edit({ key: b64(c.rawId) }); return true;
  } catch { return false; }
}
export async function unlock(p: Person): Promise<boolean> {
  if (!p.key) return true;
  try { return !!(await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: "public-key", id: bytes(p.key) }], userVerification: "required", timeout: 60_000 } })); } catch { return false; }
}

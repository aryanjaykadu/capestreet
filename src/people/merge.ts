import { levelOf } from "../data/items";
import { DEFAULT_LOOK, cleanLook, type HeroLook } from "../hero/types";
import { PARTS, change, cleanHandle, cleanName, read, type Disk, type Person } from "./people";

/** What happens when an online account and this device both have a hero. The rule behind all of it: nobody loses a hero. */
export type Parts = Record<string, string | null>;
export interface Sum { name: string; look: HeroLook; xp: number; level: number; done: string[]; streak: number; }
const HOME = "capestreet-people", box = (id: string) => `capestreet-box-${id}`;
export const partsOf = (disk: Pick<Disk, "getItem">): Parts => Object.fromEntries(PARTS.map((k) => [k, disk.getItem(k)]));
const boxOf = (disk: Disk, id: string): Parts | null => { try { return JSON.parse(disk.getItem(box(id)) ?? "null") as Parts | null; } catch { return null; } };
const stateOf = (raw?: string | null): Record<string, unknown> => { try { const s = (JSON.parse(raw ?? "null") as { state?: unknown } | null)?.state; return s && typeof s === "object" ? (s as Record<string, unknown>) : {}; } catch { return {}; } };
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

/** A hero at a glance. Null when the save is missing or damaged. */
export function sumOf(p: Parts | null | undefined): Sum | null {
  const g = stateOf(p?.["capestreet-v1"]), h = stateOf(p?.["capestreet-hero"]); if (!g.onboarded) return null;
  const xp = num(g.xp); let look = DEFAULT_LOOK; try { if (h.look) look = cleanLook(h.look as HeroLook); } catch { /* the plain one will do */ }
  return { name: cleanName(typeof h.name === "string" ? h.name : "") || "Captain Compound", look, xp, level: levelOf(xp).level, done: g.done && typeof g.done === "object" ? Object.keys(g.done) : [], streak: num(g.bestStreak) };
}
export const played = (s: Sum | null) => !!s && (s.xp > 0 || s.done.length > 0);
export const further = (here: Sum, there: Sum): "here" | "there" => (there.xp > here.xp || (there.xp === here.xp && there.done.length > here.done.length) ? "there" : "here");
/** True when `a` has everything `b` has in it, down to the last trade, so taking `a` loses nothing. */
export function covers(a: Parts, b: Parts): boolean {
  const x = sumOf(a), y = sumOf(b); if (!y) return true; if (!x || x.xp < y.xp) return false;
  const have = new Set(x.done); return y.done.every((d) => have.has(d)) && PARTS.every((k) => k === "capestreet-v1" || k === "capestreet-hero" || !b[k] || a[k] === b[k]);
}
/** Which hero to use. `same` means this device's hero already belongs to the account. `touched` means it has been played since it was last saved online. */
export function verdict(here: Parts | null, there: Parts | null, o: { same: boolean; touched: boolean }): "here" | "there" | "ask" {
  const a = sumOf(here), b = sumOf(there);
  if (!b) return "here"; if (!a) return "there";
  if (o.same && !o.touched) return "there";
  if (!played(b) && (o.same || played(a))) return "here"; if (!played(a)) return "there";
  if (!o.same) return "ask";
  return covers(here!, there!) ? "here" : covers(there!, here!) ? "there" : "ask";
}
/** A short fingerprint of someone's progress. It leaves out what changes by itself, such as hearts refilling and minutes used. */
export function markOf(p: Parts): string {
  const { used, hearts, heartsAt, settings, ads, more, ...g } = stateOf(p["capestreet-v1"]); void [used, hearts, heartsAt, settings, ads, more];
  const s = JSON.stringify([g, PARTS.filter((k) => k !== "capestreet-v1").map((k) => p[k] ?? null)]); let a = 5381, b = 52711;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; } return `${s.length}.${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`;
}

/** Runs a change on the disk. If the device runs out of room part way, everything goes back to how it was and this returns false. */
export function attempt(disk: Disk, f: (d: Disk) => boolean): boolean {
  const was = new Map<string, string | null>(), note = (k: string) => { if (!was.has(k)) was.set(k, disk.getItem(k)); };
  try { if (f({ getItem: (k) => disk.getItem(k), setItem: (k, v) => { note(k); disk.setItem(k, v); }, removeItem: (k) => { note(k); disk.removeItem(k); } })) return true; } catch { /* no room */ }
  for (const k of was.keys()) disk.removeItem(k); for (const [k, v] of was) if (v !== null) disk.setItem(k, v); return false;
}

export type Link = Pick<Person, "cloud" | "email" | "phone" | "via">;
export interface Plan { link: Link; /** Whose progress the account keeps. */ side: "here" | "there"; /** The account's saved hero. */ theirs: Parts | null; /** Heroes that would be lost otherwise. Each becomes a profile of its own on this device. */ spares?: Parts[]; age?: Person["age"]; now: number; }
export const cut = (p: Person): Person => { const { cloud, email, phone, ...rest } = p; void [cloud, email, phone]; return { ...rest, via: "device" }; };
const person = (id: string, parts: Parts, now: number, o: Partial<Person> = {}): Person => { const s = sumOf(parts), name = s?.name ?? "Captain Compound"; return { id, name, handle: cleanHandle(name) || "captain", bio: "", banner: 0, look: s?.look ?? DEFAULT_LOOK, made: now, last: now, via: "device", ...o }; };

/** Ties an account to a profile on this device and puts the right progress in place. Returns false, with nothing changed, when there's no room. */
export function join(disk: Disk, p: Plan): boolean {
  return attempt(disk, (d) => {
    const { list, now: at } = read(d), P = list.find((x) => x.id === at), Q = list.find((x) => x.cloud === p.link.cloud && x.id !== at), same = !!P && P.cloud === p.link.cloud, age = P?.age ?? Q?.age ?? p.age, link = { ...p.link, guest: false };
    const spares = (p.spares ?? []).map((s, i) => { const id = `p${p.now.toString(36)}s${i}`; d.setItem(box(id), JSON.stringify(s)); const one = person(id, s, p.now, { age }); return { ...one, name: `${one.name.slice(0, 17)} copy` }; });
    const save = (people: Person[], now = at) => d.setItem(HOME, JSON.stringify({ now, list: [...people, ...spares] }));
    const wear = (x: Person): Person => { const s = sumOf(p.theirs); return { ...x, ...link, ...(s ? { name: s.name, look: s.look } : {}) }; };
    if (Q && p.theirs) d.setItem(box(Q.id), JSON.stringify(p.theirs));
    if (p.side === "here") { if (!P) return false; save(list.map((x) => (x.id === at ? { ...x, ...link } : x === Q ? cut(x) : x))); return true; }
    const live = partsOf(d), idle = !!P && !same && !played(sumOf(live));
    if (Q) { const rest = idle ? list.filter((x) => x.id !== at) : list; if (idle) for (const k of PARTS) d.removeItem(k); save(rest.map((x) => (x === Q ? wear(x) : x)), idle ? "" : at); return change(d, Q.id, p.now); }
    if (!p.theirs) return false;
    if (P && (same || idle)) { for (const k of PARTS) { const v = p.theirs[k]; if (typeof v === "string") d.setItem(k, v); else d.removeItem(k); } save(list.map((x) => (x.id === at ? wear(x) : x))); return true; }
    const id = `p${p.now.toString(36)}a`; d.setItem(box(id), JSON.stringify(p.theirs)); save([...list, person(id, p.theirs, p.now, { ...link, age })]); return change(d, id, p.now);
  });
}
/** Brings the account's own profile on this device together with its online copy. */
export function newest(disk: Disk, cloud: string, online: Parts | null): { theirs: Parts | null; spares: Parts[] } {
  const { list, now } = read(disk), Q = list.find((x) => x.cloud === cloud && x.id !== now), boxed = Q ? boxOf(disk, Q.id) : null; if (!boxed || !sumOf(boxed)) return { theirs: online, spares: [] };
  const v = verdict(boxed, online, { same: true, touched: true }); if (v !== "ask") return { theirs: v === "here" ? boxed : online, spares: [] };
  return further(sumOf(boxed)!, sumOf(online)!) === "here" ? { theirs: boxed, spares: [online!] } : { theirs: online, spares: [boxed] };
}

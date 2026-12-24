import { begin, me, read, usePeople, young, type Person } from "./people";
import { bounced, dropNote, ending, fetchRow, keep, leaveCloud, note, push, session, splash, type Note, type Session } from "./cloud";
import { covers, further, join, markOf, newest, partsOf, played, sumOf, verdict, type Parts, type Plan, type Sum } from "./merge";
import { trouble } from "./trouble";
import { NAMES, markYoung, small } from "./ways";
import { useNav } from "../nav";

export type Draft = NonNullable<Note["draft"]>;
/** `fresh`: a new account with no hero yet. `kept`: carrying on as they were. `moved`: the page is reloading. `stopped`: nothing changed. `age`: we have to ask how old they are first. */
export type Landing = "fresh" | "kept" | "moved" | "stopped" | "age";
/** Someone who signed in before choosing a hero, and a sign-in that's waiting for an age. */
export const landed: { bare: boolean; waiting: Session | null } = { bare: false, waiting: null };
const say = (toast: string) => useNav.getState().open({ toast }), FULL = "This device is out of room, so nothing was changed.";
const SAID = "capestreet-said";
/** Something to say once the page has reloaded. */
const later = (text: string) => { try { sessionStorage.setItem(SAID, text); } catch { /* private mode */ } };
if (typeof window !== "undefined") setTimeout(() => { try { const t = sessionStorage.getItem(SAID); if (t) { sessionStorage.removeItem(SAID); say(t); } } catch { /* private mode */ } }, 900);
const reload = () => { history.replaceState(null, "", "/"); location.reload(); };
const pick = (here: Sum | null, there: Sum | null, email?: string) => import("./Choose").then((m) => m.choose(here, there, email));

/** Puts an online account onto this device. A guest's progress is never lost: it becomes the account's, or stays here as a profile of its own. */
export async function arrive(s: Session, _via?: Person["via"], d: Draft = note()?.draft ?? {}): Promise<Landing> {
  const adding = note()?.add; dropNote();
  try { return await settle(s, d, adding); } catch (e) { void leaveCloud(s); bounced.why = (e as Error).message; if (me()) say(bounced.why); throw e; } finally { splash(false); }
}
async function settle(s: Session, d: Draft, adding?: string): Promise<Landing> {
  const who = me(), via = s.via ?? "email", link: Plan["link"] = { cloud: s.id, email: s.email || undefined, phone: ending(s.phone), via }, now = Date.now();
  if (young(who) || small(d.age)) { void leaveCloud(s); return "stopped"; }
  if (!who && !d.age && !read(localStorage).list.some((p) => p.cloud === s.id)) { landed.waiting = s; return "age"; }
  // A second sign-in for the account that's already open here.
  const old = session(); if (adding && old) { if (old.id !== s.id) { void leaveCloud(s); throw trouble("That sign-in belongs to a different account, so it wasn't added."); } keep({ ...old, ...s, via: old.via }); say(`${NAMES[via]} now opens this account too.`); return "kept"; }
  if (who && s.cold && who.cloud !== s.id && (await pick(null, null, s.email || ending(s.phone))) !== "here") { void leaveCloud(s); return "stopped"; }
  const row = await fetchRow(s).catch(() => { throw trouble("We couldn't open your saved hero, so nothing was changed. Try again."); }), seen = row?.updated_at;
  const { theirs, spares } = newest(localStorage, s.id, row?.data?.parts ?? null), mine = who ? partsOf(localStorage) : null, a = sumOf(mine), b = sumOf(theirs), same = !!who && who.cloud === s.id;
  const hold = (to: string, parts?: Parts | null) => keep({ ...s, cold: undefined, who: to, seen, mark: parts ? markOf(parts) : undefined });
  if (!who && !theirs) { markYoung(false); const one = begin({ ...(d.name ? { name: d.name } : {}), ...(d.look ? { look: d.look } : {}), age: d.age, ...link }); if (one.cloud !== s.id) throw trouble(FULL); hold(one.id); landed.bare = !d.picked; return "fresh"; }
  let side = who ? verdict(mine, theirs, { same, touched: true }) : "there";
  if (side === "ask") { splash(false); const say = await pick(a, b); if (say === "neither") { void leaveCloud(s); return "stopped"; } side = say; }
  const lost = side === "here" ? theirs : same ? mine : null, kept = side === "here" ? mine : theirs, other = lost && kept && played(sumOf(lost)) && !(same && covers(kept, lost)) ? [lost] : [];
  // An account whose own profile is already on this device keeps its copy there, so it doesn't need another.
  const boxed = read(localStorage).list.some((p) => p.cloud === s.id && p.id !== who?.id);
  if (!join(localStorage, { link, side: side as "here" | "there", theirs, spares: [...spares, ...(side === "here" && boxed ? [] : other)], age: d.age, now })) throw trouble(FULL);
  const next = read(localStorage); hold(next.now, side === "there" && theirs === row?.data?.parts ? theirs : null);
  if (side === "here") { usePeople.setState(next); void push(true).catch(() => {}); say(b && played(b) && !same ? `${a?.name ?? "Your hero"} is in your account now. ${b.name} is still on this device.` : "You're signed in, and your progress came with you."); return "kept"; }
  later(who && !same && played(a) ? `Welcome back, ${b?.name}. ${a!.name} is still on this device.` : `Welcome back, ${b?.name ?? "hero"}.`); reload(); return "moved";
}
/** Another device has saved. Takes its progress, or asks when both have been played. */
export async function catchUp(): Promise<void> {
  const s = session(), who = me(); if (!s || !who) return; const row = await fetchRow(s); if (!row || row.updated_at === s.seen) return;
  const mine = partsOf(localStorage), theirs = row.data.parts, a = sumOf(mine), b = sumOf(theirs); if (!b) return;
  let side = verdict(mine, theirs, { same: true, touched: markOf(mine) !== s.mark }); if (side === "ask") { const w = await pick(a, b); side = w === "neither" ? further(a!, b) : w; }
  const lost = side === "here" ? theirs : partsOf(localStorage), kept = side === "here" ? mine : theirs, untouched = side === "there" && markOf(lost) === s.mark;
  if (!join(localStorage, { link: { cloud: s.id, email: who.email, phone: who.phone, via: who.via }, side, theirs, spares: untouched || covers(kept, lost) ? [] : [lost], now: Date.now() })) return say(FULL);
  if (side === "here") { usePeople.setState(read(localStorage)); await push(true); return; }
  keep({ ...s, seen: row.updated_at, mark: markOf(theirs) }); later("Here's what you did on your other device."); reload();
}

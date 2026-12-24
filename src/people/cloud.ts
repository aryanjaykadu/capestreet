import { PARTS, edit, me, read, young, type Person } from "./people";
import { markOf, partsOf, type Parts } from "./merge";
import { challengeOf, makeVerifier, readReturn } from "./pkce";
import { plainly, returnTrouble, trouble, type Trouble } from "./trouble";
import { cloudOn, small, type Way, type Web } from "./ways";
import { useNav } from "../nav";
export { cloudOn } from "./ways";

/** Optional online accounts on Supabase: web sign-ins, email and phone codes, and progress that follows you to another device.
 *  Off until VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set. Both are public by design: the rules in cloud/schema.sql decide who can read what. */
const URL_ = (import.meta.env?.VITE_SUPABASE_URL as string | undefined)?.trim().replace(/\/+$/, ""), KEY = (import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim(), STORE = "capestreet-cloud";
export interface Session { access: string; refresh: string; until: number; id: string; email: string; phone?: string; /** How they got in this time. */ via?: Way; /** The profile on this device that it belongs to. */ who?: string; /** The online copy this device last saw, and a fingerprint of the progress it held. */ seen?: string; mark?: string; /** Arrived from a link this browser didn't ask for. */ cold?: boolean; }
const disk = (): Session | null => { try { return JSON.parse(localStorage.getItem(STORE) ?? "null") as Session | null; } catch { return null; } };
/** The signed-in account, but only for the person it belongs to. Someone else on this device never sees it or saves into it. */
export const session = (): Session | null => { const s = disk(); return s && s.who && s.who === me()?.id ? s : null; };
export const keep = (s: Session | null) => { try { if (s) localStorage.setItem(STORE, JSON.stringify(s)); else localStorage.removeItem(STORE); } catch { throw trouble("This device is out of room, so you couldn't be signed in."); } };
const patch = (p: Partial<Session>) => { const s = disk(); if (s) keep({ ...s, ...p }); };

async function call<T>(path: string, o: { method?: string; body?: unknown; token?: string; head?: Record<string, string>; age?: number } = {}): Promise<T> {
  if (!cloudOn()) throw trouble("Online accounts aren't switched on.", "off");
  let r: Response, text = "";
  try { r = await fetch(`${URL_}${path}`, { method: o.method ?? "POST", headers: { apikey: KEY!, "Content-Type": "application/json", ...(o.token ? { Authorization: `Bearer ${o.token}` } : {}), ...o.head }, body: o.body === undefined ? undefined : JSON.stringify(o.body), signal: AbortSignal.timeout(15_000) }); text = await r.text(); }
  catch { throw trouble(plainly(0, "offline"), "offline"); }
  let data: { error_code?: string; code?: unknown; error?: string; msg?: string; message?: string; error_description?: string } | null = null; try { data = text ? JSON.parse(text) : null; } catch { /* a page instead of an answer */ }
  if (!r.ok) { const code = data?.error_code ?? (typeof data?.code === "string" ? data.code : data?.error) ?? ""; throw trouble(plainly(r.status, code, data?.msg ?? data?.message ?? data?.error_description, o.age), code, r.status); }
  return data as T;
}
interface User { id: string; email?: string; phone?: string; identities?: { provider: string }[] | null; }
interface Tokens { access_token: string; refresh_token: string; expires_in: number; user: User; }
const from = (t: Tokens, via?: Way): Session => ({ access: t.access_token, refresh: t.refresh_token, until: Date.now() + t.expires_in * 1000 - 60_000, id: t.user.id, email: t.user.email ?? "", ...(t.user.phone ? { phone: t.user.phone } : {}), ...(via ? { via } : {}) });

/* ---- Codes ---- There is no password to forget or to leak. */
export interface Contact { email?: string; /** With + and the country code. */ phone?: string; whatsapp?: boolean; }
const body = (c: Contact) => (c.phone ? { phone: c.phone, channel: c.whatsapp ? "whatsapp" : "sms" } : { email: c.email!.trim().toLowerCase() });
const over13 = (age?: Person["age"]) => { if (young() || small(age)) throw trouble("Your progress stays on this device."); };
/** Sends a code. With `add`, it's a second way into the account that's already signed in. */
export async function sendCode(to: Contact | string, add = false): Promise<void> {
  const c = typeof to === "string" ? { email: to } : to; over13();
  if (add) { const s = await live(); if (!s) throw trouble(plainly(401, "session_not_found")); await call("/auth/v1/user", { method: "PUT", token: s.access, body: body(c) }); }
  else await call("/auth/v1/otp", { body: { ...body(c), create_user: true } });
}
/** Checks a code. `age` is how long ago it was sent, which tells a wrong code from an old one. */
export async function checkCode(to: Contact | string, code: string, o: { add?: boolean; age?: number } = {}): Promise<Session> {
  const c = typeof to === "string" ? { email: to } : to, { phone, email } = body(c) as { phone?: string; email?: string }, was = o.add ? await live() : null;
  const t = await call<Tokens>("/auth/v1/verify", { age: o.age, token: was?.access, body: phone ? { type: o.add ? "phone_change" : "sms", phone, token: code } : { type: o.add ? "email_change" : "email", email, token: code } });
  if (!t?.access_token) throw trouble("One more step: enter the code we sent to your other address too.", "half"); const s = from(t, phone ? "phone" : "email");
  if (!was) return s; const next = { ...was, ...s, via: was.via }; keep(next); name(next); return next;
}
/** Writes on the profile how they're signed in, so it can be shown without asking the server. */
export const ending = (phone?: string) => (phone ? `ending ${phone.slice(-4)}` : undefined);
const name = (s: Session) => edit({ email: s.email || undefined, phone: ending(s.phone) });

/* ---- Web sign-ins ---- */
const NOTE = "capestreet-arriving", WAIT = 15 * 60_000;
/** What someone chose before leaving, so it's still there when they come back. */
export interface Note { at: number; way: Web; verifier: string; /** Adding a second sign-in to an account. */ add?: string; draft?: Partial<Pick<Person, "name" | "look" | "age" | "handle">> & { picked?: boolean }; }
export function note(): Note | null { try { const n = JSON.parse(localStorage.getItem(NOTE) ?? "null") as Note | null; return n && Date.now() - n.at < WAIT ? n : null; } catch { return null; } }
export const dropNote = () => { try { localStorage.removeItem(NOTE); } catch { /* private mode */ } };
/** Leaves for a sign-in company. They come back to the same page with a one-time code in the address. */
export async function goTo(way: Web, o: { draft?: Note["draft"]; add?: boolean } = {}): Promise<void> {
  over13(o.draft?.age ?? me()?.age); if (!crypto.subtle) throw trouble("This page isn't on a secure address, so that way in can't be used.");
  const s = o.add ? await live() : null; if (o.add && !s) throw trouble(plainly(401, "session_not_found"));
  const verifier = makeVerifier(), q = new URLSearchParams({ provider: way, redirect_to: `${location.origin}/`, code_challenge: await challengeOf(verifier), code_challenge_method: "s256", ...(way === "azure" ? { scopes: "email" } : {}) });
  const to = s ? (await call<{ url: string }>(`/auth/v1/user/identities/authorize?${q}&skip_http_redirect=true`, { method: "GET", token: s.access })).url : `${URL_}/auth/v1/authorize?${q}`;
  try { localStorage.setItem(NOTE, JSON.stringify({ at: Date.now(), way, verifier, ...(s ? { add: s.id } : {}), ...(o.draft ? { draft: o.draft } : {}) } satisfies Note)); } catch { throw trouble("This device is out of room, so you couldn't be signed in."); }
  location.assign(to);
}
/** Why the last sign-in didn't finish, for whichever screen opens next. */
export const bounced = { why: "" };
export const splash = (on: boolean) => { document.querySelector(".si-wait")?.remove(); if (on) { const d = document.createElement("div"); d.className = "si-wait"; d.setAttribute("role", "status"); d.textContent = "Signing you in"; document.body.append(d); } };
/** Reads the sign-in after coming back, and cleans it out of the address bar straight away. It never throws: if it didn't work, `bounced` says why. */
export async function comeBack(): Promise<Session | null> {
  const got = cloudOn() ? readReturn(location.search, location.hash) : null; if (!got) return null;
  history.replaceState(null, "", "/"); const n = note();
  const stop = (why: string) => { splash(false); bounced.why = why; if (me()) { dropNote(); useNav.getState().open({ toast: why }); } return null; };
  if (got.kind === "error") return stop(returnTrouble(got.code, got.text)); if (young()) return stop("Your progress stays on this device.");
  splash(true);
  try {
    if (got.kind === "code") { if (!n) return stop(plainly(400, "bad_code_verifier")); return { ...from(await call<Tokens>("/auth/v1/token?grant_type=pkce", { body: { auth_code: got.code, code_verifier: n.verifier } })), via: n.way }; }
    const u = await call<User>("/auth/v1/user", { method: "GET", token: got.access });
    return { ...from({ access_token: got.access, refresh_token: got.refresh, expires_in: got.secs, user: u }), via: n?.way ?? "email", cold: !n };
  } catch (e) { return stop((e as Trouble).message); }
}

/* ---- Staying signed in ---- */
let renewing: Promise<Session | null> | null = null;
/** A session that works now, renewed if it has run out. Only a firm no from the server signs someone out, never a bad connection. */
export async function live(s = session()): Promise<Session | null> {
  if (!s) return null; if (Date.now() < s.until) return s;
  return (renewing ??= (async () => {
    try { const n = { ...s, ...from(await call<Tokens>("/auth/v1/token?grant_type=refresh_token", { body: { refresh_token: s.refresh } })) }; if (disk()?.id === s.id) keep(n); return n; }
    catch (e) { const { status } = e as Trouble; if (status >= 400 && status < 500 && status !== 429 && disk()?.id === s.id) keep(null); return null; }
    finally { renewing = null; }
  })());
}
/** Signs out here. Other devices stay signed in. */
export async function leaveCloud(s = disk()) { if (s && s.id === disk()?.id) keep(null); if (s) await call("/auth/v1/logout?scope=local", { token: s.access }).catch(() => {}); }
/** The ways into this account that are already set up. */
export async function mine(): Promise<Way[]> { const s = await live(); if (!s) return []; const u = await call<User>("/auth/v1/user", { method: "GET", token: s.access }); return [...new Set([...(u.identities ?? []).map((i) => i.provider as Way), ...(u.email ? ["email" as Way] : []), ...(u.phone ? ["phone" as Way] : [])])]; }

/* ---- Saves ---- */
export interface Saved { made: number; parts: Parts; }
interface Row { data: Saved; updated_at: string; }
const at = (s: Session, more = "") => `/rest/v1/saves?user_id=eq.${s.id}${more}`, BACK = { Prefer: "return=representation" };
export async function fetchRow(s: Session): Promise<Row | null> { return (await call<Row[]>(at(s, "&select=data,updated_at"), { method: "GET", token: s.access }))[0] ?? null; }
/** Sends this device's progress up. It won't write over a save it hasn't seen, unless `over` says that's been decided. */
export async function push(over = false): Promise<boolean> {
  const s = cloudOn() ? await live() : null, who = me(); if (!s || !who || young() || s.who !== who.id || read(localStorage).now !== who.id) return false;
  const parts = partsOf(localStorage), mark = markOf(parts), send = { data: { made: Date.now(), parts } satisfies Saved, updated_at: new Date().toISOString() }, o = { token: s.access, head: BACK };
  if (s.seen && !over && mark === s.mark) return true;
  let rows = s.seen || over ? await call<Row[]>(at(s, `${over ? "" : `&updated_at=eq.${encodeURIComponent(s.seen!)}`}&select=updated_at`), { ...o, method: "PATCH", body: send }) : [];
  if (!rows.length) { try { rows = await call<Row[]>("/rest/v1/saves?select=updated_at", { ...o, body: { user_id: s.id, ...send } }); } catch (e) { if ((e as Trouble).status === 409) return false; throw e; } }
  if (!rows[0]) return false; patch({ seen: rows[0].updated_at, mark }); return true;
}
/** Whether another device has saved since this one last looked. */
export async function newer(): Promise<boolean> { const s = cloudOn() && !young() ? await live() : null; if (!s) return false; const [r] = await call<Row[]>(at(s, "&select=updated_at"), { method: "GET", token: s.access }); return !!r && r.updated_at !== s.seen; }
export async function pull(): Promise<Saved | null> { const s = cloudOn() ? await live() : null; return s ? (await fetchRow(s))?.data ?? null : null; }
export function putIn(v: Saved) { for (const k of PARTS) { const x = v.parts[k]; if (typeof x === "string") localStorage.setItem(k, x); } }
/** Deletes the online account: the save, the email address and the phone number. What's on this device stays. Throws if it didn't work, so nobody is told it's gone when it isn't. */
export async function wipe() {
  if (!session()) return; const s = await live(); if (!s) throw trouble(plainly(0, "offline"), "offline");
  await call("/rest/v1/rpc/delete_me", { token: s.access, body: {} }); keep(null); edit({ email: undefined, phone: undefined, cloud: undefined, via: "device" });
}

const calm = () => { const n = useNav.getState(); return !document.hidden && !n.run && !n.play && !n.teach && !n.calls && !n.bell && !n.place && !n.settings; };
/** Saves online when the app is put away and every few minutes while it's open. When you come back, it picks up what you did on another device. */
export function keepSynced() {
  if (!cloudOn()) return; let last = 0;
  const up = () => { if (!session() || !navigator.onLine) return; last = Date.now(); void push().catch(() => {}); };
  const look = () => { if (!session() || !navigator.onLine || !calm()) return; void newer().then((yes) => (yes && calm() ? import("./arrive").then((m) => m.catchUp()) : undefined)).catch(() => {}); };
  document.addEventListener("visibilitychange", () => { if (document.hidden) up(); else look(); });
  setInterval(() => { if (!document.hidden && Date.now() - last > 4 * 60_000) { up(); look(); } }, 60_000); setTimeout(look, 2500); last = Date.now();
}

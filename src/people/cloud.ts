import { PARTS, me } from "./people";

/** Optional cloud accounts on Supabase: email codes, Google, Apple and progress that follows you to another device.
 *  Off until VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set. Both are public by design: the rules in cloud/schema.sql decide who can read what. */
const URL_ = (import.meta.env?.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, ""), KEY = import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined, STORE = "capestreet-cloud";
export const cloudOn = () => !!URL_ && !!KEY;
export interface Session { access: string; refresh: string; until: number; id: string; email: string; }
export const session = (): Session | null => { try { return JSON.parse(localStorage.getItem(STORE) ?? "null") as Session | null; } catch { return null; } };
const keep = (s: Session | null) => { if (s) localStorage.setItem(STORE, JSON.stringify(s)); else localStorage.removeItem(STORE); };

async function call<T>(path: string, o: { method?: string; body?: unknown; token?: string; head?: Record<string, string> } = {}): Promise<T> {
  const r = await fetch(`${URL_}${path}`, { method: o.method ?? "POST", headers: { apikey: KEY!, "Content-Type": "application/json", ...(o.token ? { Authorization: `Bearer ${o.token}` } : {}), ...o.head }, body: o.body === undefined ? undefined : JSON.stringify(o.body) });
  const text = await r.text(), data = text ? JSON.parse(text) : null;
  if (!r.ok) throw new Error(r.status === 429 ? "Too many tries. Wait a minute." : (data?.msg ?? data?.error_description ?? data?.message ?? "That didn't work. Try again."));
  return data as T;
}
interface Tokens { access_token: string; refresh_token: string; expires_in: number; user: { id: string; email?: string }; }
const from = (t: Tokens): Session => ({ access: t.access_token, refresh: t.refresh_token, until: Date.now() + t.expires_in * 1000 - 60_000, id: t.user.id, email: t.user.email ?? "" });

/** Emails a six-digit code. There is no password to forget or to leak. */
export const sendCode = (email: string) => call("/auth/v1/otp", { body: { email: email.trim(), create_user: true } });
export async function checkCode(email: string, code: string): Promise<Session> { const s = from(await call<Tokens>("/auth/v1/verify", { body: { type: "email", email: email.trim(), token: code.trim() } })); keep(s); return s; }
/** Leaves for Google or Apple, and comes back with the sign-in in the address. */
export const goTo = (who: "google" | "apple") => { location.assign(`${URL_}/auth/v1/authorize?provider=${who}&redirect_to=${encodeURIComponent(location.origin + "/")}`); };
/** Reads the sign-in after coming back, and cleans it out of the address bar straight away. */
export async function comeBack(): Promise<Session | null> {
  if (!cloudOn() || !location.hash.includes("access_token=")) return null;
  const q = new URLSearchParams(location.hash.slice(1)), access = q.get("access_token")!, refresh = q.get("refresh_token") ?? ""; history.replaceState(null, "", "/");
  const user = await call<{ id: string; email?: string }>("/auth/v1/user", { method: "GET", token: access }), s: Session = { access, refresh, until: Date.now() + Number(q.get("expires_in") ?? 3600) * 1000 - 60_000, id: user.id, email: user.email ?? "" };
  keep(s); return s;
}
async function live(): Promise<Session | null> {
  const s = session(); if (!s) return null; if (Date.now() < s.until) return s;
  try { const n = from(await call<Tokens>("/auth/v1/token?grant_type=refresh_token", { body: { refresh_token: s.refresh } })); keep(n); return n; } catch { return navigator.onLine ? (keep(null), null) : null; }
}
export async function leaveCloud() { const s = session(); keep(null); if (s) await call("/auth/v1/logout", { token: s.access }).catch(() => {}); }

export interface Saved { made: number; parts: Record<string, string | null>; }
const pack = (): Saved => ({ made: Date.now(), parts: Object.fromEntries(PARTS.map((k) => [k, localStorage.getItem(k)])) });
/** Sends this device's progress up. The newest save wins. */
export async function push(): Promise<boolean> { const s = cloudOn() ? await live() : null, who = me(); if (!s || !who) return false; await call("/rest/v1/saves", { token: s.access, head: { Prefer: "resolution=merge-duplicates" }, body: { user_id: s.id, data: pack(), updated_at: new Date().toISOString() } }); return true; }
export async function pull(): Promise<Saved | null> { const s = cloudOn() ? await live() : null; if (!s) return null; const rows = await call<{ data: Saved }[]>(`/rest/v1/saves?user_id=eq.${s.id}&select=data`, { method: "GET", token: s.access }); return rows[0]?.data ?? null; }
export function putIn(v: Saved) { for (const k of PARTS) { const x = v.parts[k]; if (typeof x === "string") localStorage.setItem(k, x); } }
/** Erases the cloud copy too, when someone deletes their account. */
export async function wipe() { const s = cloudOn() ? await live() : null; if (s) await call(`/rest/v1/saves?user_id=eq.${s.id}`, { method: "DELETE", token: s.access }); await leaveCloud(); }

/** Saves to the cloud when the app is put away, and every few minutes while it's open. */
export function keepSynced() {
  if (!cloudOn()) return; let last = Date.now();
  const go = () => { if (!session() || !navigator.onLine) return; last = Date.now(); void push().catch(() => {}); };
  document.addEventListener("visibilitychange", () => { if (document.hidden) go(); }); setInterval(() => { if (Date.now() - last > 4 * 60_000) go(); }, 60_000);
}

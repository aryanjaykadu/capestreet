import { create } from "zustand";
import { shell } from "../lib/haptics";
import type { Age } from "./people";

/** Every way into an online account. The names are the ones Supabase uses. */
export type Web = "google" | "apple" | "azure" | "facebook" | "github" | "discord" | "linkedin_oidc" | "x" | "twitter";
export type Way = Web | "phone" | "email";
export const NAMES: Record<Way, string> = { google: "Google", apple: "Apple", azure: "Microsoft", phone: "Phone", email: "Email", facebook: "Facebook", github: "GitHub", discord: "Discord", linkedin_oidc: "LinkedIn", x: "X", twitter: "X" };
/** The ones most people look for, in the order they're shown. The rest wait behind "More ways". */
export const FIRST: Way[] = ["google", "apple", "azure", "phone", "email"];
const REST: Way[] = ["facebook", "github", "discord", "linkedin_oidc", "x"], ALL = [...FIRST, ...REST];
export const isWeb = (w: Way): w is Web => w !== "phone" && w !== "email";
/** The words each brand asks for. Google and Microsoft don't allow their name on its own. */
export const wordsFor = (w: Way) => (w === "phone" ? "Use my phone number" : w === "email" ? "Use my email" : w === "facebook" ? "Continue with Facebook" : `Sign in with ${NAMES[w]}`);

/** The public part of Supabase's own settings: what's switched on there. */
export interface Settings { external?: Partial<Record<string, boolean>>; sms_provider?: string; }
/** What to show, from what's switched on. `also` names ways that Supabase leaves off its list, such as its newer X sign-in. */
export function waysFrom(s: Settings | null, o: { inApp?: boolean; also?: string[] } = {}): Way[] {
  const on = (w: string) => s?.external?.[w] === true || !!o.also?.includes(w), out = ALL.filter((w) => (w === "x" ? on("x") || on("twitter") : on(w)));
  return out.map((w): Way => (w === "x" && !on("x") ? "twitter" : w)).filter((w) => !o.inApp || !isWeb(w));
}
/** Only Twilio can send codes by WhatsApp. */
export const hasWhatsApp = (s: Settings | null) => s?.external?.phone === true && /^twilio/.test(s.sms_provider ?? "");

/** Google blocks sign-in inside an app's own browser: ours, and the ones in Instagram, Facebook and others. */
export const boxed = (ua: string) => /; wv\)|\b(FBAN|FBAV|Instagram|Snapchat|musical_ly|BytedanceWebview|LinkedInApp|MicroMessenger)\b|\bLine\//.test(ua);
export const inApp = () => !!shell() || (typeof navigator !== "undefined" && boxed(navigator.userAgent));

/* ---- Under 13 ---- */
export const small = (age?: Age) => age === "u10" || age === "10";
/** An online account is only ever offered once we know someone is 13 or older. Going back and picking an older age doesn't open it. */
export const mayGoOnline = (age: Age | undefined, saidYoung: boolean) => !!age && !small(age) && !saidYoung;
const YOUNG = "capestreet-young"; let young = false;
export const saidYoung = () => { try { return young || sessionStorage.getItem(YOUNG) === "1"; } catch { return young; } };
export const markYoung = (on = true) => { young = on; try { if (on) sessionStorage.setItem(YOUNG, "1"); else sessionStorage.removeItem(YOUNG); } catch { /* private mode */ } };

/* ---- What's switched on right now ---- */
const URL_ = (import.meta.env?.VITE_SUPABASE_URL as string | undefined)?.trim().replace(/\/+$/, ""), KEY = (import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim(), ALSO = ((import.meta.env?.VITE_SIGN_IN_ALSO as string | undefined) ?? "").split(",").map((x) => x.trim()).filter(Boolean);
export const cloudOn = () => !!URL_ && !!KEY;
/** On a developer's own computer every button shows, so the design can be seen before the keys are in. */
export const LOCAL = typeof location !== "undefined" && /^https?:$/.test(location.protocol) && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const STORE = "capestreet-ways", FRESH = 10 * 60_000;
interface Known { state: "off" | "asking" | "ready" | "lost"; on: Way[]; whatsapp: boolean; }
export const useWays = create<Known>()(() => ({ state: cloudOn() ? "asking" : "off", on: [], whatsapp: false }));
const use = (s: Settings) => useWays.setState({ state: "ready", on: waysFrom(s, { inApp: inApp(), also: ALSO }), whatsapp: hasWhatsApp(s) });
let going: Promise<void> | null = null;
/** Asks Supabase what's switched on. The last answer shows at once while a newer one is fetched. */
export function loadWays(): Promise<void> {
  if (!cloudOn()) return Promise.resolve(); if (going) return going;
  let old: { at: number; url: string; s: Settings } | null = null; try { old = JSON.parse(localStorage.getItem(STORE) ?? "null"); } catch { /* damaged, so ask again */ }
  if (old?.url === URL_ && old?.s) { use(old.s); if (Date.now() - old.at < FRESH) return Promise.resolve(); } else useWays.setState({ state: "asking" });
  return (going = (async () => {
    try {
      const r = await fetch(`${URL_}/auth/v1/settings`, { headers: { apikey: KEY! }, signal: AbortSignal.timeout(12_000) }); if (!r.ok) throw new Error(String(r.status));
      const a = (await r.json()) as Settings, s: Settings = { external: a.external, sms_provider: a.sms_provider }; use(s);
      try { localStorage.setItem(STORE, JSON.stringify({ at: Date.now(), url: URL_, s })); } catch { /* no room, so ask next time */ }
    } catch { if (useWays.getState().state !== "ready") useWays.setState({ state: "lost" }); }
    going = null;
  })());
}
/** The ways to draw: the real ones, or all of them on a developer's own computer. */
export const waysToShow = (on: Way[]) => (LOCAL && !inApp() ? ALL.map((w) => (w === "x" && on.includes("twitter") && !on.includes("x") ? "twitter" : w)) : on);

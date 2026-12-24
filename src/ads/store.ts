import { kept } from "../lib/kept";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { dayKey, isPlus, useGame } from "../store";
import { me, young } from "../people/people";
import type { Viewer } from "./pick";
import type { Reward } from "./engine";
import { check, isCampaign, packSeen, shift, type Campaign, type Where } from "./rules";
import { countryOf } from "./zones";

interface Kept {
  /** The last good copy of the campaigns, and the day it was fetched. */ file: Campaign[]; got: string;
  /** Today's counts for each person on this device, for the daily cap. They never leave it. */ day: string; seen: Record<string, Record<string, number>>; hidden: Record<string, string[]>;
  /** Views not sent yet, as daily totals: "day.campaign.place". No person in there. */ owed: Record<string, number>;
}
const clean = (): Kept => ({ file: [], got: "", day: "", seen: {}, hidden: {}, owed: {} });
export const useAds = create<Kept>()(persist(clean, { name: "capestreet-ads", merge: (saved, now) => { const v = kept(saved, now); return { ...v, file: check({ campaigns: v.file }).good }; } }));
/** What the ad layer has open: a reward spot, or the page for companies. */
export const useShow = create<{ on: Reward | null; c: Campaign | null; then?: () => void; page: boolean }>()(() => ({ on: null, c: null, page: false }));
/** Opens the page for companies. It isn't for under-13s. */
export const openAdvertise = () => { if (!useGame.getState().kid && !young()) useShow.setState({ page: true }); };

/** The iPhone app carries the site inside it, so anything live has to come from the real address. */
export const site = () => (typeof location !== "undefined" && location.protocol === "cape:" ? "https://capestreet.vercel.app" : "");
export const visitLink = (id: string, at: Where) => `${site()}/api/go?ad=${encodeURIComponent(id)}&at=${at}`;

const who = () => me()?.id ?? "guest";
export const country = () => { try { return countryOf(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch { return ""; } };
export function viewer(now = Date.now()): Viewer {
  const g = useGame.getState(), age = me()?.age, s = useAds.getState(), day = dayKey(now), id = who();
  return { kid: g.kid || young(), member: isPlus(g, now), grown: age === "18" || age === "25", day, country: country(), seen: s.day === day ? s.seen[id] ?? {} : {}, hidden: s.hidden[id] ?? [] };
}
export function noteView(ad: string, at: Where, now = Date.now()) {
  const day = dayKey(now), id = who(), key = `${day}.${ad}.${at}`;
  useAds.setState((s) => { const seen = s.day === day ? s.seen : {}, mine = seen[id] ?? {}; return { day, seen: { ...seen, [id]: { ...mine, [ad]: (mine[ad] ?? 0) + 1 } }, ...(isCampaign(ad) ? { owed: { ...s.owed, [key]: (s.owed[key] ?? 0) + 1 } } : {}) }; });
}
export const hideAd = (ad: string) => useAds.setState((s) => ({ hidden: { ...s.hidden, [who()]: [...new Set([...(s.hidden[who()] ?? []), ad])] } }));

let busy = false;
/** Fetches the campaigns once a day. If that fails, the last good copy stays. Nothing is fetched for under-13s or members. */
export async function loadSponsors(now = Date.now()) {
  const day = dayKey(now), v = viewer(now); if (busy || v.kid || v.member || !useGame.getState().onboarded || useAds.getState().got === day) return;
  busy = true;
  try {
    const r = await fetch(site() ? "/api/go?list=1" : "/sponsors.json", { cache: "no-cache" }), raw: unknown = r.ok ? await r.json() : null;
    if (raw && typeof raw === "object" && Array.isArray((raw as { campaigns?: unknown }).campaigns)) { const file = check(raw).good, ids = new Set(["house", ...file.map((c) => c.id)]); useAds.setState((s) => ({ file, got: day, hidden: Object.fromEntries(Object.entries(s.hidden).map(([k, l]) => [k, l.filter((x) => ids.has(x))])) })); }
  } catch { /* offline, or a broken file */ }
  busy = false;
}
/** Sends the totals and forgets them. Anything older than two weeks is dropped, because the server wouldn't take it. */
export function sendViews(now = Date.now()) {
  const from = shift(dayKey(now), -13), owed = Object.entries(useAds.getState().owed).filter(([k]) => k.slice(0, 10) >= from), first = Object.fromEntries(owed.slice(0, 40));
  if (!owed.length || typeof navigator === "undefined" || !navigator.onLine || !navigator.sendBeacon) return;
  try { if (navigator.sendBeacon(`${site()}/api/go?seen=${packSeen(first)}`)) useAds.setState({ owed: Object.fromEntries(owed.slice(40)) }); } catch { /* kept for next time */ }
}

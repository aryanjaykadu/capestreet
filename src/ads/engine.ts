import { useGame, dayKey, MAX_HEARTS, HEART_MS, heartsNow } from "../store";
import { shell } from "../lib/haptics";
import { googleMay } from "./zones";

/** What watching one ad pays. */
export type Reward = "hearts" | "cheddar" | "orders" | "boost";
export const PAYS: Record<Reward, { label: string; line: string }> = {
  hearts: { label: "Fill my hearts", line: "All 5 hearts back" }, cheddar: { label: "Get 25 cheddar", line: "Spend it in the shop" },
  orders: { label: "Get 5 market orders", line: "For live trading today" }, boost: { label: "Double XP", line: "For the next 10 minutes" },
};
export const ADS_A_DAY = 6, AD_SECONDS = 15;
export const adsLeft = (s: { ads: { day: string; n: number }; kid?: boolean }, day = dayKey()) => (s.kid ? 0 : s.ads.day === day ? Math.max(0, ADS_A_DAY - s.ads.n) : ADS_A_DAY);

/** Pays out once an ad has been watched to the end. Returns false when today's ads are used up. */
export function payFor(what: Reward, now = Date.now()): boolean {
  const g = useGame.getState(); if (!adsLeft(g, dayKey(now))) return false;
  const ads = { day: dayKey(now), n: (g.ads.day === dayKey(now) ? g.ads.n : 0) + 1 };
  if (what === "hearts") g.set({ ads, hearts: MAX_HEARTS, heartsAt: now });
  else if (what === "cheddar") g.set({ ads, cheddar: g.cheddar + 25 });
  else if (what === "boost") g.set({ ads, boostUntil: Math.max(now, g.boostUntil) + 10 * 60_000 });
  else { g.set({ ads }); void import("../trade/store").then(({ useTrade }) => useTrade.setState((s) => ({ tokens: { ...s.tokens, extra: s.tokens.extra + 5 } }))); }
  return true;
}
/** Nothing to refill means nothing to watch. */
export const useful = (what: Reward) => what !== "hearts" || heartsNow(useGame.getState()).hearts < MAX_HEARTS;
export { HEART_MS };

/* ---- Google's rewarded ads for web games (AdSense for Games, Ad Placement API) ----
   Set VITE_ADSENSE_CLIENT to your publisher id (ca-pub-…) and real ads take over from ours. Nothing from Google loads until someone taps Watch. */
const CLIENT = import.meta.env?.VITE_ADSENSE_CLIENT as string | undefined, SLOT = import.meta.env?.VITE_ADSENSE_SLOT as string | undefined;
/** Google doesn't allow these ads inside an app's own web view, so the phone apps only play ours. */
export const hasNetwork = () => !!CLIENT && !shell();
/** Whether a small display ad may fill an empty space. It needs its own setting, and stays off where Google wants a consent tool first. */
export const hasDisplay = (country: string) => hasNetwork() && !!SLOT && googleMay(country) && navigator.onLine;
export const DISPLAY = { client: CLIENT, slot: SLOT };
type AdBreak = (o: Record<string, unknown>) => void;
interface AdWindow { adsbygoogle?: unknown[] & { requestNonPersonalizedAds?: number }; adBreak?: AdBreak; adConfig?: AdBreak; }
const win = () => window as unknown as AdWindow;
let tag: Promise<boolean> | null = null, loading: Promise<boolean> | null = null;
/** Google's script. It's told to use non-personalised ads before it can ask for any. */
function loadTag(): Promise<boolean> {
  return (tag ??= new Promise((ok) => {
    const w = win(), s = document.createElement("script"); w.adsbygoogle ??= []; w.adsbygoogle.requestNonPersonalizedAds = 1;
    w.adBreak = w.adConfig = (o) => { w.adsbygoogle!.push(o); };
    s.async = true; s.crossOrigin = "anonymous"; s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}`; if (import.meta.env.DEV) s.dataset.adbreakTest = "on";
    s.onload = () => ok(true); s.onerror = () => { tag = null; ok(false); }; document.head.append(s);
  }));
}
const load = () => (loading ??= loadTag().then((ok) => { if (ok) win().adConfig!({ preloadAdBreaks: "on", sound: "on" }); else loading = null; return ok; }));
/** Fills the display space that's on the page now. */
export async function fillDisplay(): Promise<boolean> { if (!(await loadTag())) return false; try { win().adsbygoogle!.push({}); return true; } catch { return false; } }
/** Shows one ad from Google. "none" means it had nothing to show, so ours plays. */
export async function networkAd(): Promise<"watched" | "skipped" | "none"> {
  if (!hasNetwork() || !navigator.onLine || !(await load())) return "none";
  return new Promise((done) => {
    let out: "watched" | "skipped" | "none" = "none"; const late = setTimeout(() => done(out), 6000);
    win().adBreak!({ type: "reward", name: "refill", beforeReward: (show: () => void) => { clearTimeout(late); show(); }, adDismissed: () => { out = "skipped"; }, adViewed: () => { out = "watched"; }, adBreakDone: () => { clearTimeout(late); done(out); } });
  });
}

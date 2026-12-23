import { create } from "zustand";

interface Prompt extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }>; }
export type Place = "iphone" | "android" | "windows" | "other";
/** Whether the app is installed, and whether this browser can offer to install it. */
export const useInstall = create<{ ask: Prompt | null; installed: boolean }>(() => ({ ask: null, installed: false }));

export function placeOf(ua: string, touch = 0): Place {
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && touch > 1)) return "iphone";
  return /android/i.test(ua) ? "android" : /windows/i.test(ua) ? "windows" : "other";
}
export const here = () => placeOf(navigator.userAgent, navigator.maxTouchPoints);

export function watchInstall() {
  const alone = matchMedia("(display-mode: standalone)"), look = () => useInstall.setState({ installed: alone.matches || (navigator as { standalone?: boolean }).standalone === true });
  look(); alone.addEventListener("change", look);
  // Once it is an app, ask the browser not to clear its data when space runs low.
  if (useInstall.getState().installed) void navigator.storage?.persist?.();
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); useInstall.setState({ ask: e as Prompt }); });
  addEventListener("appinstalled", () => useInstall.setState({ ask: null, installed: true }));
}
export async function install(): Promise<boolean> {
  const { ask } = useInstall.getState();
  if (!ask) return false;
  await ask.prompt();
  const yes = (await ask.userChoice).outcome === "accepted";
  useInstall.setState({ ask: null });
  return yes;
}
/** The number on the app's icon: how many skills are due. */
export function badge(n: number) {
  const nav = navigator as { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
  void (n ? nav.setAppBadge?.(n) : nav.clearAppBadge?.())?.catch(() => {});
}

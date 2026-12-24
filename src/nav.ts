import { create } from "zustand";
import type { Run } from "./screens/Lesson";
import type { Status } from "./lib/ai";

export type Tab = "learn" | "arcade" | "trade" | "act" | "lab" | "squad" | "hero" | "shop" | "me" | "mind";
export const TABS: Tab[] = ["learn", "arcade", "trade", "mind", "act", "lab", "squad", "hero", "shop", "me"];
const first = (typeof location === "undefined" ? "" : location.hash.slice(1)) as Tab;
interface Nav {
  tab: Tab; from: number; run: (Run & { n: number }) | null; paywall: boolean; hearts: boolean; settings: boolean; quests: boolean; teach: boolean; /** The idea to teach first. */ topic: string; calls: boolean; /** Today's market lesson. */ bell: boolean; /** Scroll to learn. */ feed: boolean; /** The training room that's open. */ gym: "" | "graphs" | "focus" | "code"; /** What to ask Pip first: a question, "mic" to start listening, or "" for closed. */ ask: string; /** Which part of Play to open: a game, a case, or "cases". */ play: string; /** The track being placed. */ place: string; toast: string; status: Status | null; forgeTopic: string;
  go: (t: Tab) => void; start: (r: Run) => void; end: () => void; open: (p: Partial<Pick<Nav, "paywall" | "hearts" | "settings" | "quests" | "teach" | "topic" | "calls" | "bell" | "feed" | "gym" | "ask" | "play" | "place" | "toast" | "status" | "forgeTopic">>) => void;
}
export const useNav = create<Nav>()((set) => ({
  tab: TABS.includes(first) ? first : "learn", from: 0, run: null, paywall: false, hearts: false, settings: false, quests: false, teach: false, topic: "", calls: false, bell: false, feed: false, gym: "", ask: "", play: "", place: "", toast: "", status: null, forgeTopic: "",
  go: (tab) => { if (typeof history !== "undefined") history.replaceState(null, "", `#${tab}`); set((s) => ({ tab, from: Math.sign(TABS.indexOf(tab) - TABS.indexOf(s.tab)) })); },
  start: (r) => set({ run: { ...r, n: Date.now() } }),
  end: () => set({ run: null }),
  open: (p) => set(p),
}));

/** Links like /#mind work while the app is open too. Shortcuts, widgets and the back button all use them. "#review" opens a review straight away. */
export function followHash() {
  const nav = useNav.getState(), at = location.hash.slice(1);
  if (at === "review") { nav.go("mind"); if (!nav.run) nav.start({ mode: "practice" }); }
  else if (at === "call") { nav.go("learn"); nav.open({ calls: true }); }
  else if (at === "bell") { nav.go("learn"); nav.open({ bell: true }); }
  else if (at === "scroll") { nav.go("learn"); nav.open({ feed: true }); }
  else if (at === "ask") { nav.go("mind"); nav.open({ ask: " " }); }
  else if (at === "ranked") { nav.go("arcade"); nav.open({ play: "clash" }); }
  else if (/^crash(=[0-9a-z]{3,16})?$/i.test(at)) { nav.go("arcade"); if (at.includes("=")) history.replaceState(null, "", `#${at}`); nav.open({ play: "crash" }); }
  else if (at === "graphs" || at === "focus" || at === "code") { nav.go("lab"); nav.open({ gym: at }); }
  else if (at === "teach") { nav.go("mind"); nav.open({ teach: true }); }
  else if (at === "next") { nav.go("learn"); setTimeout(() => (document.querySelector(".st-go .btn") as HTMLButtonElement | null)?.click(), 700); }
  else if (/^stock=[A-Z0-9^.&=-]{1,20}$/i.test(at)) { nav.go("trade"); void import("./trade/parts").then((p) => p.useDesk.setState({ stock: at.slice(6).toUpperCase() })); }
  else if (TABS.includes(at as Tab) && at !== nav.tab) nav.go(at as Tab);
}

/** What the back button does: close the thing on top, or else go home to Learn. False means there's nothing left to go back from. */
export function goBack(): boolean {
  const shut = [...document.querySelectorAll<HTMLElement>("button[data-back]")].filter((b) => b.offsetParent !== null || getComputedStyle(b).position === "fixed").at(-1);
  if (shut) { shut.click(); return true; }
  const box = [...document.querySelectorAll('[role="dialog"], [role="menu"]')].at(-1); if (box) { box.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); return true; }
  const nav = useNav.getState(); if (nav.tab !== "learn") { nav.go("learn"); return true; }
  return false;
}
/** Makes the phone's own back button do that when the site is installed as an app. Without it, back would close the app from anywhere. */
export function trapBack() {
  if (!matchMedia("(display-mode: standalone)").matches || !/Android/.test(navigator.userAgent)) return;
  let set = false; const arm = () => { if (!set) { set = true; history.pushState(null, "", location.href); } };
  addEventListener("pointerup", arm, { passive: true });
  addEventListener("popstate", () => { set = false; const at = useNav.getState().tab; if (goBack()) { set = true; history.pushState(null, "", `#${useNav.getState().tab || at}`); } else history.back(); });
}

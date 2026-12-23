import { create } from "zustand";
import type { Run } from "./screens/Lesson";
import type { Status } from "./lib/ai";

export type Tab = "learn" | "arcade" | "trade" | "act" | "lab" | "squad" | "hero" | "shop" | "me" | "mind";
export const TABS: Tab[] = ["learn", "arcade", "trade", "mind", "act", "lab", "squad", "hero", "shop", "me"];
const first = (typeof location === "undefined" ? "" : location.hash.slice(1)) as Tab;
interface Nav {
  tab: Tab; from: number; run: (Run & { n: number }) | null; paywall: boolean; hearts: boolean; settings: boolean; quests: boolean; teach: boolean; /** The idea to teach first. */ topic: string; calls: boolean; /** What to ask Pip first: a question, "mic" to start listening, or "" for closed. */ ask: string; /** Which part of Play to open: a game, a case, or "cases". */ play: string; /** The track being placed. */ place: string; toast: string; status: Status | null; forgeTopic: string;
  go: (t: Tab) => void; start: (r: Run) => void; end: () => void; open: (p: Partial<Pick<Nav, "paywall" | "hearts" | "settings" | "quests" | "teach" | "topic" | "calls" | "ask" | "play" | "place" | "toast" | "status" | "forgeTopic">>) => void;
}
export const useNav = create<Nav>()((set) => ({
  tab: TABS.includes(first) ? first : "learn", from: 0, run: null, paywall: false, hearts: false, settings: false, quests: false, teach: false, topic: "", calls: false, ask: "", play: "", place: "", toast: "", status: null, forgeTopic: "",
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
  else if (at === "ask") { nav.go("mind"); nav.open({ ask: " " }); }
  else if (at === "ranked") { nav.go("arcade"); nav.open({ play: "clash" }); }
  else if (at === "teach") { nav.go("mind"); nav.open({ teach: true }); }
  else if (TABS.includes(at as Tab) && at !== nav.tab) nav.go(at as Tab);
}

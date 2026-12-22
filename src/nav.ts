import { create } from "zustand";
import type { Run } from "./screens/Lesson";
import type { Status } from "./lib/ai";

export type Tab = "learn" | "trade" | "larp" | "lab" | "squad" | "hero" | "shop" | "me";
export const TABS: Tab[] = ["learn", "trade", "larp", "lab", "squad", "hero", "shop", "me"];
const first = (typeof location === "undefined" ? "" : location.hash.slice(1)) as Tab;
interface Nav {
  tab: Tab; from: number; run: (Run & { n: number }) | null; paywall: boolean; hearts: boolean; settings: boolean; quests: boolean; toast: string; status: Status | null; forgeTopic: string;
  go: (t: Tab) => void; start: (r: Run) => void; end: () => void; open: (p: Partial<Pick<Nav, "paywall" | "hearts" | "settings" | "quests" | "toast" | "status" | "forgeTopic">>) => void;
}
export const useNav = create<Nav>()((set) => ({
  tab: TABS.includes(first) ? first : "learn", from: 0, run: null, paywall: false, hearts: false, settings: false, quests: false, toast: "", status: null, forgeTopic: "",
  go: (tab) => { if (typeof history !== "undefined") history.replaceState(null, "", `#${tab}`); set((s) => ({ tab, from: Math.sign(TABS.indexOf(tab) - TABS.indexOf(s.tab)) })); },
  start: (r) => set({ run: { ...r, n: Date.now() } }),
  end: () => set({ run: null }),
  open: (p) => set(p),
}));

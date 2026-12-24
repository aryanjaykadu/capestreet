import { inAndroid, shell, tell } from "../lib/haptics";
import { heartsNow, isPlus, streakNow, useGame } from "../store";
import { levelOf } from "../data/items";
import { followHash, goBack, useNav, type Tab } from "../nav";
import { useHero } from "../hero/store";
import { dueCount } from "../mind/review";
import { setLanguage } from "../i18n";
import { play, setJuice } from "../lib/juice";
import type { Settings } from "../store";

/** iPhones and iPads get Apple's look unless someone chooses otherwise. */
export const isApple = () => typeof navigator !== "undefined" && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) || (!!shell() && !inAndroid()));
export function wearSkin(skin: Settings["skin"]) { const glass = skin === "glass" || (skin === "auto" && isApple()); document.documentElement.dataset.skin = glass ? "glass" : "material"; }

/** Keeps the phone apps in step. The iPhone app draws its own bars and settings. The Android app lets this page draw everything, and adds the widgets, vibration and alerts. */
let desk: ((m: { answers?: unknown; rang?: unknown }) => void) | null = null;
export function joinShell() {
  if (!shell()) return;
  if (inAndroid()) document.documentElement.dataset.android = ""; else document.documentElement.dataset.shell = "ios";
  void import("./phone").then((p) => { desk = p.fromPhone; p.watchPhone(); });
  let was = "";
  const sync = () => {
    const g = useGame.getState(), n = useNav.getState(), lv = levelOf(g.xp), now = Date.now();
    const v = { ready: g.onboarded, name: useHero.getState().name, level: lv.level, into: lv.into, need: lv.need, streak: streakNow(g), cheddar: g.cheddar, hearts: isPlus(g) ? -1 : heartsNow(g, now).hearts, due: dueCount(g, now), tab: n.tab, busy: !!n.run || n.teach || n.calls || n.bell || n.feed || !!n.gym || !!n.place || (!!n.play && n.play !== "cases"), dark: document.documentElement.style.colorScheme === "dark", settings: { volume: g.settings.volume, music: g.settings.music, haptics: g.settings.haptics, buzz: g.settings.buzz, calm: g.settings.calm, gut: g.settings.gut, goal: g.settings.goal, mode: g.settings.mode, lang: g.settings.lang } };
    const s = JSON.stringify(v); if (s !== was) { was = s; tell("state", v); }
  };
  useGame.subscribe(sync); useNav.subscribe(sync); useHero.subscribe(sync); setInterval(sync, 5000); sync();
  /** What the native side is allowed to ask for. */
  (window as unknown as { cape: unknown }).cape = {
    go: (tab: Tab) => { useNav.getState().go(tab); },
    /** Closes whatever is on top. False means there was nothing left to close. */
    back: () => goBack(),
    /** Opens a link like "#stock=TCS.NS". */
    follow: (at: string) => { location.hash = at; followHash(); },
    desk: (m: { answers?: unknown; rang?: unknown }) => { if (!desk) return false; desk(m); return true; },
    open: (what: "hearts" | "paywall" | "quests" | "profile" | "settings") => { const n = useNav.getState(); if (what === "profile") n.go("me"); else n.open({ [what]: true }); },
    resume: () => { play("go"); setTimeout(() => (document.querySelector(".st-go .btn") as HTMLButtonElement | null)?.click(), 350); },
    review: () => { useNav.getState().start({ mode: "practice" }); },
    tune: (p: Partial<Settings>) => { const s = { ...useGame.getState().settings, ...p }; setJuice(s); if (p.lang) void setLanguage(p.lang).then(() => useGame.getState().tune(p)); else useGame.getState().tune(p); },
  };
}

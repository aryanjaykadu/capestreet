import { capeOf, useGame } from "../store";

export interface AppIcon { id: string; name: string; line: string; /** A badge to earn first, or "plus" for members. */ need?: string; }
export const ICONS: AppIcon[] = [
  { id: "classic", name: "Happy cash", line: "Smiling since day one" },
  { id: "mask", name: "The mask", line: "The original" },
  { id: "sorbet", name: "Bubblegum", line: "Loud and happy" },
  { id: "blueprint", name: "Blueprint", line: "For people with a plan" },
  { id: "green", name: "Green day", line: "Up and to the right" },
  { id: "night", name: "After hours", line: "Markets never sleep" },
  { id: "bell", name: "Bell curve", line: "Finish a lesson with no mistakes", need: "perfect" },
  { id: "comic", name: "Splash page", line: "Reach a 3-day streak", need: "streak3" },
  { id: "pip", name: "Pip", line: "Teach Pip 10 ideas", need: "teacher" },
  { id: "grizz", name: "Grizz", line: "Beat a Grizz boss fight", need: "boss" },
  { id: "foil", name: "Gold foil", line: "Gold Cape", need: "plus" },
];
export const unlocked = (i: AppIcon, g: { badges: Record<string, number>; plusUntil: number }) => !i.need || (i.need === "plus" ? capeOf(g) > 1 : i.need in g.badges);

const href = (sel: string, to: string) => document.querySelector(sel)?.setAttribute("href", to);
/** Swaps the tab icon, the home-screen icon and the manifest, so installing now uses this look. */
export function showIcon(id: string) {
  href("link[rel=icon]", `/icons/${id}.svg`); href("link[rel=apple-touch-icon]", `/icons/${id}-180.png`);
  href("link[rel=manifest]", id === "classic" ? "/manifest.webmanifest" : `/icons/${id}.webmanifest`);
}
export function wearIcon(id: string): boolean {
  const g = useGame.getState(), i = ICONS.find((x) => x.id === id);
  if (!i || !unlocked(i, g)) return false;
  g.tune({ icon: id }); showIcon(id);
  return true;
}

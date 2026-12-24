import { create } from "zustand";
import { buzz, isCalm, play } from "../lib/juice";
import { feel } from "../lib/haptics";
import { burst } from "../components/Fx";

/** Live points for the game on screen. Games only say "that was a hit" or "that was a slip", and this does the rest.
 *  It stays switched off inside lessons, where nobody needs a scoreboard. */
export interface Heat { on: boolean; /** Few, slow rounds are worth more each and heat up faster. */ slow: boolean; pts: number; combo: number; best: number; hits: number; slips: number; shield: number; times: number; from: number; pace: number; target: number; passed: boolean; }
const COLD: Heat = { on: false, slow: false, pts: 0, combo: 0, best: 0, hits: 0, slips: 0, shield: 0, times: 1, from: 1, pace: 1, target: 0, passed: false };
export const useHeat = create<Heat>(() => ({ ...COLD }));

export const TOP = 5;
/** What each point is multiplied by after this many in a row. */
export const multOf = (h: Pick<Heat, "combo" | "slow" | "from">) => Math.min(TOP, h.from + Math.floor(Math.max(0, h.combo - 1) / (h.slow ? 1 : 3)));
export const isFire = (h: Pick<Heat, "combo" | "slow" | "from">) => multOf(h) >= h.from + 2;

export const lightUp = (o: Partial<Heat>) => useHeat.setState({ ...COLD, ...o, on: true });
export const coolDown = () => useHeat.setState({ ...COLD });

let frozen = 0;
/** How fast game clocks run. Zero for a blink after a big hit, which makes it land harder. */
export const pace = () => (performance.now() < frozen ? 0 : useHeat.getState().pace);

type At = { x: number; y: number };
const middle = (): At => { const r = document.querySelector(".heat-pts")?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.bottom + 26 } : { x: innerWidth / 2, y: innerHeight * 0.3 }; };
function float(text: string, at: At, tone = "") {
  if (isCalm()) return; const el = document.createElement("b"); el.className = `heat-float num ${tone}`; el.textContent = text; el.style.left = `${Math.max(44, Math.min(innerWidth - 44, at.x))}px`; el.style.top = `${at.y}px`; document.body.append(el); setTimeout(() => el.remove(), 800);
}
const add = (n: number) => {
  const h = useHeat.getState(), pts = h.pts + n, passes = h.target > 0 && !h.passed && pts >= h.target; useHeat.setState({ pts, passed: h.passed || passes });
  if (passes) setTimeout(() => { play("level"); burst(innerWidth / 2, innerHeight * 0.24, "OVERTAKEN!", 2); }, 180);
};
/** Something went right. `q` is how right, from 0 to 1. */
export function hit(q = 1, at?: At) {
  const h = useHeat.getState(); if (!h.on || q <= 0) return;
  const combo = h.combo + 1, next = { ...h, combo }, m = multOf(next), n = Math.max(10, Math.round(((h.slow ? 300 : 100) * q * m * h.times) / 10) * 10);
  useHeat.setState({ combo, best: Math.max(h.best, combo), hits: h.hits + 1 }); float(`+${n}`, at ?? middle(), isFire(next) ? "fire" : ""); add(n);
  if (isFire(next) && !isFire(h)) { play("pow"); burst(innerWidth / 2, innerHeight * 0.3, "ON FIRE!", 1.7); frozen = performance.now() + 70; } else if (m > multOf(h)) feel("rise"); else if (isFire(next) && !h.slow) frozen = performance.now() + 24;
}
/** A little something on the side. It doesn't touch the combo. */
export function extra(n: number, at?: At) { const h = useHeat.getState(); if (!h.on) return; const v = Math.round(n * h.times); float(`+${v}`, at ?? middle(), "small"); add(v); }
/** Something went wrong. A shield takes the first knocks. */
export function slip(at?: At) {
  const h = useHeat.getState(); if (!h.on) return;
  if (h.shield > 0) { useHeat.setState({ shield: h.shield - 1 }); float("Shielded!", at ?? middle(), "safe"); return; }
  if (h.combo > 2) float("Combo lost", at ?? middle(), "lost"); useHeat.setState({ combo: 0, slips: h.slips + 1 }); buzz("off");
  if (!isCalm()) document.querySelector(".play-game")?.animate([0, -8, 7, -5, 3, 0].map((v) => ({ transform: `translateX(${v}px)` })), { duration: 300, easing: "ease-out" });
}
/** The combo ends quietly, with nobody at fault. */
export const cool = () => { if (useHeat.getState().on) useHeat.setState({ combo: 0 }); };
/** The finishing bonus, up to 1,000 for a perfect game. */
export const settle = (score: number) => { const h = useHeat.getState(); if (!h.on) return h; const n = Math.round(score * 100) * 10 * h.times; add(n); return useHeat.getState(); };

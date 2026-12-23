/** Haptics. A feel is a list of touches: when each one lands, how strong it is and how sharp.
 *  The timings match the sound of the same name, so you hear and feel one thing, not two. */
export interface Touch { /** Milliseconds from the start. */ at: number; /** Strength, 0 to 1. */ k: number; /** 0 is a soft thud, 1 is a crisp click. */ s?: number; /** Held for this long. Without it, it's a single tap. */ ms?: number; /** Strength at the end of a hold. */ to?: number; }
const t = (at: number, k: number, s = 0.7): Touch => ({ at, k, s }), hold = (at: number, ms: number, k: number, to = 0, s = 0.2): Touch => ({ at, ms, k, to, s });
const roll = (n: number, at: number, gap: number, k: (i: number) => number, s = 0.5) => Array.from({ length: n }, (_, i) => t(Math.round(at + i * gap), k(i), s));
export const FEELS = {
  /* Fingers */
  press: [t(0, 0.32, 0.55)], tap: [t(0, 0.55, 0.8)], tick: [t(0, 0.34, 1)], key: [t(0, 0.42, 0.95)], edge: [t(0, 0.95, 0.35)],
  on: [t(0, 0.4, 0.7), t(70, 0.75, 0.85)], off: [t(0, 0.7, 0.6), t(70, 0.34, 0.5)], select: [t(0, 0.5, 0.9), t(44, 0.5, 0.9)],
  nav: [t(0, 0.5, 0.7)], open: [t(0, 0.3, 0.5), t(90, 0.5, 0.7)], close: [t(0, 0.42, 0.5), t(130, 0.28, 0.4)], go: [t(20, 0.36, 0.7), t(75, 0.52, 0.8), t(130, 0.74, 0.9)],
  whoosh: [hold(20, 150, 0.12, 0.42), hold(170, 130, 0.42, 0)], flip: [t(0, 0.26, 0.9), t(56, 0.55, 0.9)], drop: [t(0, 0.6, 0.3)], pop: [t(0, 0.68, 0.6)], no: [t(0, 0.8, 0.15), t(95, 0.8, 0.15)],
  /* Learning */
  right: [t(0, 0.5, 0.7), t(85, 0.95, 0.9)], wrong: [t(0, 0.7, 0.2), hold(130, 110, 0.95, 0.1, 0.1)], coin: [t(0, 0.44, 1), t(58, 0.72, 1)], star: [t(0, 0.8, 0.8), t(55, 0.4, 1), t(110, 0.3, 1), t(165, 0.22, 1)], heart: [t(0, 0.9, 0.1), t(170, 0.6, 0.1)],
  /* Money */
  buy: [t(0, 0.45, 0.8), t(115, 0.92, 0.5), t(200, 0.3, 1), t(270, 0.24, 1)], sell: [t(50, 0.92, 0.35), t(150, 0.44, 1), t(215, 0.36, 1), t(265, 0.3, 1), t(330, 0.24, 1)], alert: [t(0, 0.6, 0.9), t(140, 0.9, 0.9), t(420, 0.6, 0.9), t(560, 0.9, 0.9)],
  bell: [t(0, 0.85, 0.8), t(340, 0.72, 0.8), t(680, 0.85, 0.8)], time: [t(0, 0.72, 0.9), t(130, 0.72, 0.9)],
  /* Impact */
  slam: [t(0, 1, 0.4), hold(12, 200, 0.85, 0, 0.05), t(90, 0.34, 0.9), t(150, 0.24, 0.9), t(230, 0.16, 0.9)], pow: [t(0, 1, 0.5), hold(12, 110, 0.6, 0), t(110, 0.5, 0.9), t(160, 0.5, 0.9)], slice: [t(0, 0.3, 1), t(20, 0.9, 1)],
  charge: [...roll(12, 0, 68, (i) => 0.12 + i * 0.045, 0.6), hold(820, 90, 0.7, 1, 0.4)], burst: [t(0, 1, 0.35), hold(12, 180, 0.8, 0, 0.05), ...roll(9, 230, 64, (i) => 0.42 - i * 0.04, 1)],
  growl: roll(11, 0, 37, (i) => 0.8 - i * 0.055, 0.1), thunder: [t(0, 0.8, 0.2), hold(60, 420, 0.7, 0.3, 0), hold(480, 700, 0.3, 0, 0)], squeak: [t(0, 0.36, 1), t(34, 0.46, 1), t(68, 0.32, 1)],
  rise: [hold(0, 420, 0.08, 1, 0.3)], fall: [hold(0, 420, 0.95, 0.05, 0.3)],
  /* Matches and friends */
  count: [t(0, 0.62, 0.7)], foe: [t(0, 0.85, 0.2), t(190, 0.6, 0.2), t(360, 1, 0.2), hold(370, 380, 0.7, 0, 0.05)], sent: [t(0, 0.3, 0.8), t(70, 0.45, 0.9)], got: [t(0, 0.55, 0.8), t(90, 0.65, 0.8)],
  /* Big moments */
  win: [...roll(4, 0, 70, (i) => 0.36 + i * 0.12, 0.8), t(290, 1, 0.45), hold(300, 420, 0.7, 0, 0.1), t(390, 0.4, 1), t(480, 0.34, 1)],
  level: [...roll(6, 60, 62, (i) => 0.2 + i * 0.09, 0.4), t(440, 0.8, 0.4), t(720, 1, 0.4), hold(730, 640, 0.85, 0, 0.1), ...roll(5, 790, 74, (i) => 0.42 - i * 0.05, 1)],
  rank: [...roll(11, 20, 55, (i) => 0.14 + i * 0.055, 0.3), t(640, 0.85, 0.4), t(1000, 0.9, 0.4), t(1360, 1, 0.4), hold(1370, 760, 0.95, 0, 0.1), ...roll(4, 1430, 90, (i) => 0.44 - i * 0.06, 1)],
  unlock: [t(0, 0.8, 0.6), t(60, 0.6, 0.8), ...roll(10, 120, 32, (i) => 0.16 + i * 0.03, 1), t(500, 0.7, 0.9)],
} satisfies Record<string, Touch[]>;
export type Feel = keyof typeof FEELS;

/** A plain [on, off, on] list, in milliseconds. */
export const fromList = (l: number[]): Touch[] => { let at = 0; const out: Touch[] = []; l.forEach((ms, i) => { if (i % 2 === 0 && ms > 0) out.push(ms > 45 ? hold(at, ms, 0.8, 0.4) : t(at, Math.min(1, 0.32 + ms / 45), 0.7)); at += ms; }); return out; };

const LONGEST = 99;
/** What a web page can ask a phone for: only on or off. Strength becomes length, because a 7 ms tap feels lighter than a 20 ms one, and a hold becomes a run of taps that swell or fade. */
export function pattern(touches: Touch[], power = 1): number[] {
  const beats: [number, number][] = [];
  for (const { at, k, ms, to = 0 } of touches) {
    const p = (x: number) => x * (0.4 + 0.6 * power);
    if (!ms) beats.push([at, Math.round(6 + p(k) * 19)]);
    else if (k > 0.6 && to < 0.5) beats.push([at, Math.round(Math.min(ms, 70) * p(k))]);
    else for (let u = 0; u < ms; u += 40) { const x = p(k + (to - k) * (u / ms)); if (x > 0.05) beats.push([at + u, Math.round(5 + x * 22)]); }
  }
  beats.sort((a, b) => a[0] - b[0]); const out: number[] = []; let now = 0;
  for (const [at, ms] of beats) { if (out.length && at - now < 9) { const more = at + ms - now; if (more > 0) { out[out.length - 1] += more; now += more; } continue; } if (out.length || at > 0) { if (!out.length) out.push(0); out.push(Math.round(at - now)); } out.push(ms); now = at + ms; }
  return out.slice(0, LONGEST);
}

interface Shell { webkit?: { messageHandlers?: { cape?: { postMessage: (m: unknown) => void } } }; capeShell?: { postMessage: (m: string) => void }; }
const win = () => (typeof window === "undefined" ? {} : (window as unknown as Shell));
/** Set when the page runs inside our own phone app, which plays haptics natively. */
export const shell = () => win().webkit?.messageHandlers?.cape ?? win().capeShell;
export const inAndroid = () => !!win().capeShell;
export const tell = (kind: string, value?: unknown) => { const w = win(), m = { kind, value }; if (w.webkit?.messageHandlers?.cape) w.webkit.messageHandlers.cape.postMessage(m); else w.capeShell?.postMessage(JSON.stringify(m)); };

let on = true, power = 0.8;
export const setHaptics = (enabled: boolean, strength: number) => { on = enabled && strength > 0; power = strength; };
let taptic: HTMLLabelElement | null = null;
const read = (f: Feel | number | Touch[]): Touch[] => (typeof f === "string" ? FEELS[f] : typeof f === "number" ? [t(0, Math.min(1, 0.26 + f / 45), 0.7)] : f);
export function feel(f: Feel | number | Touch[]) {
  if (!on || typeof navigator === "undefined") return;
  const touches = read(f); if (!touches.length) return;
  if (shell()) { tell("haptic", { touches, power }); return; }
  if (navigator.userActivation?.hasBeenActive === false) return;
  if ("vibrate" in navigator) { navigator.vibrate(pattern(touches, power)); return; }
  // iPhones have no vibration on the web. Until iOS 26.5, flipping a native switch gave one real tap.
  if (!taptic) { taptic = document.createElement("label"); taptic.style.display = "none"; taptic.innerHTML = '<input type="checkbox" switch>'; taptic.setAttribute("aria-hidden", "true"); document.head.append(taptic); }
  taptic.click();
}
/** How much a feel asks for, to choose between two that arrive together. */
export const weight = (f: Feel | number | Touch[]) => read(f).reduce((n, x) => n + x.k * (x.ms ? 1.6 : 1), 0);
export const canBuzz = () => typeof navigator !== "undefined" && ("vibrate" in navigator || !!shell());

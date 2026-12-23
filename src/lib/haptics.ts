/** Haptics. A feel is a list of [milliseconds, strength] beats, where strength 0 is a pause.
 *  Android's web vibration is only on or off, so softer beats are made by switching it quickly, the way a dimmer works. */
export type Beat = [ms: number, strength: number];
export const FEELS = {
  tick: [[9, 0.6]], tap: [[14, 0.8]], press: [[20, 1]], edge: [[26, 1]],
  on: [[10, 0.6], [34, 0], [20, 1]], off: [[20, 1], [34, 0], [10, 0.5]],
  pop: [[12, 1], [22, 0], [30, 0.7]], select: [[10, 0.7], [18, 0], [10, 0.7]],
  right: [[16, 0.8], [44, 0], [34, 1]], wrong: [[60, 1], [46, 0], [60, 0.8], [40, 0], [40, 0.5]],
  coin: [[10, 0.7], [26, 0], [10, 0.8], [26, 0], [16, 1]],
  rise: [[40, 0.25], [40, 0.4], [40, 0.6], [40, 0.8], [50, 1]], fall: [[50, 1], [40, 0.75], [40, 0.5], [50, 0.3]],
  slam: [[70, 1], [30, 0], [36, 0.5], [30, 0], [20, 0.3]], growl: [[80, 0.7], [24, 0], [80, 0.9], [24, 0], [110, 0.6]],
  heart: [[34, 0.9], [90, 0], [26, 0.6], [340, 0], [34, 0.9], [90, 0], [26, 0.6]],
  win: [[24, 0.7], [50, 0], [24, 0.8], [50, 0], [24, 0.9], [50, 0], [90, 1]],
  level: [[40, 0.3], [40, 0.5], [40, 0.7], [40, 0.9], [60, 0], [40, 1], [50, 0], [120, 1]],
} satisfies Record<string, Beat[]>;
export type Feel = keyof typeof FEELS;

const SLICE = 24, LONGEST = 90;
/** Turns beats into the on, off, on, off list a phone understands. `power` is the learner's own setting, 0 to 1. */
export function pattern(beats: Beat[], power = 1): number[] {
  const out: number[] = [];
  const add = (on: boolean, ms: number) => { if (ms <= 0) return; if ((out.length % 2 === 0) === on) out.push(ms); else if (out.length) out[out.length - 1] += ms; else out.push(0, ms); };
  for (const [ms, s] of beats) {
    const k = s * (0.35 + 0.65 * power);
    if (s <= 0) add(false, ms);
    // Motors need about 8 ms to move at all, so short beats get shorter instead of being chopped up.
    else if (ms <= SLICE || k >= 0.95) add(true, Math.max(8, Math.round(ms * (ms <= SLICE ? 0.55 + 0.45 * k : 1))));
    else for (let left = ms; left > 0; left -= SLICE) { const cut = Math.min(SLICE, left), run = Math.max(7, Math.round(cut * k)); add(true, run); add(false, cut - run); }
  }
  if (out.length % 2 === 0) out.pop();
  return out.slice(0, LONGEST);
}

interface Shell { webkit?: { messageHandlers?: { cape?: { postMessage: (m: unknown) => void } } }; }
/** Set when the page runs inside our own iPhone app, which plays haptics natively. */
export const shell = () => (typeof window === "undefined" ? undefined : (window as unknown as Shell).webkit?.messageHandlers?.cape);
export const tell = (kind: string, value?: unknown) => { shell()?.postMessage({ kind, value }); };

let on = true, power = 0.8;
export const setHaptics = (enabled: boolean, strength: number) => { on = enabled && strength > 0; power = strength; };
let taptic: HTMLLabelElement | null = null;
export function feel(f: Feel | number | Beat[]) {
  if (!on || typeof navigator === "undefined") return;
  if (shell()) { tell("haptic", { beats: typeof f === "string" ? FEELS[f] : typeof f === "number" ? [[f, 0.7]] : f, power }); return; }
  if (navigator.userActivation?.hasBeenActive === false) return;
  if ("vibrate" in navigator) { navigator.vibrate(typeof f === "number" ? pattern([[f, 0.8]], power) : pattern(typeof f === "string" ? FEELS[f] : f, power)); return; }
  // iPhones have no vibration on the web, but flipping a native switch gives one real tap.
  if (!taptic) { taptic = document.createElement("label"); taptic.style.display = "none"; taptic.innerHTML = '<input type="checkbox" switch>'; taptic.setAttribute("aria-hidden", "true"); document.head.append(taptic); }
  taptic.click();
}
export const canBuzz = () => typeof navigator !== "undefined" && ("vibrate" in navigator || !!shell());

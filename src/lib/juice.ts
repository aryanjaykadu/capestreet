import { FEELS, feel, fromList, setHaptics, weight, type Feel, type Touch } from "./haptics";
import { setKit, setLevels, sound, type Kit, type Sound } from "./sound";
export type { Kit, Sound } from "./sound";
export { startMusic, stopMusic, warmUp } from "./sound";

/** One place for sound, haptics and confetti. */
let calm = false;
export function setJuice(o: { volume: number; music?: number; haptics: boolean; buzz?: number; calm: boolean; kit?: Kit }) { calm = o.calm; setKit(o.kit ?? "toybox"); setLevels(o.volume, o.music ?? 0); setHaptics(o.haptics, o.buzz ?? 0.8); }
export const isCalm = () => calm || (typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);

/* A tap often asks for several things at once: the button's own click, then whatever the button does.
 * Only the most important sound and the most important feel are played, so every moment is one clear thing. */
const SMALL: Sound[] = ["tick", "tap", "key", "nav", "close", "open", "whoosh", "flip", "drop", "pop", "squeak", "off", "on", "go"];
const rank = (s: Sound) => { const i = SMALL.indexOf(s); return i < 0 ? 100 : i; };
let heard: { name: Sound; step: number } | null = null, felt: { f: Feel | number | Touch[]; w: number } | null = null, due = false;
const flush = () => { due = false; const h = heard, f = felt; heard = null; felt = null; if (h) sound(h.name, h.step); const own = h ? FEELS[h.name] : null; if (f && (!own || f.w > weight(own))) feel(f.f); else if (own) feel(own); };
let asked = 0;
/** True when something has just made a sound or a buzz, so a plain tap isn't needed. */
export const spoken = () => performance.now() - asked < 80;
const soon = () => { asked = performance.now(); if (!due) { due = true; queueMicrotask(flush); } };
/** Plays a sound with its own feel. `step` raises the pitch, for streaks. */
export function play(name: Sound, step = 0) { if (!heard || rank(name) >= rank(heard.name)) heard = { name, step }; soon(); }
/** A haptic by name, a short buzz in milliseconds, or a list of on and off times. */
export const buzz = (f: Feel | number | number[] = 8) => { const x = Array.isArray(f) ? fromList(f) : f, w = weight(x); if (!felt || w >= felt.w) felt = { f: x, w }; soon(); };

const COLORS = ["#D6246E", "#2F62D9", "#F0AE1B", "#0B7A8A", "#22834E", "#E0561F"];
export function confetti(power = 1) {
  if (isCalm()) return;
  const c = document.createElement("canvas");
  c.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:4000";
  c.width = innerWidth; c.height = innerHeight;
  document.body.append(c);
  const g = c.getContext("2d")!;
  const bits = Array.from({ length: Math.round(110 * power) }, (_, i) => ({
    x: innerWidth * (i % 2 ? 0.08 : 0.92), y: innerHeight * 0.72,
    vx: (i % 2 ? 1 : -1) * (3 + Math.random() * 11), vy: -9 - Math.random() * 13,
    r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35, s: 6 + Math.random() * 8,
    color: COLORS[i % COLORS.length], candle: i % 3 === 0,
  }));
  const start = performance.now();
  let prev = start;
  const frame = (now: number) => {
    const dt = Math.min(2.5, (now - prev) / 16.7); prev = now;
    g.clearRect(0, 0, c.width, c.height);
    for (const b of bits) {
      b.vy += 0.42 * dt; b.vx *= 0.988 ** dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
      g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.color;
      if (b.candle) { g.fillRect(-1, -b.s, 2, b.s * 2); g.beginPath(); g.roundRect(-b.s * 0.35, -b.s * 0.55, b.s * 0.7, b.s * 1.1, 2); g.fill(); }
      else { g.beginPath(); g.roundRect(-b.s / 2, -b.s / 4, b.s, b.s / 2, 2); g.fill(); }
      g.restore();
    }
    if (now - start < 2800) requestAnimationFrame(frame); else c.remove();
  };
  requestAnimationFrame(frame);
}

import { feel, setHaptics, type Feel } from "./haptics";
import { setLevels, sound, type Sound } from "./sound";
export type { Sound } from "./sound";
export { startMusic, stopMusic } from "./sound";

/** One place for sound, haptics and confetti. */
let calm = false;
export function setJuice(o: { volume: number; music?: number; haptics: boolean; buzz?: number; calm: boolean }) { calm = o.calm; setLevels(o.volume, o.music ?? 0); setHaptics(o.haptics, o.buzz ?? 0.8); }
export const isCalm = () => calm || (typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);
/** What each sound feels like in the hand. */
const FEEL: Partial<Record<Sound, Feel>> = { tap: "tap", tick: "tick", on: "on", off: "off", open: "tick", close: "tick", right: "right", wrong: "wrong", coin: "coin", drop: "tick", win: "win", level: "level", bell: "select", growl: "growl", whoosh: "tap", pop: "pop", slam: "slam", slice: "pop", pow: "slam", charge: "rise", burst: "slam", star: "press", squeak: "select" };
export function play(name: Sound) { const f = FEEL[name]; if (f) feel(f); sound(name); }
/** A haptic by name, or a short buzz in milliseconds. */
export const buzz = (f: Feel | number | number[] = 8) => feel(Array.isArray(f) ? "pop" : f);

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

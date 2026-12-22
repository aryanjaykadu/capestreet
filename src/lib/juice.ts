/** Sound, haptics and confetti. All synthesised, no asset downloads. */
let ctx: AudioContext | null = null;
let volume = 0.6;
let haptics = true;
let calm = false;
export function setJuice(o: { volume: number; haptics: boolean; calm: boolean }) { volume = o.volume; haptics = o.haptics; calm = o.calm; }
export const isCalm = () => calm || matchMedia("(prefers-reduced-motion: reduce)").matches;

function tone(freq: number, at: number, len: number, type: OscillatorType = "sine", gain = 0.2, slideTo?: number) {
  if (!ctx) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain * volume), t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + len + 0.02);
}

const SOUNDS = {
  tap: () => tone(520, 0, 0.05, "triangle", 0.1),
  tick: () => tone(880, 0, 0.025, "sine", 0.05),
  right: () => { tone(660, 0, 0.12, "triangle", 0.2); tone(990, 0.08, 0.2, "triangle", 0.2); },
  wrong: () => { tone(220, 0, 0.18, "sawtooth", 0.08, 150); tone(165, 0.1, 0.24, "triangle", 0.15, 110); },
  coin: () => { tone(988, 0, 0.07, "square", 0.06); tone(1319, 0.07, 0.24, "square", 0.06); },
  squeak: () => { tone(1300, 0, 0.08, "sine", 0.12, 1900); tone(1700, 0.09, 0.09, "sine", 0.1, 1200); },
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.3, "triangle", 0.16)),
  level: () => [392, 523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.34, "triangle", 0.18)),
  bell: () => [0, 0.22, 0.44].forEach((d) => { tone(1568, d, 0.5, "sine", 0.12); tone(2350, d, 0.35, "sine", 0.05); }),
  whoosh: () => { tone(240, 0, 0.16, "sine", 0.09, 760); tone(480, 0.03, 0.14, "triangle", 0.04, 1100); },
  pow: () => { tone(150, 0, 0.16, "square", 0.09, 60); tone(700, 0, 0.07, "triangle", 0.14, 1500); tone(1180, 0.06, 0.16, "triangle", 0.1); },
  growl: () => { tone(90, 0, 0.4, "sawtooth", 0.12, 60); tone(130, 0.05, 0.3, "square", 0.04, 70); },
};
export type Sound = keyof typeof SOUNDS;
/** What each sound feels like in the hand. */
const FEEL: Partial<Record<Sound, number | number[]>> = { tap: 9, tick: 5, right: [14, 40, 22], wrong: [42, 45, 42], coin: [8, 24, 8, 24, 14], win: [22, 46, 22, 46, 22, 46, 64], level: [16, 30, 16, 30, 16, 30, 16, 30, 90], bell: [30, 90, 30], growl: [70, 30, 70], whoosh: 12, pow: [10, 18, 46] };
export function play(name: Sound) {
  if (FEEL[name]) buzz(FEEL[name]);
  if (volume <= 0) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    SOUNDS[name]();
  } catch { /* no audio device */ }
}
let taptic: HTMLLabelElement | null = null;
/** Android vibrates through the Vibration API. iPhones have none, but toggling a native switch gives a real taptic tick. */
export function buzz(pattern: number | number[] = 8) {
  if (!haptics || navigator.userActivation?.hasBeenActive === false) return;
  if ("vibrate" in navigator) { navigator.vibrate(pattern); return; }
  if (!taptic) { taptic = document.createElement("label"); taptic.style.display = "none"; taptic.innerHTML = '<input type="checkbox" switch>'; taptic.setAttribute("aria-hidden", "true"); document.head.append(taptic); }
  taptic.click();
}

const COLORS = ["#E58FAE", "#6B9BD1", "#B5527F", "#E0B04C", "#62B597", "#9A86CF"];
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

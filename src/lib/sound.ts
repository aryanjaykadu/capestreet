/** The sound engine. Everything is synthesised, so there is nothing to download and it works offline. */
let ctx: AudioContext | null = null, fx: GainNode, band: GainNode, room: GainNode, noise: AudioBuffer;
let volume = 0.6, music = 0.3;
const smooth = (g: GainNode, v: number) => { if (ctx) g.gain.setTargetAtTime(v, ctx.currentTime, 0.05); };
export function setLevels(effects: number, tune: number) { volume = effects; music = tune; if (ctx) { smooth(fx, effects); smooth(band, tune * 0.5); } if (!tune) stopMusic(); }

/** One shared output: a soft limiter, plus a small synthetic room so sounds don't feel dry. */
function boot() {
  if (ctx) return ctx;
  ctx = new AudioContext();
  const out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.connect(ctx.destination);
  fx = ctx.createGain(); fx.gain.value = volume; fx.connect(out);
  band = ctx.createGain(); band.gain.value = music * 0.5; band.connect(out);
  const n = ctx.sampleRate; noise = ctx.createBuffer(1, n, n); const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const len = Math.floor(n * 0.9), ir = ctx.createBuffer(2, len, n); for (const c of [0, 1]) { const x = ir.getChannelData(c); for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
  const rev = ctx.createConvolver(); rev.buffer = ir; room = ctx.createGain(); room.gain.value = 0.16; room.connect(rev); rev.connect(fx);
  return ctx;
}
type Wave = OscillatorType;
interface Note { at?: number; len?: number; type?: Wave; gain?: number; to?: number; wet?: boolean; attack?: number; bus?: GainNode; when?: number; cut?: number; }
function tone(freq: number, o: Note = {}) {
  const c = ctx!, t = (o.when ?? c.currentTime) + (o.at ?? 0), len = o.len ?? 0.15, osc = c.createOscillator(), g = c.createGain();
  osc.type = o.type ?? "sine"; osc.frequency.setValueAtTime(freq, t); if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.gain ?? 0.2), t + (o.attack ?? 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  let last: AudioNode = osc; if (o.cut) { const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.cut; osc.connect(f); last = f; }
  last.connect(g); g.connect(o.bus ?? fx); if (o.wet !== false && !o.bus) g.connect(room);
  osc.start(t); osc.stop(t + len + 0.03);
}
function hiss(o: { at?: number; len?: number; gain?: number; from?: number; to?: number; q?: number; kind?: BiquadFilterType; bus?: GainNode; when?: number } = {}) {
  const c = ctx!, t = (o.when ?? c.currentTime) + (o.at ?? 0), len = o.len ?? 0.1, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noise; f.type = o.kind ?? "bandpass"; f.Q.value = o.q ?? 1; f.frequency.setValueAtTime(o.from ?? 2000, t); f.frequency.exponentialRampToValueAtTime(o.to ?? o.from ?? 2000, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.gain ?? 0.1, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f); f.connect(g); g.connect(o.bus ?? fx); s.start(t, Math.random() * 0.4); s.stop(t + len + 0.02);
}
/** A struck bar, like a marimba: a warm body with a bright tap on top. */
const bar = (f: number, at = 0, gain = 0.2, len = 0.34) => { tone(f, { at, len, gain }); tone(f * 4, { at, len: len * 0.25, gain: gain * 0.28 }); hiss({ at, len: 0.012, gain: gain * 0.25, from: 4200 }); };
const thump = (at = 0, gain = 0.4, f = 150) => tone(f, { at, len: 0.18, gain, to: 42, wet: false });
let climb = 0, climbAt = 0;
/** Coins that land close together climb a scale. */
const step = () => { const now = performance.now(); climb = now - climbAt < 420 ? Math.min(14, climb + 1) : 0; climbAt = now; return climb; };
const SCALE = [0, 2, 4, 7, 9];
const up = (root: number, i: number) => root * 2 ** ((SCALE[i % 5] + 12 * Math.floor(i / 5)) / 12);

export const SOUNDS = {
  tap: () => { tone(620, { len: 0.045, gain: 0.12, to: 420, wet: false }); hiss({ len: 0.018, gain: 0.05, from: 3000 }); },
  tick: () => { tone(1500, { len: 0.016, gain: 0.05, type: "triangle", wet: false }); hiss({ len: 0.008, gain: 0.04, from: 6000 }); },
  on: () => { tone(520, { len: 0.06, gain: 0.12 }); tone(780, { at: 0.05, len: 0.09, gain: 0.13 }); },
  off: () => { tone(700, { len: 0.06, gain: 0.11 }); tone(470, { at: 0.05, len: 0.09, gain: 0.12 }); },
  open: () => { hiss({ len: 0.16, gain: 0.05, from: 500, to: 2600, q: 0.7 }); tone(330, { len: 0.14, gain: 0.08, to: 560 }); },
  close: () => { hiss({ len: 0.13, gain: 0.045, from: 2200, to: 420, q: 0.7 }); tone(520, { len: 0.12, gain: 0.07, to: 300 }); },
  right: () => { bar(659); bar(988, 0.085, 0.24, 0.42); },
  wrong: () => { tone(233, { len: 0.2, gain: 0.16, type: "triangle", to: 175 }); tone(185, { at: 0.12, len: 0.3, gain: 0.18, type: "triangle", to: 123, cut: 900 }); thump(0, 0.2, 110); },
  coin: () => { const i = step(), f = up(988, i); tone(f, { len: 0.07, gain: 0.09, type: "square", cut: 5200 }); tone(f * 1.335, { at: 0.055, len: 0.26, gain: 0.09, type: "square", cut: 5200 }); },
  drop: () => { const i = step(); bar(up(660, i), 0, 0.12, 0.2); },
  squeak: () => { tone(1300, { len: 0.08, gain: 0.12, to: 1900 }); tone(1700, { at: 0.09, len: 0.09, gain: 0.1, to: 1200 }); },
  whoosh: () => hiss({ len: 0.26, gain: 0.1, from: 380, to: 3200, q: 0.8 }),
  pop: () => { tone(300, { len: 0.07, gain: 0.24, to: 900 }); hiss({ len: 0.02, gain: 0.08, from: 2600 }); },
  slam: () => { thump(0, 0.55, 190); hiss({ len: 0.2, gain: 0.16, from: 900, to: 160, kind: "lowpass" }); },
  slice: () => { hiss({ len: 0.11, gain: 0.16, from: 7000, to: 1800, q: 1.6 }); tone(1900, { len: 0.07, gain: 0.05, to: 700 }); },
  pow: () => { thump(0, 0.36, 170); bar(784, 0.02, 0.2); bar(1175, 0.09, 0.22); bar(1568, 0.16, 0.2, 0.5); },
  charge: () => { tone(180, { len: 0.5, gain: 0.12, type: "sawtooth", to: 720, cut: 1400 }); },
  burst: () => { hiss({ len: 0.4, gain: 0.26, from: 3200, to: 180, kind: "lowpass" }); thump(0, 0.5, 130); },
  growl: () => { tone(92, { len: 0.45, gain: 0.26, type: "sawtooth", to: 58, cut: 620 }); tone(138, { at: 0.04, len: 0.36, gain: 0.12, type: "square", to: 74, cut: 500 }); },
  bell: () => [0, 0.24, 0.48].forEach((at) => { tone(1568, { at, len: 0.7, gain: 0.13 }); tone(2350, { at, len: 0.45, gain: 0.06 }); tone(4180, { at, len: 0.2, gain: 0.03 }); }),
  win: () => { [523, 659, 784, 1047].forEach((f, i) => bar(f, i * 0.085, 0.2)); [1047, 1319, 1568].forEach((f) => tone(f, { at: 0.36, len: 0.9, gain: 0.09, type: "triangle" })); hiss({ at: 0.34, len: 0.5, gain: 0.05, from: 7000 }); },
  level: () => { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => bar(f, i * 0.075, 0.2)); thump(0.46, 0.4); [523, 784, 1047, 1319, 1568].forEach((f) => tone(f, { at: 0.46, len: 1.3, gain: 0.075, type: "triangle", attack: 0.02 })); hiss({ at: 0.46, len: 0.9, gain: 0.07, from: 8000 }); },
  star: () => { const i = step(); bar(up(784, i * 2), 0, 0.22, 0.5); tone(up(1568, i * 2), { len: 0.5, gain: 0.05, type: "triangle" }); },
};
export type Sound = keyof typeof SOUNDS;
export function sound(name: Sound) {
  if (volume <= 0) return;
  try { const c = boot(); if (c.state === "suspended") void c.resume(); SOUNDS[name](); } catch { /* no audio device */ }
}

/* ---- Music ---- a small band that plays for ever without repeating exactly */
export type Mood = "street" | "play" | "boss";
const MOODS: Record<Mood, { bpm: number; chords: number[][]; swing: number; lead: Wave }> = {
  street: { bpm: 84, swing: 0.16, lead: "triangle", chords: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]] },
  play: { bpm: 112, swing: 0.08, lead: "square", chords: [[0, 4, 7, 9], [5, 9, 12, 14], [9, 12, 16, 19], [7, 11, 14, 16]] },
  boss: { bpm: 128, swing: 0, lead: "sawtooth", chords: [[-3, 0, 4, 7], [-7, -3, 0, 5], [-5, -1, 2, 7], [-4, -1, 3, 8]] },
};
const hz = (semi: number) => 220 * 2 ** (semi / 12);
let tune: { mood: Mood; timer: number; from: number; n: number } | null = null;
export const beatLength = (m: Mood) => 60 / MOODS[m].bpm;
/** Seconds since the music's first beat, for games that keep time with it. */
export const musicClock = () => (ctx && tune ? ctx.currentTime - tune.from : null);
export function startMusic(mood: Mood) {
  if (music <= 0 || tune?.mood === mood) return;
  try {
    stopMusic(); const c = boot(); if (c.state === "suspended") void c.resume();
    smooth(band, music * 0.5);
    const m = MOODS[mood], half = 30 / m.bpm; tune = { mood, timer: 0, from: c.currentTime + 0.12, n: 0 };
    const bus = band;
    const play = (n: number, when: number) => {
      const s = n % 8, chord = m.chords[Math.floor(n / 8) % 4], loud = Math.floor(n / 32) % 2;
      if (s === 0) { chord.forEach((k) => tone(hz(k), { when, bus, len: half * 8.4, gain: 0.055, type: "triangle", attack: 0.16, cut: 1300 })); }
      if (s === 0 || s === 3 || (s === 6 && loud)) tone(hz(chord[0] - 24), { when, bus, len: half * 1.7, gain: 0.3, type: "triangle", cut: 520 });
      if (s % 4 === 0) tone(120, { when, bus, len: 0.17, gain: 0.42, to: 44 });
      if (s % 4 === 2) hiss({ when, bus, len: 0.13, gain: 0.12, from: 1900, q: 0.6 });
      hiss({ when, bus, len: 0.03, gain: s % 2 ? 0.035 : 0.055, from: 8500, kind: "highpass" });
      if (Math.random() < (loud ? 0.62 : 0.34)) tone(hz(chord[Math.floor(Math.random() * 4)] + 12 * (1 + +(Math.random() < 0.25))), { when, bus, len: 0.26, gain: m.lead === "triangle" ? 0.1 : 0.045, type: m.lead, cut: 2600 });
    };
    const pump = () => { if (!tune || !ctx) return; while (tune.from + tune.n * half < ctx.currentTime + 0.25) { const at = tune.from + tune.n * half + (tune.n % 2 ? half * m.swing : 0); if (at > ctx.currentTime - 0.05 && !document.hidden) play(tune.n, Math.max(at, ctx.currentTime)); tune.n++; } };
    pump(); tune.timer = window.setInterval(pump, 90);
  } catch { tune = null; }
}
export function stopMusic() { if (tune) { clearInterval(tune.timer); tune = null; if (ctx) smooth(band, 0.0001); } }

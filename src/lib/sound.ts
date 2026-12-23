import { SR } from "./foley/dsp";
import { NAMES, PLAYERS, RECIPES, render, type Kit, type Player, type Sound } from "./foley/kits";
export { KITS, type Kit, type Sound } from "./foley/kits";

/** The sound engine. The effects are recorded on the device the first time it's idle, so there's nothing to download and they work offline. */
let ctx: AudioContext | null = null, fx: GainNode, band: GainNode, duck: GainNode;
let volume = 0.6, music = 0.3, kit: Kit = "toybox";
const smooth = (g: GainNode, v: number, secs = 0.05) => { if (ctx) g.gain.setTargetAtTime(v, ctx.currentTime, secs); };
export function setLevels(effects: number, tune: number) { volume = effects; music = tune; if (ctx) { smooth(fx, loud(effects)); smooth(band, tune * 0.9); } if (!tune) stopMusic(); }
/** Ears hear loudness as a curve, so the middle of the slider should sound like the middle. */
const loud = (v: number) => (v * 1.5) ** 1.5;

/* ---- The recordings ---- */
const shelf = new Map<string, AudioBuffer>();
let studio: Worker | null = null, asked = "";
const waiting = new Map<string, () => void>();
const toBuffer = (L: Float32Array, R: Float32Array) => { const b = new AudioBuffer({ length: L.length, numberOfChannels: 2, sampleRate: SR }); b.copyToChannel(L as Float32Array<ArrayBuffer>, 0); b.copyToChannel(R as Float32Array<ArrayBuffer>, 1); return b; };
function ask(m: { kit?: Kit; band?: boolean }) {
  if (typeof Worker === "undefined") return;
  if (!studio) {
    studio = new Worker(new URL("./foley/studio.worker.ts", import.meta.url), { type: "module" });
    studio.onmessage = (e: MessageEvent<{ kit?: Kit; name?: Sound; take?: number; player?: Player; L: Float32Array; R: Float32Array }>) => {
      const { kit: k, name, take, player, L, R } = e.data; if (k && k !== kit) return; const key = player ? `band:${player}` : `${k}:${name}:${take}`; shelf.set(key, toBuffer(L, R)); waiting.get(key)?.(); waiting.delete(key);
    };
  }
  studio.postMessage(m);
}
export function setKit(k: Kit) { if (k === kit && asked === k) return; if (k !== kit) for (const key of shelf.keys()) if (!key.startsWith("band:")) shelf.delete(key); kit = k; if (ctx || asked) { asked = k; ask({ kit: k }); } }
/** Records everything before it's needed. */
export function warmUp() { if (asked !== kit && typeof AudioBuffer !== "undefined") { asked = kit; ask({ kit }); } }

/** One shared output with a gentle limiter, so a pile of sounds never crackles. */
function boot() {
  if (ctx) return ctx;
  ctx = new AudioContext({ latencyHint: "interactive" });
  const out = ctx.createDynamicsCompressor(); out.threshold.value = -9; out.ratio.value = 8; out.knee.value = 6; out.attack.value = 0.002; out.release.value = 0.14; out.connect(ctx.destination);
  fx = ctx.createGain(); fx.gain.value = loud(volume); fx.connect(out);
  duck = ctx.createGain(); duck.connect(out); band = ctx.createGain(); band.gain.value = music * 0.9; band.connect(duck);
  warmUp(); return ctx;
}
/** Browsers keep audio asleep until someone touches the page, so it's woken on the first touch rather than the first sound. */
export function wakeAudio() { if (volume <= 0 && music <= 0) return; try { const c = boot(); if (c.state !== "running") void c.resume(); } catch { /* no audio device */ } }
if (typeof addEventListener !== "undefined") { for (const e of ["pointerup", "keydown", "touchend"]) addEventListener(e, wakeAudio, { capture: true, passive: true }); document.addEventListener("visibilitychange", () => { if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume()); }); }

function start(b: AudioBuffer, o: { rate?: number; gain?: number; when?: number; bus?: AudioNode; until?: number } = {}) {
  const c = ctx!, s = c.createBufferSource(), g = c.createGain(), t = Math.max(c.currentTime, o.when ?? 0); s.buffer = b; s.playbackRate.value = o.rate ?? 1; g.gain.value = o.gain ?? 1; s.connect(g); g.connect(o.bus ?? fx); s.start(t);
  if (o.until) { g.gain.setTargetAtTime(0.0001, t + o.until, 0.08); s.stop(t + o.until + 0.5); }
  s.onended = () => { s.disconnect(); g.disconnect(); }; return s;
}

/* ---- Effects ---- */
const SCALE = [0, 2, 4, 7, 9], up = (i: number) => 2 ** ((SCALE[i % 5] + 12 * Math.floor(i / 5)) / 12);
const last = new Map<Sound, { at: number; take: number; run: number }>();
/** Sounds that climb a scale when they come quickly one after another. */
const CLIMBS = new Set<Sound>(["coin", "star", "drop"]);
const BIG = new Set<Sound>(["win", "level", "rank", "foe", "slam", "burst", "thunder", "bell", "pow"]);
/** `step` raises the pitch along the scale, for streaks. */
export function sound(name: Sound, step = 0) {
  if (volume <= 0) return;
  try {
    const c = boot(); if (c.state !== "running") void c.resume();
    const now = performance.now(), was = last.get(name), gap = was ? now - was.at : 1e9; if (gap < 28) return;
    const r = RECIPES[name], takes = r.takes ?? 1, take = takes > 1 ? ((was?.take ?? 0) + 1 + Math.floor(Math.random() * (takes - 1))) % takes : 0, run = CLIMBS.has(name) && gap < 460 ? Math.min(12, (was?.run ?? 0) + 1) : 0; last.set(name, { at: now, take, run });
    const key = `${kit}:${name}:${take}`, rate = up(Math.min(12, step + run)) * (takes > 1 ? 1 + (Math.random() - 0.5) * 0.024 : 1);
    // The same sound many times a second gets softer, the way your own footsteps do.
    const go = () => { const b = shelf.get(key); if (!b || !ctx) return; start(b, { rate, gain: (gap < 130 ? 0.62 : 1) * (0.94 + Math.random() * 0.12) }); if (BIG.has(name) && tune) { duck.gain.cancelScheduledValues(ctx.currentTime); duck.gain.setTargetAtTime(0.3, ctx.currentTime, 0.03); duck.gain.setTargetAtTime(1, ctx.currentTime + r.len * 0.6, 0.35); } };
    if (!shelf.has(key)) { if (r.len > 0.35) { warmUp(); waiting.set(key, () => { if (performance.now() - now < 260) go(); }); return; } const b = render(name, kit, take); shelf.set(key, toBuffer(b.L, b.R)); }
    go();
  } catch { /* no audio device */ }
}
export const SOUNDS = NAMES;

/* ---- Music ---- a small band. It has tunes it comes back to, but never plays the same minute twice */
export type Mood = "street" | "play" | "boss";
interface Style { bpm: number; chords: number[][]; swing: number; lead: Player; pad: Player; }
const MOODS: Record<Mood, Style> = {
  street: { bpm: 84, swing: 0.16, lead: "harp", pad: "keys", chords: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]] },
  play: { bpm: 112, swing: 0.08, lead: "lead", pad: "keys", chords: [[0, 4, 7, 9], [5, 9, 12, 14], [9, 12, 16, 19], [7, 11, 14, 16]] },
  boss: { bpm: 128, swing: 0, lead: "keys", pad: "horns", chords: [[-3, 0, 4, 7], [-7, -3, 0, 5], [-5, -1, 2, 7], [-4, -1, 3, 8]] },
};
const hz = (semi: number) => 220 * 2 ** (semi / 12);
let tune: { mood: Mood; timer: number; from: number; n: number; riff: (number | null)[] } | null = null;
export const beatLength = (m: Mood) => 60 / MOODS[m].bpm;
/** Seconds since the music's first beat, for games that keep time with it. */
export const musicClock = () => (ctx && tune ? ctx.currentTime - tune.from : null);
/** Two bars of melody: which chord note falls on each half beat, or a rest. */
const riff = () => Array.from({ length: 16 }, (_, i) => (Math.random() < (i % 4 === 0 ? 0.85 : i % 2 ? 0.28 : 0.55) ? Math.floor(Math.random() * 5) : null));
export function startMusic(mood: Mood) {
  if (music <= 0 || tune?.mood === mood) return;
  try {
    stopMusic(); const c = boot(); if (c.state !== "running") void c.resume(); if (!shelf.has("band:hat")) ask({ band: true });
    smooth(band, music * 0.9, 0.2);
    const m = MOODS[mood], half = 30 / m.bpm; tune = { mood, timer: 0, from: c.currentTime + 0.12, n: 0, riff: riff() };
    const hit = (p: Player, when: number, gain: number, f = 0, until?: number) => { const b = shelf.get(`band:${p}`); if (b) start(b, { when, gain, rate: f ? f / PLAYERS[p].base : 1, bus: band, until }); };
    const play = (n: number, when: number) => {
      const t = tune!, s = n % 8, bar = Math.floor(n / 8), chord = m.chords[bar % 4], part = Math.floor(bar / 8) % 4, human = () => 0.86 + Math.random() * 0.28;
      if (n && n % 64 === 0) t.riff = Math.random() < 0.6 ? riff() : t.riff.map((x) => (x !== null && Math.random() < 0.3 ? (x + 1) % 5 : x));
      if (s === 0) chord.forEach((k, i) => hit(m.pad, when + i * 0.014, 0.27 * human(), hz(k), half * 7.4)); else if (s === 5 && part % 2 && mood !== "boss") chord.slice(1).forEach((k) => hit(m.pad, when, 0.15 * human(), hz(k), half * 2));
      if (s === 0 || s === 3 || (s === 6 && part % 2)) hit("bass", when, 0.62 * human(), hz(chord[0] - 24 + (s === 6 ? 7 : 0)), half * 1.8);
      if (part || bar > 1) { if (s === 0 || (s === 5 && part > 1)) hit(mood === "boss" ? "drum" : "kick", when, 0.75 * human()); if (s === 4) hit("brush", when, 0.9 * human()); hit("hat", when, (s % 2 ? 0.5 : 0.85) * human()); }
      const note = t.riff[n % 16]; if (note !== null && (part !== 0 || bar > 3)) hit(m.lead, when, (s % 4 ? 0.36 : 0.5) * human(), hz(chord[note % 4] + (note > 3 ? 24 : 12)));
    };
    const pump = () => { if (!tune || !ctx) return; while (tune.from + tune.n * half < ctx.currentTime + 0.3) { const at = tune.from + tune.n * half + (tune.n % 2 ? half * m.swing : 0); if (at > ctx.currentTime - 0.05 && !document.hidden) play(tune.n, Math.max(at, ctx.currentTime)); tune.n++; } };
    pump(); tune.timer = window.setInterval(pump, 110);
  } catch { tune = null; }
}
export function stopMusic() { if (tune) { clearInterval(tune.timer); tune = null; if (ctx) smooth(band, 0.0001, 0.12); } }

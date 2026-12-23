/** A small sound studio. Things are modelled the way they really make noise: bars and bells ring at their own set of
 *  frequencies, strings are plucked, drums drop in pitch, air is filtered noise. Everything is written into a stereo tape. */
export const SR = 44100;
const TAU = Math.PI * 2;

/** Repeatable randomness, so a sound renders the same way every time. */
export function dice(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export type Dice = () => number;

export interface Tape { L: Float32Array; R: Float32Array; rnd: Dice; }
export const tape = (seconds: number, seed = 1): Tape => { const n = Math.ceil(seconds * SR); return { L: new Float32Array(n), R: new Float32Array(n), rnd: dice(seed) }; };
/** Equal-power panning, -1 is left and 1 is right. */
const sides = (pan: number): [number, number] => { const a = ((Math.max(-1, Math.min(1, pan)) + 1) * Math.PI) / 4; return [Math.cos(a), Math.sin(a)]; };

/** [frequency ratio, loudness, seconds to fade away] */
export type Mode = [ratio: number, gain: number, fade: number];
/** What different things ring like when you hit them. */
export const MATERIAL = {
  /** A rosewood bar over a tube, tuned so its second tone is two octaves up. */
  marimba: [[1, 1, 0.62], [3.98, 0.24, 0.13], [9.4, 0.07, 0.05]],
  /** A short wooden block. */
  wood: [[1, 1, 0.05], [1.51, 0.55, 0.035], [2.34, 0.32, 0.022], [3.9, 0.16, 0.012]],
  /** A thin steel bar with a soft mallet. */
  vibes: [[1, 1, 1.5], [3.99, 0.22, 0.55], [10.2, 0.05, 0.16]],
  /** Small steel bars, played high. */
  celesta: [[1, 1, 0.9], [2.76, 0.18, 0.4], [5.4, 0.1, 0.2], [8.93, 0.04, 0.1]],
  /** The rim of a glass. */
  glass: [[1, 1, 0.75], [2.32, 0.42, 0.42], [4.25, 0.2, 0.22], [6.63, 0.09, 0.12]],
  /** Two faces of a coin that never quite agree, which is why it shimmers. */
  coin: [[1, 0.8, 0.34], [1.006, 0.6, 0.3], [1.52, 0.7, 0.26], [2.03, 0.42, 0.2], [2.47, 0.3, 0.16], [3.11, 0.14, 0.1]],
  /** A counter bell. */
  ding: [[1, 1, 1.3], [1.003, 0.6, 1.1], [2.41, 0.34, 0.7], [3.9, 0.16, 0.4], [5.7, 0.07, 0.2]],
  /** A cast bell: a hum an octave below, and a minor third that gives it its voice. */
  bell: [[0.5, 0.42, 2.4], [1, 1, 1.9], [1.004, 0.4, 1.7], [1.19, 0.52, 1.4], [1.5, 0.34, 1.1], [2, 0.5, 0.95], [2.74, 0.2, 0.6], [3.76, 0.12, 0.4], [4.9, 0.06, 0.26]],
  /** A blade. */
  blade: [[1, 0.6, 0.24], [1.47, 0.8, 0.22], [2.09, 0.55, 0.17], [2.61, 0.4, 0.13], [3.3, 0.2, 0.09]],
} satisfies Record<string, Mode[]>;
export type Material = keyof typeof MATERIAL;

export interface Strike { gain?: number; pan?: number; /** 0 is a finger, 1 is steel. Harder mallets wake up the higher tones. */ hard?: number; /** Rings longer above 1, damped below it. */ ring?: number; /** How far apart the tones sit from left to right. */ wide?: number; /** Slides the pitch, 1 is none. */ bend?: number; }
/** Hits something. Each tone is a decaying sine that starts from silence, so there's never a click. */
export function strike(t: Tape, at: number, f: number, what: Material | Mode[], o: Strike = {}) {
  const modes = typeof what === "string" ? MATERIAL[what] : what, hard = o.hard ?? 0.5, reach = 1400 * 2 ** (hard * 4), start = Math.round(at * SR);
  modes.forEach(([r, g, fade], k) => {
    const hz = f * r; if (hz > SR * 0.42) return;
    const loud = (g * (o.gain ?? 0.5)) / (1 + (hz / reach) ** 2), T = Math.max(0.006, fade * (o.ring ?? 1) * Math.min(1.7, (440 / f) ** 0.35)), n = Math.min(t.L.length - start, Math.ceil(T * SR * 1.15)), [pl, pr] = sides((o.pan ?? 0) + (o.wide ?? 0.25) * (k % 2 ? 1 : -1) * Math.min(1, k * 0.5));
    const a = Math.exp(-6.91 / (T * SR)); let env = loud, ph = 0, w = (TAU * hz) / SR; const slide = o.bend ? o.bend ** (1 / Math.max(1, n)) : 1;
    for (let i = 0; i < n; i++) { const v = Math.sin(ph) * env; ph += w; w *= slide; env *= a; if (start + i < 0) continue; t.L[start + i] += v * pl; t.R[start + i] += v * pr; }
  });
}

/** Filter used everywhere below: stable while its frequency moves. */
class Svf { a = 0; b = 0; low = 0; band = 0; high = 0; run(x: number, hz: number, q: number) { const g = Math.tan((Math.PI * Math.min(hz, SR * 0.45)) / SR), k = 1 / q, d = 1 / (1 + g * (g + k)), v3 = x - this.b, v1 = d * (this.a + g * v3), v2 = this.b + g * v1; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; this.low = v2; this.band = v1; this.high = x - k * v1 - v2; } }
/** Noise with less hiss on top, closer to real air. */
const pink = (rnd: Dice) => { let a = 0, b = 0, c = 0; return () => { const w = rnd() * 2 - 1; a = 0.99765 * a + w * 0.099; b = 0.963 * b + w * 0.2965; c = 0.57 * c + w * 1.0527; return (a + b + c + w * 0.1848) * 0.22; }; };

export interface Air { gain?: number; /** Frequency at the start, the middle and the end. */ from?: number; mid?: number; to?: number; q?: number; kind?: "low" | "band" | "high"; /** Where the loudest moment falls, 0 to 1. */ peak?: number; pan?: number; panTo?: number; white?: boolean; /** Higher fades faster. */ curve?: number; }
/** Moving air: whooshes, breath, cymbals, paper. */
export function air(t: Tape, at: number, len: number, o: Air = {}) {
  const start = Math.round(at * SR), n = Math.min(t.L.length - start, Math.round(len * SR)), f = [new Svf(), new Svf()], src = o.white ? [() => t.rnd() * 2 - 1, () => t.rnd() * 2 - 1] : [pink(t.rnd), pink(t.rnd)];
  const from = o.from ?? 1500, to = o.to ?? from, mid = o.mid ?? Math.sqrt(from * to), peak = Math.max(0.002, o.peak ?? 0.02), kind = o.kind ?? "band", q = o.q ?? 0.9, curve = o.curve ?? 2.2, gain = (o.gain ?? 0.3) * 2.2;
  for (let i = 0; i < n; i++) {
    const u = i / n, hz = u < 0.5 ? from * (mid / from) ** (u * 2) : mid * (to / mid) ** (u * 2 - 1), e = u < peak ? Math.sin((u / peak) * Math.PI * 0.5) ** 2 : (1 - (u - peak) / (1 - peak)) ** curve, [pl, pr] = sides((o.pan ?? 0) + ((o.panTo ?? o.pan ?? 0) - (o.pan ?? 0)) * u);
    f[0].run(src[0](), hz, q); f[1].run(src[1](), hz, q); if (start + i < 0) continue; t.L[start + i] += f[0][kind] * e * gain * pl; t.R[start + i] += f[1][kind] * e * gain * pr;
  }
}

/** A drum or a fall: a low tone that drops in pitch as the skin settles. */
export function thud(t: Tape, at: number, o: { from?: number; to?: number; len?: number; gain?: number; drive?: number; fall?: number; pan?: number; /** The knock on top. Phone speakers can't play the bass, so this is the part they do play. */ knock?: number; } = {}) {
  if (o.knock !== 0) strike(t, at, 560 + (o.from ?? 150) * 0.9, "wood", { gain: (o.gain ?? 0.6) * (o.knock ?? 0.62), ring: 1.1 + (o.len ?? 0.3) * 2.2, hard: 0.42, pan: o.pan });
  const start = Math.round(at * SR), len = o.len ?? 0.3, n = Math.min(t.L.length - start, Math.round(len * SR)), from = o.from ?? 150, to = o.to ?? 46, drive = o.drive ?? 1.4, k = 1 / Math.tanh(drive), [pl, pr] = sides(o.pan ?? 0); let ph = 0;
  for (let i = 0; i < n; i++) { const u = i / n, s = i / SR, hz = to + (from - to) * Math.exp(-s / (o.fall ?? 0.03)), e = Math.min(1, i / 40) * Math.exp(-4.2 * u) * (1 - u); ph += (TAU * hz) / SR; const v = Math.tanh(Math.sin(ph) * drive * e) * k * (o.gain ?? 0.6); if (start + i < 0) continue; t.L[start + i] += v * pl; t.R[start + i] += v * pr; }
}

/** A tone whose pitch slides, for bubbles, bloops and squeaks. */
export function slide(t: Tape, at: number, len: number, hz: (u: number) => number, o: { gain?: number; attack?: number; pan?: number; fm?: number; shake?: number; shakeHz?: number; curve?: number } = {}) {
  const start = Math.round(at * SR), n = Math.min(t.L.length - start, Math.round(len * SR)), a = (o.attack ?? 0.004) * SR, [pl, pr] = sides(o.pan ?? 0); let ph = 0;
  for (let i = 0; i < n; i++) { const u = i / n, f = hz(u) * (1 + (o.shake ?? 0) * Math.sin((TAU * (o.shakeHz ?? 30) * i) / SR)); ph += (TAU * f) / SR; const e = Math.min(1, i / a) * (1 - u) ** (o.curve ?? 1.6), v = Math.sin(ph + (o.fm ?? 0) * Math.sin(ph * 2)) * e * (o.gain ?? 0.4); if (start + i < 0) continue; t.L[start + i] += v * pl; t.R[start + i] += v * pr; }
}

/** A plucked string: a burst of noise going round a loop that softens it each time. */
export function pluck(t: Tape, at: number, f: number, o: { gain?: number; len?: number; bright?: number; pan?: number } = {}) {
  const start = Math.round(at * SR), len = o.len ?? 1, n = Math.min(t.L.length - start, Math.round(len * SR)), D = SR / f - 0.5, size = Math.ceil(D) + 2, line = new Float32Array(size), bright = o.bright ?? 0.5, [pl, pr] = sides(o.pan ?? 0), keep = 0.001 ** (1 / (f * len)), whole = Math.floor(D), part = D - whole, first = Math.ceil(D); let low = 0, dc = 0, last = 0;
  for (let i = 0; i < first; i++) { low += (t.rnd() * 2 - 1 - low) * (0.12 + bright * 0.75); line[i] = low; dc += low / first; } for (let i = 0; i < first; i++) line[i] -= dc;
  for (let i = 0; i < n; i++) { const w = first + i, y = line[(w - whole) % size] * (1 - part) + line[(w - whole - 1) % size] * part; line[w % size] = (y + last) * 0.5 * keep; last = y; const v = y * (o.gain ?? 0.4) * Math.min(1, i / 24) * Math.min(1, (n - i) / 400); if (start + i < 0) continue; t.L[start + i] += v * pl; t.R[start + i] += v * pr; }
}

/** Removes the harsh fold-back a plain digital saw or square would have. */
const blep = (ph: number, d: number) => (ph < d ? (ph / d) * 2 - (ph / d) ** 2 - 1 : ph > 1 - d ? ((ph - 1) / d) ** 2 + ((ph - 1) / d) * 2 + 1 : 0);
/** Five slightly different players on every note, with a filter that opens as they push and closes as they let go. */
export function brass(t: Tape, at: number, notes: number[], len: number, o: { gain?: number; attack?: number; open?: number; rest?: number; players?: number; spread?: number } = {}) {
  const start = Math.round(at * SR), n = Math.min(t.L.length - start, Math.round(len * SR)), P = o.players ?? 5, voices = notes.flatMap((f) => Array.from({ length: P }, (_, k) => ({ d: (f * 2 ** (((k - (P - 1) / 2) * 6 + (t.rnd() - 0.5) * 3) / 1200)) / SR, ph: t.rnd(), s: sides(((k / Math.max(1, P - 1)) * 2 - 1) * (o.spread ?? 0.7)) }))), g = (o.gain ?? 0.3) / Math.sqrt(voices.length), f = [new Svf(), new Svf()], open = o.open ?? 4200, rest = o.rest ?? 900, a = (o.attack ?? 0.03) * SR;
  for (let i = 0; i < n; i++) { let l = 0, r = 0; for (const v of voices) { v.ph += v.d; if (v.ph >= 1) v.ph -= 1; const x = 2 * v.ph - 1 - blep(v.ph, v.d); l += x * v.s[0]; r += x * v.s[1]; } const u = i / n, e = Math.min(1, i / a) ** 1.4 * (1 - u) ** 1.5, hz = 260 + (rest + (open - rest) * Math.exp(-u * 3.4)) * Math.min(1, i / (a * 1.4)); f[0].run(l, hz, 0.8); f[1].run(r, hz, 0.8); if (start + i < 0) continue; t.L[start + i] += f[0].low * e * g; t.R[start + i] += f[1].low * e * g; }
}
/** An old games console: a pulse wave with a quick fade. */
export function chip(t: Tape, at: number, f: number, len: number, o: { gain?: number; duty?: number; to?: number; pan?: number; curve?: number } = {}) {
  const start = Math.round(at * SR), n = Math.min(t.L.length - start, Math.round(len * SR)), duty = o.duty ?? 0.25, [pl, pr] = sides(o.pan ?? 0), lp = new Svf(); let ph = 0;
  for (let i = 0; i < n; i++) { const u = i / n, d = (f * ((o.to ?? f) / f) ** u) / SR; ph += d; if (ph >= 1) ph -= 1; let q = ph + 1 - duty; if (q >= 1) q -= 1; const x = (ph < duty ? 1 : -1) + blep(ph, d) - blep(q, d) - (2 * duty - 1); lp.run(x, 6200, 0.7); const v = lp.low * (o.gain ?? 0.2) * Math.min(1, i / 60) * (1 - u) ** (o.curve ?? 1.4); if (start + i < 0) continue; t.L[start + i] += v * pl; t.R[start + i] += v * pr; }
}
/** A throat: a rough buzz through the shape of an open mouth. */
export function throat(t: Tape, at: number, len: number, o: { from?: number; to?: number; gain?: number; mouth?: [number, number, number]; rough?: number } = {}) {
  const start = Math.round(at * SR), n = Math.min(t.L.length - start, Math.round(len * SR)), m = o.mouth ?? [420, 980, 2300], f = m.map(() => new Svf()), from = o.from ?? 82, to = o.to ?? 58, breath = pink(t.rnd); let ph = 0, jit = 0;
  for (let i = 0; i < n; i++) { const u = i / n; if (i % 90 === 0) jit = (t.rnd() - 0.5) * (o.rough ?? 0.22); ph += (from * (to / from) ** u * (1 + jit)) / SR; if (ph >= 1) ph -= 1; const x = (ph < 0.16 ? 1 - ph / 0.16 : 0) * 1.6 - 0.13 + breath() * 0.5, flutter = 0.72 + 0.28 * Math.sin((TAU * 27 * i) / SR); let y = 0; f.forEach((s, k) => { s.run(x, m[k] * (1 + 0.18 * Math.sin(u * 3.1)), 5 - k); y += s.band * [1, 0.6, 0.25][k]; }); const e = Math.sin(Math.min(1, u * 5) * Math.PI * 0.5) * (1 - u) ** 1.1, v = Math.tanh(y * e * flutter * 1.5) * (o.gain ?? 0.5); if (start + i < 0) continue; t.L[start + i] += v; t.R[start + i] += v; }
}
/** Many small bits landing at random, thinning out over time. */
export function scatter(t: Tape, at: number, len: number, count: number, hit: (when: number, k: number) => void) { for (let k = 0; k < count; k++) hit(at + len * t.rnd() ** 1.9, k / count); }

/** A room. Eight echoes that feed back and four that blur them, on each side. */
export function room(t: Tape, o: { mix?: number; size?: number; damp?: number; late?: number } = {}) {
  const mix = o.mix ?? 0.18, size = 0.7 + (o.size ?? 0.4) * 0.28, damp = o.damp ?? 0.35, n = t.L.length, C = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617], A = [556, 441, 341, 225], pre = Math.round((o.late ?? 0.012) * SR), dry = Float32Array.from(t.L, (l, i) => (l + t.R[i]) * 0.5);
  [t.L, t.R].forEach((out, side) => {
    const combs = C.map((c) => ({ b: new Float32Array(c + side * 23), p: 0, s: 0 })), alls = A.map((a) => ({ b: new Float32Array(a + side * 23), p: 0 }));
    for (let i = 0; i < n; i++) { const x = i >= pre ? dry[i - pre] * 0.03 : 0; let y = 0; for (const c of combs) { const v = c.b[c.p]; c.s = v * (1 - damp) + c.s * damp; c.b[c.p] = x + c.s * size; c.p = (c.p + 1) % c.b.length; y += v; } for (const a of alls) { const v = a.b[a.p]; a.b[a.p] = y + v * 0.5; y = v - y; a.p = (a.p + 1) % a.b.length; } out[i] = out[i] * (1 - mix * 0.35) + y * mix * 3; }
  });
}

/** How loud the loudest 50 ms sounds, in decibels. Deep bass counts for less, the way ears hear it. */
export function loudness(t: Pick<Tape, "L" | "R">) { const w = Math.round(SR * 0.05); let best = 0, sum = 0, la = 0, ra = 0; const q = new Float32Array(t.L.length), k = 1 - Math.exp((-TAU * 160) / SR); for (let i = 0; i < t.L.length; i++) { la += (t.L[i] - la) * k; ra += (t.R[i] - ra) * k; q[i] = (t.L[i] - la * 0.75) ** 2 + (t.R[i] - ra * 0.75) ** 2; sum += q[i]; if (i >= w) sum -= q[i - w]; if (sum > best) best = sum; } return 10 * Math.log10(best / w / 2 + 1e-12); }

/** Trims the bottom, sets how loud it should sound, rounds off the peaks and fades the end. */
export function master(t: Tape, level: number): Tape {
  const k = 1 - Math.exp((-TAU * 32) / SR); let a = 0, b = 0; for (let i = 0; i < t.L.length; i++) { a += (t.L[i] - a) * k; b += (t.R[i] - b) * k; t.L[i] -= a; t.R[i] -= b; }
  const g = 10 ** ((level - loudness(t)) / 20), fade = Math.min(t.L.length, Math.round(0.03 * SR));
  for (const c of [t.L, t.R]) for (let i = 0; i < c.length; i++) { const x = c[i] * g, y = Math.abs(x) < 0.6 ? x : Math.sign(x) * (0.6 + 0.36 * Math.tanh((Math.abs(x) - 0.6) / 0.36)); c[i] = y * Math.min(1, (c.length - i) / fade); }
  return t;
}

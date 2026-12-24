import type { Gate, Thing } from "./rules/runner";

/** Everything on the road of Bull run, painted far to near with flat shapes. */
type G = CanvasRenderingContext2D;
export interface Scene {
  z: number; x: number; y: number; t: number; things: Thing[]; /** The first thing not passed yet. */ i: number; got: Set<number>; gates: Gate[]; picks: number[]; k: number; end: number; home: boolean;
  look: { hair: string; cape: string; suit: string }; sky: number; fire: boolean; calm: boolean; /** Seconds of blinking left after a bump. */ hurt: number; /** 0 to 1 as the bull tumbles. */ fall: number; shake: number; bits: Bit[];
}
export interface Bit { x: number; y: number; vx: number; vy: number; life: number; r: number; c: string; }
const INK = "#2B1D30", D = 5, U = 92, FAR = 34;
export const LANES = ["#3E8BFF", "#FFC83D", "#FF6BA6"];
const SKIES = [
  { top: "#45AEFF", low: "#CDEEFF", sun: "#FFF3B0", hill: "#8FC7E8", grass: "#7ACB6A", grass2: "#6CBD5E", road: "#6A6390", kerb: "#F4EFFF" },
  { top: "#FF8A6B", low: "#FFE0B0", sun: "#FFF1C4", hill: "#D98A8F", grass: "#B9B45A", grass2: "#A9A44F", road: "#6E5478", kerb: "#FFEBDD" },
  { top: "#1D1B52", low: "#6A5BC8", sun: "#FFF6DA", hill: "#393585", grass: "#2E6B62", grass2: "#285F58", road: "#3B3568", kerb: "#BDB4F5" },
  { top: "#0E1030", low: "#1F6F86", sun: "#E8F6FF", hill: "#1B3557", grass: "#1D4D4A", grass2: "#194441", road: "#2C2A4D", kerb: "#8FD6E0" },
];
export const horizon = (H: number) => Math.max(H * 0.36, Math.min(168, H * 0.42)), ground = (H: number) => H - 58;
const blob = (g: G, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };
const dot = (g: G, x: number, y: number, rx: number, ry = rx) => { g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, Math.PI * 2); };
const ink = (g: G, fill: string, w: number) => { g.fillStyle = fill; g.fill(); if (w > 0.4) { g.lineWidth = w; g.strokeStyle = INK; g.stroke(); } };

function bear(g: G, x: number, y: number, u: number) {
  const w = u * 0.035;
  dot(g, x, y, u * 0.36, u * 0.07); g.fillStyle = "rgb(20 10 40 / .28)"; g.fill();
  blob(g, x - u * 0.3, y - u * 0.5, u * 0.6, u * 0.5, u * 0.2); ink(g, "#58436C", w);
  for (const s of [-1, 1]) { g.save(); g.translate(x + s * u * 0.31, y - u * 0.42); g.rotate(s * 0.55); blob(g, -u * 0.09, -u * 0.3, u * 0.18, u * 0.36, u * 0.09); ink(g, "#B7868E", w); g.restore(); dot(g, x + s * u * 0.2, y - u * 0.9, u * 0.1); ink(g, "#A77780", w); }
  dot(g, x, y - u * 0.68, u * 0.29, u * 0.27); ink(g, "#B7868E", w); dot(g, x, y - u * 0.59, u * 0.15, u * 0.11); g.fillStyle = "#EAD3D2"; g.fill();
  for (const s of [-1, 1]) { dot(g, x + s * u * 0.11, y - u * 0.74, u * 0.055); g.fillStyle = "#fff"; g.fill(); dot(g, x + s * u * 0.1, y - u * 0.73, u * 0.03); g.fillStyle = INK; g.fill(); g.beginPath(); g.moveTo(x + s * u * 0.19, y - u * 0.86); g.lineTo(x + s * u * 0.06, y - u * 0.81); g.lineWidth = w * 1.2; g.strokeStyle = INK; g.stroke(); }
  dot(g, x, y - u * 0.63, u * 0.05, u * 0.035); g.fillStyle = INK; g.fill(); blob(g, x - u * 0.045, y - u * 0.46, u * 0.09, u * 0.2, u * 0.04); g.fillStyle = "#4996E2"; g.fill();
}
function fee(g: G, x: number, y: number, u: number) {
  const w = u * 0.03; dot(g, x, y, u * 0.44, u * 0.05); g.fillStyle = "rgb(20 10 40 / .25)"; g.fill();
  for (const s of [-1, 1]) { blob(g, x + s * u * 0.36 - u * 0.05, y - u * 0.36, u * 0.1, u * 0.36, u * 0.04); ink(g, "#FFF3E0", w); }
  blob(g, x - u * 0.45, y - u * 0.4, u * 0.9, u * 0.24, u * 0.07); ink(g, "#F0465A", w);
  if (u > 14) { g.fillStyle = "#fff"; g.font = `800 ${u * 0.19}px "Google Sans Flex Variable", system-ui, sans-serif`; g.textAlign = "center"; g.fillText("FEE", x, y - u * 0.215); }
}
function coin(g: G, x: number, y: number, u: number, t: number) { const r = u * 0.13, q = Math.abs(Math.cos(t * 5)) * 0.75 + 0.25; dot(g, x, y, r * q, r); ink(g, "#FFCB3D", u * 0.03); if (u > 26) { blob(g, x - r * 0.12 * q, y - r * 0.45, r * 0.24 * q, r * 0.9, r * 0.1); g.fillStyle = "#C98A00"; g.fill(); } }
function side(g: G, kind: number, x: number, y: number, u: number, night: boolean) {
  const w = u * 0.03;
  if (kind === 0) { blob(g, x - u * 0.06, y - u * 0.5, u * 0.12, u * 0.5, u * 0.03); ink(g, "#8A5A3C", w); dot(g, x, y - u * 0.8, u * 0.4, u * 0.42); ink(g, night ? "#3F8F78" : "#4FBF6B", w); dot(g, x - u * 0.12, y - u * 0.92, u * 0.13); g.fillStyle = "rgb(255 255 255 / .25)"; g.fill(); }
  else if (kind === 1) { blob(g, x - u * 0.035, y - u * 1.3, u * 0.07, u * 1.3, u * 0.03); ink(g, "#4B4470", w); dot(g, x, y - u * 1.32, u * 0.14); ink(g, "#FFE28A", w); if (night) { dot(g, x, y - u * 1.32, u * 0.34); g.fillStyle = "rgb(255 226 138 / .22)"; g.fill(); } }
  else { const c = ["#FF8FB4", "#7C6CF0", "#38B6C9"][kind % 3], h = u * (1 + (kind % 3) * 0.35); blob(g, x - u * 0.45, y - h, u * 0.9, h, u * 0.08); ink(g, c, w); g.fillStyle = night ? "#FFD66B" : "#EAF6FF"; for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) { blob(g, x - u * 0.3 + b * u * 0.34, y - h + u * 0.14 + a * u * 0.28, u * 0.24, u * 0.17, u * 0.03); g.fill(); } }
}
/** The bull from behind, with you on its back. */
function bull(g: G, x: number, y: number, s: Scene, lean: number) {
  const run = s.t * 15, up = s.y > 0.02, bob = up ? 0 : Math.abs(Math.sin(run)) * 4, fur = "#8C4F35", dark = "#6D3A28";
  dot(g, x, y + 2, 32 - s.y * 9, 7 - s.y * 2); g.fillStyle = "rgb(20 10 40 / .3)"; g.fill();
  g.save(); g.translate(x, y - s.y * U - bob); g.rotate(lean + s.fall * 7); if (s.fall) g.scale(1 - s.fall * 0.25, 1 - s.fall * 0.25);
  if (s.fire && !s.calm) for (let k = 0; k < 4; k++) { const f = (s.t * 3 + k / 4) % 1; dot(g, Math.sin(k * 9 + s.t * 9) * 20, 4 + f * 34, 11 * (1 - f)); g.globalAlpha = 1 - f; g.fillStyle = k % 2 ? "#FFC83D" : "#FF7657"; g.fill(); g.globalAlpha = 1; }
  for (const d of [-1, 1]) { const l = up ? -7 : Math.sin(run + (d > 0 ? Math.PI : 0)) * 7; blob(g, d * 17 - 7, -20 + l, 14, 22, 6); ink(g, dark, 3); blob(g, d * 17 - 7, -5 + l, 14, 8, 3); g.fillStyle = INK; g.fill(); }
  for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 13, -62); g.quadraticCurveTo(d * 36, -62, d * 35, -84); g.quadraticCurveTo(d * 26, -72, d * 12, -73); g.closePath(); ink(g, "#FFF1D6", 3); dot(g, d * 25, -56, 9, 5); ink(g, dark, 3); }
  dot(g, 0, -57, 18, 15); ink(g, fur, 3); blob(g, -28, -52, 56, 44, 22); ink(g, fur, 3.4);
  const flap = s.calm ? 0 : Math.sin(s.t * 11) * 5;
  dot(g, 0, -84, 15, 14); ink(g, s.look.hair, 3); blob(g, -13, -74, 26, 24, 9); ink(g, s.look.suit, 3);
  g.beginPath(); g.moveTo(-10, -73); g.lineTo(10, -73); g.quadraticCurveTo(20, -50, 21 + flap, -31); g.quadraticCurveTo(6, -25, 0, -31); g.quadraticCurveTo(-7, -25, -21 + flap, -31); g.quadraticCurveTo(-20, -50, -10, -73); g.closePath(); ink(g, s.look.cape, 3);
  const w = Math.sin(run * 0.5) * 9; g.beginPath(); g.moveTo(0, -26); g.quadraticCurveTo(w, -18, w * 1.3, -6); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); dot(g, w * 1.3, -4, 5, 6); g.fillStyle = INK; g.fill();
  g.restore();
  if (s.fall > 0.5) for (let k = 0; k < 3; k++) { const a = s.t * 5 + (k * Math.PI * 2) / 3; dot(g, x + Math.cos(a) * 30, y - 74 + Math.sin(a) * 8, 5); ink(g, "#FFC83D", 2); }
}

export function paintRoad(g: G, H: number, s: Scene) {
  const hz = horizon(H), gy = ground(H), c = SKIES[s.sky % 4], night = s.sky % 4 > 1, cam = 180 - (s.x - 1) * 16;
  const near = (z: number) => D / (D + z), Y = (z: number, y = 0) => hz + (gy - hz) * near(z) - y * U * near(z), X = (l: number, z: number) => cam + (l - 1) * U * near(z);
  g.save(); if (s.shake > 0 && !s.calm) g.translate(Math.sin(s.t * 90) * 8 * s.shake, Math.cos(s.t * 70) * 6 * s.shake);
  const sky = g.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, c.top); sky.addColorStop(1, c.low); g.fillStyle = sky; g.fillRect(-12, -12, 384, hz + 14);
  dot(g, 288 - (s.x - 1) * 5, hz - 34, 21); g.fillStyle = c.sun; g.fill();
  g.fillStyle = c.hill; for (let i = 0; i < 13; i++) { const h = 12 + ((i * 37) % 5) * 7; blob(g, i * 31 - 14 - (s.x - 1) * 8, hz - h, 27, h + 8, 5); g.fill(); }
  g.fillStyle = c.grass; g.fillRect(-12, hz, 384, H - hz + 12); g.fillStyle = c.grass2;
  for (let z = 6 - (s.z % 6) - 6; z < 42; z += 6) { const a = Y(Math.max(-2.4, z)), b = Y(z + 3); if (a > b) g.fillRect(-12, b, 384, a - b); }
  const strip = (l1: number, l2: number, a: number, b: number, fill: string) => { g.beginPath(); g.moveTo(X(l1, a), Y(a)); g.lineTo(X(l2, a), Y(a)); g.lineTo(X(l2, b), Y(b)); g.lineTo(X(l1, b), Y(b)); g.closePath(); g.fillStyle = fill; g.fill(); };
  strip(-0.68, 2.68, -2.4, 90, c.kerb); strip(-0.58, 2.58, -2.4, 90, c.road);
  for (let z = -(s.z % 4) - 4; z < FAR; z += 4) for (const l of [0.5, 1.5]) if (z + 1.8 > -2.4) strip(l - 0.03, l + 0.03, Math.max(-2.4, z), z + 1.8, "rgb(255 255 255 / .6)");
  const list: { z: number; f: () => void }[] = [];
  for (let j = Math.ceil((s.z - 2) / 3.4); j * 3.4 < s.z + FAR; j++) { const z = j * 3.4 - s.z, d = j % 2 ? 1 : -1, l = 1 + d * (2.35 + ((j * 7) % 3) * 0.3), kind = [0, 1, 2, 0, 3, 0, 1, 4][(((j * 5) % 8) + 8) % 8]; list.push({ z, f: () => side(g, kind, X(l, z), Y(z), U * near(z), night) }); }
  for (let i = Math.max(0, s.i - 14); i < s.things.length; i++) { const t = s.things[i], z = t.z - s.z; if (z > FAR) break; if (z < -2 || s.got.has(i)) continue; const u = U * near(z); list.push({ z, f: () => (t.kind === "bear" ? bear(g, X(t.lane, z), Y(z), u) : t.kind === "fee" ? fee(g, X(t.lane, z), Y(z), u) : coin(g, X(t.lane, z), Y(z, t.y), u, s.t + i * 0.13)) }); }
  s.gates.forEach((q, i) => {
    const z = q.z - s.z; if (z < -1.6 || z > FAR) return; const u = U * near(z), past = i < s.k;
    list.push({ z: z + 0.01, f: () => { for (let l = 0; l < 3; l++) { const x = X(l, z), y = Y(z), good = past && l === q.a, bad = past && !good && l === s.picks[i]; blob(g, x - u * 0.5, y - u * 1.75, u * 0.06, u * 1.75, 2); ink(g, "#fff", u * 0.02); if (l === 2) { blob(g, x + u * 0.44, y - u * 1.75, u * 0.06, u * 1.75, 2); ink(g, "#fff", u * 0.02); } blob(g, x - u * 0.46, y - u * 1.85, u * 0.92, u * 0.5, u * 0.12); ink(g, good ? "#1E9E57" : bad ? "#D8344A" : LANES[l], u * 0.035); if (u > 20) { const text = q.opts[l]; let f = u * 0.3; g.textAlign = "center"; g.font = `760 ${f}px "Google Sans Flex Variable", system-ui, sans-serif`; const w = g.measureText(text).width; if (w > u * 0.82) { f *= (u * 0.82) / w; g.font = `760 ${f}px "Google Sans Flex Variable", system-ui, sans-serif`; } g.fillStyle = good || bad ? "#fff" : INK; g.fillText(text, x, y - u * 1.6 + f * 0.34); } } } });
  });
  const flag = s.end - s.z; if (flag < FAR && flag > -2) list.push({ z: flag, f: () => { const u = U * near(flag), y = Y(flag); for (const l of [-0.5, 2.5]) { blob(g, X(l, flag) - u * 0.05, y - u * 1.7, u * 0.1, u * 1.7, 3); ink(g, "#fff", u * 0.03); } for (let a = 0; a < 12; a++) for (let b = 0; b < 2; b++) { g.fillStyle = (a + b) % 2 ? "#fff" : INK; g.fillRect(X(-0.5 + a / 4, flag), y - u * (1.7 - b * 0.18), u / 4 + 0.5, u * 0.18); } } });
  list.push({ z: 0, f: () => { if (s.hurt > 0 && !s.fall && Math.sin(s.t * 40) > 0.3) g.globalAlpha = 0.35; bull(g, X(s.x, 0), gy, s, 0); g.globalAlpha = 1; } });
  list.sort((a, b) => b.z - a.z).forEach((o) => o.f());
  if (s.fire && !s.calm) { g.lineCap = "round"; for (let i = 0; i < 16; i++) { const a = i * 2.4, f = (s.t * 1.9 + i * 0.37) % 1, r = 120 + f * 220, dx = Math.cos(a), dy = Math.sin(a); g.beginPath(); g.moveTo(180 + dx * r, hz + 60 + dy * r); g.lineTo(180 + dx * (r + 26 + f * 30), hz + 60 + dy * (r + 26 + f * 30)); g.lineWidth = 2 + f * 3; g.strokeStyle = i % 3 ? "rgb(255 255 255 / .55)" : "rgb(255 200 61 / .8)"; g.stroke(); } g.lineCap = "butt"; }
  for (const b of s.bits) { g.globalAlpha = Math.max(0, Math.min(1, b.life * 2.5)); dot(g, b.x, b.y, b.r); g.fillStyle = b.c; g.fill(); } g.globalAlpha = 1;
  g.restore();
}
/** Loose coins, dust and sparks. */
export function spray(bits: Bit[], x: number, y: number, n: number, colours: string[], power = 150) { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.random(), v = power * (0.4 + Math.random() * 0.7); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.5, life: 0.35 + Math.random() * 0.35, r: 2 + Math.random() * 3.5, c: colours[i % colours.length] }); } }
export function drift(bits: Bit[], dt: number) { for (const b of bits) { b.life -= dt; b.vy += 520 * dt; b.x += b.vx * dt; b.y += b.vy * dt; } return bits.filter((b) => b.life > 0); }

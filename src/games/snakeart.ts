import type { Bit } from "./roadart";
import { N, money, type Game, type Trap } from "./rules/snake";

type G = CanvasRenderingContext2D;
const C = 24, INK = "#10231F", FONT = '"Google Sans Flex Variable", system-ui, sans-serif';
export interface Scene { g: Game; /** How far into this step we are, 0 to 1. */ f: number; t: number; /** What's on the board, held back until the head really gets there. */ coin: number; traps: Trap[]; waves: { at: number; big: boolean }[]; bits: Bit[]; shake: number; blink: boolean; calm: boolean; fire: boolean; }
/** The middle of a square, in drawing units. */
export const middle = (at: number) => ({ x: (at % N) * C + C / 2, y: Math.floor(at / N) * C + C / 2 });
const dot = (g: G, x: number, y: number, r: number) => { g.beginPath(); g.ellipse(x, y, Math.max(0.01, r), Math.max(0.01, r), 0, 0, Math.PI * 2); };
const box = (g: G, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
/** Where a piece is between two squares, going over the edge when the way does. */
function between(s: Scene, i: number) { const p = s.g.path, a = p[i], b = p[i + 1] ?? a, near = (d: number) => (Math.abs(d) > 1 ? d - Math.sign(d) * N : d); return { x: (b % N) + near((a % N) - (b % N)) * s.f, y: Math.floor(b / N) + near(Math.floor(a / N) - Math.floor(b / N)) * s.f }; }

export function paintBoard(g: G, s: Scene) {
  const W = N * C, G0 = s.g, walls = G0.rule.walls, lap = G0.over ? 1 : ((G0.steps % G0.rule.lap) + s.f) / G0.rule.lap;
  g.save(); if (s.shake > 0 && !s.calm) g.translate(Math.sin(s.t * 90) * 7 * s.shake, Math.cos(s.t * 70) * 5 * s.shake);
  g.fillStyle = "#12473F"; g.fillRect(-10, -10, W + 20, W + 20); g.fillStyle = "#16524A"; for (let y = 0; y < N; y++) for (let x = y % 2; x < N; x += 2) g.fillRect(x * C, y * C, C, C);
  // The clock is part of the garden: its light sweeps round once a lap.
  const end = -Math.PI / 2 + lap * Math.PI * 2; g.beginPath(); g.moveTo(W / 2, W / 2); g.arc(W / 2, W / 2, 158, -Math.PI / 2, end); g.closePath(); g.fillStyle = "rgb(255 226 138 / .13)"; g.fill(); g.beginPath(); g.moveTo(W / 2, W / 2); g.lineTo(W / 2 + Math.cos(end) * 158, W / 2 + Math.sin(end) * 158); g.lineWidth = 4; g.lineCap = "round"; g.strokeStyle = "rgb(255 226 138 / .5)"; g.stroke(); g.lineCap = "butt";
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; dot(g, W / 2 + Math.cos(a) * 158, W / 2 + Math.sin(a) * 158, i % 3 ? 2 : 4); g.fillStyle = "rgb(255 226 138 / .4)"; g.fill(); }
  g.textAlign = "center";
  for (const t of s.traps) { const { x, y } = middle(t.at), r = t.owed ? 13.5 : 11.5; box(g, x - r, y - r, r * 2, r * 2, 6); g.fillStyle = t.owed ? "#8A55E8" : "#EE4359"; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); g.fillStyle = "#fff"; const text = t.owed ? `$${Math.round(t.owed)}` : "Fee"; g.font = `800 ${text.length > 3 ? 9.5 : 11}px ${FONT}`; g.fillText(text, x, y + 3.8); }
  if (s.coin >= 0) { const { x, y } = middle(s.coin), k = s.calm ? 1 : 1 + Math.sin(s.t * 6) * 0.08; dot(g, x, y, 10 * k); g.fillStyle = "#FFCB3D"; g.fill(); g.lineWidth = 2.4; g.strokeStyle = INK; g.stroke(); g.fillStyle = "#8A5A00"; g.font = `800 13px ${FONT}`; g.fillText("$", x, y + 4.6); }
  const m = money(G0), parts = G0.len - 1, gold = Math.max(1, Math.round((parts * G0.own) / Math.max(1, m))), spare = m / 100 - Math.floor(m / 100 - 1e-9);
  const twice = (x: number, y: number, f: (x: number, y: number) => void) => { const xs = [x], ys = [y]; if (!walls) { if (x < 0) xs.push(x + N); if (x > N - 1) xs.push(x - N); if (y < 0) ys.push(y + N); if (y > N - 1) ys.push(y - N); } for (const a of xs) for (const b of ys) f(a * C + C / 2, b * C + C / 2); };
  if (s.blink) g.globalAlpha = 0.4;
  if (!G0.over || s.f < 1) for (let i = Math.min(G0.len, G0.path.length) - 1; i > 0; i--) {
    const p = between(s, i), wave = s.waves.reduce((v, w) => Math.max(v, Math.max(0, 1 - Math.abs(w.at - i) / 1.6) * (w.big ? 1 : 0.6)), 0), last = i === G0.len - 1, r = (last ? 5 + 4.5 * Math.min(1, spare) : 10) * (1 + wave * 0.35);
    twice(p.x, p.y, (x, y) => { dot(g, x, y, r); g.fillStyle = i <= gold ? "#FFC83D" : "#4FE08F"; g.fill(); g.lineWidth = 2.4; g.strokeStyle = INK; g.stroke(); dot(g, x, y, r * 0.52); g.lineWidth = 1.6; g.strokeStyle = i <= gold ? "#C98A00" : "#1B8F53"; g.stroke(); });
  }
  const h = between(s, 0), d = { left: Math.PI, right: 0, up: -Math.PI / 2, down: Math.PI / 2 }[G0.dir];
  twice(h.x, h.y, (x, y) => {
    g.save(); g.translate(x, y); g.rotate(d); if (!s.calm && Math.sin(s.t * 5) > 0.55) { g.beginPath(); g.moveTo(10, 0); g.lineTo(18, 0); g.lineTo(21, -3); g.moveTo(18, 0); g.lineTo(21, 3); g.lineWidth = 2.2; g.strokeStyle = "#FF5D7E"; g.stroke(); }
    box(g, -12, -11.5, 25, 23, 10.5); g.fillStyle = s.fire ? "#FF8A4C" : "#8FE05B"; g.fill(); g.lineWidth = 2.6; g.strokeStyle = INK; g.stroke();
    for (const k of [-1, 1]) { dot(g, 4, k * 6.6, 4.6); g.fillStyle = "#fff"; g.fill(); dot(g, 5.6, k * 6.6, 2.3); g.fillStyle = INK; g.fill(); } g.restore();
  });
  g.globalAlpha = 1;
  if (walls) { g.lineWidth = 7; g.strokeStyle = "#D96A4A"; g.strokeRect(2, 2, W - 4, W - 4); g.lineWidth = 1.5; g.strokeStyle = INK; g.strokeRect(6, 6, W - 12, W - 12); }
  for (const b of s.bits) { g.globalAlpha = Math.max(0, Math.min(1, b.life * 2.5)); dot(g, b.x, b.y, b.r); g.fillStyle = b.c; g.fill(); } g.globalAlpha = 1; g.restore();
}

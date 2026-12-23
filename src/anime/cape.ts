import { INK, type C } from "./paint";
import { blend } from "./world";

export interface Hang { /** Shoulders, in screen units. */ lx: number; ly: number; rx: number; ry: number; len: number; /** Which way it streams: 0 is straight down, 1.57 is to the right, -1.57 to the left. */ to: number; /** 0 hangs, 1 streams hard. */ wind: number; color: string; t: number; ink: number; spread?: number; }
const COLS = 8, ROWS = 14;
/** A cape as an animator would draw it: a sheet of folds that travels in waves, inked, with alternate folds in shadow. */
export function cape(g: C, h: Hang) {
  const { lx, ly, rx, ry, len, to, wind, t } = h, w = Math.hypot(rx - lx, ry - ly), sx = Math.sin(to), sy = Math.cos(to), nx = sy, ny = -sx, grow = h.spread ?? 1.15, p: [number, number][][] = [];
  for (let c = 0; c <= COLS; c++) { const u = c / COLS, col: [number, number][] = []; for (let r = 0; r <= ROWS; r++) {
    const v = r / ROWS, ease = v * v * (3 - 2 * v), bend = Math.min(1, v * 2.4), wave = Math.sin(v * (4.4 + wind * 2) - t * (3.4 + wind * 5.4) + u * 1.5) * (0.035 + wind * 0.105) * len * v, fold = Math.sin(u * 9.4 + v * 1.6 - t * 1.4) * 0.03 * len * ease, reach = len * v * (1 + (u - 0.5) * 0.14 * (1 - wind)), side = (u - 0.5) * Math.max(w * grow, len * 0.36) * ease * (1 - wind * 0.3), hold = 1 - ease * 0.8, mx = (lx + rx) / 2, my = (ly + ry) / 2;
    // It drops off the shoulders first, then turns with the wind.
    const dx = sx * bend, dy = sy + (1 - sy) * (1 - bend) * 0.5; col.push([mx + (rx - lx) * (u - 0.5) * hold + dx * reach + nx * (side + wave) + fold * nx, my + (ry - ly) * (u - 0.5) * hold + dy * reach + ny * (side + wave) * 0.9 + fold * 0.3]); } p.push(col); }
  const strip = (a: number, b: number) => { g.beginPath(); p[a].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); for (let c = a + 1; c <= b; c++) { const [x0, y0] = p[c - 1][ROWS], [x1, y1] = p[c][ROWS]; g.quadraticCurveTo((x0 + x1) / 2 + sx * len * 0.035, (y0 + y1) / 2 + sy * len * 0.045, x1, y1); } for (let r = ROWS - 1; r >= 0; r--) g.lineTo(...p[b][r]); g.closePath(); }, shade = blend(h.color, "#2B1650", 0.44);
  g.lineJoin = g.lineCap = "round"; strip(0, COLS); g.fillStyle = h.color; g.fill(); for (const [a, b, c] of [[2, 4, shade], [6, 8, shade]] as const) { strip(a, b); g.fillStyle = c; g.globalAlpha = 0.55; g.fill(); } g.globalAlpha = 1;
  strip(0, COLS); g.strokeStyle = INK; g.lineWidth = h.ink; g.stroke();
}

import { blend } from "./world";

/** The background department. Everything here is painted with ink and flat tones onto canvases, once, and then only moved. */
export type C = CanvasRenderingContext2D;
export const INK = "#1A1230";
export const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
export const rand = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const cool = (c: string, t: number) => blend(c, "#2B1F66", t), warm = (c: string, t: number) => blend(c, "#FFFFFF", t);
type P3 = [x: number, y: number, z: number];

/** Draws solid things as a background artist would: a low eye, lines running to a vanishing point, and one hard shadow side. */
export class Pen {
  constructor(public g: C, private ox: number, private oy: number, private k = 38, private eyeX = 13, private eyeY = 1.6, private far = 21) {}
  at([x, y, z]: P3): [number, number] { const p = (this.k * this.far) / (this.far + z); return [this.ox + (x - this.eyeX) * p + this.eyeX * this.k, this.oy - (y - this.eyeY) * p - this.eyeY * this.k]; }
  path(pts: P3[], close = true) { const g = this.g; g.beginPath(); pts.forEach((p, i) => { const [x, y] = this.at(p); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); if (close) g.closePath(); }
  poly(pts: P3[], fill: string | null, ink = 3.4) { this.path(pts); const g = this.g; if (fill) { g.fillStyle = fill; g.fill(); } if (ink) { g.strokeStyle = INK; g.lineWidth = ink; g.lineJoin = "round"; g.stroke(); } }
  line(pts: P3[], ink = 2.4, color = INK) { this.path(pts, false); const g = this.g; g.strokeStyle = color; g.lineWidth = ink; g.lineCap = g.lineJoin = "round"; g.stroke(); }
  /** A solid block: lit front, dark side, and a top or underside when the eye can see it. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, c: string, ink = 3.4) {
    const a: P3[] = [[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]], s: P3[] = [[x + w, y, z], [x + w, y, z + d], [x + w, y + h, z + d], [x + w, y + h, z]];
    if (y + h < this.eyeY) this.poly([[x, y + h, z], [x + w, y + h, z], [x + w, y + h, z + d], [x, y + h, z + d]], warm(c, 0.35), ink);
    if (this.eyeX > x + w) this.poly(s, cool(c, 0.46), ink); this.poly(a, c, ink);
  }
  text(s: string, x: number, y: number, z: number, size: number, color: string, font = 900) { const g = this.g, [px, py] = this.at([x, y, z]), k = this.at([x + 1, y, z])[0] - px; g.font = `${font} ${size * k}px "Google Sans Flex Variable", system-ui`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = color; g.fillText(s, px, py); }
  disc(x: number, y: number, z: number, r: number, fill: string | null, ink = 3) { const g = this.g, [px, py] = this.at([x, y, z]), k = Math.abs(this.at([x + 1, y, z])[0] - px); g.beginPath(); g.arc(px, py, r * k, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (ink) { g.strokeStyle = INK; g.lineWidth = ink; g.stroke(); } }
  /** A dome or onion, from its outline: pairs of [half width, height]. */
  turned(x: number, y: number, z: number, shape: [number, number][], c: string, ink = 3.6) {
    const g = this.g, side = (k: number) => shape.map(([a, b]) => this.at([x + a * k, y + b, z])), draw = (l: [number, number][], r: [number, number][]) => { g.beginPath(); l.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); [...r].reverse().forEach(([a, b]) => g.lineTo(a, b)); g.closePath(); };
    draw(side(-1), side(1)); g.fillStyle = c; g.fill(); g.save(); g.clip(); draw(side(0.25), side(1.4)); g.fillStyle = cool(c, 0.42); g.fill(); draw(side(-0.78), side(-0.52)); g.fillStyle = warm(c, 0.5); g.globalAlpha = 0.75; g.fill(); g.restore(); draw(side(-1), side(1)); g.strokeStyle = INK; g.lineWidth = ink; g.lineJoin = "round"; g.stroke();
  }
}

/* ---- Buildings ---- */
export const BW = 640, BH = 760, GROUND = 700, LEFT = 96;
export interface Plate { base: HTMLCanvasElement; glow: HTMLCanvasElement; }
interface Win { x: number; y: number; w: number; h: number; arch?: boolean; z?: number; }
const grid = (cols: number, x0: number, dx: number, y0: number, dy: number, w: number, h: number, arch = false): Win[] => Array.from({ length: 20 }, (_, i) => ({ x: x0 + (i % cols) * dx, y: y0 + Math.floor(i / cols) * dy, w, h, arch }));

/** One window: a plain pane, dark or lit. */
function pane(p: Pen, v: Win, lit: boolean, wall: string) { const z = v.z ?? 0, { x, y, w, h } = v; p.poly(v.arch ? [[x, y, z], [x + w, y, z], [x + w, y + h * 0.62, z], [x + w * 0.82, y + h * 0.9, z], [x + w / 2, y + h, z], [x + w * 0.18, y + h * 0.9, z], [x, y + h * 0.62, z]] : [[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]], lit ? "#FFD35C" : cool(wall, 0.42), 0); }
/** A door and a plain awning. */
function doorway(p: Pen, c: string) { p.poly([[-0.95, 0, 0], [0.95, 0, 0], [0.95, 2.5, 0], [-0.95, 2.5, 0]], "#33265C", 4); p.poly([[-0.5, 0.9, 0], [0.5, 0.9, 0], [0.5, 1.95, 0], [-0.5, 1.95, 0]], "#FFD35C", 0); p.poly([[-1.6, 3.2, 0], [1.6, 3.2, 0], [1.75, 2.5, -0.9], [-1.75, 2.5, -0.9]], warm(c, 0.72), 4); }
const body = (p: Pen, w: number, h: number, d: number, c: string) => p.box(-w / 2, 0, 0, w, h, d, c, 5);
const ledge = (p: Pen, w: number, y: number, d: number, c: string, t = 0.42, o = 0.26) => { void d; p.box(-w / 2 - o, y, -0.1, w + o * 2, t, 0.5, warm(c, 0.34), 4); };



type Draw = (p: Pen, c: string) => { win: Win[]; h: number; after?: (p: Pen) => void };
const ART: Record<string, Draw> = {
  money: (p, c) => { body(p, 9.2, 10, 6, c); p.turned(0, 10.3, 2.4, [[3.7, 0], [3.7, 0.7], [3.55, 1.5], [3, 2.5], [2.1, 3.3], [1, 3.8], [0.3, 3.95]], warm(c, 0.2), 4.4); ledge(p, 9.2, 9.9, 6, c, 0.6); p.disc(0, 15.3, 2.4, 1.3, "#C98500", 4.4); p.disc(-0.16, 15.36, 2.4, 1.18, "#FFD23F", 0); p.disc(-0.1, 15.34, 2.4, 0.9, null, 2.6); p.text("₹", -0.08, 15.26, 2.4, 1.4, "#8A5200"); return { win: grid(5, -4.05, 1.72, 4.5, 1.38, 1.1, 0.92), h: 16.5 }; },
  india: (p, c) => { body(p, 9.6, 9.8, 6, c); const on = (x: number, z: number, r: number, h: number) => { p.box(x - r * 0.78, 9.9, z - r * 0.5, r * 1.56, 0.8, r, warm(c, 0.2), 3); p.turned(x, 10.7, z, [[r * 0.72, 0], [r * 0.94, h * 0.12], [r, h * 0.27], [r * 0.9, h * 0.44], [r * 0.54, h * 0.64], [r * 0.2, h * 0.82], [r * 0.05, h]], warm(c, 0.3), 4); p.line([[x, 10.7 + h, z], [x, 10.7 + h + r * 0.7, z]], 4, "#1A1230"); p.disc(x, 10.75 + h + r * 0.24, z, r * 0.12, "#FFD23F", 2.4); }; on(0, 2.6, 2.5, 4.4); on(-3.7, 0.6, 1.05, 2.1); on(3.7, 0.6, 1.05, 2.1); ledge(p, 9.6, 9.6, 6, c, 0.4, 0.6); return { win: grid(5, -4.3, 1.84, 4.5, 1.32, 1.04, 1, true), h: 16.5 }; },
  stocks: (p, c) => { body(p, 7.8, 14.6, 6, c); p.box(-2.4, 14.6, 0.8, 4.8, 1.4, 4, warm(c, 0.2), 4); ledge(p, 7.8, 14.4, 6, c); return { win: grid(4, -3.4, 1.72, 4.9, 1.86, 1.16, 1.3), h: 19.5 }; },
  charts: (p, c) => { const H = [8.2, 9.8, 9, 12.2, 14.4]; H.forEach((h, i) => p.box(-4.8 + i * 1.92, 0, 0, 1.92, h, 6 - i * 0.1, i % 2 ? cool(c, 0.14) : warm(c, 0.08), 4.6)); const win: Win[] = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) win.push({ x: -4.36 + i * 1.92, y: 4.5 + r * 0.86, w: 1.04, h: 0.54 }); return { win, h: 18, after: (q) => { const L: P3[] = [[-3.85, 9, -0.4], [-1.9, 10.8, -0.4], [0, 9.9, -0.4], [1.95, 13.2, -0.4], [4.7, 16.8, -0.4]]; q.line(L, 13); q.line(L, 7.4, "#FFD23F"); q.poly([[5.5, 17.8, -0.4], [3.9, 16.8, -0.4], [5.3, 15.7, -0.4]], "#FFD23F", 4); for (const a of L.slice(0, 4)) q.disc(a[0], a[1], a[2], 0.28, "#FFFFFF", 3); } }; },
  options: (p, c) => { const d = 6; p.poly([[4.4, 0, 0], [4.4, 0, d], [4.4, 14.2, d], [4.4, 14.2, 0]], cool(c, 0.46), 5); p.poly([[-4.4, 0, 0], [4.4, 0, 0], [4.4, 14.2, 0], [-4.4, 10.4, 0]], c, 5); p.poly([[-4.8, 10.2, -0.3], [4.9, 14.4, -0.3], [4.9, 15, -0.3], [-4.8, 10.8, -0.3]], warm(c, 0.42), 4); return { win: grid(5, -3.9, 1.66, 4.5, 1.46, 1, 1.02), h: 15.6 }; },
  accounts: (p, c) => { p.poly([[4.7, 0, 0], [4.7, 0, 5], [4.7, 12.9, 5], [4.7, 12.9, 0]], "#FFF6DF", 5); for (const z of [1.4, 3]) p.line([[4.7, 0.3, z], [4.7, 12.6, z]], 2, "#D9C9A0"); p.poly([[-4.7, 0, 0], [4.7, 0, 0], [4.7, 12.9, 0], [-4.7, 12.9, 0]], c, 5); p.poly([[-4.7, 0, 0], [-3.75, 0, 0], [-3.75, 12.9, 0], [-4.7, 12.9, 0]], cool(c, 0.24), 4); return { win: grid(4, -3, 1.86, 4.5, 1.36, 1.26, 0.92), h: 13.8, after: (q) => q.poly([[2.9, 13.1, -0.1], [4, 13.1, -0.1], [4, 9.6, -0.1], [3.45, 10.2, -0.1], [2.9, 9.6, -0.1]], "#FF4D6D", 3.6) }; },
  quant: (p, c) => { body(p, 8.8, 9.8, 6, c); p.turned(0, 9.9, 2.6, Array.from({ length: 14 }, (_, i): [number, number] => { const x = 3.9 * (1 - i / 13); return [Math.max(0.12, x), Math.exp(-(x * x) / 2.7) * 4.6]; }), warm(c, 0.24), 4.4); ledge(p, 8.8, 9.6, 6, c); for (const [a, b] of [[2.3, 0.75], [1.9, -0.62]]) { const g = p.g, [x, y] = p.at([0, 13.6, 2.6]); g.save(); g.translate(x, y); g.rotate(b); g.beginPath(); g.ellipse(0, 0, a * 34, a * 11, 0, 0, 7); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); g.strokeStyle = "#8BE8FF"; g.lineWidth = 3; g.stroke(); g.restore(); } p.disc(0, 13.6, 2.6, 0.62, "#FFD23F", 3.4); return { win: grid(5, -3.9, 1.66, 4.4, 1.3, 1.02, 0.88), h: 16 }; },
  economy: (p, c) => { for (let i = 0; i < 3; i++) p.box(-5.6 + i * 0.35, i * 0.34, -1.6 + i * 0.4, 11.2 - i * 0.7, 0.34, 7 - i * 0.4, "#E4DFF0", 2.8); p.box(-4.6, 1, 0, 9.2, 9, 5, c, 4.6); for (const x of [-5, -3, 3, 5]) { const cx = x > 0 ? x - 0.4 : x + 0.4; p.box(cx - 0.42, 1, -1.05, 0.84, 9, 0.8, warm(c, 0.56), 3.4); p.box(cx - 0.6, 9.5, -1.2, 1.2, 0.5, 1, warm(c, 0.6), 2.8); } p.box(-5.5, 10, -1.3, 11, 0.95, 0.5, warm(c, 0.3), 4); p.poly([[-5.6, 10.95, -1.3], [5.6, 10.95, -1.3], [0, 14.3, -1.3]], warm(c, 0.4), 4.6); p.disc(0, 12.1, -1.3, 0.72, "#FFF1C4", 3); p.line([[0, 12.1, -1.3], [0, 12.6, -1.3]], 3); p.line([[0, 12.1, -1.3], [0.34, 12, -1.3]], 3); return { win: grid(5, -2.62, 1.08, 4.9, 1.16, 0.72, 0.78), h: 15 }; },
  risk: (p, c) => { p.box(-3.9, 0, 0, 7.8, 9.8, 5, c, 4.8); for (let i = 0; i < 6; i++) p.box(-3.7 + i * 1.34, 9.8, 0, 0.8, 0.9, 0.7, cool(c, 0.08), 3); for (const x of [-4.4, 4.4]) { p.turned(x, 0, 0.4, [[1.15, 0], [1.1, 11.6]], warm(c, 0.1), 4.6); p.turned(x, 11.6, 0.4, [[1.42, 0], [1.42, 0.6]], cool(c, 0.12), 3.6); p.turned(x, 12.2, 0.4, [[1.5, 0], [0.75, 1.6], [0.06, 3.1]], "#4B3FA8", 4.4); } return { win: grid(5, -3.3, 1.38, 4.5, 1.26, 0.66, 0.94, true), h: 16 }; },
  crypto: (p, c) => { const O = [0, 0.5, -0.45, 0.36, -0.2], win: Win[] = []; O.forEach((o, i) => { p.box(-4.1 + o, i * 2.55, 0, 8.2, 2.34, 5.6, i % 2 ? cool(c, 0.12) : warm(c, 0.06), 4.6); if (i) for (let k = 0; k < 5; k++) win.push({ x: -3.5 + o + k * 1.46, y: i * 2.55 + 0.98, w: 1.06, h: 0.9 }); }); const y = 15.6; p.poly([[0, y + 2, 2], [-1.5, y, 2], [0, y - 2, 2]], "#E3D6FF", 4.4); p.poly([[0, y + 2, 2], [1.5, y, 2], [0, y - 2, 2]], "#8C6BFF", 4.4); p.poly([[0, y + 2, 2], [-0.44, y - 0.24, 2], [0, y - 2, 2], [0.5, y - 0.2, 2]], "#B9A2FF", 3); return { win, h: 18 }; },
  startups: (p, c) => { const w = 9.8, h = 7.2, d = 6; p.poly([[w / 2, 0, 0], [w / 2, 0, d], [w / 2, h, d], [w / 2, h, 0]], cool(c, 0.46), 5); p.poly([[w / 2 + 0.4, h - 0.3, -0.5], [w / 2 + 0.4, h - 0.3, d], [0, h + 2.9, d], [0, h + 2.9, -0.5]], cool(c, 0.2), 4.4); p.poly([[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [0, h + 2.6, 0], [-w / 2, h, 0]], c, 5); p.poly([[-w / 2 - 0.5, h - 0.4, -0.5], [0, h + 2.9, -0.5], [w / 2 + 0.5, h - 0.4, -0.5], [w / 2 + 0.5, h + 0.2, -0.5], [0, h + 3.5, -0.5], [-w / 2 - 0.5, h + 0.2, -0.5]], warm(c, 0.45), 4.4); return { win: grid(5, -4.1, 1.72, 3.6, 0.98, 1.1, 0.6), h: 18, after: (q) => { const X = 0, Y = h + 3.6, z = 1; q.poly([[X - 1.1, Y + 0.6, z], [X - 2, Y - 0.3, z], [X - 1.7, Y + 2, z], [X - 0.9, Y + 2.6, z]], "#E8283C", 4); q.poly([[X + 1.1, Y + 0.6, z], [X + 2, Y - 0.3, z], [X + 1.7, Y + 2, z], [X + 0.9, Y + 2.6, z]], "#A81E3C", 4); q.turned(X, Y, z, [[0.9, 0], [1.2, 1.6], [1.18, 3.2], [0.86, 4.9], [0.4, 6.2], [0.05, 6.9]], "#FBF8F0", 4.6); q.turned(X, Y + 5, z, [[0.84, 0], [0.4, 1.2], [0.05, 1.9]], "#E8283C", 3.4); q.disc(X - 0.05, Y + 3.3, z - 0.1, 0.5, "#6FD9FF", 3.6); } }; },
  trading: (p, c) => { body(p, 9.4, 8.8, 6, c); ledge(p, 9.4, 8.7, 6, c, 0.55); p.box(-2.5, 9.3, 0.8, 5, 3.9, 4, warm(c, 0.18), 4.4); p.poly([[-3.1, 13.2, 0.6], [3.1, 13.2, 0.6], [0, 16.1, 0.6]], warm(c, 0.4), 4.4); p.poly([[-1.3, 9.9, 0.8], [1.3, 9.9, 0.8], [1.3, 12, 0.8], [0, 12.9, 0.8], [-1.3, 12, 0.8]], "#33265C", 3.4); p.turned(0, 10.4, 0.7, [[0.95, 0], [0.8, 0.35], [0.62, 1.1], [0.36, 1.6], [0.08, 1.75]], "#FFD23F", 3.4); p.disc(0, 10.32, 0.7, 0.2, "#C98500", 2.4); return { win: grid(5, -4.1, 1.72, 4.1, 1.16, 1.1, 0.76), h: 16.5 }; },
  alphas: (p, c) => { body(p, 8.4, 12.2, 6, c); p.box(-4.7, 5.6, -0.5, 9.4, 0.5, 0.6, warm(c, 0.42), 3.4); p.turned(-1.6, 12.3, 2.2, [[2.1, 0], [2, 0.7], [1.6, 1.4], [0.9, 1.95], [0.2, 2.1]], "#E9F4FF", 4); p.line([[-1.6, 14.4, 2.2], [-1.6, 15.1, 2.2]], 4); p.line([[2.4, 12.2, 1], [2.4, 16.6, 1]], 5); p.line([[1.4, 14.8, 1], [3.4, 14.8, 1]], 4); p.line([[1.75, 15.7, 1], [3.05, 15.7, 1]], 4); p.disc(2.4, 16.9, 1, 0.42, "#FF6B6B", 3); p.box(-3.2, 6.7, -0.35, 6.4, 2, 0.3, "#1C2A5E", 3.4); p.text("α", 0, 7.7, -0.35, 1.7, "#9FE7FF"); return { win: grid(5, -3.6, 1.5, 3.6, 0.96, 0.94, 0.68).slice(0, 10).concat(grid(5, -3.6, 1.5, 9.5, 1.2, 0.94, 0.78).slice(0, 10)), h: 17.6 }; },
  life: (p, c) => { const w = 9, h = 8.5, d = 6; p.poly([[w / 2, 0, 0], [w / 2, 0, d], [w / 2, h, d], [w / 2, h, 0]], cool(c, 0.46), 5); p.box(2, h + 0.7, 2.2, 1.5, 3.7, 1.4, "#B4583F", 4); p.poly([[w / 2 + 0.7, h - 0.2, -0.7], [w / 2 + 0.7, h - 0.2, d], [0, h + 4, d], [0, h + 4, -0.7]], cool("#C8553D", 0.24), 4.4); p.poly([[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [0, h + 3.7, 0], [-w / 2, h, 0]], c, 5); p.poly([[-w / 2 - 0.7, h - 0.3, -0.7], [0, h + 4, -0.7], [w / 2 + 0.7, h - 0.3, -0.7], [w / 2 + 0.7, h + 0.55, -0.7], [0, h + 4.85, -0.7], [-w / 2 - 0.7, h + 0.55, -0.7]], "#E07A5F", 4.6); p.disc(0, h + 1.15, 0, 0.92, "#FFD35C", 4); p.line([[0, h + 0.25, 0], [0, h + 2.05, 0]], 3); p.line([[-0.9, h + 1.15, 0], [0.9, h + 1.15, 0]], 3); return { win: grid(5, -3.85, 1.6, 3.7, 1.2, 1, 0.82), h: 14.5 }; },
  earn: (p, c) => { p.box(-3.2, 0, 0, 4.2, 12.6, 6, c, 5); p.box(1, 0, 0.6, 3.6, 8.6, 5, warm(c, 0.14), 4.6); p.box(-3.4, 12.4, -0.2, 4.6, 0.5, 0.6, warm(c, 0.4), 4); const y = 13; p.box(-2.9, y, 1.2, 3.4, 2.6, 1.4, "#8A5636", 4.6); p.box(-2.9, y + 1.15, 1.1, 3.4, 0.34, 0.2, "#6B3F26", 2.6); p.box(-1.5, y + 1, 1, 0.6, 0.62, 0.2, "#FFD23F", 3); p.line([[-2.1, y + 2.6, 1.6], [-2.1, y + 3.3, 1.6], [-0.3, y + 3.3, 1.6], [-0.3, y + 2.6, 1.6]], 6); const win: Win[] = []; for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) win.push({ x: -2.8 + k * 1.24, y: 4.1 + r * 1.6, w: 0.86, h: 0.96 }); for (let r = 0; r < 3; r++) win.push({ x: 1.6, y: 3.9 + r * 1.5, w: 1.05, h: 0.9, z: 0.6 }, { x: 3.05, y: 3.9 + r * 1.5, w: 1.05, h: 0.9, z: 0.6 }); return { win: win.slice(0, 20), h: 17 }; },
  mindset: (p, c) => { body(p, 9, 9.4, 6, c); p.box(-3.6, 9.5, 0.6, 7.2, 0.7, 4, warm(c, 0.4), 3.6); p.turned(0, 10.2, 2.2, [[3.4, 0], [3.3, 1], [2.75, 2.1], [1.8, 3], [0.7, 3.4], [0.2, 3.44]], warm(c, 0.24), 4.4); p.poly([[-0.3, 10.4, 2], [1.1, 10.4, 2], [0.96, 13.4, 2], [0.1, 13.6, 2]], "#241A4A", 3.4); const g = p.g, [x, y] = p.at([0.5, 12, 1]); g.save(); g.translate(x, y); g.rotate(-0.72); g.fillStyle = "#F3EEFF"; g.strokeStyle = INK; g.lineWidth = 4.4; g.beginPath(); g.roundRect(-18, -22, 124, 44, 9); g.fill(); g.stroke(); g.fillStyle = cool("#F3EEFF", 0.4); g.fillRect(-14, 4, 114, 14); g.beginPath(); g.roundRect(94, -27, 22, 54, 7); g.fillStyle = "#FFD23F"; g.fill(); g.stroke(); g.restore(); ledge(p, 9, 9.2, 6, c); return { win: grid(5, -4, 1.7, 4.3, 1.24, 1.08, 0.84), h: 15 }; },
};



/** Paints one building twice: the building, and the light that comes out of it after dark. */
export function building(id: string, color: string, lit: number, res: number): Plate {
  const wall = warm(color, 0.16), mk = () => { const c = canvas(BW * res, BH * res), g = c.getContext("2d")!; g.scale(res, res); return { c, g, p: new Pen(g, LEFT + 190, GROUND) }; }, a = mk(), b = mk(), art = (ART[id] ?? ART.stocks)(a.p, wall);
  art.win.forEach((w, i) => pane(a.p, w, i < lit, wall)); doorway(a.p, wall); art.after?.(a.p);
  const g = b.g; g.shadowColor = "#FFB347"; g.shadowBlur = 22 * res; art.win.slice(0, lit).forEach((w) => pane(b.p, w, true, wall)); b.p.poly([[-0.5, 0.9, 0], [0.5, 0.9, 0], [0.5, 1.95, 0], [-0.5, 1.95, 0]], "#FFC765", 0); return { base: a.c, glow: b.c };
}

/* ---- Sky ---- */
export interface Puffs { sprite: HTMLCanvasElement; w: number; h: number; }
/** A towering summer cloud in three flat tones, the way anime skies are painted. */
export function cumulus(seed: number, w: number, h: number, tones: [light: string, mid: string, shade: string], res = 1): Puffs {
  const c = canvas(w * res, h * res), g = c.getContext("2d")!, r = rand(seed * 911 + 3), balls: [number, number, number][] = []; g.scale(res, res);
  const peaks = Array.from({ length: 3 + (seed % 3) }, () => [w * (0.24 + r() * 0.52), h * (0.34 + r() * 0.44), w * (0.07 + r() * 0.1)]), top = (x: number) => Math.max(...peaks.map(([px, ph, pw]) => ph * Math.exp(-((x - px) ** 2) / (2 * pw * pw))), h * 0.12 * Math.sin((x / w) * Math.PI));
  // Solid from the base up, with smaller puffs crowding the edge.
  for (let x = w * 0.09; x < w * 0.92; x += w * 0.032) { const t = Math.min(h * 0.74, top(x)); for (let y = 0; y <= t; y += h * 0.055) { const edge = 1 - y / (t + 1); balls.push([x + (r() - 0.5) * w * 0.03, h * 0.86 - y, h * (0.05 + edge * 0.045 + r() * 0.03)]); } }
  const pass = (dx: number, dy: number, k: number) => { g.beginPath(); for (const [x, y, s] of balls) { g.moveTo(x + dx * s + s * k, y + dy * s); g.arc(x + dx * s, y + dy * s, s * k, 0, 7); } }; pass(0, 0, 1); g.fillStyle = tones[1]; g.fill(); g.globalCompositeOperation = "source-atop"; pass(-0.22, -0.3, 0.9); g.fillStyle = tones[0]; g.fill(); g.globalCompositeOperation = "destination-out"; const f = g.createLinearGradient(0, h * 0.8, 0, h * 0.97); f.addColorStop(0, "rgba(0,0,0,0)"); f.addColorStop(1, "rgba(0,0,0,1)"); g.fillStyle = f; g.fillRect(0, h * 0.8, w, h * 0.2); return { sprite: c, w, h };
}

/* ---- The city behind ---- */
/** A strip of rooftops that repeats: plain shapes, with a few lights after dark. */
export function skyline(seed: number, w: number, h: number, base: string, res: number): Plate {
  const mk = () => { const c = canvas(w * res, h * res), g = c.getContext("2d")!; g.scale(res, res); return { c, g }; }, a = mk(), b = mk(), g = a.g, r = rand(seed * 131 + 7); let x = 0;
  while (x < w) { const bw = Math.min(w - x, 80 + r() * 110), y = h - h * (0.3 + r() * 0.5); g.fillStyle = blend(base, "#FFFFFF", r() * 0.16); g.fillRect(x, y, bw + 1, h - y); for (let wy = y + 22; wy < h - 20; wy += 34) for (let wx = x + 16; wx < x + bw - 22; wx += 30) if (r() < 0.22) { b.g.fillStyle = "#FFD98A"; b.g.fillRect(wx, wy, 10, 12); } x += bw; }
  return { base: a.c, glow: b.c };
}

/* ---- Props ---- */
type Prop = "tree" | "blossom";
export function prop(kind: Prop, res: number): { c: HTMLCanvasElement; w: number; h: number } {
  const w = 200, h = 270, c = canvas(w * res, h * res), g = c.getContext("2d")!, [lit, main] = kind === "tree" ? ["#8FDC8A", "#5FBF77"] : ["#FFC9DC", "#FF9FC0"], leaf = new Path2D("M100 18 C142 10 182 42 178 84 C194 124 162 164 124 156 C104 168 70 164 58 148 C22 142 10 104 28 78 C26 42 62 14 100 18Z"); g.scale(res, res); g.lineJoin = g.lineCap = "round"; g.strokeStyle = INK;
  g.beginPath(); g.moveTo(90, 266); g.lineTo(93, 140); g.lineTo(107, 140); g.lineTo(110, 266); g.closePath(); g.fillStyle = "#9A6A4F"; g.fill(); g.lineWidth = 5; g.stroke(); g.fillStyle = main; g.fill(leaf); g.save(); g.clip(leaf); g.beginPath(); g.ellipse(72, 62, 62, 54, -0.4, 0, 7); g.fillStyle = lit; g.fill(); g.restore(); g.stroke(leaf); return { c, w, h };
}
export const CAR_W = 260, CAR_H = 120;
/** Side-on cars facing right: taxi, auto-rickshaw, hatchback, delivery van. */
export function car(kind: number, res: number): { c: HTMLCanvasElement; wheels: [number, number, number][] } {
  const c = canvas(CAR_W * res, CAR_H * res), g = c.getContext("2d")!; g.scale(res, res); g.lineJoin = g.lineCap = "round"; const k = kind % 4, col = ["#FFC21A", "#2FBF7A", "#E8344E", "#F4F1FF"][k], shape = (d: string, f: string, l = 4.6) => { const p = new Path2D(d); g.fillStyle = f; g.fill(p); if (l) { g.strokeStyle = INK; g.lineWidth = l; g.stroke(p); } return p; };
  const D = ["M14 88 C10 70 16 60 34 56 L62 54 L84 26 C88 20 94 18 102 18 L158 18 C166 18 172 20 178 26 L206 52 L236 58 C248 62 252 72 248 88Z", "M34 90 C28 70 34 24 60 14 L132 12 C150 14 166 30 176 56 L196 64 C206 70 206 82 200 90Z", "M18 88 C12 66 24 52 44 48 L74 22 C80 17 86 16 94 16 L150 16 C160 16 166 20 172 27 L196 52 L226 58 C240 62 244 74 240 88Z", "M12 90 L12 22 C12 14 16 10 24 10 L160 10 C166 10 170 12 174 18 L206 50 L236 58 C246 62 250 74 246 90Z"][k], p = shape(D, col); g.save(); g.clip(p); g.fillStyle = cool(col, 0.3); g.fillRect(0, 76, 260, 30); g.restore(); shape(D, "rgba(0,0,0,0)");
  const glass = ["M92 30 L126 30 L126 52 L74 52Z M134 30 L160 30 L186 52 L134 52Z", "M66 26 L108 24 L112 54 L62 54Z M118 24 L134 24 L158 54 L120 54Z", "M88 28 L118 28 L118 48 L66 48Z M126 28 L152 28 L176 48 L126 48Z", "M168 26 L196 50 L160 50 L160 26Z"][k]; shape(glass, "#CDE4FF", 4);
  shape(k === 1 ? "M192 66 h10 v10 h-10Z" : "M236 62 h12 v13 h-12Z", "#FFF3C4", 3); shape(k === 1 ? "M32 62 h8 v14 h-8Z" : "M12 62 h9 v15 h-9Z", "#E8283C", 3); return { c, wheels: k === 1 ? [[66, 92, 17], [178, 94, 15]] : [[62, 92, 21], [200, 92, 21]] };
}

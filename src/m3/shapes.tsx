import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { isCalm } from "../lib/juice";

/** Material 3 Expressive shapes. Each one is a radius for every angle, sampled at the same points, so any shape can morph into any other. */
const POINTS = 96;
type R = (a: number) => number;
/** Rounded polygon: `n` sides, `soft` from 0 (sharp) to 1 (circle). */
const poly = (n: number, soft: number, turn = 0): R => (a) => {
  const w = (2 * Math.PI) / n, t = ((((a - turn) % w) + w) % w) - w / 2, sharp = Math.cos(w / 2) / Math.cos(t);
  return sharp * (1 - soft) + soft * (0.5 + 0.5 * Math.cos(w / 2));
};
const wave = (n: number, deep: number, turn = 0): R => (a) => 1 - deep + deep * Math.cos(n * (a - turn));
const petals = (n: number, deep: number, turn = 0): R => (a) => 1 - deep + deep * (1 - 2 * Math.abs(Math.sin((n * (a - turn)) / 2)) ** 1.6 * 0.9);
const squircle = (p: number, w = 1, h = 1): R => (a) => (Math.abs(Math.cos(a) / w) ** p + Math.abs(Math.sin(a) / h) ** p) ** (-1 / p);
const spikes = (n: number, deep: number): R => (a) => { const t = ((((a * n) / (2 * Math.PI)) % 1) + 1) % 1; return 1 - deep * (1 - (1 - Math.abs(2 * t - 1)) ** 0.8); };
const up = -Math.PI / 2;

const FORMS = {
  circle: () => 1,
  square: squircle(5),
  slab: squircle(5, 1, 0.72),
  pill: squircle(2.6, 1, 0.62),
  triangle: poly(3, 0.34, up),
  pentagon: poly(5, 0.3, up),
  gem: poly(6, 0.24, up),
  octagon: poly(8, 0.2, Math.PI / 8),
  diamond: squircle(1.35),
  cookie4: wave(4, 0.11, Math.PI / 4),
  cookie6: wave(6, 0.075, up),
  cookie7: wave(7, 0.07, up),
  cookie9: wave(9, 0.06, up),
  cookie12: wave(12, 0.045, up),
  clover4: petals(4, 0.17, Math.PI / 4),
  clover8: petals(8, 0.1, up),
  flower: petals(6, 0.15, up),
  sunny: spikes(8, 0.17),
  burst: spikes(12, 0.22),
} satisfies Record<string, R>;
export type ShapeId = keyof typeof FORMS;
export const SHAPES = Object.keys(FORMS) as ShapeId[];

/** Points from 0 to 1, scaled to fill the box. */
const cut = (f: R): [number, number][] => {
  const pts = Array.from({ length: POINTS }, (_, i) => { const a = (i / POINTS) * 2 * Math.PI, r = f(a); return [r * Math.cos(a), r * Math.sin(a)] as [number, number]; });
  const far = Math.max(...pts.flat().map(Math.abs));
  return pts.map(([x, y]) => [0.5 + x / far / 2, 0.5 + y / far / 2]);
};
const CUT = Object.fromEntries(SHAPES.map((s) => [s, cut(FORMS[s])])) as Record<ShapeId, [number, number][]>;
/** Works as a CSS clip-path, which the browser morphs by itself. */
export const clip = (s: ShapeId) => `polygon(${CUT[s].map(([x, y]) => `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`).join(",")})`;
/** The same shape as an SVG path in a box of `size`. */
export const outline = (s: ShapeId, size = 100, dx = 0, dy = 0) => `M${CUT[s].map(([x, y]) => `${(dx + x * size).toFixed(2)} ${(dy + y * size).toFixed(2)}`).join("L")}Z`;

/** Makes every shape available to stylesheets as var(--shape-name). */
export function installShapes() {
  const el = document.createElement("style");
  el.textContent = `:root{${SHAPES.map((s) => `--shape-${s}:${clip(s)}`).join(";")}}`;
  document.head.append(el);
}

export function Shape({ is, size = 48, className = "", style, children }: { is: ShapeId; size?: number | string; className?: string; style?: CSSProperties; children?: ReactNode }) {
  return <span className={`shape ${className}`} style={{ width: size, height: size, clipPath: `var(--shape-${is})`, ...style }}>{children}</span>;
}

const DANCE: ShapeId[] = ["burst", "cookie9", "pentagon", "pill", "sunny", "cookie4", "clover4"];
/** Google's loading indicator: one shape turning into the next. */
export function Loading({ size = 48, label = "Loading" }: { size?: number; label?: string }) {
  const [n, set] = useState(0);
  useEffect(() => { if (isCalm()) return; const t = setInterval(() => set((x) => x + 1), 650); return () => clearInterval(t); }, []);
  return <span className="m3-loading" role="progressbar" aria-label={label} style={{ width: size, height: size }}><i style={{ clipPath: `var(--shape-${DANCE[n % DANCE.length]})`, transform: `rotate(${n * 140}deg)` }} /></span>;
}

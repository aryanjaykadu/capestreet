import { useEffect, useRef } from "react";

/** A canvas that stays sharp on any screen. Drawings are 360 units wide, whatever the real size is. */
export function usePen(H: number) {
  const ref = useRef<HTMLCanvasElement>(null), wide = useRef(0);
  useEffect(() => { const c = ref.current; if (!c) return; const fit = () => { wide.current = c.clientWidth; }; fit(); const o = new ResizeObserver(fit); o.observe(c); return () => o.disconnect(); }, []);
  const pen = () => {
    const c = ref.current; if (!c || !wide.current) return null;
    const k = (wide.current * Math.min(3, devicePixelRatio || 1)) / 360, w = Math.round(360 * k), h = Math.round(H * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.getContext("2d"); g?.setTransform(k, 0, 0, k, 0, 0); return g;
  };
  /** Where a point of the drawing is on the screen, for floating points and bursts. */
  const spot = (x: number, y: number) => { const b = ref.current?.getBoundingClientRect(); return b ? { x: b.left + (x / 360) * b.width, y: b.top + (y / H) * b.height } : undefined; };
  return { ref, pen, spot };
}

export type Dir = "left" | "right" | "up" | "down";
export const KEYS: Record<string, Dir> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", a: "left", d: "right", w: "up", s: "down" };
/** Turns a finger's path into swipes. One stroke is one swipe, until it changes direction. */
export function makeSwipe(far = 22) {
  let x = 0, y = 0, last = "";
  return {
    down: (a: number, b: number) => { x = a; y = b; last = ""; },
    move: (a: number, b: number): Dir | null => { const dx = a - x, dy = b - y; if (Math.max(Math.abs(dx), Math.abs(dy)) < far) return null; const d: Dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up"; x = a; y = b; if (d === last) return null; last = d; return d; },
    /** True when the finger went down and up without a swipe. */
    still: () => !last,
  };
}
/** Pixels left for the picture once the header, the points and `rest` have their share. */
export const room = (rest: number, brief: boolean, min: number, max: number) => Math.round(Math.max(min, Math.min(max, innerHeight - (brief ? 200 : 180) - (innerHeight > 780 ? 60 : 0) - rest)));
/** The same height in drawing units. */
export const units = (px: number) => Math.round((px * 360) / Math.min(520, innerWidth - 32));

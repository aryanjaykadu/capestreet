export interface Tile<T> { x: number; y: number; w: number; h: number; it: T; }
/** Squarified treemap: fills the box with tiles whose area matches their size and which stay close to square. */
export function treemap<T>(items: { v: number; it: T }[], W: number, H: number): Tile<T>[] {
  const list = items.filter((i) => i.v > 0).sort((a, b) => b.v - a.v), sum = list.reduce((n, i) => n + i.v, 0), out: Tile<T>[] = [];
  if (!sum || W <= 0 || H <= 0) return out;
  const k = (W * H) / sum; let x = 0, y = 0, w = W, h = H, i = 0;
  while (i < list.length) {
    const side = Math.min(w, h), row = [list[i].v * k]; let area = row[0], n = i + 1;
    const worst = (a: number, r: number[]) => Math.max(...r.map((v) => Math.max((side * side * v) / (a * a), (a * a) / (side * side * v))));
    while (n < list.length) { const v = list[n].v * k; if (worst(area + v, [...row, v]) > worst(area, row)) break; row.push(v); area += v; n++; }
    const thick = area / side; let at = 0;
    for (const v of row) { const len = v / thick; out.push(w <= h ? { x: x + at, y, w: len, h: thick, it: list[i].it } : { x, y: y + at, w: thick, h: len, it: list[i].it }); at += len; i++; }
    if (w <= h) { y += thick; h -= thick; } else { x += thick; w -= thick; }
  }
  return out;
}

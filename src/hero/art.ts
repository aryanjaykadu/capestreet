/** Colour maths and the small drawings shared by every hero. */
export const INK = "#2B1D30";
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const toHex = (c: number[]) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
export const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
export const lum = (h: string) => { const [r, g, b] = rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
export const darker = (c: string, t = 0.22) => mix(c, "#2A1440", t);
export const lighter = (c: string, t = 0.35) => mix(c, "#FFFFFF", t);

/** Chest emblems, drawn inside a 40 by 40 box centred on 0,0. */
export const EMBLEM: Record<string, string> = {
  star: "M0 -15 L4.4 -5.2 L15 -4.4 L7 2.8 L9.4 13.4 L0 7.8 L-9.4 13.4 L-7 2.8 L-15 -4.4 L-4.4 -5.2Z",
  bolt: "M3.5 -16 L-10 2.5 L-1.5 2.5 L-4.5 16 L10 -3.5 L1.8 -3.5Z",
  bull: "M-16 -12 C-15 -4 -11 -2 -8 -3 C-9 5 -5 14 0 14 C5 14 9 5 8 -3 C11 -2 15 -4 16 -12 C12 -8 9 -8 6 -8 L-6 -8 C-9 -8 -12 -8 -16 -12Z",
  bear: "M-9 -12 A5 5 0 1 0 -13 -4 C-15 6 -8 14 0 14 C8 14 15 6 13 -4 A5 5 0 1 0 9 -12 C4 -14 -4 -14 -9 -12Z",
  candle: "M-1.8 -16 H1.8 V-9 H7 V8 H1.8 V16 H-1.8 V8 H-7 V-9 H-1.8Z",
  sigma: "M-10 -14 H10 V-6 H6.5 V-9.5 H-2.5 L4.5 0 L-3 9.5 H6.5 V6 H10 V14 H-10 V10 L-2.5 0 L-10 -10Z",
  delta: "M0 -15 L15 13 H-15Z M0 -5.5 L-7 8 H7Z",
  infinity: "M0 -3 C4 -10 15 -10 15 0 C15 10 4 10 0 3 C-4 10 -15 10 -15 0 C-15 -10 -4 -10 0 -3Z M-4 0 C-6 -4 -10 -4 -10 0 C-10 4 -6 4 -4 0Z M4 0 C6 4 10 4 10 0 C10 -4 6 -4 4 0Z",
};

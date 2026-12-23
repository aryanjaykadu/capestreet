import type { ReactNode } from "react";

/** The mask from the other app icons. One eye is a candlestick, the other is an up arrow, so it winks. */
export const MASK = "M24 100c-2-18 12-30 32-27 25 3 42 12 64 12s39-9 64-12c20-3 34 9 32 27-4 46-28 80-62 80-18 0-22-14-34-14s-16 14-34 14c-34 0-58-34-62-80Z";
/** Apple-style corners: a superellipse in a 240 box. */
export const TILE = "M120 0C205 0 240 35 240 120S205 240 120 240 0 205 0 120 35 0 120 0Z";
export type Eyes = "wink" | "up" | "open" | "shut" | "flat" | "wow";
const EYE: Record<Eyes, [string, string]> = {
  wink: ["M78 116v18", "M142 134l20-21 20 21"],
  up: ["M58 136l20-21 20 21", "M142 136l20-21 20 21"],
  open: ["M78 114v20", "M162 114v20"],
  shut: ["M64 126h28", "M148 126h28"],
  flat: ["M60 122l34 9", "M180 122l-34 9"],
  wow: ["M78 125v.1", "M162 125v.1"],
};
export function MaskFace({ eyes = "wink", mask = "#17122B", eye = "#fff", children }: { eyes?: Eyes; mask?: string; eye?: string; children?: ReactNode }) {
  const [l, r] = EYE[eyes], w = (e: Eyes, right: boolean) => (e === "wow" ? 34 : (e === "wink" && !right) || e === "open" ? 24 : 15);
  return <><path d={MASK} fill={mask} /><g fill="none" stroke={eye} strokeLinecap="round" strokeLinejoin="round"><path d={l} strokeWidth={w(eyes, false)} /><path d={r} strokeWidth={w(eyes, true)} /></g>{children}</>;
}

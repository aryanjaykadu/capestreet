import type { ReactNode } from "react";
import type { ShapeId } from "../m3/shapes";

export const SHAPE: Record<string, ShapeId> = { money: "cookie9", stocks: "square", options: "gem", quant: "clover4", economy: "sunny", risk: "cookie6", india: "flower", crypto: "octagon", charts: "slab", accounts: "cookie4", startups: "pentagon", mindset: "clover8" };
/** Flat emblems for the tracks. */
export function Glyph({ id, size = 100 }: { id: string; size?: number }) {
  const w = { stroke: "currentColor", strokeWidth: 7, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const, soft = "color-mix(in srgb, currentColor 40%, transparent)";
  const art: Record<string, ReactNode> = {
    money: <><ellipse cx="50" cy="74" rx="32" ry="13" fill={soft} /><path d="M18 74V62M82 74V62" {...w} /><ellipse cx="50" cy="60" rx="32" ry="13" fill="currentColor" /><ellipse cx="50" cy="44" rx="32" ry="13" fill={soft} /><ellipse cx="50" cy="30" rx="32" ry="13" fill="currentColor" /></>,
    stocks: <><path d="M28 14v72M52 26v62M76 8v66" {...w} strokeWidth="5" /><rect x="19" y="34" width="18" height="36" rx="5" fill="currentColor" /><rect x="43" y="42" width="18" height="30" rx="5" fill={soft} /><rect x="67" y="20" width="18" height="36" rx="5" fill="currentColor" /></>,
    options: <><path d="M10 88h80" {...w} strokeWidth="4" opacity=".6" /><path d="M10 70h34l40-50" {...w} strokeWidth="9" /><path d="M10 24l34 46" {...w} opacity=".5" strokeDasharray="2 13" /><circle cx="44" cy="70" r="9" fill="currentColor" /></>,
    quant: <><path d="M6 84C30 84 32 18 50 18s20 66 44 66Z" fill={soft} /><path d="M6 84C30 84 32 18 50 18s20 66 44 66" {...w} /><path d="M50 18v66M32 60v24M68 60v24" {...w} strokeWidth="4" /></>,
    economy: <><path d="M50 10 88 32H12Z" fill="currentColor" /><path d="M22 42v32M41 42v32M59 42v32M78 42v32" {...w} strokeWidth="9" /><path d="M12 86h76" {...w} strokeWidth="9" /></>,
    india: <><circle cx="50" cy="50" r="36" fill={soft} /><path d="M34 28h34M34 43h34M36 28c26 0 26 30 0 30h-2l30 24" {...w} strokeWidth="8" /></>,
    crypto: <><path d="M50 8 86 29v42L50 92 14 71V29Z" fill={soft} /><path d="M50 8 86 29v42L50 92 14 71V29ZM14 29l36 21 36-21M50 50v42" {...w} strokeWidth="6" /></>,
    charts: <><path d="M14 14v66a6 6 0 0 0 6 6h68" {...w} strokeWidth="6" opacity=".55" /><path d="m26 66 18-20 14 12 26-34" {...w} strokeWidth="9" /><circle cx="84" cy="24" r="8" fill="currentColor" /></>,
    accounts: <><path d="M22 10h42l16 16v64H22Z" fill={soft} strokeLinejoin="round" /><path d="M34 40h32M34 55h32M34 70h18" {...w} strokeWidth="7" /><path d="M64 10v16h16" {...w} strokeWidth="6" /></>,
    startups: <><path d="M50 8c18 14 24 34 18 58H32C26 42 32 22 50 8Z" fill="currentColor" /><path d="M32 46 18 66l14-2M68 46l14 20-14-2" fill={soft} stroke={soft} strokeWidth="6" strokeLinejoin="round" /><path d="M42 74h16l-8 20Z" fill={soft} /></>,
    mindset: <><path d="M54 10c22 0 32 14 32 32 0 12-6 18-6 28v18H42V76H30c-4 0-6-4-4-8l-10-4c4-6 8-10 8-22 0-18 10-32 30-32Z" fill={soft} /><path d="M40 44c0-8 6-13 13-13s13 5 13 12c0 9-13 9-13 18M53 72v.1" {...w} strokeWidth="8" /></>,
    risk: <><path d="M50 8 84 20v28c0 22-14 36-34 44C30 84 16 70 16 48V20Z" fill={soft} /><path d="M50 8 84 20v28c0 22-14 36-34 44C30 84 16 70 16 48V20Z" {...w} /><path d="m30 44 12 14 10-10 18 20" {...w} /></>,
  };
  return <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">{art[id] ?? art.stocks}</svg>;
}

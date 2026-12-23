import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Cast } from "../../src/components/Cast";
import { Pip } from "../../src/components/Pip";
import { MASK, MaskFace, TILE } from "../../src/components/Logo";

/** The app icon set. `npm run icons` turns each one into the files phones and browsers ask for. */
const INK = "#17122B";
const flat = (top: string, low: string) => <><defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop stopColor={top} /><stop offset="1" stopColor={low} /></linearGradient></defs><rect width="240" height="240" fill="url(#b)" /></>;
const STAR = "M0-22l6.500 14 15 1.800-11 10.400 2.900 15L0 11.800-13.400 19.200l2.900-15-11-10.400 15-1.800Z";

export const ART: Record<string, { bg: ReactNode; art: ReactNode }> = {
  classic: { bg: flat("#FFD23F", "#FFA51F"), art: <MaskFace /> },
  sorbet: { bg: flat("#FF6FA5", "#F0317A"), art: <MaskFace eyes="up" mask="#fff" eye="#F0317A" /> },
  blueprint: { bg: <><rect width="240" height="240" fill="#1457D9" /><path d={Array.from({ length: 9 }, (_, i) => `M${i * 30} 0V240M0 ${i * 30}H240`).join("")} stroke="#fff" strokeWidth="1.500" opacity=".2" /></>, art: <><path d={MASK} fill="#1457D9" stroke="#fff" strokeWidth="9" strokeLinejoin="round" /><path d="M78 112v24M142 136l20-21 20 21" fill="none" stroke="#fff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" /></> },
  green: { bg: flat("#2FD07F", "#0C9A55"), art: <MaskFace eyes="up" mask="#fff" eye="#0C9A55" /> },
  night: { bg: <><rect width="240" height="240" fill="#100C22" />{[[44, 40, 4], [96, 26, 2.5], [196, 34, 3.5], [214, 200, 3], [32, 206, 2.500], [150, 212, 2.500]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#FFD66B" />)}</>, art: <MaskFace eyes="shut" mask="#FFC02E" eye="#100C22" /> },
  bell: { bg: flat("#FF7A3D", "#EA4310"), art: <><path d={MASK} fill="#fff" /><path d="M54 138c14 0 14-28 24-28s10 28 24 28M138 138c14 0 14-28 24-28s10 28 24 28" fill="none" stroke="#EA4310" strokeWidth="13" strokeLinecap="round" /></> },
  comic: { bg: <><rect width="240" height="240" fill="#F5283C" /><g fill="#FFD23F" opacity=".9">{Array.from({ length: 13 }, (_, r) => Array.from({ length: 13 }, (_, c) => <circle key={`${r}.${c}`} cx={c * 20 + (r % 2 ? 10 : 0)} cy={240 - r * 18} r={Math.max(0, 8.5 - r * 0.75)} />))}</g></>, art: <g transform="rotate(-6 120 120)"><path d={MASK} fill="#fff" stroke={INK} strokeWidth="13" strokeLinejoin="round" /><path d="M78 114v20" stroke={INK} strokeWidth="24" strokeLinecap="round" /><path d="M142 134l20-21 20 21" fill="none" stroke={INK} strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" /></g> },
  pip: { bg: <rect width="240" height="240" fill="#FF8FB4" />, art: <svg x="14" y="22" width="212" height="212" overflow="visible"><Pip bust size={212} gaze={false} mood="happy" look={{ outfit: { head: "horns", eyes: "noeyes", neck: "tie", fur: "sky", back: "office" }, body: { ears: 50, horns: 55, cheeks: 60 } }} /></svg> },
  grizz: { bg: <rect width="240" height="240" fill="#2E7BF0" />, art: <svg x="18" y="30" width="204" height="210" overflow="visible"><Cast who="grizz" size={204} mad /></svg> },
  foil: { bg: <><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2=".85"><stop stopColor="#FF8DB8" /><stop offset=".25" stopColor="#FFD873" /><stop offset=".47" stopColor="#6FE3B5" /><stop offset=".7" stopColor="#74B2FF" /><stop offset="1" stopColor="#C79AFF" /></linearGradient></defs><rect width="240" height="240" fill="url(#b)" /></>, art: <><path d={MASK} fill={INK} /><g fill="#FFD873"><path d={STAR} transform="translate(78 126)" /><path d={STAR} transform="translate(162 126)" /></g></> },
};
/** `safe` shrinks the drawing so a phone can cut the icon into a circle without losing any of it. */
export function Icon({ id, round, safe }: { id: string; round?: boolean; safe?: boolean }) {
  const { bg, art } = ART[id];
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><defs><clipPath id="r">{round ? <path d={TILE} /> : <rect width="240" height="240" />}</clipPath></defs><g clipPath="url(#r)">{bg}<g transform={safe ? "translate(24 24) scale(.8)" : undefined}>{art}</g></g></svg>;
}
export const ids = Object.keys(ART);
export const draw = (p: { id: string; round?: boolean; safe?: boolean }) => renderToStaticMarkup(<Icon {...p} />);

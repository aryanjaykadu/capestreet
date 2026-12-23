import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Cast } from "../../src/components/Cast";
import { Pip } from "../../src/components/Pip";

/** The app icon set. `npm run icons` turns each one into the files phones and browsers ask for. */
const CAPE = "M92 74C128 60 156 84 214 52C204 98 222 132 200 190C174 170 146 190 104 176Z";
const G = ({ id, a, b, c, flat }: { id: string; a: string; b: string; c?: string; flat?: boolean }) => <linearGradient id={id} x1="0" y1="0" x2={flat ? 0 : 1} y2="1"><stop stopColor={a} />{c && <stop offset=".55" stopColor={c} />}<stop offset="1" stopColor={b} /></linearGradient>;
/** The caped candlestick, in any colors. */
function Emblem({ cape, fold, wick, body, shine = "#fff", coin = "#F3C65B", star = "#8A5F14", line }: { cape: string; fold: string; wick: string; body: string; shine?: string; coin?: string; star?: string; line?: string }) {
  const o = line ? { stroke: line, strokeWidth: 9, strokeLinejoin: "round" as const } : {};
  return (
    <g>
      <path d={CAPE} fill={cape} {...o} /><path d="M150 78C158 110 152 146 158 180M182 72C186 106 180 142 186 178" stroke={fold} strokeWidth="7" strokeLinecap="round" fill="none" opacity=".45" />
      {line && <path d="M84 30V212" stroke={line} strokeWidth="25" strokeLinecap="round" />}<path d="M84 30V212" stroke={wick} strokeWidth="13" strokeLinecap="round" />
      <rect x="46" y="62" width="76" height="118" rx="20" fill={body} {...o} /><path d="M62 82v50" stroke={shine} strokeWidth="9" strokeLinecap="round" />
      <circle cx="106" cy="84" r="17" fill={coin} {...(line ? { stroke: line, strokeWidth: 6 } : {})} /><path d="m106 73 3.300 7 7.400.9-5.500 5.100 1.500 7.400-6.700-3.700-6.700 3.700 1.500-7.400-5.500-5.100 7.400-.9Z" fill={star} />
    </g>
  );
}
const Candle = ({ x, top, bottom, y, h, fill, w = 40 }: { x: number; top: number; bottom: number; y: number; h: number; fill: string; w?: number }) => <g><path d={`M${x} ${top}V${bottom}`} stroke={fill} strokeWidth="10" strokeLinecap="round" /><rect x={x - w / 2} y={y} width={w} height={h} rx="12" fill={fill} /></g>;
const dots = (color: string, o: number) => Array.from({ length: 12 }, (_, r) => Array.from({ length: 12 }, (_, c) => <circle key={`${r}${c}`} cx={c * 21 + (r % 2 ? 10 : 0)} cy={r * 21 + 6} r={Math.max(0, 8.5 - (c + r) * 0.42)} fill={color} opacity={o} />));

export const ART: Record<string, { bg: ReactNode; art: ReactNode }> = {
  classic: {
    bg: <><defs><G id="b" a="#2C2150" b="#4B2A5E" /><G id="c" a="#F19DBB" c="#C4527F" b="#8E3A72" /><G id="w" a="#FFFDF7" b="#BFD9F5" flat /></defs><rect width="240" height="240" fill="url(#b)" /></>,
    art: <Emblem cape="url(#c)" fold="#7A2E63" wick="#BFD9F5" body="url(#w)" />,
  },
  sorbet: {
    bg: <><defs><G id="b" a="#FBD5E2" c="#E6DCF8" b="#BBD6F6" /><G id="c" a="#E888AB" b="#A9416F" /><G id="w" a="#FFFFFF" b="#FDEFF5" flat /></defs><rect width="240" height="240" fill="url(#b)" /></>,
    art: <Emblem cape="url(#c)" fold="#7A2E51" wick="#8A6FBE" body="url(#w)" shine="#F7CEDD" />,
  },
  blueprint: {
    bg: <><defs><G id="b" a="#2F639C" b="#1F4474" /></defs><rect width="240" height="240" fill="url(#b)" /><path d={Array.from({ length: 9 }, (_, i) => `M${i * 30} 0V240M0 ${i * 30}H240`).join("")} stroke="#fff" strokeWidth="1.600" opacity=".22" /></>,
    art: <g fill="none" stroke="#EAF3FD" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round"><path d={CAPE} fill="#EAF3FD" fillOpacity=".14" /><path d="M150 78C158 110 152 146 158 180M182 72C186 106 180 142 186 178" strokeWidth="4" strokeDasharray="1 11" /><path d="M84 30V62M84 180V212" /><rect x="46" y="62" width="76" height="118" rx="20" fill="#2A5A90" /><path d="M46 121h76" strokeWidth="4" strokeDasharray="1 11" /><circle cx="106" cy="84" r="13" fill="#F3C65B" stroke="none" /></g>,
  },
  green: {
    bg: <><defs><G id="b" a="#8ED3B8" b="#3B8A6D" /></defs><rect width="240" height="240" fill="url(#b)" /></>,
    art: <g><path d="M182 64c18 4 30-6 44-14-3 26 6 46-4 74-12-8-28-4-42-8Z" fill="#B5527F" /><Candle x={58} top={118} bottom={202} y={136} h={48} fill="#D6F0E4" /><Candle x={116} top={82} bottom={174} y={98} h={56} fill="#EEFAF4" /><Candle x={174} top={34} bottom={144} y={54} h={70} fill="#FFFFFF" /></g>,
  },
  bell: {
    bg: <><defs><G id="b" a="#B9A6E8" b="#6A55A8" /><G id="f" a="#FFFFFF" b="#E4DAFA" flat /></defs><rect width="240" height="240" fill="url(#b)" /></>,
    art: <g><path d="M22 186C76 186 82 56 120 56s44 130 98 130Z" fill="url(#f)" /><path d="M120 78v92M88 128v42M152 128v42" stroke="#8069C0" strokeWidth="9" strokeLinecap="round" /><path d="M26 206h188" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity=".6" /></g>,
  },
  comic: {
    bg: <><rect width="240" height="240" fill="#F6CF63" />{dots("#E98A4F", 0.55)}<path d="M120 4l22 44 40-30-4 50 52-8-28 42 38 26-46 14 20 46-48-14-4 52-38-34-36 36-6-50-50 14 22-46-46-14 38-28-28-42 52 8-4-50 40 30Z" fill="#FFF6DC" /></>,
    art: <g transform="translate(24 24) scale(.8)"><Emblem cape="#D7558A" fold="#7A2E51" wick="#5E9BE0" body="#FFFFFF" shine="#CFE3FA" line="#2C2150" /></g>,
  },
  night: {
    bg: <><defs><G id="b" a="#1B1535" b="#0E0A1E" /></defs><rect width="240" height="240" fill="url(#b)" />{[[48, 52, 3], [92, 34, 2], [38, 104, 2], [112, 74, 2.500], [70, 80, 1.800]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#FDF3D6" />)}</>,
    art: <g><path d="M186 46a48 48 0 1 0 14 66 38 38 0 0 1-14-66Z" fill="#F5D98B" /><Candle x={56} top={134} bottom={210} y={150} h={42} w={32} fill="#6B9BD1" /><Candle x={102} top={150} bottom={214} y={164} h={34} w={32} fill="#C4527F" /><Candle x={148} top={132} bottom={206} y={146} h={44} w={32} fill="#6B9BD1" /><Candle x={194} top={140} bottom={210} y={154} h={40} w={32} fill="#9A86CF" /></g>,
  },
  pip: {
    bg: <><defs><G id="b" a="#FBD3DF" b="#E08AAB" /></defs><rect width="240" height="240" fill="url(#b)" /><circle cx="120" cy="132" r="92" fill="#fff" opacity=".28" /></>,
    art: <svg x="14" y="22" width="212" height="212" overflow="visible"><Pip bust size={212} gaze={false} mood="happy" look={{ outfit: { head: "horns", eyes: "noeyes", neck: "tie", fur: "sky", back: "office" }, body: { ears: 50, horns: 55, cheeks: 60 } }} /></svg>,
  },
  grizz: {
    bg: <><defs><G id="b" a="#A9C8EE" b="#4F78AF" /></defs><rect width="240" height="240" fill="url(#b)" /></>,
    art: <svg x="18" y="30" width="204" height="210" overflow="visible"><Cast who="grizz" size={204} mad /></svg>,
  },
  foil: {
    bg: <><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2=".85"><stop stopColor="#F4A9C4" /><stop offset=".25" stopColor="#F9DF9C" /><stop offset=".47" stopColor="#A6E0C8" /><stop offset=".7" stopColor="#A3C6F4" /><stop offset="1" stopColor="#CBB0F1" /></linearGradient></defs><rect width="240" height="240" fill="url(#b)" /><path d="M-20 90 90-20M-20 170 170-20M40 260 260 40M120 260 260 120" stroke="#fff" strokeWidth="13" opacity=".3" /></>,
    art: <g fill="#2C2150"><path d={CAPE} /><path d="M84 30V212" stroke="#2C2150" strokeWidth="13" strokeLinecap="round" /><rect x="46" y="62" width="76" height="118" rx="20" /><path d="m92 106 5.500 11.500 12.500 1.500-9.200 8.600 2.500 12.400-11.300-6.200-11.300 6.200 2.500-12.400-9.200-8.600 12.500-1.500Z" transform="translate(-8 -2)" fill="#F9DF9C" /></g>,
  },
};
/** `safe` shrinks the drawing so a phone can cut the icon into a circle without losing any of it. */
export function Icon({ id, round, safe }: { id: string; round?: boolean; safe?: boolean }) {
  const { bg, art } = ART[id];
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><defs><clipPath id="r"><rect width="240" height="240" rx={round ? 58 : 0} /></clipPath></defs><g clipPath="url(#r)">{bg}<g transform={safe ? "translate(24 24) scale(.8)" : undefined}>{art}</g></g></svg>;
}
export const ids = Object.keys(ART);
export const draw = (p: { id: string; round?: boolean; safe?: boolean }) => renderToStaticMarkup(<Icon {...p} />);

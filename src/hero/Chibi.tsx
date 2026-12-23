import { useId, type ReactNode } from "react";
import { EMBLEM, INK, darker, lighter } from "./art";
import { Brows, Extra, Eyes, Face, Facial, Glasses, HEAD, HairBack, HairFront, type Ctx, type Mood } from "./Hero";
import type { HeroLook } from "./types";

/** The hero as a little cartoon: a big head on a bean of a body, flat colours and one line weight.
 *  The cape isn't drawn here. The scene paints it, because it never stops moving. */
export type Pose = "hover" | "cheer" | "back" | "fly" | "land";
export const BOX: Record<Pose, [w: number, h: number]> = { hover: [480, 640], cheer: [480, 640], back: [480, 640], fly: [640, 500], land: [520, 500] };
/** Where the cape hangs from: left and right shoulder in the pose's own box. */
export const PINS: Record<Pose, [number, number, number, number]> = { hover: [192, 408, 288, 408], cheer: [192, 408, 288, 408], back: [186, 406, 294, 406], fly: [350, 272, 372, 346], land: [212, 358, 308, 358] };
/** Room above the head for big hair. */
const TOP = 40;
const LINE = 13;

/** An arm or a leg: one fat rounded stroke, with a mitten or a boot on the end. */
const Limb = ({ from, to, w = 40, c, end, r = 0 }: { from: [number, number]; to: [number, number]; w?: number; c: string; end: string; r?: number }) => { const d = `M${from} L${to}`; return <g fill="none" strokeLinecap="round"><path d={d} stroke={INK} strokeWidth={w + LINE * 2} /><path d={d} stroke={c} strokeWidth={w} /><circle cx={to[0]} cy={to[1]} r={w / 2 + r} fill={end} stroke={INK} strokeWidth={LINE} /></g>; };
const Bean = ({ g, badge = true }: { g: Ctx; badge?: boolean }) => <g strokeWidth={LINE} stroke={INK} strokeLinejoin="round"><path d="M-54 -8 C-78 34 -78 86 -58 118 C-30 136 30 136 58 118 C78 86 78 34 54 -8Z" fill={g.suitColor} /><path d="M-68 80 C-30 96 30 96 68 80 L62 108 C30 122 -30 122 -62 108Z" fill={g.trim} strokeWidth="9" />{badge && <><circle cy="42" r="25" fill={g.trim} strokeWidth="9" /><path d={EMBLEM[g.emblem] ?? EMBLEM.star} transform="translate(0 42) scale(1.02)" fill={darker(g.suitColor, 0.45)} stroke="none" /></>}</g>;

function Head({ g, x, y, s, turn = 0, mood = "idle" }: { g: Ctx; x: number; y: number; s: number; turn?: number; mood?: Mood }) {
  const k = 0.93 + g.headW * 0.14, vol = 0.94 + (g.volume ?? 0.5) * 0.12, head = `translate(200 0) scale(${k} 1) translate(-200 0)`, hair = `translate(200 150) scale(${k * vol} ${vol}) translate(-200 -150)`;
  return <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s}) translate(-200 -160)`} stroke={INK} strokeWidth={LINE / s} strokeLinejoin="round" strokeLinecap="round">
    <g transform={hair}><HairBack g={g} /></g>
    <g transform={head}>{g.ears && g.hairStyle !== "hijab" && [1, -1].map((q) => <path key={q} transform={`translate(200 0) scale(${q} 1) translate(-200 0)`} d="M106 152 C88 142 78 160 82 180 C85 197 98 203 110 194" fill={g.skin} />)}<path d={HEAD} fill={g.skin} /><g clipPath={g.url("face")} stroke="none"><Facial g={g} /></g><path d={HEAD} fill="none" /></g>
    <g strokeWidth="7"><Face g={g} mood={mood} />{g.glasses === "mask" && <Glasses g={g} />}<Eyes g={g} mood={mood} />{g.glasses !== "mask" && g.glasses !== "goggles" && <Glasses g={g} />}</g>
    <g transform={hair}><HairFront g={g} /></g><g strokeWidth="7"><Brows g={g} mood={mood} />{g.glasses === "goggles" && <Glasses g={g} />}<Extra g={g} /></g>
  </g>;
}
const SPIKES = new Set(["spiky", "quiff"]);
function Nape({ g, x, y, s }: { g: Ctx; x: number; y: number; s: number }) {
  const hair = g.hairStyle === "bald" ? g.skin : g.hair, k = 0.93 + g.headW * 0.14;
  return <g transform={`translate(${x} ${y}) scale(${s}) translate(-200 -160)`} stroke={INK} strokeWidth={LINE / s} strokeLinejoin="round"><g transform={`translate(200 150) scale(${k}) translate(-200 -150)`}><HairBack g={g} /></g>{g.ears && g.hairStyle !== "hijab" && [1, -1].map((q) => <path key={q} transform={`translate(200 0) scale(${q} 1) translate(-200 0)`} d="M106 152 C88 142 78 160 82 180 C85 197 98 203 110 194" fill={g.skin} />)}{SPIKES.has(g.hairStyle) && <path d="M104 150 L88 104 L116 112 L104 66 L140 84 L142 38 L178 66 L200 22 L224 64 L262 40 L262 84 L298 70 L286 112 L314 108 L296 150Z" fill={hair} />}<path d={HEAD} fill={hair} /><path d="M130 104 C152 80 180 72 204 74" fill="none" stroke={lighter(hair, 0.3)} strokeWidth="9" strokeLinecap="round" /></g>;
}

const VIEWS: Record<Pose, (g: Ctx) => ReactNode> = {
  hover: (g) => { const boot = darker(g.suitColor, 0.4); return <><Limb from={[266, 478]} to={[286, 534]} c={g.suitColor} end={boot} r={7} /><Limb from={[214, 480]} to={[206, 558]} c={g.suitColor} end={boot} r={7} /><Limb from={[298, 384]} to={[340, 440]} w={32} c={g.suitColor} end={g.trim} r={8} /><Limb from={[182, 384]} to={[140, 440]} w={32} c={g.suitColor} end={g.trim} r={8} /><g transform="translate(240 366)"><Bean g={g} /></g><Head g={g} x={240} y={214} s={1.5} /></>; },
  cheer: (g) => { const boot = darker(g.suitColor, 0.4); return <><Limb from={[268, 478]} to={[300, 532]} c={g.suitColor} end={boot} r={7} /><Limb from={[212, 478]} to={[180, 532]} c={g.suitColor} end={boot} r={7} /><g transform="translate(240 366)"><Bean g={g} /></g><Head g={g} x={240} y={214} s={1.5} mood="happy" /><Limb from={[302, 392]} to={[404, 318]} w={32} c={g.suitColor} end={g.trim} r={8} /><Limb from={[178, 392]} to={[76, 318]} w={32} c={g.suitColor} end={g.trim} r={8} /></>; },
  back: (g) => { const boot = darker(g.suitColor, 0.4); return <><Limb from={[270, 478]} to={[282, 556]} c={g.suitColor} end={boot} r={7} /><Limb from={[210, 478]} to={[198, 556]} c={g.suitColor} end={boot} r={7} /><Limb from={[298, 384]} to={[342, 438]} w={32} c={g.suitColor} end={g.trim} r={8} /><Limb from={[182, 384]} to={[138, 438]} w={32} c={g.suitColor} end={g.trim} r={8} /><g transform="translate(240 366)"><Bean g={g} badge={false} /></g><Nape g={g} x={240} y={214} s={1.5} /></>; },
  fly: (g) => { const boot = darker(g.suitColor, 0.4); return <><g transform="translate(346 262) rotate(-66)"><Limb from={[28, 112]} to={[46, 176]} c={g.suitColor} end={boot} r={7} /><Limb from={[-26, 112]} to={[-20, 198]} c={g.suitColor} end={boot} r={7} /><Bean g={g} /></g><Limb from={[340, 318]} to={[92, 352]} w={34} c={g.suitColor} end={g.trim} r={17} /><Head g={g} x={262} y={196} s={1.3} turn={-6} /></>; },
  land: (g) => { const boot = darker(g.suitColor, 0.4); return <><Limb from={[298, 404]} to={[372, 420]} c={g.suitColor} end={boot} r={7} /><Limb from={[222, 404]} to={[172, 424]} c={g.suitColor} end={boot} r={7} /><Limb from={[320, 336]} to={[388, 316]} w={32} c={g.suitColor} end={g.trim} r={8} /><g transform="translate(260 316) scale(1.04 .8)"><Bean g={g} /></g><Limb from={[204, 342]} to={[112, 418]} w={32} c={g.suitColor} end={g.trim} r={10} /><Head g={g} x={260} y={190} s={1.4} turn={-3} mood="smug" /></>; },
};
export function Chibi({ look, pose, size }: { look: HeroLook; pose: Pose; size?: number }) {
  const id = useId().replace(/[^a-z0-9]/gi, ""), g: Ctx = { ...look, id, url: (n: string) => `url(#${id}${n})` }, [w, h] = BOX[pose];
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 ${-TOP} ${w} ${h}`} width={size ?? w} height={((size ?? w) / w) * h} overflow="visible"><defs>
    {(["skin", "hair", "suit", "cape", "trim"] as const).map((n) => { const c = { skin: look.skin, hair: look.hair, suit: look.suitColor, cape: look.capeColor, trim: look.trim }[n]; return <linearGradient key={n} id={`${id}${n}`}><stop stopColor={c} /></linearGradient>; })}
    <linearGradient id={`${id}lens`}><stop stopColor="#fff" stopOpacity=".3" /></linearGradient><clipPath id={`${id}face`}><path d={HEAD} /></clipPath></defs>{VIEWS[pose](g)}</svg>;
}

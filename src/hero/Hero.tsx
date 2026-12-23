import { memo, useId, type ReactNode } from "react";
import { isCalm } from "../lib/juice";
import { EMBLEM, INK, darker, lighter, lum, mix } from "./art";
import { Hat } from "./Hats";
import type { HeroLook } from "./types";
import "./hero.css";

export type Mood = "idle" | "happy" | "shock" | "think" | "smug";
export type Pose = "stand" | "power" | "fly";
interface Props { look: HeroLook; size?: number; bust?: boolean; mood?: Mood; pose?: Pose; sticker?: boolean; still?: boolean; className?: string; }

const flip = "translate(400 0) scale(-1 1)";
const Two = ({ children }: { children: ReactNode }) => <><g>{children}</g><g transform={flip}>{children}</g></>;
const line = { fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/** A parametric chibi hero. Same look in, same drawing out, at any size. */
export const Hero = memo(function Hero({ look, size = 160, bust, mood = "idle", pose: posed, sticker, still, className = "" }: Props) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const pose = posed ?? (look.pose as Pose | undefined) ?? "stand";
  const live = !still && size >= 90 && !isCalm();
  const k = 0.93 + look.headW * 0.14;
  const vol = 0.94 + (look.volume ?? 0.5) * 0.12;
  const hj = look.hairStyle === "hijab";
  const g: Ctx = { ...look, id, url: (n) => `url(#${id}${n})` };
  const head = `translate(200 0) scale(${k.toFixed(3)} 1) translate(-200 0)`;
  const hairT = `translate(200 150) scale(${(k * vol).toFixed(3)} ${vol.toFixed(3)}) translate(-200 -150)`;
  return (
    <svg className={`hero ${live ? "hero-live" : ""} ${bust && !sticker ? "hero-bust" : ""} ${className}`} width={size} height={size} viewBox={bust ? (sticker ? "50 -14 300 300" : "62 -6 276 276") : sticker ? "-14 -18 428 428" : "-6 -10 412 412"} {...(still ? { "aria-hidden": true } : { role: "img", "aria-label": "Hero" })}>
      <defs>
        <radialGradient id={`${id}skin`} cx=".42" cy=".34" r=".78"><stop stopColor={lighter(look.skin, 0.2)} /><stop offset=".62" stopColor={look.skin} /><stop offset="1" stopColor={mix(look.skin, "#8C3F4A", 0.26)} /></radialGradient>
        <linearGradient id={`${id}hair`} x1=".2" y1="0" x2=".55" y2="1"><stop stopColor={lighter(look.hair, 0.17)} /><stop offset=".45" stopColor={look.hair} /><stop offset="1" stopColor={darker(look.hair, 0.3)} /></linearGradient>
        <linearGradient id={`${id}suit`} x1=".1" y1="0" x2=".8" y2="1">{look.suit === "foil" ? <><stop stopColor="#F6C6DC" /><stop offset=".3" stopColor="#C9B8F0" /><stop offset=".55" stopColor="#A9D8F0" /><stop offset=".78" stopColor="#CFF0DA" /><stop offset="1" stopColor="#F9E3B4" /></> : <><stop stopColor={lighter(look.suitColor, 0.24)} /><stop offset=".5" stopColor={look.suitColor} /><stop offset="1" stopColor={darker(look.suitColor, 0.2)} /></>}</linearGradient>
        <linearGradient id={`${id}cape`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={darker(look.capeColor, 0.3)} /><stop offset=".45" stopColor={look.capeColor} /><stop offset="1" stopColor={lighter(look.capeColor, 0.2)} /></linearGradient>
        <linearGradient id={`${id}trim`} x1="0" y1="0" x2="1" y2="1"><stop stopColor={lighter(look.trim, 0.5)} /><stop offset=".5" stopColor={look.trim} /><stop offset="1" stopColor={darker(look.trim, 0.2)} /></linearGradient>
        <linearGradient id={`${id}lens`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" stopOpacity=".5" /><stop offset=".4" stopColor="#fff" stopOpacity=".08" /><stop offset="1" stopColor="#CFE4FF" stopOpacity=".22" /></linearGradient>
        <clipPath id={`${id}torso`}><path d={TORSO} /></clipPath>
        <clipPath id={`${id}face`}><path d={HEAD} /></clipPath>
        {sticker && <filter id={`${id}cut`} x="-8%" y="-8%" width="116%" height="116%"><feMorphology in="SourceAlpha" operator="dilate" radius={size > 200 ? 7 : 4} result="fat" /><feGaussianBlur in="fat" stdDeviation="1" result="soft" /><feComponentTransfer in="soft" result="edge"><feFuncR type="linear" slope="0" intercept="1" /><feFuncG type="linear" slope="0" intercept="1" /><feFuncB type="linear" slope="0" intercept="1" /><feFuncA type="linear" slope="6" intercept="-1.6" /></feComponentTransfer><feDropShadow in="edge" dx="0" dy="5" stdDeviation="5" floodColor="#36204A" floodOpacity=".28" result="shade" /><feMerge><feMergeNode in="shade" /><feMergeNode in="SourceGraphic" /></feMerge></filter>}
      </defs>
      <g filter={sticker ? g.url("cut") : undefined} stroke={INK} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
        {look.cape !== "none" && <g className="hero-cape"><Cape g={g} /></g>}
        <g transform={hairT}><HairBack g={g} /></g>
        <Body g={g} pose={pose} />
        <g className="hero-head">
          {look.extra === "halo" && <g><ellipse cx="200" cy="14" rx="58" ry="13" stroke={INK} strokeWidth="15" fill="none" /><ellipse cx="200" cy="14" rx="58" ry="13" stroke="#F6D67E" strokeWidth="8" fill="none" /><path d="M156 8 C176 1 200 0 216 1" stroke="#FFF4CF" strokeWidth="3" fill="none" /></g>}
          <g transform={head}>
            {look.ears && !hj && <Two><path d="M106 152 C88 142 78 160 82 180 C85 197 98 203 110 194" fill={g.url("skin")} /><path d="M97 166 C90 166 90 182 99 185" {...line} stroke={mix(look.skin, "#6B2B3A", 0.5)} strokeWidth="3.5" /></Two>}
            <path d={HEAD} fill={g.url("skin")} />
            <g clipPath={g.url("face")} stroke="none">
              <path d="M88 60 H312 V116 C270 92 130 92 88 116Z" fill={mix(look.skin, "#7A3550", 0.45)} opacity=".38" />
              <path d="M96 190 C112 250 288 250 304 190 V262 H96Z" fill={mix(look.skin, "#8C3F5A", 0.35)} opacity=".3" />
              <Facial g={g} />
            </g>
            <path d={HEAD} fill="none" />
          </g>
          <Face g={g} mood={mood} />
          {look.glasses === "mask" && <Glasses g={g} />}
          <Eyes g={g} mood={mood} />
          {look.glasses !== "mask" && look.glasses !== "goggles" && <Glasses g={g} />}
          <g transform={hairT}><HairFront g={g} /></g>
          <Brows g={g} mood={mood} />
          {look.glasses === "goggles" && <Glasses g={g} />}
          <Extra g={g} />
        </g>
      </g>
    </svg>
  );
});

export interface Ctx extends HeroLook { id: string; url: (n: string) => string; }
export const HEAD = "M200 58 C262 58 304 102 304 160 C304 216 260 249 200 249 C140 249 96 216 96 160 C96 102 138 58 200 58Z";
const TORSO = "M160 234 C146 238 141 262 143 288 C144 306 148 318 151 326 L249 326 C252 318 256 306 257 288 C259 262 254 238 240 234Z";

/* Cape ------------------------------------------------------------------ */
function Cape({ g }: { g: Ctx }) {
  const d = darker(g.capeColor, 0.34), f = g.url("cape");
  if (g.cape === "short") return <><path d="M158 238 C128 262 108 296 100 328 C124 338 146 330 160 336 C186 346 214 346 240 336 C254 330 276 338 300 328 C292 296 272 262 242 238Z" fill={f} /><Two><path d="M142 268 C130 290 124 310 124 328" {...line} stroke={d} strokeWidth="4" /></Two></>;
  if (g.cape === "split") return <Two><path d="M160 238 C126 262 92 316 70 376 C92 372 102 384 118 372 C134 382 150 366 168 352 C186 318 186 272 184 240Z" fill={f} /><path d="M146 270 C126 304 112 338 106 366 M160 288 C150 316 142 338 138 360" {...line} stroke={d} strokeWidth="4" /></Two>;
  const royal = g.cape === "royal";
  return <>
    <path d="M160 236 C126 260 92 314 66 372 C84 384 104 372 122 382 C146 394 170 380 200 384 C230 380 254 394 278 382 C296 372 316 384 334 372 C308 314 274 260 240 236Z" fill={f} />
    <Two><path d="M144 268 C124 300 104 338 96 366 M154 292 C144 322 136 346 132 372" {...line} stroke={d} strokeWidth="4" /></Two>
    {royal && <><path d="M66 372 C84 384 104 372 122 382 C146 394 170 380 200 384 C230 380 254 394 278 382 C296 372 316 384 334 372" {...line} stroke={INK} strokeWidth="20" /><path d="M66 372 C84 384 104 372 122 382 C146 394 170 380 200 384 C230 380 254 394 278 382 C296 372 316 384 334 372" {...line} stroke="#FBF7F0" strokeWidth="12" /><g fill={INK} stroke="none">{[88, 118, 152, 248, 282, 312].map((x) => <ellipse key={x} cx={x} cy={x > 100 && x < 300 ? 382 : 376} rx="2.6" ry="4" />)}</g></>}
  </>;
}

/* Body ------------------------------------------------------------------ */
function Body({ g, pose }: { g: Ctx; pose: Pose }) {
  const s = g.url("suit"), t = g.url("trim"), dk = darker(g.suitColor, 0.36), lt = g.suit === "street" ? "#F4EFE6" : lighter(g.suitColor, 0.62);
  const gloves = ["cosmic", "night", "ember", "chip", "foil", "frost"].includes(g.suit);
  const hand = gloves ? (g.suit === "night" ? "#B9B4CF" : g.suit === "ember" ? t : lt) : g.url("skin");
  const boot = g.suit === "street" ? "#4A2F33" : g.suit === "steam" || g.suit === "leaf" ? "#6A4B35" : g.suit === "solar" ? "#FFFDF7" : darker(g.suitColor, g.suit === "frost" ? -0 : 0.16);
  const Arm = (
    <g>
      <path d="M160 238 C138 242 116 264 96 294 C92 302 104 316 114 314 C132 304 148 292 156 276Z" fill={s} />
      <path d="M110 272 L132 298" {...line} stroke={dk} strokeWidth="3" opacity=".6" />
      <path d="M103 306 C88 304 78 314 80 326 C82 337 96 341 105 334 C108 339 116 336 115 328 C119 322 116 310 103 306Z" fill={hand} />
      <path d="M104 283 C99 287 94 294 92 300 C98 312 106 318 116 320 C121 316 126 311 128 306Z" fill={g.suit === "street" ? "#F4EFE6" : lt} strokeWidth="5" />
      <path d="M99 290 C104 302 113 309 122 312" {...line} stroke={t} strokeWidth="4" />
    </g>
  );
  const Hip = (
    <g>
      <path d="M160 238 C136 240 108 260 98 284 C96 294 104 300 112 304 L146 318 L152 298 L132 288 C140 282 150 276 156 270Z" fill={s} />
      <path d="M118 296 L142 306 L137 321 L112 309Z" fill={lt} strokeWidth="5" /><path d="M140 304 C152 302 158 310 155 319 C150 326 140 326 134 320Z" fill={hand} />
    </g>
  );
  const Fly = (
    <g>
      <path d="M160 240 C134 248 108 244 84 226 C74 220 64 236 72 246 C96 272 132 282 156 274Z" fill={s} />
      <path d="M96 230 L80 256 C72 252 66 246 62 240 L78 216Z" fill={lt} strokeWidth="5" /><path d="M66 238 C50 240 42 226 48 214 C54 202 72 202 78 214 C80 224 76 234 66 238Z" fill={hand} /><path d="M56 214 C62 218 66 222 68 228" {...line} strokeWidth="3" />
    </g>
  );
  const Leg = (
    <g>
      <path d="M150 318 C148 334 147 344 148 356 L195 356 L200 330 L200 318Z" fill={g.suit === "street" ? "#343C5A" : g.suit === "leaf" ? "#6F9A5C" : s} />
      <path d="M147 346 C146 360 134 368 131 380 C130 388 137 391 148 391 L188 391 C196 391 197 387 196 380 L195 346Z" fill={boot} />
      <path d="M144 343 C160 351 180 351 198 344 L197 356 C180 361 162 361 146 355Z" fill={t} strokeWidth="4.5" />
      <path d="M134 383 H195" {...line} stroke={mix(boot === "#FFFDF7" ? "#EBA94A" : darker(g.suitColor, 0.5), INK, 0.2)} strokeWidth="4" />
      <path d="M150 368 C146 370 143 374 142 377" {...line} stroke="#fff" strokeWidth="4" opacity=".5" />
    </g>
  );
  return (
    <g className="hero-body">
      <Two>{Leg}</Two>
      {pose === "fly" ? <><g>{Arm}</g><g transform={flip}>{Fly}</g></> : <Two>{pose === "power" ? Hip : Arm}</Two>}
      <path d={TORSO} fill={s} />
      <g clipPath={g.url("torso")}><Suit g={g} dk={dk} lt={lt} t={t} /></g>
      <path d={TORSO} fill="none" />
      <Outer g={g} t={t} lt={lt} dk={dk} />
      {g.cape !== "none" && g.suit !== "street" && <Two><path d="M172 231 C158 231 147 238 141 250 C152 252 164 248 178 240Z" fill={g.url("cape")} strokeWidth="5" /></Two>}
    </g>
  );
}

const Plate = ({ g, y = 276, r = 1, fill }: { g: Ctx; y?: number; r?: number; fill?: string }) => {
  const dark = lum(g.trim) < 0.55;
  return <g transform={`translate(200 ${y}) scale(${r})`}><path d="M-21 -19 H21 L26 -3 C21 12 11 20 0 25 C-11 20 -21 12 -26 -3Z" fill={fill ?? g.url("trim")} strokeWidth="5" /><path d={EMBLEM[g.emblem]} fillRule="evenodd" transform="translate(0 0) scale(.78)" fill={dark ? "#FFF6DC" : darker(g.suitColor, lum(g.suitColor) > 0.6 ? 0.62 : 0.3)} stroke="none" /><path d="M-16 -13 H-4" {...line} stroke="#fff" strokeWidth="3.5" opacity=".75" /></g>;
};
const Belt = ({ t, c, dk }: { t: string; c: string; dk: string }) => <g><path d="M140 306 C166 314 234 314 260 306 V321 C234 329 166 329 140 321Z" fill={c} strokeWidth="4.5" /><path d="M186 306 H214 L218 317 L200 330 L182 317Z" fill={t} strokeWidth="4.5" /><path d="M160 311 V324 M240 311 V324" {...line} stroke={dk} strokeWidth="4" /></g>;

/** Everything drawn on the chest. */
function Suit({ g, dk, lt, t }: { g: Ctx; dk: string; lt: string; t: string }) {
  const c = g.suitColor;
  switch (g.suit) {
    case "street": return <><path d="M154 228 L200 310 L246 228 V340 H262 V228Z M154 228 H138 V340 H200" fill="none" stroke="none" />{[150, 162, 174, 226, 238, 250].map((x) => <path key={x} d={`M${x} 230 V330`} stroke={lighter(c, 0.3)} strokeWidth="1.8" />)}<path d="M172 226 L200 300 L228 226Z" fill="#FBF8F1" strokeWidth="4.5" /><path d="M193 244 H207 L213 288 L200 306 L187 288Z" fill={g.capeColor} strokeWidth="4" /><path d="M190 236 H210 L206 250 H194Z" fill={lighter(g.capeColor, 0.15)} strokeWidth="4" /><Two><path d="M172 228 L160 246 L172 252 L166 260 L199 312" fill={darker(c, 0.18)} strokeWidth="4.5" /></Two><circle cx="200" cy="320" r="3" fill={t} strokeWidth="2.5" /></>;
    case "leaf": return <><path d="M143 230 L200 262 L257 230 V214 H143Z" fill={g.trim} strokeWidth="4.5" />{[[160, 292, -30], [240, 292, 30], [168, 268, -10], [232, 268, 10]].map(([x, y, r]) => <path key={x} transform={`translate(${x} ${y}) rotate(${r})`} d="M0 10 C-9 2 -7 -8 0 -13 C7 -8 9 2 0 10 M0 10 V-6" fill={lighter(g.trim, 0.2)} strokeWidth="2.6" />)}<Belt t={t} c={darker(c, 0.3)} dk={dk} /></>;
    case "tide": return <><path d="M138 292 C150 278 160 278 168 288 C176 298 186 298 192 288 C200 278 210 278 218 288 C226 298 236 298 242 288 C250 278 256 280 264 290 V332 H138Z" fill={lt} strokeWidth="4" /><path d="M150 300 C158 292 164 294 170 300 M212 300 C220 292 226 294 232 300" {...line} stroke={c} strokeWidth="3.5" /><Belt t={t} c={darker(c, 0.2)} dk={dk} /></>;
    case "frost": return <><path d="M140 262 C166 280 182 270 200 290 C218 270 234 280 260 262 V340 H140Z" fill={lt} strokeWidth="4" /><Belt t={t} c={darker(c, 0.18)} dk={dk} /></>;
    case "ember": return <><path d="M140 332 C146 304 158 308 156 288 C170 296 170 310 178 312 C182 298 190 294 188 276 C204 288 206 300 212 310 C220 306 222 294 230 288 C234 304 250 304 260 332Z" fill={t} strokeWidth="4" /><path d="M160 330 C164 318 170 318 172 310 C180 318 184 322 186 330Z M208 330 C212 320 220 318 222 310 C230 318 234 322 236 330Z" fill="#FCE3A0" stroke="none" /><Belt t={t} c={darker(c, 0.32)} dk={dk} /></>;
    case "steam": return <><path d="M150 228 L172 330 M250 228 L228 330" stroke={darker(c, 0.42)} strokeWidth="13" fill="none" /><path d="M150 228 L172 330 M250 228 L228 330" stroke={lighter(c, 0.1)} strokeWidth="3" strokeDasharray="1 9" fill="none" />{[[160, 292, 9], [243, 268, 8]].map(([x, y, r]) => <g key={x} transform={`translate(${x} ${y})`}><circle r={r} fill={t} strokeWidth="3.5" /><circle r={r + 3.4} fill="none" stroke={g.trim} strokeWidth="4" strokeDasharray="4 4.4" /><circle r="2.6" fill={INK} stroke="none" /></g>)}<Belt t={t} c={darker(c, 0.42)} dk={dk} /></>;
    case "solar": return <><path d="M140 228 L170 262 L164 330 H138Z M260 228 L230 262 L236 330 H262Z" fill={g.trim} strokeWidth="4" />{Array.from({ length: 12 }, (_, i) => <path key={i} d="M200 246 L205 232 L195 232Z" transform={`rotate(${i * 30} 200 276)`} fill={darker(g.trim, 0.06)} stroke="none" />)}<Belt t={t} c={darker(g.trim, 0.12)} dk={dk} /></>;
    case "crystal": return <><path d="M140 232 L172 262 L150 300Z M260 232 L228 262 L250 300Z M172 262 L200 240 L228 262 L200 306Z M150 300 L172 262 L200 306 L176 332Z M250 300 L228 262 L200 306 L224 332Z" fill={lt} fillOpacity=".55" strokeWidth="3" stroke={darker(c, 0.3)} /><path d="M140 232 L172 262 L150 300Z M228 262 L200 306 L250 300Z" fill={g.trim} fillOpacity=".75" stroke="none" /><Belt t={t} c={darker(c, 0.3)} dk={dk} /></>;
    case "cosmic": return <><circle cx="164" cy="262" r="34" fill="#6E5BB8" opacity=".5" stroke="none" /><circle cx="240" cy="302" r="30" fill="#3E7DB4" opacity=".5" stroke="none" />{[[156, 252, 3], [168, 296, 2.4], [236, 250, 2.4], [248, 286, 3], [178, 244, 1.8], [226, 300, 2], [154, 278, 1.8]].map(([x, y, r]) => <circle key={`${x}`} cx={x} cy={y} r={r} fill="#FFF3CF" stroke="none" />)}<path d="M160 236 L176 262 L156 296 M240 236 L224 262 L244 296" {...line} stroke={g.trim} strokeWidth="3" /><Belt t={t} c="#8FB8DE" dk={dk} /></>;
    case "night": return <><path d="M200 230 V332" stroke={dk} strokeWidth="4" /><path d="M200 230 C188 262 188 300 190 332 H138 V230Z" fill={darker(c, 0.16)} strokeWidth="4" />{[[158, 262], [168, 292], [240, 256], [232, 294], [250, 280]].map(([x, y]) => <path key={x} transform={`translate(${x} ${y}) scale(.26)`} d="M0 -15 L4 -4 L15 0 L4 4 L0 15 L-4 4 L-15 0 L-4 -4Z" fill="#E9E4FA" stroke="none" />)}{[250, 270, 292].map((y) => <circle key={y} cx="208" cy={y} r="3" fill={t} strokeWidth="2.4" />)}<Belt t={t} c={darker(c, 0.4)} dk={dk} /></>;
    case "foil": return <><path d="M140 300 L230 226 H262 L140 330Z M196 332 L262 276 V300 L224 332Z" fill="#fff" opacity=".45" stroke="none" /><path d="M150 236 L200 262 L250 236" {...line} stroke="#fff" strokeWidth="6" /><Belt t="#FFFFFF" c="#E9DDF8" dk="#9A86CF" /></>;
    case "chip": return <><path d="M140 246 L200 280 L260 246 V230 H140Z" fill="#FFFFFF" strokeWidth="4.5" /><path d="M148 330 L160 300 M170 330 L180 300 M252 330 L240 300 M230 330 L220 300" {...line} stroke="#fff" strokeWidth="6" opacity=".85" /><Belt t={t} c="#28517F" dk={dk} /></>;
    case "rose": return <><path d="M138 246 L200 276 L262 246 L262 262 L200 296 L138 262Z" fill="#FFF8F0" strokeWidth="4" /><path d="M138 262 L200 296 L262 262" {...line} stroke={g.trim} strokeWidth="4" /><path d="M176 300 L172 330 M224 300 L228 330" {...line} stroke={dk} strokeWidth="3" /><Belt t={t} c="#FFF8F0" dk={darker(g.trim, 0.1)} /></>;
    default: return <><path d="M138 228 L168 228 L186 300 L178 332 H138Z M262 228 L232 228 L214 300 L222 332 H262Z" fill={darker(c, 0.2)} strokeWidth="4" /><path d="M168 228 L186 300 M232 228 L214 300" {...line} stroke={lighter(c, 0.6)} strokeWidth="3" /><Belt t={t} c={lt} dk={dk} /></>;
  }
}

/** Pauldrons, scarves, skirts and the emblem, which may poke outside the torso. */
function Outer({ g, t, lt, dk }: { g: Ctx; t: string; lt: string; dk: string }) {
  const Pad = ({ d, f = t, extra }: { d: string; f?: string; extra?: ReactNode }) => <Two><path d={d} fill={f} strokeWidth="5" />{extra}</Two>;
  switch (g.suit) {
    case "street": return <Two><path d="M214 262 h20 l-3 9 h-14Z" fill="#F4EFE6" strokeWidth="3.4" /></Two>;
    case "leaf": return <><Pad d="M168 236 C146 226 124 236 116 256 C132 252 138 262 152 262 C160 256 166 246 168 236Z" f={g.trim} extra={<path d="M160 238 C146 238 134 244 126 252" {...line} stroke={darker(g.trim, 0.3)} strokeWidth="3" />} /><path d="M146 322 L156 344 L168 326 L180 350 L200 328 L220 350 L232 326 L244 344 L254 322Z" fill={g.trim} strokeWidth="4.5" /><Plate g={g} r={0.86} /></>;
    case "tide": return <><Pad d="M170 236 C150 224 124 234 120 262 C132 268 148 264 158 256 C166 250 170 244 170 236Z" extra={<path d="M160 238 L146 258 M150 236 L132 256 M166 242 L158 254" {...line} stroke={darker(g.trim, 0.25)} strokeWidth="3" />} /><Plate g={g} r={0.9} y={272} /></>;
    case "frost": return <><Pad d="M168 236 C146 228 126 238 122 258 C136 266 152 262 160 254Z" f={lt} /><path d="M148 240 C166 262 234 262 252 240 C250 232 240 228 232 228 H168 C160 228 150 232 148 240Z" fill={lighter(g.capeColor, 0.1)} strokeWidth="5" /><path d="M160 244 C180 254 216 254 238 244" {...line} stroke={dk} strokeWidth="3" opacity=".6" /><path d="M232 246 C246 262 268 258 282 274 C266 278 262 288 250 284 C238 276 230 264 226 252Z" fill={lighter(g.capeColor, 0.1)} strokeWidth="5" /><Plate g={g} y={280} r={0.82} /></>;
    case "ember": return <><Pad d="M172 236 C150 218 128 230 112 224 C120 234 112 242 116 252 C126 250 124 264 140 262 C156 260 168 250 172 236Z" extra={<path d="M160 240 C150 238 142 244 132 244" {...line} stroke="#FCE3A0" strokeWidth="5" />} /><Plate g={g} r={0.86} y={266} /></>;
    case "steam": return <><Pad d="M170 236 C150 226 124 236 122 262 C138 268 156 262 166 250Z" extra={<><circle cx="138" cy="250" r="3" fill={INK} stroke="none" /><circle cx="152" cy="242" r="3" fill={INK} stroke="none" /></>} /><Plate g={g} r={0.84} y={270} /></>;
    case "solar": return <><Pad d="M172 236 C152 222 122 232 118 262 C134 268 158 262 168 250Z" extra={<path d="M160 240 C146 238 134 246 130 256" {...line} stroke="#FFF6DC" strokeWidth="5" />} /><path d="M176 322 L200 352 L224 322Z" fill={g.trim} strokeWidth="5" /><circle cx="200" cy="276" r="25" fill={t} strokeWidth="5" /><path d={EMBLEM[g.emblem]} transform="translate(200 276) scale(.8)" fillRule="evenodd" fill="#fff" stroke={darker(g.trim, 0.4)} strokeWidth="2" /></>;
    case "crystal": return <><Pad d="M172 238 L150 222 L132 236 L112 230 L120 258 L144 264 L166 252Z" f={g.trim} extra={<path d="M150 222 L146 260 M132 236 L144 262" {...line} stroke="#fff" strokeWidth="3" opacity=".8" />} /><path d="M150 322 L160 344 L178 330 L200 356 L222 330 L240 344 L250 322Z" fill={g.url("suit")} strokeWidth="4.5" /><Plate g={g} r={0.86} y={270} /></>;
    case "night": return <><path d="M146 240 C164 258 236 258 254 240 C252 230 242 226 232 226 H168 C158 226 148 230 146 240Z" fill={darker(g.capeColor, 0.1)} strokeWidth="5" /><Plate g={g} r={0.78} y={284} /></>;
    case "cosmic": return <><Pad d="M170 236 C148 224 122 236 120 264 C138 270 158 262 168 248Z" f={g.url("suit")} extra={<path transform="translate(142 249) scale(.42)" d={EMBLEM.star} fill={g.trim} stroke="none" />} /><Plate g={g} y={272} /></>;
    case "foil": case "chip": return <><Pad d="M172 236 C150 222 122 234 120 264 C138 270 160 262 170 248Z" f={g.suit === "foil" ? "#F4EAFB" : "#fff"} extra={g.suit === "chip" ? <path d="M136 236 L142 262 M154 230 L158 254" {...line} stroke="#4B79AF" strokeWidth="7" /> : <path d="M156 236 C144 238 136 246 132 254" {...line} stroke="#C9B8F0" strokeWidth="5" />} /><Plate g={g} y={272} /></>;
    default: return <><Pad d="M170 236 C150 226 126 236 122 260 C138 266 156 260 166 250Z" f={lt} extra={<path d="M126 257 C138 262 152 258 162 249" {...line} stroke={g.trim} strokeWidth="4" />} /><Plate g={g} y={274} /></>;
  }
}

/* Hair ------------------------------------------------------------------ */
const Gloss = ({ g, d }: { g: Ctx; d: string }) => <path d={d} fill={lighter(g.hair, lum(g.hair) < 0.3 ? 0.36 : 0.5)} opacity=".46" stroke="none" />;
const Strand = ({ g, d, w = 3 }: { g: Ctx; d: string; w?: number }) => <path d={d} {...line} stroke={darker(g.hair, 0.55)} strokeWidth={w} opacity=".7" />;
const Blob = ({ c, fill }: { c: number[][]; fill: string }) => <><g>{c.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={INK} stroke={INK} strokeWidth="6" />)}</g><g stroke="none">{c.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r + 0.2} fill={fill} />)}</g></>;
const ring = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number, r: number) => Array.from({ length: n }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / (n - 1)) * Math.PI) / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a), r + (i % 2) * r * 0.14]; });
const LOCS = [[94, 118, 82, 212], [104, 98, 96, 232], [114, 92, 112, 246]];

export function HairBack({ g }: { g: Ctx }) {
  const f = g.url("hair"), d = darker(g.hair, 0.35);
  switch (g.hairStyle) {
    case "curtain": return <Two><path d="M112 96 C82 150 92 190 86 220 C82 236 74 240 66 242 C78 252 92 250 98 244 C98 256 92 262 88 266 C104 268 118 260 122 250 C124 258 122 264 120 268 C134 264 142 254 144 242 L160 150Z" fill={d} /></Two>;
    case "bob": return <path d="M200 44 C112 44 84 116 82 176 C80 216 82 238 90 250 C120 262 280 262 310 250 C318 238 320 216 318 176 C316 116 288 44 200 44Z" fill={d} />;
    case "long": return <><path d="M200 36 C104 34 80 112 80 168 C80 204 58 214 60 238 C52 240 44 236 40 228 C42 250 54 260 66 258 C60 274 70 290 86 292 C104 298 128 292 138 282 L262 282 C272 292 296 298 314 292 C330 290 340 274 334 258 C346 260 358 250 360 228 C356 236 348 240 340 238 C342 214 320 204 320 168 C320 112 296 34 200 36Z" fill={d} /><Two><Strand g={g} d="M92 214 C80 236 90 252 82 276 M112 230 C104 250 112 266 106 284" /></Two></>;
    case "bangs": return <><path d="M200 40 C104 40 78 112 78 178 C78 226 76 262 80 290 C110 302 140 298 152 290 L248 290 C260 298 290 302 320 290 C324 262 322 226 322 178 C322 112 296 40 200 40Z" fill={d} /><Two><Strand g={g} d="M92 220 V284 M108 230 V290" /></Two></>;
    case "pony": return <><path d="M262 74 C300 40 366 74 368 142 C370 190 346 214 352 250 C330 252 312 232 312 204 C312 160 306 128 270 108Z" fill={f} /><Strand g={g} d="M296 82 C334 104 344 150 334 210 M318 88 C352 118 354 160 346 200" /><path d="M262 82 L282 66 L298 88 L276 106Z" fill={g.trim} strokeWidth="5" /></>;
    case "bun": return <><circle cx="200" cy="34" r="36" fill={f} /><Strand g={g} d="M178 22 C194 10 218 14 224 34 M184 44 C196 54 214 50 218 42" /><Gloss g={g} d="M174 26 C178 12 192 6 204 6 C194 12 186 20 182 32Z" /></>;
    case "afro": return <><Blob c={[...ring(200, 142, 118, 116, 160, 380, 15, 27), [200, 120, 104]]} fill={darker(g.hair, 0.14)} /></>;
    case "curly": return <Blob c={[...ring(200, 150, 108, 100, 168, 372, 13, 21), [120, 224, 18], [280, 224, 18], [200, 130, 92]]} fill={d} />;
    case "locs": return <Two>{LOCS.map(([x, y, X, Y], i) => <g key={i}><path d={`M${x} ${y} C${x - 14} ${y + 50} ${X - 6} ${Y - 40} ${X} ${Y}`} {...line} strokeWidth="28" /><path d={`M${x} ${y} C${x - 14} ${y + 50} ${X - 6} ${Y - 40} ${X} ${Y}`} {...line} stroke={i % 2 ? g.hair : d} strokeWidth="17" /></g>)}</Two>;
    case "hijab": return <path d="M200 34 C112 34 78 100 80 168 C82 218 92 250 126 268 C150 284 250 284 274 268 C308 250 318 218 320 168 C322 100 288 34 200 34Z" fill={d} />;
    default: return null;
  }
}

export function HairFront({ g }: { g: Ctx }) {
  const f = g.url("hair");
  const S = ({ d }: { d: string }) => <path d={d} fill={f} />;
  switch (g.hairStyle) {
    case "bald": return <path d="M150 82 C164 72 182 68 198 68" {...line} stroke="#fff" strokeWidth="8" opacity=".45" />;
    case "buzz": return <><S d="M97 146 C94 92 136 52 200 52 C264 52 306 92 303 146 C298 134 294 124 290 116 C262 104 232 100 200 100 C168 100 138 104 110 116 C106 124 102 134 97 146Z" /><g fill={lighter(g.hair, 0.3)} stroke="none" opacity=".5">{Array.from({ length: 34 }, (_, i) => <circle key={i} cx={118 + ((i * 41) % 166)} cy={66 + ((i * 17) % 34) + Math.abs(118 + ((i * 41) % 166) - 200) * 0.12} r="1.7" />)}</g></>;
    case "crop": return <><S d="M94 160 C82 122 88 84 120 62 C148 38 196 30 236 40 C280 48 310 82 312 124 C313 138 310 150 306 160 C300 150 297 138 293 124 C283 122 273 114 266 105 C262 116 252 123 240 126 C236 118 233 111 230 105 C222 117 206 125 190 128 C187 121 185 114 184 107 C172 120 152 130 132 133 C116 136 104 146 94 160Z" /><Gloss g={g} d="M122 92 C132 72 156 58 178 56 C164 66 154 78 152 92 C146 84 134 84 122 92Z M206 54 C230 54 250 62 262 78 C248 74 238 76 230 86 C226 72 218 62 206 54Z" /><Strand g={g} d="M184 107 C182 92 186 80 194 68 M266 105 C262 92 254 82 244 74 M132 132 C132 116 140 102 152 92" /></>;
    case "quiff": return <><S d="M96 160 C88 130 92 106 106 92 C98 62 126 34 166 38 C190 12 256 14 284 48 C302 66 314 98 310 128 C310 142 308 152 305 160 C299 150 296 138 292 124 C278 110 260 102 238 104 C200 110 160 110 134 100 C116 112 104 134 96 160Z" /><Gloss g={g} d="M130 74 C142 54 162 48 184 52 C168 62 160 76 158 92 C150 82 142 76 130 74Z M200 42 C228 32 254 40 268 58 C246 56 230 66 220 84 C218 66 212 52 200 42Z" /><Strand g={g} d="M106 92 C112 98 122 101 134 100 M166 38 C152 52 150 78 162 104 M238 104 C240 84 254 70 272 66" /></>;
    case "side": return <><S d="M94 168 C80 120 92 68 138 46 C190 22 266 34 296 78 C312 102 314 136 306 166 C301 150 297 136 291 124 C262 122 214 112 162 82 C152 108 128 128 106 134 C101 144 98 156 94 168Z" /><Gloss g={g} d="M186 60 C226 50 266 66 282 98 C262 90 244 90 228 98 C220 80 206 68 186 60Z M108 104 C112 84 126 68 142 60 C136 74 134 88 136 100 C126 98 116 100 108 104Z" /><Strand g={g} d="M162 82 C160 66 166 54 176 46 M192 98 C216 110 248 116 276 116 M172 76 C196 72 224 80 240 96" /></>;
    case "spiky": return <><S d="M94 160 C88 142 86 128 72 116 L95 112 C88 98 82 86 72 74 L104 78 C103 60 102 48 98 32 L130 54 C138 38 146 26 158 14 L168 42 C180 26 194 14 210 6 L212 38 C226 24 242 18 260 16 L254 46 C270 38 286 38 304 42 L284 66 C300 70 312 78 324 90 L300 96 C310 106 318 116 324 130 L307 130 C310 142 309 152 305 160 C299 148 296 136 292 124 L272 106 L260 130 L240 104 L220 132 L200 104 L178 132 L160 104 L140 130 L126 110 C112 124 102 142 94 160Z" /><Gloss g={g} d="M124 92 C130 76 142 66 156 60 L160 92 L144 82Z M206 54 L232 58 L240 86 L222 74 L212 92Z" /><Strand g={g} d="M168 42 L176 66 M212 38 L212 62 M254 46 L242 66 M130 54 L144 74" /></>;
    case "curtain": return <><Two><path d="M202 62 C176 30 118 38 98 82 C82 108 80 140 84 160 C82 172 72 180 60 180 C72 191 86 190 95 184 C96 198 88 208 76 214 C92 220 108 212 115 198 C106 178 110 160 118 148 C116 156 116 160 117 166 C144 154 164 132 171 110 C176 98 188 92 202 94Z" fill={f} /></Two><path d="M200 66 V90" stroke={INK} strokeWidth="5" /><Gloss g={g} d="M110 98 C118 74 142 58 168 60 C150 70 140 84 138 100 C130 92 120 92 110 98Z M232 60 C258 58 282 74 290 98 C280 92 270 92 262 100 C260 84 250 70 232 60Z" /><Two><Strand g={g} d="M190 78 C166 76 142 98 130 132 M96 184 C98 172 98 160 100 148 M176 60 C150 62 122 88 112 124" /></Two></>;
    case "bob": return <><S d="M90 226 C70 130 98 40 196 38 C302 38 330 130 310 226 C300 236 282 230 279 216 C290 182 288 150 277 122 C240 122 190 108 166 82 C152 110 132 126 121 132 C110 156 112 184 121 216 C118 230 100 236 90 226Z" /><Gloss g={g} d="M104 122 C108 92 124 70 146 60 C136 78 134 96 138 110 C128 108 114 112 104 122Z M200 56 C240 52 276 74 290 112 C272 98 252 96 236 102 C230 82 218 66 200 56Z" /><Strand g={g} d="M166 82 C164 66 170 54 180 46 M102 150 C98 180 100 204 106 224 M298 150 C302 180 300 204 294 224" /></>;
    case "long": return <><Two><path d="M202 60 C172 30 112 42 96 92 C84 120 82 152 86 186 C86 212 72 226 74 246 C80 270 106 276 122 268 C110 250 120 232 117 206 C111 180 111 160 121 142 C152 130 184 108 202 82Z" fill={f} /></Two><path d="M200 62 V80" stroke={INK} strokeWidth="5" /><Gloss g={g} d="M104 112 C110 82 134 62 162 60 C144 74 136 90 136 108 C124 102 112 104 104 112Z M238 60 C266 62 290 82 296 112 C288 104 276 102 264 108 C264 90 256 74 238 60Z M92 196 C98 208 98 222 92 236 C88 226 86 210 92 196Z" /><Two><Strand g={g} d="M188 74 C158 80 128 104 112 136 M100 150 C96 180 104 204 98 232 C96 246 100 256 106 262 M174 58 C140 66 112 94 102 128" /></Two></>;
    case "bangs": return <><S d="M90 204 C72 116 104 38 200 36 C296 38 328 116 310 204 C300 188 295 164 291 142 C262 150 232 152 200 152 C168 152 138 150 109 142 C105 164 100 188 90 204Z" /><Gloss g={g} d="M118 92 C150 78 250 78 282 92 L276 110 L262 98 L246 112 L230 98 L212 112 L194 98 L176 112 L158 98 L142 112 L126 100Z" /><Strand g={g} d="M150 118 V146 M176 122 V150 M200 120 V150 M224 122 V150 M250 118 V146 M126 114 L122 142 M274 114 L278 142" /></>;
    case "curly": return <><Blob c={[...ring(200, 134, 92, 66, 186, 354, 9, 21), [112, 122, 17], [288, 122, 17], [140, 92, 24], [172, 84, 26], [206, 80, 27], [238, 86, 25], [266, 96, 22], [104, 146, 13], [296, 146, 13]]} fill={f} /><g opacity=".75">{[[126, 80], [160, 58], [200, 50], [240, 58], [272, 82], [148, 94], [184, 86], [222, 88], [256, 98]].map(([x, y]) => <Strand key={x} g={g} d={`M${x - 9} ${y + 5} C${x - 10} ${y - 9} ${x + 9} ${y - 10} ${x + 9} ${y + 3} C${x + 8} ${y + 10} ${x - 1} ${y + 9} ${x} ${y + 2}`} />)}</g><Gloss g={g} d="M142 66 C150 56 160 52 170 52 C162 58 156 66 154 74Z M212 48 C224 48 236 54 242 62 C232 60 222 60 216 64Z" /></>;
    case "afro": return <><Blob c={[...ring(200, 112, 84, 30, 188, 352, 8, 22), [106, 118, 16], [294, 118, 16], [150, 76, 34], [200, 66, 40], [250, 76, 34]]} fill={f} /><g opacity=".55">{[[130, 60], [168, 34], [212, 28], [254, 42], [284, 74], [118, 96], [160, 78], [204, 70], [246, 82]].map(([x, y]) => <Strand key={x} g={g} d={`M${x - 7} ${y} a7 7 0 1 1 9 6`} />)}</g><Gloss g={g} d="M120 50 C138 26 168 14 198 14 C174 26 154 42 144 62 C138 54 130 50 120 50Z" /></>;
    case "bun": case "pony": return <><S d="M95 164 C84 96 128 48 200 48 C272 48 316 96 305 164 C297 134 276 108 204 98 C126 108 104 134 95 164Z" /><Gloss g={g} d="M120 98 C136 74 164 62 192 62 C170 72 154 84 148 98 C140 92 130 92 120 98Z" /><Strand g={g} d="M118 118 C140 82 172 64 200 58 M150 102 C166 80 184 68 200 60 M282 118 C260 82 228 64 200 58 M250 102 C234 80 216 68 200 60" /></>;
    case "locs": return <><S d="M95 150 C90 92 134 44 200 44 C266 44 310 92 305 150 C296 132 284 118 270 110 C246 100 154 100 130 110 C116 118 104 132 95 150Z" /><Two><Strand g={g} d="M196 50 C176 62 160 80 152 102 M180 50 C150 62 130 86 122 112 M160 56 C134 70 114 94 106 124" w={4} /></Two><Gloss g={g} d="M128 84 C140 68 158 58 174 56 C162 66 152 78 150 90 C142 84 136 82 128 84Z" /><Two><g><path d="M104 118 C88 150 92 176 90 202" {...line} strokeWidth="28" /><path d="M104 118 C88 150 92 176 90 202" {...line} stroke={g.hair} strokeWidth="17" /><path d="M96 146 h-6 M91 168 h-6 M91 188 h-6" {...line} stroke={lighter(g.hair, 0.35)} strokeWidth="3" /><path d="M82 192 h15" stroke={g.trim} strokeWidth="6" /></g></Two></>;
    case "hijab": return <><path fillRule="evenodd" d="M200 36 C116 34 80 96 82 166 C84 222 106 262 142 276 C172 290 228 290 258 276 C294 262 316 222 318 166 C320 96 284 34 200 36Z M200 90 C250 90 282 122 282 168 C282 214 248 241 200 241 C152 241 118 214 118 168 C118 122 150 90 200 90Z" fill={f} /><Strand g={g} d="M104 112 C122 76 160 58 206 60 M96 196 C106 232 128 256 166 266 M304 190 C296 226 268 252 224 262 M130 258 C166 276 220 274 262 246" /><Gloss g={g} d="M112 100 C126 70 160 54 192 54 C164 64 142 80 132 100 C126 96 118 96 112 100Z" /><circle cx="286" cy="238" r="7" fill={g.trim} strokeWidth="4" /></>;
    default: return null;
  }
}

/* Face ------------------------------------------------------------------ */
export function Face({ g, mood }: { g: Ctx; mood: Mood }) {
  const warm = mix(g.skin, "#D9536F", 0.55), deep = mix(g.skin, "#5A2030", 0.62);
  const m = mood === "happy" ? "laugh" : mood === "shock" ? "oh" : mood === "smug" ? "smirk" : mood === "think" ? "small" : g.mouth;
  const lip = { ...line, stroke: INK, strokeWidth: 5.5 };
  return (
    <g>
      <g stroke="none"><ellipse cx="136" cy="201" rx="20" ry="12" fill={warm} opacity={g.blush * 0.75} /><ellipse cx="264" cy="201" rx="20" ry="12" fill={warm} opacity={g.blush * 0.75} />{g.freckles && [[128, 198], [138, 204], [146, 197], [254, 197], [262, 204], [272, 198]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.2" fill={deep} opacity=".55" />)}</g>
      <path d="M191 190 C196 196 204 196 209 190" {...line} stroke={deep} strokeWidth="4.5" />
      {m === "smile" && <path d="M160 212 C176 226 224 226 240 212 M157 209 C158 212 160 214 163 215 M243 209 C242 212 240 214 237 215" {...lip} />}
      {m === "small" && <path d="M186 216 C194 221 206 221 214 216" {...lip} />}
      {m === "calm" && <path d="M178 217 H222" {...lip} />}
      {m === "smirk" && <path d="M172 219 C192 224 220 220 236 207 M233 203 C237 204 240 207 240 211" {...lip} />}
      {m === "oh" && <ellipse cx="200" cy="218" rx="10" ry="12" fill="#7A2B3E" strokeWidth="5" />}
      {(m === "grin" || m === "laugh" || m === "tongue") && <g><path d={m === "laugh" ? "M160 205 C184 211 216 211 240 205 C240 230 222 241 200 241 C178 241 160 230 160 205Z" : "M164 208 C186 213 214 213 236 208 C234 226 218 234 200 234 C182 234 166 226 164 208Z"} fill="#7A2B3E" strokeWidth="5" /><path d={m === "laugh" ? "M165 208 C186 213 214 213 235 208 L232 218 C212 221 188 221 168 218Z" : "M169 210.500 C188 215 212 215 231 210.500 L228 219 C212 222 188 222 172 219Z"} fill="#fff" stroke="none" />{m !== "grin" && <path d={m === "laugh" ? "M182 235 C188 226 212 226 218 235 C208 239 192 239 182 235Z" : "M188 224 H214 V236 C214 247 188 247 188 236Z"} fill="#E9839A" stroke={m === "tongue" ? INK : "none"} strokeWidth="4" />}</g>}
    </g>
  );
}

export function Eyes({ g, mood }: { g: Ctx; mood: Mood }) {
  const e = mood === "happy" ? "happy" : mood === "shock" ? "wide" : g.eyes;
  const c = g.eyeColor ?? "#3B2A26", look = mood === "think" ? -3 : 0;
  const Eye = ({ x, side }: { x: number; side: -1 | 1 }) => {
    if (e === "happy" || (e === "wink" && side === 1)) return <path d={`M${x - 15} 172 C${x - 8} 158 ${x + 8} 158 ${x + 15} 172`} {...line} strokeWidth="6.5" />;
    if (e === "dot" || e === "wink" || e === "lash") return <g><ellipse cx={x} cy={166 + look} rx="10" ry="15" fill={INK} stroke="none" /><circle cx={x + 3.6} cy={160 + look} r="4" fill="#fff" stroke="none" /><circle cx={x - 3.4} cy={173 + look} r="2" fill="#fff" stroke="none" opacity=".75" /><path d={`M${x - 20} 160 C${x - 12} 145 ${x + 12} 145 ${x + 20} 160`} {...line} strokeWidth="4.5" />{e === "lash" && <path d={`M${x + side * 20} 160 l${side * 9} -7 M${x + side * 15} 153 l${side * 8} -9`} {...line} strokeWidth="4" />}</g>;
    if (e === "pie") return <path d={`M${x} ${166 + look} L${x + 13} ${150 + look} C${x + 6} ${142 + look} ${x - 13} ${144 + look} ${x - 13} ${166 + look} C${x - 13} ${190 + look} ${x + 13} ${190 + look} ${x + 13} ${166 + look} C${x + 13} ${162 + look} ${x + 13} ${162 + look} ${x + 12} ${158 + look}Z`} fill={INK} stroke="none" />;
    const h = e === "wide" ? 20 : e === "focus" ? 12 : 16;
    return <g><path d={e === "focus" ? `M${x - 21} 163 C${x - 10} 157 ${x + 10} 157 ${x + 21} 163 C${x + 16} 180 ${x - 16} 180 ${x - 21} 163Z` : `M${x - 21} 170 C${x - 14} ${166 - h} ${x + 14} ${166 - h} ${x + 21} 170 C${x + 14} ${170 + h * 0.8} ${x - 14} ${170 + h * 0.8} ${x - 21} 170Z`} fill="#fff" strokeWidth="4" /><circle cx={x} cy={167 + look} r={e === "wide" ? 9 : 10.500} fill={c} stroke={darker(c, 0.5)} strokeWidth="2.5" /><circle cx={x} cy={167 + look} r="5" fill={INK} stroke="none" /><circle cx={x + 4} cy={162 + look} r="3.6" fill="#fff" stroke="none" />{e !== "wide" && <path d={e === "focus" ? `M${x - 23} 164 C${x - 10} 155 ${x + 10} 155 ${x + 23} 164` : `M${x - 23} 170 C${x - 15} 147 ${x + 15} 147 ${x + 23} 170 l${side * 5} -7`} {...line} strokeWidth="6" />}</g>;
  };
  return <g className="hero-eyes"><Eye x={155} side={-1} /><Eye x={245} side={1} /></g>;
}

export function Brows({ g, mood }: { g: Ctx; mood: Mood }) {
  const c = g.hairStyle === "hijab" || g.hairStyle === "bald" ? "#3A2A2E" : darker(g.hair, 0.32);
  const b = mood === "shock" ? "worried" : g.brows, up = mood === "shock" ? -8 : mood === "think" ? -4 : 0;
  const d = b === "arch" ? "M132 139 C142 122 158 121 176 133" : b === "fierce" ? "M130 126 C146 127 162 132 178 143" : b === "worried" ? "M132 138 C146 133 162 127 174 122" : "M132 136 C144 126 160 126 175 133";
  const w = b === "thick" ? 11 : b === "thin" ? 4.5 : 7.5;
  return <g transform={`translate(0 ${up})`}><path d={d} {...line} stroke={c} strokeWidth={w} /><g transform={`${flip} ${mood === "smug" || mood === "think" ? "translate(0 -7)" : ""}`}><path d={d} {...line} stroke={c} strokeWidth={w} /></g></g>;
}

export function Facial({ g }: { g: Ctx }) {
  const c = g.hairStyle === "bald" || g.hairStyle === "hijab" ? "#3A2A2E" : darker(g.hair, 0.15);
  if (g.facial === "beard") return <path d="M94 166 C106 206 130 200 152 200 C176 196 190 202 200 202 C210 202 224 196 248 200 C270 200 294 206 306 166 V262 H94Z M170 210 C170 236 230 236 230 210 C214 204 186 204 170 210Z" fillRule="evenodd" fill={c} />;
  if (g.facial === "stubble") return <path d="M96 176 C112 208 140 200 160 200 C186 197 214 197 240 200 C260 200 288 208 304 176 V262 H96Z" fill={c} opacity=".2" />;
  if (g.facial === "goatee") return <path d="M182 230 C190 224 210 224 218 230 C222 246 214 258 200 258 C186 258 178 246 182 230Z" fill={c} />;
  if (g.facial === "moustache") return <path d="M200 200 C188 194 172 198 160 210 C174 212 190 211 200 206 C210 211 226 212 240 210 C228 198 212 194 200 200Z" fill={c} />;
  return null;
}

/* Glasses and extras ---------------------------------------------------- */
export function Glasses({ g }: { g: Ctx }) {
  const c = g.glassesColor, lens = g.url("lens");
  const Frame = ({ d, w = 7, fill = lens }: { d: string; w?: number; fill?: string }) => <><path d={d} fill={fill} strokeWidth={w + 4} /><path d={d} fill="none" stroke={c} strokeWidth={w} /><path d={d} fill="none" stroke="#fff" strokeWidth="1.6" opacity=".55" /></>;
  const Shine = () => <Two><path d="M127 158 C129 149 134 143 141 139" {...line} stroke="#fff" strokeWidth="5" opacity=".75" /><path d="M172 194 C178 191 182 187 185 181" {...line} stroke="#fff" strokeWidth="3" opacity=".45" /></Two>;
  switch (g.glasses) {
    case "round": return <g><path d="M192 160 C196 153 204 153 208 160" {...line} strokeWidth="9" /><Two><path d="M118 160 L98 156" {...line} strokeWidth="9" /><path d="M118 160 L98 156" {...line} stroke={c} strokeWidth="4.5" /><Frame w={4.5} d="M155 130 A37 37 0 1 1 154.900 130Z" /></Two><path d="M192 160 C196 153 204 153 208 160" {...line} stroke={c} strokeWidth="4.5" /><Shine /></g>;
    case "clear": return <g><path d="M190 158 C196 151 204 151 210 158" {...line} strokeWidth="13" /><Two><path d="M116 150 L96 148" {...line} strokeWidth="12" /><path d="M116 150 L96 148" {...line} stroke={c} strokeWidth="6" /><Frame w={8} d="M120 140 C132 132 178 132 190 142 C194 172 182 202 154 202 C128 202 114 172 120 140Z" /></Two><path d="M190 158 C196 151 204 151 210 158" {...line} stroke={c} strokeWidth="7" /><Shine /></g>;
    case "square": return <g><path d="M191 158 H209" {...line} strokeWidth="12" /><Two><path d="M118 152 L97 150" {...line} strokeWidth="11" /><path d="M118 152 L97 150" {...line} stroke={c} strokeWidth="5.5" /><Frame d="M126 138 H184 C190 138 192 142 191 148 L188 186 C187 193 184 196 178 196 H132 C126 196 123 193 122 186 L119 148 C118 142 120 138 126 138Z" /></Two><path d="M191 158 H209" {...line} stroke={c} strokeWidth="6" /><Shine /></g>;
    case "cat": return <g><path d="M190 160 C196 154 204 154 210 160" {...line} strokeWidth="12" /><Two><Frame w={8} d="M106 134 C130 138 176 136 190 146 C194 178 176 198 152 198 C130 198 114 176 106 134Z" /></Two><path d="M190 160 C196 154 204 154 210 160" {...line} stroke={c} strokeWidth="6" /><Shine /></g>;
    case "shades": return <g><Two><path d="M118 148 L96 146" {...line} strokeWidth="10" /></Two><path d="M112 138 H288 C292 156 284 194 252 196 C226 196 216 174 208 158 C204 153 196 153 192 158 C184 174 174 196 148 196 C116 194 108 156 112 138Z" fill="#2B2438" strokeWidth="6" /><path d="M112 138 H288" stroke={c} strokeWidth="6" /><path d="M128 152 L150 184 M142 150 L160 176 M232 150 L254 184" {...line} stroke="#fff" strokeWidth="6" opacity=".35" /></g>;
    case "goggles": return <g transform="translate(0 -72)"><path d="M92 160 C140 140 260 140 308 160" {...line} strokeWidth="24" /><path d="M92 160 C140 140 260 140 308 160" {...line} stroke="#6A4B35" strokeWidth="14" /><path d="M188 154 H212" {...line} strokeWidth="14" /><Two><circle cx="158" cy="156" r="30" fill={c} strokeWidth="6" /><circle cx="158" cy="156" r="20" fill="#9CCBE4" strokeWidth="5" /><path d="M147 154 C149 146 156 142 163 143" {...line} stroke="#fff" strokeWidth="5" /></Two></g>;
    case "mask": return <path d="M88 142 C122 126 164 130 200 146 C236 130 278 126 312 142 C312 178 290 200 258 200 C230 200 214 186 200 180 C186 186 170 200 142 200 C110 200 88 178 88 142Z M155 144 C136 144 128 158 130 170 C136 184 172 184 180 170 C180 156 172 144 155 144Z M245 144 C228 144 220 156 220 170 C228 184 264 184 270 170 C272 158 264 144 245 144Z" fillRule="evenodd" fill={g.capeColor} strokeWidth="5" />;
    default: return null;
  }
}

export function Extra({ g }: { g: Ctx }) {
  const t = g.url("trim");
  switch (g.extra) {
    case "crown": return <g transform="translate(200 40) rotate(-6)"><path d="M-46 18 L-54 -26 L-26 -6 L0 -38 L26 -6 L54 -26 L46 18 C16 26 -16 26 -46 18Z" fill="#F0C55E" /><path d="M-43 6 C-16 14 16 14 43 6" {...line} stroke="#C98F2B" strokeWidth="4" /><circle cx="0" cy="0" r="6" fill="#D9536F" strokeWidth="3.500" /><path d="M-40 -8 L-38 4" {...line} stroke="#fff" strokeWidth="4" opacity=".7" /></g>;
    case "headset": return <g><path d="M92 168 C80 60 150 22 200 22 C250 22 320 60 308 168" {...line} strokeWidth="20" /><path d="M92 168 C80 60 150 22 200 22 C250 22 320 60 308 168" {...line} stroke={g.capeColor} strokeWidth="10" /><Two><rect x="72" y="146" width="32" height="54" rx="15" fill={g.capeColor} /><path d="M82 158 V186" {...line} stroke="#fff" strokeWidth="4" opacity=".5" /></Two><path d="M92 198 C96 224 124 232 146 230" {...line} strokeWidth="5" /><circle cx="150" cy="230" r="7" fill={INK} stroke="none" /></g>;
    case "cap": return <g><path d="M92 112 C92 58 138 26 204 28 C268 30 310 64 308 112 C250 94 150 94 92 112Z" fill={g.capeColor} /><path d="M92 112 C150 92 250 92 308 112 C330 116 350 124 356 138 C300 128 190 116 112 128 C98 126 92 120 92 112Z" fill={darker(g.capeColor, 0.2)} /><circle cx="202" cy="28" r="6" fill={t} strokeWidth="4" /><g transform="translate(200 72) scale(1.1)"><path d={EMBLEM[g.emblem]} fillRule="evenodd" fill="#FFF6DC" stroke="none" /></g><path d="M118 82 C130 60 150 48 170 44" {...line} stroke="#fff" strokeWidth="5" opacity=".4" /></g>;
    case "flower": return <g transform="translate(288 82) rotate(14)">{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-16" rx="11" ry="14" fill="#F3A8C0" strokeWidth="4.500" transform={`rotate(${a})`} />)}<circle r="9" fill="#F3D27A" strokeWidth="4" /></g>;
    case "ticker": return <g><path d="M92 118 C130 92 270 92 308 118 L306 138 C268 112 132 112 94 138Z" fill="#2E2643" strokeWidth="5" /><path d="M112 121 L128 112 L140 118 L156 104 L172 112 L190 100 L206 110 L224 101 L242 112 L258 106 L272 117 L288 114" {...line} stroke="#7FD6B0" strokeWidth="4" /></g>;
    default: return <Hat g={g} />;
  }
}

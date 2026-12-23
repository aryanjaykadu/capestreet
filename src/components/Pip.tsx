import { useEffect, useRef } from "react";
import { FUR } from "../data/items";
import { useGame } from "../store";

export type Mood = "idle" | "happy" | "sad" | "think" | "shock" | "smug" | "sleep";
export interface PipLook { outfit: Record<string, string>; body: { ears: number; horns: number; cheeks: number }; }

const INK = "#341B47";
const mix = (v: number, lo: number, hi: number) => lo + (v / 100) * (hi - lo);

/** Eyes follow the pointer. One listener per mascot, written straight to the DOM. */
function useGaze(on: boolean) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (!on || !matchMedia("(pointer: fine)").matches) return;
    const move = (e: PointerEvent) => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * 0.45);
      const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160);
      el.style.setProperty("--gx", `${(dx / d) * 5 * k}px`);
      el.style.setProperty("--gy", `${(dy / d) * 5 * k}px`);
    };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, [on]);
  return ref;
}

export function Pip({ mood = "idle", size = 160, look, bust = false, gaze = true, talking = false, className = "" }: {
  mood?: Mood; size?: number; look?: PipLook; bust?: boolean; gaze?: boolean; /** Moves the mouth, as if speaking. */ talking?: boolean; className?: string;
}) {
  const saved = useGame((s) => s.outfit), savedBody = useGame((s) => s.body);
  const o = look?.outfit ?? saved, b = look?.body ?? savedBody;
  const fur = FUR[o.fur] ?? FUR.sky;
  const ears = mix(b.ears, 0.72, 1.36), horns = mix(b.horns, 0.6, 1.5), cheeks = mix(b.cheeks, 0.4, 1.7);
  const ref = useGaze(gaze && mood !== "sleep" && mood !== "happy");
  const armsUp = mood === "happy" || mood === "shock";
  const closed = mood === "sleep";
  return (
    <svg ref={ref} viewBox={bust ? "4 2 232 206" : "0 0 240 262"} width={size} height={bust ? size * 0.888 : size * 1.092}
      className={`pip pip-${mood}${bust ? " pip-bust" : ""} ${className}`} role="img" aria-label={`Pip the mouse, ${mood}`}>
      {!bust && <ellipse cx="120" cy="252" rx="58" ry="7" fill="#341B47" opacity=".13" />}
      <g className="pip-all">
        <path className="pip-tail" d="M158 226C206 234 222 198 202 180C190 170 178 182 190 192" fill="none" stroke={fur.inner} strokeWidth="8" strokeLinecap="round" />
        <ellipse cx="97" cy="243" rx="21" ry="10" fill={fur.inner} /><ellipse cx="143" cy="243" rx="21" ry="10" fill={fur.inner} />
        <path d="M120 156c36 0 52 28 52 54 0 24-20 34-52 34s-52-10-52-34c0-26 16-54 52-54Z" fill={fur.base} />
        <path d="M120 180c22 0 32 14 32 32 0 17-12 25-32 25s-32-8-32-25c0-18 10-32 32-32Z" fill={fur.light} />
        <g className="pip-arm-l"><path d={armsUp ? "M82 188C62 180 50 164 46 150" : "M82 188C70 196 66 208 70 220"} stroke={fur.dark} strokeWidth="19" strokeLinecap="round" fill="none" /></g>
        <g className="pip-arm-r"><path d={armsUp ? "M158 188C178 180 190 164 194 150" : mood === "think" ? "M158 192C174 194 166 172 148 168" : "M158 188C170 196 174 208 170 220"} stroke={fur.dark} strokeWidth="19" strokeLinecap="round" fill="none" /></g>

        <g className="pip-head">
          <g className="pip-ear-l"><g transform={`translate(74 104) scale(${ears}) translate(-74 -104)`}><circle cx="52" cy="84" r="35" fill={fur.base} /><circle cx="52" cy="84" r="22" fill={fur.inner} /></g></g>
          <g className="pip-ear-r"><g transform={`translate(166 104) scale(${ears}) translate(-166 -104)`}><circle cx="188" cy="84" r="35" fill={fur.base} /><circle cx="188" cy="84" r="22" fill={fur.inner} /></g></g>
          <path d="M120 62c44 0 74 26 74 62 0 32-30 52-74 52s-74-20-74-52c0-36 30-62 74-62Z" fill={fur.base} />
          <Head id={o.head} scale={horns} />
          <path d="M120 128c22 0 38 11 38 25 0 13-16 20-38 20s-38-7-38-20c0-14 16-25 38-25Z" fill={fur.light} />
          <ellipse cx="66" cy="145" rx={12 * cheeks} ry={8 * cheeks} fill={fur.inner} opacity=".75" />
          <ellipse cx="174" cy="145" rx={12 * cheeks} ry={8 * cheeks} fill={fur.inner} opacity=".75" />
          <Eyes mood={mood} closed={closed} lid={fur.base} />
          <Brows mood={mood} />
          <g stroke={fur.dark} strokeWidth="2.6" strokeLinecap="round"><path d="M74 154 42 149M75 161 44 164M166 154l32-5M165 161l31 3" /></g>
          {talking ? <ellipse className="pip-say" cx="120" cy="158" rx="13" ry="10" fill="#8E2148" stroke={INK} strokeWidth="4" /> : <Mouth mood={mood} />}
          <path d="M120 131c7 0 11 3 11 7 0 5-6 9-11 9s-11-4-11-9c0-4 4-7 11-7Z" fill="#DC297C" /><ellipse cx="117" cy="135.5" rx="3.2" ry="1.8" fill="#fff" opacity=".7" />
          <Eyewear id={o.eyes} />
        </g>
        <Neck id={o.neck} />
        {mood === "sleep" && <g className="pip-z" fill="#9A74FB" fontWeight="800" fontFamily="Gabarito Variable"><text x="186" y="66" fontSize="26">z</text><text x="206" y="44" fontSize="19">z</text></g>}
        {mood === "sad" && <path className="pip-tear" d="M82 142c-7 10-7 17 0 17s7-7 0-17Z" fill="#67B8FF" />}
      </g>
    </svg>
  );
}

function Eyes({ mood, closed, lid }: { mood: Mood; closed: boolean; lid: string }) {
  if (closed) return <g fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round"><path d="M80 122q13 9 26 0M134 122q13 9 26 0" /></g>;
  if (mood === "happy") return <g fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round"><path d="M80 126q13-18 26 0M134 126q13-18 26 0" /></g>;
  const r = mood === "shock" ? 6.5 : 10;
  return (
    <g>
      <g className="pip-eyes">
        <ellipse cx="93" cy="119" rx="16.5" ry={mood === "shock" ? 22 : 19} fill="#fff" /><ellipse cx="147" cy="119" rx="16.5" ry={mood === "shock" ? 22 : 19} fill="#fff" />
        <g className="pip-pupils">
          <circle cx="95" cy="121" r={r} fill={INK} /><circle cx="145" cy="121" r={r} fill={INK} />
          <circle cx="98.5" cy="117" r={r * 0.34} fill="#fff" /><circle cx="148.5" cy="117" r={r * 0.34} fill="#fff" />
        </g>
      </g>
      {mood === "smug" && <g fill={lid}><path d="M75 97h36v19H75zM129 97h36v19h-36z" /><path d="M76 116h34M130 116h34" stroke={INK} strokeWidth="4" strokeLinecap="round" /></g>}
      {mood === "sad" && <g fill={lid}><path d="M74 96h38L74 119zM166 96h-38l38 23z" /></g>}
    </g>
  );
}

function Brows({ mood }: { mood: Mood }) {
  const d = { think: "M80 95q12-7 24-2M136 88q13-7 25 3", sad: "M78 100q12-10 24-11M162 100q-12-10-24-11", shock: "M80 88q12-8 24-3M160 88q-12-8-24-3", smug: "M78 98l28 5M134 96q13-9 26-4" }[mood as string];
  return d ? <path d={d} fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" /> : null;
}

function Mouth({ mood }: { mood: Mood }) {
  if (mood === "happy") return <g><path d="M102 151h36c0 12-8 20-18 20s-18-8-18-20Z" fill="#890051" /><path d="M110 164c5-5 15-5 20 0-3 5-7 7-10 7s-7-2-10-7Z" fill="#FF98BD" /><path d="M113 151h14v6q0 2-2 2h-10q-2 0-2-2z" fill="#fff" /></g>;
  if (mood === "shock") return <ellipse cx="120" cy="160" rx="7.5" ry="9" fill="#890051" />;
  const d = { sad: "M107 164q13-11 26 0", think: "M112 159q8 4 18-2", smug: "M108 155q16 11 28-3", sleep: "M113 157q7 5 14 0" }[mood as string] ?? "M105 153q7 8 15 2 8 6 15-2";
  return <g><path d={d} fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />{mood === "idle" && <path d="M114.5 157h11v7q0 2-2 2h-7q-2 0-2-2z" fill="#fff" stroke={INK} strokeWidth="2" />}</g>;
}

function Head({ id, scale }: { id: string; scale: number }) {
  if (id === "bare") return null;
  if (id === "horns" || id === "goldhorns") {
    const gold = id === "goldhorns";
    const main = gold ? "#F1BC00" : "#E6AD60", shade = gold ? "#CB9500" : "#C68634";
    const horn = (
      <g transform={`translate(84 74) scale(${scale}) translate(-84 -74)`}>
        <path d="M72 86C54 74 48 46 62 18c5 21 19 35 42 44Z" fill={main} stroke={shade} strokeWidth="3" strokeLinejoin="round" />
        {gold ? <path d="M64 34c4 14 13 24 26 32" stroke="#FFF1BC" strokeWidth="5" strokeLinecap="round" fill="none" /> : <path d="M60 46l11-7M66 61l14-10M77 73l15-10" stroke={shade} strokeWidth="2.6" strokeLinecap="round" />}
      </g>
    );
    return <g>{horn}<g transform="translate(240) scale(-1 1)">{horn}</g><path d="M61 91Q120 36 179 91" fill="none" stroke={gold ? "#9D085F" : "#CE2281"} strokeWidth="10" strokeLinecap="round" /></g>;
  }
  if (id === "visor") return <g><path d="M55 92Q120 38 185 92" fill="none" stroke="#008866" strokeWidth="13" strokeLinecap="round" /><path d="M58 92Q120 58 182 92Q178 108 160 100Q120 82 80 100Q62 108 58 92Z" fill="#00C696" opacity=".82" /></g>;
  if (id === "party") return <g transform="rotate(-9 120 70)"><path d="M92 74 120 4l28 70Q120 84 92 74Z" fill="#F860A1" /><path d="M101 52l34-12M95 68l48-15M108 33l18-7" stroke="#FBE3EB" strokeWidth="5" /><circle cx="120" cy="6" r="9" fill="#F4C752" /></g>;
  if (id === "tophat") return <g><path d="M86 70 82 12q38-9 76 0l-4 58Z" fill="#4B2F65" /><path d="M85 60l-1-16q36 8 72 0l-1 16q-35 8-70 0Z" fill="#CE2281" /><ellipse cx="120" cy="71" rx="58" ry="10" fill="#5D3D7B" /></g>;
  if (id === "crown") return <g><path d="M76 78 68 28l28 20 24-34 24 34 28-20-8 50Q120 64 76 78Z" fill="#0097F8" stroke="#0074C8" strokeWidth="3" strokeLinejoin="round" /><circle cx="120" cy="14" r="6" fill="#CCE4FB" /><circle cx="68" cy="28" r="5" fill="#CCE4FB" /><circle cx="172" cy="28" r="5" fill="#CCE4FB" /><path d="M120 44l9 10-9 10-9-10z" fill="#fff" /></g>;
  return null;
}

function Eyewear({ id }: { id: string }) {
  if (id === "round") return <g fill="#fff" fillOpacity=".16" stroke="#754026" strokeWidth="5"><circle cx="93" cy="119" r="24" /><circle cx="147" cy="119" r="24" /><path d="M116 114q4-4 8 0" fill="none" /></g>;
  if (id === "shades") return <g><path d="M62 104h116" stroke={INK} strokeWidth="7" strokeLinecap="round" /><path d="M66 104h50v14c0 14-11 22-25 22s-25-9-25-24zM124 104h50v12c0 15-11 24-25 24s-25-8-25-22z" fill={INK} /><path d="M76 111l13 20M134 111l13 20" stroke="#B399FF" strokeWidth="5" strokeLinecap="round" opacity=".7" /></g>;
  if (id === "monocle") return <g fill="none" stroke="#DA9D00" strokeWidth="5"><circle cx="147" cy="119" r="25" fill="#fff" fillOpacity=".18" /><path d="M170 130c10 22 2 40-8 58" strokeWidth="2.6" /></g>;
  if (id === "hearts") return <g fill="#F860A1" stroke="#9D085F" strokeWidth="4" strokeLinejoin="round"><path d="M93 142C70 126 66 114 72 105c6-8 17-6 21 2 4-8 15-10 21-2 6 9 2 21-21 37ZM147 142c-23-16-27-28-21-37 6-8 17-6 21 2 4-8 15-10 21-2 6 9 2 21-21 37Z" /><path d="M80 110l6-3M134 110l6-3" stroke="#fff" strokeLinecap="round" /></g>;
  return null;
}

function Neck({ id }: { id: string }) {
  if (id === "tie") return <g strokeLinejoin="round"><path d="M112 176h16l-3 12h-10Z" fill="#9D085F" /><path d="M115 187h10l7 30-12 13-12-13Z" fill="#CE2281" /><path d="M112 201l15 9M114 193l12 7" stroke="#FFA9CA" strokeWidth="3" /></g>;
  if (id === "bow") return <g fill="#F860A1" stroke="#9D085F" strokeWidth="3" strokeLinejoin="round"><path d="M118 184 92 172v26ZM122 184l26-12v26Z" /><circle cx="120" cy="184" r="7" /></g>;
  if (id === "scarf") return <g><path d="M80 172q40 24 80 0l4 14q-44 24-88 0Z" fill="#0097F8" /><path d="M140 186l16-6 8 40-18 4Z" fill="#0074C8" /><path d="M96 183l-3 12M116 188v12M145 200l15-4M148 212l15-4" stroke="#CCE4FB" strokeWidth="4" strokeLinecap="round" /></g>;
  if (id === "chain") return <g><path d="M88 176q32 40 64 0" fill="none" stroke="#DA9D00" strokeWidth="6" strokeDasharray="7 3" /><path d="M103 212l34-14v24h-34Z" fill="#F4C752" stroke="#B88300" strokeWidth="3" strokeLinejoin="round" /><circle cx="114" cy="215" r="3" fill="#DA9D00" /><circle cx="127" cy="209" r="3.5" fill="#DA9D00" /></g>;
  return null;
}

/** Background scenes Pip can stand in front of. */
export function Backdrop({ id }: { id: string }) {
  const sky = { office: "#CFE0FF", sunset: "#FFB35C", city: "#A9C7FF", moon: "#231B4D" }[id] ?? "#CFE0FF";
  return (
    <svg className="backdrop" viewBox="0 0 400 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="400" height="260" fill={sky} />
      {id === "office" && <g><path d="M0 206h400v54H0z" fill="#8FB2F2" /><rect x="34" y="34" width="104" height="92" rx="12" fill="#fff" /><rect x="43" y="43" width="86" height="74" rx="6" fill="#A3D0FD" /><path d="M43 100l22-18 16 10 24-30 24 16v35q0 4-4 4H47q-4 0-4-4Z" fill="#62B1F8" /><path d="M300 130h64v10h-64z" fill="#D39857" /><path d="M318 130v-22h28v22zM332 108c-16-6-20-26-14-36 10 6 14 18 14 36Zm0 0c0-22 8-36 20-40 2 16-4 34-20 40Z" fill="#00B68C" /><path d="M318 108h28v22h-28z" fill="#F860A1" /></g>}
      {id === "sunset" && <g><circle cx="200" cy="176" r="84" fill="#FF9592" /><circle cx="200" cy="176" r="60" fill="#FFB672" /><path d="M0 190h400v70H0z" fill="#CE2281" opacity=".5" /><path d="M0 214h400v46H0z" fill="#9D085F" opacity=".45" /></g>}
      {id === "city" && <Skyline />}
      {id === "moon" && <g><circle cx="306" cy="66" r="40" fill="#F2E3AF" /><circle cx="294" cy="56" r="8" fill="#E0CA81" /><circle cx="318" cy="78" r="6" fill="#E0CA81" /><g fill="#fff"><circle cx="60" cy="50" r="2.5" /><circle cx="120" cy="90" r="2" /><circle cx="180" cy="36" r="3" /><circle cx="236" cy="104" r="2" /><circle cx="36" cy="126" r="2" /><circle cx="362" cy="136" r="2.5" /></g><path d="M0 214q100-34 200-14t200-6v66H0Z" fill="#C4B7F9" /><ellipse cx="78" cy="226" rx="26" ry="7" fill="#A691EC" /><ellipse cx="322" cy="222" rx="34" ry="8" fill="#A691EC" /></g>}
    </svg>
  );
}

/** A skyline where every tower is a candlestick. */
export function Skyline({ tone = "day" }: { tone?: "day" | "soft" }) {
  const towers = [[8, 120, 34], [52, 90, 30], [92, 140, 36], [138, 104, 32], [180, 74, 36], [226, 124, 32], [268, 96, 36], [314, 134, 32], [356, 84, 36]];
  return (
    <g opacity={tone === "soft" ? 0.55 : 0.9}>
      {towers.map(([x, y, w], i) => {
        const fill = i % 3 === 1 ? "#FC96BF" : i % 3 === 2 ? "#A57FF5" : "#67ACF9";
        return (
          <g key={x} fill={fill}>
            <rect x={x + w / 2 - 2} y={y - 24} width="4" height="30" rx="2" />
            <rect x={x} y={y} width={w} height={270 - y} rx="7" />
            <g fill="#fff" opacity=".5">{[0, 1, 2, 3].map((r) => <g key={r}><rect x={x + 7} y={y + 12 + r * 22} width="7" height="9" rx="2" /><rect x={x + w - 14} y={y + 12 + r * 22} width="7" height="9" rx="2" /></g>)}</g>
          </g>
        );
      })}
    </g>
  );
}

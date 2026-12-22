export type Who = "grizz" | "sigma" | "nana" | "vix" | "duck" | "cat" | "hog";
export const CAST: Record<Who, { name: string; role: string }> = {
  grizz: { name: "Grizz", role: "Bearish fund manager" },
  sigma: { name: "Dr. Sigma", role: "Head of the quant floor" },
  nana: { name: "Nana Yield", role: "Retired, holds only bonds" },
  vix: { name: "Vix", role: "Financial journalist" },
  duck: { name: "Bill Short", role: "Sells everything he sees" },
  cat: { name: "Dead Cat Bounce", role: "Always coming back" },
  hog: { name: "Spike", role: "Prickly day trader" },
};
const INK = "#33253D";

const Eyes = ({ y = 58, gap = 17, r = 7, mad = false }: { y?: number; gap?: number; r?: number; mad?: boolean }) => (
  <g className="cast-eyes"><circle cx={60 - gap} cy={y} r={r + 3} fill="#fff" /><circle cx={60 + gap} cy={y} r={r + 3} fill="#fff" /><circle cx={61 - gap} cy={y + 1} r={r - 1} fill={INK} /><circle cx={59 + gap} cy={y + 1} r={r - 1} fill={INK} /><circle cx={63 - gap} cy={y - 2} r="2" fill="#fff" /><circle cx={61 + gap} cy={y - 2} r="2" fill="#fff" />
    {mad && <path d={`M${60 - gap - 11} ${y - 15}l20 7M${60 + gap + 11} ${y - 15}l-20 7`} stroke={INK} strokeWidth="5" strokeLinecap="round" />}</g>
);
const Suit = ({ fill, shirt = "#fff", tie = "#B5527F" }: { fill: string; shirt?: string; tie?: string }) => (
  <g><path d="M10 122c2-24 22-34 50-34s48 10 50 34Z" fill={fill} /><path d="M46 88h28L60 114Z" fill={shirt} /><path d="M56 92h8l3 16-7 9-7-9Z" fill={tie} /></g>
);

export function Cast({ who, size = 96, mad = false }: { who: Who; size?: number; mad?: boolean }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className="cast" role="img" aria-label={CAST[who].name}>
      {who === "grizz" && <g><Suit fill="#5A4A68" tie="#6B9BD1" /><circle cx="29" cy="28" r="14" fill="#A57F86" /><circle cx="91" cy="28" r="14" fill="#A57F86" /><circle cx="29" cy="28" r="7" fill="#D9A9B0" /><circle cx="91" cy="28" r="7" fill="#D9A9B0" /><path d="M60 18c28 0 42 17 42 40S86 94 60 94 18 81 18 58s14-40 42-40Z" fill="#B58E94" /><ellipse cx="60" cy="73" rx="22" ry="17" fill="#EAD3D2" /><Eyes y={51} mad /><path d="M52 66h16q2 8-8 9-10-1-8-9Z" fill={INK} /><path d={mad ? "M48 86q12-9 24 0" : "M49 82q11 6 22 0"} fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" /></g>}
      {who === "sigma" && <g><path d="M12 122c2-22 22-32 48-32s46 10 48 32Z" fill="#fff" /><path d="M46 90h28l-14 20Z" fill="#8FC9B2" /><circle cx="34" cy="34" r="19" fill="#8FC9B2" /><circle cx="86" cy="34" r="19" fill="#8FC9B2" /><path d="M60 34c32 0 46 15 46 32S88 96 60 96 14 83 14 66s14-32 46-32Z" fill="#8FC9B2" /><path d="M28 72q32 24 64 0" fill="none" stroke="#3F7F69" strokeWidth="4" strokeLinecap="round" /><Eyes y={34} gap={26} r={8} /><g fill="none" stroke="#5468A8" strokeWidth="4"><circle cx="34" cy="34" r="16" /><circle cx="86" cy="34" r="16" /><path d="M50 32q10-6 20 0" /></g><circle cx="24" cy="72" r="6" fill="#F0A9C0" opacity=".7" /><circle cx="96" cy="72" r="6" fill="#F0A9C0" opacity=".7" /></g>}
      {who === "nana" && <g><path d="M10 122c2-24 22-34 50-34s48 10 50 34Z" fill="#DE7FA2" /><path d="M40 90q20 18 40 0" fill="none" stroke="#FBF0D3" strokeWidth="6" strokeDasharray="1 9" strokeLinecap="round" /><g fill="#F7EFF4"><circle cx="30" cy="36" r="17" /><circle cx="48" cy="24" r="17" /><circle cx="72" cy="24" r="17" /><circle cx="90" cy="36" r="17" /><circle cx="22" cy="56" r="13" /><circle cx="98" cy="56" r="13" /></g><path d="M60 34c21 0 31 14 31 31S78 96 60 96 29 82 29 65s10-31 31-31Z" fill="#D9C3D3" /><ellipse cx="17" cy="66" rx="13" ry="7" transform="rotate(-18 17 66)" fill="#C7ADC0" /><ellipse cx="103" cy="66" rx="13" ry="7" transform="rotate(18 103 66)" fill="#C7ADC0" /><Eyes y={60} gap={14} r={6} /><g fill="none" stroke="#B5527F" strokeWidth="3"><circle cx="46" cy="60" r="12" /><circle cx="74" cy="60" r="12" /></g><path d="M54 79q6 5 12 0M60 76v4" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" /></g>}
      {who === "vix" && <g><Suit fill="#4B79AF" tie="#E0B04C" /><path d="M20 52 16 10l28 18ZM100 52l4-42-28 18Z" fill="#E79A78" /><path d="M25 38l-3-18 13 9ZM95 38l3-18-13 9Z" fill="#6E3F42" /><path d="M60 24c26 0 42 14 44 34-10 16-26 36-44 36S26 74 16 58c2-20 18-34 44-34Z" fill="#E79A78" /><path d="M16 58c14 0 30 6 44 24 14-18 30-24 44-24-10 16-26 36-44 36S26 74 16 58Z" fill="#FCEDE4" /><Eyes y={54} gap={18} r={6} /><path d="M53 80h14l-7 8Z" fill={INK} /></g>}
      {who === "duck" && <g><Suit fill="#3C4D83" tie="#E0B04C" /><path d="M60 14c24 0 36 16 36 38S82 92 60 92 24 74 24 52s12-38 36-38Z" fill="#F0D28C" /><path d="M54 16q-2-12 8-12-4 6 4 12Z" fill="#E0B04C" /><Eyes y={46} gap={16} /><path d="M36 68q24-14 48 0-6 14-24 14T36 68Z" fill="#E08D5B" /><path d="M38 69q22 8 44 0" stroke="#B4653A" strokeWidth="3" fill="none" /></g>}
      {who === "cat" && <g><Suit fill="#7562AB" tie="#DE7FA2" /><path d="M22 50 20 12l26 16ZM98 50l2-38-26 16Z" fill="#9A93AE" /><path d="M60 24c26 0 42 14 42 34S84 92 60 92 18 78 18 58s16-34 42-34Z" fill="#9A93AE" /><Eyes y={54} gap={19} r={7} /><path d="M54 68h12l-6 6Z" fill="#DE7FA2" /><path d="M48 78q6 5 12-2 6 7 12 2M12 64h18M12 72l18-2M108 64H90M108 72l-18-2M46 32v10M60 28v12M74 32v10" stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" /></g>}
      {who === "hog" && <g><Suit fill="#5BAF90" tie="#8A395E" /><path d="M60 8l9 11 12-8 4 14 14-2-1 14 13 4-7 12 10 9-12 7 4 13-90 0 4-13-12-7 10-9-7-12 13-4-1-14 14 2 4-14 12 8Z" fill="#7C5F70" /><path d="M60 36c22 0 34 12 34 29S80 94 60 94 26 82 26 65s12-29 34-29Z" fill="#EED7C3" /><Eyes y={60} gap={15} r={6} mad={mad} /><circle cx="60" cy="74" r="6" fill={INK} /><path d="M52 84q8 5 16 0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" /></g>}
    </svg>
  );
}

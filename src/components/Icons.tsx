import type { ReactNode, SVGProps } from "react";
type P = Omit<SVGProps<SVGSVGElement>, "ref"> & { size?: number };
const S = ({ size = 24, children, ...p }: P & { children: ReactNode }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden="true" {...p}>{children}</svg>;
const line = { stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const Heart = (p: P & { empty?: boolean }) => { const { empty, ...r } = p; return <S {...r}><path d="M12 21C4.5 15.5 2 12 2 8.3 2 5.3 4.3 3 7.2 3c2 0 3.7 1 4.8 2.700C13.1 4 14.8 3 16.8 3 19.7 3 22 5.3 22 8.300c0 3.7-2.5 7.2-10 12.700Z" fill={empty ? "var(--line)" : "#E0688F"} />{!empty && <path d="M6 8.200C6 6.9 6.9 6 8.1 6" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".8" />}</S>; };
export const Cheddar = (p: P) => <S {...p}><circle cx="12" cy="12.6" r="10" fill="#B98A2C" /><circle cx="12" cy="11.4" r="10" fill="#F0C55B" /><circle cx="8.2" cy="9" r="2.2" fill="#D9A53C" /><circle cx="15" cy="7.6" r="1.5" fill="#D9A53C" /><circle cx="14.6" cy="14.2" r="2.7" fill="#D9A53C" /><circle cx="8.4" cy="15.3" r="1.4" fill="#D9A53C" /></S>;
/** The streak icon is a green candle, lit. */
export const Streak = (p: P & { off?: boolean }) => { const { off, ...r } = p; return <S {...r}><path d="M12 1c2.6 2.6 3.6 4 3.6 5.600A3.6 3.6 0 0 1 12 10.200a3.6 3.6 0 0 1-3.6-3.600C8.4 5 9.4 3.6 12 1Z" fill={off ? "var(--line)" : "#F0A25B"} /><path d="M12 4.600c1.1 1.2 1.5 1.8 1.5 2.500a1.5 1.5 0 0 1-3 0c0-.7.4-1.3 1.5-2.500Z" fill={off ? "var(--card2)" : "#FBE6A8"} /><path d="M12 9.500V12M12 20v3" stroke={off ? "var(--mute)" : "#3F8A6F"} strokeWidth="2" strokeLinecap="round" /><rect x="7.5" y="11.5" width="9" height="9.5" rx="2.2" fill={off ? "var(--line)" : "#5BAF90"} /></S>; };
export const Bolt = (p: P) => <S {...p}><path d="M13.5 1.5 4 13.500h6.200L9 22.500l10-12.600h-6.500Z" fill="#9A86CF" stroke="#7562AB" strokeWidth="1.2" strokeLinejoin="round" /></S>;
export const Shield = (p: P) => <S {...p}><path d="M12 2 3.5 5v6.500c0 5 3.5 8.5 8.5 10.5 5-2 8.5-5.5 8.5-10.500V5Z" fill="#6B9BD1" /><path d="M7.5 12h9" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" /></S>;
export const Chip = (p: P) => <S {...p}><circle cx="12" cy="12" r="10.5" fill="#5E8FC8" /><circle cx="12" cy="12" r="8.3" fill="none" stroke="#DFEBF8" strokeWidth="2.8" strokeDasharray="4.35 4.35" /><circle cx="12" cy="12" r="5" fill="#DFEBF8" /><path d="m12 8.8 1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.300Z" fill="#4B79AF" /></S>;

export const Learn = (p: P) => <S {...p} {...{}}><path d="m3 17 5.5-6 4 3.500L21 6M15.5 6H21v5.5" {...line} /></S>;
export const Floor = (p: P) => <S {...p}><path d="M6 3v4M6 16v4M18 4v3M18 14v5M12 2v6M12 18v4" {...line} /><rect x="3.7" y="7" width="4.6" height="9" rx="1.4" fill="currentColor" /><rect x="9.7" y="9" width="4.6" height="9" rx="1.4" fill="currentColor" opacity=".55" /><rect x="15.7" y="7" width="4.6" height="7" rx="1.4" fill="currentColor" /></S>;
export const Mask = (p: P) => <S {...p}><path d="M3 5.500c6 2.5 12 2.5 18 0 .7 8-2.5 15-9 15S2.3 13.5 3 5.500Z" {...line} /><path d="M7 10.800q1.7-1.5 3.4 0M13.6 10.800q1.7-1.5 3.4 0M8.5 14.800q3.5 3 7 0" {...line} strokeWidth="2.2" /></S>;
export const Bag = (p: P) => <S {...p}><path d="M5 8.500h14l1 11q.1 1.5-1.5 1.500h-13q-1.6 0-1.5-1.500ZM8.5 11V7a3.5 3.5 0 0 1 7 0v4" {...line} /></S>;
export const Me = (p: P) => <S {...p}><circle cx="5.8" cy="7" r="3.6" {...line} /><circle cx="18.2" cy="7" r="3.6" {...line} /><path d="M12 7c4.5 0 7.5 2.8 7.5 6.500S16.5 21 12 21s-7.5-3.8-7.5-7.500S7.5 7 12 7Z" {...line} fill="var(--card)" /><path d="M9.3 13.200v.100M14.7 13.200v.1" {...line} strokeWidth="2.8" /></S>;
export const Gear = (p: P) => <S {...p}><path d="M4 7h9M18 7h2M4 17h2M11 17h9" {...line} /><circle cx="15.5" cy="7" r="2.5" {...line} /><circle cx="8.5" cy="17" r="2.5" {...line} /></S>;
export const Close = (p: P) => <S {...p}><path d="m5 5 14 14M19 5 5 19" {...line} strokeWidth="3" /></S>;
export const Check = (p: P) => <S {...p}><path d="m4.5 12.5 5 5L19.5 7" {...line} strokeWidth="3.6" /></S>;
export const Lock = (p: P) => <S {...p}><rect x="5" y="10.5" width="14" height="10.5" rx="3" fill="currentColor" /><path d="M8 11V7.500a4 4 0 0 1 8 0V11" {...line} strokeWidth="2.8" /></S>;
export const Star = (p: P) => <S {...p}><path d="m12 2.5 2.9 6.1 6.6.9-4.8 4.6 1.2 6.600L12 17.500l-5.9 3.2 1.2-6.600L2.5 9.500l6.6-.900Z" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></S>;
export const Chest = (p: P) => <S {...p}><path d="M3 11V9a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v2Z" fill="currentColor" /><path d="M3 12.500h18V18a2.5 2.5 0 0 1-2.5 2.500h-13A2.5 2.5 0 0 1 3 18Z" fill="currentColor" opacity=".78" /><rect x="9.8" y="9.5" width="4.4" height="6" rx="1.4" fill="#F0C55B" stroke="#B98A2C" /></S>;
export const Spark = (p: P) => <S {...p}><path d="M11 3c.8 5 2.5 6.7 7.5 7.5-5 .8-6.7 2.5-7.5 7.5-.8-5-2.5-6.7-7.5-7.500C8.5 9.7 10.2 8 11 3ZM19 15c.4 2.2 1.1 3 3 3.3-1.9.4-2.6 1.1-3 3.2-.4-2.1-1.1-2.8-3-3.2 1.9-.3 2.6-1.1 3-3.300Z" fill="currentColor" /></S>;
export const Send = (p: P) => <S {...p}><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" {...line} strokeWidth="3" /></S>;
export const Target = (p: P) => <S {...p}><circle cx="12" cy="12" r="9" {...line} /><circle cx="12" cy="12" r="4" fill="currentColor" /></S>;
export const Dumbbell = (p: P) => <S {...p}><path d="M8.5 12h7M6.5 6.500v11M17.5 6.500v11M3 9.500v5M21 9.500v5" {...line} strokeWidth="3" /></S>;
export const Hammer = (p: P) => <S {...p}><path d="m13 9-8.5 8.700a1.9 1.9 0 0 0 2.7 2.700L16 12" {...line} /><path d="m10.5 6.5 4-4 7 7-3 3-2-1-1.5 1.5-4-4 .5-1.500Z" fill="currentColor" /></S>;
export const Book = (p: P) => <S {...p}><path d="M12 6.500C10 4.8 7 4.2 3.5 4.500v14c3.5-.3 6.5.3 8.5 2 2-1.7 5-2.3 8.5-2v-14C17 4.2 14 4.8 12 6.500Zm0 0v14" {...line} /></S>;

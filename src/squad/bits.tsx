import { Component, useRef, type CSSProperties, type ReactNode } from "react";
import { Hero } from "../hero/Hero";
import { useHero } from "../hero/store";
import { buzz } from "../lib/juice";
import { useSquad } from "./store";
import type { HeroLook } from "../hero/types";
import type { Mood } from "./protocol";

/** If another player's look can't be drawn by this version, show a plain badge instead of breaking the page. */
class Guard extends Component<{ children: ReactNode; size: number }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? <span className="sq-plain" style={{ width: this.props.size, height: this.props.size }}>?</span> : this.props.children; }
}
export const Face = ({ look, size, bust = true, mood }: { look: HeroLook; size: number; bust?: boolean; mood?: Mood }) => <Guard size={size}><Hero look={look} size={size} bust={bust} mood={mood} /></Guard>;

const ico = (d: ReactNode) => ({ size = 20 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
export const Swords = ico(<><path d="M4 4l11.5 11.500M20 4 8.5 15.500M13 18l5-5M6 13l5 5M16 16l4 4M8 16l-4 4" /></>);
export const Copy = ico(<><rect x="8.500" y="8.500" width="11.500" height="11.500" rx="3" /><path d="M15.500 5.200A2.500 2.500 0 0 0 13 4H6.500A2.500 2.500 0 0 0 4 6.500V13a2.500 2.500 0 0 0 1.200 2.200" /></>);
export const Share = ico(<path d="M12 15V4M7.500 8 12 3.500 16.500 8M5 12v5.500A2.500 2.500 0 0 0 7.500 20h9a2.500 2.500 0 0 0 2.500-2.500V12" />);
export const Dots = ico(<path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="4" />);
export const Plus = ico(<path d="M12 5v14M5 12h14" />);
export const Smile = ico(<><circle cx="12" cy="12" r="9" /><path d="M8.500 14.500c1.800 2.200 5.200 2.200 7 0M9 9.500h.01M15 9.500h.01" /></>);
export const Back = ico(<path d="M14.500 5 7.500 12l7 7" />);
export const Tick = ({ done }: { done: boolean }) => <svg className="sq-tick" width="17" height="12" viewBox="0 0 17 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={done ? "Delivered" : "Waiting"}>{done ? <path d="m1 6.500 3.500 3.500L11 2.500M7.500 9.500l.7.5L15 2.500" /> : <path d="M8.500 1.500v4.700l3 1.800M8.500 1a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z" strokeWidth="1.600" />}</svg>;

/** A foil card that leans towards the pointer, like a trading card in the light. */
export function Tilt({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  const el = useRef<HTMLDivElement>(null);
  const move = (x: number, y: number) => { const s = el.current?.style; if (!s) return; s.setProperty("--rx", `${(0.5 - y) * 13}deg`); s.setProperty("--ry", `${(x - 0.5) * 16}deg`); s.setProperty("--px", `${x * 100}%`); s.setProperty("--py", `${y * 100}%`); };
  return <div ref={el} className={`sq-tilt ${className}`} style={style} onPointerEnter={() => buzz(4)} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); move((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }} onPointerLeave={() => move(0.5, 0.5)}>{children}<i className="sq-foil" aria-hidden="true" /></div>;
}
export function MyFace({ size, bust = true, mood }: { size: number; bust?: boolean; mood?: Mood }) { const look = useHero((h) => h.look); return <Face look={look} size={size} bust={bust} mood={mood} />; }
export const inviteLink = () => `${location.origin}${location.pathname}?add=${useSquad.getState().code}#squad`;

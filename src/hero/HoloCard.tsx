import { useEffect, useLayoutEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import { isCalm } from "../lib/juice";
import { INK, lum, mix } from "./art";
import { Hero, type Mood } from "./Hero";
import { suitById, type HeroLook } from "./types";

type Tiltable = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };

/** A foil trading card that leans towards the pointer, or with the phone. */
export function HoloCard({ look, name, level, title, width = 300, mood, tilt = true, onTap }: { look: HeroLook; name: string; level: number; title: string; width?: number; mood?: Mood; tilt?: boolean; onTap?: () => void }) {
  const el = useRef<HTMLDivElement>(null);
  const lean = (x: number, y: number) => {
    const s = el.current?.style;
    if (!s) return;
    s.setProperty("--rx", `${((0.5 - y) * 22).toFixed(2)}deg`); s.setProperty("--ry", `${((x - 0.5) * 26).toFixed(2)}deg`);
    s.setProperty("--px", `${(x * 100).toFixed(1)}%`); s.setProperty("--py", `${(y * 100).toFixed(1)}%`);
    s.setProperty("--dx", `${((x - 0.5) * -9).toFixed(1)}px`); s.setProperty("--dy", `${((y - 0.5) * -7).toFixed(1)}px`);
  };
  const move = (e: PointerEvent) => {
    if (!tilt || isCalm()) return;
    const b = e.currentTarget.getBoundingClientRect();
    el.current?.classList.add("hero-lean");
    lean(Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)), Math.max(0, Math.min(1, (e.clientY - b.top) / b.height)));
  };
  const rest = () => { el.current?.classList.remove("hero-lean"); lean(0.5, 0.5); };
  const turn = useRef((e: DeviceOrientationEvent) => {
    if (e.gamma == null || e.beta == null || isCalm()) return;
    lean(Math.max(0, Math.min(1, 0.5 + e.gamma / 50)), Math.max(0, Math.min(1, 0.5 + (e.beta - 45) / 60)));
  });
  useEffect(() => {
    const f = turn.current;
    if (!tilt || !matchMedia("(pointer: coarse)").matches || !("DeviceOrientationEvent" in window)) return;
    if (!(DeviceOrientationEvent as Tiltable).requestPermission) addEventListener("deviceorientation", f);
    return () => removeEventListener("deviceorientation", f);
  }, [tilt]);
  // iPhones only share motion after a tap and a yes from the player.
  const tap = () => {
    onTap?.();
    const api = tilt && !isCalm() && matchMedia("(pointer: coarse)").matches && "DeviceOrientationEvent" in window ? (DeviceOrientationEvent as Tiltable) : null;
    if (api?.requestPermission) void api.requestPermission().then((r) => { if (r === "granted") addEventListener("deviceorientation", turn.current); }).catch(() => {});
  };
  // Codenames can be long and the heading font is wide, so the name shrinks to fit.
  const label = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    let on = true;
    const fit = () => { const n = label.current; if (!n || !on) return; n.style.fontSize = "100px"; n.style.fontSize = `${Math.min(width * 0.088, (width * 0.82 * 100) / Math.max(1, n.offsetWidth)).toFixed(2)}px`; };
    fit(); void document.fonts.ready.then(fit);
    return () => { on = false; };
  }, [name, width]);
  const dark = lum(look.bg) < 0.5;
  return (
    <div className="hero-card-room" style={{ width, "--bgc": look.bg, "--bgl": mix(look.bg, "#FFFFFF", dark ? 0.18 : 0.6), "--bgd": mix(look.bg, look.capeColor, dark ? 0.35 : 0.3), "--cink": dark ? "#FFF7FB" : INK } as CSSProperties} onPointerMove={move} onPointerLeave={rest} onPointerUp={(e) => e.pointerType !== "mouse" && rest()} onClick={tap}>
      <div className="hero-card" ref={el}>
        <div className="hero-card-in">
          <i className="hero-rays" /><i className="hero-foil" />
          <header><span>Cape Street</span><b className="num">LV {level}</b></header>
          <div className="hero-card-art"><Hero look={look} size={Math.round(width * 0.86)} sticker mood={mood} /></div>
          <footer><strong ref={label}>{name || "No name yet"}</strong><span>{title} · {suitById(look.suit).name} suit</span></footer>
          <i className="hero-glare" />
        </div>
      </div>
    </div>
  );
}

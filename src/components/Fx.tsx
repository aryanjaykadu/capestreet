import { useRef, type CSSProperties, type ReactNode } from "react";
import { isCalm } from "../lib/juice";

/** Tilts in 3D towards the pointer and moves a holographic sheen across the surface. */
export function Tilt({ children, className = "", style, max = 9, foil }: { children: ReactNode; className?: string; style?: CSSProperties; max?: number; foil?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const set = (x: number, y: number, on: boolean) => { const s = ref.current!.style; s.setProperty("--rx", `${on ? (0.5 - y) * max * 2 : 0}deg`); s.setProperty("--ry", `${on ? (x - 0.5) * max * 2 : 0}deg`); s.setProperty("--mx", `${x * 100}%`); s.setProperty("--my", `${y * 100}%`); };
  return (
    <div ref={ref} className={`tilt ${className}`} style={style}
      onPointerMove={(e) => { if (isCalm()) return; const r = e.currentTarget.getBoundingClientRect(); set((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, true); }}
      onPointerLeave={() => set(0.5, 0.5, false)}>
      {children}{foil && <i className="foil-sheen" aria-hidden="true" />}
    </div>
  );
}

const INK = ["#DE7FA2", "#6B9BD1", "#DDA93F", "#9A86CF", "#5BAF90"];
/** A small comic burst: rays, dots and an optional word. */
export function burst(x: number, y: number, word = "", power = 1) {
  if (isCalm()) return;
  const el = document.createElement("div");
  el.className = "burst"; el.style.left = `${x}px`; el.style.top = `${y}px`;
  const n = Math.round(12 * power);
  el.innerHTML = Array.from({ length: n }, (_, i) => `<i style="--a:${(360 / n) * i + Math.random() * 14}deg;--d:${(46 + Math.random() * 46) * power}px;--c:${INK[i % INK.length]};--w:${i % 3 ? 5 : 9}px"></i>`).join("");
  if (word) { const b = document.createElement("b"); b.textContent = word; el.append(b); }
  document.body.append(el); setTimeout(() => el.remove(), 900);
}
export function shake(power = 1) {
  if (isCalm()) return;
  document.querySelector(".lesson-main")?.animate([0, -9, 8, -6, 4, 0].map((v) => ({ transform: `translateX(${v * power}px)` })), { duration: 330, easing: "ease-out" });
}

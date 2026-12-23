import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { buzz, play } from "../lib/juice";

/** The Material 3 Expressive slider: a thick track, a thin handle that narrows when held, a gap around it, and stops. */
export interface SliderProps {
  value: number; min?: number; max?: number; step?: number; disabled?: boolean;
  onChange?: (e: unknown, v: number) => void; onChangeCommitted?: (e: unknown, v: number) => void;
  "aria-label"?: string; getAriaValueText?: (v: number) => string;
  /** Track 16, 24, 40, 56 or 96 pixels tall. */
  size?: "xs" | "s" | "m" | "l" | "xl";
  /** Fills from the middle instead of the left. */
  centered?: boolean;
  /** Shown inside the track. Needs size m or larger. */
  icon?: ReactNode;
  /** Text in the bubble while dragging. Defaults to the spoken value. */
  bubble?: ((v: number) => string) | false;
  stops?: boolean; color?: string; className?: string; style?: CSSProperties; quiet?: boolean; vertical?: boolean;
}

export function Slider({ value, min = 0, max = 100, step = 1, disabled, onChange, onChangeCommitted, getAriaValueText, size = "xs", centered, icon, bubble, stops, color, className = "", style, quiet, vertical, ...aria }: SliderProps) {
  const el = useRef<HTMLDivElement>(null), [held, setHeld] = useState(false), last = useRef(value), ticked = useRef(0);
  last.current = value;
  const span = max - min || 1, at = Math.max(0, Math.min(1, (value - min) / span)), places = (String(step).split(".")[1] ?? "").length;
  const fit = (v: number) => Math.max(min, Math.min(max, Number((min + Math.round((v - min) / step) * step).toFixed(places))));
  const move = (e: unknown, v: number) => {
    const n = fit(v);
    if (n === last.current) return;
    last.current = n;
    const now = performance.now();
    if (!quiet && now - ticked.current > 40) { ticked.current = now; play("tick"); buzz(n === min || n === max ? 12 : 4); }
    onChange?.(e, n);
  };
  const from = (e: PointerEvent) => { const r = el.current!.getBoundingClientRect(); return min + span * (vertical ? (r.bottom - e.clientY) / r.height : (e.clientX - r.left) / r.width); };
  const down = (e: PointerEvent) => { if (disabled || e.button) return; el.current!.setPointerCapture(e.pointerId); setHeld(true); move(e, from(e)); (el.current!.querySelector(".sl-handle") as HTMLElement).focus({ preventScroll: true }); };
  const release = (e: PointerEvent) => { if (!held) return; setHeld(false); onChangeCommitted?.(e, last.current); };
  const key = (e: KeyboardEvent) => {
    const big = Math.max(step, span / 10), to: Record<string, number> = { ArrowRight: value + step, ArrowUp: value + step, ArrowLeft: value - step, ArrowDown: value - step, PageUp: value + big, PageDown: value - big, Home: min, End: max };
    if (disabled || !(e.key in to)) return;
    e.preventDefault(); e.stopPropagation(); move(e, to[e.key]); onChangeCommitted?.(e, last.current);
  };
  const count = Math.round(span / step), dots = stops ?? count <= 12, text = getAriaValueText?.(value);
  const zero = centered ? Math.max(0, Math.min(1, (0 - min) / span)) || 0.5 : 0;
  return (
    <div ref={el} className={`sl sl-${size}${held ? " held" : ""}${disabled ? " off" : ""}${vertical ? " sl-up" : ""} ${className}`} onPointerDown={down} onPointerMove={(e) => { if (held) move(e, from(e)); }} onPointerUp={release} onPointerCancel={release}
      style={{ "--p": at, "--z": zero, ...(color ? { "--sl": color } : {}), ...style } as CSSProperties}>
      <span className="sl-track" aria-hidden="true">
        {centered ? <><i className="sl-rest sl-left" /><i className="sl-on sl-mid" /><i className="sl-rest" /></> : <><i className="sl-on" /><i className="sl-rest" /></>}
        {icon && <span className={`sl-icon${at < 0.14 ? " out" : ""}`}>{icon}</span>}
        {dots ? Array.from({ length: count + 1 }, (_, i) => i / count).map((x) => <b key={x} className={`sl-dot${Math.abs(x - at) < 0.02 ? " here" : (centered ? x > Math.min(at, zero) && x < Math.max(at, zero) : x < at) ? " in" : ""}`} style={{ "--x": x } as CSSProperties} />) : <b className={`sl-dot${at > 0.985 ? " here" : ""}`} style={{ "--x": 1 } as CSSProperties} />}
      </span>
      <span className="sl-handle" role="slider" tabIndex={disabled ? -1 : 0} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={text} aria-disabled={disabled || undefined} aria-orientation={vertical ? "vertical" : undefined} aria-label={aria["aria-label"]} onKeyDown={key}>
        {bubble !== false && <span className="sl-bubble" aria-hidden="true">{bubble ? bubble(value) : text ?? value.toLocaleString("en-US")}</span>}
      </span>
    </div>
  );
}

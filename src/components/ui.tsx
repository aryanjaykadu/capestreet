import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Dialog from "@mui/material/Dialog";
import SwipeableDrawer from "@mui/material/SwipeableDrawer";
import useMediaQuery from "@mui/material/useMediaQuery";
import { animate } from "motion/react";
import type { Hue } from "../data/course";
import { buzz, isCalm, play } from "../lib/juice";
import { Cheddar, Close } from "./Icons";

/** Material's "fast spatial" spring: quick, with a little overshoot. */
export const pop = { type: "spring", stiffness: 800, damping: 36, mass: 1 } as const;
/** "Default spatial": for cards and whole panels. */
export const glide = { type: "spring", stiffness: 380, damping: 30, mass: 1 } as const;
/** A subject's colours, ready for a style prop. They change with light and dark by themselves. */
export const hueVars = (h: Hue) => ({ "--b": `var(--${h}-b)`, "--bt": `var(--${h}-bt)`, "--h": `var(--${h}-h)`, "--ht": `var(--${h}-ht)`, "--he": `var(--${h}-e)`, "--hs": `var(--${h}-s)`, "--hd": `var(--${h}-d)` }) as CSSProperties;

type Tone = "accent" | "white" | "good" | "bad" | "blue" | "ghost" | "hue" | "line";
/** Google's Material 3 Expressive button. It squares off while pressed, then springs back. */
const KIND: Record<Tone, string> = { accent: "btn-filled", white: "btn-tonal", good: "btn-filled btn-good", bad: "btn-filled btn-bad", blue: "btn-filled btn-counter", ghost: "btn-text", hue: "btn-filled btn-hue", line: "btn-outlined" };
export function Btn({ children, onClick, tone = "accent", disabled, full, small, big, style, label, type = "button", quiet, square }: {
  children: ReactNode; onClick?: () => void; tone?: Tone; disabled?: boolean; full?: boolean; small?: boolean; big?: boolean; style?: CSSProperties; label?: string; type?: "button" | "submit"; quiet?: boolean; square?: boolean;
}) {
  return (
    <button type={type} disabled={disabled} aria-label={label} style={style} className={`btn ${KIND[tone]} ${small ? "btn-sm" : big ? "btn-lg" : "btn-md"} ripple focus-ring-outer${full ? " btn-full" : ""}${square ? " btn-square" : ""}`}
      onClick={() => { if (!quiet) play("tap"); buzz(); onClick?.(); }}>
      {children}
    </button>
  );
}

export function IconBtn({ label, onClick, children, submit, tone = "tonal", pressed }: { label: string; onClick?: () => void; children: ReactNode; submit?: boolean; tone?: "tonal" | "filled" | "standard" | "outlined"; pressed?: boolean }) {
  return <button type={submit ? "submit" : "button"} className={`icon-btn icon-btn-${tone} icon-btn-sm ripple focus-ring-outer`} data-back={/^(Close|Back|Leave)/.test(label) || undefined} aria-label={label} aria-pressed={pressed} onClick={() => { play("tap"); buzz(); onClick?.(); }}>{children}</button>;
}

/** Google's switch. The handle grows when it's on and swells while you hold it. */
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return <input type="checkbox" role="switch" className="switch ripple focus-ring-outer" checked={checked} aria-label={label} onChange={(e) => { play("tick"); buzz(8); onChange(e.target.checked); }} />;
}

/** A bottom sheet on phones, a dialog on larger screens. */
export function Sheet({ open, onClose, children, title, wide }: { open: boolean; onClose: () => void; children: ReactNode; title?: string; wide?: boolean }) {
  const desk = useMediaQuery("(min-width: 760px)");
  const body = (
    <div className="sheet">
      {!desk && <span className="grabber" aria-hidden="true" />}
      {title && <header className="sheet-head"><h2>{title}</h2><IconBtn label="Close" onClick={onClose}><Close size={20} /></IconBtn></header>}
      {children}
    </div>
  );
  return desk
    ? <Dialog open={open} onClose={onClose} fullWidth maxWidth={wide ? "sm" : "xs"} aria-label={title}>{body}</Dialog>
    : <SwipeableDrawer anchor="bottom" open={open} onClose={onClose} onOpen={() => {}} disableSwipeToOpen ModalProps={{ keepMounted: false }} aria-label={title}>{body}</SwipeableDrawer>;
}

export function Count({ to, pre = "", post = "", from = 0, time = 0.9, digits = 0, locale = "en-US" }: { to: number; pre?: string; post?: string; from?: number; time?: number; digits?: number; locale?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(from);
  const show = (v: number) => (v < 0 && pre ? "−" : "") + pre + (pre ? Math.abs(v) : v).toLocaleString(locale, { maximumFractionDigits: digits, minimumFractionDigits: digits }) + post;
  useEffect(() => {
    const el = ref.current!;
    if (isCalm()) { el.textContent = show(to); prev.current = to; return; }
    const c = animate(prev.current, to, { duration: time, ease: [0.2, 0.8, 0.2, 1], onUpdate: (v) => { prev.current = v; el.textContent = show(v); } });
    return () => c.stop();
  }, [to, pre, post, digits, locale]);
  return <span ref={ref} className="num">{show(from)}</span>;
}

/** Material's progress bar: a gap after the filled part and a stop at the end. The big one is a moving wave. */
export function Bar({ value, color, big, label }: { value: number; color?: string; big?: boolean; label?: string }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className={`bar${big ? " bar-big" : ""}${v >= 0.995 ? " full" : v <= 0.005 ? " none" : ""}`} role="progressbar" aria-label={label} aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100} style={{ "--v": v, ...(color ? { "--bar": color } : {}) } as CSSProperties}>
      <i /><s />
    </div>
  );
}

/** Google's connected button group. The chosen part turns round and takes the colour. */
export function Segments<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: ReactNode; icon?: ReactNode }[]; id?: string; label?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const move = (d: number) => { const i = options.findIndex((o) => o.id === value), n = options[(i + d + options.length) % options.length]; play("tick"); onChange(n.id); requestAnimationFrame(() => box.current?.querySelector<HTMLElement>("[aria-selected=true]")?.focus()); };
  return (
    <div className="segments" role="tablist" aria-label={label} ref={box} onKeyDown={(e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); e.stopPropagation(); move(e.key === "ArrowRight" ? 1 : -1); } }}>
      {options.map((o) => (
        <button key={o.id} role="tab" aria-selected={value === o.id} tabIndex={value === o.id ? 0 : -1} className="ripple" onClick={() => { if (value !== o.id) { play("tick"); buzz(5); onChange(o.id); } }}>
          {o.icon}<b>{o.label}</b>
        </button>
      ))}
    </div>
  );
}

/** Filter chips. The chosen ones grow a tick. */
export function Chips<T extends string>({ value, onChange, options, label, roll }: { value: T; onChange: (v: T) => void; options: { id: T; label: ReactNode }[]; label?: string; /** One row that scrolls sideways. */ roll?: boolean }) {
  return <div className={`fchips ${roll ? "roll" : ""}`} role="group" aria-label={label}>{options.map((o) => <button key={o.id} aria-pressed={value === o.id} className="fchip ripple" onClick={() => { play("tick"); buzz(5); onChange(o.id); }}><svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path d="m4 9.500 3.400 3.300L14 5.500" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" /></svg><span>{o.label}</span></button>)}</div>;
}

export const Price = ({ n, size = 18 }: { n: number; size?: number }) => <span className="price"><Cheddar size={size} /><span className="num">{n}</span></span>;

export function useNow(ms: number) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}
export const clock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
export const usd = (n: number, digits = 2) => `${n < 0 ? "−" : ""}$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
export const pct = (n: number) => `${n < 0 ? "−" : "+"}${Math.abs(n * 100).toFixed(1)}%`;

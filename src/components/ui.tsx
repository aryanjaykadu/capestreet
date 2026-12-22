import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import ButtonBase from "@mui/material/ButtonBase";
import Dialog from "@mui/material/Dialog";
import SwipeableDrawer from "@mui/material/SwipeableDrawer";
import useMediaQuery from "@mui/material/useMediaQuery";
import { animate, motion } from "motion/react";
import { HUES } from "../theme";
import type { Hue } from "../data/course";
import { buzz, isCalm, play } from "../lib/juice";
import { Cheddar, Close } from "./Icons";

export const pop = { type: "spring", stiffness: 520, damping: 26 } as const;
export const hueVars = (h: Hue) => ({ "--h": HUES[h].base, "--he": HUES[h].edge, "--hs": HUES[h].soft, "--hd": HUES[h].deep }) as CSSProperties;

type Tone = "accent" | "white" | "good" | "bad" | "blue" | "ghost" | "hue";
export function Btn({ children, onClick, tone = "accent", disabled, full, small, style, label, type = "button", quiet }: {
  children: ReactNode; onClick?: () => void; tone?: Tone; disabled?: boolean; full?: boolean; small?: boolean; style?: CSSProperties; label?: string; type?: "button" | "submit"; quiet?: boolean;
}) {
  return (
    <ButtonBase disableRipple type={type} disabled={disabled} aria-label={label} style={style}
      className={`btn btn-${tone}${full ? " btn-full" : ""}${small ? " btn-small" : ""}`}
      onClick={() => { if (!quiet) play("tap"); buzz(); onClick?.(); }}>
      {children}
    </ButtonBase>
  );
}

export function IconBtn({ label, onClick, children, submit }: { label: string; onClick?: () => void; children: ReactNode; submit?: boolean }) {
  return <ButtonBase disableRipple type={submit ? "submit" : "button"} className="iconbtn" aria-label={label} onClick={() => { play("tap"); buzz(); onClick?.(); }}>{children}</ButtonBase>;
}

/** A bottom sheet on phones, a dialog on larger screens. */
export function Sheet({ open, onClose, children, title, wide }: { open: boolean; onClose: () => void; children: ReactNode; title?: string; wide?: boolean }) {
  const desk = useMediaQuery("(min-width: 760px)");
  const body = (
    <div className="sheet">
      {!desk && <span className="grabber" aria-hidden="true" />}
      {title && <header className="sheet-head"><h2>{title}</h2><IconBtn label="Close" onClick={onClose}><Close size={18} /></IconBtn></header>}
      {children}
    </div>
  );
  return desk
    ? <Dialog open={open} onClose={onClose} fullWidth maxWidth={wide ? "sm" : "xs"} aria-label={title}>{body}</Dialog>
    : <SwipeableDrawer anchor="bottom" open={open} onClose={onClose} onOpen={() => {}} disableSwipeToOpen ModalProps={{ keepMounted: false }} aria-label={title}>{body}</SwipeableDrawer>;
}

export function Count({ to, pre = "", post = "", from = 0, time = 0.9, digits = 0 }: { to: number; pre?: string; post?: string; from?: number; time?: number; digits?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(from);
  const show = (v: number) => pre + v.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits }) + post;
  useEffect(() => {
    const el = ref.current!;
    if (isCalm()) { el.textContent = show(to); prev.current = to; return; }
    const c = animate(prev.current, to, { duration: time, ease: [0.2, 0.8, 0.2, 1], onUpdate: (v) => { prev.current = v; el.textContent = show(v); } });
    return () => c.stop();
  }, [to]);
  return <span ref={ref} className="num">{show(from)}</span>;
}

export function Bar({ value, color, big, label }: { value: number; color?: string; big?: boolean; label?: string }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className={`bar${big ? " bar-big" : ""}`} role="progressbar" aria-label={label} aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100}>
      <motion.i initial={false} animate={{ width: `${v * 100}%` }} transition={{ type: "spring", stiffness: 160, damping: 22 }} style={{ background: color }} />
    </div>
  );
}

export function Segments<T extends string>({ value, onChange, options, id }: { value: T; onChange: (v: T) => void; options: { id: T; label: string }[]; id: string }) {
  return (
    <div className="segments" role="tablist">
      {options.map((o) => (
        <button key={o.id} role="tab" aria-selected={value === o.id} onClick={() => { if (value !== o.id) { play("tick"); buzz(5); onChange(o.id); } }}>
          {value === o.id && <motion.span layoutId={`seg-${id}`} className="segment-thumb" transition={pop} />}
          <b>{o.label}</b>
        </button>
      ))}
    </div>
  );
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

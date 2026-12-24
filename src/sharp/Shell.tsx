import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import type { Hue } from "../data/course";
import { IconBtn, hueVars } from "../components/ui";
import { Back, Close } from "../components/Icons";
import { growth } from "../components/Fly";
import "./sharp.css";

/** The full screen both gyms open in. Escape and the back button step out one level at a time. */
export function Shell({ name, hue, onClose, onBack, middle, children }: { name: string; hue: Hue; onClose: () => void; /** Set while something is running, to go back to the gym's front page. */ onBack?: () => void; middle?: ReactNode; children: ReactNode }) {
  const [grow] = useState(growth), box = useRef<HTMLDivElement>(null), out = onBack ?? onClose, latest = useRef(out); latest.current = out;
  useEffect(() => {
    const was = document.activeElement as HTMLElement | null, held = document.body.classList.contains("locked"); document.body.classList.add("locked"); box.current?.focus({ preventScroll: true });
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); latest.current(); return; } if (e.key !== "Tab" || !box.current) return;
      const all = [...box.current.querySelectorAll<HTMLElement>("button:not(:disabled), input:not(:disabled), summary, [tabindex='0']")].filter((x) => x.offsetParent !== null && !x.closest("[inert]")), a = all[0], z = all[all.length - 1], at = document.activeElement;
      if (e.shiftKey && (at === a || at === box.current)) { e.preventDefault(); z?.focus(); } else if (!e.shiftKey && at === z) { e.preventDefault(); a?.focus(); }
    };
    addEventListener("keydown", k); return () => { if (!held) document.body.classList.remove("locked"); removeEventListener("keydown", k); was?.focus?.({ preventScroll: true }); };
  }, []);
  return createPortal(<motion.div ref={box} tabIndex={-1} className="sharp" role="dialog" aria-modal="true" aria-label={name} style={hueVars(hue) as CSSProperties} {...grow}>
    <header>{onBack ? <IconBtn label="Back" tone="standard" onClick={onBack}><Back size={24} /></IconBtn> : <IconBtn label="Close" tone="standard" onClick={onClose}><Close size={24} /></IconBtn>}{middle ?? <b>{name}</b>}<span /></header>{children}</motion.div>, document.body);
}
/** One dash for each question: right, wrong, now, or still to come. */
export const Dashes = ({ of, got }: { of: number; got: boolean[] }) => <ol className="sharp-dashes" aria-label={`Question ${Math.min(of, got.length + 1)} of ${of}`}>{Array.from({ length: of }, (_, i) => <li key={i} className={i < got.length ? (got[i] ? "ok" : "no") : i === got.length ? "now" : ""} />)}</ol>;
export const Stars = ({ n, size = 16 }: { n: number; size?: number }) => <span className="sharp-stars" role="img" aria-label={`${n} of 3 stars`}>{[1, 2, 3].map((k) => <svg key={k} width={size} height={size} viewBox="0 0 24 24" className={k <= n ? "on" : ""} aria-hidden="true"><path d="M12 3.200l2.600 5.600 6.100.7-4.500 4.200 1.200 6L12 16.700l-5.400 3 1.200-6L3.300 9.500l6.100-.7z" /></svg>)}</span>;

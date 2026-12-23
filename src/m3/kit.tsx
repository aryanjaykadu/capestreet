import { Children, isValidElement, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode, type UIEvent } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { glide, pop } from "../components/ui";
import { play } from "../lib/juice";
import { Loading } from "./shapes";
import "@material/web/labs/gb/components/fab/fab.css";
import "@material/web/labs/gb/components/menu/menu.css";
import "@material/web/labs/gb/components/splitbutton/split-button.css";
import "@material/web/labs/gb/components/badge/badge.css";
import "@material/web/labs/gb/components/checkbox/checkbox.css";
import "@material/web/labs/gb/components/radio/radio.css";
import "@material/web/labs/gb/components/list/list.css";
import "@material/web/labs/gb/components/divider/divider.css";
import "./kit.css";

/* The rest of Material 3 Expressive: Google's own styles, with springs from motion. */

const away = (box: { current: HTMLElement | null }, open: boolean, close: () => void) => useEffect(() => {
  if (!open) return;
  const down = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) close(); }, key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
  addEventListener("pointerdown", down); addEventListener("keydown", key, true); return () => { removeEventListener("pointerdown", down); removeEventListener("keydown", key, true); };
}, [open]);
const roving = (e: React.KeyboardEvent<HTMLElement>) => { const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0; if (!d) return; e.preventDefault(); e.stopPropagation(); const all = [...e.currentTarget.querySelectorAll<HTMLElement>("button")], i = all.indexOf(document.activeElement as HTMLElement); all[(i + d + all.length) % all.length]?.focus(); };

export interface Choice { id: string; label: ReactNode; line?: ReactNode; icon?: ReactNode; on?: boolean; bad?: boolean; }
/** A menu that springs out of the button that opened it. */
export function Menu({ open, onClose, items, onPick, label, up, vibrant }: { open: boolean; onClose: () => void; items: Choice[]; onPick: (id: string) => void; label: string; up?: boolean; vibrant?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  away(box, open, onClose);
  useEffect(() => { if (open) { play("open"); box.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true }); } }, [open]);
  return <AnimatePresence>{open && (
    <motion.div ref={box} role="menu" aria-label={label} className={`menu menu-host m-menu ${up ? "up" : ""} ${vibrant ? "menu-vibrant" : ""}`} onKeyDown={roving} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.86, transition: { duration: 0.12 } }} transition={pop}>
      {items.map((i) => <button key={i.id} role={i.on === undefined ? "menuitem" : "menuitemradio"} aria-checked={i.on} className={`menu-item ripple ${i.on ? "m-on" : ""} ${i.bad ? "m-bad" : ""}`} onClick={() => { play("tick"); onClose(); onPick(i.id); }}>{i.icon && <span className="m-ico">{i.icon}</span>}<span className="menu-item-content">{i.label}{i.line && <small className="menu-item-supporting-text">{i.line}</small>}</span></button>)}
    </motion.div>)}</AnimatePresence>;
}

/** One button for the usual thing, and an arrow for the other ways to do it. */
export function SplitButton({ children, onClick, items, onPick, label, tone = "filled" }: { children: ReactNode; onClick: () => void; items: Choice[]; onPick: (id: string) => void; label: string; tone?: "filled" | "tonal" | "hue" }) {
  const [open, set] = useState(false), kind = tone === "hue" ? "btn-filled btn-hue" : `btn-${tone}`;
  return (
    <span className="split-btn m-split">
      <button className={`btn btn-md ${kind} ripple focus-ring-outer`} onClick={() => { play("tap"); onClick(); }}>{children}</button>
      <button className={`btn btn-md ${kind} ripple focus-ring-outer ${open ? "split-btn-selected" : ""}`} aria-haspopup="menu" aria-expanded={open} aria-label={label} onPointerDown={(e) => e.stopPropagation()} onClick={() => { play("tap"); set(!open); }}><svg viewBox="0 0 24 24" width="24" height="24" className="m-caret" aria-hidden="true"><path d="m6 9.500 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
      <Menu open={open} onClose={() => set(false)} items={items} onPick={onPick} label={label} up />
    </span>
  );
}

/** Google's FAB menu: the button turns into a close button while the actions spring up above it, one after another. */
export function FabMenu({ icon, label, items, onPick }: { icon: ReactNode; label: string; items: Choice[]; onPick: (id: string) => void }) {
  const [open, set] = useState(false), box = useRef<HTMLDivElement>(null), slim = innerWidth < 600, [small, setSmall] = useState(slim), [high, setHigh] = useState(slim && scrollY < 200);
  away(box, open, () => set(false));
  // On a phone it's only ever a small button, and it waits until you've scrolled past the first screen, which has the same shortcuts on it. Elsewhere the label folds away while you scroll down.
  useEffect(() => { if (slim) { const f = () => setHigh(scrollY < 200); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); } let y = scrollY; const f = () => { if (Math.abs(scrollY - y) > 8) { setSmall(scrollY > y && scrollY > 80); y = scrollY; } }; addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  return createPortal(
    <div className={`m-fab ${open ? "open" : ""} ${high && !open ? "wait" : ""}`} ref={box} onKeyDown={roving}>
      <AnimatePresence>{open && <motion.div className="m-fab-items" role="menu" aria-label={label}>{items.map((i, k) => <motion.button key={i.id} role="menuitem" className="fab fab-md fab-primary-container ripple focus-ring-outer" initial={{ opacity: 0, scaleX: 0.3, y: 22 }} animate={{ opacity: 1, scaleX: 1, y: 0 }} exit={{ opacity: 0, scaleX: 0.5, y: 12, transition: { duration: 0.1, delay: k * 0.015 } }} transition={{ ...pop, delay: (items.length - 1 - k) * 0.035 }} onClick={() => { play("pop"); set(false); onPick(i.id); }}>{i.icon}<span>{i.label}</span></motion.button>)}</motion.div>}</AnimatePresence>
      <button className={`fab fab-md ${open ? "fab-primary" : "fab-tertiary-container"} ripple focus-ring-outer m-fab-main`} aria-haspopup="menu" aria-expanded={open} aria-label={open ? "Close menu" : label} onClick={() => { play(open ? "close" : "open"); set(!open); }}><motion.span animate={{ rotate: open ? 45 : 0 }} transition={pop}>{open ? <svg viewBox="0 0 24 24" width="24" height="24"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.800" strokeLinecap="round" /></svg> : icon}</motion.span><b className={small || open ? "folded" : ""}>{label}</b></button>
    </div>, document.body);
}

export const Badge = ({ n, children }: { n?: number; children: ReactNode }) => <span className="m-badge">{children}{!!n && <motion.i key={n} className="badge badge-large" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop}>{n > 99 ? "99+" : n}</motion.i>}</span>;

export function Checkbox({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return <label className="m-check"><input type="checkbox" className="checkbox focus-ring-outer" checked={checked} onChange={(e) => { play(e.target.checked ? "on" : "off"); onChange(e.target.checked); }} /><span>{children}</span></label>;
}
/** A list where one row is chosen. */
export function RadioList<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: ReactNode; line?: ReactNode; end?: ReactNode; lang?: string }[]; label: string }) {
  const name = useId();
  return <div className="list list-segmented m-list" role="radiogroup" aria-label={label}>{options.map((o) => <label key={o.id} className={`m-item ${o.id === value ? "on" : ""}`}><input type="radio" className="radio focus-ring-outer" name={name} checked={o.id === value} onChange={() => { play("pop"); onChange(o.id); }} /><span className="m-item-text"><b lang={o.lang}>{o.label}</b>{o.line && <small>{o.line}</small>}</span>{o.end}</label>)}</div>;
}
/** A settings-style row: icon, text, and an arrow or a control. */
export function Item({ icon, label, line, end, onClick, bad }: { icon?: ReactNode; label: ReactNode; line?: ReactNode; end?: ReactNode; onClick?: () => void; bad?: boolean }) {
  const body = <>{icon && <span className="m-lead">{icon}</span>}<span className="m-item-text"><b>{label}</b>{line && <small>{line}</small>}</span>{end}</>;
  return onClick ? <button className={`m-item ripple ${bad ? "bad" : ""}`} onClick={() => { play("tap"); onClick(); }}>{body}</button> : <div className="m-item">{body}</div>;
}
export const List = ({ children, label }: { children: ReactNode; label?: string }) => <div className="list list-segmented m-list" role="group" aria-label={label}>{children}</div>;

/** Material's filled text field, with a label that floats up out of the way. */
export function TextField({ label, value, onChange, type = "text", help, error, max, auto, multi, lead, focus }: { label: string; value: string; onChange: (v: string) => void; type?: "text" | "email" | "tel"; help?: ReactNode; error?: string; max?: number; auto?: string; multi?: boolean; lead?: ReactNode; focus?: boolean }) {
  const id = useId(), p = { id, value, maxLength: max, placeholder: " ", autoComplete: auto, autoFocus: focus, "aria-invalid": !!error || undefined, "aria-describedby": help || error ? `${id}h` : undefined };
  return (
    <div className={`m-field ${error ? "bad" : ""} ${lead ? "led" : ""}`}>
      <div>{lead && <span className="m-field-lead">{lead}</span>}{multi ? <textarea {...p} rows={3} onChange={(e) => onChange(e.target.value)} /> : <input {...p} type={type} onChange={(e) => onChange(e.target.value)} />}<label htmlFor={id}>{label}</label></div>
      {(help || error || max) && <small id={`${id}h`}><span>{error ?? help}</span>{max && <span className="num">{value.length}/{max}</span>}</small>}
    </div>
  );
}

/** Material's hero carousel: the middle cards are wide, the ones at the edges squeeze thin. */
export function Carousel({ children, label, size = 230 }: { children: ReactNode; label: string; size?: number }) {
  const box = useRef<HTMLDivElement>(null), fit = () => {
    const b = box.current; if (!b) return;
    const w = b.clientWidth;
    for (const c of b.children as unknown as HTMLElement[]) {
      const x = c.offsetLeft - b.scrollLeft, over = Math.max(0, x + size - w), under = Math.max(0, -x), k = Math.min(1, Math.max(over, under) / size);
      c.style.setProperty("--k", k.toFixed(3)); c.style.setProperty("--side", under > over ? "1" : "0");
    }
  };
  useEffect(() => { fit(); const r = new ResizeObserver(fit); r.observe(box.current!); return () => r.disconnect(); }, []);
  return <div className="m-carousel" ref={box} role="group" aria-label={label} onScroll={(_: UIEvent) => fit()} style={{ "--size": `${size}px` } as CSSProperties}>{Children.toArray(children).filter(isValidElement).map((c, i) => <div key={i} className="m-slide"><div>{c}</div></div>)}</div>;
}

/** Pull the page down to refresh. The shape grows and turns as you pull. */
export function PullToRefresh({ onRefresh, children }: { onRefresh: () => Promise<unknown>; children: ReactNode }) {
  const [pull, setPull] = useState(0), [busy, setBusy] = useState(false), from = useRef<number | null>(null), ready = useRef(false);
  const end = async () => { from.current = null; if (!ready.current) return setPull(0); ready.current = false; setBusy(true); setPull(64); play("pop"); await Promise.allSettled([onRefresh(), new Promise((r) => setTimeout(r, 700))]); setBusy(false); setPull(0); play("drop"); };
  return (
    <div onTouchStart={(e) => { if (scrollY <= 0 && !busy) from.current = e.touches[0].clientY; }} onTouchMove={(e) => { if (from.current === null) return; const d = Math.max(0, e.touches[0].clientY - from.current) * 0.42; if (scrollY > 0) { from.current = null; return setPull(0); } setPull(Math.min(96, d)); if (!ready.current && d > 60) { ready.current = true; play("tick"); } else if (d < 54) ready.current = false; }} onTouchEnd={() => void end()} onTouchCancel={() => { from.current = null; ready.current = false; setPull(0); }}>
      {(pull > 0 || busy) && <div className="m-pull" style={{ transform: `translate(-50%, ${pull - 48}px) scale(${Math.min(1, pull / 60)}) rotate(${busy ? 0 : pull * 3}deg)` }}><Loading size={34} label="Refreshing" /></div>}
      {children}
    </div>
  );
}

/** One line of help on hover or keyboard focus, for every button that only has an icon. Set up once for the page. */
export function installTooltips() {
  if (!matchMedia("(hover: hover)").matches) return;
  let tip: HTMLElement | null = null, wait = 0;
  const hide = () => { clearTimeout(wait); tip?.remove(); tip = null; };
  const show = (b: HTMLElement) => { hide(); const text = b.dataset.tip ?? b.getAttribute("aria-label"); if (!text) return; wait = window.setTimeout(() => { if (!b.isConnected) return; const r = b.getBoundingClientRect(); tip = document.createElement("div"); tip.className = "m-tip"; tip.setAttribute("role", "tooltip"); tip.textContent = text; document.body.append(tip); const w = tip.offsetWidth, low = r.bottom + 44 < innerHeight; tip.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.x + r.width / 2 - w / 2))}px`; tip.style.top = `${low ? r.bottom + 6 : r.top - 34}px`; }, 450); };
  document.addEventListener("pointerover", (e) => { const b = (e.target as Element).closest?.<HTMLElement>(".icon-btn, [data-tip]"); if (b) show(b); else if (tip) hide(); }, { passive: true });
  document.addEventListener("pointerout", (e) => { if ((e.target as Element).closest?.(".icon-btn, [data-tip]")) hide(); }, { passive: true });
  document.addEventListener("pointerdown", hide, { passive: true }); addEventListener("scroll", hide, { passive: true });
}
export { glide };

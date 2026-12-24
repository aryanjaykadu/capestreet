import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls } from "motion/react";
import { Close } from "./Icons";
import { IconBtn } from "./ui";
import "./sheet.css";

/** True while a media query matches. */
export function useMedia(q: string) {
  const [on, set] = useState(() => typeof matchMedia !== "undefined" && matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, [q]);
  return on;
}

const TABBABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
/** Everything behind the top sheet is out of reach for taps, the Tab key and screen readers. Sheets can stack. */
const stack: HTMLElement[] = [];
const shade = () => { const top = stack.at(-1); for (const el of [...document.body.children] as HTMLElement[]) if (el.tagName !== "SCRIPT" && !el.hasAttribute("data-live")) el.toggleAttribute("inert", !!top && el !== top); document.documentElement.classList.toggle("has-sheet", !!top); };

/** A panel over the page: it slides up from the bottom on phones, and opens in the middle on computers. */
export function Sheet(p: { open: boolean; onClose: () => void; children: ReactNode; title?: string; wide?: boolean }) {
  return <AnimatePresence>{p.open && <Panel key="sheet" {...p} />}</AnimatePresence>;
}

function Panel({ onClose, children, title, wide }: { onClose: () => void; children: ReactNode; title?: string; wide?: boolean }) {
  const desk = useMedia("(min-width: 760px)"), [host] = useState(() => { const d = document.createElement("div"); d.className = "sheet-host"; return d; }), box = useRef<HTMLDivElement>(null), pull = useDragControls(), shut = useRef(onClose); shut.current = onClose;
  // The host joins the page before the first paint, so the sheet can take focus as soon as it opens.
  const [ready] = useState(() => { document.body.append(host); return true; });
  useEffect(() => {
    const was = document.activeElement as HTMLElement | null; if (!host.isConnected) document.body.append(host); stack.push(host); shade();
    const el = box.current!; if (!el.contains(document.activeElement)) (el.querySelector<HTMLElement>("[data-first]") ?? el).focus({ preventScroll: true });
    return () => { stack.splice(stack.indexOf(host), 1); shade(); host.remove(); if (was?.isConnected) was.focus({ preventScroll: true }); };
  }, [host]);
  const key = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); shut.current(); return; }
    if (e.key !== "Tab") return; const all = [...box.current!.querySelectorAll<HTMLElement>(TABBABLE)].filter((x) => x.offsetParent !== null), first = all[0], last = all.at(-1);
    if (!first) { e.preventDefault(); return; } if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) { e.preventDefault(); last!.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  const off = desk ? { opacity: 0, scale: 0.92, y: 16 } : { y: "105%" };
  return ready ? createPortal(
    <div className={`modal ${desk ? "desk" : ""}`}>
      <motion.div className="modal-back" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} onClick={() => shut.current()} />
      <motion.div ref={box} className={`modal-box ${wide ? "wide" : ""}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} onKeyDown={key}
        initial={off} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ ...off, transition: { duration: 0.17, ease: [0.4, 0, 1, 1] } }} transition={{ type: "spring", stiffness: 430, damping: 36 }}
        drag={desk ? false : "y"} dragControls={pull} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0.04, bottom: 0.9 }} onDragEnd={(_, i) => { if (i.offset.y > 110 || i.velocity.y > 600) shut.current(); }}>
        {!desk && <div className="modal-grip" onPointerDown={(e) => pull.start(e)}><span className="grabber" aria-hidden="true" /></div>}
        <div className="sheet">{title && <header className="sheet-head" onPointerDown={(e) => { if (!desk && !(e.target as Element).closest("button")) pull.start(e); }}><h2>{title}</h2><IconBtn label="Close" onClick={() => shut.current()}><Close size={20} /></IconBtn></header>}{children}</div>
      </motion.div>
    </div>, host) : null;
}

/** A short message at the top of the screen. It leaves by itself, and waits while the pointer is on it. */
export function Toast({ text, onDone, time = 3600 }: { text: string; onDone: () => void; time?: number }) {
  const [held, hold] = useState(false), done = useRef(onDone); done.current = onDone;
  useEffect(() => { if (!text || held) return; const t = setTimeout(() => done.current(), time); return () => clearTimeout(t); }, [text, held, time]);
  return createPortal(<div className="toast-spot" data-live role="status" aria-live="polite"><AnimatePresence>{text && <motion.div key={text} className="toast" initial={{ y: -50, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -40, opacity: 0, transition: { duration: 0.14 } }} transition={{ type: "spring", stiffness: 520, damping: 30 }} onPointerEnter={() => hold(true)} onPointerLeave={() => hold(false)} onClick={() => done.current()}>{text}</motion.div>}</AnimatePresence></div>, document.body);
}

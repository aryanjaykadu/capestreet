import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useHero } from "../hero/store";
import { Bar, Btn, glide, hueVars, pop } from "../components/ui";
import { Bolt, Moon, Next, Sun } from "../components/Icons";
import { isCalm, play } from "../lib/juice";
import { useNav } from "../nav";
import type { Track } from "../tracks";
import { SP, VIEW } from "../anime/stage";
import { plot, useStage, useWorld } from "../anime/useStage";
import { isNight } from "../anime/world";
import "./street.css";

/** One clap of thunder per visit is plenty. */
let stormed = false;
export interface Lot { t: Track; done: number; total: number; next: string; level: number; }

/** A street you fly along. The building in the middle is the course you're about to play, and the sky knows how your day is going. */
export function Street({ lots, start, onPlay, onEnter }: { lots: Lot[]; start: string; onPlay: (l: Lot) => void; onEnter: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null), hero = useHero(), world = useWorld(), busy = useNav((n) => !!n.run || !!n.paywall || !!n.teach || !!n.calls || !!n.bell || !!n.place), wide = useRef(372), drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const first = Math.max(0, lots.findIndex((l) => l.t.id === start)), [at, setAt] = useState(first), [going, setGoing] = useState(false), [spin, setSpin] = useState(false), now = lots[at];
  const plots = useMemo(() => lots.map((l) => plot(l.t, l.done, l.total)), [lots]), cleared = lots.reduce((n, l) => n + l.done, 0), was = useRef(cleared);
  const { canvas, stage, wake } = useStage({ lots: plots, look: hero.look, world, start: first, asleep: busy, hooks: { onLand: () => play("drop"), onThunder: () => { if (!stormed) { stormed = true; play("thunder"); } } } });
  // One building per swipe, wherever the painter put it.
  useEffect(() => { const b = box.current!, fit = () => { const w = Math.round((b.clientHeight / VIEW) * SP); if (w === wide.current && b.dataset.ready) return; const i = b.dataset.ready ? Math.round(b.scrollLeft / wide.current) : first; wide.current = w; b.dataset.ready = "1"; b.style.setProperty("--lot", `${w}px`); b.scrollLeft = i * w; stage.current?.focus(i, true); wake(); }, o = new ResizeObserver(fit); fit(); o.observe(b); return () => o.disconnect(); }, []);
  // Coming back from a finished level: the window lights up and the street goes wild.
  useEffect(() => { if (busy) return; const up = cleared - was.current; was.current = cleared; if (up > 0) { stage.current?.cheer(3); stage.current?.boom(5); play("burst"); } }, [cleared, busy]);
  const scrolled = () => { const b = box.current; if (!b) return; const v = b.scrollLeft / wide.current; if (isCalm()) { stage.current?.focus(Math.round(v), true); wake(); } else stage.current?.scrub(Math.max(-0.2, Math.min(lots.length - 0.8, v))); const i = Math.max(0, Math.min(lots.length - 1, Math.round(v))); setAt((o) => { if (o !== i) play("tick"); return i; }); };
  const to = (i: number) => box.current!.scrollTo({ left: Math.max(0, Math.min(lots.length - 1, i)) * wide.current, behavior: isCalm() ? "auto" : "smooth" });
  const enter = async () => { if (going) return; setGoing(true); play("go"); if (!isCalm()) await stage.current?.enter(); onEnter(now.t.id); };
  const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); to(at + (e.key === "ArrowRight" ? 1 : -1)); } else if (e.key === "Enter") { e.preventDefault(); void enter(); } };
  // A mouse can drag the street too. Touch screens scroll it by themselves.
  const down = (e: PointerEvent) => { if (e.pointerType === "mouse" && e.button === 0) drag.current = { x: e.clientX, left: box.current!.scrollLeft, moved: false }; };
  const move = (e: PointerEvent) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 5 && !d.moved) { d.moved = true; box.current!.style.scrollSnapType = "none"; box.current!.setPointerCapture(e.pointerId); } if (d.moved) box.current!.scrollLeft = d.left - dx; };
  const up = (e: PointerEvent) => { const d = drag.current; drag.current = null; if (d?.moved) { box.current!.style.scrollSnapType = ""; const dx = e.clientX - d.x, i = Math.round(d.left / wide.current); to(Math.abs(dx) > 60 ? i - Math.sign(dx) * Math.max(1, Math.round(Math.abs(dx) / wide.current)) : i); } };
  // Hold the sun and the whole day goes by.
  const day = useRef(0), hold = (on: boolean) => { clearInterval(day.current); setSpin(on); const s = stage.current; if (!s) return; if (!on) { s.setHour(null); wake(); return; } play("charge"); let h = s.hour; day.current = window.setInterval(() => { h = (h + 0.16) % 24; s.setHour(h); if (isCalm()) wake(); }, 40); };
  useEffect(() => () => clearInterval(day.current), []);
  return (
    <section className={`street ${going ? "going" : ""}`} aria-label="Cape Street" style={hueVars(now.t.hue)}>
      <div className="st-view">
        <canvas ref={canvas} aria-hidden="true" />
        <div className="st-scroll" ref={box} onScroll={scrolled} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} role="listbox" aria-label="Courses" tabIndex={0} onKeyDown={key} aria-activedescendant={`lot-${now.t.id}`}>
          <div className="st-row">{lots.map((l, i) => <div key={l.t.id} id={`lot-${l.t.id}`} role="option" aria-selected={i === at} aria-label={`${l.t.name}, ${l.done} of ${l.total} levels`} className="st-lot" onClick={() => { if (i === at) void enter(); else to(i); }} />)}</div>
        </div>
        <button className={`st-sun ${spin ? "on" : ""}`} aria-label="Hold to watch the day go by" title="Hold to watch the day go by" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); hold(true); }} onPointerUp={() => hold(false)} onPointerCancel={() => hold(false)} onKeyDown={(e) => { if (e.key === " " && !e.repeat) { e.preventDefault(); hold(true); } }} onKeyUp={() => hold(false)} onContextMenu={(e) => e.preventDefault()}>{isNight(world.hour) ? <Moon size={22} /> : <Sun size={22} />}</button>
        <AnimatePresence mode="wait"><motion.p key={world.why} className="st-why" initial={{ opacity: 0, x: -30, rotate: -4 }} animate={{ opacity: 1, x: 0, rotate: -1.2 }} exit={{ opacity: 0 }} transition={pop}>{world.why}</motion.p></AnimatePresence>
      </div>
      <div className="st-panel">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={now.t.id} className="st-about" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={glide}>
            <h2>{now.t.name}</h2><p>{now.t.line}</p><div className="st-prog"><Bar value={now.done / now.total} label={`${now.t.name} progress`} color="var(--h)" /><small className="num">{now.done}/{now.total}</small></div>
          </motion.div>
        </AnimatePresence>
        <div className="st-go"><Btn tone="hue" big onClick={() => onPlay(now)}>{now.done ? "Play" : "Start"} <motion.span key={now.next} className="price" initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={pop}><Bolt size={20} />+15</motion.span></Btn><button className="st-in ripple" onClick={() => void enter()} aria-label={`See all ${now.t.name} levels`}><span>All levels</span><Next size={20} /></button></div>
      </div>
      <div className="st-dots" aria-hidden="true">{lots.map((l, i) => <i key={l.t.id} className={i === at ? "on" : ""} style={{ "--k": Math.min(3, Math.abs(i - at)) } as CSSProperties} />)}</div>
    </section>
  );
}

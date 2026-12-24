import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { isCalm, play } from "../lib/juice";
import { wheelGate } from "./wheel";

export interface ReelHandle { move: (d: number) => void; }
/** A stack of full-screen cards. The browser does the swiping. Only the card on screen and its two neighbours are really there, so it stays light on a cheap phone. */
export function Reel({ keys, names, start = 0, onAt, draw, handle }: { keys: string[]; names: string[]; start?: number; onAt: (i: number) => void; draw: (i: number, on: boolean) => ReactNode; handle: Ref<ReelHandle> }) {
  const box = useRef<HTMLDivElement>(null), [at, setAt] = useState(start), now = useRef(start), aim = useRef(start), timer = useRef(0), count = useRef(keys.length); count.current = keys.length;
  const land = (i: number) => { if (i === now.current || i < 0 || i >= count.current) return; now.current = i; setAt(i); play("nav"); };
  const move = (d: number) => {
    const el = box.current; if (!el) return; const to = Math.max(0, Math.min(count.current - 1, aim.current + d)); if (to === aim.current && to === now.current) return; aim.current = to;
    el.scrollTo({ top: to * el.clientHeight, behavior: isCalm() ? "instant" : "smooth" }); clearTimeout(timer.current); timer.current = window.setTimeout(() => { aim.current = now.current; }, 900);
  };
  useImperativeHandle(handle, () => ({ move }));
  useLayoutEffect(() => { const el = box.current!; el.scrollTo({ top: start * el.clientHeight, behavior: "instant" }); let h = el.clientHeight; const r = new ResizeObserver(() => { if (el.clientHeight !== h) { h = el.clientHeight; el.scrollTo({ top: now.current * h, behavior: "instant" }); } }); r.observe(el); return () => { r.disconnect(); clearTimeout(timer.current); }; }, []);
  useEffect(() => {
    const el = box.current!, gate = wheelGate();
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      // A tall card scrolls inside itself first, for people with very big text.
      const inner = (e.target as Element).closest?.(".fd-body"); if (inner && inner.scrollHeight > inner.clientHeight + 4 && (e.deltaY > 0 ? inner.scrollTop + inner.clientHeight < inner.scrollHeight - 2 : inner.scrollTop > 1)) return;
      e.preventDefault(); const d = gate(e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1), e.timeStamp); if (d) move(d);
    };
    el.addEventListener("wheel", wheel, { passive: false }); return () => el.removeEventListener("wheel", wheel);
  }, []);
  // Focus follows the card, so a screen reader starts at the top of it.
  useEffect(() => { onAt(at); const el = box.current!.children[at] as HTMLElement | undefined; el?.focus({ preventScroll: true }); }, [at]);
  return <div className="fd-reel" ref={box} role="feed" aria-label="Cards" onScroll={(e) => { const el = e.currentTarget; land(Math.round(el.scrollTop / (el.clientHeight || 1))); }}>
    {keys.map((k, i) => <article key={k} className="fd-slide" tabIndex={-1} aria-posinset={i + 1} aria-setsize={keys.length} aria-label={names[i]} inert={i !== at}>{Math.abs(i - at) <= 1 && draw(i, i === at)}</article>)}
  </div>;
}

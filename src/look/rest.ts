import { isCalm } from "../lib/juice";
import { checkCover } from "../components/Fly";

/** Keeps characters alive without wasting anything. A motion that never stops inside a drawing makes the phone redo the picture on every frame, so blinks, ear flicks and tail wags happen now and then instead, and only for characters you can see. */
export function letRest() {
  if (typeof IntersectionObserver === "undefined") return; const find = "svg.pip, svg.cast, svg.hero-live, svg.mark, .bell-card svg", known = new WeakSet<Element>(), here = new Set<Element>();
  const sight = new IntersectionObserver((list) => { for (const e of list) { e.target.toggleAttribute("data-rest", !e.isIntersecting); if (e.isIntersecting) here.add(e.target); else here.delete(e.target); } }, { rootMargin: "60px" });
  const look = () => { due = 0; checkCover(); for (const el of document.querySelectorAll(find)) if (!known.has(el)) { known.add(el); sight.observe(el); } }; let due = 0;
  new MutationObserver(() => { due ||= window.setTimeout(look, 300); }).observe(document.body, { childList: true, subtree: true }); look();
  const once = (el: Element, what: string, ms: number) => { el.setAttribute(what, ""); setTimeout(() => el.removeAttribute(what), ms); };
  setInterval(() => { if (document.hidden || isCalm()) return; for (const el of here) { if (!el.isConnected) { here.delete(el); continue; } if (Math.random() < 0.15) once(el, "data-blink", 240); if (el.classList.contains("pip") && Math.random() < 0.09) once(el, "data-fidget", 1150); } }, 700);
}

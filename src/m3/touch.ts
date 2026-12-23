import { play, spoken } from "../lib/juice";

/** Google's ripple for every button in the app, set up once for the whole page instead of button by button. */
const HOLD = 225;
const timers = new WeakMap<Element, number>();
const target = (e: Event) => { const b = (e.target as Element | null)?.closest?.("button, .ripple, [role=button]"); return b && !b.hasAttribute("data-still") && !(b as HTMLButtonElement).disabled ? (b as HTMLElement) : null; };
const press = (el: HTMLElement) => {
  el.classList.add("ripple", "active");
  clearTimeout(timers.get(el));
  timers.set(el, window.setTimeout(() => el.classList.remove("active"), HOLD));
};

export function installTouch() {
  // A button that says nothing for itself still gets a tap, so nothing in the app feels dead.
  document.addEventListener("click", (e) => { if (target(e) && !spoken()) play("tap"); });
  document.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") target(e)?.classList.add("ripple"); }, { passive: true });
  document.addEventListener("pointerdown", (e) => {
    const el = target(e); if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--ripple-x", `${((e.clientX - r.x) / r.width) * 100}%`);
    el.style.setProperty("--ripple-y", `${((e.clientY - r.y) / r.height) * 100}%`);
    press(el);
  }, { passive: true });
  document.addEventListener("click", (e) => { if (e.detail === 0) { const el = target(e); if (el) { el.style.removeProperty("--ripple-x"); el.style.removeProperty("--ripple-y"); press(el); } } });
}

import { isCalm, play } from "../lib/juice";

/** Remembers where the last tap was, so rewards fly out of the thing you touched. */
let last = { x: 0, y: 0 };
if (typeof document !== "undefined") document.addEventListener("pointerdown", (e) => { last = { x: e.clientX, y: e.clientY }; }, { passive: true });

const ART = {
  coin: '<circle cx="12" cy="12" r="10" fill="#F6B80C"/><circle cx="12" cy="12" r="7" fill="#FFDB5C"/><circle cx="9.500" cy="10" r="1.600" fill="#E09E00"/><circle cx="14.500" cy="13.500" r="1.900" fill="#E09E00"/>',
  xp: '<path d="M13.500 2 4.500 13.500h6L9.500 22l10-12.500h-6.500z" fill="#8B5CF6" stroke="#8B5CF6" stroke-width="1.500" stroke-linejoin="round"/>',
  heart: '<path d="M12 20.500S3 15 3 8.800C3 5.800 5.200 4 7.600 4c1.900 0 3.500 1.100 4.400 2.800C12.900 5.100 14.500 4 16.400 4 18.800 4 21 5.800 21 8.800 21 15 12 20.500 12 20.500Z" fill="#FF4D7D"/>',
};
/** Throws a handful of coins, bolts or hearts at an element. Each one lands with its own note. */
export function flyTo(target: Element | null, kind: keyof typeof ART, count: number, from = last) {
  if (!target || isCalm() || document.hidden) return;
  const r = target.getBoundingClientRect();
  if (!r.width || r.top < -20 || r.top > innerHeight) return;
  const seen = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  if (!seen || !target.contains(seen)) return;
  const n = Math.max(3, Math.min(12, Math.round(count))), x0 = from.x || innerWidth / 2, y0 = from.y || innerHeight / 2, x1 = r.x + 20, y1 = r.y + r.height / 2;
  for (let i = 0; i < n; i++) {
    const el = document.createElement("span"), a = (i / n) * Math.PI * 2 + Math.random(), d = 34 + Math.random() * 46;
    el.className = "fly"; el.innerHTML = `<svg viewBox="0 0 24 24" width="26" height="26">${ART[kind]}</svg>`; document.body.append(el);
    const mx = x0 + Math.cos(a) * d, my = y0 + Math.sin(a) * d, at = (x: number, y: number, s: number, turn: number) => `translate(${x - 13}px,${y - 13}px) scale(${s}) rotate(${turn}deg)`;
    const go = el.animate([{ transform: at(x0, y0, 0.2, 0), easing: "cubic-bezier(.2,.9,.3,1)" }, { transform: at(mx, my, 1.15, 90), offset: 0.38, easing: "cubic-bezier(.6,-.1,.9,.6)" }, { transform: at(x1, y1, 0.62, 360) }], { duration: 760 + i * 46, fill: "both" });
    go.onfinish = () => { el.remove(); play(kind === "coin" ? "coin" : "drop"); target.animate([{ scale: "1" }, { scale: "1.16" }, { scale: "1" }], { duration: 180 }); };
  }
}

/** Sweeps a new theme in from where you tapped, using the browser's own view transitions. */
export function sweep(change: () => void) {
  const doc = document as Document & { startViewTransition?: (f: () => void) => { ready: Promise<void> } };
  if (!doc.startViewTransition || isCalm()) return change();
  const { x, y } = last, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.documentElement.classList.add("sweeping");
  const t = doc.startViewTransition(change) as { ready: Promise<void>; finished: Promise<void> } & { ready: Promise<void> };
  t.ready.then(() => { document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 560, easing: "cubic-bezier(.3,0,.1,1)", pseudoElement: "::view-transition-new(root)" }); }).catch(() => {});
  t.finished.finally(() => document.documentElement.classList.remove("sweeping"));
}

let box: { t: number; r: number; b: number; l: number } | null = null, when = 0;
if (typeof document !== "undefined") document.addEventListener("click", (e) => { const el = (e.target as Element).closest?.("button, [role=button], [role=option], .grow-from"); if (!el) return; const r = el.getBoundingClientRect(); box = { t: r.top, r: innerWidth - r.right, b: innerHeight - r.bottom, l: r.left }; when = performance.now(); }, { capture: true, passive: true });
/* While something fills the screen, the page behind it isn't drawn at all. Phones would otherwise paint and sort a thousand hidden things on every frame of a game. */
let top: HTMLElement | null = null;
export const uncover = () => { top = null; delete document.documentElement.dataset.covered; };
/** Hides the page, but only if whatever just opened is solid and really covers everything. */
export function cover() {
  let e = document.elementFromPoint(innerWidth / 2, 6) as HTMLElement | null; while (e && e !== document.body && getComputedStyle(e).position !== "fixed") e = e.parentElement;
  if (!e || e === document.body || e.closest(".app, .tabbar")) return; const r = e.getBoundingClientRect(), c = getComputedStyle(e).backgroundColor;
  if (r.width < innerWidth - 2 || r.height < innerHeight - 2 || c === "transparent" || /[,/]\s*0?\.\d+\)$/.test(c) || /, 0\)$/.test(c)) return; top = e; document.documentElement.dataset.covered = "";
}
/** In case it vanished without closing properly. */
export const checkCover = () => { if (top && !top.isConnected) uncover(); };

/** Material's container transform: a full-screen page opens out of the button you tapped, and folds back into it. */
export function growth() {
  const near = box && performance.now() - when < 900 ? box : { t: innerHeight * 0.4, r: innerWidth * 0.3, b: innerHeight * 0.4, l: innerWidth * 0.3 }, n = (v: number) => Math.max(0, Math.round(v));
  const small = `inset(${n(near.t)}px ${n(near.r)}px ${n(near.b)}px ${n(near.l)}px round 28px)`, full = "inset(0px 0px 0px 0px round 0px)";
  return { onAnimationStart: (d: unknown) => { if (Array.isArray((d as { clipPath?: unknown } | null)?.clipPath)) uncover(); }, onAnimationComplete: (d: unknown) => { if ((d as { clipPath?: unknown } | null)?.clipPath === full) cover(); }, initial: { clipPath: small, opacity: 0.4 }, animate: { clipPath: full, opacity: 1, transitionEnd: { clipPath: "none" } }, exit: { clipPath: [full, small], opacity: [1, 1, 0], transition: { duration: 0.3, ease: [0.3, 0, 0.8, 0.15] as [number, number, number, number] } }, transition: { clipPath: { duration: 0.46, ease: [0.2, 0.9, 0.1, 1] as [number, number, number, number] }, opacity: { duration: 0.12 } } };
}

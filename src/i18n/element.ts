// No JSX in here: this file is what JSX is built on.
import { createElement, memo, type ReactNode } from "react";
import { active, collecting, t, useWords, wordy } from "./index";

/** One piece of text on the page. It swaps itself when its translation arrives, without touching anything around it. */
const T = memo(function T({ s }: { s: string }) { useWords(); return t(s) as unknown as ReturnType<typeof createElement>; });

/** Elements whose text isn't meant for people, or that can only hold plain text. */
const SKIP = new Set(["style", "script", "code", "textarea", "option", "title", "kbd"]);
const ATTRS = ["aria-label", "placeholder", "title", "alt", "aria-valuetext"];
const isText = (x: unknown): x is string | number => typeof x === "string" || typeof x === "number";

/** Joins "5", " of ", "12" back into one sentence, so it can be translated as one. */
function words(kids: ReactNode[]): ReactNode[] {
  const out: ReactNode[] = []; let run = "", n = 0;
  const end = () => { if (n) out.push(wordy(run) ? createElement(T, { key: `t${out.length}`, s: run }) : run); run = ""; n = 0; };
  for (const k of kids) { if (k === null || k === undefined || typeof k === "boolean") continue; if (isText(k)) { run += k; n++; } else { end(); out.push(k); } }
  end(); return out;
}
/** Animated elements (motion.p, motion.button) are drawn by Motion, so they never come past here as plain tags. They hold text for people all the same. */
const MOVES = Symbol.for("motionComponentSymbol"), tag = (type: unknown) => typeof type === "string" || (typeof type === "object" && type !== null && MOVES in type);
/** Called for every element the app makes. Costs nothing while the language is English. */
export function put(type: unknown, props: Record<string, unknown>): Record<string, unknown> {
  if (!tag(type) || SKIP.has(type as string) || !(active() || collecting()) || props.translate === "no" || "lang" in props) return props;
  let p = props;
  for (const a of ATTRS) { const v = props[a]; if (typeof v === "string") { const s = t(v); if (s !== v) { if (p === props) p = { ...props }; p[a] = s; } } }
  const kids = props.children as ReactNode;
  if (isText(kids)) { if (wordy(String(kids))) { if (p === props) p = { ...props }; p.children = createElement(T, { s: String(kids) }); } }
  else if (Array.isArray(kids) && kids.some(isText)) { if (p === props) p = { ...props }; p.children = words(kids); }
  return p;
}

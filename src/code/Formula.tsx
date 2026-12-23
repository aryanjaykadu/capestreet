import { useMemo, useRef } from "react";
import type { Exercise } from "../data/course";
import { calc, parse, sameFormula } from "../alpha/lang";
import { buzz, play } from "../lib/juice";
import { paint } from "./CodeBox";
import "./code.css";

type F = Extract<Exercise, { t: "formula" }>;
export const names = (ex: F) => ex.vars.map((v) => v[0]);
export function rightFormula(ex: F, src: string): boolean { try { return sameFormula(src, ex.a, names(ex)); } catch { return false; } }
const show = (n: number, unit: F["unit"]) => { const s = Math.abs(n) >= 1000 ? Math.round(n).toLocaleString("en-IN") : String(+n.toFixed(Math.abs(n) < 1 ? 3 : 2)), t = s.replace("-", "−"); return unit === "₹" ? t.replace(/^(−?)/, "$1₹") : `${t}${unit ?? ""}`; };
/** Put a formula together by tapping its pieces, or type it. It's worked out on real numbers as you go. */
export function Formula({ ex, value, set, locked, ok }: { ex: F; value: string; set: (v: string) => void; locked: boolean; ok: boolean | null }) {
  const box = useRef<HTMLInputElement>(null), eg = Object.fromEntries(ex.vars.map(([n, , v]) => [n, v])), want = useMemo(() => calc(parse(ex.a), eg), [ex]), now = useMemo(() => { try { const v = calc(parse(value), eg); return Number.isFinite(v) ? v : null; } catch { return null; } }, [value, ex]), html = useMemo(() => { let s = paint(value.replace(/\*/g, "×").replace(/\//g, "÷").replace(/-/g, "−"), "alpha"); for (const n of names(ex)) s = s.replace(new RegExp(`(?<![\\w>])${n}(?!\\w)`, "g"), `<i class="word">${n}</i>`); return s; }, [value, ex]);
  const nums = [...new Set([...(ex.a.match(/\b\d+\b/g) ?? []), "1", "2"])].sort((a, b) => Number(a) - Number(b)), fns = [...new Set(ex.a.match(/[a-z]+(?=\()/g) ?? [])], close = now !== null && Math.abs(now - want) <= 1e-6 * Math.max(1, Math.abs(want));
  const put = (s: string) => { if (locked) return; const t = box.current, a = t?.selectionStart ?? value.length, b = t?.selectionEnd ?? value.length, word = /\w$/.test(value.slice(0, a)) && /^\w/.test(s) ? " " : "", op = /^[-+*/]$/.test(s) ? ` ${s} ` : s; play("tick"); buzz(5); set(value.slice(0, a) + word + op + value.slice(b)); const at = a + word.length + op.length; requestAnimationFrame(() => t?.setSelectionRange(at, at)); };
  const del = () => { if (locked) return; const a = box.current?.selectionStart ?? value.length, left = value.slice(0, a), cut = left.replace(/(\s*[-+*/]\s*|[a-z]+\($|\w+|[^\s\w]|\s+)$/i, ""); play("tap"); set(cut + value.slice(a)); requestAnimationFrame(() => box.current?.setSelectionRange(cut.length, cut.length)); };
  return <div className="fm" translate="no">
    <div className={`fm-line ${ok === null ? "" : ok ? "right" : "wrong"}`}><pre aria-hidden="true" dangerouslySetInnerHTML={{ __html: value ? html : '<i class="note">Tap the pieces</i>' }} /><input ref={box} value={value} readOnly={locked} inputMode="none" aria-label="Your formula" onChange={(e) => set(e.target.value.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-"))} spellCheck={false} autoComplete="off" autoCapitalize="off" /></div>
    <p className="fm-test"><span>Gives <b className="num">{now === null ? "…" : show(now, ex.unit)}</b></span><span className={close ? "ok" : ""}>should be <b className="num">{show(want, ex.unit)}</b></span></p>
    <div className="fm-vars">{ex.vars.map(([n, means, v]) => <button key={n} type="button" disabled={locked} onPointerDown={(e) => e.preventDefault()} onClick={() => put(n)}><b>{n}</b><small translate="yes">{means}</small><i className="num">{v.toLocaleString("en-IN")}</i></button>)}</div>
    <div className="fm-ops">{["+", "-", "*", "/", "^", "(", ")", ...nums, ...fns.map((x) => `${x}(`), ...(fns.length ? [","] : [])].map((k) => <button key={k} type="button" disabled={locked} aria-label={{ "+": "plus", "-": "minus", "*": "times", "/": "divided by", "^": "to the power of" }[k] ?? k} onPointerDown={(e) => e.preventDefault()} onClick={() => put(k)}>{{ "-": "−", "*": "×", "/": "÷", "^": "xʸ" }[k] ?? k}</button>)}<button type="button" disabled={locked} aria-label="Delete" onPointerDown={(e) => e.preventDefault()} onClick={del}>⌫</button></div></div>;
}

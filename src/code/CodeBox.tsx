import { useMemo, useRef, type KeyboardEvent } from "react";
import { play } from "../lib/juice";
import "./code.css";

/** A small code editor: colours, line numbers, a squiggle under mistakes, and a row of keys so typing brackets on a phone isn't a chore. */
export type Lang = "alpha" | "py";
const PY = /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)|\b(def|return|if|elif|else|for|while|in|not|and|or|import|from|as|class|break|continue|pass|lambda|try|except|finally|raise|with|yield|True|False|None|global|assert|is|del)\b|\b(\d+\.?\d*(?:e[+-]?\d+)?)\b|([A-Za-z_]\w*)(?=\()/g, AL = /(#[^\n]*)|(\u0000)|\b(close|open|high|low|volume|returns|vwap|cap|value|profit)\b(?!\()|\b(\d+\.?\d*)\b|([A-Za-z_]\w*)(?=\()/g;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
export function paint(src: string, lang: Lang): string { let out = "", last = 0; for (const m of src.matchAll(lang === "py" ? PY : AL)) { out += esc(src.slice(last, m.index)); const k = m[1] !== undefined ? "note" : m[2] !== undefined ? "str" : m[3] !== undefined ? "word" : m[4] !== undefined ? "num" : "fn"; out += `<i class="${k}">${esc(m[0])}</i>`; last = m.index + m[0].length; } return out + esc(src.slice(last)) + "\n"; }

export function CodeBox({ value, onChange, lang, bad, keys = [], label, rows = 3, onRun, locked }: { value: string; onChange: (v: string) => void; lang: Lang; /** Where the mistake is: an offset and length, or a line. */ bad?: { at: number; len: number } | { line: number } | null; keys?: string[]; label: string; rows?: number; onRun?: () => void; locked?: boolean }) {
  const box = useRef<HTMLTextAreaElement>(null), html = useMemo(() => paint(value, lang), [value, lang]), lines = value.split("\n").length, tall = Math.max(rows, lines);
  const put = (s: string) => { const t = box.current!; play("tick"); const a = t.selectionStart, b = t.selectionEnd, next = value.slice(0, a) + s + value.slice(b); onChange(next); const at = a + s.length; requestAnimationFrame(() => { t.focus(); t.setSelectionRange(at, at); }); };
  const key = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onRun?.(); return; } e.stopPropagation(); if (lang === "alpha" && e.key === "Enter" && !e.shiftKey && onRun) { e.preventDefault(); onRun(); return; }
    const t = e.currentTarget, a = t.selectionStart; if (lang === "py" && e.key === "Tab" && !e.shiftKey) { e.preventDefault(); put("    "); return; }
    if (lang === "py" && e.key === "Enter") { e.preventDefault(); const line = value.slice(value.lastIndexOf("\n", a - 1) + 1, a), pad = line.match(/^ */)![0]; put(`\n${pad}${/:\s*(#.*)?$/.test(line) ? "    " : ""}`); return; }
    if (lang === "py" && e.key === "Backspace" && a === t.selectionEnd) { const line = value.slice(value.lastIndexOf("\n", a - 1) + 1, a); if (line && /^ +$/.test(line) && line.length % 4 === 0) { e.preventDefault(); onChange(value.slice(0, a - 4) + value.slice(a)); requestAnimationFrame(() => t.setSelectionRange(a - 4, a - 4)); } }
  };
  const mark = bad && "at" in bad ? `${esc(value.slice(0, bad.at)).replace(/[^\n]/g, " ")}<u>${esc(value.slice(bad.at, bad.at + Math.max(1, bad.len)) || " ").replace(/[^\n<>&;]/g, " ")}</u>` : "";
  return <div className={`code code-${lang}`} translate="no"><div className="code-pad" style={{ "--rows": tall } as never}>{lang === "py" && <ol aria-hidden="true">{Array.from({ length: tall }, (_, i) => <li key={i} className={bad && "line" in bad && bad.line === i + 1 ? "bad" : ""}>{i < lines ? i + 1 : ""}</li>)}</ol>}
    <div className="code-in"><pre aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />{mark && <pre className="code-bad" aria-hidden="true" dangerouslySetInnerHTML={{ __html: mark }} />}<textarea ref={box} value={value} readOnly={locked} onChange={(e) => onChange(e.target.value)} onKeyDown={key} aria-label={label} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" wrap="off" rows={tall} /></div></div>
    {!locked && <div className="code-keys" role="group" aria-label="Quick keys">{[...keys, ...(lang === "py" ? ["    ", "(", ")", "[", "]", ":", "=", "+", "-", "*", "/", ",", ".", '"', "_", "<", ">"] : ["(", ")", ",", " + ", " - ", " * ", " / ", " > "])].filter((k, i, a) => a.indexOf(k) === i).map((k) => <button key={k} type="button" aria-label={k === "    " ? "Indent" : `Insert ${k.trim()}`} onPointerDown={(e) => e.preventDefault()} onClick={() => put(k)}>{k === "    " ? "Tab" : k.trim()}</button>)}</div>}</div>;
}

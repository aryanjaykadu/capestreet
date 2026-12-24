import type { Edit } from "../alpha/edit";
/** Typing help for Python. It compares the text before and after, because phone keyboards don't say which key was pressed. */
const SHUT: Record<string, string> = { "(": ")", "[": "]", "{": "}" }, ENDS = ")]}\"'";
const lineTo = (s: string, at: number) => s.slice(s.lastIndexOf("\n", at - 1) + 1, at), pad = (l: string) => l.match(/^ */)![0].length;
/** True when this spot is inside a quote or a note, where brackets are only text. */
export function inText(line: string): boolean { let q = ""; for (let i = 0; i < line.length; i++) { const c = line[i]; if (q) { if (c === "\\") i++; else if (c === q) q = ""; } else if (c === '"' || c === "'") q = c; else if (c === "#") return true; } return q !== ""; }
/** How far in the next line starts, after this one. */
export function nextPad(line: string): number { const p = pad(line), t = line.trim(); if (/:\s*(#.*)?$/.test(t) && !inText(line.replace(/#.*$/, ""))) return p + 4; return /^(return|break|continue)\b/.test(t) ? Math.max(0, p - 4) : p; }
/** Pulls an else or elif back under its if, once its colon is typed. */
function lineUp(text: string, caret: number): Edit | null {
  const start = text.lastIndexOf("\n", caret - 1) + 1, line = text.slice(start, caret), now = pad(line); if (!/^ {4,}(else|elif\b.+|except\b.*|finally):$/.test(line)) return null;
  const ups = text.slice(0, start).split("\n").reverse(); for (const u of ups) { if (!u.trim() || pad(u) > now) continue; if (/^\s*(if|elif|for|while|try|except)\b/.test(u)) return pad(u) === now - 4 ? { text: text.slice(0, start) + line.slice(4) + text.slice(caret), caret: caret - 4 } : null; if (pad(u) < now - 4) return null; } return null;
}
/** What the text should become after one typed or removed letter. Gives null when nothing needs doing. */
export function pairPy(was: string, now: string, caret: number): Edit | null {
  const grew = now.length - was.length, c = now[caret - 1] ?? "", next = now[caret] ?? "", head = now.slice(0, caret - 1), tail = now.slice(caret);
  if (grew === 1 && head + tail === was) {
    const line = lineTo(now, caret - 1), quoted = inText(line);
    if (/[“”„]/.test(c) || /[‘’]/.test(c)) { const q = /[‘’]/.test(c) ? "'" : '"', fixed = `${head}${q}${tail}`; return pairPy(was, fixed, caret) ?? { text: fixed, caret }; }
    if (c === "\n") { const n = nextPad(line); return n ? { text: `${head}\n${" ".repeat(n)}${tail}`, caret: caret + n } : null; }
    if (ENDS.includes(c) && c === next && (quoted ? c === '"' || c === "'" : true) && (c === '"' || c === "'" ? quoted : true)) return { text: head + tail, caret };
    if (quoted) return null;
    if (SHUT[c] && !/[\w([{"'.-]/.test(next)) return { text: `${head}${c}${SHUT[c]}${tail}`, caret };
    if ((c === '"' || c === "'") && !/[\w"']/.test(next) && !/[\w"']$/.test(head)) return { text: `${head}${c}${c}${tail}`, caret };
    return c === ":" ? lineUp(now, caret) : null;
  }
  if (grew === -1) { const gone = was[caret]; if (gone && was.slice(0, caret) === now.slice(0, caret) && was.slice(caret + 1) === now.slice(caret) && (SHUT[gone] === next || ((gone === '"' || gone === "'") && gone === next)) && next) return { text: now.slice(0, caret) + now.slice(caret + 1), caret }; }
  return null;
}
/** Puts text in place of a stretch. A bracket or quote wraps whatever was selected. */
export function insertPy(src: string, from: number, to: number, put: string): Edit {
  if (to > from && (SHUT[put] || put === '"')) { const end = SHUT[put] ?? put; return { text: `${src.slice(0, from)}${put}${src.slice(from, to)}${end}${src.slice(to)}`, caret: to + 2 }; }
  const cut = src.slice(0, from) + src.slice(to), text = src.slice(0, from) + put + src.slice(to), caret = from + put.length; return (put.length === 1 && pairPy(cut, text, caret)) || { text, caret };
}
/** A ready piece of code. | marks where the cursor lands. */
export interface Snippet { show: string; tiny: string; put: string; }
export const SNIPPETS: Snippet[] = [
  { show: "print", tiny: "show it", put: "print(|)" }, { show: "for", tiny: "go through a list", put: "for x in |:\n    " }, { show: "if", tiny: "ask", put: "if |:\n    " }, { show: "else", tiny: "if not", put: "else:\n    |" },
  { show: "def", tiny: "new function", put: "def |():\n    return " }, { show: "return", tiny: "hand back", put: "return |" }, { show: "append", tiny: "add to a list", put: ".append(|)" }, { show: "plot", tiny: "draw it", put: "plot(|)" },
];
/** Drops a snippet in at the cursor, moved in as far as the line it's on. Whole statements start a line of their own. */
export function putSnippet(src: string, caret: number, put: string): Edit {
  const line = lineTo(src, caret), joins = put.startsWith(".") || /^(print|plot)\(/.test(put) && !line.trim(), rest = src.slice(caret), after = rest.slice(0, rest.indexOf("\n") < 0 ? undefined : rest.indexOf("\n")).trim(); let deep = pad(line), lead = "";
  if (!joins && line.trim()) { deep = nextPad(line); lead = `\n${" ".repeat(deep)}`; } if (put.startsWith("else") && deep >= 4) { if (lead) lead = `\n${" ".repeat(deep - 4)}`; else return lift(src, caret, put, deep - 4); deep -= 4; }
  const body = `${lead}${put.replace(/\n/g, `\n${" ".repeat(deep)}`)}`, at = body.indexOf("|"), text = body.replace("|", ""); return { text: src.slice(0, caret) + text + (after && !joins ? "\n" + " ".repeat(deep) : "") + rest, caret: caret + (at < 0 ? text.length : at) };
}
const lift = (src: string, caret: number, put: string, deep: number): Edit => { const start = src.lastIndexOf("\n", caret - 1) + 1, body = " ".repeat(deep) + put.replace(/\n/g, `\n${" ".repeat(deep)}`), at = body.indexOf("|"); return { text: src.slice(0, start) + body.replace("|", "") + src.slice(caret), caret: start + at }; };

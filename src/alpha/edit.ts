/** Brackets that look after themselves. Works from the text before and after, because phone keyboards don't say which key was pressed. */
export interface Edit { text: string; caret: number; }
const count = (s: string, c: string) => s.split(c).length - 1, over = (s: string) => count(s, "(") - count(s, ")");
export function pairUp(was: string, now: string, caret: number): Edit | null {
  const prev = now[caret - 1], next = now[caret] ?? "";
  if (now.length > was.length) {
    if (prev === "(" && over(now) > 0 && !/[\w(.\-!]/.test(next)) return { text: `${now.slice(0, caret)})${now.slice(caret)}`, caret };
    if (prev === ")" && next === ")" && now.length === was.length + 1 && over(now) < 0) return { text: now.slice(0, caret) + now.slice(caret + 1), caret };
  } else if (was.length === now.length + 1 && was[caret] === "(" && next === ")" && was.slice(0, caret) === now.slice(0, caret) && over(now) < 0) return { text: now.slice(0, caret) + now.slice(caret + 1), caret };
  return null;
}
/** Puts text in place of a stretch. An opening bracket wraps whatever was selected. */
export function insert(src: string, from: number, to: number, put: string): Edit {
  const wrap = put.endsWith("(") && to > from, body = wrap ? `${put}${src.slice(from, to)})` : put, word = /\w$/.test(src.slice(0, from)) && /^\w/.test(put) ? " " : "", text = src.slice(0, from) + word + body + src.slice(to), caret = from + word.length + body.length; return wrap ? { text, caret } : pairUp(src.slice(0, from) + src.slice(to), text, caret) ?? { text, caret };
}

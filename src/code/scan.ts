/** Reads Python just closely enough to know where each statement starts and stops. Strings, brackets and comments are followed properly. */
export interface Row { /** First and last line, counting from 1. */ from: number; to: number; /** The spaces in front. */ pad: string; /** The statement without its comment. */ text: string; }
export interface Scan { rows: Row[]; /** Line of a bracket that never closes. */ open: number | null; /** Line of a quote that never closes. */ quote: number | null; }
export function scan(src: string): Scan {
  const rows: Row[] = [], open: number[] = []; let line = 1, from = 0, text = "", quote: number | null = null, i = 0;
  const end = () => { if (text.trim()) rows.push({ from, to: line, pad: text.match(/^[ \t]*/)![0], text: text.trim() }); text = ""; from = 0; };
  while (i < src.length) {
    const c = src[i];
    if (c === "#") { while (i < src.length && src[i] !== "\n") i++; continue; }
    if (c === "\n") { if (open.length) text += " "; else end(); line++; i++; continue; }
    if (c === "\\" && src[i + 1] === "\n") { text += " "; line++; i += 2; continue; }
    if (!from && c !== " " && c !== "\t") from = line;
    if (c === '"' || c === "'") {
      const long = src.startsWith(c.repeat(3), i), mark = long ? c.repeat(3) : c, start = line; let j = i + mark.length, shut = false;
      while (j < src.length) { if (src[j] === "\\") { if (src[j + 1] === "\n") line++; j += 2; continue; } if (src.startsWith(mark, j)) { shut = true; j += mark.length; break; } if (src[j] === "\n") { if (!long) break; line++; } j++; }
      if (!shut) quote ??= start; text += src.slice(i, j); i = j; continue;
    }
    if ("([{".includes(c)) open.push(line); else if (")]}".includes(c)) open.pop();
    text += c; i++;
  }
  end(); return { rows, open: open[0] ?? null, quote };
}

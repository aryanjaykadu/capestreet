import { scan } from "./scan";
/** Watching a program run, line by line. MicroPython has no sys.settrace here, so small notes are slipped in between the learner's lines instead. */
export type Kind = "ran" | "lap" | "ask" | "in" | "call" | "leave" | "learn";
export interface Box { name: string; kind: "num" | "text" | "list" | "yes" | "none" | "other"; show: string; nums: number[] | null; /** How long a list really is. */ size: number; }
export interface Step { line: number; kind: Kind; /** The function it happened in, or nothing. */ fn: string; boxes: Box[]; /** How much had been printed by then. */ out: number; }
/** Steps kept from one run. The program itself carries on. */
export const MOST = 300;
const BLOCK = /^(if|elif|else|for|while|def|class|try|except|finally|with|async)\b/;
/** Names a function fills in for itself: what goes in its brackets, and what it assigns. */
function own(head: string, body: string[]): string[] {
  const inside = head.slice(head.indexOf("(") + 1, head.lastIndexOf(")")), out = new Set<string>(), not = new Set<string>(); let depth = 0, part = ""; const add = (p: string) => { const m = p.match(/^\s*\*{0,2}([A-Za-z_]\w*)/); if (m) out.add(m[1]); };
  for (const c of inside) { if ("([{".includes(c)) depth++; if (")]}".includes(c)) depth--; if (c === "," && !depth) { add(part); part = ""; } else part += c; } add(part);
  for (const t of body) { let m = t.match(/^(?:global|nonlocal)\s+(.*)$/); if (m) { m[1].split(",").forEach((n) => not.add(n.trim())); continue; } if ((m = t.match(/^for\s+(.+?)\s+in\b/)) || (m = t.match(/^([A-Za-z_][\w\s,]*?)\s*(?:[-+*/%]|\/\/|\*\*)?=(?!=)/))) m[1].split(",").forEach((n) => { const x = n.trim(); if (/^[A-Za-z_]\w*$/.test(x)) out.add(x); }); }
  return [...out].filter((n) => !not.has(n) && !n.startsWith("_"));
}
/** Adds a note after each statement. `map` turns a line of the new code back into the learner's line. Gives null when the code is too broken to follow. */
export function instrument(src: string): { code: string; map: number[] } | null {
  const { rows, open, quote } = scan(src); if (open || quote || !rows.length) return null;
  const lines = src.split("\n"), code: string[] = [], map: number[] = [], scopes: { deep: number; kind: "fn" | "class"; name: string; names: string }[] = []; let at = 1, first: { pad: string; note: string } | null = null, tagged = false;
  const put = (text: string, line: number) => { code.push(text); map.push(line); };
  rows.forEach((r, i) => {
    while (at < r.from) { put(lines[at - 1], at); at++; }
    const deep = r.pad.length; while (scopes.length && deep <= scopes[scopes.length - 1].deep) scopes.pop();
    const s = scopes[scopes.length - 1], quiet = s?.kind === "class", tail = s?.kind === "fn" ? `, '${s.name}', {${s.names}}` : "", note = (kind: Kind) => `_step(${r.from}, '${kind}'${tail})`, word = r.text.match(/^@|^\w+/)?.[0] ?? "", block = BLOCK.test(r.text) && r.text.endsWith(":");
    if (first && deep > first.pad.length) put(`${r.pad}${first.note}`, r.from); first = null;
    const before = (k: Kind) => { if (!quiet) put(`${r.pad}${note(k)}`, r.from); };
    if (word === "def" && !tagged) before("learn"); else if (word === "if" || (BLOCK.test(r.text) && !block && /^(for|while|with)$/.test(word))) before("ask"); else if (/^(return|break|continue|raise)$/.test(word)) before("leave");
    while (at <= r.to) { put(lines[at - 1], at); at++; }
    if (word === "def" && block) { const body: string[] = []; for (let k = i + 1; k < rows.length && rows[k].pad.length > deep; k++) body.push(rows[k].text); const name = r.text.match(/^def\s+(\w+)/)?.[1] ?? "", names = own(r.text, body).map((n) => `'${n}': lambda: ${n}`).join(", "); scopes.push({ deep, kind: "fn", name, names }); first = { pad: r.pad, note: `_step(${r.from}, 'call', '${name}', {${names}})` }; }
    else if (word === "class") scopes.push({ deep, kind: "class", name: "", names: "" });
    else if (block && word !== "if" && !quiet) first = { pad: r.pad, note: note(word === "for" || word === "while" ? "lap" : "in") };
    else if (!BLOCK.test(r.text) && !/^(return|break|continue|raise|global|nonlocal|@)/.test(word)) before("ran");
    tagged = word === "@";
  });
  while (at <= lines.length) { put(lines[at - 1], at); at++; }
  return { code: code.join("\n"), map };
}
/** Points Python's own line numbers back at the learner's lines. */
export const unmap = (raw: string, map: number[]) => raw.replace(/(File "<stdin>", line )(\d+)/g, (_, a: string, n: string) => `${a}${map[Number(n) - 1] ?? map[map.length - 1] ?? n}`);
/** Reads one note from Python. Boxes come back in the order their names first appear in the code. */
export function readStep(json: string, code: string, out: number): Step | "more" | null {
  try {
    const v = JSON.parse(json) as "more" | [number, Kind, string, [string, Box["kind"], string, (number[] | null)?, number?][]]; if (v === "more") return v; if (!Array.isArray(v)) return null; const [line, kind, fn, got] = v, spot = (n: string) => { const i = code.search(new RegExp(`\\b${n}\\b`)); return i < 0 ? 1e9 : i; };
    return { line, kind, fn, out, boxes: got.map(([name, k, show, nums, size]) => ({ name, kind: k, show, nums: nums ?? null, size: size ?? 0 })).sort((a, b) => spot(a.name) - spot(b.name)) };
  } catch { return null; }
}
/** The step before this one in the same function, so changes can be spotted. */
export const before = (steps: Step[], i: number): Step | undefined => { const s = steps[i]; if (!s || s.kind === "call") return undefined; for (let k = i - 1; k >= 0; k--) if (steps[k].fn === s.fn) return steps[k]; return undefined; };
/** Names that changed at this step. */
export function changed(steps: Step[], i: number): string[] { const s = steps[i], was = before(steps, i); if (!s) return []; return s.boxes.filter((b) => { const o = was?.boxes.find((x) => x.name === b.name); return !o || o.show !== b.show || o.size !== b.size; }).map((b) => b.name); }
/** Which item of a list the program is looking at, by list name. Works for `for p in prices` and for `prices[i]`. */
export function looking(steps: Step[], i: number, code: string): Record<string, number> {
  const s = steps[i], out: Record<string, number> = {}; if (!s) return out; const rows = scan(code).rows;
  rows.forEach((r, k) => {
    const m = r.text.match(/^for\s+(\w+)\s+in\s+(.+):$/); if (!m) return; let end = r.to; const body: string[] = []; for (let j = k + 1; j < rows.length && rows[j].pad.length > r.pad.length; j++) { end = rows[j].to; body.push(rows[j].text); } if (s.line < r.from || s.line > end) return;
    if (/^\w+$/.test(m[2])) { let laps = 0; for (let j = i; j >= 0; j--) { const x = steps[j]; if (x.fn !== s.fn) continue; if (x.line < r.from || x.line > end || (x.kind === "call")) break; if (x.line === r.from && x.kind === "lap") laps++; } if (laps) out[m[2]] = laps - 1; }
    else { const v = s.boxes.find((b) => b.name === m[1]), n = v?.kind === "num" ? Number(v.show) : NaN; if (Number.isInteger(n)) for (const x of body.join("\n").matchAll(new RegExp(`(\\w+)\\[${m[1]}\\]`, "g"))) out[x[1]] = n; }
  });
  return out;
}
const list = (l: string[]) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`);
/** One plain sentence for a step. */
export function tell(steps: Step[], i: number, code: string): string {
  const s = steps[i]; if (!s) return ""; const was = before(steps, i), row = scan(code).rows.find((r) => r.from === s.line), text = row?.text ?? "", moves = changed(steps, i).map((n) => { const b = s.boxes.find((x) => x.name === n)!, o = was?.boxes.find((x) => x.name === n); return b.kind === "list" && b.show.length > 40 ? (o ? `${n} now has ${b.size} items` : `${n} holds ${b.size} items`) : o ? `${n} went from ${o.show} to ${b.show}` : `${n} is ${b.show}`; });
  if (s.kind === "learn") return `Python learns ${text.match(/^def\s+(\w+)/)?.[1] ?? "a function"}. Nothing inside it runs yet.`;
  if (s.kind === "call") return `Inside ${s.fn}${s.boxes.length ? `, ${list(s.boxes.map((b) => (b.show.length > 40 ? `${b.name} is a list` : `${b.name} is ${b.show}`)))}` : ""}.`;
  if (s.kind === "ask") return `Python checks this line.`;
  if (s.kind === "in") return /^elif/.test(text) ? "The one above wasn't true, and this one is." : /^else/.test(text) ? "It wasn't true, so this part runs." : "Python goes into this part.";
  if (s.kind === "leave") return /^return/.test(text) ? `${s.fn || "The function"} hands back its answer.` : /^break/.test(text) ? "The loop stops here." : /^continue/.test(text) ? "Skip to the next lap." : "The program stops here on purpose.";
  if (s.kind === "lap") return `Next lap${moves.length ? `. ${list(moves)}` : ""}.`;
  const said = s.out > (steps[i - 1]?.out ?? 0); return moves.length ? `${list(moves)}.` : said ? "This line printed something." : "This line ran.";
}
export interface Quiz { /** The step the answer shows up on. */ at: number; was: string; right: string; options: string[]; }
/** Questions for walking through a loop: each time the watched box is about to change, what will it hold? */
export function quizzes(steps: Step[], name: string): Quiz[] {
  const out: Quiz[] = []; steps.forEach((s, i) => {
    const b = s.boxes.find((x) => x.name === name), o = before(steps, i)?.boxes.find((x) => x.name === name); if (s.kind !== "ran" || !b || !o || b.kind !== "num" || b.show === o.show) return;
    const now = Number(b.show), was = Number(o.show), gap = now - was, tidy = (n: number) => String(+n.toFixed(4)), like = (n: number) => (b.show.includes(".") && Number.isInteger(+n.toFixed(4)) ? `${tidy(n)}.0` : tidy(n)), others = s.boxes.filter((x) => x.kind === "num" && x.name !== name).map((x) => x.show);
    const wrong = [like(was), like(now + gap), like(gap), ...others, like(now + 1)].filter((x, k, a) => Number(x) !== now && a.findIndex((y) => Number(y) === Number(x)) === k).slice(0, 2), options = [...wrong]; options.splice(out.length % 3, 0, b.show); out.push({ at: i, was: o.show, right: b.show, options });
  }); return out;
}

import type { Choice, Help, Hint } from "../code/CodeBox";
import { Oops, parse, pieces, type Node, type Tok } from "./lang";
import { FIELDS, FIELD_TIPS, FNS, build, buildTree, fnOf, inWords, kids, saying } from "./ops";

/** Everything that helps while a line is being typed. Nothing in here ever throws, because half a line is the normal state of things. */
const tokens = (src: string): Tok[] => [...pieces(src)].filter((t): t is Tok => t.k !== "bad");
const inNote = (src: string, caret: number) => src.slice(src.lastIndexOf("\n", caret - 1) + 1, caret).includes("#");
interface Frame { name: string; n: number; }
interface Spot { /** The word being typed, and where it starts. */ word: string; from: number; frames: Frame[]; /** Whether a value fits here, or a sign. */ wants: "value" | "sign"; note: boolean; }
export function spotAt(src: string, caret: number): Spot {
  const left = src.slice(0, caret), word = /\w/.test(src[caret] ?? "") ? "" : left.match(/(?:^|[^\w.])([A-Za-z_]\w*)$/)?.[1] ?? "", frames: Frame[] = [], toks = tokens(left); let wants: Spot["wants"] = "value";
  toks.forEach((t, i) => { if (t.s === "(" && t.k === "op") { const was = toks[i - 1]; frames.push({ name: was?.k === "id" ? was.s.toLowerCase() : "", n: 0 }); wants = "value"; } else if (t.k === "op" && t.s === ")") { frames.pop(); wants = "sign"; } else if (t.k === "op" && t.s === ",") { if (frames.length) frames[frames.length - 1].n++; wants = "value"; } else if (t.k === "op" && t.s === ";" && frames.length) return; else wants = t.k === "op" ? "value" : "sign"; });
  return { word, from: caret - word.length, frames, wants, note: inNote(src, caret) };
}
/** Names given to pieces on the lines above. */
const named = (src: string, before = src.length) => { const t = tokens(src.slice(0, before)); return [...new Set(t.filter((x, i) => x.k === "id" && t[i + 1]?.s === "=" && (!i || t[i - 1].s === ";")).map((x) => x.s))]; };

const ORDER = ["close", "returns", "open", "volume", "value", "profit", "high", "low", "rank", "ts_mean", "delay", "delta", "decay", "if_else", "ts_std", "sector_neutral"];
const common = (k: string) => { const i = ORDER.indexOf(k); return i < 0 ? 50 : i; };
const LENGTHS: [number, string][] = [[1, "yesterday"], [5, "a week"], [20, "a month"], [60, "three months"], [120, "half a year"], [250, "a year"]];
export const isDays = (name: string, n: number) => { const f = fnOf(name); return !!f?.[1].back && f[1].args.split(", ")[n] === "days"; };
/** Suggestions that finish the word being typed. Everyday words work too, so "average" finds ts_mean. */
export function finish(src: string, caret: number, fields = Object.keys(FIELDS)): Choice[] {
  const { word, from, note, frames } = spotAt(src, caret), w = word.toLowerCase(), top = frames.at(-1); if (!w || note || (top && isDays(top.name, top.n))) return []; const next = src[caret] === "(", own = named(src, from);
  const score = (k: string, also: string) => (k.startsWith(w) ? 0 : w.length > 1 && k.split("_").some((p) => p.startsWith(w)) ? 1 : w.length > 2 && also.split(" ").some((p) => p.startsWith(w)) ? 2 : -1), all: [number, number, Choice][] = [];
  const add = (k: string, s: number, c: Omit<Choice, "from" | "to" | "show"> & { show?: string }) => { if (s >= 0) all.push([s, common(k), { show: k, from, to: caret, ...c }]); };
  for (const k of own) add(k, k.toLowerCase().startsWith(w) ? 0 : -1, { put: k, tiny: "your own", say: "A piece you named" });
  for (const k of fields) add(k, score(k, FIELD_TIPS[k][1]), { put: k, tiny: FIELD_TIPS[k][0], say: FIELDS[k] });
  for (const [k, f] of Object.entries(FNS)) add(k, score(k, f.also), { put: next ? k : `${k}()`, at: k.length + 1, tiny: f.tiny, say: f.say });
  all.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2].show.localeCompare(b[2].show)); const exact = all.find(([, , c]) => c.put.toLowerCase() === w && !c.at); return exact ? [] : all.slice(0, 7).map((x) => x[2]);
}
/** What usually comes next when no word is being typed: how many days, a comma, or the closing bracket. */
export function after(src: string, caret: number): Choice[] {
  const { frames, wants, note } = spotAt(src, caret), top = frames.at(-1), f = top && fnOf(top.name); if (!f || !top || note) return []; const rest = src.slice(caret), jump = rest.match(/^\s*\)/)?.[0].length ?? 0;
  if (isDays(top.name, top.n)) { const typed = src.slice(0, caret).match(/\d*$/)![0]; if (!typed && wants === "value") return LENGTHS.filter(([n]) => n > 1 || top.name === "delay").map(([n, tiny]) => ({ put: String(n), show: String(n), tiny, from: caret, to: caret })); }
  if (wants !== "sign") return []; const more = top.n + 1 < f[1].max; if (more) return /^\s*,/.test(rest) ? [] : [{ put: ", ", show: ",", tiny: f[1].parts[top.n + 1], from: caret, to: caret }];
  return [{ put: ")", show: ")", tiny: "done here", from: caret, to: caret + jump }];
}
/** The function around the caret and which part you're on, or what the word under it means. */
export function hintAt(src: string, caret: number): Hint {
  const { frames, note, word, wants } = spotAt(src, caret); if (note) return { say: "A note to yourself. The computer skips it" }; const top = [...frames].reverse().find((x) => fnOf(x.name)), f = top && fnOf(top.name);
  if (f && top) return { fn: f[0], parts: f[1].parts, at: Math.min(top.n, f[1].max - 1) }; const under = word || src.slice(caret).match(/^\w+/)?.[0] || "", k = under.toLowerCase(); if (Object.hasOwn(FIELDS, k)) return { say: `${k}: ${FIELDS[k].charAt(0).toLowerCase()}${FIELDS[k].slice(1)}` }; const g = under ? fnOf(k) : null; if (g) return { say: `${g[0]}: ${g[1].say.charAt(0).toLowerCase()}${g[1].say.slice(1)}` };
  return { say: !src.trim() ? "Start with a word such as close, or a function such as rank" : wants === "sign" ? "Add a sign such as - or /, or run it" : "Now a word such as close, or a function" };
}
export const alphaHelp = (fields?: string[]): Help => ({ finish: (s, c) => finish(s, c, fields), after, hint: hintAt, tiny: (k) => { const w = k.replace(/\($/, ""), f = fnOf(w); return f ? f[1].tiny : FIELD_TIPS[w]?.[0]; } });

/** Reading half a line */
const HOLE = "something";
export interface Line { name: string; code: string; }
/** Finishes a half-typed line so it can be read: closes brackets, and puts "something" where a piece is still missing. */
export function mend(src: string): { lines: Line[]; whole: boolean } {
  const toks = tokens(src), known = new Set(named(src)), lines: Line[] = []; let whole = true, i = 0;
  while (i < toks.length) {
    if (toks[i].s === ";" && toks[i].k === "op") { i++; continue; } let name = "", out = "", need = true, stopped = false; const stack: Frame[] = [];
    if (toks[i].k === "id" && toks[i + 1]?.s === "=") { name = toks[i].s; i += 2; }
    const hole = () => { out += HOLE; whole = false; need = false; }, close = () => { const f = stack.pop()!, op = f.name ? fnOf(f.name)?.[1] : undefined; if (need && (!op || f.n > 0 || op.min > 0)) hole(); if (op) for (let k = f.n + 1; k < op.min; k++) { out += `, ${HOLE}`; whole = false; } out += ")"; need = false; };
    for (; i < toks.length; i++) {
      const t = toks[i]; if (t.k === "op" && t.s === ";") { if (stack.length) continue; break; } if (stopped) continue;
      if (t.k !== "op") { if (!need) { const f = stack.at(-1), op = f && fnOf(f.name)?.[1]; whole = false; if (f && op && f.n + 1 < op.max) { out += ", "; f.n++; } else { stopped = true; continue; } } const k = t.s.toLowerCase(), call = toks[i + 1]?.s === "(";
        if (t.k === "id" && call) { out += `${t.s}(`; stack.push({ name: k, n: 0 }); need = true; i++; } else if (t.k === "id" && !Object.hasOwn(FIELDS, k) && !known.has(t.s)) hole(); else { out += t.s; need = false; } continue; }
      if (t.s === "(") { if (need) { out += "("; stack.push({ name: "", n: 0 }); } else { stopped = true; whole = false; } } else if (t.s === ")") { if (stack.length) close(); else whole = false; }
      else if (t.s === ",") { if (!stack.length) { stopped = true; whole = false; continue; } if (need) hole(); stack.at(-1)!.n++; out += ", "; need = true; } else if (t.s === "=") { stopped = true; whole = false; }
      else if (need && ["-", "+", "!"].includes(t.s)) out += t.s; else { if (need) hole(); out += ` ${t.s} `; need = true; }
    }
    if (need) hole(); if (stack.length) whole = false; while (stack.length) close(); lines.push({ name, code: out });
  }
  return { lines, whole: whole && lines.length > 0 };
}
export interface SoFar { /** The line in plain words, or "" when there's nothing to say. */ say: string; whole: boolean; /** The biggest finished piece, which can be worked out already. */ live: Node | null; }
export function soFar(src: string): SoFar {
  const { lines, whole } = mend(src), none: SoFar = { say: "", whole: false, live: null }; if (!lines.length) return none;
  try {
    const last = lines.at(-1)!, tree = parse(last.code), bare = tree.t === "id" && tree.name === HOLE, before = lines.slice(0, -1).filter((l) => l.name).map((l) => `${l.name} is ${saying(parse(l.code))}. `).join("");
    const said = bare ? "" : last.name ? `${last.name} is ${saying(tree)}.` : whole ? inWords(tree) : `${saying(tree)}.`, all = parse(lines.map((l) => (l.name ? `${l.name} = ${l.code}` : l.code)).join("\n"));
    let live: Node | null = null, best = 0; const walk = (n: Node) => { try { const b = buildTree(n); if (b.size > best) { best = b.size; live = n; } return; } catch (e) { if (!(e instanceof Oops)) throw e; } kids(n).forEach(walk); }; walk(all);
    const text = `${before}${said}`.trim(); return { say: before || lines.at(-1)!.name ? text : text.charAt(0).toUpperCase() + text.slice(1), whole, live };
  } catch { return none; }
}
/** What's wrong with a line, unless it just isn't finished or the caret is still on the spot. */
export function problem(src: string, caret = -1, fields?: string[]): Oops | null {
  if (!src.trim()) return null; try { build(src, fields); return null; } catch (e) { return e instanceof Oops && !e.open && !(caret >= e.at && caret <= e.at + e.len) ? e : null; }
}

import { scan } from "./scan";
/** What went wrong, for a beginner. `fix` is the same line put right, when that's clear. `raw` is what Python said. */
export interface Oops { text: string; line: number | null; fix?: string; raw?: string; }
const HEAD = /^(if|elif|else|for|while|def|class|try|except|finally|with)\b/, KNOWN = ["print", "len", "sum", "max", "min", "abs", "round", "range", "float", "int", "str", "list", "sorted", "input", "plot", "enumerate", "zip", "True", "False", "None", "append"];
const dent = (l: string) => l.match(/^[ \t]*/)![0].length, bare = (l: string) => scan(l).rows[0]?.text ?? l.trim();
const THING: Record<string, string> = { str: "text", int: "a number", float: "a number", list: "a list", tuple: "a list", dict: "a dictionary", bool: "True or False", NoneType: "None", function: "a function", closure: "a function" }, DOES: Record<string, string> = { add: "add", sub: "subtract", mul: "multiply", truediv: "divide", floordiv: "divide", mod: "divide", pow: "raise", gt: "compare", lt: "compare", ge: "compare", le: "compare" };
const thing = (t = "") => THING[t] ?? `a ${t}`, big = (s: string) => s[0].toUpperCase() + s.slice(1);
/** How many letters have to change to turn one word into the other. Two swapped letters count as one. */
export function apart(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + +(a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
  return d[a.length][b.length];
}
/** The name they most likely meant. */
export function meant(name: string, code: string): string | null {
  const seen = [...new Set([...code.replace(/#[^\n]*|"[^"\n]*"|'[^'\n]*'/g, " ").matchAll(/(?:^|[\n;,(]|\bfor|\bdef|\bimport)\s*([A-Za-z_]\w*)\s*(?=[=,:)(]|in\b|\n|$)/g)].map((m) => m[1]))].filter((n) => n !== name);
  const all = [...seen, ...KNOWN], same = all.find((n) => n !== name && n.toLowerCase() === name.toLowerCase()); if (same) return same;
  if (name.length < 3) return null; const best = all.filter((n) => n.length > 2).map((n) => [apart(name, n), n] as const).sort((a, b) => a[0] - b[0])[0]; return best && best[0] <= (name.length > 5 ? 2 : 1) ? best[1] : null;
}
const curly = (s: string) => s.replace(/[“”„]/g, '"').replace(/[‘’]/g, "'");

function spelling(src: string[], code: string, line: number | null): Oops {
  const at = line ?? 0, l = src[at - 1] ?? "", said = bare(l), s = scan(code); let up = at - 2; while (up >= 0 && !bare(src[up])) up--; const above = src[up] ?? "";
  if (/[“”„‘’]/.test(l)) return { line, text: "These are curly quotes. Python only knows straight ones.", fix: curly(l) };
  if (/:$/.test(bare(above)) && HEAD.test(bare(above)) && said && dent(l) <= dent(above)) return { line, text: "Lines inside a function, a loop or an if need four spaces in front of them.", fix: `${" ".repeat(dent(above) + 4)}${l.trim()}` };
  if (s.quote) return { line: s.quote, text: "This line opens a quote and never closes it. Text needs one at each end." };
  if (/^print\s+[^(\s]/.test(said)) return { line, text: "print needs brackets around what it shows.", fix: `${" ".repeat(dent(l))}print(${said.slice(5).trim()})` };
  if (HEAD.test(said) && !said.includes(":")) { const extra = /^(if|elif|while)\b/.test(said) ? said.replace(/([^=!<>])=(?!=)/, "$1==") : said, n = (extra.match(/\(/g)?.length ?? 0) - (extra.match(/\)/g)?.length ?? 0); return { line, text: "This line needs a colon at the end.", fix: `${" ".repeat(dent(l))}${extra}${")".repeat(Math.max(0, n))}:` }; }
  if (/^(if|elif|while)\b/.test(said) && /[^=!<>]=(?!=)/.test(said)) return { line, text: "One = puts a value in a box. To ask if two things are the same, use two: ==", fix: l.replace(/([^=!<>])=(?!=)/, "$1==") };
  if (s.open) return { line: s.open, text: "A bracket is opened on this line and never closed. Every ( needs a ) and every [ needs a ]." };
  if (/^(else|elif)\b/.test(said)) return { line, text: `${said.match(/^\w+/)![0]} belongs to an if. It has to line up with that if, right after the lines inside it.` };
  return { line, text: "Python can't read this line. Look for a missing bracket, quote or colon." };
}
/** Turns Python's own words into something a beginner can act on. */
export function kindly(raw: string, code = ""): Oops {
  const lines = raw.trim().split("\n"), last = lines[lines.length - 1] ?? "", spots = [...raw.matchAll(/File "<stdin>", line (\d+)/g)], [, kind = "", what = ""] = last.match(/^(\w+)(?::\s*(.*))?$/) ?? [], src = code.split("\n");
  const line = spots.length ? Number(spots[spots.length - 1][1]) : null, l = src[(line ?? 0) - 1] ?? "", say = (text: string, fix?: string): Oops => ({ text, line, ...(fix && fix !== l ? { fix } : {}), raw: raw.trim() });
  if (kind === "SyntaxError") { if (/outside function/.test(what)) return say("return only works inside a function, under a line that starts with def."); return { ...spelling(src, code, line), raw: raw.trim() }; }
  if (kind === "IndentationError") {
    // Python names the line before the crooked one, so the crooked one is looked up here.
    if (/unindent/.test(what)) { const stack = [0]; for (const r of scan(code).rows) { const d = r.pad.length; while (stack.length > 1 && d < stack[stack.length - 1]) stack.pop(); if (d > stack[stack.length - 1]) { if (stack.length && r.from > (line ?? 0)) return { line: r.from, text: "The spaces at the start of this line don't line up with any line above. Lines inside a function or loop need four spaces.", raw: raw.trim() }; stack.push(d); } } }
    let up = (line ?? 1) - 2; while (up >= 0 && !bare(src[up])) up--; return say("The spaces at the start of this line don't line up. Only lines inside a function, a loop or an if move in, by four spaces.", /unexpected/.test(what) ? `${" ".repeat(dent(src[up] ?? ""))}${l.trim()}` : undefined);
  }
  if (kind === "NameError") {
    if (/before assignment/.test(what)) return say("A name on this line is used before it has a value. Give it one higher up in the function.");
    const name = what.match(/name '?(.+?)'? (?:isn't|is not) defined/)?.[1] ?? ""; if (/[“”„‘’]/.test(name)) return say("These are curly quotes. Python only knows straight ones.", curly(l));
    const near = meant(name, code), later = near ? -1 : src.findIndex((x, i) => i >= (line ?? 0) && new RegExp(`^${name}\\s*=[^=]`).test(x)); return say(`"${name}" doesn't exist yet. ${near ? `Did you mean ${near}?` : later >= 0 ? `It's only made on line ${later + 1}, and Python reads from the top.` : "Check the spelling, or create it first. Words need quotes around them."}`, near ? l.replace(new RegExp(`\\b${name}\\b`), near) : undefined);
  }
  if (kind === "ZeroDivisionError") return say("Something was divided by zero, and no number is the answer to that. Check what comes after the / sign.");
  if (kind === "IndexError") return say(/pop/.test(what) ? "This list is empty, so nothing can be taken out." : "You asked for an item that isn't in the list. Lists start at 0, so the last item is one less than the length. You can also use -1 for the last one.");
  if (kind === "KeyError") return say(`The dictionary has no key ${what}.`);
  if (kind === "TypeError") {
    let m = what.match(/unsupported types? for __i?r?(\w+?)__: '(\w+)', '(\w+)'/);
    if (m) { const a = thing(m[2]), b = thing(m[3]), pair = [m[2], m[3]], text = pair.includes("str") && /int|float/.test(pair.join()); return say(`You can't ${DOES[m[1]] ?? "join"} ${a === b ? `${a} and ${b}` : `${a} and ${b}`}. ${text ? "Take the quotes off the number, or turn text into a number with float( )." : pair.includes("NoneType") ? "None means nothing came back. A function gives None when it has no return." : "Check what each name holds."}`); }
    if ((m = what.match(/(\w+)\(\) takes (?:at least )?(\d+) positional arguments? but (\d+)/))) return say(`${m[1]} wants ${m[2]} ${m[2] === "1" ? "thing" : "things"} in its brackets and got ${m[3]}.`);
    if (/indices must be integers/.test(what)) return say("The number in square brackets has to be a whole number, like prices[0].");
    if ((m = what.match(/'(\w+)' object isn't (\w+)/))) return say(m[2] === "callable" ? `${big(thing(m[1]))} can't be run like a function. Did you leave out a * before the bracket, or reuse a function's name?` : m[2] === "iterable" ? `A loop needs a list to walk through, and this is ${thing(m[1])}. For a number of laps, use range( ).` : `Square brackets pick from a list, and this is ${thing(m[1])}.`);
    if ((m = what.match(/type '(\w+)' has no len/))) return say(`len counts what's in a list or text, and this is ${thing(m[1])}.`);
    return say(`Two things don't fit together here. Python says: ${what || "wrong type"}.`);
  }
  if (kind === "ValueError") return say(/integer|number/.test(what) ? `That text can't be read as a number${what.match(/: ('.*')$/) ? `: ${what.match(/: ('.*')$/)![1]}` : ""}. Is it a heading or a word?` : `Python didn't accept that value. It says: ${what}.`);
  if (kind === "ImportError") return say(`There's nothing called ${what.match(/'(.+)'/)?.[1] ?? "that"} to import here. math, random, numpy and market work.`);
  if (kind === "AttributeError") { const m = what.match(/'(\w+)' object has no attribute '(\w+)'/); return say(m ? `${big(thing(m[1]))} has no .${m[2]}. Check the spelling and what the name before the dot holds.` : `That thing can't do this. Python says: ${what}.`); }
  if (kind === "MemoryError") return say("That used too much memory. Try a smaller number.");
  if (kind === "RuntimeError" && /recursion/.test(what)) return say("A function kept calling itself and never stopped.");
  return say(kind === "Exception" ? what : what ? `${kind}: ${what}` : last || "Something went wrong.");
}

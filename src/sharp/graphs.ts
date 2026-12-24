import { rng, type Rng } from "../tracks/kit";
import { clamp, link, mean, nth, say, spot } from "./sums";

/** Every chart question is made here from a seed, and every answer is worked out by code. All the numbers are made up. */
export const KINDS = ["read", "match", "fall", "same", "fix", "average", "cheat", "volume", "candle", "draw", "cause", "log"] as const;
export type Kind = (typeof KINDS)[number];
export const isKind = (k: string): k is Kind => (KINDS as readonly string[]).includes(k);
/** What each kind is called, and what it trains. */
export const ABOUT: Record<Kind, { name: string; line: string }> = {
  read: { name: "Read a value", line: "Take a number off a chart." }, match: { name: "Say what you see", line: "Match a sentence to its chart." }, fall: { name: "Biggest fall", line: "Find the worst drop from a high to a later low." },
  same: { name: "Same numbers", line: "One set of numbers as bars, a line and a table." }, fix: { name: "Fix the axis", line: "Repair a chart that misleads." }, average: { name: "Average or typical", line: "See what one huge number does to an average." },
  cheat: { name: "Spot the cheat", line: "Find the part of a chart that misleads." }, volume: { name: "Volume", line: "See how much trading was behind a move." }, candle: { name: "Build a candle", line: "Turn a day of prices into one candle." },
  draw: { name: "How unsure?", line: "Draw a guess with an honest range around it." }, cause: { name: "Linked or caused", line: "Find what makes two things rise together." }, log: { name: "Two kinds of scale", line: "Tell money growth from percent growth." },
};

export interface Table { head: string[]; rows: (string | number)[][] }
interface Base { kind: Kind; d: number; /** What to do. */ ask: string; /** Shown after the answer, about the picture. */ why: string; /** The chart in words, for people who can't see it. */ words: string; table: Table; cur: string }
export interface Dot { x: number; y: number }
export interface Bar4 { o: number; h: number; l: number; c: number }
export interface Read extends Base { kind: "read"; name: string; labels: string[]; v: number[]; hi: number; step: number; at: number; /** Set when the job is to find the first day above this. */ over: number | null; slack: number }
export interface Match extends Base { kind: "match"; line: string; shape: Shape; charts: number[][]; a: number }
export interface Fall extends Base { kind: "fall"; name: string; v: number[]; from: number; to: number; slack: number }
export type Form = "table" | "bars" | "line";
export interface Same extends Base { kind: "same"; labels: string[]; v: number[]; show: Form; as: Form; opts: number[][]; a: number; hi: number }
export interface Fix extends Base { kind: "fix"; how: "foot" | "top"; labels: string[]; v: number[]; lo: number; hi: number; /** The end of the axis people drag: where it starts, and the values that are right. */ start: number; good: [number, number]; step: number; range: [number, number] }
export interface Average extends Base { kind: "average"; want: "middle" | "mean"; v: number[]; hi: number; a: number; slack: number; mid: number; avg: number }
export type Part = "title" | "left" | "bottom" | "right" | "shape" | "window" | "none";
export type Trick = "axis" | "dates" | "scales" | "window" | "area" | "none";
export interface Cheat extends Base { kind: "cheat"; form: "bars" | "line" | "coins"; title: string; labels: string[]; v: number[]; lo: number; hi: number; right?: { v: number[]; lo: number; hi: number; name: string }; strip?: { v: number[]; a: number; b: number }; /** How wide each coin is drawn. */ wide?: number[]; name: string; parts: Part[]; a: Part; trick: Trick }
export interface Volume extends Base { kind: "volume"; days: Bar4[]; vol: number[]; want: "most" | "up" | "down" | "thin" | "thick"; a: number }
export interface Candle extends Base { kind: "candle"; ticks: number[]; lo: number; hi: number; a: Bar4 }
export interface Draw extends Base { kind: "draw"; past: number[]; next: number[]; others: number[][]; lo: number; hi: number; maxWide: number }
export interface Lens { name: string; groups: string[]; of: number[] }
export interface Cause extends Base { kind: "cause"; x: string; y: string; dots: Dot[]; lenses: Lens[]; a: number }
export interface Log extends Base { kind: "log"; v: number[]; /** Points in each stretch. */ per: number; names: string[]; a: number; hi: number }
export type Task = Read | Match | Fall | Same | Fix | Average | Cheat | Volume | Candle | Draw | Cause | Log;
/** Everything someone can answer with. The kind of task says which one is used. */
export type Answer = { n: number } | { from: number; to: number } | { part: Part } | Bar4 | { path: number[]; wide: number };

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const THINGS = ["Lemonade sold", "Cookies sold", "Bus tickets sold", "Books lent", "Bikes rented", "Plants sold"];
const pickOf = (d: number, x: number[]) => x[clamp(Math.round(d), 1, x.length) - 1];
/** Keeps trying until a draw passes. Each try is a fresh roll of the same seed, so the result never changes. */
function until<T>(make: () => T | null, most = 4000): T { for (let i = 0; i < most; i++) { const x = make(); if (x) return x; } throw new Error("No question could be made from this seed"); }
const rows = (labels: string[], v: number[], cur = ""): (string | number)[][] => labels.map((l, i) => [l, say(v[i], cur)]);

function read(r: Rng, d: number): Read {
  const n = pickOf(d, [5, 6, 7, 9, 11]), S = r.of([10, 20, 50, 100]), labels = n <= 7 ? DAYS.slice(0, n) : MONTHS.slice(0, n), name = r.of(THINGS), hi = S * 5, slack = +(S * pickOf(d, [0.25, 0.2, 0.15, 0.12, 0.1])).toFixed(3);
  const one = () => (d <= 1 ? S * r.int(1, 5) : d === 2 ? (S / 2) * r.int(2, 9) : (S / 10) * until(() => { const k = r.int(6, 48); return k % 5 ? k : null; }));
  const base = { kind: "read" as const, d, cur: "", name, labels, hi, step: S / 10, slack };
  if (d >= 3 && r.n() < 0.5) {
    const over = S * r.int(2, 3), at = r.int(2, n - 1), v = labels.map((_, i) => (i === at ? over + (S / 10) * r.int(4, 12) : i < at ? over - (S / 10) * r.int(3, 14) : (S / 10) * r.int(8, 45)));
    return { ...base, v, at, over, ask: `Slide to the first ${n <= 7 ? "day" : "month"} that went above ${say(over)}.`, why: `Follow the ${say(over)} line across from the left. The chart first crosses it at ${labels[at]}.`, words: `A line chart of ${name.toLowerCase()} with ${n} points. Move along it to hear each value.`, table: { head: ["When", name], rows: rows(labels, v) } };
  }
  const v = labels.map(one), at = r.int(1, n - 1);
  return { ...base, v, at, over: null, ask: `How much was it ${n <= 7 ? "on" : "in"} ${labels[at]}? Read it off the side.`, why: `Go up from ${labels[at]} to the dot, then straight across to the side. It reads ${say(v[at])}.`, words: `A line chart of ${name.toLowerCase()} from ${labels[0]} to ${labels[n - 1]}. The side goes from 0 to ${say(hi)}.`, table: { head: ["When", name], rows: rows(labels, v) } };
}

export const SHAPES = { up: "It climbed the whole way, at about the same pace.", down: "It fell the whole way, at about the same pace.", dip: "It fell, then climbed back to where it began.", hill: "It rose, then fell back to where it began.", half: "It fell, then won back only about half of the loss.", jump: "It stayed flat, then jumped.", drop: "It stayed flat, then dropped.", slow: "It rose fast at first, then slowed down.", fast: "It rose slowly at first, then sped up.", flat: "It wobbled around one level the whole time." } as const;
export type Shape = keyof typeof SHAPES;
const LEN = 13;
/** Whether a sentence is true of a line. This is what decides the answer. */
export function fits(shape: Shape, v: number[]): boolean {
  const s = v[0], e = v[v.length - 1], m = v[(v.length - 1) / 2], lo = Math.min(...v), hi = Math.max(...v), a = m - s, b = e - m, big = v.slice(1).reduce((k, x, i) => (Math.abs(x - v[i]) > Math.abs(k) ? x - v[i] : k), 0), share = Math.abs(big) / Math.max(1, hi - lo), steady = Math.abs(a - b) < 0.35 * Math.abs(a + b);
  switch (shape) {
    case "flat": return hi - lo < 24;
    case "up": return a > 14 && b > 14 && steady && share < 0.4; case "down": return a < -14 && b < -14 && steady && share < 0.4;
    case "dip": return Math.min(s, e) - lo > 30 && Math.abs(e - s) < 12; case "hill": return hi - Math.max(s, e) > 30 && Math.abs(e - s) < 12;
    case "half": return s - lo > 35 && (e - lo) / (s - lo) > 0.33 && (e - lo) / (s - lo) < 0.67;
    case "jump": return share > 0.6 && big > 25; case "drop": return share > 0.6 && big < -25;
    case "slow": return b >= 0 && a > 2.5 * Math.max(4, b) && share < 0.45 && hi - e < 12; case "fast": return a >= 0 && b > 2.5 * Math.max(4, a) && share < 0.45 && s - lo < 12;
  }
}
function shaped(r: Rng, s: Shape, rough: number): number[] {
  const w = () => (r.n() - 0.5) * 2 * rough, turn = r.int(5, 7), at = r.int(4, 8), big = r.int(52, 66);
  return until(() => { const v = Array.from({ length: LEN }, (_, i) => { const t = i / (LEN - 1), y = s === "up" ? 18 + big * t : s === "down" ? 82 - big * t : s === "dip" ? 80 - big * (i <= turn ? i / turn : (LEN - 1 - i) / (LEN - 1 - turn)) : s === "hill" ? 20 + big * (i <= turn ? i / turn : (LEN - 1 - i) / (LEN - 1 - turn)) : s === "half" ? (i <= turn ? 84 - big * (i / turn) : 84 - big + (big / 2) * ((i - turn) / (LEN - 1 - turn))) : s === "jump" ? (i < at ? 24 : 24 + big * 0.85) : s === "drop" ? (i < at ? 78 : 78 - big * 0.85) : s === "slow" ? 18 + big * (1 - (1 - t) ** 3) : s === "fast" ? 18 + big * t ** 3 : 50; return Math.round(clamp(y + w(), 2, 98)); }); return fits(s, v) ? v : null; });
}
/** Shapes that are easy to mix up. */
const NEAR: Shape[][] = [["up", "slow", "fast", "jump"], ["dip", "half", "hill", "down"], ["down", "drop", "half", "dip"], ["jump", "fast", "up", "flat"]], FAR: Shape[][] = [["up", "down", "flat"], ["hill", "dip", "up"], ["down", "hill", "flat"], ["dip", "up", "down"]];
function match(r: Rng, d: number): Match {
  const rough = pickOf(d, [1, 2, 3, 4, 5]);
  return until(() => {
    const names = r.mix(d <= 2 ? r.of(FAR) : r.of(NEAR)), charts = names.map((s) => shaped(r, s, rough)), a = r.int(0, names.length - 1), shape = names[a]; if (charts.filter((v) => fits(shape, v)).length !== 1) return null;
    const talk = (v: number[]) => `starts at ${v[0]}, passes ${v[3]}, ${v[6]} and ${v[9]}, ends at ${v[LEN - 1]}`;
    return { kind: "match" as const, d, cur: "", line: SHAPES[shape], shape, charts, a, ask: `Which chart fits? "${SHAPES[shape]}"`, why: `Chart ${a + 1} fits. Trace it with a finger from left to right: it ${talk(charts[a])}.`, words: charts.map((v, i) => `Chart ${i + 1} ${talk(v)}.`).join(" "), table: { head: ["Step", ...charts.map((_, i) => `Chart ${i + 1}`)], rows: Array.from({ length: LEN }, (_, i) => [i + 1, ...charts.map((v) => v[i])]) } };
  });
}

/** The biggest fall from any high to any later low. */
export function worst(v: number[]) { let best = { from: 0, to: 0, size: 0 }; v.forEach((a, i) => { for (let j = i + 1; j < v.length; j++) if (a - v[j] > best.size) best = { from: i, to: j, size: a - v[j] }; }); return best; }
/** The biggest fall that would be marked wrong. */
export function nextWorst(v: number[], slack: number) { const w = worst(v); let size = 0; v.forEach((a, i) => { for (let j = i + 1; j < v.length; j++) if (Math.abs(i - w.from) > slack || Math.abs(j - w.to) > slack) size = Math.max(size, a - v[j]); }); return size; }
function fall(r: Rng, d: number): Fall {
  const n = pickOf(d, [8, 11, 15, 20, 26]), gap = pickOf(d, [0.25, 0.18, 0.12, 0.08, 0.05]), slack = d >= 3 ? 1 : 0, cur = r.of(["$", "₹"]), leg = pickOf(d, [2, 2, 3, 3, 4]);
  return until(() => {
    const v = [r.int(60, 110)]; let down = r.n() < 0.4, first = true;
    while (v.length < n) { const len = first ? 1 : r.int(1, leg), size = down ? r.int(10, 46) : r.int(10, 40), from = v[v.length - 1]; for (let k = 1; k <= len && v.length < n; k++) v.push(Math.round(from + ((down ? -size : size) * k) / len)); down = !down; first = false; }
    const w = worst(v), low = Math.min(...v), top = Math.max(...v); if (low < 12 || top > 190 || w.size < 24 || w.to - w.from > n * 0.7) return null;
    // At the easy levels the second fall is clearly smaller. At the hard ones it has to be close.
    const rival = nextWorst(v, slack) / w.size; if (rival > 1 - gap || (d >= 4 && rival < 0.72)) return null;
    const drop = Math.round((100 * w.size) / v[w.from]);
    return { kind: "fall" as const, d, cur, name: "A practice price", v, from: w.from, to: w.to, slack, ask: "Mark the biggest fall, from a high to a later low.", why: `It fell from ${say(v[w.from], cur)} on day ${w.from + 1} to ${say(v[w.to], cur)} on day ${w.to + 1}. That's ${say(w.size, cur)}, or ${drop}%. ${w.to - w.from > 1 && v.slice(w.from + 1, w.to + 1).some((x, i) => x > v[w.from + i]) ? "The small bounce in the middle doesn't end the fall." : "No other high and later low are that far apart."}`, words: `A line chart of a made-up price over ${n} days, between ${say(low, cur)} and ${say(top, cur)}.`, table: { head: ["Day", "Price"], rows: v.map((x, i) => [i + 1, say(x, cur)]) } };
  });
}

function same(r: Rng, d: number): Same {
  const n = pickOf(d, [4, 4, 5, 5, 6]), hi = 100, gap = pickOf(d, [40, 30, 20, 20, 10]), [show, as] = ([["table", "bars"], ["table", "line"], ["bars", "line"], ["line", "table"], ["line", "bars"]] as [Form, Form][])[clamp(d, 1, 5) - 1], labels = DAYS.slice(0, n);
  return until(() => {
    const v = labels.map(() => r.int(1, 9) * 10), opts = [v]; if (Math.max(...v) - Math.min(...v) < 30) return null;
    for (let k = 0; k < 60 && opts.length < (d >= 3 ? 4 : 3); k++) { const w = [...v], i = r.int(0, n - 1); if (r.n() < 0.4) { const j = (i + 1) % n; [w[i], w[j]] = [w[j], w[i]]; } else w[i] += r.of([-gap, gap]); if (w.some((x) => x < 10 || x > 100) || opts.some((o) => Math.max(...o.map((x, q) => Math.abs(x - w[q]))) < gap)) continue; opts.push(w); }
    if (opts.length < (d >= 3 ? 4 : 3)) return null; const mixed = r.mix(opts), a = mixed.indexOf(v), name = { table: "table", bars: "bar chart", line: "line chart" };
    return { kind: "same" as const, d, cur: "", labels, v, show, as, opts: mixed, a, hi, ask: `Which ${name[as]} shows the same numbers as this ${name[show]}?`, why: `Check one ${show === "table" ? "row" : "day"} at a time. Only choice ${a + 1} matches on all ${n} days. ${mixed.map((o, k) => { const q = o.findIndex((x, z) => x !== v[z]); return k === a ? "" : `Choice ${k + 1} slips on ${labels[q]}.`; }).filter(Boolean).join(" ")}`, words: `The numbers are ${labels.map((l, i) => `${l} ${v[i]}`).join(", ")}.`, table: { head: ["Day", "Shown", ...mixed.map((_, i) => `Choice ${i + 1}`)], rows: labels.map((l, i) => [l, v[i], ...mixed.map((o) => o[i])]) } };
  });
}

function fix(r: Rng, d: number): Fix {
  if (d >= 2 && r.n() < 0.5) {
    const n = 8, over = pickOf(d, [3, 4, 5, 7, 10]), roomy = pickOf(d, [1.6, 1.5, 1.4, 1.3, 1.2]), base = r.int(20, 60), v = until(() => { const x = Array.from({ length: n }, () => base + r.int(-12, 30)); return Math.max(...x) - Math.min(...x) >= 18 ? x : null; }), top = Math.max(...v), step = 5, first = Math.ceil(top / step) * step, start = Math.ceil((top * over) / step) * step;
    const good: [number, number] = [first, Math.max(first, Math.floor((top * roomy) / step) * step)], labels = MONTHS.slice(0, n);
    return { kind: "fix", d, cur: "", how: "top", labels, v, lo: 0, hi: start, start, good, step, range: [step, start], ask: "This line looks flat because the side goes up too far. Pull the top down until the line fills the picture.", why: `The highest point is ${top}. With the top at ${first} you can see every rise and dip, and nothing is cut off.`, words: `A line chart with values from ${Math.min(...v)} to ${top}. The side goes from 0 all the way to ${start}.`, table: { head: ["Month", "Value"], rows: rows(labels, v) } };
  }
  const n = pickOf(d, [2, 3, 3, 4, 4]), cut = pickOf(d, [0.6, 0.7, 0.8, 0.86, 0.9]), top = r.int(8, 18) * 10, v = until(() => { const x = Array.from({ length: n }, () => Math.round(top * (cut + (1 - cut) * (0.25 + 0.75 * r.n())))); return new Set(x).size === n && Math.max(...x) - Math.min(...x) >= (1 - cut) * top * 0.35 ? x : null; });
  const step = 5, lowest = Math.min(...v), start = Math.max(step, Math.floor((lowest - 1 - (1 - cut) * top * 0.15) / step) * step), hi = Math.ceil(Math.max(...v) / 10) * 10, labels = ["Ana", "Ben", "Cy", "Dee"].slice(0, n), most = v.indexOf(Math.max(...v)), least = v.indexOf(lowest), looks = (v[most] - start) / Math.max(1, v[least] - start), real = v[most] / v[least];
  return { kind: "fix", d, cur: "", how: "foot", labels, v, lo: start, hi, start, good: [0, 0], step, range: [0, start], ask: "Bars should start at zero. Pull the bottom of the axis to where it belongs.", why: `Before, ${labels[most]}'s bar looked ${say(looks)} times as tall as ${labels[least]}'s. From zero you can see it's really ${say(real * 100 - 100)}% bigger.`, words: `A bar chart of cups sold. ${labels.map((l, i) => `${l} ${v[i]}`).join(", ")}. The side starts at ${start}, not zero.`, table: { head: ["Stall", "Cups sold"], rows: rows(labels, v) } };
}

function average(r: Rng, d: number): Average {
  const n = pickOf(d, [5, 7, 9, 11, 13]), want = d >= 2 && r.n() < 0.5 ? "mean" : "middle", hi = 200, cur = r.of(["$", "₹"]);
  return until(() => {
    const v: number[] = []; for (let k = 0; k < 200 && v.length < n - 1; k++) { const x = r.int(10, 80); if (v.every((y) => Math.abs(x - y) >= 4)) v.push(x); } if (v.length < n - 1) return null;
    v.push(r.int(Math.round(pickOf(d, [170, 160, 150, 140, 130])), 200)); v.sort((a, b) => a - b); const mid = (n - 1) / 2, avg = mean(v), slack = pickOf(d, [12, 10, 8, 7, 6]); if (want === "mean" && Math.abs(avg - v[mid]) <= slack) return null;
    const below = v.filter((x) => x < avg).length;
    return { kind: "average" as const, d, cur, want, v, hi, mid, avg, a: want === "middle" ? mid : avg, slack: want === "middle" ? 0 : slack, ask: want === "middle" ? "Each dot is one person's weekly pay. Land on the person in the middle." : "Each dot is one person's weekly pay. Slide the wedge to where the plank would balance. That's the average.", why: `The middle person earns ${say(v[mid], cur)}: ${mid} earn less and ${mid} earn more. The average is ${say(Math.round(avg), cur)}, because one big pay of ${say(v[n - 1], cur)} pulls it up. ${below} of ${n} people earn less than the average.`, words: `${n} people's weekly pay as dots on a line from 0 to ${say(hi, cur)}.`, table: { head: ["Person", "Weekly pay"], rows: v.map((x, i) => [nth(i + 1), say(x, cur)]) } };
  });
}

export const PARTS: Record<Part, string> = { title: "The title", left: "The numbers on the left", bottom: "The labels along the bottom", right: "The numbers on the right", shape: "The size of the pictures", window: "The part of time that was picked", none: "Nothing misleads here" };
/** Works out which parts of a chart mislead, from the chart itself. */
export function faults(c: Pick<Cheat, "form" | "labels" | "v" | "lo" | "hi" | "right" | "strip" | "wide">): Trick[] {
  const out: Trick[] = []; if (c.form === "bars" && c.lo > 0) out.push("axis");
  const years = c.labels.map(Number); if (years.every((y) => y > 1900) && years.slice(2).some((y, i) => y - years[i + 1] !== years[1] - years[0])) out.push("dates");
  if (c.right && c.right.lo / c.right.hi !== c.lo / c.hi) out.push("scales");
  if (c.strip) { const { v, a, b } = c.strip, whole = v[v.length - 1] - v[0], part = v[b] - v[a]; if (Math.sign(whole) !== Math.sign(part)) out.push("window"); }
  if (c.wide) { const honest = Math.sqrt(c.v[1] / c.v[0]); if (Math.abs(c.wide[1] / c.wide[0] / honest - 1) > 0.08) out.push("area"); }
  return out;
}
const PART_OF: Record<Trick, Part> = { axis: "left", dates: "bottom", scales: "right", window: "window", area: "shape", none: "none" };
function cheat(r: Rng, d: number): Cheat {
  const trick = r.of<Trick>(d <= 1 ? ["axis", "area"] : d === 2 ? ["axis", "area", "dates"] : d === 3 ? ["axis", "dates", "scales", "none"] : ["axis", "dates", "scales", "window", "area", "none"]), like = trick === "none" ? r.of<Trick>(d <= 3 ? ["axis", "dates"] : ["axis", "dates", "window", "area", "scales"]) : trick, bad = trick !== "none", name = r.of(THINGS);
  let c: Omit<Cheat, keyof Base | "parts" | "a" | "trick">, why = "";
  if (like === "axis") {
    const cut = bad ? pickOf(d, [0.9, 0.84, 0.76, 0.66, 0.55]) : 0, top = r.int(9, 18) * 10, v = [0, 1].map((k) => Math.round(top * (k ? 0.97 : Math.max(cut + (1 - cut) * 0.35, 0.7)))), lo = Math.floor((top * cut) / 10) * 10; if (r.n() < 0.5) v.reverse();
    c = { form: "bars", title: `${name}: ${v[1] > v[0] ? "a huge jump" : "a huge drop"}`, labels: ["Last year", "This year"], v, lo, hi: top, name }; if (!bad) c.title = `${name}: this year and last`;
    why = bad ? `The numbers on the left start at ${lo}, not zero. That makes ${v[0]} and ${v[1]} look far apart.` : `The bars start at zero, so their heights are fair. You can trust the shape of this one.`;
  } else if (like === "dates") {
    const y = r.int(2012, 2016), jump = pickOf(d, [8, 6, 5, 4, 3]), labels = (bad ? [y, y + 1, y + 2, y + 2 + jump, y + 3 + jump] : [0, 1, 2, 3, 4].map((k) => y + k)).map(String), s = r.int(20, 32), k = r.int(9, 13), v = labels.map((_, i) => s + i * k + r.int(0, 3));
    c = { form: "line", title: `${name}: steady growth`, labels, v, lo: 0, hi: 100, name }; why = bad ? `Look along the bottom. ${labels[2]} jumps to ${labels[3]}, but the gap is drawn the same as one year. ${jump} years are squeezed into one step, so it looks faster than it was.` : "Every step along the bottom is one year, and the side starts at zero. Nothing is hidden.";
  } else if (like === "scales") {
    const a = r.int(18, 26), v = [0, 1, 2, 3, 4].map((i) => a + i * 14 + r.int(0, 4)), lo = bad ? pickOf(d, [96, 95, 90, 80, 60]) : 0, hi = 100, right = v.map((x) => Math.round((lo + ((x + r.int(-4, 4)) / 100) * (hi - lo)) * 10) / 10), pts = say(right[4] - right[0]);
    c = { form: "line", title: "Ads and happy customers rise together", labels: ["Mon", "Tue", "Wed", "Thu", "Fri"], v, lo: 0, hi: 100, name: "Ads shown", right: { v: right, lo, hi, name: "Happy customers, %" } }; why = bad ? `The two sides use different scales. The right one starts at ${lo}. Happy customers moved only ${pts} points, yet the line climbs as steeply as the ads.` : "Both sides run from 0 to 100, so the two lines can be compared fairly. That still doesn't prove one causes the other.";
  } else if (like === "window") {
    const n = 16, down = 90 - r.int(0, 8), len = pickOf(d, [4, 4, 4, 5, 6]), a = r.int(4, 8), b = a + len - 1, rise = bad ? 4 : -3, v: number[] = []; for (let i = 0; i < n; i++) v.push(i === 0 ? down : clamp(v[i - 1] + (i > a && i <= b ? rise + r.int(0, 2) : -r.int(4, 7)), 6, 98)); const part = v.slice(a, b + 1), up = part[part.length - 1] > part[0];
    c = { form: "line", title: up ? "Look, it keeps rising" : "It has been falling", labels: part.map((_, i) => `Wk ${a + i + 1}`), v: part, lo: 0, hi: 100, name: "A practice price", strip: { v, a, b } }; why = bad ? `The small strip shows the whole story: ${v[0]} down to ${v[n - 1]}. The big chart shows only the few weeks that rose.` : "The strip shows the whole time, and the chosen weeks go the same way as the rest. The picture is fair.";
  } else {
    const times = r.of([2, 3, 4]), s = r.int(2, 9) * 10, v = [s, s * times], big = bad ? times : Math.sqrt(times);
    c = { form: "coins", title: `Savings: ${times} times as much`, labels: ["Last year", "This year"], v, lo: 0, hi: s * times, name: "Savings", wide: [1, big] }; why = bad ? `The number is ${times} times as big. The coin is ${times} times as wide and ${times} times as tall, so it covers ${times * times} times the space. Your eye sees the space.` : `The bigger coin covers ${times} times the space, the same as the number. The picture is fair.`;
  }
  const parts: Part[] = ["title", ...(c.form === "coins" ? [] : ["left" as Part]), "bottom", ...(c.right ? ["right" as Part] : []), ...(c.form === "coins" ? ["shape" as Part] : []), ...(c.strip ? ["window" as Part] : []), ...(d >= 3 ? ["none" as Part] : [])];
  const table: Table = c.right ? { head: ["When", c.name, c.right.name], rows: c.labels.map((l, i) => [l, c.v[i], c.right!.v[i]]) } : { head: ["When", c.name], rows: rows(c.labels, c.v) };
  const words = `Title: ${c.title}. ${c.form === "coins" ? `Two coins. The second is drawn ${say(c.wide![1] / c.wide![0])} times as wide as the first, for ${say(c.v[1] / c.v[0])} times the amount.` : `A ${c.form === "bars" ? "bar" : "line"} chart. The left side runs from ${c.lo} to ${c.hi}.`} Along the bottom, evenly spaced: ${c.labels.join(", ")}.${c.right ? ` The right side runs from ${c.right.lo} to ${c.right.hi}.` : ""}${c.strip ? ` A small strip shows all ${c.strip.v.length} weeks, from ${c.strip.v[0]} to ${c.strip.v[c.strip.v.length - 1]}. The chart uses weeks ${c.strip.a + 1} to ${c.strip.b + 1}.` : ""}`;
  return { ...c, kind: "cheat", d, cur: "", parts, a: PART_OF[trick], trick, ask: d >= 3 ? "Tap the part that misleads. Some charts are fair." : "Tap the part of this chart that misleads.", why, words, table };
}

export const rose = (b: Bar4) => b.c > b.o;
const body = (b: Bar4) => Math.abs(b.c - b.o);
/** The days a volume question could be about. The answer is the biggest of them. */
export function runners(days: Bar4[], vol: number[], want: Volume["want"]): { i: number; size: number }[] { const avg = mean(vol); return days.map((b, i) => ({ i, b, size: want === "thin" || want === "thick" ? body(b) : vol[i] })).filter(({ b, i }) => (want === "up" ? rose(b) : want === "down" ? !rose(b) : want === "thin" ? vol[i] < avg : want === "thick" ? vol[i] > avg : true)).map(({ i, size }) => ({ i, size })).sort((a, b) => b.size - a.size); }
function volume(r: Rng, d: number): Volume {
  const n = pickOf(d, [6, 8, 10, 12, 14]), close = pickOf(d, [0.6, 0.7, 0.75, 0.8, 0.86]), want = r.of<Volume["want"]>(d <= 1 ? ["most"] : d === 2 ? ["up", "down"] : d === 3 ? ["up", "down", "thick"] : ["thin", "thick"]);
  return until(() => {
    let p = r.int(60, 100); const days = Array.from({ length: n }, () => { const o = p, c = o + r.of([-1, 1]) * r.int(2, 16), b = { o, c, h: Math.max(o, c) + r.int(1, 5), l: Math.min(o, c) - r.int(1, 5) }; p = c + r.int(-1, 1); return b; }), vol = days.map(() => r.int(10, 98)), avg = mean(vol), [one, two] = runners(days, vol, want);
    if (days.some((b) => b.l < 15 || b.h > 160) || !one || !two || two.size / one.size > close || vol.some((x) => Math.abs(x - avg) < 4)) return null;
    // From level two, the plain biggest bar is a trap.
    const most = vol.indexOf(Math.max(...vol)), widest = days.reduce((k, b, i) => (body(b) > body(days[k]) ? i : k), 0); if ((want === "up" || want === "down") && most === one.i) return null; if ((want === "thin" || want === "thick") && d >= 4 && widest === one.i) return null;
    const a = one.i, b = days[a], line = `Day ${a + 1} went from ${b.o} to ${b.c}`;
    return { kind: "volume" as const, d, cur: "", days, vol, want, a, ask: { most: "The bars at the bottom are volume: how many shares changed hands. Tap the busiest day.", up: "Tap the busiest day among the days that rose.", down: "Tap the busiest day among the days that fell.", thin: "Tap the biggest price move that had less trading than average.", thick: "Tap the biggest price move that had more trading than average." }[want], why: `${want === "most" ? `Day ${a + 1} has the tallest bar at the bottom, ${vol[a]} thousand shares.` : want === "up" || want === "down" ? `${line}, with ${vol[a]} thousand shares. A taller bar belongs to a day that ${want === "up" ? "fell" : "rose"}.` : `${line}, with ${vol[a]} thousand shares. The average is ${Math.round(avg)} thousand.`} Volume shows how many shares changed hands. It can't tell you where the price goes next.`, words: `${n} days of made-up prices as candles, with a volume bar under each one.`, table: { head: ["Day", "Open", "Close", "Rose or fell", "Volume, thousands"], rows: days.map((x, i) => [i + 1, x.o, x.c, rose(x) ? "Rose" : "Fell", vol[i]]) } };
  });
}

function candle(r: Rng, d: number): Candle {
  const n = pickOf(d, [4, 5, 7, 9, 12]), size = pickOf(d, [8, 10, 10, 12, 12]), lo = r.int(2, 9) * 10;
  return until(() => {
    const ticks = Array.from({ length: n }, () => lo + r.int(1, size - 1)), a = { o: ticks[0], c: ticks[n - 1], h: Math.max(...ticks), l: Math.min(...ticks) }; if (a.o === a.c || a.h - a.l < 4 || ticks.some((t, i) => i && t === ticks[i - 1])) return null; const wicks = (a.h > Math.max(a.o, a.c) ? 1 : 0) + (a.l < Math.min(a.o, a.c) ? 1 : 0); if (d >= 3 ? wicks < 2 : wicks < 1) return null;
    return { kind: "candle" as const, d, cur: "$", ticks, lo, hi: lo + size, a, ask: "These are one day's prices, in order. Build the candle that sums them up.", why: `It opened at the first price, $${a.o}, and closed at the last, $${a.c}. The thin lines reach the highest price, $${a.h}, and the lowest, $${a.l}. ${a.c > a.o ? "It closed higher, so the body is hollow." : "It closed lower, so the body is solid."}`, words: `${n} prices in order, on a scale from $${lo} to $${lo + size}.`, table: { head: ["Order", "Price"], rows: ticks.map((t, i) => [nth(i + 1), `$${t}`]) } };
  });
}

/** How far off a range is over many possible futures. Lower is better. It's lowest when 8 of 10 land inside and the range is no wider than it has to be. */
export const cost = (ends: number[], mid: number, wide: number) => 2 * wide + 10 * mean(ends.map((e) => Math.max(0, Math.abs(e - mid) - wide)));
export const inside = (ends: number[], mid: number, wide: number) => mean(ends.map((e) => (Math.abs(e - mid) <= wide + 1e-6 ? 1 : 0)));
/** The best middle and width anyone could have picked. */
export function bestRange(ends: number[]) { const a = spot(ends, 0.1), b = spot(ends, 0.9); return { mid: (a + b) / 2, wide: Math.max(0.5, (b - a) / 2) }; }
export interface DrawScore { score: number; honest: number; close: number; caught: number }
export function scoreDraw(t: Draw, path: number[], wide: number): DrawScore {
  const m = t.next.length, safe = Array.from({ length: m }, (_, i) => (Number.isFinite(path[i]) ? path[i] : t.past[t.past.length - 1])), w = Number.isFinite(wide) ? Math.max(0, wide) : 0, ends = t.others.map((o) => o[m - 1]), best = bestRange(ends), honest = clamp(cost(ends, best.mid, best.wide) / Math.max(1e-6, cost(ends, safe[m - 1], w)), 0, 1), close = clamp(1 - mean(safe.map((p, i) => Math.abs(p - t.next[i]))) / (2 * best.wide), 0, 1);
  return { honest, close, caught: inside(ends, safe[m - 1], w), score: Math.round(100 * (0.7 * honest + 0.3 * close)) };
}
/** A range counts as honest at this mark. Luck with the line can't change it. */
export const HONEST = 0.75;
function draw(r: Rng, d: number): Draw {
  const s = pickOf(d, [3, 4, 5, 6, 7]), m = pickOf(d, [4, 5, 6, 7, 8]), step = () => (r.n() < 0.5 ? -s : s);
  const past = until(() => { const p = [r.int(90, 110)]; for (let i = 0; i < 14; i++) p.push(p[i] + step()); const e = p[14]; return e > 70 && e < 130 && Math.min(...p) > 50 && Math.max(...p) < 150 ? p : null; }), from = past[14], go = () => { const o: number[] = []; let p = from; for (let i = 0; i < m; i++) o.push((p += step())); return o; }, others = Array.from({ length: 200 }, go), next = go(), reach = [...past, from - m * s, from + m * s], lo = Math.floor(Math.min(...reach) / 10) * 10 - 10, hi = Math.ceil(Math.max(...reach) / 10) * 10 + 10;
  return { kind: "draw", d, cur: "", past, next, others, lo, hi, maxWide: 2 * m * s, ask: "A coin flip moves this line: heads up, tails down. Draw where it might go, then set a range that 8 in 10 futures would land in.", why: `Each step is ${s} up or ${s} down, by coin flip. The past gives no hint about the next flip. The best anyone can do is an honest range, about ${Math.round(bestRange(others.map((o) => o[m - 1])).wide)} each way after ${m} steps.`, words: `A line made by coin flips. It has moved ${s} up or down each step and is now at ${from}. ${m} more steps are hidden.`, table: { head: ["Step", "Value"], rows: past.map((x, i) => [i + 1, x]) } };
}

const STORIES: { x: string; y: string; lens: string; groups: string[]; tell: string }[] = [
  { x: "Ice creams sold", y: "Sunburns", lens: "How hot it was", groups: ["Cool", "Warm", "Hot"], tell: "Hot days bring both. Ice cream doesn't burn anyone." },
  { x: "Shoe size", y: "Words a child can spell", lens: "The child's age", groups: ["Age 5", "Age 8", "Age 11"], tell: "Older children have bigger feet and know more words. New shoes won't help with spelling." },
  { x: "Fire engines sent", y: "Damage", lens: "Size of the fire", groups: ["Small", "Medium", "Large"], tell: "Big fires need more engines and do more damage. The engines aren't the cause." },
  { x: "Umbrellas out", y: "Taxi rides", lens: "How wet it was", groups: ["Dry", "Drizzle", "Pouring"], tell: "Rain brings out both. Umbrellas don't call taxis." },
  { x: "Ads shown by a toy shop", y: "Toys sold", lens: "Time of year", groups: ["Quiet months", "School break", "Holidays"], tell: "The shop runs more ads near the holidays, when people buy more toys anyway." },
  { x: "Price of share A", y: "Price of share B", lens: "How the whole market did", groups: ["Weak", "Normal", "Strong"], tell: "Both follow the whole market. Neither one moves the other." },
];
const SPARE: { name: string; groups: string[] }[] = [{ name: "A coin toss", groups: ["Heads", "Tails"] }, { name: "Colour of the door", groups: ["Red", "Blue", "Green"] }, { name: "Odd or even date", groups: ["Odd", "Even"] }, { name: "First letter of the name", groups: ["A to H", "I to P", "Q to Z"] }];
/** How strong the link still is once each group is looked at alone. */
export function within(dots: Dot[], of: number[]) { const x: number[] = [], y: number[] = []; for (const g of new Set(of)) { const mine = dots.filter((_, i) => of[i] === g), a = mean(mine.map((p) => p.x)), b = mean(mine.map((p) => p.y)); for (const p of mine) { x.push(p.x - a); y.push(p.y - b); } } return link(x, y); }
function cause(r: Rng, d: number): Cause {
  const s = r.of(STORIES), per = pickOf(d, [6, 7, 8, 9, 10]), rough = pickOf(d, [8, 10, 12, 14, 16]), count = d >= 3 ? 3 : 2;
  return until(() => {
    const z = Array.from({ length: per * 3 }, (_, i) => i % 3), dots = z.map((k) => ({ x: Math.round(22 + k * 28 + (r.n() - 0.5) * 2 * rough), y: Math.round(22 + k * 28 + (r.n() - 0.5) * 2 * rough) })), all = link(dots.map((p) => p.x), dots.map((p) => p.y));
    const wrong = r.mix(SPARE).slice(0, count).map((l): Lens => ({ ...l, of: r.mix(z.map((_, i) => i % l.groups.length)) })), right: Lens = { name: s.lens, groups: s.groups, of: z }, lenses = r.mix([right, ...wrong]);
    const lean = [0, 1, 2].some((g) => { const mine = dots.filter((_, i) => z[i] === g); return Math.abs(link(mine.map((p) => p.x), mine.map((p) => p.y))) > 0.42; });
    if (all < 0.7 || lean || Math.abs(within(dots, z)) > 0.25 || wrong.some((l) => within(dots, l.of) < 0.6) || new Set(dots.map((p) => `${p.x},${p.y}`)).size < dots.length) return null;
    const a = lenses.indexOf(right);
    return { kind: "cause" as const, d, cur: "", x: s.x, y: s.y, dots, lenses, a, ask: `${s.x} and ${s.y.toLowerCase()} rise together. Try each way of sorting the dots. Which one makes the link vanish inside every group?`, why: `Sort by "${s.lens.toLowerCase()}" and each group is a shapeless cloud, so the link is gone. ${s.tell}`, words: `A dot chart of ${s.x.toLowerCase()} against ${s.y.toLowerCase()}, with ${dots.length} dots. They rise together. ${lenses.map((l) => `Sorted by ${l.name.toLowerCase()}, the link inside the groups is ${strength(within(dots, l.of))}.`).join(" ")}`, table: { head: [s.x, s.y, ...lenses.map((l) => l.name)], rows: dots.map((p, i) => [p.x, p.y, ...lenses.map((l) => l.groups[l.of[i]])]) } };
  });
}
export const strength = (v: number) => (Math.abs(v) < 0.3 ? "almost nothing" : Math.abs(v) < 0.6 ? "weak" : "still strong");

function log(r: Rng, d: number): Log {
  const n = d >= 3 ? 5 : 4, per = 3, near = pickOf(d, [1.7, 1.5, 1.35, 1.25, 1.15]);
  return until(() => {
    const a = r.int(0, n - 2), best = r.int(22, 34) / 10, f = Array.from({ length: n }, (_, i) => (i === a ? best : 1 + r.n() * (best / near - 1))), v = [r.int(8, 14)]; f.forEach((k, i) => { const from = v[i * per]; for (let j = 1; j <= per; j++) v.push(+(from * k ** (j / per)).toFixed(1)); });
    const grow = f.map((_, i) => v[(i + 1) * per] / v[i * per]), gain = f.map((_, i) => v[(i + 1) * per] - v[i * per]), top = gain.indexOf(Math.max(...gain)), others = grow.filter((_, i) => i !== a); if (top === a || Math.max(...others) * near > grow[a] * 1.02 || Math.min(...grow) < 1.03 || (d >= 3 && Math.max(...others) < 1.2)) return null;
    const names = grow.map((_, i) => String.fromCharCode(65 + i)), hi = Math.max(...v), pc = (i: number) => `${Math.round((grow[i] - 1) * 100)}%`;
    return { kind: "log" as const, d, cur: "$", v, per, names, a, hi, ask: "Which stretch grew by the biggest percent? Switch the scale to check.", why: `Stretch ${names[a]} grew ${pc(a)}, from ${say(Math.round(v[a * per]), "$")} to ${say(Math.round(v[(a + 1) * per]), "$")}. Stretch ${names[top]} added more dollars but grew only ${pc(top)}. On the percent scale, equal steps up mean equal percent growth, so the steepest part is the fastest.`, words: `A rising line cut into ${n} stretches, ${names.join(", ")}. It goes from ${say(v[0], "$")} to ${say(Math.round(hi), "$")}.`, table: { head: ["Stretch", "Starts at", "Ends at"], rows: names.map((x, i) => [x, say(v[i * per], "$"), say(v[(i + 1) * per], "$")]) } };
  });
}

const MAKE: Record<Kind, (r: Rng, d: number) => Task> = { read, match, fall, same, fix, average, cheat, volume, candle, draw, cause, log };
/** One question. The same kind, difficulty (1 to 5) and seed always make the same one. */
export function make(kind: Kind, d: number, seed: string): Task { const k = clamp(Math.round(Number.isFinite(d) ? d : 1), 1, 5); return MAKE[kind](rng(`sharp:${kind}:${k}:${seed}`), k); }

/** The right answer, for the worked examples and the picture after each answer. */
export function solve(t: Task): Answer {
  switch (t.kind) {
    case "read": return { n: t.over === null ? t.v[t.at] : t.at }; case "fall": return { from: t.from, to: t.to }; case "fix": return { n: t.good[0] }; case "cheat": return { part: t.a }; case "candle": return t.a;
    case "draw": { const b = bestRange(t.others.map((o) => o[o.length - 1])), from = t.past[t.past.length - 1], m = t.next.length; return { path: t.next.map((_, i) => from + ((b.mid - from) * (i + 1)) / m), wide: b.wide }; }
    default: return { n: t.a };
  }
}
export function check(t: Task, a: Answer): boolean {
  if (t.kind === "fall") return "from" in a && Math.abs(Math.min(a.from, a.to) - t.from) <= t.slack && Math.abs(Math.max(a.from, a.to) - t.to) <= t.slack;
  if (t.kind === "cheat") return "part" in a && a.part === t.a; if (t.kind === "candle") return "o" in a && a.o === t.a.o && a.h === t.a.h && a.l === t.a.l && a.c === t.a.c;
  if (t.kind === "draw") return "path" in a && scoreDraw(t, a.path, a.wide).honest >= HONEST;
  if (!("n" in a) || !Number.isFinite(a.n)) return false;
  if (t.kind === "read") return t.over === null ? Math.abs(a.n - t.v[t.at]) <= t.slack + 1e-9 : a.n === t.at; if (t.kind === "fix") return a.n >= t.good[0] && a.n <= t.good[1]; if (t.kind === "average") return Math.abs(a.n - t.a) <= t.slack; return a.n === t.a;
}

/** What the worked example says at each step. The picture changes with it. */
export const LESSON: Record<Kind, [string, string, string]> = {
  read: ["A chart is a map. The bottom says when. The side says how much.", "Find the label at the bottom. Go straight up until you meet the line.", "Now go straight across to the side. The number there is your answer."],
  match: ["Read a line from left to right, like a sentence.", "Ask three things. Where does it start? Which way does it turn? Where does it end?", "Only one of these does what the sentence says."],
  fall: ["A fall runs from a high to a low that comes later.", "Go to each peak. Look right for the lowest point after it.", "The widest gap wins. A small bounce on the way down is still part of the fall."],
  same: ["The same numbers can be a table, bars or a line.", "Take the first number and check it in every choice. Cross out the ones that miss.", "Do the next number. The one left at the end is the match."],
  fix: ["Your eye compares how tall bars are.", "If the side doesn't start at zero, the bottom of every bar is cut off. Small gaps look huge.", "Start at zero and the heights tell the truth."],
  average: ["Line everyone up from lowest to highest pay. The person in the middle is the typical one.", "The average shares all the money out equally. One huge pay pulls it up.", "So the average can be more than most people earn. Check both."],
  cheat: ["Every number in a chart can be true, and the picture can still fool you.", "Check the sides, the labels along the bottom, the sizes, and which bit of time was picked.", "This is the part that misleads."],
  volume: ["Each candle is one day's price. Hollow means it rose. Solid means it fell.", "The bar under it is volume: how many shares changed hands that day.", "Tall bar, busy day. It says how many traded, never what comes next."],
  candle: ["A candle squeezes one day of prices into four numbers.", "Open is the first price and close is the last. High and low are the furthest it went.", "The body joins open and close. Thin lines reach to the high and the low."],
  draw: ["Nobody can see the next step of a coin flip, so one line is never enough.", "Draw a guess, then add a range. The further ahead, the wider it should be.", "Too narrow and the future lands outside. Too wide and it says nothing. Aim for 8 in 10 inside."],
  cause: ["Two things can rise together without one causing the other.", "Look for a third thing behind both. Sort the dots by it.", "If the link vanishes inside each group, the third thing explains it."],
  log: ["Going from $10 to $20 doubles your money. So does going from $100 to $200.", "On an ordinary scale the second one looks ten times bigger.", "On a percent scale both climb the same. The real name is a log scale."],
};

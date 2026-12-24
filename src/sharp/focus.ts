import { rng, type Rng } from "../tracks/kit";
import { clamp, say, spot, sum } from "./sums";

/** Short attention exercises with money in them. They train these tasks. Nobody has shown that they sharpen a brain in general, and the app says so. */
export const GAMES = ["bills", "total", "headline", "gate", "watch", "notice"] as const;
export type Game = (typeof GAMES)[number];
export const TOP = 10;
/** Nothing on screen changes faster than this, in milliseconds. That's under three times a second. */
export const MIN_GAP = 400;
export const INFO: Record<Game, { name: string; line: string; how: string; hue: "sky" | "mint" | "butter" | "rose" | "violet" | "teal" }> = {
  bills: { name: "Changed digit", line: "Two bills. One digit is different.", how: "The second bill has one wrong digit. Find it and tap it.", hue: "sky" },
  total: { name: "Running total", line: "Add the numbers as they pass.", how: "Numbers come one at a time. Keep the total in your head. Minus means money going out.", hue: "mint" },
  headline: { name: "Quiet number", line: "Ignore the loud headline.", how: "A loud headline will shout at you. Remember the small, calm number under it.", hue: "butter" },
  gate: { name: "Real or fake", line: "Tap the real messages. Leave the fakes.", how: "Tap if a bank message looks fine. Leave it alone if it asks for a code, a password, a payment or a link.", hue: "rose" },
  watch: { name: "Rule breaker", line: "Watch the prices. Catch the odd one.", how: "Each price has a rule. Tap the one that breaks its rule, as soon as you see it.", hue: "violet" },
  notice: { name: "Read it once", line: "Read a short notice, then answer.", how: "Read at your own pace. When you go on, the notice is gone and you can't look back.", hue: "teal" },
};
const at = (lv: number) => clamp(Math.round(Number.isFinite(lv) ? lv : 1), 1, TOP);
const mixIn = (r: Rng, right: string, others: string[], n = 4) => { const wrong = r.mix([...new Set(others)].filter((x) => x !== right)).slice(0, n - 1), opts = r.mix([right, ...wrong]); return { opts, a: opts.indexOf(right) }; };

/* ---- Two bills ---- */
export interface Bills { game: "bills"; lv: number; shop: string; rows: { label: string; left: string; right: string }[]; row: number; digit: number }
const ITEMS = ["Rice", "Milk", "Soap", "Bus pass", "Notebook", "Phone plan", "Water", "Bread", "Torch", "Lunch", "Socks", "Stamps"];
export function bills(r: Rng, lv: number): Bills {
  const n = 2 + Math.ceil(at(lv) / 2), len = 2 + Math.ceil(at(lv) / 3), labels = r.mix(ITEMS).slice(0, n), row = r.int(0, n - 1), digit = r.int(0, len - 1);
  const rows = labels.map((label, i) => { const left = Array.from({ length: len }, (_, k) => String(r.int(k ? 0 : 1, 9))).join(""); if (i !== row) return { label, left, right: left }; const was = left[digit], near = at(lv) >= 6 ? ({ "3": "8", "8": "3", "6": "9", "9": "6", "1": "7", "7": "1", "5": "6", "0": "8" } as Record<string, string>)[was] : undefined, now = near && !(digit === 0 && near === "0") ? near : r.of([..."123456789"].filter((x) => x !== was)); return { label, left, right: left.slice(0, digit) + now + left.slice(digit + 1) }; });
  return { game: "bills", lv: at(lv), shop: r.of(["Corner shop", "Market stall", "Station kiosk", "Book shop"]), rows, row, digit };
}

/* ---- Running total ---- */
export interface Total { game: "total"; lv: number; cur: string; nums: number[]; gap: number; a: number }
export function total(r: Rng, lv: number): Total {
  const l = at(lv), n = 3 + Math.ceil(l / 2), top = l <= 2 ? 9 : l <= 5 ? 20 : l <= 8 ? 40 : 60, nums: number[] = []; let t = 0;
  for (let i = 0; i < n; i++) { let v = r.int(1, top); if (l >= 2 && i && r.n() < 0.4 && t - v >= 0) v = -v; if (l >= 9 && r.n() < 0.5) v = Math.trunc(v / 5) * 5 || 5; if (t + v < 0) v = Math.abs(v); if (nums[i - 1] === v) v += v > 0 ? 1 : -1; if (t + v < 0) v = 3; nums.push(v); t += v; }
  return { game: "total", lv: l, cur: r.of(["$", "₹"]), nums, gap: Math.max(MIN_GAP, 2300 - l * 120), a: sum(nums) };
}

/* ---- Loud headline ---- */
export interface Headline { game: "headline"; lv: number; loud: string; quiet: { label: string; value: string }[]; ask: string; opts: string[]; a: number; show: number }
const LOUD = ["EVERYONE IS PANICKING", "BIGGEST DAY EVER", "DON'T MISS THIS", "IS THIS THE END?", "EXPERTS ARE STUNNED", "THIS CHANGES EVERYTHING"];
export function headline(r: Rng, lv: number): Headline {
  const l = at(lv), n = l <= 3 ? 1 : l <= 7 ? 2 : 3, names = r.mix(["Kestrel Labs closed at", "Otter Foods closed at", "Halo Bikes closed at", "Juniper Rail closed at"]).slice(0, n), used = new Set<number>();
  const quiet = names.map((label) => { let v = 0; do v = l <= 2 ? r.int(11, 99) : r.int(101, 989); while (used.has(v)); used.add(v); return { label, value: `$${v}` }; }), pick = r.int(0, n - 1), v = Number(quiet[pick].value.slice(1)), swap = Number([...String(v)].reverse().join("")), near = [v + 1, v - 1, v + 10, v - 10, v + 2, ...(swap > 10 ? [swap] : [])].filter((x) => x > 9);
  return { game: "headline", lv: l, loud: r.of(LOUD), quiet, ask: `${quiet[pick].label} what?`, ...mixIn(r, quiet[pick].value, [...quiet.filter((_, i) => i !== pick).map((q) => q.value), ...near.map((x) => `$${x}`)]), show: Math.max(1800, 5000 + n * 500 - l * 300) };
}

/* ---- Real or fake ---- */
export interface Note { text: string; real: boolean; why: string }
export interface Gate { game: "gate"; lv: number; notes: Note[]; show: number }
const REAL = (r: Rng): Note[] => { const m = `₹${r.int(12, 98) * 10}`, d = r.int(2, 27); return [
  { text: `You spent ${m} at City Books today.`, real: true, why: "It only tells you something. It asks for nothing." }, { text: `Your statement for last month is ready in the app.`, real: true, why: "It sends you to the app you already have. There's no link." }, { text: `Your card payment is due on day ${d} of this month.`, real: true, why: "A plain reminder, with no link and no rush." }, { text: `${m} was added to your account.`, real: true, why: "It only tells you something. It asks for nothing." },
  { text: `Our branch is closed on Sunday. The app still works.`, real: true, why: "Plain news. Nothing to click or send." }, { text: `You changed your daily limit to ${m} in the app.`, real: true, why: "It confirms what you did. If you didn't, you'd open the app yourself." }, { text: `We will never ask for your code. Keep it to yourself.`, real: true, why: "It mentions a code but doesn't ask for it." }, { text: `Your new card was posted today. It takes about ${r.int(3, 6)} days.`, real: true, why: "It asks for nothing." },
]; };
const FAKE = (r: Rng): Note[] => { const m = `₹${r.int(2, 9)},${r.int(100, 999)}`, h = r.int(2, 9); return [
  { text: `Your account closes in ${h} hours. Tap this link to save it.`, real: false, why: "It rushes you and sends a link. Both are warning signs." }, { text: `You won ${m}! Pay a small fee to collect it.`, real: false, why: "You never pay to receive a prize." }, { text: `Send us the code we just texted you.`, real: false, why: "A code is a key. No bank asks for it." }, { text: `We found a problem. Reply with your password.`, real: false, why: "No bank asks for a password." },
  { text: `A refund of ${m} is waiting. Fill in your card number here.`, real: false, why: "A refund never needs your full card number." }, { text: `This is your bank. Move your money to a safe account now.`, real: false, why: "There's no such thing as a safe account. It's a well-known trick." }, { text: `Install this app so our staff can fix your phone.`, real: false, why: "That app would let them control your phone." }, { text: `Your statement is ready. Sign in at this link to keep your card.`, real: false, why: "It starts calmly, then adds a link and a threat." },
]; };
export function gate(r: Rng, lv: number): Gate { const l = at(lv), n = 6 + Math.floor(l / 4), fakes = Math.max(2, Math.round(n * (0.3 + r.n() * 0.15))); return { game: "gate", lv: l, notes: r.mix([...r.mix(FAKE(r)).slice(0, fakes), ...r.mix(REAL(r)).slice(0, n - fakes)]), show: 6200 - l * 320 }; }

/* ---- Rule breaker ---- */
export interface Rule { name: string; say: string; ok: (now: number, was: number) => boolean; v: number[] }
export interface Watch { game: "watch"; lv: number; rules: Rule[]; a: number; /** The step where the rule first breaks. */ when: number; gap: number }
export function watch(r: Rng, lv: number): Watch {
  const l = at(lv), n = 2 + Math.floor(l / 3), steps = 9, a = r.int(0, n - 1), when = r.int(3, 6), names = r.mix(["Kestrel", "Otter", "Halo", "Juniper", "Mosaic", "Tidal"]).slice(0, n);
  const rules = names.map((name, i): Rule => {
    const kind = l <= 2 ? r.int(0, 1) : r.int(0, 2), mid = r.int(3, 8) * 10, bad = i === a, miss = l >= 7 ? r.int(1, 2) : r.int(2, 6), v: number[] = [];
    if (kind === 2) { let p = mid; for (let k = 0; k < steps; k++) { if (k) p += bad && k === when ? -miss : r.int(1, 3); v.push(p); } return { name, say: "Only goes up", ok: (now, was) => now > was, v }; }
    const under = kind === 0; for (let k = 0; k < steps; k++) { let x = bad && k >= when ? miss + r.int(0, 1) : -r.int(1, 8); if (k && v[k - 1] === (under ? mid + x : mid - x)) x += x > 0 ? 1 : x > -8 ? -1 : 1; v.push(under ? mid + x : mid - x); }
    return { name, say: `${under ? "Stays under" : "Stays over"} ${mid}`, ok: (now) => (under ? now < mid : now > mid), v };
  });
  return { game: "watch", lv: l, rules, a, when, gap: Math.max(MIN_GAP, 2300 - l * 120) };
}
/** Which prices have broken their rule by this step. */
export const broken = (w: Watch, step: number) => w.rules.flatMap((x, i) => (x.v.slice(0, step + 1).some((v, k) => !x.ok(v, k ? x.v[k - 1] : x.say === "Only goes up" ? v - 1 : v)) ? [i] : []));

/* ---- Read it once ---- */
export interface Quiz { ask: string; opts: string[]; a: number }
export interface Notice { game: "notice"; lv: number; title: string; lines: string[]; quiz: Quiz[] }
export function notice(r: Rng, lv: number): Notice {
  const l = at(lv), kind = r.int(0, 2), day = r.of(["Monday", "Tuesday", "Thursday", "Friday"]), week = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], fee = r.int(3, 19) * 5, free = r.int(2, 6), late = r.int(2, 9) * 10, hour = r.int(2, 6), rate = r.int(3, 8);
  const cash = (v: number) => mixInCash(r, v), facts: { line: string; q: Quiz }[] =
    kind === 0 ? [
      { line: `From ${day}, each cash withdrawal costs ₹${fee}.`, q: { ask: "How much does one withdrawal cost?", ...cash(fee) } }, { line: `The first ${free} each month are free.`, q: { ask: "How many withdrawals are free each month?", ...count(r, free) } }, { line: `The machine on Hill Street closes at ${hour} pm.`, q: { ask: "When does the Hill Street machine close?", ...mixIn(r, `${hour} pm`, [1, 2, 3, 4, 5, 6, 7].map((x) => `${x} pm`)) } }, { line: `A lost card costs ${say(late * 10, "₹")} to replace.`, q: { ask: "What does a new card cost?", ...cash(late * 10) } },
    ] : kind === 1 ? [
      { line: `Pay your phone bill by ${day}.`, q: { ask: "Which day is the bill due?", ...mixIn(r, day, week) } }, { line: `After that, a late fee of ₹${late} is added.`, q: { ask: "How much is the late fee?", ...cash(late) } }, { line: `Paying in the app takes ₹${fee} off the bill.`, q: { ask: "How much do you save by paying in the app?", ...cash(fee) } }, { line: `You can split the bill into ${free} parts.`, q: { ask: "How many parts can you split the bill into?", ...count(r, free) } },
    ] : [
      { line: `This savings account pays ${rate}% a year.`, q: { ask: "What does the account pay each year?", ...mixIn(r, `${rate}%`, [2, 3, 4, 5, 6, 7, 8, 9].map((x) => `${x}%`)) } }, { line: `You need at least ${say(late * 100, "₹")} in it.`, q: { ask: "What is the least you need to keep in it?", ...cash(late * 100) } }, { line: `You can take money out ${free} times a year.`, q: { ask: "How many times a year can you take money out?", ...count(r, free) } }, { line: `Going under the limit costs ₹${fee}.`, q: { ask: "What does going under the limit cost?", ...cash(fee) } },
    ];
  const n = l <= 3 ? 2 : l <= 6 ? 3 : 4, used = facts.slice(0, n); return { game: "notice", lv: l, title: ["Harbour Bank notice", "Phone bill notice", "Savings account notice"][kind], lines: used.map((f) => f.line), quiz: r.mix(used).slice(0, 2).map((f) => f.q) };
}
const mixInCash = (r: Rng, v: number) => { const s = v >= 1000 ? 500 : v >= 100 ? 50 : 5; return mixIn(r, say(v, "₹"), [v + s, v - s, v + 2 * s, v * 2, v * 10].filter((x) => x > 0).map((x) => say(x, "₹"))); };
const count = (r: Rng, v: number) => mixIn(r, String(v), [1, 2, 3, 4, 5, 6, 7, 8].map(String));

export type Round = Bills | Total | Headline | Gate | Watch | Notice;
const MAKE: Record<Game, (r: Rng, lv: number) => Round> = { bills, total, headline, gate, watch, notice };
export const round = (g: Game, lv: number, seed: string): Round => MAKE[g](rng(`focus:${g}:${at(lv)}:${seed}`), lv);

/* ---- Getting harder and easier ---- */
export interface Ease { lv: number; run: number; /** Reaction times in milliseconds, newest last. */ ms: number[]; n: number; right: number }
export const START: Ease = { lv: 1, run: 0, ms: [], n: 0, right: 0 };
/** Two good rounds in a row make it harder. One bad round makes it easier. */
export function adapt(e: Ease | undefined, ok: boolean, ms: number[] = []): Ease {
  const s = { ...START, ...e }, run = ok ? s.run + 1 : 0, up = run >= 2, times = ms.filter((x) => Number.isFinite(x) && x >= 150 && x < 60_000).map(Math.round);
  return { lv: at(s.lv + (!ok ? -1 : up ? 1 : 0)), run: up ? 0 : run, ms: [...(Array.isArray(s.ms) ? s.ms : []), ...times].slice(-30), n: s.n + 1, right: s.right + (ok ? 1 : 0) };
}
/** The usual time, and the range that half of the answers fall in. Nothing until there are six. */
export function speed(ms: number[]): { mid: number; lo: number; hi: number; n: number } | null { const x = (Array.isArray(ms) ? ms : []).filter(Number.isFinite); return x.length < 6 ? null : { mid: spot(x, 0.5), lo: spot(x, 0.25), hi: spot(x, 0.75), n: x.length }; }
export const secs = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
/** How a go or no-go round went. A miss is a real message left alone. A slip is a fake that got tapped. */
export function gateScore(g: Gate, taps: (number | null)[]) { let hits = 0, slips = 0, misses = 0; g.notes.forEach((x, i) => { const hit = typeof taps[i] === "number"; if (x.real) hit ? hits++ : misses++; else if (hit) slips++; }); return { hits, slips, misses, ok: slips === 0 && misses <= 1 }; }

/** Four games for today, the same all day. */
export const dailyGames = (day: string): Game[] => rng(`focus:day:${day}`).mix(GAMES).slice(0, 4);
/** Two rounds of each game come to about three minutes. */
export const DAILY_ROUNDS = 2;

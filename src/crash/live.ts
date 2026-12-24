import { create } from "zustand";
import { buzz, play } from "../lib/juice";
import { useGame } from "../store";
import { useHero } from "../hero/store";
import { cleanLook, type HeroLook } from "../hero/types";
import { madeUp, useClash } from "../clash/store";
import { Wire, type Note } from "../clash/wire";
import { cleanText } from "../squad/protocol";
import { CALM, LATEST, LOT, PURSE, SEATS, TICK_MS, bellAt, openMarket, packHabit, readFlow, readHabit, rebuild, settle, step, strangers, trade, type Flow, type Habit, type Market } from "./market";
import { learn, readRound, shadowRun, type Deal } from "./shadow";
import { EVERY, book, meet, sunday, useCrash } from "./store";

export interface Mate { id: string; name: string; look: HeroLook; at: number; busy: boolean; habit?: Habit; end?: number; }
export interface Finish { end: number; shadow: number; crowd: number; deals: Deal[]; shadowDeals: Deal[]; before: Habit; after: Habit; first: boolean; xp: number; cheddar: number; }
interface Night { phase: "home" | "room" | "play" | "done"; live: boolean; word: string; open: number; mates: Record<string, Mate>; market: Market | null; tick: number; cash: number; shares: number; deals: Deal[]; /** When play starts, for the countdown. */ at: number; finish: Finish | null; lost: boolean; }
const blank = { phase: "home" as const, live: false, word: "", open: 0, mates: {}, market: null, tick: 0, cash: PURSE, shares: 0, deals: [], at: 0, finish: null, lost: false };
export const useNight = create<Night>()(() => ({ ...blank }));
const get = useNight.getState, set = useNight.setState;

let wire: Wire | null = null, topic = "", clock = 0, beat = 0, watch = 0, runner = "", bell = 0, flows: Flow[] = [], habits: Habit[] = [], heard = 0, quiet = new Set<string>(), asked = 0, slot = 0;
let owed = 0; /** What each person did since the last tick. */ const orders = new Map<string, number>();
const now = () => Date.now(), me = () => wire?.me ?? "me", worth = () => { const s = get(); return s.cash + s.shares * (s.market?.ticks.at(-1)?.price ?? 0); };
export const myWorth = worth;
export const alive = (s = get()) => Object.values(s.mates).filter((m) => now() - m.at < 14_000);
/** Whoever has the lowest key keeps time. If they vanish, the next one carries on from the same tick. */
const lead = () => [me(), ...alive().map((m) => m.id)].filter((id) => !quiet.has(id)).sort()[0];
const isSunday = () => get().word.startsWith("sunday-");
const send = (b: unknown) => { void wire?.say(topic, b); };

/* ---- a round ---- */
function crowdFor(n: number, seed: number): Habit[] {
  const known = get().live ? alive().flatMap((m) => (m.habit ? [m.habit] : [])) : [], met = useCrash.getState().met.map((x) => readHabit(x)!), seats = Math.max(0, SEATS - n), real = [...known, ...met].slice(0, Math.min(12, seats));
  return [...real, ...strangers(seed, seats - real.length)];
}
function begin(seed: number, people: number, h: Habit[], by: string) {
  habits = h; flows = []; runner = by; orders.clear(); owed = 0; heard = now() + 3000; clearInterval(clock);
  set((s) => ({ phase: "play", market: openMarket(seed, people, h), tick: 0, cash: PURSE, shares: 0, deals: [], at: now() + 3000, finish: null, lost: false, mates: Object.fromEntries(Object.entries(s.mates).map(([k, m]) => [k, { ...m, end: undefined }])) }));
  play("count"); setTimeout(() => get().phase === "play" && play("count"), 1000); setTimeout(() => get().phase === "play" && play("count"), 2000); setTimeout(() => get().phase === "play" && play("bell"), 3000);
  if (by === me()) keepTime(3000);
}
const fresh = () => crypto.getRandomValues(new Uint32Array(1))[0] >>> 1;
function launch() { const seed = fresh(), n = 1 + (get().live ? alive().length : 0), h = crowdFor(n, seed); bell = bellAt(Math.random()); if (get().live) send({ t: "s", seed, n, h: h.map(packHabit) }); begin(seed, n, h, me()); }
function keepTime(wait: number) { clearInterval(clock); const go = () => { if (get().phase !== "play") return clearInterval(clock); tickNow(); }; setTimeout(() => { if (get().phase !== "play" || runner !== me()) return; go(); clock = +setInterval(go, TICK_MS); }, wait); }
function tickNow() {
  const s = get(); if (!s.market || (!s.live && document.hidden)) return; if (owed) { orders.set(me(), owed); owed = 0; } const f = { ...CALM }; for (const v of orders.values()) if (v > 0) { f.b += v; f.nb++; } else if (v < 0) { f.s -= v; f.ns++; } orders.clear(); f.b = Math.round(f.b); f.s = Math.round(f.s);
  apply(f); const m = get().market!, end = m.ticks.length > bell; if (s.live) send({ t: "k", k: flows.length, f: flows.slice(-4).map((x) => [x.b, x.s, x.nb, x.ns]), p: m.ticks.at(-1)!.price, ...(end ? { e: 1 } : {}) }); if (end) ring();
}
function apply(f: Flow) {
  const { market: m, shares } = get(); if (!m) return; flows.push(f); const was = m.ticks.at(-1)!.price, t = step(m, f), d = (t.price - was) / was; heard = now(); set({ market: m, tick: m.ticks.length });
  if (shares > 0 && d < -0.05) buzz(d < -0.09 ? "thunder" : "fall"); else if (shares > 0 && d > 0.05) buzz("rise");
}
/** Buys or sells at the price on screen. It reaches everyone else's market in the next tick. */
export function deal(way: "buy" | "sell" | "out"): boolean {
  const s = get(), p = s.market?.ticks.at(-1)?.price; if (s.phase !== "play" || !p || now() < s.at) return false; const held = s.shares * p, v = way === "buy" ? Math.min(LOT, s.cash) : -Math.min(way === "out" ? held : LOT, held);
  if (Math.abs(v) < 1) { play("off"); return false; } owed += v; const all = v < 0 && held + v < 1; if (s.live && runner !== me()) post();
  const next = trade(s, v, p); set({ cash: next.cash, shares: all ? 0 : next.shares, deals: [...s.deals, { k: s.market!.ticks.length - 1, v, p }] }); play(v > 0 ? "buy" : "sell"); return true;
}
let posting = 0; const post = () => { if (posting) return; posting = +setTimeout(() => { posting = 0; if (owed) { send({ t: "o", v: Math.round(owed) }); owed = 0; } }, 250); };

function ring() {
  clearInterval(clock); const s = get(), m = s.market; if (!m || s.phase !== "play") return; const c = useCrash.getState(), end = settle(s), sh = shadowRun(m, c.habit), after = s.deals.length ? learn(c.habit, c.rounds, readRound(m.ticks, s.deals)) : c.habit, ends = m.crowd.map(settle), crowd = Math.round(ends.reduce((a, b) => a + b, 0) / Math.max(1, ends.length));
  const place = 1 + ends.filter((x) => x > end).length, paid = book({ at: now(), end, shadow: sh.end, place, of: ends.length + 1, people: m.people }, after); if (s.live) send({ t: "f", w: end });
  set({ phase: "done", finish: { end, shadow: sh.end, crowd, deals: s.deals, shadowDeals: sh.deals, before: c.habit, after, first: c.rounds === 0, ...paid } }); play("bell");
}

/* ---- rooms ---- */
export const cleanWord = (s: string) => s.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 16);
async function topicOf(word: string) { const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`capestreet-crash-1:${word}`))); return `cn${Array.from(h.slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("")}`; }
const hello = () => { const c = useCrash.getState(), clash = useClash.getState(); let name = clash.name; if (!name) { name = madeUp(); useClash.setState({ name }); } send({ t: "h", name: isSunday() ? name : useHero.getState().name || name, look: useHero.getState().look, ...(c.lend && c.rounds > 1 ? { s: packHabit(c.habit) } : {}), b: get().phase === "play" ? 1 : 0 }); };
export async function enter(word: string) {
  if (useGame.getState().kid) return; leave(); topic = await topicOf(word); wire = new Wire((open) => set({ open })); wire.start(); wire.on(topic, hear); quiet = new Set(); slot = Math.floor(now() / EVERY); set({ ...blank, phase: "room", live: true, word }); play("open");
  let n = 0; beat = +setInterval(() => { const big = alive().length > 12; if (n++ % (big ? 4 : 2) === 0) hello(); set({ mates: Object.fromEntries(alive().map((m) => [m.id, m])) }); if (isSunday()) onTheClock(); }, 1500); setTimeout(hello, 700); watch = +setInterval(mind, 500);
}
/** On Sunday nights a round starts every three minutes by the clock, so nobody has to press anything. */
function onTheClock() { const at = Math.floor(now() / EVERY); if (at === slot) return; slot = at; const s = get(); if (s.phase !== "play" && lead() === me() && sunday(now()).on) launch(); }
export const nextRound = (t = now()) => (Math.floor(t / EVERY) + 1) * EVERY;
/** Notices when the timekeeper has gone, and takes over or finds out what was missed. */
function mind() {
  const s = get(); if (s.phase !== "play" || !s.live || runner === me() || now() < s.at) return; const silent = now() - heard;
  if (silent > 2600 && now() - asked > 1500) { asked = now(); send({ t: "?" }); }
  if (silent > 4200) { quiet.add(runner); runner = lead(); heard = now() - 1500; if (runner === me()) { bell = Math.max(s.market!.ticks.length + 6, bellAt(Math.random())); keepTime(0); } }
}
/** Starts a round for the whole room. Anyone may ask, and the timekeeper does it. */
export function startRoom() { if (!get().live) return alone(); if (lead() === me()) launch(); else { send({ t: "go" }); const was = get().phase; setTimeout(() => { if (get().phase === was && was !== "play") { quiet.add(lead()); if (lead() === me()) launch(); } }, 2500); } }
export function alone() { leave(); set({ live: false, word: "" }); launch(); }
export function leave() { clearInterval(clock); clearInterval(beat); clearInterval(watch); clearTimeout(posting); posting = 0; wire?.stop(); wire = null; runner = ""; orders.clear(); owed = 0; set({ ...blank }); }
export function again() { const s = get(); if (s.live) set({ phase: "room", finish: null, market: null }); else alone(); }

const num = (v: unknown, lo: number, hi: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : null);
const readHabits = (v: unknown) => { if (!Array.isArray(v) || v.length > SEATS) return null; const h = v.map(readHabit); return h.some((x) => !x) ? null : (h as Habit[]); };
/** Everything another player's phone sends comes through here. Numbers are capped and anything odd is dropped. */
export function hear({ from, body }: Pick<Note, "from" | "body">) {
  const b = body as Record<string, unknown> | null, s = get(); if (!b || typeof b !== "object" || Array.isArray(b) || !s.live) return; const mate = s.mates[from];
  switch (b.t) {
    case "h": { if (!mate && Object.keys(s.mates).length >= 80) return; const habit = readHabit(b.s) ?? undefined; if (habit && !mate?.habit) meet(habit); let look: HeroLook; try { look = cleanLook(b.look); } catch { return; } quiet.delete(from); set({ mates: { ...s.mates, [from]: { ...mate, id: from, name: cleanText(b.name, 24) || "New hero", look, at: now(), busy: b.b === 1, ...(habit ? { habit } : {}) } } }); if (!mate) { hello(); if (s.phase === "room") play("pop"); } return; }
    case "go": if (s.phase !== "play" && lead() === me()) launch(); return;
    case "s": { const seed = num(b.seed, 0, 2 ** 31), n = num(b.n, 1, 80), h = readHabits(b.h); if (seed === null || n === null || !h || s.phase === "play") return; begin(seed, n, h, from); return; }
    case "o": { const v = num(b.v, -20_000, 20_000); if (v && runner === me() && s.phase === "play" && orders.size < 90) orders.set(from, Math.min(20_000, Math.max(-20_000, (orders.get(from) ?? 0) + v))); return; }
    case "k": {
      // Somebody who walks in halfway, or missed the start, asks for the story so far and joins from there.
      if (s.phase === "room") { if (now() - asked > 1500) { asked = now(); send({ t: "?" }); } return; }
      if (s.phase !== "play" || !s.market) return;
      // Two people can end up keeping time after a bad connection. Whoever is behind gives way.
      if (runner === me()) { if ((num(b.k, 1, 999) ?? 0) <= flows.length) return; clearInterval(clock); runner = from; heard = now(); asked = now(); send({ t: "?" }); return; }
      if (from !== runner) { if (now() - heard < 2500) return; runner = from; } const k = num(b.k, 1, LATEST + 60), list = Array.isArray(b.f) ? b.f.slice(-4).map((x) => readFlow(x, 80)) : []; if (!k || !list.length || list.some((x) => !x)) return;
      const miss = k - flows.length; if (miss <= 0) return; if (miss > list.length) { if (now() - asked > 1500) { asked = now(); send({ t: "?" }); } return; } for (const f of list.slice(-miss)) apply(f!);
      // If our price and theirs ever differ, something was lost on the way. Ask for all of it again.
      if (typeof b.p === "number" && Math.abs(b.p - get().market!.ticks.at(-1)!.price) > 0.05) { asked = now(); send({ t: "?" }); } if (b.e === 1) ring(); return;
    }
    case "?": { if (s.phase === "play" && s.market && runner === me()) send({ t: "all", seed: s.market.seed, n: s.market.people, h: habits.map(packHabit), f: flows.flatMap((x) => [x.b, x.s, x.nb, x.ns]) }); return; }
    case "all": {
      const seed = num(b.seed, 0, 2 ** 31), n = num(b.n, 1, 80), h = readHabits(b.h), raw = b.f; if (seed === null || n === null || !h || !Array.isArray(raw) || raw.length % 4 || raw.length > (LATEST + 60) * 4 || (s.phase === "play" && from !== runner) || (s.phase !== "play" && s.phase !== "room")) return; const all: Flow[] = []; for (let i = 0; i < raw.length; i += 4) { const f = readFlow(raw.slice(i, i + 4), 80); if (!f) return; all.push(f); } if (s.phase === "room") { begin(seed, n, h, from); set({ at: now() }); } else if (all.length < flows.length || seed !== s.market!.seed) return;
      habits = h; flows = all; heard = now(); const m = rebuild(seed, n, h, all); set({ market: m, tick: m.ticks.length }); return;
    }
    case "f": { const w = num(b.w, 0, 200_000); if (w !== null && mate) set({ mates: { ...s.mates, [from]: { ...mate, end: w, busy: false } } }); return; }
  }
}

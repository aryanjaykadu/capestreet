import { create } from "zustand";
import { cleanLook, randomLook, type HeroLook } from "../hero/types";
import { useHero } from "../hero/store";
import { useGame } from "../store";
import { play } from "../lib/juice";
import { rng } from "../tracks/kit";
import { EDITION, FASTEST, ROUNDS, ROUND_MS, cardsFor, score, type Card } from "./round";
import { settle, useClash, type Settled } from "./store";
import { Wire, type Note } from "./wire";

export type Phase = "home" | "search" | "versus" | "play" | "done";
export interface Foe { id: string; name: string; look: HeroLook; points: number; games: number; bot: boolean; }
export interface Shot { pick: number; ms: number; bold: boolean; ok: boolean; pts: number; }
interface Match { phase: Phase; foe: Foe | null; id: string; cards: Card[]; n: number; at: number; mine: Shot[]; theirs: Shot[]; show: boolean; since: number; online: number; links: number; result: Settled | null; left: boolean; bold: boolean; quip: { me?: [number, number]; them?: [number, number] }; }
export const QUIPS = ["Nice one!", "So close!", "Too quick!", "Wait, what?", "Lucky.", "Good game"];
const blank = (): Match => ({ phase: "home", foe: null, id: "", cards: [], n: 0, at: 0, mine: [], theirs: [], show: false, since: 0, online: 0, links: 0, result: null, left: false, bold: false, quip: {} });
export const useMatch = create<Match>(blank);
const get = useMatch.getState, set = useMatch.setState, LOBBY = "capeclash1:lobby", room = (id: string) => `capeclash1:${id}`;
const half = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(36).padStart(2, "0")).join("");
/** A bold miss can cost points, but nobody drops below zero. */
export const total = (s: Shot[]) => Math.max(0, s.reduce((n, x) => n + x.pts, 0));

let wire: Wire | null = null, timers: ReturnType<typeof setTimeout>[] = [], beat: ReturnType<typeof setInterval> | undefined, busy: { id: string; m: string; a: string; until: number; foe: Foe } | null = null;
const seen = new Map<string, number>(), later = (f: () => void, ms: number) => { timers.push(setTimeout(f, ms)); }, hush = () => { timers.forEach(clearTimeout); timers = []; };
const card = () => { const c = useClash.getState(); return { v: EDITION, p: c.points, g: c.games, n: c.name, l: useHero.getState().look }; };
type Obj = Record<string, unknown>;
/** Reads another player's card. Anything odd is dropped, and names are only ever made of our own words. */
export function readFoe(o: Obj, id: string): Foe | null { if (o.v !== EDITION || typeof o.p !== "number" || !Number.isFinite(o.p) || typeof o.n !== "string") return null; const name = o.n.match(/^[A-Z][a-z]{2,9} [A-Z][a-z]{2,9} \d{2}$/)?.[0]; return name ? { id, name, look: cleanLook(o.l), points: Math.max(100, Math.min(3000, Math.round(o.p))), games: typeof o.g === "number" ? Math.max(0, Math.min(1e5, Math.round(o.g))) : 0, bot: false } : null; }
/** How far apart two ranks may be. It widens the longer someone waits. */
export const reach = (sec: number) => Math.min(1200, 150 + 35 * Math.max(0, sec));

export function search() {
  hush(); busy = null; seen.clear(); set({ ...blank(), phase: "search", since: Date.now() }); if (useGame.getState().kid) return practice();
  wire ??= new Wire((links) => set({ links })); if (!wire.me) wire.start(); wire.on(LOBBY, lobby);
  const call = () => { if (get().phase !== "search") return; for (const [k, t] of seen) if (Date.now() - t > 12_000) seen.delete(k); set({ online: seen.size }); if (!busy || Date.now() > busy.until) { busy = null; void wire?.say(LOBBY, { t: "seek", w: Math.round((Date.now() - get().since) / 1000), ...card() }); } };
  clearInterval(beat); beat = setInterval(call, 2000); later(call, 900);
}
function lobby({ from, body }: Note) {
  const o = body as Obj, s = get(); if (!o || typeof o !== "object") return; if (o.t === "seek") { seen.set(from, Date.now()); if (s.phase === "search") set({ online: seen.size }); } if (s.phase !== "search" || !wire) return; const now = Date.now(); if (busy && now > busy.until) busy = null;
  if (o.t === "seek") { const f = readFoe(o, from); if (!f || busy || wire.me > from) return; const wait = Math.max((now - s.since) / 1000, typeof o.w === "number" ? o.w : 0); if (Math.abs(f.points - useClash.getState().points) > reach(wait)) return; busy = { id: from, m: half(), a: half(), until: now + 3500, foe: f }; void wire.say(LOBBY, { t: "offer", to: from, m: busy.m, a: busy.a, ...card() }); return; }
  if (o.to !== wire.me || typeof o.m !== "string" || !/^[0-9a-z]{12,20}$/.test(o.m)) return;
  if (o.t === "offer" && typeof o.a === "string" && o.a.length < 24) { const f = readFoe(o, from); if (!f || (busy && busy.id !== from)) return; const b = half(); busy = { id: from, m: o.m, a: `${o.a}${b}`, until: now + 3500, foe: f }; void wire.say(LOBBY, { t: "take", to: from, m: o.m, b, ...card() }); }
  else if (o.t === "take" && busy?.id === from && busy.m === o.m && typeof o.b === "string" && o.b.length < 24) { const { foe, m, a } = busy; void wire.say(LOBBY, { t: "go", to: from, m }); begin(foe, m, `${a}${o.b}`); }
  else if (o.t === "go" && busy?.id === from && busy.m === o.m) begin(busy.foe, busy.m, busy.a);
}
/** Always there to play, always labelled as a bot. */
export function practice() { const p = useClash.getState().points, b = Math.round(p + (Math.random() - 0.5) * 120); clearInterval(beat); wire?.off(LOBBY); begin({ id: "bot", name: "Practice bot", look: randomLook(), points: b, games: 0, bot: true }, half(), half()); }

function begin(foe: Foe, id: string, seed: string) {
  hush(); clearInterval(beat); busy = null; wire?.off(LOBBY); if (!foe.bot) wire?.on(room(id), inRoom);
  useClash.setState({ live: { them: foe.points, bot: foe.bot, who: foe.name } }); set({ ...blank(), phase: "versus", foe, id, cards: cardsFor(seed), links: get().links }); later(() => play("foe"), 260); later(() => { set({ phase: "play" }); round(0); }, 2700);
}
function round(n: number) {
  hush(); set({ n, at: performance.now(), show: false }); play("flip"); const s = get();
  later(() => { if (!get().mine[n]) shoot(-1); }, ROUND_MS);
  if (s.foe?.bot) { const { pick, ms, bold } = botShot(s.cards[n], n, s.foe.points, `${s.id}:${n}`); later(() => foeShots([...get().theirs.map((x) => [x.pick, x.ms, x.bold] as const), [pick, ms, bold]]), ms); }
  else later(() => { if (get().theirs[n]) return; const quietBefore = n > 0 && get().theirs[n - 1]?.pick === -1; if (quietBefore) return finish(true); foeShots([...get().theirs.map((x) => [x.pick, x.ms, x.bold] as const), [-1, ROUND_MS, false]]); }, ROUND_MS + 3500);
}
/** The bot misses and hesitates about as often as a person of that rank. */
export function botShot(c: Card, n: number, points: number, seed: string): { pick: number; ms: number; bold: boolean } { const r = rng(`bot:${seed}`), know = Math.max(0.42, Math.min(0.93, 0.5 + (points - 800) / 2000 - (c.kind === "sum" ? 0.08 : 0))), right = r.n() < know, ms = Math.max(1400, Math.min(ROUND_MS - 400, 6400 - (points - 800) * 2.4 + (r.n() - 0.4) * 4200)); return { pick: right ? c.a : (c.a + 1 + r.int(0, c.opts.length - 2)) % c.opts.length, ms: Math.round(ms), bold: n === 4 && r.n() < 0.25 }; }
const judge = (i: number, pick: number, ms: number, bold: boolean): Shot => { const c = get().cards[i], ok = pick === c.a; return { pick, ms, bold, ok, pts: pick === -1 && !bold ? 0 : score(i, ok, ms, bold) }; };

export function shoot(pick: number) {
  const s = get(), i = s.n; if (s.phase !== "play" || s.show || s.mine[i]) return; const ms = Math.min(ROUND_MS, Math.max(FASTEST, Math.round(performance.now() - s.at))), used = s.mine.some((x) => x.bold), shot = judge(i, pick, ms, s.bold && !used); set({ mine: [...s.mine, shot], bold: false });
  if (shot.ok) { let run = 0; for (const x of [...get().mine].reverse()) { if (!x.ok) break; run++; } play(shot.bold ? "pow" : "right", Math.min(6, Math.max(0, run - 1))); } else play("wrong"); if (!s.foe?.bot) void wire?.say(room(s.id), { t: "a", s: get().mine.map((x) => [x.pick, x.ms, x.bold ? 1 : 0]) }); both();
}
export const goBold = () => { const s = get(); if (!s.mine.some((x) => x.bold) && !s.mine[s.n]) { set({ bold: !s.bold }); play(s.bold ? "off" : "charge"); } };
/** Their points are worked out here from what they tapped, so nobody can simply send a big score. */
function foeShots(raw: readonly (readonly [number, number, boolean])[]) { const s = get(); if (raw.length <= s.theirs.length || raw.length > s.n + 2 || raw.length > ROUNDS) return; let bold = false; const theirs = raw.map(([k, ms, b], i) => { const use = b && !bold; bold ||= b; return i < s.theirs.length ? s.theirs[i] : judge(i, k, ms, use); }); set({ theirs }); if (!s.show && theirs.length > s.n && !s.mine[s.n]) play("tap"); both(); }
function both() { const s = get(); if (s.phase !== "play" || s.show || !s.mine[s.n] || !s.theirs[s.n]) return; const n = s.n; hush(); set({ show: true }); later(() => (n + 1 < ROUNDS ? round(n + 1) : finish(false)), 2100); }
function inRoom({ from, body }: Note) {
  const s = get(), o = body as Obj; if (from !== s.foe?.id || !o) return;
  if (o.t === "a" && Array.isArray(o.s)) foeShots(o.s.slice(0, ROUNDS).map((x) => { const [k, ms, b] = Array.isArray(x) ? x : []; return [typeof k === "number" && k >= -1 && k < 4 ? Math.round(k) : -1, typeof ms === "number" ? Math.max(FASTEST, Math.min(ROUND_MS, ms)) : ROUND_MS, b === 1] as const; }));
  else if (o.t === "q" && typeof o.e === "number" && QUIPS[o.e]) { set({ quip: { ...s.quip, them: [o.e, Date.now()] } }); play("got"); } else if (o.t === "bye" && s.phase !== "done") finish(true);
}
let lastQuip = 0;
export function quip(e: number) { const s = get(); if (Date.now() - lastQuip < 1800) return; lastQuip = Date.now(); set({ quip: { ...s.quip, me: [e, Date.now()] } }); play("pop"); if (!s.foe?.bot) void wire?.say(room(s.id), { t: "q", e }); else if (Math.random() < 0.6) later(() => set({ quip: { ...get().quip, them: [Math.floor(Math.random() * QUIPS.length), Date.now()] } }), 900); }
function finish(left: boolean) {
  const s = get(); if (s.phase === "done" || !s.foe) return; hush(); const mine = total(s.mine), theirs = total(s.theirs), out = left ? "win" : mine > theirs ? "win" : mine < theirs ? "lose" : "draw", result = settle({ out, who: s.foe.name, look: s.foe.look, them: s.foe.points, bot: s.foe.bot, mine, theirs });
  set({ phase: "done", left, result }); play(out === "win" ? "win" : out === "draw" ? "time" : "heart"); const g = useGame.getState(), known = s.cards.flatMap((c, i) => (c.skill && c.skill in g.mem && s.mine[i] ? [{ key: c.skill, right: s.mine[i].ok, sure: undefined }] : [])); if (known.length) g.study(known);
  const id = s.id; setTimeout(() => wire?.off(room(id)), 4000);
}
/** Closing the page or pressing leave. In the middle of a match that's a loss, and the other player is told. */
export function leave() { const s = get(); hush(); clearInterval(beat); if ((s.phase === "versus" || s.phase === "play") && s.foe) { if (!s.foe.bot) void wire?.say(room(s.id), { t: "bye" }); settle({ out: "lose", who: s.foe.name, look: s.foe.look, them: s.foe.points, bot: s.foe.bot, mine: total(s.mine), theirs: total(s.theirs) }); } const w = wire; wire = null; setTimeout(() => w?.stop(), 600); set(blank()); }

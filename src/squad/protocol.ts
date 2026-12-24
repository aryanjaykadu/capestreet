/** The rules of the wire. Everything a friend's browser sends goes through here before the app sees it. */
import { cleanLook, type HeroLook } from "../hero/types";
import { LESSONS } from "../data/course";
import { readDay, type DayStat } from "../board/score";
import { readGift, type Gift } from "../board/gift";

export const LIMITS = { text: 600, name: 24, title: 60, line: 120, requests: 20, friends: 40, history: 200, room: 12 };
export const EMOJI = ["👍", "😂", "🔥", "🚀", "💎", "😮"] as const;
export type Emoji = (typeof EMOJI)[number];
export const MOODS = ["happy", "smug", "think", "shock", "idle"] as const;
export type Mood = (typeof MOODS)[number];
export const MOOD_LINE: Record<Mood, string> = { happy: "Nice one!", smug: "Told you so.", think: "Hmm, let me think.", shock: "Wait, what?", idle: "Hey there." };

/* ---- friend codes ---- */
const ABC = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // 32 letters with no 0/O or 1/I to mix up
export function makeCode(bytes = crypto.getRandomValues(new Uint8Array(8))) {
  const s = Array.from(bytes, (b) => ABC[b & 31]).join("");
  return `CAPE-${s.slice(0, 4)}-${s.slice(4, 8)}`;
}
/** Accepts what people really paste: lower case, no dashes, or the whole invite link. */
export function readCode(input: string): string | null {
  const raw = input.match(/[?&#]add=([^&#\s]+)/i)?.[1] ?? input;
  const s = raw.toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/^CAPE(?=.{8}$)/, "");
  return s.length === 8 && [...s].every((c) => ABC.includes(c)) ? `CAPE-${s.slice(0, 4)}-${s.slice(4)}` : null;
}
export const makeId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => ABC[b & 31]).join("");
export const makeSecret = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => ABC[b & 31]).join("");
export const readWord = (s: string) => { const w = s.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 20); return w.length >= 4 ? w : null; };

/* ---- shapes ---- */
export interface Profile { code: string; name: string; look: HeroLook; level: number; xp: number; streak: number; /** Today's and this week's XP. Older versions of the app neither send nor mind it. */ day?: DayStat; }
export interface ShareCard { type: "trade" | "badge" | "level"; title: string; line: string; tone: "up" | "down" | "none"; }
export interface WireMsg { id: string; kind: "text" | "sticker" | "card"; text: string; mood?: Mood; card?: ShareCard; at: number; }
export interface Chat extends WireMsg { mine: boolean; delivered: boolean; reacts: { me?: Emoji; them?: Emoji }; }
export type Wire =
  | { t: "hello"; card: Profile } | { t: "msg"; m: WireMsg } | { t: "ack"; ids: string[] } | { t: "react"; id: string; emoji: Emoji | "" } | { t: "typing"; on: boolean } | { t: "bye" }
  | { t: "duel"; op: "invite"; id: string; seed: string; pool: number } | { t: "duel"; op: "accept" | "decline" | "quit"; id: string }
  | { t: "duel"; op: "progress"; id: string; marks: (0 | 1)[]; score: number }
  | { t: "gift"; g: Gift }
  | { t: "req"; card: Profile; /** Shows that the owner of this code already said yes. */ proof?: string } | { t: "ok"; card: Profile; secret: string } | { t: "no" }
  | { t: "say"; id: string; text: string } | { t: "emote"; emoji: Emoji };

/* ---- reading ---- */
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : null);
export const cleanText = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").trim().slice(0, max) : "");
const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9A-Z]{8,40}$/.test(v);
const int = (v: unknown, lo: number, hi: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : lo);

/** Keeps only known hero settings, so a friend can't smuggle anything into the drawing. */
export const readLook = (v: unknown): HeroLook => cleanLook(v);
export function readProfile(v: unknown): Profile | null {
  const o = obj(v), code = o && typeof o.code === "string" ? readCode(o.code) : null;
  if (!o || !code) return null;
  const xp = int(o.xp, 0, 1e7), day = readDay(o.day, xp);
  return { code, name: cleanText(o.name, LIMITS.name) || "New hero", look: readLook(o.look), level: int(o.level, 1, 999), xp, streak: int(o.streak, 0, 9999), ...(day ? { day } : {}) };
}
function readCard(v: unknown): ShareCard | null {
  const o = obj(v); if (!o || !["trade", "badge", "level"].includes(o.type as string)) return null;
  const title = cleanText(o.title, LIMITS.title); if (!title) return null;
  return { type: o.type as ShareCard["type"], title, line: cleanText(o.line, LIMITS.line), tone: o.tone === "up" || o.tone === "down" ? o.tone : "none" };
}
export function readMsg(v: unknown, now = Date.now()): WireMsg | null {
  const o = obj(v); if (!o || !isId(o.id)) return null;
  const base = { id: o.id, at: int(o.at, now - 90 * 86_400_000, now) };
  if (o.kind === "text") { const text = cleanText(o.text, LIMITS.text); return text ? { ...base, kind: "text", text } : null; }
  if (o.kind === "sticker" && MOODS.includes(o.mood as Mood)) return { ...base, kind: "sticker", text: "", mood: o.mood as Mood };
  if (o.kind === "card") { const card = readCard(o.card); return card && { ...base, kind: "card", text: "", card }; }
  return null;
}
const isEmoji = (v: unknown): v is Emoji => EMOJI.includes(v as Emoji);
export function readWire(v: unknown): Wire | null {
  const o = obj(v); if (!o) return null;
  switch (o.t) {
    case "hello": { const card = readProfile(o.card); return card && { t: "hello", card }; }
    case "req": { const card = readProfile(o.card); return card && { t: "req", card, ...(typeof o.proof === "string" && /^[0-9a-f]{64}$/.test(o.proof) ? { proof: o.proof } : {}) }; }
    case "gift": { const g = readGift(o.g); return g && { t: "gift", g }; }
    case "ok": { const card = readProfile(o.card); return card && typeof o.secret === "string" && /^[0-9A-Z]{32}$/.test(o.secret) ? { t: "ok", card, secret: o.secret } : null; }
    case "no": case "bye": return { t: o.t };
    case "msg": { const m = readMsg(o.m); return m && { t: "msg", m }; }
    case "ack": return Array.isArray(o.ids) ? { t: "ack", ids: o.ids.filter(isId).slice(0, LIMITS.history) } : null;
    case "react": return isId(o.id) && (o.emoji === "" || isEmoji(o.emoji)) ? { t: "react", id: o.id, emoji: o.emoji } : null;
    case "typing": return { t: "typing", on: o.on === true };
    case "say": { const text = cleanText(o.text, 280); return isId(o.id) && text ? { t: "say", id: o.id, text } : null; }
    case "emote": return isEmoji(o.emoji) ? { t: "emote", emoji: o.emoji } : null;
    case "duel": {
      if (!isId(o.id)) return null;
      if (o.op === "invite") return isId(o.seed) ? { t: "duel", op: "invite", id: o.id, seed: o.seed, pool: int(o.pool, 0, 1e5) } : null;
      if (o.op === "accept" || o.op === "decline" || o.op === "quit") return { t: "duel", op: o.op, id: o.id };
      if (o.op === "progress" && Array.isArray(o.marks) && o.marks.length <= ROUNDS) {
        const marks = o.marks.map((m) => (m === 1 ? 1 : 0)) as (0 | 1)[];
        const right = marks.filter(Boolean).length;
        return { t: "duel", op: "progress", id: o.id, marks, score: int(o.score, right * 100, right * 200) };
      }
      return null;
    }
    default: return null;
  }
}

/* ---- chat history ---- */
/** Adds an incoming message once, even when a friend resends it after a dropped connection. */
export const addMessage = (list: Chat[], m: Chat) => (list.some((x) => x.id === m.id) ? list : [...list, m].slice(-LIMITS.history));
/** Everything written here that the friend's device hasn't confirmed yet, oldest first. */
export const outbox = (list: Chat[]): WireMsg[] => list.filter((m) => m.mine && !m.delivered).map(({ id, kind, text, mood, card, at }) => ({ id, kind, text, at, ...(mood ? { mood } : {}), ...(card ? { card } : {}) }));
export const markDelivered = (list: Chat[], ids: string[]) => list.map((m) => (m.mine && !m.delivered && ids.includes(m.id) ? { ...m, delivered: true } : m));

/* ---- duels ---- */
export const ROUNDS = 7;
export const ROUND_MS = 12_000;
export interface DuelQ { q: string; opts: string[]; a: number; why: string; }
export const POOL: DuelQ[] = LESSONS.flatMap((l) => l.ex).flatMap((e): DuelQ[] =>
  e.t === "pick" ? [{ q: e.q, opts: e.opts, a: e.a, why: e.why }] : e.t === "swipe" ? [{ q: e.card, opts: [e.l ?? "No", e.r ?? "Yes"], a: e.a === "l" ? 0 : 1, why: e.why }] : []);

function random(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** The same seed gives both players the same questions in the same order, so nothing but the seed is sent. */
export function duelQuestions(seed: string, pool = POOL): DuelQ[] {
  const r = random(seed), xs = [...pool];
  for (let i = xs.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; }
  return xs.slice(0, ROUNDS);
}
/** 100 for being right, up to 100 more for being quick. */
export const points = (right: boolean, msLeft: number) => (right ? 100 + Math.round(100 * Math.min(1, Math.max(0, msLeft / ROUND_MS))) : 0);
export const outcome = (me: number, them: number): "win" | "lose" | "draw" => (me > them ? "win" : me < them ? "lose" : "draw");
export const DUEL_PAY = { win: { xp: 30, cheddar: 20 }, draw: { xp: 20, cheddar: 10 }, lose: { xp: 10, cheddar: 4 } };
export const BOT_PAY = { win: { xp: 12, cheddar: 5 }, draw: { xp: 8, cheddar: 3 }, lose: { xp: 5, cheddar: 1 } };

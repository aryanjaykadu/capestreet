import { cleanLook, type HeroLook } from "../hero/types";
import { TRACKS } from "../tracks";
import type { Person } from "../people/people";
import { readName } from "./names";
import { whole } from "./score";
import { mayMeet } from "./who";
import { small } from "./world";

/** The rules for meeting someone new. Nothing here touches the network, so all of it can be tested. */
export const MEET = "capefriends1:look";
export const LANGS: Record<string, string> = { en: "English", hi: "हिन्दी", es: "Español", bn: "বাংলা", ta: "தமிழ்", te: "తెలుగు", mr: "मराठी", ur: "اردو", fr: "Français", pt: "Português", de: "Deutsch", ar: "العربية", id: "Indonesia", ja: "日本語", ko: "한국어", zh: "中文" };
export const REGIONS: Record<string, string> = { sasia: "South Asia", easia: "East Asia", seasia: "Southeast Asia", mideast: "Middle East", africa: "Africa", europe: "Europe", namerica: "North America", samerica: "Central and South America", oceania: "Oceania" };
export const topicName = (id: string) => TRACKS.find((t) => t.id === id)?.name ?? "";

export interface Extras { langs: string[]; region: string; topic: string; }
export interface Seeker extends Extras { id: string; name: string; look: HeroLook; level: number; key: string; at: number; }
export const cleanExtras = (o: { langs?: unknown; region?: unknown; topic?: unknown }): Extras => ({
  langs: Array.isArray(o.langs) ? [...new Set(o.langs.slice(0, 3))].filter((l): l is string => typeof l === "string" && Object.hasOwn(LANGS, l)) : [],
  region: typeof o.region === "string" && Object.hasOwn(REGIONS, o.region) ? o.region : "", topic: typeof o.topic === "string" && topicName(o.topic) ? o.topic : "",
});
/** Builds the note that says "I'm looking". It returns nothing for anyone who isn't an adult, so no button or bug can announce them. */
export function hereNote(who: Pick<Person, "age"> | undefined, kid: boolean, o: { name: string; look: HeroLook; level: number; key: string } & Extras) {
  if (!mayMeet(who, kid)) return null;
  const x = cleanExtras(o);
  return { v: 1, a: 18, n: o.name, l: cleanLook(o.look), lv: whole(o.level, 1, 999), k: o.key, ...(x.langs.length ? { g: x.langs } : {}), ...(x.region ? { r: x.region } : {}), ...(x.topic ? { s: x.topic } : {}) };
}
export type MeetNote = { t: "here"; who: Seeker } | { t: "ask"; to: string; who: Seeker } | { t: "yes"; to: string; box: string } | { t: "bye" };
const ID = /^[0-9a-f]{64}$/;
export function readMeet(v: unknown, from: string, now = Date.now()): MeetNote | null {
  const o = v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  // Anyone whose own app doesn't say "18 or over" is dropped here, whatever else they send.
  if (!o || !small(o) || !ID.test(from) || o.v !== 1 || o.a !== 18) return null;
  if (o.t === "bye") return { t: "bye" };
  const to = typeof o.to === "string" && ID.test(o.to) ? o.to : "";
  if (o.t === "yes") return to && typeof o.b === "string" && /^[\w-]{40,400}$/.test(o.b) ? { t: "yes", to, box: o.b } : null;
  if (o.t !== "here" && (o.t !== "ask" || !to)) return null;
  const name = readName(o.n);
  if (!name || typeof o.k !== "string" || !/^[\w-]{87}$/.test(o.k)) return null;
  const who: Seeker = { id: from, name, look: cleanLook(o.l), level: whole(o.lv, 1, 999), key: o.k, at: now, ...cleanExtras({ langs: o.g, region: o.r, topic: o.s }) };
  return o.t === "ask" ? { t: "ask", to, who } : { t: "here", who };
}

export interface Meet { people: Record<string, Seeker>; /** Who I asked, and when. */ asked: Record<string, number>; /** Who asked me. */ asks: Record<string, number>; /** I said yes. */ agreed: Record<string, number>; /** Swapped codes. */ met: Record<string, true>; /** Hidden for this visit. */ gone: Record<string, true>; news: number[]; }
export const newMeet = (): Meet => ({ people: {}, asked: {}, asks: {}, agreed: {}, met: {}, gone: {}, news: [] });
export const CROWD = 60, ASKS = 10, QUIET = 45_000, WAIT = 90_000;
export type Act = { do: "answer"; id: string } | { do: "knock"; id: string } | { do: "open"; id: string; box: string };
/** Takes one note and says what to do next. Notes that don't fit where we are, such as a "yes" nobody asked for, change nothing. */
export function hear(s: Meet, from: string, n: MeetNote, c: { me: string; now: number; hidden: Record<string, number> }): { next: Meet; act?: Act } {
  const same = { next: s };
  if (s.gone[from] || from === c.me) return same;
  if (n.t === "bye") { const { [from]: _p, ...people } = s.people, { [from]: _a, ...asks } = s.asks; return s.people[from] && !s.asked[from] ? { next: { ...s, people, asks } } : same; }
  if (n.t === "yes") {
    if (n.to !== c.me || !s.asked[from] || s.met[from] || !s.people[from]) return same;
    // When both asked at once, both would answer. Only one of the two goes on to knock.
    if (s.agreed[from] && c.me > from) return same;
    return { next: s, act: { do: "open", id: from, box: n.box } };
  }
  if (n.who.name in c.hidden || (n.t === "ask" && n.to !== c.me)) return same;
  const old = s.people[from]; if (old && old.key !== n.who.key) return same;
  const news = s.news.filter((t) => c.now - t < 10_000);
  if (!old && (news.length >= 20 || Object.keys(s.people).length >= CROWD)) return same;
  const next: Meet = { ...s, people: { ...s.people, [from]: n.who }, news: old ? news : [...news, c.now] };
  if (n.t === "here") return { next };
  if (s.agreed[from]) return { next, act: { do: "answer", id: from } };
  if (s.asked[from]) return { next: { ...next, agreed: { ...s.agreed, [from]: c.now } }, act: { do: "answer", id: from } };
  if (s.asks[from]) return { next };
  return Object.keys(s.asks).length >= ASKS ? { next } : { next: { ...next, asks: { ...s.asks, [from]: c.now } }, act: { do: "knock", id: from } };
}
const without = <T,>(o: Record<string, T>, id: string) => { const { [id]: _, ...rest } = o; return rest; };
export const hide = (s: Meet, id: string): Meet => ({ ...s, people: without(s.people, id), asked: without(s.asked, id), asks: without(s.asks, id), agreed: without(s.agreed, id), gone: { ...s.gone, [id]: true } });
/** Forgets people who left and requests nobody answered. */
export function tidy(s: Meet, now: number): Meet {
  const live = (m: Record<string, number>) => Object.fromEntries(Object.entries(m).filter(([, t]) => now - t < WAIT)), asked = live(s.asked), asks = live(s.asks);
  return { ...s, asked, asks, people: Object.fromEntries(Object.entries(s.people).filter(([id, p]) => now - p.at < QUIET || asked[id] || asks[id])) };
}

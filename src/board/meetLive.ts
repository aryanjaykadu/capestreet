import { create } from "zustand";
import { Wire } from "../clash/wire";
import { useClash } from "../clash/store";
import { levelOf } from "../data/items";
import { useHero } from "../hero/store";
import { play } from "../lib/juice";
import { useNav } from "../nav";
import { me } from "../people/people";
import { addMet, issuePass, start } from "../squad/net";
import { readCode } from "../squad/protocol";
import { useSquad } from "../squad/store";
import { useGame } from "../store";
import { MEET, hear, hereNote, hide, newMeet, readMeet, tidy, type Act, type Meet } from "./meet";
import { makeKeys, seal, unseal, type Keys } from "./seal";
import { iMayMeet } from "./who";
import { gate } from "./world";
import { hideName } from "./worldLive";

/** The running side of "Look for friends". It announces you only between startLooking and stopLooking, and only if you're an adult. */
interface Live { on: boolean; links: number; s: Meet; }
export const useMeet = create<Live>()(() => ({ on: false, links: 0, s: newMeet() }));
const get = useMeet.getState, put = (s: Meet) => useMeet.setState({ s });
const toast = (t: string) => useNav.getState().open({ toast: t });
let wire: Wire | null = null, keys: Keys | null = null, beat: ReturnType<typeof setInterval> | undefined, visit = 0;
let boxes = new Map<string, { box: string; n: number }>(), opening = new Set<string>(), mayKnock = gate(3, 60_000), mayAsk = gate(6, 60_000);

/** Everything sent about you is built here, so the age check can't be skipped. */
const card = () => (keys ? hereNote(me(), useGame.getState().kid, { name: useClash.getState().name, look: useHero.getState().look, level: levelOf(useGame.getState().xp).level, key: keys.pub, ...useSquad.getState().extras }) : null);
function tell() {
  const c = card(); if (!c) return stopLooking();
  put(tidy(get().s, Date.now()));
  if (document.hidden) return;
  void wire?.say(MEET, { t: "here", ...c });
  // Requests go out again until they're answered, because a relay can lose one.
  const { asked, met } = get().s; for (const id of Object.keys(asked)) if (!met[id]) void wire?.say(MEET, { t: "ask", to: id, ...c });
}
export async function startLooking() {
  if (get().on || !iMayMeet()) return;
  const mine = ++visit; useMeet.setState({ on: true, links: 0, s: newMeet() });
  void start();
  const k = await makeKeys(); if (mine !== visit || !get().on) return;
  keys = k; boxes = new Map(); opening = new Set();
  wire = new Wire((links) => { if (mine !== visit) return; const was = get().links; useMeet.setState({ links }); if (links && !was) setTimeout(tell, 300); });
  wire.on(MEET, ({ from, body }) => {
    const n = readMeet(body, from); if (!n || !wire || mine !== visit) return;
    if (n.t === "ask" && n.to === wire.me && !get().s.asks[from] && !get().s.asked[from] && !get().s.agreed[from] && !mayKnock()) return;
    const { next, act } = hear(get().s, from, n, { me: wire.me, now: Date.now(), hidden: useSquad.getState().hidden });
    if (next !== get().s) put(next);
    if (act) void run(act);
  });
  wire.start(); beat = setInterval(tell, 10_000);
}
export function stopLooking() {
  if (!get().on) return;
  visit++; clearInterval(beat); const w = wire; wire = null; keys = null;
  if (w) { void w.say(MEET, { t: "bye", v: 1, a: 18 }); setTimeout(() => w.stop(), 600); }
  useMeet.setState({ on: false, links: 0, s: newMeet() });
}
async function run(a: Act) {
  if (a.do === "knock") { play("alert"); return; }
  const w = wire, k = keys, p = get().s.people[a.id]; if (!w || !k || !p || !iMayMeet()) return;
  if (a.do === "answer") {
    // The same envelope each time, so asking again can't collect fresh passes.
    let b = boxes.get(a.id); if (b && b.n >= 6) return;
    if (!b) { const pass = issuePass(p.name); b = { box: "", n: 0 }; boxes.set(a.id, b); b.box = await seal(k, p.key, w.me, a.id, JSON.stringify({ c: useSquad.getState().code, p: pass })); }
    if (!b.box) return;
    b.n++; void w.say(MEET, { t: "yes", v: 1, a: 18, to: a.id, b: b.box });
    return;
  }
  if (opening.has(a.id)) return; opening.add(a.id);
  const text = await unseal(k, p.key, a.id, w.me, a.box); let code: string | null = null, pass = "";
  try { const o = JSON.parse(text ?? "null") as { c?: unknown; p?: unknown } | null; code = typeof o?.c === "string" ? readCode(o.c) : null; pass = typeof o?.p === "string" && /^[0-9A-Z]{32}$/.test(o.p) ? o.p : ""; } catch { /* not a code */ }
  if (!code || !pass) { opening.delete(a.id); return; }
  if (w !== wire) return;
  const r = addMet(code, pass, p.name); if (r === "blocked") return put(hide(get().s, a.id));
  put({ ...get().s, met: { ...get().s.met, [a.id]: true } });
  if (r === "full") return toast("Your squad is full at 40 friends.");
  if (r === "already") return toast("You're already friends.");
  play("right"); toast(`${p.name} said yes. Connecting you now.`);
}
export function askSeeker(id: string) {
  const { s } = get(), c = card(); if (!c || !wire || !s.people[id] || s.asked[id]) return;
  if (!mayAsk()) return toast("That's a lot of requests. Wait a minute.");
  put({ ...s, asked: { ...s.asked, [id]: Date.now() } }); play("sent");
  void wire.say(MEET, { t: "ask", to: id, ...c });
}
export function sayYes(id: string) {
  const { s } = get(); if (!s.asks[id] || !iMayMeet()) return;
  const { [id]: _, ...asks } = s.asks; put({ ...s, asks, agreed: { ...s.agreed, [id]: Date.now() } }); play("on"); void run({ do: "answer", id });
}
/** Hides someone here for this visit. `always` also hides their made-up name everywhere from now on. They aren't told either way. */
export function hideSeeker(id: string, always = false) { const p = get().s.people[id]; if (p && always) hideName(p.name); put(hide(get().s, id)); }

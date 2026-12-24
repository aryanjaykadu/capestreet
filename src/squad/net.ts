/**
 * Friends without a server. Public relays only help two browsers find each other (what they pass on is encrypted).
 * After that, everything goes straight from one device to the other.
 *
 * Each player sits in an "inbox" room named after their friend code, which is only good for sending a request.
 * Accepting creates a random 32-letter secret, and the two friends then meet in a private room only that secret opens.
 */
import type { MessageAction, Room } from "trystero";
import { HEART_MS, MAX_HEARTS, dayKey, heartsNow, isPlus, streakNow, useGame } from "../store";
import { levelOf } from "../data/items";
import { useHero } from "../hero/store";
import { useNav } from "../nav";
import { play } from "../lib/juice";
import { DAILY, count, fits, receive, type Gift, type Parcel } from "../board/gift";
import { DAY_CAP, weekXp } from "../board/score";
import { proofOf } from "../board/seal";
import {
  LIMITS, POOL, ROUNDS, addMessage, makeId, makeSecret, markDelivered, outbox, readWire,
  type Chat, type Emoji, type Profile, type ShareCard, type WireMsg, type Wire,
} from "./protocol";
import { nameOf, omit, useSquad, type Duel } from "./store";

const APP = "cape-street-squad-v1";
/** Named here so a library update can't move friends to different relays. vercel.json has to allow each one. */
const RELAYS = ["wss://relay.dwadziesciajeden.pl", "wss://nostr-01.yakihonne.com", "wss://relay.snort.social", "wss://nostrelay.circum.space", "wss://relay.ditto.pub"];
type Link = { room: Room; act: MessageAction; peers: Set<string> };
let lib: typeof import("trystero") | null = null;
let starting: Promise<void> | null = null;
let inbox: Link | null = null, squadRoom: Link | null = null;
const pairs = new Map<string, Link>(), asks = new Map<string, Link>();
const get = useSquad.getState, set = useSquad.setState;
const toast = (t: string) => useNav.getState().open({ toast: t });

export function myProfile(): Profile {
  const g = useGame.getState(), h = useHero.getState(), d = dayKey();
  return { code: get().code, name: h.name.slice(0, LIMITS.name) || "New hero", look: h.look, level: levelOf(g.xp).level, xp: g.xp, streak: streakNow(g), day: { d, today: Math.min(DAY_CAP, g.daily[d] ?? 0), week: weekXp(g.daily, d) } };
}

/** Joins a room and hands over only messages that pass validation, at a sane rate. */
function connect(id: string, password: string | undefined, on: { join?: (peer: string, uid: string) => void; leave?: (peer: string) => void; wire: (w: Wire, peer: string, uid: string) => void }): Link {
  const room = lib!.joinRoom({ appId: APP, relayConfig: { urls: RELAYS }, ...(password ? { password } : {}) }, id);
  const act = room.makeAction("m");
  const link: Link = { room, act, peers: new Set() };
  const rate = new Map<string, number[]>();
  act.onReceive(({ byteLength }) => byteLength <= 32_000);
  act.onMessage((data, { peerId, userId }) => {
    const now = Date.now(), recent = (rate.get(peerId) ?? []).filter((t) => now - t < 10_000);
    if (recent.length >= 60) return;
    rate.set(peerId, [...recent, now]);
    const w = readWire(data);
    if (w) on.wire(w, peerId, userId);
  });
  room.onPeerJoin(({ peerId, userId }) => { link.peers.add(peerId); on.join?.(peerId, userId); });
  room.onPeerLeave(({ peerId }) => { link.peers.delete(peerId); rate.delete(peerId); on.leave?.(peerId); });
  return link;
}
const send = (l: Link | null | undefined, w: Wire, target?: string) => { if (l) void l.act.send(w as never, target ? { target } : undefined).catch(() => { /* they left; the outbox will try again */ }); };
const drop = (m: Map<string, Link>, k: string) => { const l = m.get(k); m.delete(k); if (l) void l.room.leave().catch(() => {}); };

/* ---- starting up ---- */
export function start() {
  if (starting) return starting;
  set({ net: "starting", used: true });
  starting = import("trystero").then((m) => {
    lib = m;
    openInbox();
    for (const code of Object.keys(get().friends)) openPair(code);
    for (const code of Object.keys(get().outgoing)) ask(code);
    set({ net: "on" });
  }).catch(() => { starting = null; set({ net: "failed" }); });
  return starting;
}

/* ---- requests ---- */
function openInbox() {
  inbox = connect(`in-${get().code}`, undefined, {
    wire: (w, peer, uid) => {
      if (w.t !== "req") return;
      const { code } = w.card, s = get();
      if (code === s.code || s.blocked[code]) return;
      // Someone using a friend's code only gets the room key back if it really is that friend's browser.
      if (s.friends[code]) { if (s.friends[code].uid === uid) send(inbox, { t: "ok", card: myProfile(), secret: s.friends[code].secret }, peer); return; }
      const knock = () => {
        const now = get(); if (now.friends[code] || (Object.keys(now.incoming).length >= LIMITS.requests && !now.incoming[code])) return;
        if (!now.incoming[code]) { play("alert"); toast(`${w.card.name} wants to join your squad.`); }
        waiting.set(code, { peer, uid });
        set({ incoming: { ...now.incoming, [code]: w.card } });
      };
      if (!w.proof || !passes.size) return knock();
      void expected(w.proof, uid, code).then((met) => {
        if (met === null || get().blocked[code] || Object.keys(get().friends).length >= LIMITS.friends) return knock();
        befriend(w.card, makeSecret(), uid, peer, met);
      });
    },
    leave: (peer) => { for (const [c, p] of waiting) if (p.peer === peer) waiting.delete(c); },
  });
}
const waiting = new Map<string, { peer: string; uid: string }>();

/* People who met in "Look for friends" have both said yes already. The one-time pass they swapped in secret saves asking twice. */
const passes = new Map<string, { until: number; met: string }>(), carried = new Map<string, { pass: string; met: string }>();
export function issuePass(met: string) { const pass = makeSecret(); passes.set(pass, { until: Date.now() + 600_000, met }); return pass; }
/** Uses up the pass this proof was made from. Null when there isn't one. */
async function expected(proof: string, uid: string, code: string): Promise<string | null> {
  const self = (await inbox!.room.getSelf()).userId;
  for (const [pass, p] of passes) {
    if (p.until < Date.now()) { passes.delete(pass); continue; }
    if ((await proofOf(pass, uid, self, code)) === proof && passes.delete(pass)) return p.met;
  }
  return null;
}
export function addMet(code: string, pass: string, met: string): AddResult {
  if (get().blocked[code]) return "blocked";
  carried.set(code, { pass, met });
  return addFriend(code);
}

function befriend(card: Profile, secret: string, uid?: string, peer?: string, met = carried.get(card.code)?.met) {
  const old = get().friends[card.code];
  // Two crossed requests can each invent a secret. Both sides settle on the smaller one.
  const pick = old && old.secret < secret ? old.secret : secret;
  if (old?.secret !== pick) drop(pairs, card.code);
  set((s) => ({ friends: { ...s.friends, [card.code]: { won: old?.won ?? 0, lost: old?.lost ?? 0, since: old?.since ?? Date.now(), secret: pick, uid: old?.uid ?? uid, card, seen: Date.now(), ...(old?.met ?? met ? { met: old?.met ?? met } : {}) } }, incoming: omit(s.incoming, card.code), outgoing: omit(s.outgoing, card.code) }));
  carried.delete(card.code);
  if (peer) send(inbox, { t: "ok", card: myProfile(), secret: pick }, peer);
  openPair(card.code);
  if (!old) { play("win"); toast(`${card.name} is in your squad.`); }
}

export type AddResult = "sent" | "self" | "already" | "blocked" | "full" | "accepted";
export function addFriend(code: string): AddResult {
  const s = get();
  if (code === s.code) return "self";
  if (s.friends[code]) return "already";
  if (Object.keys(s.friends).length >= LIMITS.friends) return "full";
  if (s.incoming[code]) { accept(code); return "accepted"; }
  set({ blocked: omit(s.blocked, code), outgoing: { ...s.outgoing, [code]: Date.now() } });
  void start().then(() => ask(code));
  return "sent";
}
function ask(code: string) {
  if (!lib || asks.has(code)) return;
  const link = connect(`in-${code}`, undefined, {
    join: (peer, uid) => {
      const c = carried.get(code); if (!c) return send(link, { t: "req", card: myProfile() }, peer);
      void link.room.getSelf().then((self) => proofOf(c.pass, self.userId, uid, get().code)).then((proof) => send(link, { t: "req", card: myProfile(), proof }, peer)).catch(() => send(link, { t: "req", card: myProfile() }, peer));
    },
    wire: (w, peer, uid) => {
      // Other people asking the same person can be in this room too. Only the owner of the code can answer.
      if (w.t === "ok" && w.card.code === code && get().outgoing[code]) befriend(w.card, w.secret, uid);
      else if (w.t === "ok" && w.card.code === code && get().friends[code]?.uid === uid) befriend(w.card, w.secret, uid);
      else if (w.t === "no" && link.peers.has(peer)) { drop(asks, code); set((s) => ({ outgoing: omit(s.outgoing, code) })); toast("They said no this time."); }
    },
  });
  asks.set(code, link);
}
export const cancelAsk = (code: string) => { drop(asks, code); set((s) => ({ outgoing: omit(s.outgoing, code) })); };
export function accept(code: string) { const card = get().incoming[code], w = waiting.get(code); if (card) befriend(card, makeSecret(), w?.uid, w?.peer); }
export function decline(code: string, block = false) {
  const card = get().incoming[code], peer = waiting.get(code)?.peer;
  if (peer && !block) send(inbox, { t: "no" }, peer);
  waiting.delete(code);
  set((s) => ({ incoming: omit(s.incoming, code), ...(block && card ? { blocked: { ...s.blocked, [code]: card.name } } : {}) }));
}
export function remove(code: string, block = false) {
  const name = nameOf(code), met = get().friends[code]?.met;
  dropGifts(code);
  send(pairs.get(code), { t: "bye" });
  setTimeout(() => drop(pairs, code), 400);
  set((s) => ({ friends: omit(s.friends, code), chats: omit(s.chats, code), unread: omit(s.unread, code), online: omit(s.online, code) as Record<string, true>, open: s.open === code ? null : s.open, ...(block ? { blocked: { ...s.blocked, [code]: name }, gifts: s.gifts.filter((g) => g.code !== code), ...(met ? { hidden: { ...s.hidden, [met]: Date.now() } } : {}) } : {}) }));
}
export const unblock = (code: string) => set((s) => ({ blocked: omit(s.blocked, code) }));

/* ---- one friend, one private room ---- */
const typingOff = new Map<string, ReturnType<typeof setTimeout>>();
const setTyping = (code: string, on: boolean) => { clearTimeout(typingOff.get(code)); set((s) => ({ typing: on ? { ...s.typing, [code]: true } : omit(s.typing, code) as Record<string, true> })); if (on) typingOff.set(code, setTimeout(() => setTyping(code, false), 4000)); };
const patchChat = (code: string, f: (l: Chat[]) => Chat[]) => set((s) => ({ chats: { ...s.chats, [code]: f(s.chats[code] ?? []) } }));

function openPair(code: string) {
  const f = get().friends[code];
  if (!lib || !f || pairs.has(code)) return;
  const here = new Set<string>(); // their tabs, not another tab of ours
  const link = connect(`pair-${f.secret.slice(0, 12)}`, f.secret, {
    join: (peer) => { send(link, { t: "hello", card: myProfile() }, peer); for (const m of outbox(get().chats[code] ?? [])) send(link, { t: "msg", m }, peer); pushGifts(code, peer); },
    leave: (peer) => {
      here.delete(peer);
      if (here.size || pairs.get(code) !== link) return;
      setTyping(code, false);
      set((s) => ({ online: omit(s.online, code) as Record<string, true>, friends: s.friends[code] ? { ...s.friends, [code]: { ...s.friends[code], seen: Date.now() } } : s.friends }));
      const d = get().duel;
      if (d?.foe === code) patchDuel({ them: { ...d.them, left: d.them.marks.length < ROUNDS } });
    },
    wire: (w, peer, uid) => {
      const now = get().friends[code];
      if (!now || (now.uid && now.uid !== uid)) return;
      if (!now.uid) set((s) => ({ friends: { ...s.friends, [code]: { ...s.friends[code], uid } } }));
      here.add(peer);
      onPair(code, link, w, peer);
    },
  });
  pairs.set(code, link);
}

function onPair(code: string, link: Link, w: Wire, peer: string) {
  if (w.t === "hello") {
    if (w.card.code !== code) return;
    // Leaving the request room any earlier can cut the connection the private room is still setting up.
    if (asks.has(code)) setTimeout(() => drop(asks, code), 2000);
    if (!get().online[code]) play("squeak");
    set((s) => ({ online: { ...s.online, [code]: true }, friends: { ...s.friends, [code]: { ...s.friends[code], card: w.card, seen: Date.now() } } }));
    pushGifts(code, peer);
  } else if (w.t === "msg") {
    const fresh = !(get().chats[code] ?? []).some((m) => m.id === w.m.id);
    patchChat(code, (l) => addMessage(l, { ...w.m, mine: false, delivered: true, reacts: {} }));
    send(link, { t: "ack", ids: [w.m.id] }, peer);
    setTyping(code, false);
    if (!fresh) return;
    if (get().open === code) { play("got"); return; }
    set((s) => ({ unread: { ...s.unread, [code]: (s.unread[code] ?? 0) + 1 } }));
    play("got");
    toast(`${nameOf(code)}: ${w.m.kind === "text" ? w.m.text.slice(0, 80) : w.m.kind === "sticker" ? "sent a sticker" : w.m.card!.title}`);
  } else if (w.t === "ack") {
    patchChat(code, (l) => markDelivered(l, w.ids));
    if (get().giftsOut.some((o) => o.code === code && w.ids.includes(o.g.id))) set((s) => ({ giftsOut: s.giftsOut.filter((o) => o.code !== code || !w.ids.includes(o.g.id)) }));
  } else if (w.t === "gift") {
    const { next, ack, fresh } = receive(get(), code, nameOf(code), w.g, dayKey());
    if (fresh) set({ gifts: next.gifts, giftGot: next.giftGot, giftIn: next.giftIn });
    // The ack goes out after it's saved, so a crash in between means a resend and never a lost gift.
    if (ack) send(link, { t: "ack", ids: [w.g.id] }, peer);
    if (fresh) { play("got"); toast(`${nameOf(code)} sent you a gift.`); }
  }
  else if (w.t === "react") patchChat(code, (l) => l.map((m) => (m.id === w.id ? { ...m, reacts: { ...m.reacts, them: w.emoji || undefined } } : m)));
  else if (w.t === "typing") setTyping(code, w.on);
  else if (w.t === "bye") { const name = nameOf(code); drop(pairs, code); dropGifts(code); set((s) => ({ friends: omit(s.friends, code), online: omit(s.online, code) as Record<string, true>, open: s.open === code ? null : s.open })); toast(`${name} left your squad.`); }
  else if (w.t === "duel") onDuel(code, w);
}

export function sendMessage(code: string, m: Omit<WireMsg, "id" | "at">) {
  const msg: WireMsg = { ...m, id: makeId(), at: Date.now() };
  patchChat(code, (l) => addMessage(l, { ...msg, mine: true, delivered: false, reacts: {} }));
  send(pairs.get(code), { t: "msg", m: msg });
}
/* ---- gifts ---- */
/** Sends everything still waiting for this friend. Each has its own id, so one that arrives twice is only counted once. */
function pushGifts(code: string, peer?: string) {
  const link = pairs.get(code), mine = get().giftsOut.filter((o) => o.code === code); if (!link?.peers.size || !mine.length) return;
  if (mine.some((o) => !o.tried)) set((s) => ({ giftsOut: s.giftsOut.map((o) => (o.code === code ? { ...o, tried: true } : o)) }));
  for (const o of mine) send(link, { t: "gift", g: o.g }, peer);
}
export type GiftResult = "sent" | "waiting" | "enough" | "poor" | "gone";
export function sendGift(code: string, kind: Gift["kind"], n: number): GiftResult {
  const s = get(), g: Gift = { id: makeId(), kind, n, at: Date.now() }, day = dayKey(), pay = kind === "cheddar" ? n : 0;
  if (!s.friends[code]) return "gone";
  if (!fits(s.giftSent, day, code, g) || s.giftsOut.filter((o) => o.code === code).length >= DAILY.each * 4) return "enough";
  if (pay > useGame.getState().cheddar) return "poor";
  if (pay) useGame.getState().reward({ cheddar: -pay });
  set({ giftsOut: [...s.giftsOut, { code, g, tried: false }], giftSent: count(s.giftSent, day, code, g) });
  pushGifts(code);
  return s.online[code] ? "sent" : "waiting";
}
/** When a friendship ends, cheddar that never left this device comes back. If it may have arrived, it doesn't, or it would exist twice. */
function dropGifts(code: string) {
  const mine = get().giftsOut.filter((o) => o.code === code), back = mine.reduce((n, o) => n + (!o.tried && o.g.kind === "cheddar" ? o.g.n : 0), 0);
  if (mine.length) set((s) => ({ giftsOut: s.giftsOut.filter((o) => o.code !== code) }));
  if (back) useGame.getState().reward({ cheddar: back });
}
/** Takes a gift off the shelf and uses it. A heart stays wrapped while your hearts are full. */
export function openGift(p: Parcel): "opened" | "full" | "gone" {
  if (!get().gifts.some((x) => x.code === p.code && x.g.id === p.g.id)) return "gone";
  const game = useGame.getState(), now = Date.now(), live = heartsNow(game, now);
  if (p.g.kind === "heart" && !isPlus(game) && live.hearts >= MAX_HEARTS) return "full";
  set((s) => ({ gifts: s.gifts.filter((x) => x.code !== p.code || x.g.id !== p.g.id) }));
  if (p.g.kind === "heart" && !isPlus(game)) game.set({ hearts: live.hearts + 1, heartsAt: now - ((now - game.heartsAt) % HEART_MS) });
  if (p.g.kind === "cheddar") game.reward({ cheddar: p.g.n });
  return "opened";
}

export function react(code: string, id: string, emoji: Emoji) {
  const now = get().chats[code]?.find((m) => m.id === id)?.reacts.me === emoji ? "" : emoji;
  patchChat(code, (l) => l.map((m) => (m.id === id ? { ...m, reacts: { ...m.reacts, me: now || undefined } } : m)));
  send(pairs.get(code), { t: "react", id, emoji: now });
}
let lastTyping = 0;
export function typing(code: string, on: boolean) { const now = Date.now(); if (on && now - lastTyping < 1500) return; lastTyping = on ? now : 0; send(pairs.get(code), { t: "typing", on }); }

/** Opens the squad tab ready to send this card to whoever the player picks. */
export function shareToSquad(card: ShareCard) { set({ share: card, tab: "friends" }); useNav.getState().go("squad"); }

/* ---- duels ---- */
const side = () => ({ marks: [] as (0 | 1)[], score: 0 });
export const patchDuel = (p: Partial<Duel>) => set((s) => ({ duel: s.duel && { ...s.duel, ...p } }));
export function challenge(foe: string) {
  const id = makeId(), seed = makeId();
  if (foe === "bot") return set({ duel: { id, seed, foe, phase: "count", me: side(), them: side(), at: Date.now() } });
  const d = get().duel;
  if (d?.foe === foe && d.again) return answerDuel(true, d.again);
  send(pairs.get(foe), { t: "duel", op: "invite", id, seed, pool: POOL.length });
  if (d?.foe === foe && d.phase === "play") patchDuel({ asked: true, note: undefined, again: undefined });
  else set({ duel: { id, seed, foe, phase: "inviting", me: side(), them: side(), at: Date.now() } });
  pending = { id, seed, foe };
  setTimeout(() => { if (pending?.id !== id) return; pending = null; const now = get().duel; if (now?.phase === "inviting" && now.id === id) { set({ duel: null }); toast(`${nameOf(foe)} didn't answer in time.`); } else patchDuel({ asked: false }); }, 45_000);
}
let pending: { id: string; seed: string; foe: string } | null = null;
const begin = (foe: string, id: string, seed: string) => { pending = null; play("foe"); set({ duel: { id, seed, foe, phase: "count", me: side(), them: side(), at: Date.now() } }); };

export function answerDuel(yes: boolean, again?: { id: string; seed: string }) {
  const d = get().duel; if (!d) return;
  const { id, seed } = again ?? d;
  send(pairs.get(d.foe), { t: "duel", op: yes ? "accept" : "decline", id });
  if (yes) begin(d.foe, id, seed); else set({ duel: null });
}
export function quitDuel() {
  const d = get().duel; if (!d) return;
  if (d.foe !== "bot") send(pairs.get(d.foe), { t: "duel", op: "quit", id: pending?.id ?? d.id });
  pending = null; set({ duel: null });
}
export function pushMark(mark: 0 | 1, pts: number) {
  const d = get().duel; if (!d || d.me.marks.length >= ROUNDS) return;
  const me = { marks: [...d.me.marks, mark], score: d.me.score + pts };
  patchDuel({ me });
  if (d.foe !== "bot") send(pairs.get(d.foe), { t: "duel", op: "progress", id: d.id, ...me });
}
function onDuel(code: string, w: Extract<Wire, { t: "duel" }>) {
  const d = get().duel;
  if (w.op === "invite") {
    if (w.pool !== POOL.length) { send(pairs.get(code), { t: "duel", op: "decline", id: w.id }); toast("One of you has an older version of the app. Both reload, then duel."); return; }
    if (pending?.foe === code) { if (w.id < pending.id) { send(pairs.get(code), { t: "duel", op: "accept", id: w.id }); begin(code, w.id, w.seed); } return; }
    if (d?.foe === code && d.phase === "play" && d.me.marks.length >= ROUNDS) return patchDuel({ again: { id: w.id, seed: w.seed } });
    if (d) return send(pairs.get(code), { t: "duel", op: "decline", id: w.id });
    play("alert"); toast(`${nameOf(code)} challenged you to a duel.`);
    set({ duel: { id: w.id, seed: w.seed, foe: code, phase: "incoming", me: side(), them: side(), at: Date.now() } });
  } else if (w.op === "accept") { if (pending?.id === w.id && pending.foe === code) begin(code, w.id, pending.seed); }
  else if (w.op === "decline") {
    if (pending?.id !== w.id) return;
    pending = null;
    if (d?.phase === "inviting") set({ duel: null }); else patchDuel({ asked: false, note: "Not right now, they said." });
    toast(`${nameOf(code)} can't duel right now.`);
  } else if (w.op === "quit") {
    if (d?.foe !== code) return;
    if (d.phase === "incoming") { set({ duel: null }); toast(`${nameOf(code)} took the challenge back.`); }
    else if (d.id === w.id && d.them.marks.length < ROUNDS) patchDuel({ them: { ...d.them, left: true } });
    else patchDuel({ again: undefined, note: `${nameOf(code)} left the arena.` });
  } else if (w.op === "progress" && d?.id === w.id && d.foe === code && w.marks.length > d.them.marks.length) patchDuel({ them: { marks: w.marks, score: w.score } });
}

/* ---- squad room ---- */
let popId = 0;
const patchRoom = (f: (r: NonNullable<ReturnType<typeof get>["room"]>) => Partial<NonNullable<ReturnType<typeof get>["room"]>>) => set((s) => ({ room: s.room && { ...s.room, ...f(s.room) } }));
const pop = (emoji: Emoji, code: string) => { const id = ++popId; patchRoom((r) => ({ pops: [...r.pops, { id, emoji, code }].slice(-24) })); setTimeout(() => patchRoom((r) => ({ pops: r.pops.filter((p) => p.id !== id) })), 2600); };
export async function joinSquadRoom(word: string) {
  leaveSquadRoom();
  await start();
  if (!lib) return;
  set({ room: { word, mates: {}, lines: [], pops: [] }, lastWord: word });
  const link = connect(`room-${word}`, `cape-${word}`, {
    join: (peer) => send(link, { t: "hello", card: myProfile() }, peer),
    leave: (peer) => patchRoom((r) => ({ mates: Object.fromEntries(Object.entries(r.mates).filter(([, m]) => m.peer !== peer)) })),
    wire: (w, peer) => {
      const r = get().room; if (!r || squadRoom !== link) return;
      if (w.t === "hello") {
        const { code } = w.card, there = r.mates[code];
        if (code === get().code || get().blocked[code] || (there && there.peer !== peer && link.peers.has(there.peer)) || Object.keys(r.mates).length >= LIMITS.room) return;
        if (!there) play("squeak");
        return patchRoom((x) => ({ mates: { ...x.mates, [code]: { peer, card: w.card } } }));
      }
      const mate = Object.values(r.mates).find((m) => m.peer === peer); if (!mate) return;
      if (w.t === "say" && !r.lines.some((l) => l.id === w.id)) { play("got"); patchRoom((x) => ({ lines: [...x.lines, { id: w.id, name: mate.card.name, mine: false, text: w.text, code: mate.card.code }].slice(-80), mates: { ...x.mates, [mate.card.code]: { ...mate, say: w.text, sayAt: Date.now() } } })); }
      if (w.t === "emote") pop(w.emoji, mate.card.code);
    },
  });
  squadRoom = link;
}
export function leaveSquadRoom() { const l = squadRoom; squadRoom = null; if (l) void l.room.leave().catch(() => {}); set({ room: null }); }
export function sayInRoom(text: string) { const id = makeId(); patchRoom((r) => ({ lines: [...r.lines, { id, name: "You", mine: true, text, code: get().code }].slice(-80) })); send(squadRoom, { t: "say", id, text }); }
export function emote(emoji: Emoji) { pop(emoji, get().code); send(squadRoom, { t: "emote", emoji }); }

/* Friends see a new look, name or level straight away. */
let helloAt: ReturnType<typeof setTimeout> | undefined;
const refresh = () => { clearTimeout(helloAt); helloAt = setTimeout(() => { for (const l of [...pairs.values(), squadRoom]) if (l?.peers.size) send(l, { t: "hello", card: myProfile() }); }, 1200); };
useHero.subscribe(refresh);
useGame.subscribe((a, b) => { if (levelOf(a.xp).level !== levelOf(b.xp).level || a.streak !== b.streak || a.daily !== b.daily) refresh(); });

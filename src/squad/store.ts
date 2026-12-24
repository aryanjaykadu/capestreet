import { kept } from "../lib/kept";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Chat, Emoji, Profile, ShareCard } from "./protocol";
import { makeCode } from "./protocol";
import { noTally, type Outgoing, type Shelf, type Tally } from "../board/gift";
import type { Extras } from "../board/meet";
import type { WorldRow } from "../board/world";

/** `uid` is the signed identity of their browser, checked by the connection itself. A friend code alone proves nothing. */
export interface Friend { secret: string; uid?: string; card: Profile; since: number; seen: number; won: number; lost: number; /** The made-up name they had when you met, so blocking them hides that too. */ met?: string; }
export interface Side { marks: (0 | 1)[]; score: number; left?: boolean; }
export interface Duel { id: string; seed: string; foe: string; phase: "inviting" | "incoming" | "count" | "play"; me: Side; them: Side; at: number; paid?: boolean; note?: string; again?: { id: string; seed: string }; asked?: boolean; }
export interface Mate { peer: string; card: Profile; say?: string; sayAt?: number; }
export interface RoomLine { id: string; name: string; mine: boolean; text: string; code: string; }
export interface RoomState { word: string; mates: Record<string, Mate>; lines: RoomLine[]; pops: { id: number; emoji: Emoji; code: string }[]; }

export type SquadTab = "board" | "friends" | "find" | "room";
interface Saved extends Shelf {
  code: string; used: boolean; friends: Record<string, Friend>; chats: Record<string, Chat[]>; unread: Record<string, number>;
  incoming: Record<string, Profile>; outgoing: Record<string, number>; blocked: Record<string, string>; lastWord: string;
  /** Gifts on their way out, and how many went to each friend today. */ giftsOut: Outgoing[]; giftSent: Tally;
  /** Who was where last time, for each board, to show who moved. */ order: Record<string, string[]>;
  /** On the world board or not, the last rows seen there, and made-up names that stay hidden. */ world: boolean; worldRows: WorldRow[]; hidden: Record<string, number>;
  /** What to show when looking for friends. */ extras: Extras;
}
interface Live {
  net: "off" | "starting" | "on" | "failed"; online: Record<string, true>; typing: Record<string, true>; open: string | null; service: boolean;
  duel: Duel | null; room: RoomState | null; share: ShareCard | null; adding: string; tab: SquadTab;
}
export const useSquad = create<Saved & Live>()(persist((): Saved & Live => ({
  code: makeCode(), used: false, friends: {}, chats: {}, unread: {}, incoming: {}, outgoing: {}, blocked: {}, lastWord: "",
  gifts: [], giftGot: [], giftIn: noTally(), giftsOut: [], giftSent: noTally(), order: {}, world: false, worldRows: [], hidden: {}, extras: { langs: [], region: "", topic: "" },
  net: "off", online: {}, typing: {}, open: null, service: false, duel: null, room: null, share: null, adding: "", tab: "board",
}), {
  name: "capestreet-squad", merge: kept,
  partialize: ({ code, used, friends, chats, unread, incoming, outgoing, blocked, lastWord, gifts, giftGot, giftIn, giftsOut, giftSent, order, world, worldRows, hidden, extras }) => ({ code, used, friends, chats, unread, incoming, outgoing, blocked, lastWord, gifts, giftGot, giftIn, giftsOut, giftSent, order, world, worldRows, hidden, extras }) as Saved & Live,
}));
// A brand new code has to survive the first reload, even if nothing else changes.
if (typeof localStorage !== "undefined" && !localStorage.getItem("capestreet-squad")) useSquad.setState({});

export const omit = <T,>(o: Record<string, T>, k: string) => { const { [k]: _, ...rest } = o; return rest; };
export const nameOf = (code: string) => (code === "bot" ? "Practice bot" : useSquad.getState().friends[code]?.card.name ?? useSquad.getState().room?.mates[code]?.card.name ?? "Your friend");

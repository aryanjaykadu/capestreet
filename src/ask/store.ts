import { kept } from "../lib/kept";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { dayKey, useGame } from "../store";
import { WORDS, type Say } from "./think";

/** The words someone has collected by asking, and how they like to talk with Pip. */
interface AskState { lang: Say | ""; mute: boolean; told: boolean; words: Record<string, number>; day: string; paid: number; }
export const useAsk = create<AskState>()(persist((): AskState => ({ lang: "", mute: false, told: false, words: {}, day: "", paid: 0 }), { name: "capestreet-ask", merge: kept }));
export const sayLang = (chosen: Say | "", app: string): Say => chosen || (app === "hi" ? "hi" : "en");
const A_DAY = 5;
/** Adds a word to the collection. True the first time. The first few each day pay a little XP. */
export function collect(id: string | undefined): "" | "new" | "paid" {
  const s = useAsk.getState(); if (!id || s.words[id] || !WORDS.some((w) => w.id === id)) return "";
  const day = dayKey(), paid = s.day === day ? s.paid : 0, pays = paid < A_DAY; useAsk.setState({ words: { ...s.words, [id]: Date.now() }, day, paid: paid + (pays ? 1 : 0) });
  if (pays) useGame.getState().reward({ xp: 5 }); return pays ? "paid" : "new";
}

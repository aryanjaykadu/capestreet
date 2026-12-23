import { create } from "zustand";
import { persist } from "zustand/middleware";
import { capeOf, useGame } from "../store";
import { legendById } from "./legends";
import { DEFAULT_LOOK, SUITS, cleanLook, suitById, type HeroLook } from "./types";

interface HeroState {
  look: HeroLook; name: string; owned: string[];
  set: (p: Partial<HeroLook>) => void; rename: (n: string) => void;
  /** Puts on a suit you have, in its own colours. */
  suitUp: (id: string) => boolean;
  /** Spends cheddar on a suit and puts it on. */
  buySuit: (id: string) => boolean;
  /** Dresses up as someone from an old story, keeping your own face where the story doesn't say. Buys it first if needed. */
  become: (id: string) => boolean;
}
export const canWear = (id: string, owned: string[]) => { const s = suitById(id); return s.plus ? capeOf(useGame.getState()) >= s.plus : !s.price || owned.includes(id); };

export const useHero = create<HeroState>()(persist((set, get) => ({
  look: DEFAULT_LOOK, name: "Captain Compound", owned: [],
  set: (p) => set((s) => ({ look: { ...s.look, ...p } })),
  rename: (name) => set({ name: name.slice(0, 22) }),
  suitUp: (id) => {
    if (!canWear(id, get().owned)) return false;
    const s = suitById(id);
    set((x) => ({ look: { ...x.look, suit: s.id, suitColor: s.base, trim: s.trim, capeColor: s.cape } }));
    return true;
  },
  buySuit: (id) => {
    const s = SUITS.find((x) => x.id === id), game = useGame.getState();
    if (!s || s.plus || get().owned.includes(id) || game.cheddar < s.price) return false;
    game.reward({ cheddar: -s.price });
    set((x) => ({ owned: [...x.owned, id] }));
    return get().suitUp(id);
  },
  become: (id) => {
    const l = legendById(id), key = `legend:${id}`, game = useGame.getState(); if (!l) return false;
    if (l.price && !get().owned.includes(key)) { if (game.cheddar < l.price) return false; game.reward({ cheddar: -l.price }); set((x) => ({ owned: [...x.owned, key] })); }
    set((x) => ({ look: { ...x.look, ...l.look, suit: "classic" } })); return true;
  },
}), {
  name: "capestreet-hero",
  merge: (saved, now) => { const s = (saved ?? {}) as Partial<HeroState>; return { ...now, ...s, look: cleanLook(s.look ?? now.look), owned: Array.isArray(s.owned) ? s.owned : [] }; },
}));

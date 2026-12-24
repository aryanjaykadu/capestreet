import { kept } from "./lib/kept";
import { PERKS, endOf, type Cape } from "./data/capes";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { FREE_ITEMS, ITEMS, PRICES, itemById, levelOf, questsFor, type QuestKind, type Slot } from "./data/items";
import { STOPS, type Lesson } from "./data/course";
import { gradeOf, remember, type Answered, type Gut, type Mems, type Sure } from "./mind/engine";
import { COIN, record, type Call } from "./calls/engine";
import { newBook, newMarket, trade, type Book, type Market } from "./lib/market";

export const MAX_HEARTS = 5;
export const HEART_MS = 20 * 60_000;
export const TRIAL_MS = 7 * 86_400_000;

export const dayKey = (t = Date.now()) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export type PaletteId = "sorbet" | "blueberry" | "magenta" | "pistachio" | "butter" | "own";
export interface ActRecord { scene: string; title: string; bluff: number; at: number; }
/** A question someone got wrong. `seed` rebuilds a freshly made one, and `sure` is how confident they were. */
export interface MistakeRef { lesson: string; i: number; seed?: number; sure?: Sure; }
/** Enough to compare your latest answers with your first ones for a long time. About 35 kB. */
const KEEP_GUT = 1000;
export interface Settings { palette: PaletteId; /** The hue behind the "own" palette, 0 to 360. */ own: number; mode: "auto" | "light" | "dark"; volume: number; /** Music in games, 0 to 1. */ music: number; haptics: boolean; /** How strong haptics feel, 0 to 1. */ buzz: number; /** What the sound effects are made of. */ kit?: "toybox" | "glass" | "arcade"; /** A nudge in the evening when today's goal isn't done. Phone app only. */ remind?: boolean; /** The app's language. */ lang: string; /** Which design the app wears. */ skin: "auto" | "material" | "glass"; calm: boolean; goal: number; /** Ask how sure you are before each answer. */ gut: boolean; icon: string; /** The sky a Cosmic Cape holder has chosen: an hour, or nothing for the real one. */ sky?: number; /** Black and white, like a 1920s cartoon. */ film?: boolean; air?: "clear" | "rain" | "snow"; }

interface Data {
  onboarded: boolean; fund: string; why: string;
  xp: number; cheddar: number;
  hearts: number; heartsAt: number;
  streak: number; bestStreak: number; lastDay: string; stopLoss: number; boostUntil: number;
  done: Record<string, number>; chests: Record<string, true>;
  daily: Record<string, number>;
  quest: { day: string; got: Partial<Record<QuestKind, number>>; claimed: string[] };
  chestDay: string;
  owned: string[]; outfit: Record<Slot, string>; body: { ears: number; horns: number; cheeks: number };
  settings: Settings;
  /** Which cape, and until when. */ cape: Cape; plusUntil: number; plusVia: "" | "trial" | "stripe"; trialUsed: boolean; claimed: string[];
  /** Under 13: no ads, no buying, no chat. `cap` is a daily limit in minutes a grown-up can set, 0 for none. */ kid: boolean; cap: number; more: { day: string; n: number }; used: { day: string; n: number }; ears: boolean;
  badges: Record<string, number>;
  mistakes: MistakeRef[];
  /** How well each skill is sticking, what Pip has been taught, and confidence against results. */
  mem: Mems; taught: Mems; gut: Gut[];
  calls: Call[];
  /** The tiles on the Learn page, in order. */
  widgets: string[];
  book: Book; market: Market; missions: string[];
  acts: ActRecord[]; forged: Lesson[];
  ai: { day: string; act: number; forge: number };
  /** Ads watched for a reward today. */
  ads: { day: string; n: number };
}

export interface FinishResult { xp: number; cheddar: number; levelUp: number | null; streakUp: boolean; streak: number; badges: string[]; heart: boolean; }
export interface FinishInput { id: string; mode: "lesson" | "boss" | "practice" | "forged"; right: number; total: number; bestCombo: number; }

interface Actions {
  set: (p: Partial<Data>) => void;
  tune: (p: Partial<Settings>) => void;
  loseHeart: () => void;
  finish: (r: FinishInput) => FinishResult;
  openPathChest: (id: string) => number;
  openDailyChest: () => number;
  claimQuest: (id: string) => number;
  buy: (what: "hearts" | "stopLoss" | "boost") => boolean;
  buyItem: (id: string) => boolean;
  wear: (id: string) => void;
  startTrial: () => boolean;
  grant: (session: string, kind: string, cheddar: number, cape?: 1 | 2 | 3) => boolean;
  miss: (m: MistakeRef) => void;
  fixed: (m: MistakeRef) => void;
  /** Files one sitting's first tries into memory. */
  study: (answers: Answered[]) => void;
  /** Files an explanation given to Pip. */
  teach: (idea: string, grade: 1 | 2 | 3 | 4) => void;
  /** Skips the levels a placement check says are already known. */
  place: (rows: { id: string; skip: number }[], shots: { right: boolean; sure: Sure }[]) => void;
  /** Locks in a forecast. One per market per day. */
  addCall: (c: Call) => boolean;
  /** Files settled forecasts and pays for the ones that beat a coin. */
  closeCalls: (settled: Call[]) => void;
  doTrade: (side: "buy" | "sell", sym: string, qty: number, price: number) => boolean;
  claimMission: (id: string, pay: number) => void;
  spendAi: (kind: "act" | "forge") => boolean;
  refundAi: (kind: "act" | "forge", paid: boolean) => void;
  addAct: (r: ActRecord) => string[];
  addForged: (l: Lesson) => void;
  /** Pay out XP and cheddar from any part of the app. `quest` bumps a daily quest. */
  reward: (r: { xp?: number; cheddar?: number; quest?: QuestKind; badge?: string }) => void;
  reset: () => void;
}

export const fresh = (): Data => ({
  onboarded: false, fund: "", why: "",
  xp: 0, cheddar: 50, hearts: MAX_HEARTS, heartsAt: Date.now(),
  streak: 0, bestStreak: 0, lastDay: "", stopLoss: 1, boostUntil: 0,
  done: {}, chests: {}, daily: {},
  quest: { day: "", got: {}, claimed: [] }, chestDay: "",
  owned: [...FREE_ITEMS], outfit: { head: "horns", eyes: "noeyes", neck: "tie", fur: "sky", back: "office" },
  body: { ears: 50, horns: 50, cheeks: 50 },
  settings: { palette: "sorbet", own: 300, mode: "light", volume: 0.6, music: 0.3, haptics: true, buzz: 0.8, lang: "en", skin: "auto", calm: false, goal: 30, gut: true, icon: "classic" },
  cape: 0, plusUntil: 0, plusVia: "", trialUsed: false, claimed: [], kid: false, cap: 0, more: { day: "", n: 0 }, used: { day: "", n: 0 }, ears: false,
  badges: {}, mistakes: [], mem: {}, taught: {}, gut: [], calls: [],
  widgets: ["ask", "recall", "goal", "call", "idea", "gut", "pip", "market"],
  book: newBook(), market: newMarket(), missions: [],
  acts: [], forged: [], ai: { day: "", act: 0, forge: 0 }, ads: { day: "", n: 0 },
});

type Worn = Pick<Data, "plusUntil"> & Partial<Pick<Data, "cape" | "kid">>;
/** A Cosmic Cape covers everyone on the device, so it's kept outside any one person's save. */
const FAMILY = "capestreet-family"; let family = 0; try { family = Number(localStorage.getItem(FAMILY)) || 0; } catch { /* private mode */ }
const cover = (until: number) => { family = Math.max(family, until); try { localStorage.setItem(FAMILY, String(family)); } catch { /* private mode */ } };
/** The cape someone is wearing right now. Members from before there were tiers wear Gold, and under-13s get Red for free. */
export const capeOf = (s: Worn, now = Date.now()): Cape => Math.max(s.plusUntil > now ? s.cape || 2 : 0, family > now ? 2 : 0, s.kid ? 1 : 0) as Cape;
export const isPlus = (s: Worn, now = Date.now()) => capeOf(s, now) > 0;

/** Hearts refill by the clock, so the live number is worked out rather than stored. */
export function heartsNow(s: Pick<Data, "hearts" | "heartsAt">, now = Date.now()) {
  if (s.hearts >= MAX_HEARTS) return { hearts: MAX_HEARTS, nextIn: 0 };
  const gained = Math.max(0, Math.floor((now - s.heartsAt) / HEART_MS));
  const hearts = Math.min(MAX_HEARTS, s.hearts + gained);
  return { hearts, nextIn: hearts >= MAX_HEARTS ? 0 : HEART_MS - ((now - s.heartsAt) % HEART_MS) };
}

/** The streak someone still has today, allowing for missed days and stop-losses. */
export function streakNow(s: Pick<Data, "streak" | "lastDay" | "stopLoss">, today = dayKey()) {
  if (!s.lastDay) return 0;
  const missed = daysBetween(s.lastDay, today) - 1;
  return missed <= s.stopLoss ? s.streak : 0;
}

export const nextStop = (done: Record<string, number>, chests: Record<string, true>) =>
  STOPS.findIndex((s) => (s.kind === "chest" ? !chests[s.id] : !(s.id in done)));

const same = (a: MistakeRef, b: MistakeRef) => a.lesson === b.lesson && a.i === b.i && (a.seed ?? 0) === (b.seed ?? 0);
const todayQuest = (q: Data["quest"]) => (q.day === dayKey() ? q : { day: dayKey(), got: {}, claimed: [] });
const bump = (q: Data["quest"], add: Partial<Record<QuestKind, number>>, best: Partial<Record<QuestKind, number>> = {}) => {
  const now = todayQuest(q);
  const got = { ...now.got };
  for (const [k, v] of Object.entries(add)) got[k as QuestKind] = (got[k as QuestKind] ?? 0) + v;
  for (const [k, v] of Object.entries(best)) got[k as QuestKind] = Math.max(got[k as QuestKind] ?? 0, v);
  return { ...now, got };
};

export const useGame = create<Data & Actions>()(
  persist(
    (set, get) => {
      const award = (ids: string[]) => {
        const have = get().badges;
        const fresh = ids.filter((id) => !(id in have));
        if (fresh.length) set({ badges: { ...have, ...Object.fromEntries(fresh.map((id) => [id, Date.now()])) } });
        return fresh;
      };
      return {
        ...fresh(),
        set: (p) => set(p),
        tune: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),

        loseHeart: () => set((s) => {
          if (isPlus(s)) return s;
          const now = Date.now();
          const { hearts } = heartsNow(s, now);
          // Keep the partial progress towards the next heart when one is already refilling.
          const heartsAt = hearts >= MAX_HEARTS ? now : now - ((now - s.heartsAt) % HEART_MS);
          return { hearts: Math.max(0, hearts - 1), heartsAt };
        }),

        finish: ({ id, mode, right, total, bestCombo }) => {
          const s = get();
          const now = Date.now(), today = dayKey(now);
          const perfect = right === total;
          const repeat = id in s.done;
          const base = mode === "boss" ? 30 : mode === "practice" ? 8 : repeat ? 8 : 15;
          const boosted = s.boostUntil > now;
          const xp = Math.round((base + (perfect ? 5 : 0) + Math.min(5, Math.floor(bestCombo / 3))) * (boosted ? 2 : 1));
          const cheddar = (mode === "boss" ? 25 : mode === "practice" ? 6 : repeat ? 4 : 12) + (perfect ? 5 : 0);

          let { streak, stopLoss } = s;
          const streakUp = s.lastDay !== today;
          if (streakUp) {
            const live = streakNow(s, today);
            if (live && s.lastDay) stopLoss -= Math.max(0, daysBetween(s.lastDay, today) - 1);
            streak = live + 1;
          }
          const before = levelOf(s.xp).level, after = levelOf(s.xp + xp).level;
          const live = heartsNow(s, now);
          const heart = mode === "practice" && live.hearts < MAX_HEARTS && !isPlus(s, now);
          const done = mode === "lesson" || mode === "boss" ? { ...s.done, [id]: Math.max(s.done[id] ?? 0, right / total) } : s.done;

          set({
            xp: s.xp + xp, cheddar: s.cheddar + cheddar, done, streak, stopLoss,
            bestStreak: Math.max(s.bestStreak, streak), lastDay: today,
            daily: { ...s.daily, [today]: (s.daily[today] ?? 0) + xp },
            quest: bump(s.quest, { xp, lesson: mode === "practice" ? 0 : 1, perfect: perfect ? 1 : 0, practice: mode === "practice" ? 1 : 0 }, { combo: bestCombo }),
            ...(heart ? { hearts: live.hearts + 1, heartsAt: now - ((now - s.heartsAt) % HEART_MS) } : {}),
          });
          const badges = award([
            "first", ...(perfect ? ["perfect"] : []), ...(streak >= 3 ? ["streak3"] : []), ...(streak >= 7 ? ["streak7"] : []),
            ...(mode === "boss" ? ["boss"] : []), ...(id === "u7boss" ? ["quant"] : []), ...(s.cheddar + cheddar >= 500 ? ["rich"] : []),
          ]);
          return { xp, cheddar, levelUp: after > before ? after : null, streakUp, streak, badges, heart };
        },

        openPathChest: (id) => {
          const s = get();
          if (s.chests[id]) return 0;
          const pay = 25 + (id.charCodeAt(1) - 48) * 5;
          set({ chests: { ...s.chests, [id]: true }, cheddar: s.cheddar + pay });
          return pay;
        },
        openDailyChest: () => {
          const s = get();
          if (s.chestDay === dayKey()) return 0;
          const pay = (20 + Math.floor(Math.random() * 21)) * PERKS[capeOf(s)].chest;
          set({ chestDay: dayKey(), cheddar: s.cheddar + pay });
          return pay;
        },
        claimQuest: (id) => {
          const s = get();
          const q = todayQuest(s.quest);
          const quest = questsFor(q.day).find((x) => x.id === id);
          if (!quest || q.claimed.includes(id) || (q.got[quest.kind] ?? 0) < quest.goal) return 0;
          set({ quest: { ...q, claimed: [...q.claimed, id] }, cheddar: s.cheddar + quest.pay });
          return quest.pay;
        },

        buy: (what) => {
          const s = get();
          const price = PRICES[what];
          if (s.cheddar < price) return false;
          if (what === "hearts" && (heartsNow(s).hearts >= MAX_HEARTS || isPlus(s))) return false;
          if (what === "stopLoss" && s.stopLoss >= 3) return false;
          const now = Date.now();
          set({
            cheddar: s.cheddar - price,
            ...(what === "hearts" ? { hearts: MAX_HEARTS, heartsAt: now } : {}),
            ...(what === "stopLoss" ? { stopLoss: s.stopLoss + 1 } : {}),
            ...(what === "boost" ? { boostUntil: Math.max(now, s.boostUntil) + 15 * 60_000 } : {}),
          });
          return true;
        },
        buyItem: (id) => {
          const s = get(), item = itemById(id);
          if (s.owned.includes(id) || item.plus || s.cheddar < item.price) return false;
          const owned = [...s.owned, id];
          set({ owned, cheddar: s.cheddar - item.price, outfit: { ...s.outfit, [item.slot]: id } });
          if (owned.filter((o) => ITEMS.some((i) => i.id === o && i.price > 0)).length >= 3) award(["dressed"]);
          return true;
        },
        wear: (id) => set((s) => {
          const item = itemById(id);
          return s.owned.includes(id) || (item.plus && capeOf(s) > 1) ? { outfit: { ...s.outfit, [item.slot]: id } } : s;
        }),

        startTrial: () => {
          const s = get();
          if (s.trialUsed || s.kid || capeOf(s) > 1) return false;
          set({ trialUsed: true, cape: 2, plusUntil: Date.now() + TRIAL_MS, plusVia: "trial" });
          return true;
        },
        grant: (session, kind, cheddar, cape = 2) => {
          const s = get();
          if (s.claimed.includes(session)) return false;
          set({
            claimed: [...s.claimed, session], cheddar: s.cheddar + cheddar,
            ...(kind === "plus" ? { cape, plusUntil: endOf(Date.now(), { cape: s.plusUntil > Date.now() ? s.cape || 2 : 0, until: s.plusUntil }, cape, s.plusVia === "stripe"), plusVia: "stripe" as const } : {}),
          });
          if (kind === "plus" && cape === 3) cover(get().plusUntil);
          return true;
        },

        miss: (m) => set((s) => ({ mistakes: [m, ...s.mistakes.filter((x) => !same(x, m))].slice(0, 40) })),
        fixed: (m) => set((s) => ({ mistakes: s.mistakes.filter((x) => !same(x, m)) })),
        study: (answers) => set((s) => {
          const now = Date.now(), mem = { ...s.mem };
          for (const key of new Set(answers.map((a) => a.key))) if (key) mem[key] = remember(mem[key], gradeOf(answers.filter((a) => a.key === key)), now);
          const gut = answers.flatMap((a): Gut[] => (a.sure === undefined ? [] : [{ s: a.sure, ok: a.right ? 1 : 0, at: now }]));
          return { mem, gut: [...s.gut, ...gut].slice(-KEEP_GUT) };
        }),
        place: (rows, shots) => set((s) => {
          const now = Date.now(), done = { ...s.done }, mem = { ...s.mem };
          for (const r of rows) {
            // Placed levels count as cleared, never as perfect, and earn nothing.
            for (let i = 1; i <= r.skip; i++) done[`${r.id}:${i}`] ??= 0.8;
            if (r.skip && !mem[r.id]) mem[r.id] = remember(undefined, r.skip === 10 ? 3 : 2, now);
          }
          return { done, mem, gut: [...s.gut, ...shots.map((x): Gut => ({ s: x.sure, ok: x.right ? 1 : 0, at: now }))].slice(-KEEP_GUT) };
        }),
        teach: (idea, grade) => set((s) => ({ taught: { ...s.taught, [idea]: remember(s.taught[idea], grade, Date.now()) } })),

        addCall: (c) => {
          const s = get();
          if (s.calls.some((x) => x.id === c.id)) return false;
          set({ calls: [c, ...s.calls].slice(0, 200) });
          get().reward({ xp: 5 });
          return true;
        },
        closeCalls: (settled) => {
          const s = get(), by = new Map(settled.map((c) => [c.id, c]));
          const pay = s.calls.reduce((n, c) => { const d = by.get(c.id); return d?.score !== undefined && c.score === undefined ? n + Math.max(0, Math.round((d.score - COIN) / 2.5)) : n; }, 0);
          set({ calls: s.calls.map((c) => (c.score === undefined ? by.get(c.id) ?? c : c)), cheddar: s.cheddar + pay });
          const r = record(get().calls);
          if (r.n >= 20 && r.score > COIN) award(["caller"]);
        },

        doTrade: (side, sym, qty, price) => {
          const s = get();
          const book = trade(s.book, side, sym, qty, price);
          if (!book) return false;
          set({ book, quest: bump(s.quest, { trade: 1 }) });
          if (book.trades.length >= 5) award(["trader"]);
          return true;
        },
        claimMission: (id, pay) => set((s) => (s.missions.includes(id) ? s : { missions: [...s.missions, id], cheddar: s.cheddar + pay })),

        spendAi: (kind) => {
          const s = get();
          const ai = s.ai.day === dayKey() ? s.ai : { day: dayKey(), act: 0, forge: 0 };
          const free = isPlus(s) || ai[kind] < 1;
          if (!free && s.cheddar < PRICES[kind]) return false;
          set({ ai: { ...ai, [kind]: ai[kind] + 1 }, cheddar: free ? s.cheddar : s.cheddar - PRICES[kind] });
          return true;
        },
        refundAi: (kind, paid) => set((s) => ({ ai: { ...s.ai, [kind]: Math.max(0, s.ai[kind] - 1) }, cheddar: s.cheddar + (paid ? PRICES[kind] : 0) })),
        addAct: (r) => {
          const s = get();
          const today = dayKey();
          set({
            acts: [r, ...s.acts].slice(0, 20), xp: s.xp + 25, cheddar: s.cheddar + 15,
            daily: { ...s.daily, [today]: (s.daily[today] ?? 0) + 25 }, quest: bump(s.quest, { xp: 25, act: 1 }),
          });
          return award(["act", ...(r.bluff < 25 ? ["legit"] : [])]);
        },
        addForged: (l) => { set((s) => ({ forged: [l, ...s.forged].slice(0, 12) })); award(["forge"]); },
        reward: ({ xp = 0, cheddar = 0, quest, badge }) => {
          const s = get(), today = dayKey();
          set({ xp: s.xp + xp, cheddar: Math.max(0, s.cheddar + cheddar), daily: { ...s.daily, [today]: (s.daily[today] ?? 0) + xp }, quest: bump(s.quest, { ...(xp ? { xp } : {}), ...(quest ? { [quest]: 1 } : {}) }) });
          if (badge) award([badge]);
        },
        reset: () => set(fresh()),
      };
    },
    { name: "capestreet-v1", merge: (saved, now) => { const v = kept(saved, now) as Partial<typeof now>, isActs = (x: unknown): x is ActRecord[] => Array.isArray(x) && x.length > 0 && typeof x[0] === "object" && x[0] !== null && "bluff" in x[0] && "scene" in x[0]; /* Role-play scenes were saved under another name once. */ return { ...now, ...v, acts: v.acts ?? Object.values(v).find(isActs) ?? [], ai: { ...now.ai, ...v.ai }, settings: { ...now.settings, ...v.settings } }; } },
  ),
);

/** What the next AI session costs right now: 0 when it's free. */
export function aiPrice(s: Pick<Data, "ai"> & Worn, kind: "act" | "forge") {
  if (isPlus(s)) return 0;
  return s.ai.day === dayKey() && s.ai[kind] >= 1 ? PRICES[kind] : 0;
}

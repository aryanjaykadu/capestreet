import { create } from "zustand";
import { persist } from "zustand/middleware";
import { dayKey, useGame } from "../store";
import { useNav } from "../nav";
import { skillsFor, type GameId } from "./ids";
import { GAMES } from "./index";

interface PlayState { best: Record<string, number>; plays: Record<string, number>; paid: Record<string, string>; daily: Record<string, number>; cases: Record<string, number>; }
export const usePlay = create<PlayState>()(persist((): PlayState => ({ best: {}, plays: {}, paid: {}, daily: {}, cases: {} }), { name: "capestreet-play" }));

export const stars = (s: number | undefined) => (s === undefined ? 0 : s >= 0.93 ? 3 : s >= 0.78 ? 2 : s >= 0.55 ? 1 : 0);
/** The same game and the same numbers for everyone, every day. */
export function dailyGame(now = Date.now()) { const n = Math.floor(now / 864e5); return { game: GAMES[(n * 7) % GAMES.length], seed: `daily:${dayKey()}` }; }

/** Saves a score, teaches the memory engine, and pays out in full once a day for each game. */
export function scoreGame(id: GameId, score: number, daily: boolean, tag?: string) {
  const s = usePlay.getState(), today = dayKey(), first = s.paid[id] !== today, bonus = daily && s.daily[today] === undefined;
  const xp = first || bonus ? Math.round((6 + 14 * score) * (bonus ? 2 : 1)) : 2, cheddar = first || bonus ? Math.round(12 * score * (bonus ? 2 : 1)) : 0;
  usePlay.setState({ best: { ...s.best, [id]: Math.max(s.best[id] ?? 0, score) }, plays: { ...s.plays, [id]: (s.plays[id] ?? 0) + 1 }, paid: { ...s.paid, [id]: today }, ...(bonus ? { daily: { ...s.daily, [today]: score } } : {}) });
  const g = useGame.getState(), known = skillsFor(id), key = known.find((k) => k.endsWith(`.${tag}`)) ?? known.find((k) => k in g.mem);
  if (key && key in g.mem) g.study([{ key, right: score >= 0.6, sure: undefined }]);
  g.reward({ xp, cheddar });
  if (bonus) useNav.getState().open({ toast: "Daily challenge done. Double pay." });
  return { xp, cheddar, record: score > (s.best[id] ?? 0) };
}

/** Closing a case pays once. Beating your own score pays the difference. */
export function scoreCase(c: { id: string; skills: string[] }, score: number) {
  const s = usePlay.getState(), before = s.cases[c.id], gain = Math.max(0, score - (before ?? 0)), xp = before === undefined ? Math.round(20 + 30 * score) : Math.round(30 * gain), cheddar = Math.round(40 * gain);
  usePlay.setState({ cases: { ...s.cases, [c.id]: Math.max(before ?? 0, score) } });
  const g = useGame.getState(), known = c.skills.filter((k) => k in g.mem);
  if (known.length) g.study(known.map((key) => ({ key, right: score >= 0.55, sure: undefined })));
  g.reward({ xp, cheddar }); return { xp, cheddar };
}

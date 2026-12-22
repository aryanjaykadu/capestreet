import { useHero } from "../hero/store";
import { CAST, type Who } from "../components/Cast";
import { dayKey } from "../store";

/** The weekly board. These are the app's own characters on fixed schedules, not other players. */
const PACE: Record<Who, number> = { sigma: 74, vix: 52, grizz: 41, hog: 33, duck: 22, nana: 14, cat: 9 };

export function weekStart(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}
export function weekDays(now = new Date()) {
  const s = weekStart(now);
  return Array.from({ length: 7 }, (_, i) => dayKey(new Date(s.getFullYear(), s.getMonth(), s.getDate() + i, 12).getTime()));
}
export function rivals(g: { daily: Record<string, number>; fund: string }) {
  const now = Date.now(), start = weekStart().getTime();
  const elapsed = (now - start) / 86_400_000;
  const seed = Math.floor(start / 604_800_000);
  const rows: { name: string; xp: number; who: Who | null; rank: number }[] = (Object.keys(PACE) as Who[]).map((who, i) => {
    const wobble = 0.8 + (((seed * 7 + i * 13) % 10) / 10) * 0.45;
    return { name: CAST[who].name, who, xp: Math.round(PACE[who] * wobble * elapsed), rank: 0 };
  });
  rows.push({ name: `${useHero.getState().name || "You"} (you)`, who: null, xp: weekDays().reduce((n, d) => n + (g.daily[d] ?? 0), 0), rank: 0 });
  return rows.sort((a, b) => b.xp - a.xp).map((r, i) => ({ ...r, rank: i + 1 }));
}

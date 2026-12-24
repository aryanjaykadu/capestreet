import type { Exercise } from "../data/course";

const FIXED: Partial<Record<Exercise["t"], number>> = { swipe: 4, build: 9, match: 12, tap: 14, slide: 34, formula: 40, code: 60 };
/** How much there is to juggle in a question. Round numbers and short sentences come out low, and so do cards with nothing to work out. */
export function effort(e: Exercise): number {
  if (e.t !== "pick" && e.t !== "num") return FIXED[e.t] ?? 0;
  const s = `${e.q} ${e.why}`, digits = (s.match(/\d[\d,.]*/g) ?? []).reduce((n, x) => n + x.replace(/[^\d]/g, "").replace(/^0+|0+$/g, "").length ** 2, 0), end = e.t === "pick" ? e.opts[e.a] : String(e.a);
  // A sum that comes out as nothing teaches nothing.
  return digits + s.length / 14 + (/^\D*0(\.0+)?\D*$/.test(end) ? 9 : 0);
}

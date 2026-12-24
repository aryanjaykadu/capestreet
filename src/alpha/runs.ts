import { build } from "./ops";
import { practiceMarket } from "./market";
import { simulate, type Report } from "./sim";

const kept = new Map<string, Report>();
/** A signal's result on the practice market. The last 40 are remembered, because saved signals and rivals are asked for again and again. */
export function reportOf(src: string): Report { const had = kept.get(src); if (had) { kept.delete(src); kept.set(src, had); return had; } const p = practiceMarket(), r = simulate(p, build(src).run(p)); kept.set(src, r); if (kept.size > 40) kept.delete(kept.keys().next().value!); return r; }
/** Day by day results, or an empty list if it no longer runs. */
export function dailyOf(src: string): number[] { try { return reportOf(src).daily; } catch { return []; } }

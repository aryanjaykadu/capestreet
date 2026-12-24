const list = Array.isArray, box = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !list(v);
/** Whether a saved value can stand in for the one the app starts with. Only clear mismatches fail, so nobody loses progress over a small change. */
const fits = (saved: unknown, start: unknown) => (list(start) ? list(saved) || saved === null : box(start) ? box(saved) || saved === null : typeof start === "number" ? (typeof saved === "number" && Number.isFinite(saved)) || saved === null : typeof start === "string" || typeof start === "boolean" ? typeof saved !== "object" || saved === null : typeof start !== "function");
/** Puts a save back over the starting values. A damaged field falls back to its start instead of stopping the app. */
export function kept<T>(saved: unknown, now: T): T {
  if (!box(saved)) return now; const start = now as Record<string, unknown>;
  return { ...now, ...Object.fromEntries(Object.entries(saved).filter(([k, v]) => k !== "__proto__" && (!Object.hasOwn(start, k) || fits(v, start[k])))) };
}

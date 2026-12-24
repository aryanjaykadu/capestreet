/** Small sums shared by the graph and focus gyms. No screen code here. */
export const sum = (x: number[]) => x.reduce((a, b) => a + b, 0);
export const mean = (x: number[]) => (x.length ? sum(x) / x.length : 0);
/** The value a share `q` of the way through the sorted list. */
export function spot(x: number[], q: number) { if (!x.length) return 0; const s = [...x].sort((a, b) => a - b), at = (s.length - 1) * Math.max(0, Math.min(1, q)), i = Math.floor(at); return s[i] + (s[Math.min(s.length - 1, i + 1)] - s[i]) * (at - i); }
/** How closely two lists move together, from −1 to 1. */
export function link(x: number[], y: number[]) { const a = mean(x), b = mean(y); let xy = 0, xx = 0, yy = 0; x.forEach((v, i) => { xy += (v - a) * (y[i] - b); xx += (v - a) ** 2; yy += (y[i] - b) ** 2; }); return xx && yy ? xy / Math.sqrt(xx * yy) : 0; }
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** A tidy step for an axis: 1, 2 or 5 with zeros after it. */
export function tidy(span: number, parts = 5) { const raw = Math.max(1e-9, span) / parts, p = 10 ** Math.floor(Math.log10(raw)), k = raw / p; return (k <= 1 ? 1 : k <= 2 ? 2 : k <= 5 ? 5 : 10) * p; }
export function ticks(lo: number, hi: number, parts = 5) { const s = tidy(hi - lo, parts), out: number[] = []; for (let v = Math.ceil(lo / s - 1e-9) * s; v <= hi + s * 1e-6; v += s) out.push(+v.toFixed(6)); return out; }
export const say = (n: number, cur = "") => `${n < 0 ? "−" : ""}${cur}${Math.abs(n).toLocaleString(cur === "₹" ? "en-IN" : "en-US", { maximumFractionDigits: 1 })}`;
/** How the picks are worded: 1st, 2nd, 3rd. */
export const nth = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;

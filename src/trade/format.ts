import type { Quote } from "./feed";
const SIGN: Record<string, string> = { USD: "$", INR: "₹", GBP: "£", EUR: "€", JPY: "¥" };
/** An index is a level, not a price, so it gets no currency sign. */
export function money(n: number, cur = "USD", index = false) {
  const a = Math.abs(n), d = a >= 1000 ? (cur === "JPY" ? 0 : 2) : a >= 1 ? 2 : a >= 0.01 ? 4 : 6;
  const v = a.toLocaleString("en-US", { minimumFractionDigits: Math.min(d, 2), maximumFractionDigits: d });
  return `${n < 0 ? "−" : ""}${index ? "" : cur === "GBp" ? "" : SIGN[cur] ?? `${cur} `}${v}${cur === "GBp" && !index ? "p" : ""}`;
}
export const change = (n: number) => `${n < 0 ? "−" : "+"}${Math.abs(n).toFixed(2)}%`;
export const gain = (n: number) => `${n < 0 ? "−" : "+"}$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const qty = (n: number) => { const a = Math.abs(n); return a.toLocaleString("en-US", { maximumFractionDigits: a >= 100 ? 2 : a >= 1 ? 4 : 6 }); };
export const when = (t: number) => { const d = new Date(t), today = new Date().toDateString() === d.toDateString(); return today ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : d.toLocaleDateString([], { month: "short", day: "numeric" }) + ", " + d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); };
export type Freshness = { label: string; tone: "live" | "slow" | "shut"; detail: string };
export function freshness(q: Quote, stream: boolean): Freshness {
  if (q.live) return stream ? { label: "Live", tone: "live", detail: `${q.source}, trading around the clock` } : { label: "Reconnecting", tone: "slow", detail: `${q.source}, last price ${when(q.at)}` };
  if (q.open) return { label: "Delayed", tone: "slow", detail: `${q.source}, ${when(q.at)}, market open` };
  return { label: "Last close", tone: "shut", detail: `${q.source}, ${when(q.at)}${q.opensAt && q.opensAt > Date.now() ? `, opens ${when(q.opensAt)}` : ", market closed"}` };
}

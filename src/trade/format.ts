import type { Quote } from "./feed";

/** Every currency an account can be opened in. `scale` turns a dollar-sized amount into a sensible round one. */
export interface Currency { id: string; sign: string; name: string; loc: string; scale: number; home: string; }
export const CURRENCIES: Currency[] = [
  { id: "INR", sign: "₹", name: "Indian rupee", loc: "en-IN", scale: 100, home: "Kolkata|Calcutta" }, { id: "USD", sign: "$", name: "US dollar", loc: "en-US", scale: 1, home: "America/New_York|Chicago|Denver|Los_Angeles" },
  { id: "EUR", sign: "€", name: "Euro", loc: "en-US", scale: 1, home: "Paris|Berlin|Madrid|Rome|Amsterdam|Dublin|Vienna|Brussels|Lisbon|Athens|Helsinki" }, { id: "GBP", sign: "£", name: "British pound", loc: "en-GB", scale: 1, home: "London" },
  { id: "JPY", sign: "¥", name: "Japanese yen", loc: "en-US", scale: 100, home: "Tokyo" }, { id: "AED", sign: "AED ", name: "UAE dirham", loc: "en-US", scale: 5, home: "Dubai" }, { id: "SGD", sign: "S$", name: "Singapore dollar", loc: "en-US", scale: 1, home: "Singapore" },
  { id: "AUD", sign: "A$", name: "Australian dollar", loc: "en-US", scale: 1, home: "Australia" }, { id: "CAD", sign: "C$", name: "Canadian dollar", loc: "en-US", scale: 1, home: "Toronto|Vancouver" }, { id: "CHF", sign: "CHF ", name: "Swiss franc", loc: "en-US", scale: 1, home: "Zurich" },
  { id: "CNY", sign: "CN¥", name: "Chinese yuan", loc: "en-US", scale: 10, home: "Shanghai" }, { id: "HKD", sign: "HK$", name: "Hong Kong dollar", loc: "en-US", scale: 10, home: "Hong_Kong" }, { id: "SAR", sign: "SAR ", name: "Saudi riyal", loc: "en-US", scale: 5, home: "Riyadh" },
  { id: "ZAR", sign: "R", name: "South African rand", loc: "en-US", scale: 10, home: "Johannesburg" }, { id: "BRL", sign: "R$", name: "Brazilian real", loc: "en-US", scale: 5, home: "Sao_Paulo" }, { id: "KRW", sign: "₩", name: "South Korean won", loc: "en-US", scale: 1000, home: "Seoul" },
];
const BY = new Map(CURRENCIES.map((c) => [c.id, c]));
export const currency = (id = "USD"): Currency => BY.get(id) ?? { id, sign: `${id} `, name: id, loc: "en-US", scale: 1, home: "" };
/** A guess from the clock on this device. Nothing is looked up online. */
export const homeCurrency = () => { const z = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ""; return CURRENCIES.find((c) => c.home.split("|").some((h) => z.includes(h)))?.id ?? "USD"; };
const flat = (cur: string) => cur === "JPY" || cur === "KRW";

/** Some prices are quoted in pence or US cents. Everything else is already in whole units. */
export const minor = (cur: string): [base: string, per: number] => (cur === "GBp" ? ["GBP", 100] : cur === "USX" ? ["USD", 100] : [cur, 1]);
/** An index is a level, not a price, so it gets no currency sign. */
export function money(n: number, cur = "USD", index = false) {
  const c = currency(cur), a = Math.abs(n), d = a >= 1000 ? (flat(cur) ? 0 : 2) : a >= 1 ? 2 : a >= 0.01 ? 4 : a ? 6 : 2;
  const v = a.toLocaleString(c.loc, { minimumFractionDigits: Math.min(d, 2), maximumFractionDigits: d });
  return `${n < 0 ? "−" : ""}${index || cur === "GBp" || cur === "USX" ? "" : c.sign}${v}${index ? "" : cur === "GBp" ? "p" : cur === "USX" ? "¢" : ""}`;
}
/** A total, to the penny or rounded. */
export const cash = (n: number, cur = "USD", digits = 2) => { const c = currency(cur), d = flat(cur) ? 0 : digits; return `${n < 0 && Math.abs(n) >= 0.5 * 10 ** -d ? "−" : ""}${c.sign}${Math.abs(n).toLocaleString(c.loc, { minimumFractionDigits: d, maximumFractionDigits: d })}`; };
/** Lakh and crore for rupees, thousand and million for the rest. */
export function brief(n: number, cur = "USD", sign = true) {
  const a = Math.abs(n), s = `${n < 0 ? "−" : ""}${sign ? currency(cur).sign : ""}`, f = (x: number) => x.toLocaleString("en-US", { maximumFractionDigits: x >= 100 ? 0 : x >= 10 ? 1 : 2 });
  const steps: [number, string][] = cur === "INR" ? [[1e7, " crore"], [1e5, " lakh"], [1e3, "K"]] : [[1e12, "T"], [1e9, "B"], [1e6, "M"], [1e3, "K"]];
  const [by, tail] = steps.find(([x]) => a >= x) ?? [1, ""];
  return `${s}${f(a / by)}${tail}`;
}
export const change = (n: number) => `${Math.abs(n) < 0.005 ? "" : n < 0 ? "−" : "+"}${Math.abs(n).toFixed(2)}%`;
export const gain = (n: number, cur = "USD") => `${Math.abs(n) < 0.005 ? "" : n < 0 ? "−" : "+"}${cash(Math.abs(n), cur, Math.abs(n) >= 1e5 ? 0 : 2)}`;
export const tone = (n: number) => (Math.abs(n) < 0.005 ? "tr-dim" : n > 0 ? "tr-up" : "tr-down");
export const qty = (n: number) => { const a = Math.abs(n); return a.toLocaleString("en-US", { maximumFractionDigits: a >= 100 ? 2 : a >= 1 ? 4 : 6 }); };
export const when = (t: number) => { const d = new Date(t), today = new Date().toDateString() === d.toDateString(); return today ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : d.toLocaleDateString([], { month: "short", day: "numeric" }) + ", " + d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); };
const span = (ms: number) => { const m = Math.max(1, Math.round(ms / 60_000)), h = Math.floor(m / 60); return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : h ? `${h}h ${m % 60}m` : `${m}m`; };
export type Freshness = { label: string; tone: "live" | "slow" | "shut"; detail: string };
export function freshness(q: Quote, stream: boolean, now = Date.now()): Freshness {
  if (q.live) return stream ? { label: "Live", tone: "live", detail: `${q.source}, trading around the clock` } : { label: "Reconnecting", tone: "slow", detail: `${q.source}, last price ${when(q.at)}` };
  if (q.open && q.flow && now - q.flow < 90_000 && now - q.at < 120_000) return { label: "Live", tone: "live", detail: `${q.source}, last trade ${when(q.at)}` };
  if (q.open) return { label: "Open", tone: "live", detail: `${q.source}, last trade ${when(q.at)}${q.end && q.end > now && q.end - now < 12 * 3_600_000 ? `, closes in ${span(q.end - now)}` : ""}` };
  return { label: "Closed", tone: "shut", detail: `${q.source}, last trade ${when(q.at)}${q.opensAt && q.opensAt > now ? `, opens in ${span(q.opensAt - now)}` : ""}` };
}

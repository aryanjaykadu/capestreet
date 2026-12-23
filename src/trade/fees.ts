import { CRYPTO } from "./feed";
import { isFx, isGoods, isIndia, listing } from "./symbols";
import type { Side } from "./engine";

/** What a real trade costs. Rates are the 2026 ones: Indian taxes and exchange fees, with a discount broker's pricing. */
export interface Charge { name: string; amount: number; why: string; }
const NO_STT = ["GOLDBEES.NS", "SILVERBEES.NS", "LIQUIDBEES.NS", "MON100.NS"];
/** `value` is the trade's size in the market's own currency, and so are the charges. */
export function charges(sym: string, side: Side, value: number, day: boolean, foreign: boolean): Charge[] {
  const out: Charge[] = [], add = (name: string, amount: number, why: string) => { if (amount > 0) out.push({ name, amount, why }); };
  if (!(value > 0)) return out;
  if (isIndia(sym)) {
    const fund = listing(sym)?.k === "ETF", buy = side === "buy", broker = day ? Math.min(20, value * 0.0003) : 0, exchange = value * 0.0000307, sebi = value * 0.000001;
    add("Brokerage", broker, "₹20 or 0.03%, whichever is less");
    add("Transaction tax", fund ? (buy || NO_STT.includes(sym) ? 0 : value * 0.00001) : day ? (buy ? 0 : value * 0.00025) : value * 0.001, fund ? "0.001% when you sell a fund" : day ? "0.025% when you sell" : "0.1% on both sides");
    add("Exchange and SEBI", exchange + sebi, "NSE and the regulator");
    add("Stamp duty", buy ? value * (day ? 0.00003 : 0.00015) : 0, day ? "0.003% when you buy" : "0.015% when you buy");
    add("GST", (broker + exchange + sebi) * 0.18, "18% on the fees above");
    add("Depository fee", !buy && !day ? 15.34 : 0, "Flat, for moving shares out");
  } else if (sym in CRYPTO) add("Exchange fee", value * 0.001, "0.1%, typical for a crypto exchange");
  else if (sym.endsWith(".L")) add("UK stamp duty", side === "buy" ? value * 0.005 : 0, "0.5% when you buy");
  else if (sym.endsWith(".HK")) add("Hong Kong stamp duty", value * 0.001, "0.1% on both sides");
  if (foreign && !(sym in CRYPTO) && !isFx(sym) && !isGoods(sym)) add("Currency exchange", value * 0.005, "0.5%, a typical broker's cut");
  return out;
}
export const totalOf = (c: Charge[]) => c.reduce((n, x) => n + x.amount, 0);

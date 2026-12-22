import { CRYPTO } from "./feed";
export type Kind = "Crypto" | "US stock" | "India" | "ETF" | "Index";
export interface Listing { s: string; n: string; k: Kind; }
const rows = (k: Kind, list: string): Listing[] => list.split("|").map((x) => { const i = x.indexOf(":"); return { s: x.slice(0, i), n: x.slice(i + 1), k }; });
export const LISTINGS: Listing[] = [
  ...Object.entries(CRYPTO).map(([s, n]) => ({ s, n, k: "Crypto" as const })),
  ...rows("US stock", "AAPL:Apple|MSFT:Microsoft|NVDA:NVIDIA|GOOGL:Alphabet|AMZN:Amazon|META:Meta Platforms|TSLA:Tesla|AMD:AMD|NFLX:Netflix|AVGO:Broadcom|JPM:JPMorgan Chase|V:Visa|MA:Mastercard|KO:Coca-Cola|PEP:PepsiCo|DIS:Disney|NKE:Nike|MCD:McDonald's|WMT:Walmart|COST:Costco|JNJ:Johnson & Johnson|LLY:Eli Lilly|XOM:Exxon Mobil|BA:Boeing|INTC:Intel|PLTR:Palantir|UBER:Uber|SPOT:Spotify|COIN:Coinbase Global|GME:GameStop"),
  ...rows("India", "RELIANCE.NS:Reliance Industries|TCS.NS:Tata Consultancy|INFY.NS:Infosys|HDFCBANK.NS:HDFC Bank|ICICIBANK.NS:ICICI Bank|SBIN.NS:State Bank of India|ITC.NS:ITC|BHARTIARTL.NS:Bharti Airtel|LT.NS:Larsen & Toubro|MARUTI.NS:Maruti Suzuki|SUNPHARMA.NS:Sun Pharma|TITAN.NS:Titan"),
  ...rows("ETF", "SPY:S&P 500 ETF|QQQ:Nasdaq 100 ETF|VTI:Total US market ETF|DIA:Dow Jones ETF|IWM:Small cap ETF|GLD:Gold ETF|TLT:Long US bond ETF|VXUS:World ex-US ETF|NIFTYBEES.NS:Nifty 50 ETF"),
  ...rows("Index", "^GSPC:S&P 500|^IXIC:Nasdaq Composite|^DJI:Dow Jones|^VIX:Volatility index|^NSEI:Nifty 50|^BSESN:Sensex|^FTSE:FTSE 100|^N225:Nikkei 225"),
];
export const listing = (s: string) => LISTINGS.find((l) => l.s === s);
/** You can watch an index, but nobody can buy one directly. */
export const tradable = (s: string) => !s.startsWith("^") && !s.includes("=");
export const short = (s: string) => s.replace(/-USD$|\.NS$/, "").replace("^GSPC", "S&P").replace("^IXIC", "NASDAQ").replace("^DJI", "DOW").replace("^NSEI", "NIFTY").replace("^BSESN", "SENSEX").replace("^FTSE", "FTSE").replace("^N225", "NIKKEI").replace("^VIX", "VIX");
export const DEFAULT_WATCH = ["BTC-USD", "ETH-USD", "SOL-USD", "NVDA", "AAPL", "TSLA", "SPY", "RELIANCE.NS", "TCS.NS", "^NSEI"];
export function search(q: string): Listing[] {
  const t = q.trim().toLowerCase();
  if (!t) return LISTINGS;
  const rank = (l: Listing) => (l.s.toLowerCase().startsWith(t) || short(l.s).toLowerCase().startsWith(t) ? 0 : l.n.toLowerCase().startsWith(t) ? 1 : l.n.toLowerCase().includes(t) || l.s.toLowerCase().includes(t) || l.k.toLowerCase().includes(t) ? 2 : 9);
  return LISTINGS.map((l) => [rank(l), l] as const).filter(([r]) => r < 9).sort((a, b) => a[0] - b[0]).map(([, l]) => l);
}

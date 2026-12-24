/** Headlines from publishers' and regulators' own feeds. We pass on the headline, who wrote it, when, and a link to them. Never the article. */
export interface Story { id: string; title: string; by: string; at: number; url: string; /** From a regulator or central bank. */ official?: boolean; about?: string[]; }
interface Source { by: string; url: string; host: RegExp; official?: boolean; }
export const SOURCES: Record<"in" | "us", Source[]> = {
  in: [
    { by: "The Economic Times", url: "https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms", host: /(^|\.)indiatimes\.com$/ }, { by: "Mint", url: "https://www.livemint.com/rss/markets", host: /(^|\.)livemint\.com$/ },
    { by: "BusinessLine", url: "https://www.thehindubusinessline.com/markets/feeder/default.rss", host: /(^|\.)thehindubusinessline\.com$/ }, { by: "RBI", url: "https://www.rbi.org.in/pressreleases_rss.xml", host: /(^|\.)rbi\.org\.in$/, official: true }, { by: "SEBI", url: "https://www.sebi.gov.in/sebirss.xml", host: /(^|\.)sebi\.gov\.in$/, official: true },
  ],
  us: [{ by: "CNBC", url: "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=15839069", host: /(^|\.)cnbc\.com$/ }, { by: "Federal Reserve", url: "https://www.federalreserve.gov/feeds/press_all.xml", host: /(^|\.)federalreserve\.gov$/, official: true }],
};
const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—", hellip: "…" };
const letters = (s: string) => s.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,6});/gi, (all, e: string) => { if (e[0] !== "#") return NAMED[e.toLowerCase()] ?? all; const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1)); return n >= 32 && n < 0x110000 && !(n >= 0xd800 && n < 0xe000) ? String.fromCodePoint(n) : " "; });
/** Plain text only: no tags, no hidden control or direction characters. */
export const plain = (s: string, max = 220) => letters(letters(s.replace(/<!\[CDATA\[|\]\]>/g, ""))).replace(/<[^>]*>/g, " ").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const part = (x: string, k: string) => x.match(new RegExp(`<${k}(?:\\s[^>]*)?>([\\s\\S]{0,4000}?)</${k}>`, "i"))?.[1] ?? "";
/** SEBI writes "24 Dec, 2026 +0530", which not every browser reads. */
export const timeOf = (s: string) => Date.parse(s) || Date.parse(s.replace(/^\s*(\d{1,2}) (\w{3})\w*,? (\d{4}).*$/, "$1 $2 $3 12:00 GMT+0530")) || 0;
export function readFeed(xml: string, src: Pick<Source, "by" | "host" | "official">, now = Date.now()): Story[] {
  const out: Story[] = []; for (const m of xml.slice(0, 1_500_000).matchAll(/<item[\s>][\s\S]{0,12000}?<\/item>/gi)) {
    const title = plain(part(m[0], "title")), at = timeOf(plain(part(m[0], "pubDate"), 60)); let url: URL; try { url = new URL(plain(part(m[0], "link"), 600)); } catch { continue; }
    // A feed can only send people to its own publisher, over a secure address.
    if (title.length < 12 || url.protocol !== "https:" || !src.host.test(url.hostname) || at > now + 3_600_000 || now - at > (src.official ? 10 : 3) * 86_400_000) continue;
    out.push({ id: `${src.by}:${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60)}`, title, by: src.by, at: Math.min(at, now), url: url.href, ...(src.official ? { official: true } : {}) }); if (out.length >= 40) break;
  } return out;
}
/** Newest first, with repeats taken out. Regulators write a lot, so they get a small share. */
export function blend(lists: Story[][], most = 60): Story[] {
  const seen = new Set<string>(), all = lists.flatMap((l) => (l[0]?.official ? l.slice(0, 6) : l)).sort((a, b) => b.at - a.at); return all.filter((s) => { const k = s.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 70); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, most);
}
const kept = new Map<string, { at: number; list: Story[] }>();
const ask = (url: string) => fetch(url, { headers: { "user-agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(7000) });
export async function regionNews(region: "in" | "us"): Promise<Story[]> {
  const hit = kept.get(region), now = Date.now(); if (hit && now - hit.at < 240_000) return hit.list;
  const lists = await Promise.all(SOURCES[region].map(async (s) => { try { const r = await ask(s.url); return r.ok ? readFeed(await r.text(), s, now) : []; } catch { return []; } })), list = blend(lists);
  if (!list.length) { if (hit) return hit.list; throw new Error("no news"); } kept.set(region, { at: now, list }); return list;
}
export async function symbolNews(symbol: string): Promise<Story[]> {
  const hit = kept.get(symbol), now = Date.now(); if (hit && now - hit.at < 600_000) return hit.list; const r = await ask(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(symbol)}&quotesCount=0&newsCount=12`); if (!r.ok) throw new Error("no news");
  const j = (await r.json()) as { news?: { uuid?: string; title?: string; publisher?: string; link?: string; providerPublishTime?: number; relatedTickers?: string[] }[] };
  const list = blend([(j.news ?? []).flatMap((n): Story[] => { const at = (n.providerPublishTime ?? 0) * 1000, title = plain(n.title ?? ""); let url: URL; try { url = new URL(n.link ?? ""); } catch { return []; } return title.length > 11 && url.protocol === "https:" && /(^|\.)yahoo\.com$/.test(url.hostname) && n.relatedTickers?.includes(symbol) && now - at < 14 * 86_400_000 && at < now + 3_600_000 ? [{ id: `y:${n.uuid ?? title}`.slice(0, 80), title, by: plain(n.publisher ?? "Yahoo Finance", 40), at, url: url.href }] : []; })], 8);
  if (kept.size > 400) kept.clear(); kept.set(symbol, { at: now, list }); return list;
}

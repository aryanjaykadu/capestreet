import { knownCountry } from "./zones.js"; // The server loads this file as it is, so the ending has to be written out.

/** Sponsor campaigns: what one looks like, what's allowed, and where it links. The app and the server share this file, so neither lets through something the other would refuse. */
export const PLACES = ["learn", "results", "arcade", "trade", "feed"] as const;
export type Place = (typeof PLACES)[number];
/** "reward" is the 15-second spot people choose to watch. */
export const WHERE = [...PLACES, "reward"] as const;
export type Where = (typeof WHERE)[number];

/** `money` marks a financial product: it has to carry its legal warning and registration, and only goes to people who said they're 18 or over. */
export const KINDS = {
  books: { name: "Books and magazines", money: false }, courses: { name: "Courses and schools", money: false }, software: { name: "Apps and software", money: false }, events: { name: "Events", money: false }, jobs: { name: "Jobs and internships", money: false }, shops: { name: "Shops and everyday things", money: false }, causes: { name: "Charities and public information", money: false },
  banking: { name: "Bank accounts and cards", money: true }, broker: { name: "Brokers and trading apps", money: true }, funds: { name: "Mutual funds and ETFs", money: true }, insurance: { name: "Insurance", money: true }, loans: { name: "Licensed lenders", money: true }, crypto: { name: "Crypto exchanges", money: true },
} as const;
export type KindId = keyof typeof KINDS;

export interface Campaign {
  id: string; company: string; headline: string; lines: string[]; button: string; url: string;
  colours: { back: string; text: string }; /** A file in public/sponsors. */ picture?: string;
  places: Where[]; /** First and last day, both included. */ start: string; end: string; /** Two-letter codes. Empty means everywhere. */ countries: string[];
  weight: number; /** The most times one person sees it in a day. */ perDay: number; category: KindId;
  /** The legal warning, word for word, and who registered the company. */ warning?: string; licence?: string;
}

/** What we won't run. The page for companies prints these lines, and the checker looks for the obvious words. It catches slips, not lies, so a person still reads every ad and the page it opens. */
export const NEVER: { line: string; words: RegExp }[] = [
  { line: "Betting, casinos or any game played for real money", words: /\b(?:bets?|betting|casinos?|gambl\w*|wager\w*|lotter(?:y|ies)|jackpots?|satta|matka|poker|rummy|teen ?patti|roulette|sportsbook|real[- ]money (?:games?|gaming)|win (?:real )?(?:cash|money))\b/i },
  { line: "\"Guaranteed\" returns, or any promise of easy profit", words: /\b(?:(?:guarante\w+|assured|risk[- ]?free|sure) (?:\w+ )?(?:returns?|profits?|income|gains?)|(?:returns?|profits?|income|gains?) (?:\w+ )?guarante\w+|double your (?:money|investment)|get rich|easy money|sure[- ]?shot|multibaggers?)\b/i },
  { line: "Stock tips, trading signals or paid tip groups", words: /\b(?:(?:stocks?|shares?|intraday|trading|options?|crypto|nifty|forex) (?:tips?|calls?|signals?)|(?:telegram|whatsapp) (?:group|channel)|tips? (?:group|channel))\b/i },
  { line: "Lenders without a licence", words: /\b(?:no credit check|without (?:a )?(?:cibil|credit score|paperwork|documents))\b/i },
  { line: "Crypto presales, token launches or airdrops", words: /\b(?:icos?|airdrops?|meme ?coins?|(?:token|coin|crypto) (?:pre-?sales?|sales?|launch)|pre-?sale (?:tokens?|coins?|crypto))\b/i },
  { line: "Anything aimed at children", words: /\b(?:for kids|kids['’]?|toys?|pocket money|ask your (?:mum|mom|dad|parents?))\b/i },
];
/** The rule a piece of text breaks, or "". */
export const broken = (text: string) => NEVER.find((r) => r.words.test(text))?.line ?? "";
const PRODUCT = /\b(?:loans?|demat|credit cards?|trading accounts?|insurance (?:plans?|policy|policies|cover))\b/i;

const lum = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** How well two colours read on each other, from 1 to 21. Text needs at least 4.5. */
export const contrast = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

/** A plain https address with a real name in it. No passwords, ports, bare numbers, spaces, slashes that lean the wrong way or letters that only look like letters. */
export function goodUrl(v: unknown): v is string {
  if (typeof v !== "string" || v.length > 300 || !/^https:\/\/[a-z0-9.-]+(?:[/?#][!-~]*)?$/i.test(v) || /[\\<>"'`^{}|]/.test(v)) return false;
  try { const u = new URL(v); return u.protocol === "https:" && !u.username && !u.password && !u.port && !/(?:^|\.)xn--/.test(u.hostname) && /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(u.hostname); } catch { return false; }
}
/** Tells the company where the visit came from, and nothing about who it was. */
export function withSource(url: string) {
  const u = new URL(url); if (u.searchParams.has("utm_source")) u.searchParams.set("utm_source", "capestreet"); else u.search += `${u.search ? "&" : "?"}utm_source=capestreet`;
  return u.href;
}

const at = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(at(v)) && new Date(at(v)).toISOString().slice(0, 10) === v;
export const shift = (day: string, by: number) => new Date(at(day) + by * 86_400_000).toISOString().slice(0, 10);
/** `slack` allows for a server and a phone that are on different days. */
export const isLive = (c: Pick<Campaign, "start" | "end">, day: string, slack = 0) => shift(c.start, -slack) <= day && day <= shift(c.end, slack);

const FIELDS = new Set(["id", "company", "headline", "lines", "button", "url", "colours", "picture", "places", "start", "end", "countries", "weight", "perDay", "category", "warning", "licence"]);
/** Tags, control characters, and invisible ones that hide or flip text. The joiners Hindi needs are fine. */
const ODD = /[<>\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff]/;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown, max: number): v is string => typeof v === "string" && v.trim() === v && v.length > 1 && v.length <= max && !ODD.test(v);
const whole = (v: unknown, max: number): v is number => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= max;
export const LONGEST = { company: 32, headline: 60, line: 90, button: 24, warning: 400, licence: 200 } as const;
export const MOST = 60, isCampaign = (id: string) => id !== "house" && id !== "google";

export interface Checked { good: Campaign[]; /** What's wrong with the rest, in plain words. */ problems: string[]; }
/** Reads a campaign file from scratch and trusts none of it. An entry with anything wrong is left out whole, because half an ad could be the wrong ad. */
export function check(raw: unknown): Checked {
  if (!isObj(raw) || !Array.isArray(raw.campaigns)) return { good: [], problems: ["The file needs a \"campaigns\" list."] };
  const good: Campaign[] = [], problems: string[] = [];
  if (raw.campaigns.length > MOST) problems.push(`Only the first ${MOST} campaigns are read.`);
  raw.campaigns.slice(0, MOST).forEach((x: unknown, i: number) => {
    const bad: string[] = [], no = (ok: boolean, why: string) => { if (!ok) bad.push(why); }, name = isObj(x) && typeof x.id === "string" ? `"${x.id.slice(0, 40)}"` : `number ${i + 1}`;
    if (!isObj(x)) { problems.push(`Campaign ${name} isn't written as { ... }.`); return; }
    const { colours: k, lines, places, countries = [], weight = 1, perDay = 3, category, warning, licence, picture } = x, kind = typeof category === "string" && Object.hasOwn(KINDS, category) ? KINDS[category as KindId] : null;
    for (const f of Object.keys(x)) no(FIELDS.has(f), `there's no field called "${f.slice(0, 30)}"`);
    no(typeof x.id === "string" && /^[a-z0-9][a-z0-9-]{1,39}$/.test(x.id) && isCampaign(x.id), "the id needs 2 to 40 small letters, numbers and hyphens"); no(!good.some((c) => c.id === x.id), "another campaign already has this id");
    for (const f of ["company", "headline", "button"] as const) no(text(x[f], LONGEST[f]), `the ${f} needs 2 to ${LONGEST[f]} plain characters`);
    no(Array.isArray(lines) && (lines.length === 1 || lines.length === 2) && lines.every((l) => text(l, LONGEST.line)), `it needs one or two lines of up to ${LONGEST.line} characters`);
    no(goodUrl(x.url), "the web address has to be a plain one that starts with https://");
    const back = isObj(k) ? k.back : null, ink = isObj(k) ? k.text : null, hex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
    if (hex(back) && hex(ink)) no(contrast(back, ink) >= 4.5, `the two colours are too close to read (${contrast(back, ink).toFixed(1)}, and it needs 4.5)`); else bad.push("colours needs back and text, each like #1A2B3C");
    no(picture === undefined || (typeof picture === "string" && /^\/sponsors\/[a-z0-9][a-z0-9-]{0,60}\.(?:webp|png|jpe?g)$/.test(picture)), "the picture has to be a webp, png or jpg in /sponsors/, with a simple name");
    no(Array.isArray(places) && places.length > 0 && places.every((p) => (WHERE as readonly unknown[]).includes(p)), `places can be ${WHERE.join(", ")}`);
    if (isDay(x.start) && isDay(x.end)) { no(x.start <= x.end, "it ends before it starts"); no(x.end <= shift(x.start, 366), "it runs for more than a year, so check the end date"); } else bad.push("start and end have to be real dates like 2027-01-31");
    no(Array.isArray(countries) && countries.every((c) => typeof c === "string" && knownCountry(c)), "countries has a code we don't know (use codes like IN, US and GB)");
    no(whole(weight, 10), "weight has to be a whole number from 1 to 10"); no(whole(perDay, 10), "perDay has to be a whole number from 1 to 10");
    no(!!kind, `category can be ${Object.keys(KINDS).join(", ")}`); no(warning === undefined || text(warning, LONGEST.warning), `the warning can have up to ${LONGEST.warning} plain characters`); no(licence === undefined || text(licence, LONGEST.licence), `the licence can have up to ${LONGEST.licence} plain characters`);
    if (kind?.money) no(!!warning && !!licence, "a financial product needs its legal warning and its registration details");
    const all = [x.company, x.headline, x.button, ...(Array.isArray(lines) ? lines : [])].filter((s) => typeof s === "string").join(" . "), rule = broken(all);
    no(!rule, `it breaks a rule: ${rule}`); if (kind && !kind.money && category !== "books" && category !== "courses") no(!PRODUCT.test(all), "it sounds like a financial product, so it needs the right category, its warning and its registration");
    if (bad.length) { problems.push(`Campaign ${name}: ${bad.join("; ")}.`); return; }
    good.push({ id: x.id, company: x.company, headline: x.headline, lines, button: x.button, url: x.url, colours: { back, text: ink }, places: [...new Set(places as Where[])], start: x.start, end: x.end, countries, weight, perDay, category, ...(picture ? { picture } : {}), ...(warning ? { warning } : {}), ...(licence ? { licence } : {}) } as Campaign);
  });
  return { good, problems };
}

/* ---- Counting ---- Totals travel as day.campaign.place.number, joined with "~". There's nothing in them about a person. */
export const packSeen = (owed: Record<string, number>) => Object.entries(owed).slice(0, MOST).map(([k, n]) => `${k}.${Math.min(99, n)}`).join("~");
export interface Seen { day: string; id: string; at: Where; n: number; }
/** Reads the totals back on the server. Anyone could send anything here, so only real campaigns, places and recent days get through. */
export function readSeen(raw: string, list: Campaign[], today: string): Seen[] {
  const out: Seen[] = [], had = new Set<string>();
  for (const part of raw.slice(0, 6000).split("~").slice(0, MOST)) {
    const m = /^(\d{4}-\d{2}-\d{2})\.([a-z0-9-]{2,40})\.([a-z]+)\.([1-9]\d?)$/.exec(part); if (!m || !isDay(m[1])) continue;
    const [, day, id, where, n] = m, c = list.find((x) => x.id === id), key = `${day}.${id}.${where}`;
    if (!c || had.has(key) || !c.places.includes(where as Where) || !isLive(c, day, 1) || day < shift(today, -14) || day > shift(today, 1)) continue;
    had.add(key); out.push({ day, id, at: where as Where, n: Number(n) });
  }
  return out;
}

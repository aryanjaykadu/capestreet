import RAW from "./places.txt?raw";

/** Every country with its dialling code, how many digits follow it, and its time zones. `places.txt` is the list. */
export interface Place { id: string; dial: string; min: number; max: number; zones: string[]; }
export const PLACES: Place[] = RAW.split(/\r?\n/).filter(Boolean).map((l) => { const [id, dial, n, ...zones] = l.split(" "), [min, max = min] = n.split("-"); return { id, dial, min: +min, max: +max, zones }; });
export const placeOf = (id: string) => PLACES.find((p) => p.id === id) ?? PLACES[0];

/** A good first guess: the clock's time zone, then the language's region, then India. */
export function guessPlace(zone: string, language = ""): Place {
  const at = zone && PLACES.find((p) => p.zones.includes(zone)), region = /[-_]([A-Z]{2})\b/.exec(language)?.[1];
  return at || PLACES.find((p) => p.id === region) || PLACES[0];
}
export const hereNow = () => { try { return guessPlace(Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.language); } catch { return PLACES[0]; } };

const names = new Map<string, (id: string) => string>();
/** The country's name in the app's language, from the browser's own list. */
export function nameOf(id: string, lang = "en"): string {
  let f = names.get(lang); if (!f) { try { const d = new Intl.DisplayNames([lang], { type: "region" }); f = (x) => d.of(x) ?? x; } catch { f = (x) => x; } names.set(lang, f); }
  return f(id);
}
const flat = (s: string) => s.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "");
/** Finds countries by name, code or dialling code. Names that start with what was typed come first. */
export function findPlaces(q: string, lang = "en"): Place[] {
  const all = PLACES.map((p) => ({ p, n: nameOf(p.id, lang), e: nameOf(p.id) })).sort((a, b) => a.n.localeCompare(b.n, lang)), want = flat(q.trim()), dial = q.replace(/[\s+]/g, "");
  if (!want) return all.map((x) => x.p);
  if (/^\d+$/.test(dial)) return all.filter((x) => x.p.dial.startsWith(dial)).sort((a, b) => a.p.dial.length - b.p.dial.length).map((x) => x.p);
  const rank = (x: { p: Place; n: string; e: string }) => { const a = flat(x.n), b = flat(x.e); return a.startsWith(want) || b.startsWith(want) ? 0 : x.p.id.toLowerCase() === want ? 1 : a.includes(want) || b.includes(want) ? 2 : 9; };
  return all.map((x) => ({ x, r: rank(x) })).filter((x) => x.r < 9).sort((a, b) => a.r - b.r).map((x) => x.x.p);
}

/** Where the digits 0 to 9 start in the scripts people here type with: Arabic, Persian, the Indian scripts and full width. */
const ZEROS = [0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xff10];
/** Turns digits from any of those scripts into plain ones. */
export const plainDigits = (s: string) => s.replace(/\p{Nd}/gu, (c) => { const n = c.codePointAt(0)!, z = ZEROS.find((x) => n >= x && n < x + 10); return z === undefined ? c : String(n - z); });
export const digitsOf = (s: string) => plainDigits(s).replace(/[^0-9]/g, "");

/** Numbers that really do start with a zero after the country code. */
const KEEPS_ZERO = new Set(["IT", "VA", "SM", "CI", "GA", "CG"]);
/** Tidies whatever was typed or pasted. A number with its own country code picks the country too. */
export function cleanPhone(raw: string, place: Place): { place: Place; n: string } {
  const s = plainDigits(raw).trim(); let n = digitsOf(s), at = place;
  const abroad = /^[\s(]*(\+|＋)/.test(s) ? n : n.startsWith("00") && n.length > 9 ? n.slice(2) : "";
  if (abroad) {
    const hit = PLACES.filter((p) => abroad.startsWith(p.dial)).sort((a, b) => b.dial.length - a.dial.length)[0];
    if (hit) { at = hit.dial === place.dial ? place : hit; n = abroad.slice(at.dial.length); }
  } else if (n.length > place.max && n.startsWith(place.dial) && n.length - place.dial.length >= place.min && n.length - place.dial.length <= place.max) n = n.slice(place.dial.length);
  // The extra digit people dial at home isn't part of the number: 0 in most countries, 8 in Russia, 06 in Hungary.
  if (at.id === "HU" && n.startsWith("06") && n.length > at.max) n = n.slice(2);
  else if (at.dial === "7" && n.length === 11 && n[0] === "8") n = n.slice(1);
  else if (!KEEPS_ZERO.has(at.id) && n[0] === "0") n = n.replace(/^0+/, "");
  return { place: at, n: n.slice(0, 15) };
}
/** What's wrong with a number, in plain words, or "" when it could be real. */
export function phoneTrouble(place: Place, n: string): string {
  if (!n) return "Type your phone number.";
  if (n.length < place.min || n.length > place.max) return `That's ${n.length} ${n.length === 1 ? "digit" : "digits"}. Numbers there have ${place.min === place.max ? place.min : `${place.min} to ${place.max}`}.`;
  if (place.id === "IN" && !/^[6-9]/.test(n)) return "Indian mobile numbers start with 6, 7, 8 or 9.";
  if (place.dial === "1" && !/^[2-9]..[2-9]/.test(n)) return "That number doesn't look right. Check the area code.";
  return /^(\d)\1+$/.test(n) ? "That number doesn't look right." : "";
}
export const fullPhone = (place: Place, n: string) => `+${place.dial}${n}`;
export const showPhone = (place: Place, n: string) => `+${place.dial} ${n.length === 10 ? (place.dial === "1" ? n.replace(/(...)(...)/, "$1 $2 ") : `${n.slice(0, 5)} ${n.slice(5)}`) : n.replace(/(...)(?=...)/g, "$1 ")}`;

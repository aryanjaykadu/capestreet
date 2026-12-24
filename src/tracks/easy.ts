import RAW from "./easy.txt?raw";

/** Newer courses keep their stories in a file of their own. */
const MORE = import.meta.glob<string>("./easy/*.txt", { query: "?raw", import: "default", eager: true });

/** The very first look at a topic: three pictures with one short sentence each, then two warm-up questions. The words live in easy.txt and easy/. */
export interface Warm { q: string; right: string; wrong: string[]; why: string; }
export interface Easy { steps: [text: string, pic: string][]; ask: Warm[]; }

export function readEasy(raw: string): Record<string, Easy> {
  const out: Record<string, Easy> = {}; let at: Easy | null = null;
  for (const line of raw.split(/\r?\n/)) {
    if (line.startsWith("# ")) out[line.slice(2).trim()] = at = { steps: [], ask: [] };
    else if (at && line.startsWith("> ")) { const cut = line.lastIndexOf(" | "); at.steps.push([line.slice(2, cut).trim(), line.slice(cut + 3).trim()]); }
    else if (at && line.startsWith("? ")) {
      const [head, why] = line.slice(2).split(" :: "), eq = head.indexOf(" = "), [right, ...wrong] = head.slice(eq + 3).split(" | ").map((x) => x.trim());
      at.ask.push({ q: head.slice(0, eq).trim(), right, wrong, why: why.trim() });
    }
  }
  return out;
}
export const EASY = readEasy([RAW, ...Object.values(MORE)].join("\n"));

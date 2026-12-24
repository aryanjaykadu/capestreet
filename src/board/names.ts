import { madeUp } from "../clash/store";

/** Every word a made-up name can contain, taken from the name maker itself so the two can't drift apart. */
const first = new Set<string>(), second = new Set<string>();
for (let i = 0; i < 256; i++) { const [a, b] = madeUp(() => i / 256).split(" "); first.add(a); second.add(b); }
/** Strangers' names are only ever made of our own words, so nobody can write a message or an insult in one. */
export function readName(v: unknown): string | null {
  if (typeof v !== "string" || v.length > 32) return null;
  const m = v.match(/^([A-Za-z]+) ([A-Za-z]+) ([1-9]\d)$/);
  return m && first.has(m[1]) && second.has(m[2]) ? v : null;
}

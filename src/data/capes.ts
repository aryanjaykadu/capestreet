/** Memberships are capes. Each one includes everything in the one before it. */
export type Cape = 0 | 1 | 2 | 3;
export interface Tier { id: "red" | "gold" | "cosmic"; cape: 1 | 2 | 3; name: string; usd: number; line: string; color: string; trim: string; perks: string[]; }
export const CAPES: Tier[] = [
  { id: "red", cape: 1, name: "Red Cape", usd: 2.99, line: "Never stop for hearts.", color: "#E8344E", trim: "#FFD9A0", perks: ["Unlimited hearts", "30 live orders a day", "3 practice accounts", "Double daily chest", "Unlimited AI scenes and lab runs", "The Red Cape suit"] },
  { id: "gold", cape: 2, name: "Gold Cape", usd: 5.99, line: "For people who trade every day.", color: "#F2B318", trim: "#FFF3C4", perks: ["Unlimited live orders", "6 practice accounts", "Accounts of up to 10 million", "Gold and holo foil suits", "Pip's crown and a foil app icon"] },
  { id: "cosmic", cape: 3, name: "Cosmic Cape", usd: 9.99, line: "One cape for the whole home.", color: "#6A45E0", trim: "#8FF0E6", perks: ["Everyone on this device flies Gold", "Choose the sky over your street", "Triple daily chest", "10 practice accounts", "The Nova suit"] },
];
export const tierOf = (c: number) => CAPES.find((t) => t.cape === c);
/** What each cape changes, as numbers the game can use. Index 0 is free. */
export const PERKS = [{ orders: 10, accounts: 2, chest: 1 }, { orders: 30, accounts: 3, chest: 2 }, { orders: Infinity, accounts: 6, chest: 2 }, { orders: Infinity, accounts: 10, chest: 3 }] as const;
export const DAY = 86_400_000, MONTH = 31 * DAY;
/** When a new month ends. Days left on another cape aren't lost: they're traded in at the price of the new one. */
export function endOf(now: number, had: { cape: Cape; until: number }, next: 1 | 2 | 3, paid: boolean): number {
  const left = paid ? Math.max(0, had.until - now) : 0; if (!left || !had.cape) return now + MONTH;
  return now + MONTH + (left * tierOf(had.cape)!.usd) / tierOf(next)!.usd;
}

/** Today's count. Kept apart from the deck, so the Learn page can show it without loading every card. */
/** Cards between sponsor spots, cards for each reward, and rewards a day. */
export const GAP = 12, EVERY = 5, REWARDS = 6, PAY = { xp: 4, cheddar: 2 };
export interface Tally { day: string; n: number; paid: number; }
export const cardsToday = (t: Tally, today: string) => (t.day === today ? t.n : 0);
/** Counts one finished card. `pay` is true on every fifth, up to the day's cap. */
export function tally(t: Tally, today: string): { next: Tally; pay: boolean } {
  const n = cardsToday(t, today) + 1, paid = t.day === today ? t.paid : 0, pay = n % EVERY === 0 && paid < REWARDS;
  return { next: { day: today, n, paid: paid + (pay ? 1 : 0) }, pay };
}
/** The cards after which a sponsor may appear: never for under-13s, and never closer than twelve cards. */
export const sponsorAfter = (n: number, kid: boolean) => !kid && n > 0 && n % GAP === 0;

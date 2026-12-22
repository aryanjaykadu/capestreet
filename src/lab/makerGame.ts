import { gauss, makerFill, makerMove, type Maker } from "./math";

export const LIMIT = 12, STEPS = 600;
export const MARKET = { wiggle: 0.016, jump: 0.45, jumpOdds: 0.01, catchUp: 0.09, smart: 0.16, crowd: 0.46, reach: 0.13 };
export interface Print { px: number; side: 1 | -1; smart: boolean; }
export const cents = (v: number) => Math.round(v * 100) / 100;
export const quote = (seen: number, half: number, lean: number) => { const bid = cents(seen - half + lean); return { bid, ask: cents(Math.max(bid + 0.01, seen + half + lean)) }; };

/** One tenth of a second. The true value moves, the public price lags behind it, and two kinds of trader show up. */
export function makerStep(start: Maker, half: number, lean: number, r: () => number, z = gauss(r)) {
  const k = MARKET, fills: Print[] = [];
  let m = makerMove(start, z() * k.wiggle + (r() < k.jumpOdds ? z() * k.jump : 0), k.catchUp);
  const { bid, ask } = quote(m.seen, half, lean);
  const fill = (side: 1 | -1, px: number, smart: boolean) => { m = makerFill(m, side, px); fills.push({ px, side, smart }); };
  // Informed traders know the true value, so they only trade when the quote is wrong.
  if (r() < k.smart) { if (m.truth > ask + 0.02 && m.inv > -LIMIT) fill(-1, ask, true); else if (m.truth < bid - 0.02 && m.inv < LIMIT) fill(1, bid, true); }
  // Everyone else trades for their own reasons, and prefers a quote close to the public price.
  if (r() < k.crowd) {
    const buyer = r() < 0.5, far = Math.max(0, buyer ? ask - m.seen : m.seen - bid);
    if (r() < Math.exp(-far / k.reach)) { if (buyer && m.inv > -LIMIT) fill(-1, ask, false); else if (!buyer && m.inv < LIMIT) fill(1, bid, false); }
  }
  return { m, bid, ask, fills };
}

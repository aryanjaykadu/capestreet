/** Turns wheel events into whole cards. One notch, or one push on a trackpad, moves one card, and what's left of a trackpad's glide is ignored. */
export function wheelGate() {
  let at = -1e9, peak = 0, sum = 0, armed = true, wait = -1e9;
  return (dy: number, now: number): -1 | 0 | 1 => {
    const d = Math.abs(dy), rest = now - at > 160; at = now;
    if (rest) { armed = true; sum = 0; peak = 0; }
    // A glide only ever slows down, so a clear jump in speed is a new push.
    else if (!armed && d > peak * 1.6 + 6 && now > wait) { armed = true; sum = 0; }
    peak = armed ? Math.max(peak, d) : Math.max(d, peak * 0.86); sum += dy;
    if (!armed || now < wait || Math.abs(sum) < 24) return 0;
    armed = false; wait = now + 380; return sum > 0 ? 1 : -1;
  };
}

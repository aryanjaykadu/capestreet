import { json } from "./_lib/http.js";

/** Tells the app whether checkout is really connected, so it never shows a dead button. The AI runs in the browser and needs nothing here. */
export function GET() {
  const key = process.env.STRIPE_SECRET_KEY ?? "";
  return json({ pay: /^(sk|rk)_live_/.test(key) ? "live" : /^(sk|rk)_test_/.test(key) ? "test" : "off" });
}

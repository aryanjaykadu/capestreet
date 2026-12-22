import { MODEL, claude, json } from "./_lib/claude.js";

let cache: { at: number; ai: boolean } | undefined;

/** Tells the app which paid services are really connected, so it never shows a dead button. */
export async function GET() {
  if (!cache || Date.now() - cache.at > (cache.ai ? 600_000 : 20_000)) {
    const ai = await claude().models.retrieve(MODEL, undefined, { timeout: 8000, maxRetries: 0 }).then(() => true, () => false);
    cache = { at: Date.now(), ai };
  }
  const key = process.env.STRIPE_SECRET_KEY ?? "";
  return json({ ai: cache.ai, pay: /^(sk|rk)_live_/.test(key) ? "live" : /^(sk|rk)_test_/.test(key) ? "test" : "off" });
}

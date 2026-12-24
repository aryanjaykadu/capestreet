import { CAPES } from "../src/data/capes.js";
import { PACKS } from "../src/data/items.js";
import { HttpError, body, fail, json, limit } from "./_lib/http.js";

const ITEMS: Record<string, { name: string; usd: number; kind: "plus" | "pack"; cheddar: number; cape?: number }> = {
  ...Object.fromEntries(CAPES.map((t) => [t.id, { name: `${t.name}, one month`, usd: t.usd, kind: "plus" as const, cheddar: 0, cape: t.cape }])),
  ...Object.fromEntries(PACKS.map((p) => [p.id, { name: `${p.name} of ${p.cheddar} cheddar`, usd: p.usd, kind: "pack" as const, cheddar: p.cheddar }])),
};

async function stripe(path: string, form?: Record<string, string>) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new HttpError(503, "Payments aren't switched on for this server.", "no_pay");
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: form ? "POST" : "GET",
    headers: { authorization: `Bearer ${key}`, ...(form ? { "content-type": "application/x-www-form-urlencoded" } : {}) },
    body: form && new URLSearchParams(form), signal: AbortSignal.timeout(12_000),
  });
  const data = await res.json();
  if (!res.ok) { console.error("stripe", res.status, data?.error?.message); throw new HttpError(502, "Stripe couldn't open that checkout. Nothing was charged."); }
  return data;
}

export async function POST(req: Request) {
  try {
    limit(req, "checkout", 20);
    const id = String((await body(req)).item);
    const item = Object.hasOwn(ITEMS, id) ? ITEMS[id] : undefined;
    if (!item) throw new HttpError(400, "That item isn't in the shop.");
    const origin = new URL(req.url).origin;
    const s = await stripe("checkout/sessions", {
      mode: "payment", success_url: `${origin}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`, cancel_url: `${origin}/?checkout=cancelled`,
      "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": "usd",
      "line_items[0][price_data][unit_amount]": String(Math.round(item.usd * 100)), "line_items[0][price_data][product_data][name]": item.name,
      "metadata[item]": id,
    });
    return json({ url: s.url });
  } catch (e) { return fail(e); }
}

/** The price and the reward both come from this file, never from the browser. */
export async function GET(req: Request) {
  try {
    limit(req, "confirm", 40);
    const id = new URL(req.url).searchParams.get("session_id") ?? "";
    if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) throw new HttpError(400, "That isn't a checkout session.");
    const s = await stripe(`checkout/sessions/${id}`);
    const bought = String(s.metadata?.item), item = Object.hasOwn(ITEMS, bought) ? ITEMS[bought] : undefined;
    // People come back here seconds after paying. An old link is someone passing a receipt around.
    if (s.payment_status === "paid" && !(typeof s.created === "number" && Date.now() / 1000 - s.created < 2 * 86_400)) throw new HttpError(410, "That payment link has run out. Nothing new was charged.", "old");
    return json({ paid: s.payment_status === "paid" && !!item, kind: item?.kind ?? "", cheddar: item?.cheddar ?? 0, cape: item?.cape });
  } catch (e) { return fail(e); }
}

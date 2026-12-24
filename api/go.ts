import file from "../public/sponsors.json" with { type: "json" };
import { WHERE, check, isLive, readSeen, withSource, type Where } from "../src/ads/rules.js";
import { json, limit } from "./_lib/http.js";

const today = () => new Date().toISOString().slice(0, 10);
const ROBOT = /bot|crawl|spider|slurp|preview|headless|facebookexternalhit|curl|wget/i;
/** A speed bump, so one visitor can't run up a company's bill. It never stops the visit itself. */
const counts = (req: Request, route: string, max: number) => { try { limit(req, route, max); return true; } catch { return false; } };
const over = () => new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>That ad has finished</title><body style="font:18px/1.5 system-ui;max-width:32em;margin:15vh auto;padding:0 20px"><h1>That ad has finished</h1><p>There\'s nothing behind this link any more.</p><p><a href="/">Go to Cape Street</a></p>', { status: 404, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });

/** GET /api/go?ad=ID&at=PLACE sends a visitor on to a company. The address always comes from our own file, never from the link. GET /api/go?list=1 gives the campaigns to the iPhone app, which carries its own copy of the site. */
export function GET(req: Request) {
  const q = new URL(req.url).searchParams, { good } = check(file);
  if (q.get("list") === "1") return json({ campaigns: good });
  const c = good.find((x) => x.id === q.get("ad")); if (!c || !isLive(c, today(), 1)) return over();
  const at = q.get("at") as Where, robot = ROBOT.test(req.headers.get("user-agent") ?? "") || /prefetch/.test(req.headers.get("sec-purpose") ?? "");
  if (!robot && counts(req, "go", 10)) console.log(`[ad] visit ${today()} ${c.id} ${WHERE.includes(at) ? at : "other"} 1`);
  return new Response(null, { status: 302, headers: { location: withSource(c.url), "cache-control": "no-store", "referrer-policy": "no-referrer", "x-robots-tag": "noindex" } });
}

/** POST /api/go?seen=... writes how often each ad was shown to the server log. It answers the same way whatever it's sent. */
export function POST(req: Request) {
  const rows = readSeen(new URL(req.url).searchParams.get("seen") ?? "", check(file).good, today());
  if (rows.length && counts(req, "seen", 30)) for (const r of rows) console.log(`[ad] seen ${r.day} ${r.id} ${r.at} ${r.n}`);
  return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
}

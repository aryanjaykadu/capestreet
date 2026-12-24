/** Small helpers shared by the server routes. */
export class HttpError extends Error {
  constructor(public status: number, message: string, public code = "error") { super(message); }
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

/** Turns any failure into something a player can read. Details go to the server log only. */
export const fail = (err: unknown) => {
  if (err instanceof HttpError) return json({ error: err.message, code: err.code }, err.status);
  console.error(err);
  return json({ error: "Something broke on our side. Try again.", code: "error" }, 500);
};

/** Per-visitor limit. It lives in memory, so it resets with the server and is a speed bump, not a guarantee. */
const hits = new Map<string, { n: number; until: number }>();
/** However many visitors turn up, the list stays this short. */
export const MOST = 5000;
export const limits = () => hits.size;
export function limit(req: Request, route: string, max: number, windowMs = 600_000) {
  const ip = (req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local").slice(0, 64);
  const key = `${route}:${ip}`, now = Date.now(), was = hits.get(key);
  if (was && was.until > now) {
    if (was.n >= max) throw new HttpError(429, "That's a lot of tries in ten minutes. Take a short break and come back.", "limit");
    was.n++; return;
  }
  hits.delete(key);
  if (hits.size >= MOST) { for (const [k, v] of hits) if (v.until <= now) hits.delete(k); for (const k of hits.keys()) { if (hits.size < MOST) break; hits.delete(k); } }
  hits.set(key, { n: 1, until: now + windowMs });
}

/** For the price routes. The numbers are high because a whole class can share one address. */
export const busy = (req: Request, route: string, max: number): Response | null => { try { limit(req, route, max); return null; } catch (e) { return fail(e); } };

/** Reads a request up to a size and stops there, so a huge one is never held in memory. */
async function readUpTo(req: Request, max: number): Promise<string> {
  const big = () => new HttpError(413, "That's too long. Trim it and try again.");
  if (Number(req.headers.get("content-length") ?? 0) > max) throw big();
  if (!req.body) return "";
  const from = req.body.getReader(), word = new TextDecoder(); let out = "", size = 0;
  for (;;) {
    const { done, value } = await from.read(); if (done) return out + word.decode();
    size += value.byteLength; if (size > max) { void from.cancel().catch(() => {}); throw big(); }
    out += word.decode(value, { stream: true });
  }
}

export async function body(req: Request, maxBytes = 24_000): Promise<Record<string, unknown>> {
  const text = await readUpTo(req, maxBytes);
  try {
    const v = JSON.parse(text);
    if (v && typeof v === "object" && !Array.isArray(v)) return v;
  } catch { /* handled below */ }
  throw new HttpError(400, "That request didn't make sense.");
}

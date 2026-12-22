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
const hits = new Map<string, number[]>();
export function limit(req: Request, route: string, max: number, windowMs = 600_000) {
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const key = `${route}:${ip}`, now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) throw new HttpError(429, "That's a lot of tries in ten minutes. Take a short break and come back.", "limit");
  hits.set(key, [...recent, now]);
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > windowMs) hits.delete(k);
}

export async function body(req: Request, maxBytes = 24_000): Promise<Record<string, unknown>> {
  const text = await req.text();
  if (text.length > maxBytes) throw new HttpError(413, "That's too long. Trim it and try again.");
  try {
    const v = JSON.parse(text);
    if (v && typeof v === "object" && !Array.isArray(v)) return v;
  } catch { /* handled below */ }
  throw new HttpError(400, "That request didn't make sense.");
}

import { useEffect, useState } from "react";
export interface Story { id: string; title: string; by: string; at: number; url: string; official?: boolean; }
const shelf = new Map<string, { at: number; news: Story[] }>();
const ok = (x: unknown): x is Story => { const s = x as Story; return !!s && typeof s.id === "string" && typeof s.title === "string" && typeof s.by === "string" && Number.isFinite(s.at) && typeof s.url === "string" && s.url.startsWith("https://"); };
/** Asks our server for headlines, and again every four minutes while the page is showing. */
export function useNews(q: string | null): { news: Story[]; state: "loading" | "ready" | "failed"; again: () => void } {
  const [, draw] = useState(0), [failed, setFailed] = useState(false), [n, setN] = useState(0), hit = q ? shelf.get(q) : undefined;
  useEffect(() => { if (!q) return; let on = true; const get = async () => { if (document.hidden) return; const h = shelf.get(q); if (h && Date.now() - h.at < 230_000) return; try { const r = await fetch(`/api/news?${q}`, { signal: AbortSignal.timeout(20_000) }); if (!r.ok) throw new Error("news"); const j = (await r.json()) as { news?: unknown[] }; shelf.set(q, { at: Date.now(), news: (j.news ?? []).filter(ok).slice(0, 80) }); if (on) { setFailed(false); draw((x) => x + 1); } } catch { if (on) setFailed(true); } };
    setFailed(false); void get(); const t = setInterval(() => void get(), 30_000); return () => { on = false; clearInterval(t); }; }, [q, n]);
  return { news: hit?.news ?? [], state: hit ? "ready" : failed ? "failed" : "loading", again: () => setN(n + 1) };
}

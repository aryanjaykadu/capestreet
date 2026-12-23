import type { Tick } from "./feed";

/** Share, fund, index, currency and commodity prices as they trade. They arrive as small packed messages, read here by hand. */
export interface Trade extends Tick { /** 0 before the market opens, 1 while it's open, 2 after it closes. */ hours: number; hi?: number; lo?: number; vol?: number; }
export function unpack(text: string): Trade | null {
  try {
    const b = Uint8Array.from(atob(text), (c) => c.charCodeAt(0)), v = new DataView(b.buffer); let i = 0; const out: Record<number, number | string> = {};
    // Seven bits at a time, smallest first. Numbers here can be larger than 32 bits, so they're added up rather than shifted.
    const int = () => { let n = 0, k = 1; for (;;) { const x = b[i++]; if (x === undefined) throw new Error("short"); n += (x & 127) * k; if (x < 128) return n; k *= 128; } };
    while (i < b.length) { const key = int(), field = Math.floor(key / 8), kind = key % 8; if (kind === 0) out[field] = int(); else if (kind === 5) { out[field] = v.getFloat32(i, true); i += 4; } else if (kind === 1) { out[field] = v.getFloat64(i, true); i += 8; } else if (kind === 2) { const n = int(); out[field] = new TextDecoder().decode(b.slice(i, i + n)); i += n; } else return null; }
    // Whole numbers in this format alternate between positive and negative.
    const zig = (n: unknown) => (typeof n !== "number" ? 0 : n % 2 ? -(n + 1) / 2 : n / 2), num = (n: unknown) => (typeof n === "number" && n > 0 ? n : undefined);
    const symbol = out[1], price = num(out[2]), at = zig(out[3]); if (typeof symbol !== "string" || !price || at < 1e12) return null;
    return { symbol, price: +price.toPrecision(7), at, hours: typeof out[7] === "number" ? out[7] : 0, hi: num(out[10]), lo: num(out[11]), vol: num(zig(out[9])) };
  } catch { return null; }
}

/** The source follows at most 100 symbols on one connection and goes silent past that, so they're shared out over a few. Anything left over keeps its regular check. */
const EACH = 95, LINES = 3;
/** Shares symbols out: whatever already has a line keeps it, and new ones fill the gaps. */
export function shareOut(want: string[], now: string[][]): string[][] {
  const left = new Set(want), out = now.map((l) => l.filter((s) => left.delete(s))); for (const s of left) { let l = out.find((x) => x.length < EACH); if (!l) { if (out.length >= LINES) break; out.push((l = [])); } l.push(s); } return out;
}

type Ear = { symbols: Set<string>; hear: (t: Trade) => void };
interface Line { ws: WebSocket | null; want: string[]; asked: Set<string>; tries: number; timer: number; heard: number; }
const ears = new Set<Ear>(); let lines: Line[] = [], guard = 0, soon = 0;
/** Asks only for what's new, and stops what nobody is looking at any more. */
function tell(l: Line) { if (l.ws?.readyState !== WebSocket.OPEN) return; const want = new Set(l.want), less = [...l.asked].filter((s) => !want.has(s)), more = l.want.filter((s) => !l.asked.has(s)); if (less.length) l.ws.send(JSON.stringify({ unsubscribe: less })); if (more.length) l.ws.send(JSON.stringify({ subscribe: more })); l.asked = want; }
function open(l: Line) {
  clearTimeout(l.timer); if (l.ws || !l.want.length || typeof WebSocket === "undefined") return; const s = new WebSocket("wss://streamer.finance.yahoo.com/?version=2"); l.ws = s; l.asked = new Set(); l.heard = Date.now();
  s.onopen = () => tell(l);
  s.onmessage = (e) => { l.heard = Date.now(); l.tries = 0; try { const m = JSON.parse(e.data as string) as { type?: string; message?: string }, t = m.type === "pricing" && m.message ? unpack(m.message) : null; if (t) for (const x of ears) if (x.symbols.has(t.symbol)) x.hear(t); } catch { /* not a price */ } };
  s.onclose = () => { if (l.ws !== s) return; l.ws = null; if (l.want.length) l.timer = window.setTimeout(() => open(l), Math.min(30_000, 1000 * 2 ** l.tries++)); }; s.onerror = () => s.close();
}
const shut = (l: Line) => { clearTimeout(l.timer); const s = l.ws; l.ws = null; l.want = []; s?.close(); };
/** Screens come and go together, so the lines are sorted out once, a moment later. */
function sort() {
  clearTimeout(soon); soon = window.setTimeout(() => {
    const want = [...new Set([...ears].reverse().flatMap((e) => [...e.symbols]))], next = shareOut(want, lines.map((l) => l.want));
    next.forEach((w, i) => { const l = (lines[i] ??= { ws: null, want: [], asked: new Set(), tries: 0, timer: 0, heard: 0 }); if (!w.length) return shut(l); l.want = w; if (l.ws) tell(l); else open(l); });
    // A quiet market sends nothing for a while, which is fine. After two silent minutes the line is checked by opening a new one.
    if (want.length && !guard) guard = window.setInterval(() => { for (const l of lines) if (l.ws?.readyState === WebSocket.OPEN && Date.now() - l.heard > 120_000) l.ws.close(); }, 30_000); if (!want.length) { clearInterval(guard); guard = 0; lines = []; }
  }, 120);
}
/** Listens for trades in these symbols. The connections are shared by every screen. Returns a stop function. */
export function listenTo(symbols: string[], hear: (t: Trade) => void): () => void { if (!symbols.length) return () => {}; const me: Ear = { symbols: new Set(symbols), hear }; ears.add(me); sort(); return () => { ears.delete(me); sort(); }; }

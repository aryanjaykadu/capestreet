import { etc, schnorr } from "@noble/secp256k1";

/** How two strangers' browsers talk without a server of ours, and without ever learning each other's address.
 *  Short signed notes go through public relays, which pass them on and don't keep them. Every run uses a new throwaway key, so nothing links one visit to the next. */
const RELAYS = ["wss://nostr-01.yakihonne.com", "wss://bucket.coracle.social", "wss://nostr.data.haus", "wss://nostr.azzamo.net", "wss://relay.primal.net", "wss://nostrelay.circum.space", "wss://nostr.hifish.org"];
const KIND = 24927, ENOUGH = 5, utf = new TextEncoder();
export type Note = { from: string; topic: string; body: unknown };
interface Event { id: string; pubkey: string; created_at: number; kind: number; tags: string[][]; content: string; sig: string; }
const sha = async (s: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", utf.encode(s)));

export class Wire {
  private secret = crypto.getRandomValues(new Uint8Array(32)); me = ""; private socks = new Map<string, WebSocket>(); private topics = new Map<string, (n: Note) => void>(); private seen = new Set<string>(); private shut = false; private tries = new Map<string, number>(); private rate = new Map<string, number[]>();
  constructor(private onState: (open: number) => void = () => {}) {}
  get open() { return [...this.socks.values()].filter((s) => s.readyState === 1).length; }
  start() { this.me = etc.bytesToHex(schnorr.getPublicKey(this.secret)); for (const u of RELAYS) this.dial(u); }
  private dial(u: string) {
    if (this.shut) return; let s: WebSocket; try { s = new WebSocket(u); } catch { return; } this.socks.set(u, s);
    s.onopen = () => { this.tries.set(u, 0); for (const t of this.topics.keys()) this.ask(s, t); this.onState(this.open); };
    s.onmessage = (m) => { void this.hear(m.data as string); }; s.onclose = () => { this.onState(this.open); const n = (this.tries.get(u) ?? 0) + 1; this.tries.set(u, n); if (!this.shut && n < 5 && this.open < ENOUGH) setTimeout(() => this.dial(u), 700 * 2 ** n); };
  }
  private ask(s: WebSocket, topic: string) { if (s.readyState === 1) s.send(JSON.stringify(["REQ", topic.slice(0, 60), { kinds: [KIND], "#x": [topic], since: Math.floor(Date.now() / 1000) - 8 }])); }
  on(topic: string, f: (n: Note) => void) { this.topics.set(topic, f); for (const s of this.socks.values()) this.ask(s, topic); }
  off(topic: string) { this.topics.delete(topic); for (const s of this.socks.values()) if (s.readyState === 1) s.send(JSON.stringify(["CLOSE", topic.slice(0, 60)])); }
  async say(topic: string, body: unknown) {
    const e = { pubkey: this.me, created_at: Math.floor(Date.now() / 1000), kind: KIND, tags: [["x", topic]], content: JSON.stringify(body) }, id = await sha(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content])), full: Event = { ...e, id: etc.bytesToHex(id), sig: etc.bytesToHex(await schnorr.signAsync(id, this.secret)) }, text = JSON.stringify(["EVENT", full]);
    for (const s of this.socks.values()) if (s.readyState === 1) s.send(text);
  }
  private async hear(raw: string) {
    if (raw.length > 6000) return; let d: unknown; try { d = JSON.parse(raw); } catch { return; } if (!Array.isArray(d) || d[0] !== "EVENT") return; const e = d[2] as Event;
    if (!e || typeof e.id !== "string" || e.pubkey === this.me || e.kind !== KIND || typeof e.content !== "string" || this.seen.has(e.id)) return; const topic = e.tags?.find((t) => t[0] === "x")?.[1], f = topic ? this.topics.get(topic) : undefined; if (!f || !topic) return;
    if (this.seen.size > 4000) this.seen.clear(); this.seen.add(e.id); const now = Date.now(), r = (this.rate.get(e.pubkey) ?? []).filter((t) => now - t < 10_000); if (r.length > 40) return; this.rate.set(e.pubkey, [...r, now]); if (Math.abs(now / 1000 - e.created_at) > 90) return;
    // A relay could change a note or pretend to be someone. The signature says it didn't.
    try { const id = await sha(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content])); if (etc.bytesToHex(id) !== e.id || !(await schnorr.verifyAsync(etc.hexToBytes(e.sig), id, etc.hexToBytes(e.pubkey)))) return; f({ from: e.pubkey, topic, body: JSON.parse(e.content) }); } catch { /* not a note of ours */ }
  }
  stop() { this.shut = true; this.topics.clear(); for (const s of this.socks.values()) try { s.close(); } catch { /* already gone */ } this.socks.clear(); }
}

/**
 * A sealed envelope between two strangers. Their notes pass through public relays, so a friend code in one could be read by anybody.
 * Each side makes a key pair that lasts one visit and puts the public half in its signed note, so a relay can't swap it.
 * Together the two make a secret only they share. That locks the code, and the envelope only opens for the pair it was written for.
 */
const utf = new TextEncoder(), APP = "capefriends1";
export const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
export interface Keys { pub: string; priv: CryptoKey; }
export async function makeKeys(): Promise<Keys> {
  const k = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
  return { pub: b64(new Uint8Array(await crypto.subtle.exportKey("raw", k.publicKey))), priv: k.privateKey };
}
async function shared(mine: Keys, theirs: string, from: string, to: string) {
  const pub = await crypto.subtle.importKey("raw", unb64(theirs), { name: "ECDH", namedCurve: "P-256" }, false, []);
  const bits = await crypto.subtle.deriveBits({ name: "ECDH", public: pub }, mine.priv, 256), base = await crypto.subtle.importKey("raw", bits, "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: new Uint8Array(32), info: utf.encode(`${APP}|${from}|${to}`) }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
export async function seal(mine: Keys, theirs: string, from: string, to: string, text: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12)), box = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: utf.encode(`${from}|${to}`) }, await shared(mine, theirs, from, to), utf.encode(text)));
  return b64(new Uint8Array([...iv, ...box]));
}
/** Null when it was changed, or written by or for somebody else. */
export async function unseal(mine: Keys, theirs: string, from: string, to: string, box: string): Promise<string | null> {
  try {
    const all = unb64(box); if (all.length < 29) return null;
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(0, 12), additionalData: utf.encode(`${from}|${to}`) }, await shared(mine, theirs, from, to), all.slice(12)));
  } catch { return null; }
}
/** Shows that someone holds a one-time pass without saying it out loud. It names both browsers and the code, so nobody else in the room can reuse it. */
export async function proofOf(pass: string, from: string, to: string, code: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", utf.encode(pass), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", k, utf.encode(`${APP}|${from}|${to}|${code}`))), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Safer web sign-in (PKCE, RFC 7636). This browser keeps a secret and sends only its fingerprint, so a stolen address can't finish the sign-in. */
const web64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const makeVerifier = () => web64(crypto.getRandomValues(new Uint8Array(48)));
export const challengeOf = async (verifier: string) => web64(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));

export type Return = { kind: "code"; code: string } | { kind: "tokens"; access: string; refresh: string; secs: number } | { kind: "error"; code: string; text: string };
/** Reads what a sign-in company sent back in the address: a code, the older kind of tokens, or a reason it didn't work. */
export function readReturn(search: string, hash: string): Return | null {
  const q = new URLSearchParams(search), h = new URLSearchParams(hash.replace(/^#/, "")), of = (k: string) => q.get(k) ?? h.get(k) ?? "";
  if (h.get("access_token")) return { kind: "tokens", access: h.get("access_token")!, refresh: h.get("refresh_token") ?? "", secs: Number(h.get("expires_in")) || 3600 };
  if (q.get("code")) return { kind: "code", code: q.get("code")! };
  // Only our sign-in service sends these together, so other parts of the app can still use a plain "error".
  return of("error") && (of("error_description") || of("error_code")) ? { kind: "error", code: of("error_code") || of("error"), text: of("error_description") } : null;
}

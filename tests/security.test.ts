import { readFileSync, readdirSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MOST, body, limit, limits } from "../api/_lib/http";
import { unpack } from "../src/look/backup";
import { readWire } from "../src/squad/protocol";
import { paint } from "../src/code/CodeBox";
import { kept } from "../src/lib/kept";
import { isHome } from "../src/look/home";

const site = JSON.parse(readFileSync("vercel.json", "utf8")) as { headers: { source: string; headers: { key: string; value: string }[] }[] };
const head = (k: string) => site.headers[0].headers.find((h) => h.key === k)?.value ?? "";
const rules = Object.fromEntries(head("Content-Security-Policy").split("; ").map((r) => { const [k, ...v] = r.split(" "); return [k, v]; }));
const from = (ip: string) => new Request("http://localhost/api/x", { headers: { "x-real-ip": ip } });
afterEach(() => { vi.unstubAllGlobals(); delete process.env.STRIPE_SECRET_KEY; });

describe("what the browser is told", () => {
  it("covers every page and lets no page frame us", () => {
    expect(site.headers[0].source).toBe("/(.*)");
    expect(rules["frame-ancestors"]).toEqual(["'none'"]); expect(rules["object-src"]).toEqual(["'none'"]); expect(rules["base-uri"]).toEqual(["'none'"]); expect(rules["default-src"]).toEqual(["'self'"]);
    expect(head("X-Content-Type-Options")).toBe("nosniff"); expect(head("Strict-Transport-Security")).toMatch(/max-age=\d{8}/);
  });
  it("never allows inline code, eval, or a whole outside site to run code", () => {
    expect(rules["script-src"]).not.toContain("'unsafe-inline'"); expect(rules["script-src"]).not.toContain("'unsafe-eval'"); expect(rules["script-src"]).not.toContain("https:");
    for (const x of rules["script-src"].filter((v) => v.startsWith("https:"))) expect(x).toMatch(/@\d+\.\d+\.\d+[^/]*\/$/);
  });
  it("allows exactly the tool versions that are installed", () => {
    for (const name of ["onnxruntime-web", "@mediapipe/tasks-vision"]) { const { version } = JSON.parse(readFileSync(`node_modules/${name}/package.json`, "utf8")); expect(rules["script-src"], `update ${name} in vercel.json`).toContain(`https://cdn.jsdelivr.net/npm/${name}@${version}/`); }
  });
  it("allows every live feed the app connects to", () => {
    const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${d}/${f.name}`) : /\.tsx?$/.test(f.name) ? [`${d}/${f.name}`] : []));
    const used = new Set(files("src").flatMap((f) => readFileSync(f, "utf8").match(/wss:\/\/[a-z0-9.-]+/g) ?? []));
    expect(used.size).toBeGreaterThan(3); for (const u of used) expect(rules["connect-src"]).toContain(u);
  });
  it("keeps code out of the page itself", () => expect(readFileSync("index.html", "utf8")).not.toMatch(/<script(?![^>]*\bsrc=)|\son\w+=/i));
});

describe("the server", () => {
  it("stops one visitor and forgets old ones, however many turn up", () => {
    for (let i = 0; i < 3; i++) limit(from("1.1.1.1"), "t", 3); expect(() => limit(from("1.1.1.1"), "t", 3)).toThrow(/lot of tries/);
    for (let i = 0; i < MOST + 500; i++) limit(from(`flood-${i}`), "t", 3); expect(limits()).toBeLessThanOrEqual(MOST);
  });
  it("stops reading a request that's too big", async () => {
    let sent = 0; const endless = new ReadableStream({ pull(c) { sent++; c.enqueue(new Uint8Array(10_000).fill(97)); } });
    await expect(body(new Request("http://localhost/x", { method: "POST", body: endless, duplex: "half" } as RequestInit))).rejects.toMatchObject({ status: 413 }); expect(sent).toBeLessThan(8);
  });
  it("won't pay out an old or unknown payment", async () => {
    process.env.STRIPE_SECRET_KEY = "sk_test_placeholder"; const { GET } = await import("../api/checkout"), now = Date.now() / 1000, ask = async (s: object) => { vi.stubGlobal("fetch", async () => Response.json(s)); return GET(new Request("http://localhost/api/checkout?session_id=cs_test_abc", { headers: { "x-real-ip": "7.7.7.7" } })); };
    expect(await (await ask({ payment_status: "paid", created: now, metadata: { item: "gold" } })).json()).toMatchObject({ paid: true, kind: "plus" });
    expect((await ask({ payment_status: "paid", created: now - 9 * 86_400, metadata: { item: "gold" } })).status).toBe(410);
    expect(await (await ask({ payment_status: "paid", created: now, metadata: { item: "constructor" } })).json()).toMatchObject({ paid: false });
  });
  it("only asks the price source about real symbols", async () => {
    const get = vi.fn(); vi.stubGlobal("fetch", get);
    for (const r of ["quotes", "history", "glance", "events"]) { const { GET } = await import(`../api/${r}.ts`); for (const bad of ["../../etc", "A?x=1", "http://evil.test", "A%0d%0aX", ""]) expect((await GET(new Request(`http://localhost/api/${r}?symbol=${encodeURIComponent(bad)}&symbols=${encodeURIComponent(bad)}`))).status).toBe(400); }
    expect(get).not.toHaveBeenCalled();
  });
});

describe("things other people send", () => {
  const nasty = `<img src=x onerror=alert(1)>"'&</i><script>`;
  it("code on screen is always plain text", () => { for (const l of ["py", "alpha"] as const) { const out = paint(`${nasty} # ${nasty}\n"${nasty}"`, l); expect(out.replace(/<i class="[a-z]+">|<\/i>/g, "")).not.toContain("<"); } });
  it("a friend's message can't reach the app's insides", () => {
    for (const x of ['{"__proto__":{"bad":1},"t":"msg"}', '{"t":"__proto__"}', '{"t":"constructor"}', "[]", "null", "7", '{"t":"hello","card":{"code":"CAPE-AAAA-AAAA","look":{"__proto__":{"bad":1}}}}']) expect(() => readWire(JSON.parse(x))).not.toThrow();
    expect(({} as { bad?: number }).bad).toBeUndefined();
  });
  it("a tampered backup is refused or cleaned", () => {
    expect(unpack('{"app":"cape-street","saved":{"__proto__":{"bad":1}}}')).toBeNull(); expect(unpack("[".repeat(50_000))).toBeNull();
    const b = unpack('{"app":"cape-street","saved":{"capestreet-v1":{"state":{"done":{},"xp":"lots","__proto__":{"bad":1},"evil":1}}}}'); expect(b?.backup.saved["capestreet-v1"]?.state).toEqual({ done: {} }); expect(({} as { bad?: number }).bad).toBeUndefined();
  });
});

describe("the project", () => {
  it("build robots only use code pinned to an exact version", () => { for (const f of readdirSync(".github/workflows")) for (const m of readFileSync(`.github/workflows/${f}`, "utf8").matchAll(/uses:\s*(\S+)/g)) expect(m[1], f).toMatch(/@[0-9a-f]{40}$/); });
  it("each online save can only be touched by its owner", () => { const sql = readFileSync("cloud/schema.sql", "utf8"); expect(sql).toMatch(/enable row level security/); expect(sql.match(/create policy/g)).toHaveLength(4); expect(sql.match(/\(select auth\.uid\(\)\) = user_id/g)!.length).toBeGreaterThanOrEqual(5); });
});

describe("damaged saves", () => {
  it("keeps the good fields and drops the broken ones", () => {
    const start = { friends: {} as object, list: [] as number[], xp: 5, name: "a", maybe: null as null | object, go: () => 1 };
    expect(kept({ friends: "x", list: 3, xp: "NaN", name: "b", maybe: { a: 1 }, go: 7, extra: 1 }, start)).toEqual({ ...start, name: "b", maybe: { a: 1 }, extra: 1 });
    for (const bad of [null, undefined, 7, "x", []]) expect(kept(bad, start)).toBe(start);
    expect(({} as { bad?: number }).bad).toBeUndefined(); expect(kept(JSON.parse('{"__proto__":{"bad":1}}'), start)).toEqual(start);
  });
});

describe("ownership", () => {
  it("knows its own addresses from a copy", () => {
    const at = (u: string, own?: string) => { const { protocol, hostname } = new URL(u); return isHome({ protocol, hostname }, own); };
    for (const u of ["https://capestreet.vercel.app", "https://capestreet-git-main-x.vercel.app", "http://localhost:5173", "http://192.168.1.4:5173", "cape://localhost/index.html"]) expect(at(u), u).toBe(true);
    for (const u of ["https://capestreet.vercel.app.evil.test", "https://mycapestreet.vercel.app", "https://cape-street.test", "https://10.evil.test"]) expect(at(u), u).toBe(false);
    expect(at("https://www.capestreet.in", "capestreet.in")).toBe(true); expect(at("https://notcapestreet.in", "capestreet.in")).toBe(false);
  });
  it("says who owns it, and credits every package the app uses", () => {
    expect(readFileSync("LICENSE", "utf8")).toMatch(/All rights reserved/); const notes = readFileSync("public/licences.txt", "utf8"), pkg = JSON.parse(readFileSync("package.json", "utf8")); expect(pkg.license).toBe("UNLICENSED");
    for (const [name] of Object.entries(pkg.dependencies)) expect(notes, `run npm run notices to add ${name}`).toContain(`${name} `);
  });
});

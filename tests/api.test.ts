import { afterEach, describe, expect, it, vi } from "vitest";

let visitor = 0;
const post = (body: unknown, ip = `10.0.0.${++visitor}`) => new Request("http://localhost/api/x", { method: "POST", body: JSON.stringify(body), headers: { "x-real-ip": ip } });
afterEach(() => { vi.unstubAllGlobals(); delete process.env.STRIPE_SECRET_KEY; });

describe("checkout", () => {
  it("prices come from the server and unknown items are refused", async () => {
    const { POST, GET } = await import("../api/checkout");
    process.env.STRIPE_SECRET_KEY = "sk_test_placeholder";
    let sent = "";
    vi.stubGlobal("fetch", async (url: string, init: any) => { sent = `${url} ${init.body ?? ""}`; return Response.json(init.method === "POST" ? { url: "https://checkout.stripe.com/x" } : { payment_status: "unpaid", metadata: { item: "wheel" } }); });
    for (const [item, cents] of [["red", 299], ["gold", 599], ["cosmic", 999]] as const) {
      expect(await (await POST(post({ item, usd: 0.01 }))).json()).toEqual({ url: "https://checkout.stripe.com/x" });
      expect(decodeURIComponent(sent)).toContain(`[unit_amount]=${cents}`);
    }
    expect((await POST(post({ item: "constructor" }))).status).toBe(400);
    expect(await (await GET(new Request("http://localhost/api/checkout?session_id=cs_test_abc"))).json()).toMatchObject({ paid: false });
  });
  it("limits one visitor without blocking others", async () => {
    const { POST } = await import("../api/checkout");
    let last = 200;
    for (let i = 0; i < 21; i++) last = (await POST(post({ item: "nope" }, "9.9.9.9"))).status;
    expect(last).toBe(429);
    expect((await POST(post({ item: "nope" }, "9.9.9.8"))).status).toBe(400);
  });
});

describe("status", () => {
  it("reports payments only, and never the key", async () => {
    const { GET } = await import("../api/status");
    expect(await GET().json()).toEqual({ pay: "off" });
    process.env.STRIPE_SECRET_KEY = "sk_test_placeholder";
    const text = await GET().text();
    expect(JSON.parse(text)).toEqual({ pay: "test" });
    expect(text).not.toContain("placeholder");
  });
});

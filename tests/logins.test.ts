import { beforeEach, describe, expect, it, vi } from "vitest";
const mem = new Map<string, string>(), box = () => ({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) });
const place = { origin: "https://cape.test", protocol: "https:", hostname: "cape.test", search: "", hash: "", assign: vi.fn(), reload: vi.fn() };
vi.stubGlobal("localStorage", box()); vi.stubGlobal("location", place); vi.stubGlobal("history", { replaceState: () => { place.search = ""; place.hash = ""; } });
vi.stubGlobal("document", { querySelector: () => null, createElement: () => ({ setAttribute: () => {} }), body: { append: () => {} }, hidden: false, addEventListener: () => {} });
vi.stubEnv("VITE_SUPABASE_URL", "https://db.test/"); vi.stubEnv("VITE_SUPABASE_ANON_KEY", "public");
const pick = vi.fn(); vi.mock("../src/people/Choose", () => ({ choose: pick }));
const { challengeOf, makeVerifier, readReturn } = await import("../src/people/pkce");
const { PLACES, cleanPhone, findPlaces, fullPhone, guessPlace, phoneTrouble, placeOf, showPhone } = await import("../src/people/phone");
const { boxed, hasWhatsApp, markYoung, mayGoOnline, saidYoung, waysFrom } = await import("../src/people/ways");
const { codeTrouble, plainly, returnTrouble } = await import("../src/people/trouble");
const { covers, join, markOf, newest, partsOf, sumOf, verdict } = await import("../src/people/merge");
const { PARTS, add, begin, change, me, newPerson, read, usePeople } = await import("../src/people/people");
const cloud = await import("../src/people/cloud"), { arrive, catchUp } = await import("../src/people/arrive");

const save = (name: string, xp: number, done: string[] = [], more: Record<string, string> = {}) => ({ ...Object.fromEntries(PARTS.map((k) => [k, null])), "capestreet-v1": JSON.stringify({ state: { onboarded: true, xp, done: Object.fromEntries(done.map((d) => [d, 1])) } }), "capestreet-hero": JSON.stringify({ state: { name } }), ...more }) as Record<string, string | null>;
const disk = (room = Infinity) => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, removeItem: (k: string) => void m.delete(k), setItem: (k: string, v: string) => { const used = [...m].reduce((n, [a, b]) => n + (a === k ? 0 : b.length), 0); if (used + v.length > room) throw new Error("full"); m.set(k, v); } }; };
const wear = (d: { setItem: (k: string, v: string) => void }, p: Record<string, string | null>) => { for (const [k, v] of Object.entries(p)) if (v !== null) d.setItem(k, v); };
const names = (d: Parameters<typeof read>[0]) => read(d).list.map((p) => p.name).sort();

describe("which ways are shown", () => {
  it("only the ones that are switched on, in order", () => { expect(waysFrom({ external: { github: true, email: true, google: true, azure: false, phone: true, linkedin_oidc: true } })).toEqual(["google", "phone", "email", "github", "linkedin_oidc"]); });
  it("nothing from an empty or odd answer", () => { for (const s of [null, {}, { external: {} }, { external: { google: "yes" as never } }]) expect(waysFrom(s)).toEqual([]); });
  it("X shows once, whichever kind is on", () => { expect(waysFrom({ external: { twitter: true } })).toEqual(["twitter"]); expect(waysFrom({ external: { twitter: true } }, { also: ["x"] })).toEqual(["x"]); });
  it("inside an app, only codes", () => { expect(waysFrom({ external: { google: true, apple: true, phone: true, email: true } }, { inApp: true })).toEqual(["phone", "email"]); expect(boxed("Mozilla/5.0 (Linux; Android 15; Pixel 9; wv) Chrome/130")).toBe(true); expect(boxed("Mozilla/5.0 (iPhone) Instagram 300.0")).toBe(true); expect(boxed("Mozilla/5.0 (Linux; Android 15) Chrome/130 Mobile Safari/537.36")).toBe(false); });
  it("WhatsApp needs Twilio", () => { expect(hasWhatsApp({ external: { phone: true }, sms_provider: "twilio_verify" })).toBe(true); expect(hasWhatsApp({ external: { phone: true }, sms_provider: "vonage" })).toBe(false); expect(hasWhatsApp({ external: { phone: false }, sms_provider: "twilio" })).toBe(false); });
});
describe("under 13", () => {
  it("no account without a known age of 13 or more", () => { expect((["u10", "10", "13", "18", "25", undefined] as const).map((a) => mayGoOnline(a, false))).toEqual([false, false, true, true, true, false]); });
  it("going back and picking an older age doesn't open it", () => { markYoung(); expect(mayGoOnline("18", saidYoung())).toBe(false); markYoung(false); expect(mayGoOnline("18", saidYoung())).toBe(true); });
});
describe("phone numbers", () => {
  const IN = placeOf("IN"), US = placeOf("US"), to = (raw: string, p = IN) => { const c = cleanPhone(raw, p); return `${c.place.id} ${fullPhone(c.place, c.n)}`; };
  it("cleans what people really type and paste", () => { for (const x of ["98765 43210", "098765-43210", "+91 98765 43210", "0091 9876543210", "919876543210", "९८७६५ ४३२१०", " (98765) 43210 "]) expect(to(x), x).toBe("IN +919876543210"); expect(to("+44 7700 900123")).toBe("GB +447700900123"); expect(to("1 (415) 555-0132", US)).toBe("US +14155550132"); expect(to("+39 06 1234 5678")).toBe("IT +390612345678"); expect(to("8 912 345 67 89", placeOf("RU"))).toBe("RU +79123456789"); expect(to("+1 416 555 0132", placeOf("CA"))).toBe("CA +14165550132"); expect(to("+358 40 1234567")).toContain("FI"); });
  it("copes with nothing and nonsense", () => { expect(cleanPhone("", IN).n).toBe(""); expect(cleanPhone("hello", IN).n).toBe(""); expect(cleanPhone("+", IN).n).toBe(""); });
  it("says what's wrong", () => { expect(phoneTrouble(IN, "9876543210")).toBe(""); expect(phoneTrouble(IN, "")).toMatch(/Type/); expect(phoneTrouble(IN, "98765")).toMatch(/5 digits.*10/); expect(phoneTrouble(IN, "1234567890")).toMatch(/6, 7, 8 or 9/); expect(phoneTrouble(IN, "9999999999")).not.toBe(""); expect(phoneTrouble(US, "1155550132")).not.toBe(""); });
  it("guesses the country from the clock", () => { expect(guessPlace("Asia/Kolkata").id).toBe("IN"); expect(guessPlace("Asia/Calcutta", "en-US").id).toBe("IN"); expect(guessPlace("America/New_York").id).toBe("US"); expect(guessPlace("Europe/Kyiv").id).toBe("UA"); expect(guessPlace("Etc/Nowhere", "pt-BR").id).toBe("BR"); expect(guessPlace("", "")).toBe(PLACES[0]); });
  it("finds countries by name, accent or code", () => { expect(findPlaces("ind")[0].id).toBe("IN"); expect(findPlaces("+91").map((p) => p.id)).toContain("IN"); expect(findPlaces("turk")[0].id).toMatch(/TR|TM/); expect(findPlaces("cote").map((p) => p.id)).toContain("CI"); expect(findPlaces("zzzz")).toEqual([]); expect(findPlaces("भारत", "hi")[0].id).toBe("IN"); });
  it("every row makes sense", () => { expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length); for (const p of PLACES) { expect(p.dial, p.id).toMatch(/^[1-9]\d{0,2}$/); expect(p.min <= p.max && p.max + p.dial.length <= 16, p.id).toBe(true); } expect(showPhone(IN, "9876543210")).toBe("+91 98765 43210"); });
});
describe("safer web sign-in", () => {
  it("matches the example in RFC 7636", async () => { expect(await challengeOf("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"); });
  it("makes a new secret every time", () => { expect(makeVerifier()).toMatch(/^[\w-]{64}$/); expect(makeVerifier()).not.toBe(makeVerifier()); });
  it("reads a code, the older tokens and a refusal, and leaves other links alone", () => {
    expect(readReturn("?code=abc", "")).toEqual({ kind: "code", code: "abc" }); expect(readReturn("", "#access_token=a&refresh_token=r&expires_in=60")).toEqual({ kind: "tokens", access: "a", refresh: "r", secs: 60 });
    expect(readReturn("?error=access_denied&error_description=The+user+denied", "#error=access_denied&sb=")).toMatchObject({ kind: "error", code: "access_denied" }); for (const [a, b] of [["", ""], ["", "#stock=TCS.NS"], ["?checkout=success&session_id=x", ""]]) expect(readReturn(a, b)).toBeNull();
  });
  it("Cancel isn't an error, and the rest is said plainly", () => { expect(returnTrouble("access_denied", "The user denied")).toMatch(/without signing in/); expect(returnTrouble("server_error", "Error getting user email from external provider")).toMatch(/email/); expect(plainly(429, "over_sms_send_rate_limit")).toMatch(/Too many/); expect(plainly(0, "offline")).toMatch(/No signal/); expect(plainly(503, "")).toMatch(/trouble/); expect(plainly(400, "never_seen")).toMatch(/Try again/); });
  it("tells a wrong code from an old one by its age", () => { expect(codeTrouble(5000)).toMatch(/right code/); expect(codeTrouble(300_000)).toMatch(/or it has run out/); expect(codeTrouble(3_600_000)).toMatch(/has run out/); });
});

describe("which hero an account keeps", () => {
  const no = { same: false, touched: true }, yes = { same: true, touched: true }, a = save("Asha", 100, ["m:1"]), b = save("Ben", 900, ["s:1"]);
  it("never asks when one side is empty", () => { expect(verdict(a, null, no)).toBe("here"); expect(verdict(null, b, no)).toBe("there"); expect(verdict(save("New", 0), b, no)).toBe("there"); expect(verdict(a, save("New", 0), no)).toBe("here"); expect(verdict(null, null, no)).toBe("here"); expect(verdict(a, { "capestreet-v1": "{broken" }, no)).toBe("here"); });
  it("asks when both have been played", () => { expect(verdict(a, b, no)).toBe("ask"); expect(verdict(a, b, yes)).toBe("ask"); });
  it("the same hero carries on from the further point", () => { const more = save("Asha", 300, ["m:1", "m:2"]); expect(verdict(more, a, yes)).toBe("here"); expect(verdict(a, more, yes)).toBe("there"); expect(verdict(b, a, { same: true, touched: false })).toBe("there"); });
  it("trades count, even with no new XP", () => { const t = save("Asha", 100, ["m:1"], { "capestreet-trade": "mine" }); expect(covers(a, t)).toBe(false); expect(covers(t, a)).toBe(true); });
  it("the fingerprint ignores what changes by itself", () => { const f = (o: object) => markOf({ "capestreet-v1": JSON.stringify({ state: { xp: 5, ...o } }) }); expect(f({ used: 1, hearts: 5 })).toBe(f({ used: 2, hearts: 3 })); expect(f({ xp: 6 })).not.toBe(f({})); });
  it("reads damaged saves as nothing", () => { expect(sumOf(null)).toBeNull(); expect(sumOf({ "capestreet-v1": "[]" })).toBeNull(); expect(sumOf({ "capestreet-v1": '{"state":{"onboarded":true,"xp":"lots","done":null}}' })).toMatchObject({ xp: 0, done: [], name: "Captain Compound" }); });
});
describe("nobody loses a hero", () => {
  const link = { cloud: "acc", email: "a@b.co", phone: undefined, via: "google" as const }, a = save("Asha", 100, ["m:1"]), b = save("Ben", 900, ["s:1"]);
  const guest = (d: ReturnType<typeof disk>, p = a) => { add(d, { ...newPerson({ name: sumOf(p)!.name }), id: "g", guest: true }); wear(d, p); };
  it("keeping the guest parks the account's old hero here", () => { const d = disk(); guest(d); expect(join(d, { link, side: "here", theirs: b, spares: [b], now: 5 })).toBe(true); expect(read(d)).toMatchObject({ now: "g" }); expect(read(d).list.find((p) => p.id === "g")).toMatchObject({ cloud: "acc", guest: false }); expect(partsOf(d)).toEqual(a); expect(names(d)).toEqual(["Asha", "Ben copy"]); change(d, read(d).list.find((p) => p.id !== "g")!.id, 6); expect(partsOf(d)).toEqual(b); });
  it("keeping the account's hero leaves the guest here", () => { const d = disk(); guest(d); expect(join(d, { link, side: "there", theirs: b, now: 5 })).toBe(true); expect(partsOf(d)).toEqual(b); expect(names(d)).toEqual(["Asha", "Ben"]); change(d, "g", 6); expect(partsOf(d)).toEqual(a); });
  it("a guest who hasn't played makes way without leaving clutter", () => { const d = disk(); guest(d, save("New", 0)); join(d, { link, side: "there", theirs: b, now: 5 }); expect(names(d)).toEqual(["Ben"]); expect(partsOf(d)).toEqual(b); });
  it("goes back to the account's own profile when it's already here", () => { const d = disk(); add(d, { ...newPerson({ name: "Ben" }), id: "q", cloud: "acc" }); wear(d, b); change(d, "", 2); guest(d); const n = newest(d, "acc", a); expect(sumOf(n.theirs)!.name).toBe("Ben"); expect(n.spares).toHaveLength(1); expect(join(d, { link, side: "there", theirs: b, now: 5 })).toBe(true); expect(read(d).now).toBe("q"); expect(partsOf(d)).toEqual(b); expect(names(d)).toEqual(["Asha", "Ben"]); });
  it("a full device changes nothing at all", () => { const d = disk(); guest(d); const was = new Map(d.m), full = disk([...d.m.values()].join("").length + 60); for (const [k, v] of was) full.m.set(k, v); expect(join(full, { link, side: "there", theirs: b, now: 5 })).toBe(false); expect(full.m).toEqual(was); });
});

describe("signing in, against a pretend server", () => {
  let row: { data: { made: number; parts: Record<string, string | null> }; updated_at: string } | null, calls: string[], tick = 0;
  const tokens = { access_token: "t", refresh_token: "r", expires_in: 3600, user: { id: "acc", email: "a@b.co" } }, reply = (status: number, body: unknown) => ({ ok: status < 400, status, text: async () => JSON.stringify(body) });
  beforeEach(() => {
    mem.clear(); usePeople.setState({ now: "", list: [] }); row = null; calls = []; pick.mockReset(); place.reload.mockReset(); place.assign.mockReset(); markYoung(false);
    vi.stubGlobal("fetch", async (url: string, o: { method: string; body?: string }) => {
      const u = url.replace("https://db.test", ""), body = o.body ? JSON.parse(o.body) : null; calls.push(`${o.method} ${u.split("?")[0]}`);
      if (u.includes("grant_type=pkce")) return body.auth_code === "good" && body.code_verifier ? reply(200, tokens) : reply(404, { error_code: "flow_state_not_found" });
      if (u.includes("/verify")) return body.token === "123456" ? reply(200, tokens) : reply(403, { error_code: "otp_expired", msg: "Token has expired or is invalid" });
      if (u.includes("/rest/v1/saves")) {
        if (o.method === "GET") return reply(200, row ? [row] : []);
        if (o.method === "PATCH") { const want = /updated_at=eq\.([^&]+)/.exec(u)?.[1]; if (!row || (want && decodeURIComponent(want) !== row.updated_at)) return reply(200, []); }
        else if (row) return reply(409, { code: "23505" });
        row = { data: body.data, updated_at: `v${++tick}` }; return reply(200, [{ updated_at: row.updated_at }]);
      }
      return reply(200, {});
    });
  });
  const play = (name: string, xp: number) => { begin({ name, age: "18", guest: true }); wear(localStorage, save(name, xp, [`${name}:1`])); }, web = async (code = "good") => { await cloud.goTo("google"); place.search = `?code=${code}`; const s = await cloud.comeBack(); return s && arrive(s, "google"); };
  it("leaves with a fingerprint of the secret, never the secret", async () => { play("Asha", 10); await cloud.goTo("azure"); const u = new URL(place.assign.mock.calls[0][0] as string); expect(u.searchParams.get("provider")).toBe("azure"); expect(u.searchParams.get("scopes")).toBe("email"); expect(u.searchParams.get("code_challenge")).toBe(await challengeOf(cloud.note()!.verifier)); expect(u.href).not.toContain(cloud.note()!.verifier); });
  it("a guest's progress goes with them", async () => { play("Asha", 100); expect(await web()).toBe("kept"); expect(place.search).toBe(""); expect(me()).toMatchObject({ name: "Asha", cloud: "acc", via: "google", guest: false }); await vi.waitFor(() => expect(sumOf(row!.data.parts)).toMatchObject({ name: "Asha", xp: 100 })); expect(pick).not.toHaveBeenCalled(); });
  it("asks when the account has a hero too, and keeps both", async () => { row = { data: { made: 1, parts: save("Ben", 900, ["s:1"]) }, updated_at: "old" }; play("Asha", 100); pick.mockResolvedValue("there"); expect(await web()).toBe("moved"); expect(place.reload).toHaveBeenCalled(); expect(sumOf(partsOf(localStorage))!.name).toBe("Ben"); expect(names(localStorage)).toEqual(["Asha", "Ben"]); expect(sumOf(row.data.parts)!.name).toBe("Ben"); });
  it("Not now changes nothing", async () => { row = { data: { made: 1, parts: save("Ben", 900) }, updated_at: "old" }; play("Asha", 100); pick.mockResolvedValue("neither"); expect(await web()).toBe("stopped"); expect(cloud.session()).toBeNull(); expect(me()).toMatchObject({ name: "Asha", guest: true }); expect(row.updated_at).toBe("old"); });
  it("a code from somewhere else, or a used one, is refused and nothing breaks", async () => { play("Asha", 100); expect(await web("bad")).toBeNull(); place.search = "?code=good"; expect(await cloud.comeBack()).toBeNull(); expect(cloud.session()).toBeNull(); });
  it("a link nobody here asked for has to be confirmed", async () => { play("Asha", 100); place.hash = "#access_token=t&refresh_token=r&expires_in=60"; pick.mockResolvedValue("neither"); const s = await cloud.comeBack(); expect(s?.cold).toBe(true); expect(await arrive({ ...s!, id: "acc" }, "google")).toBe("stopped"); expect(me()!.cloud).toBeUndefined(); });
  it("under-13s are refused everywhere", async () => { begin({ name: "Kit", age: "10" }); await expect(cloud.sendCode({ email: "a@b.co" })).rejects.toThrow(); await expect(cloud.goTo("google")).rejects.toThrow(); place.search = "?code=good"; expect(await cloud.comeBack()).toBeNull(); expect(await arrive({ access: "t", refresh: "r", until: 9e15, id: "acc", email: "" }, "email")).toBe("stopped"); expect(calls.filter((c) => !c.includes("logout"))).toEqual([]); });
  it("somebody new without an age is asked first", async () => { expect(await arrive({ access: "t", refresh: "r", until: 9e15, id: "acc", email: "" }, "email")).toBe("age"); expect(usePeople.getState().list).toEqual([]); });
  it("a new account starts a new hero", async () => { expect(await arrive(await cloud.checkCode({ email: "A@b.co " }, "123456"), "email", { age: "13" })).toBe("fresh"); expect(me()).toMatchObject({ cloud: "acc", email: "a@b.co", age: "13" }); await expect(cloud.checkCode({ email: "a@b.co" }, "000000", { age: 1000 })).rejects.toThrow(/right code/); });
  it("never saves one person's progress into another's account", async () => { play("Asha", 100); await web(); await vi.waitFor(() => expect(row).toBeTruthy()); const v = row!.updated_at; change(localStorage, "", 5); usePeople.setState(read(localStorage)); play("Ben", 5); expect(cloud.session()).toBeNull(); expect(await cloud.push()).toBe(false); expect(row!.updated_at).toBe(v); });
  it("won't write over what another device saved, and picks it up instead", async () => {
    play("Asha", 100); await web(); await vi.waitFor(() => expect(cloud.session()?.seen).toBeTruthy()); wear(localStorage, { "capestreet-v1": save("Asha", 100, ["Asha:1"])["capestreet-v1"] });
    row = { data: { made: 2, parts: save("Asha", 500, ["Asha:1", "m:2"]) }, updated_at: "phone" }; expect(await cloud.newer()).toBe(true); wear(localStorage, { "capestreet-v1": save("Asha", 101, ["Asha:1"])["capestreet-v1"] }); expect(await cloud.push()).toBe(false); expect(row.updated_at).toBe("phone");
    await catchUp(); expect(sumOf(partsOf(localStorage))!.xp).toBe(500); expect(pick).not.toHaveBeenCalled(); expect(place.reload).toHaveBeenCalled();
  });
  it("a bad connection never signs anyone out", async () => { play("Asha", 100); await web(); await vi.waitFor(() => expect(cloud.session()?.seen).toBeTruthy()); cloud.keep({ ...cloud.session()!, until: 0 }); vi.stubGlobal("fetch", async () => { throw new TypeError("offline"); }); expect(await cloud.live()).toBeNull(); expect(cloud.session()).not.toBeNull(); await expect(cloud.wipe()).rejects.toThrow(/No signal/); expect(me()!.cloud).toBe("acc"); });
});

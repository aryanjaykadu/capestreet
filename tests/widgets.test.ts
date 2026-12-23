import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { WIDGETS, shift } from "../src/widgets/Board";
import { deskState, ideaOf, ideaToday, readLog } from "../src/widgets/desk";
import { ICONS, unlocked } from "../src/look/icons";
import { placeOf } from "../src/look/install";
import { BADGES } from "../src/data/items";
import { IDEAS } from "../src/tracks";
import { useGame } from "../src/store";
import { TABS } from "../src/nav";

const T = Date.UTC(2026, 11, 22, 12), json = (f: string) => JSON.parse(readFileSync(`public/${f}`, "utf8"));
const state = () => deskState({ done: { "stocks.pe:1": 1 }, mem: {}, streak: 3, lastDay: "", stopLoss: 0 }, T);
/** The service worker's own code, run with stand-ins for the browser. */
const worker = new Function("self", "caches", "fetch", `${readFileSync("public/widgets/worker.js", "utf8")}; return { act, quizData, ideaData };`)({ addEventListener() {} }, {}, () => {}) as { act: (s: object, a: string) => any; quizData: (s: object) => any; ideaData: (s: object, now: number) => any };

describe("the board", () => {
  it("moves a tile to where another one sits", () => { expect(shift(["a", "b", "c", "d"], "d", "b")).toEqual(["a", "d", "b", "c"]); expect(shift(["a", "b", "c"], "a", "c")).toEqual(["b", "c", "a"]); expect(shift(["a", "b"], "x", "a")).toEqual(["a", "b"]); });
  it("starts with tiles that exist", () => { const ids = WIDGETS.map((w) => w.id); expect(new Set(ids).size).toBe(ids.length); for (const id of useGame.getState().widgets) expect(ids).toContain(id); });
});

describe("the idea of the day", () => {
  it("visits every idea before repeating", () => { expect(new Set(Array.from({ length: IDEAS.length }, (_, d) => ideaOf(d).id)).size).toBe(IDEAS.length); });
  it("matches between the app and the Windows board, today and for a month", () => { for (const d of [0, 1, 13, 29]) expect(worker.ideaData(state(), T + d * 86_400_000).term).toBe(ideaToday(T + d * 86_400_000).term); });
});

describe("the Windows widget", () => {
  it("shows a question, marks it, and moves on", () => {
    let s = { ...state(), at: 0, picked: null, log: [] } as any;
    expect(s.deck.length).toBeGreaterThan(5);
    const q = worker.quizData(s); expect(q.told).toBe(false); expect(q.opts[0].verb).toBe("answer0"); expect(q.why).toBe("");
    const right = s.deck[0].a, wrong = right ? 0 : 1;
    expect(worker.quizData(worker.act(s, `answer${right}`)).verdict).toBe("Right.");
    s = worker.act(s, `answer${wrong}`); expect(worker.quizData(s).verdict).toContain(s.deck[0].opts[right]); expect(s.log).toEqual([{ key: "stocks.pe", right: false }]);
    expect(worker.act(s, "answer1")).toBeNull();
    s = worker.act(s, "next"); expect(s.at).toBe(1); expect(worker.quizData(s).told).toBe(false);
    expect(worker.act(s, "rm -rf")).toBeNull();
  });
  it("starts with a working deck before the app has ever opened", () => { const s = json("widgets/start.json"); for (const c of s.deck) expect(c.opts[c.a]).toBeTruthy(); expect(worker.quizData(s).opts).toHaveLength(4); expect(worker.ideaData(s, T).term).toBeTruthy(); });
  it("ignores answers that aren't answers", () => { expect(readLog([{ key: "a", right: true, x: 1 }, { key: 3, right: true }, null, { key: "b" }])).toEqual([{ key: "a", right: true }]); expect(readLog("no")).toEqual([]); });
  it("only uses fields the worker sends", () => {
    const fields = (f: string) => [...readFileSync(`public/widgets/${f}.json`, "utf8").matchAll(/\$\{(\w+)\}/g)].map((m) => m[1]);
    const q = worker.quizData(json("widgets/start.json")), i = worker.ideaData(json("widgets/start.json"), T);
    for (const f of fields("question")) expect(f in q || f in q.opts[0], f).toBe(true);
    for (const f of fields("idea")) expect(f in i, f).toBe(true);
  });
});

describe("icons and installing", () => {
  const files = ["manifest.webmanifest", ...ICONS.filter((i) => i.id !== "classic").map((i) => `icons/${i.id}.webmanifest`)];
  it("has every file each manifest names, under one app id", () => {
    for (const f of files) {
      const m = json(f); expect(m.id).toBe("/"); expect(m.icons.some((i: any) => i.purpose === "maskable")).toBe(true);
      const srcs = [...m.icons, ...m.shortcuts.flatMap((s: any) => s.icons), ...m.widgets.flatMap((w: any) => [...w.icons, ...w.screenshots, { src: w.data }, { src: w.ms_ac_template }])].map((x: any) => x.src);
      for (const s of srcs) expect(existsSync(`public${s}`), `${f} ${s}`).toBe(true);
      for (const s of m.shortcuts) expect(["review", "teach", "call", ...TABS]).toContain(s.url.slice(2));
    }
  });
  it("ships tab and home-screen art for every icon", () => { for (const i of ICONS) for (const e of [".svg", "-180.png", "-192.png", "-512.png", "-mask.png"]) expect(existsSync(`public/icons/${i.id}${e}`), i.id + e).toBe(true); });
  it("locks icons behind badges that can be earned", () => {
    const ids = BADGES.map((b) => b.id); for (const i of ICONS) if (i.need && i.need !== "plus") expect(ids).toContain(i.need);
    const grizz = ICONS.find((i) => i.id === "grizz")!, foil = ICONS.find((i) => i.id === "foil")!;
    expect(unlocked(grizz, { badges: {}, plusUntil: 0 })).toBe(false); expect(unlocked(grizz, { badges: { boss: 1 }, plusUntil: 0 })).toBe(true);
    expect(unlocked(foil, { badges: {}, plusUntil: 0 })).toBe(false); expect(unlocked(foil, { badges: {}, plusUntil: Date.now() + 1e6 })).toBe(true);
  });
  it("tells devices apart", () => { expect(placeOf("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0)")).toBe("iphone"); expect(placeOf("Macintosh; Intel Mac OS X", 5)).toBe("iphone"); expect(placeOf("Macintosh; Intel Mac OS X", 0)).toBe("other"); expect(placeOf("Linux; Android 16")).toBe("android"); expect(placeOf("Windows NT 10.0")).toBe("windows"); });
});

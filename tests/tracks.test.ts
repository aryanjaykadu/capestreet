import { describe, expect, it } from "vitest";
import { CURVES, type Exercise } from "../src/data/course";
import type { Quote } from "../src/trade/feed";
import { LEVEL_COUNT, TEMPLATE_COUNT, TRACKS, buildLevel, levelTitle, liveLevel, parseLevelId } from "../src/tracks";
import { bayes, blackScholes, bondPrice, cdf, choose, compound, futureOfSaving, kelly, loanPayment, macaulay, sharpe, variance } from "../src/tracks/math";

const SEEDS = [0, 1, 2, 3, 4, 5];
const skills = TRACKS.flatMap((t) => t.skills);
const levels = skills.flatMap((s) => Array.from({ length: s.levels }, (_, i) => ({ skill: s, lv: i + 1 })));
const prompt = (e: Exercise) => (e.t === "teach" ? e.title : e.t === "swipe" ? e.card : e.t === "match" ? "match" : e.q);
/** The number an option shows, or null when it is words. */
const asNumber = (s: string) => (/^−?[$€₹]?[\d,]+(\.\d+)?( ?(%|x|years|shares|bps|months|cents|minutes|points|million|mugs|days))?$/.test(s) ? Number(s.replace("−", "-").replace(/[^\d.-]/g, "")) : null);
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);

/** Plain asserts here: this runs over a million times, and expect() is far slower. */
const ok = (pass: boolean, at: string) => { if (!pass) throw new Error(at); };
function check(e: Exercise, at: string) {
  for (const s of strings(e)) {
    ok(!/NaN|undefined|Infinity|null|\[object/.test(s), `${at}: broken text "${s}"`);
    ok(!/[\u2014\u{1F300}-\u{1FAFF}]/u.test(s), `${at}: em dash or emoji "${s}"`);
    ok(!/\d\.\d{6,}/.test(s), `${at}: unrounded number "${s}"`);
    ok(s.trim().length > 0, `${at}: empty text`);
  }
  if (e.t === "pick") {
    ok(e.opts.length === 4 && new Set(e.opts).size === 4, `${at}: options ${e.opts}`);
    ok(Number.isInteger(e.a) && e.a >= 0 && e.a < 4, `${at}: answer index ${e.a}`);
    const nums = e.opts.map(asNumber);
    if (nums.every((n) => n !== null)) ok(nums.every((n, i) => i === e.a || n !== nums[e.a]), `${at}: distractor equals the answer ${e.opts}`);
  }
  if (e.t === "num") {
    ok(Number.isFinite(e.a) && e.a > 0, `${at}: answer ${e.a}`);
    ok(String(e.a).length <= 9 && /^\d+(\.\d{1,4})?$/.test(String(e.a)), `${at}: can't be typed ${e.a}`);
    ok(e.tol! > 0 && e.tol! < Math.max(1.02, e.a * 0.02), `${at}: ${e.a} tolerance ${e.tol}`);
  }
  if (e.t === "slide") {
    const steps = (e.a - e.min) / e.step;
    ok(e.a >= e.min && e.a <= e.max && Math.abs(steps - Math.round(steps)) < 1e-9, `${at}: off the slider ${e.a}`);
    ok(Math.abs(e.start - e.a) > e.tol && Number.isFinite(CURVES[e.curve].f(e.a)), `${at}: starts on the answer`);
  }
  if (e.t === "build") {
    const left = [...e.tiles];
    for (const x of e.a) { const i = left.indexOf(x); ok(i >= 0, `${at}: missing tile ${x}`); left.splice(i, 1); }
    ok(left.length > 0 && !e.a.every((x, i) => e.tiles[i] === x), `${at}: starts solved or has no spare tile`);
  }
  if (e.t === "match") ok(e.pairs.length === 4 && new Set(e.pairs.map((p) => p[0])).size === 4 && new Set(e.pairs.map((p) => p[1])).size === 4, `${at}: pairs`);
  if (e.t === "tap") {
    ok(e.a >= 0 && e.a < e.candles.length && e.candles.every(([o, h, l, c]) => h >= Math.max(o, c) && l <= Math.min(o, c) && l > 0), `${at}: candles`);
    if (e.level !== undefined) ok(e.candles.findIndex((c) => c[2] <= e.level!) === e.a, `${at}: stop day`);
  }
}

describe("the tracks", () => {
  it("cover sixteen subjects and well over two thousand levels", () => {
    expect(TRACKS.map((t) => t.id)).toEqual(["money", "india", "stocks", "charts", "trading", "options", "accounts", "quant", "alphas", "economy", "risk", "crypto", "startups", "mindset", "life", "earn"]);
    expect(LEVEL_COUNT).toBe(levels.length);
    expect(LEVEL_COUNT).toBeGreaterThan(2000);
    expect(TEMPLATE_COUNT).toBeGreaterThan(600);
    expect(new Set(skills.map((s) => s.id)).size).toBe(skills.length);
    for (const t of TRACKS) for (const s of t.skills) expect(s.id.startsWith(`${t.id}.`)).toBe(true);
    console.log(`${TRACKS.length} tracks, ${skills.length} skills, ${LEVEL_COUNT} levels, ${TEMPLATE_COUNT} question templates`);
  });

  for (const t of TRACKS) it(`${t.name}: every level is sound with several seeds`, () => {
    for (const s of t.skills) for (let lv = 1; lv <= s.levels; lv++) for (const seed of SEEDS) {
      const l = buildLevel(s.id, lv, seed), at = `${l.id} seed ${seed}`;
      ok(l.id === `${s.id}:${lv}` && l.ex.length >= 8 && l.ex.length <= 10 && l.ex.at(-1)!.t === "play", `${at}: ${l.ex.length} cards`);
      ok((l.ex[0].t === "teach") === ((lv - 1) % 5 === 0) && l.ex.slice(1).every((e) => e.t !== "teach"), `${at}: teach card`);
      const p = l.ex.map(prompt);
      ok(new Set(p).size === p.length, `${at}: repeated prompt ${p}`);
      l.ex.forEach((e, i) => check(e, `${at} #${i + 1} ${prompt(e)}`));
    }
  }, 60000);

  it("teach four different ideas per skill", () => {
    for (const s of skills) expect(new Set([1, 6, 11, 16].map((lv) => prompt(buildLevel(s.id, lv).ex[0]))).size, s.id).toBe(4);
  });

  it("are the same every time for one seed and fresh for another", () => {
    for (const { skill, lv } of levels) {
      const once = JSON.stringify(buildLevel(skill.id, lv, 7));
      ok(once === JSON.stringify(buildLevel(skill.id, lv, 7)), `${skill.id}:${lv} changed between builds`);
      ok(once !== JSON.stringify(buildLevel(skill.id, lv, 8)), `${skill.id}:${lv} ignores the seed`);
    }
  }, 60000);

  it("use every kind of question", () => {
    const seen = new Set(levels.flatMap(({ skill, lv }) => buildLevel(skill.id, lv).ex.map((e) => e.t)));
    expect([...seen].sort()).toEqual(["build", "code", "formula", "match", "num", "pick", "play", "slide", "swipe", "tap", "teach"]);
  });

  it("read level ids both ways", () => {
    expect(parseLevelId("stocks.pe:7")).toEqual({ skillId: "stocks.pe", level: 7 });
    for (const bad of ["stocks.pe:0", "stocks.pe:21", "stocks.nope:1", "u1l1", "", "stocks.pe:7x"]) expect(parseLevelId(bad)).toBeNull();
    expect(levelTitle("stocks.pe", 7)).toBe("P/E and multiples 7");
    expect(() => buildLevel("nope.nope", 1)).toThrow();
  });
});

describe("the formulas, worked out a second way", () => {
  it("compound growth and saving", () => {
    let v = 1000; for (let i = 0; i < 12; i++) v += v * 0.07;
    expect(compound(1000, 7, 12)).toBeCloseTo(v, 6);
    expect(futureOfSaving(2000, 6, 20)).toBeCloseTo((2000 * (1.06 ** 20 - 1)) / 0.06, 4);
  });
  it("loan payments clear the loan exactly", () => {
    const pay = loanPayment(200000, 6, 360); let b = 200000;
    for (let i = 0; i < 360; i++) b = b * 1.005 - pay;
    expect(b).toBeCloseTo(0, 3); expect(pay).toBeCloseTo(1199.1, 1);
  });
  it("bond prices and duration", () => {
    expect(bondPrice(100, 5, 5, 10)).toBeCloseTo(100, 8);
    const y = 0.06, n = 7; expect(bondPrice(100, 4, 6, n)).toBeCloseTo((4 * (1 - (1 + y) ** -n)) / y + 100 / (1 + y) ** n, 8);
    const h = 0.0001, slope = (bondPrice(100, 4, 6 + h, n) - bondPrice(100, 4, 6 - h, n)) / ((2 * h) / 100);
    expect((-slope * 1.06) / bondPrice(100, 4, 6, n)).toBeCloseTo(macaulay(4, 6, n), 4);
  });
  it("Black-Scholes against a textbook value, a numeric integral and put-call parity", () => {
    const { call, put } = blackScholes(100, 100, 1, 5, 20);
    expect(call).toBeCloseTo(10.4506, 3); expect(put).toBeCloseTo(5.5735, 3);
    for (const [s, k, t, i, v] of [[100, 90, 1, 3, 25], [80, 95, 0.5, 4, 40], [120, 100, 2, 1, 30]]) {
      const b = blackScholes(s, k, t, i, v), r = i / 100, q = (v / 100) * Math.sqrt(t); let sum = 0; const dz = 0.002;
      for (let z = -8; z <= 8; z += dz) sum += Math.max(0, s * Math.exp((r - (v / 100) ** 2 / 2) * t + q * z) - k) * Math.exp((-z * z) / 2) * dz;
      expect(b.call).toBeCloseTo((Math.exp(-r * t) * sum) / Math.sqrt(2 * Math.PI), 2);
      expect(b.call - b.put).toBeCloseTo(s - k * Math.exp(-r * t), 6);
    }
    expect(cdf(1.96)).toBeCloseTo(0.975, 4); expect(cdf(-1) + cdf(1)).toBeCloseTo(1, 10);
  });
  it("Kelly is the bet size with the best growth", () => {
    for (const [p, b] of [[60, 1], [40, 3], [55, 2]]) {
      const g = (f: number) => (p / 100) * Math.log(1 + b * f) + (1 - p / 100) * Math.log(1 - f); let best = 0;
      for (let f = 0; f < 0.99; f += 0.0005) if (g(f) > g(best)) best = f;
      expect(kelly(p, b) / 100).toBeCloseTo(best, 2);
    }
  });
  it("Sharpe, variance, counting and Bayes", () => {
    expect(sharpe(12, 2, 20)).toBe(0.5);
    expect(variance([2, 4, 4, 4, 5, 5, 7, 9])).toBe(4); expect(variance([1, 2, 3, 4], true)).toBeCloseTo(5 / 3, 10);
    expect(choose(10, 3)).toBe(120); expect(choose(52, 5)).toBe(2598960);
    expect(bayes(1, 90, 9)).toBeCloseTo((100 * 0.009) / (0.009 + 0.0891), 8);
  });
});

/** Reads numbers back out of the question text and solves it again, so the text and the answer can't drift apart. */
describe("answers recomputed from the question text", () => {
  const solve: [name: string, re: RegExp, f: (n: number[]) => number][] = [
    ["compound", /^(\$[\d,]+) grows (\d+)% a year for (\d+) years\. What does it become\?/, ([p, k, y]) => p * (1 + k / 100) ** y],
    ["P/E", /^A stock costs (\$\d+) and earned (\$\d+) per share/, ([p, e]) => p / e],
    ["earnings yield", /^A stock has a P\/E of (\d+)\. What's its earnings yield/, ([k]) => 100 / k],
    ["CAPM", /^Risk-free (\d+)%, expected market return (\d+)%, beta (\d+(?:\.\d+)?)/, ([f, k, b]) => f + b * (k - f)],
    ["call break-even", /^You buy a (\$\d+) call for (\$[\d.]+)\. Where/, ([k, p]) => k + p],
    ["put break-even", /^You buy a (\$\d+) put for (\$[\d.]+)\. Where/, ([k, p]) => k - p],
    ["parity put", /no dividend\. Stock (\$\d+), strike (\$\d+), call (\$[\d.]+)\. What's the European put/, ([s, k, c]) => c - s + k],
    ["Sharpe", /^A fund returned (\d+)% with (\d+)% volatility\. The risk-free rate was (\d+)%/, ([x, v, f]) => (x - f) / v],
    ["Kelly", /^A bet pays (\d+) to 1 and wins (\d+)% of the time/, ([b, p]) => (100 * ((p / 100) * (b + 1) - 1)) / b],
    ["bond", /^A (\d)-year bond pays a (\d)% yearly coupon on (\$100)\. The yield is (\d)%/, ([n, c, , y]) => (c * (1 - (1 + y / 100) ** -n)) / (y / 100) + 100 / (1 + y / 100) ** n],
    ["recovery", /^You're down (\d+)%\. What gain/, ([d]) => 100 / (1 - d / 100) - 100],
    ["VaR", /^A (\$[\d,]+) portfolio has ([\d.]+)% daily volatility\. Using z = ([\d.]+)/, ([v, s, z]) => v * (s / 100) * z],
    ["shares", /^Account (\$[\d,]+), risk 1%\. You buy at (\$\d+) with a stop at (\$\d+)/, ([a, e, s]) => (a * 0.01) / (e - s)],
    ["fee", /^A transaction uses ([\d,]+) gas at (\d+) gwei\. Ether costs (\$[\d,]+)/, ([g, w, p]) => g * w * 1e-9 * p],
  ];
  const all = levels.flatMap(({ skill, lv }) => SEEDS.flatMap((s) => buildLevel(skill.id, lv, s).ex));
  it.each(solve)("%s", (_, re, f) => {
    let n = 0;
    for (const e of all) {
      if (e.t !== "pick" && e.t !== "num") continue;
      const hit = e.q.match(re); if (!hit) continue;
      const want = f(hit.slice(1).map((x) => Number(x.replace(/[$,]/g, "")))), got = e.t === "num" ? e.a : asNumber(e.opts[e.a])!;
      expect(Math.abs(got - want), `${e.q} got ${got}, want ${want}`).toBeLessThanOrEqual(Math.max(0.51 * (Number.isInteger(got) ? 1 : 0.1), 1e-6)); n++;
    }
    expect(n).toBeGreaterThan(5);
  });
});

describe("today's market", () => {
  const q = (symbol: string, price: number, prevClose: number, currency = "USD"): Quote => ({ symbol, name: symbol, price, prevClose, changePct: (price / prevClose - 1) * 100, currency, at: 0, source: "test", live: true } as Quote);
  const good = [q("AAPL", 212.44, 210.1), q("MSFT", 455.2, 460.9), q("NVDA", 141.8, 133.02), q("TSLA", 301.5, 299.9), q("BTC-USD", 97321.55, 95011.2)];
  it("builds sound questions from quotes", () => {
    for (const seed of SEEDS) {
      const l = liveLevel(good, seed), p = l.ex.map(prompt);
      expect(l.ex.length).toBeGreaterThanOrEqual(6); expect(new Set(p).size).toBe(p.length);
      l.ex.forEach((e, i) => check(e, `live ${seed} #${i} ${prompt(e)}`));
    }
    const most = liveLevel(good).ex.find((e) => e.t === "pick" && e.q.startsWith("Which of these has moved"));
    expect(most?.t === "pick" && most.opts[most.a]).toBe("NVDA");
  });
  it("ignores broken rows and copes with none", () => {
    const l = liveLevel([...good, q("BAD", NaN, 10), q("ZERO", 0, 10), q("GAP", 10, 0), q("WILD", 900, 10)]);
    expect(JSON.stringify(l)).not.toMatch(/BAD|ZERO|GAP|WILD|NaN|null/);
    expect(liveLevel([]).ex).toHaveLength(1);
    for (const n of [1, 2, 3]) liveLevel(good.slice(0, n)).ex.forEach((e, i) => check(e, `live n=${n} #${i}`));
  });
});

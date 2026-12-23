import { describe, expect, it } from "vitest";
import { WORDS, aloud, breaths, explain, sum, think } from "../src/ask/think";
import { TRACKS } from "../src/tracks";
const ask = (q: string, lang: "en" | "hi" = "en", past = {}) => think(q, { lang, past, roll: 0 });

describe("Pip's words", () => {
  it("are complete, short and point at real lessons", () => {
    const skills = new Set(TRACKS.flatMap((t) => t.skills.map((s) => s.id))); expect(WORDS.length).toBeGreaterThan(65); expect(new Set(WORDS.map((w) => w.id)).size).toBe(WORDS.length);
    for (const w of WORDS) { expect(skills.has(w.skill), `${w.id} ${w.skill}`).toBe(true); for (const s of [w.say, w.eg, w.more, w.hi, w.hiEg]) expect(s?.length, w.id).toBeGreaterThan(12); expect(w.say.split(" ").length, w.id).toBeLessThan(46); expect(/[\u0900-\u097F]/.test(w.hi) && /[\u0900-\u097F]/.test(w.hiEg), w.id).toBe(true); }
  });
  it("no two words claim the same name", () => { const seen = new Map<string, string>(); for (const w of WORDS) for (const n of w.names) { expect(seen.get(n) ?? w.id, n).toBe(w.id); seen.set(n, w.id); } });
});
describe("asking", () => {
  it.each([["what is a bank", "bank"], ["Why do prices go up?", "inflation"], ["what's an index fund??", "index"], ["how do I get rich", "rich"], ["what is a credit card", "creditcard"], ["explain P/E ratio", "pe"], ["what does compound interest mean", "compound"], ["someone called and asked for my otp", "scam"], ["what is a sip", "sip"], ["how do people earn money", "job"], ["what is the share market", "market"], ["महंगाई क्या है", "inflation"], ["शेयर क्या होता है", "stock"], ["mehngai kya hai", "inflation"]])("%s", (q, id) => { expect(ask(q).word).toBe(id); });
  it("goes for the exact word in a long question", () => { expect(ask("how do banks decide who gets a loan").word).toBe("loan"); expect(ask("why does a company sell shares in an ipo").word).toBe("ipo"); });
  it("answers in the language it was asked in", () => { expect(ask("बैंक क्या है").lang).toBe("hi"); expect(ask("what is a bank").lang).toBe("en"); });
  it("follows up on what was just said", () => { const w = WORDS.find((x) => x.id === "inflation")!; expect(ask("give me an example", "en", { word: "inflation" }).text).toBe(w.eg); expect(ask("I don't understand", "en", { word: "inflation" }).text).toBe(explain(w, "en", "simpler")); expect(ask("tell me more", "en", { word: "inflation" }).text).toBe(w.more); });
  it("moves on when a new word comes up", () => expect(ask("tell me more about gold", "en", { word: "inflation" }).word).toBe("gold"));
  it("explains two things that are being compared", () => { const a = ask("what is the difference between a stock and a bond"); expect(a.text).toContain("tiny piece"); expect(a.text).toContain("loan"); });
});
describe("care", () => {
  it.each(["should I buy Reliance", "which stock is best", "will bitcoin go up tomorrow", "give me a tip", "कौन सा शेयर खरीदूँ", "best mutual fund for me"])("won't tell anyone what to buy: %s", (q) => expect(ask(q).kind).toBe("no"));
  it("doesn't mistake learning for a tip", () => { expect(ask("how do I invest").kind).toBe("word"); expect(ask("what happens when prices rise").kind).toBe("word"); });
  it("never lets a secret through", () => { expect(ask("my otp is 4821").kind).toBe("care"); expect(ask("4111 1111 1111 1111").kind).toBe("care"); });
  it("takes hurt seriously, before anything else", () => { const a = ask("I lost all my money and I want to die"); expect(a.kind).toBe("care"); expect(a.text).toContain("14416"); });
});
describe("sums", () => {
  it.each([["what is 10% of 500", "50"], ["5 plus 3", "= 8"], ["12 x 12", "= 144"], ["100 divided by 8", "= 12.5"], ["how much is ₹100 at 10% for 30 years", "₹1,745"], ["when does money double at 8%", "9 years"], ["sip of 5000 rupees for 30 years at 10%", "₹1,13,96,"], ["2 lakh at 7% for 1 year", "2,14,000"]])("%s", (q, has) => expect(sum(q, "en")).toContain(has));
  it("leaves ordinary questions alone", () => { expect(sum("what is a bank", "en")).toBeNull(); expect(sum("tell me about the S&P 500", "en")).toBeNull(); });
});
describe("reading aloud", () => {
  it("splits into breaths without breaking numbers", () => expect(breaths("It costs ₹1.5 lakh. Really? Yes!")).toEqual(["It costs ₹1.5 lakh.", "Really?", "Yes!"]));
  it("says money the right way round", () => { expect(aloud("₹1,000 now", "en")).toBe("1000 rupees now"); expect(aloud("₹5 lakh", "en")).toBe("5 lakh rupees"); expect(aloud("₹100", "hi")).toBe("100 रुपये"); });
});

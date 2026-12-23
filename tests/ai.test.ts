import { describe, expect, it } from "vitest";
import { progressNote, similar } from "../src/ai";
import { sound, vetted } from "../src/ai/guard";
import { assetsIn } from "../src/ai/offline";
import { pipMessages, readBook, slip, tidy, written } from "../src/ai/pip";
import { realQuote } from "../src/ai/quotes";
import { DOCS, byWords, findLessons } from "../src/ai/search";
import { TRACKS } from "../src/tracks";

const why = JSON.stringify({ question: "P/E?", options: ["15", "240"], learner_answer: "240", correct_answer: "15", learner_was_right: false, textbook_explanation: "60 / 4 = 15." });

describe("Ask Pip", () => {
  it("gives the model the answer key, not a guess", () => {
    const m = pipMessages("why", why, [{ role: "user", text: "Why was my answer wrong?" }]);
    expect(m[0].role).toBe("system");
    for (const part of ["Correct answer: 15", "60 / 4 = 15.", "The learner answered: 240"]) expect(m[1].content).toContain(part);
  });
  it("keeps the first question and the latest follow-ups, ending on the learner", () => {
    const turns = Array.from({ length: 11 }, (_, i) => ({ role: i % 2 ? ("assistant" as const) : ("user" as const), text: `t${i}` }));
    const m = pipMessages("why", why, turns);
    expect(m[1].content).toContain("t0"); expect(m.at(-1)).toEqual({ role: "user", content: "t10" });
    expect(m.length).toBe(8);
  });
  it("has a written answer without any model", () => {
    expect(written("why", why)).toBe("The answer is 15. 60 / 4 = 15.");
    expect(written("why", "not json")).toBe("");
  });
  it("works out how a wrong number was made", () => {
    const pe = "A stock trades at $60 and earned $4 per share last year. What is its P/E ratio?";
    expect(slip(pe, "240", "15")).toBe("multiplied 60 by 4");
    expect(slip(pe, "56", "15")).toBe("took 4 away from 60");
    expect(slip(pe, "15", "15")).toBe(""); expect(slip(pe, "999", "15")).toBe(""); expect(slip(pe, "Only 2 or 3", "15")).toBe("");
    expect(slip("You own $1,200 at 5%.", "$6,000", "$60")).toBe("multiplied 1200 by 5");
  });
  it("reads an account in code", () => {
    const t = readBook({ fund_value: 11000, started_with: 10000, cash: 1100, positions: [{ ticker: "MOON", value: 9000, share_of_fund_pct: 82, gain_pct: 12 }], last_trades_newest_first: [] });
    expect(t).toContain("up $1,000"); expect(t).toContain("MOON alone is 82%"); expect(t).toContain("10% in cash");
    expect(readBook({})).toContain("nothing to review");
  });
  it("cleans up small-model habits", () => {
    expect(tidy("<think>hmm</think>\n\n**You** divided \\( \\frac{60}{4} \\)", true)).toBe("You divided  60 / 4");
    expect(tidy("Pip: You multiplied the price by the earnings instead. Then you", true)).toBe("You multiplied the price by the earnings instead.");
    expect(tidy("<think>still thinking")).toBe("");
  });
});

describe("number guard", () => {
  const eps = { correct: "$3.14", learner: "$450", known: "Net income is $660 million and there are 210 million shares. What's EPS? $3.14 $450 $660 ÷ 210 = $3.14 a share." };
  it("stops the backwards division a real run produced", () => {
    expect(sound("Your answer was wrong because you divided 660 by 210, but you should divide 210 by 660.", eps)).toBe(false);
    expect(sound("You should divide 660 by 210.", eps)).toBe(true);
    expect(sound("You took 210 away from 660.", eps)).toBe(true);
  });
  it("stops a false guess about the mistake, as another real run produced", () => {
    expect(sound("Your answer was too big because you multiplied instead of dividing.", eps)).toBe(false);
    expect(sound("Dividing net income by shares gives the profit per share.", eps)).toBe(true);
  });
  it("checks sums, answers and invented numbers", () => {
    expect(sound("660 / 210 = 3.14.", eps)).toBe(true); expect(sound("660 / 210 = 4.14.", eps)).toBe(false);
    expect(sound("The correct answer is $450.", eps)).toBe(false); expect(sound("About 37 people own it.", eps)).toBe(false);
    expect(sound("Say 100 cups at $0.50 each, so 100 x 0.50 = 50.", { ...eps, free: true })).toBe(true);
    expect(sound("Say 100 cups, so 100 x 0.50 = 500.", { ...eps, free: true })).toBe(false);
  });
  it("keeps what passed and drops the rest", () => {
    expect(vetted("EPS is each share's slice of profit. You should divide 210 by 660. Done.", eps)).toEqual({ ok: "EPS is each share's slice of profit.", bad: true });
    expect(vetted("It costs $3.14 a share. Half a sente", eps)).toEqual({ ok: "It costs $3.14 a share.", bad: false });
  });
});

describe("meaning search", () => {
  it("covers every skill, with its terms", () => {
    expect(DOCS.length).toBe(TRACKS.flatMap((t) => t.skills).length);
    expect(DOCS.find((d) => d.skillId === "money.inflation")!.texts.some((t) => t.startsWith("Buying power"))).toBe(true);
  });
  it("falls back to plain words when no model can load", async () => {
    expect(byWords("inflation")[0].skillId).toBe("money.inflation");
    expect(byWords("how does compound growth work")[0].skillId).toBe("money.compound");
    expect(byWords("the")).toEqual([]);
    expect((await findLessons("inflation"))[0].skillId).toBe("money.inflation");
    expect(await findLessons("  ")).toEqual([]);
  });
});

describe("small helpers", () => {
  it("matches quotes loosely but honestly", () => {
    expect(realQuote("Margins are GREAT", "trust me: margins are great!")).toBe(true);
    expect(realQuote("margins are bad", "margins are great")).toBe(false);
  });
  it("reads progress like a person", () => {
    expect(progressNote("Fetching param cache[12/30]: 310MB fetched. 35% completed, 9 secs elapsed.", 0.35)).toBe("310 of 984 MB");
    expect(progressNote("Loading model from cache[3/30]: 90MB loaded. 10% completed", 0.1)).toBe("Loading from this device");
    expect(progressNote("Loading GPU shader modules[2/60]", 0.9)).toContain("graphics");
  });
  it("finds built files to save, but not the big workers", () => {
    // The build writes a screen with no shared files as "./Name.js", and those have to be saved too.
    expect(assetsIn('import("./Mind-c3.js"),import(`./Teach-d4.js`),import("./sense.worker-e5.js")')).toEqual(["assets/Mind-c3.js", "assets/Teach-d4.js"]);
    expect(assetsIn('["assets/Trade-a1.js","assets/Trade-b2.css"],"/assets/chat.worker-zz.js","assets/Trade-a1.js"')).toEqual(["assets/Trade-a1.js", "assets/Trade-b2.css"]);
  });
  it("compares unit vectors", () => { expect(similar([1, 0], [1, 0])).toBe(1); expect(similar([1, 0], [0, 1])).toBe(0); });
});

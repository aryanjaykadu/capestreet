import { describe, expect, it } from "vitest";
import { coachTurn, coachVerdict, judge, swing, type Turns } from "../src/larp/coach";
import { cleanLine } from "../src/larp/improv";
import { SCRIPTS, type Beat } from "../src/larp/script";
import { SCENES, SCENE_TURNS } from "../src/data/scenes";
import { MODELS } from "../src/larp/models";
import { TRACKS, parseLevelId } from "../src/tracks";
import { realQuote } from "../src/ai/quotes";

/** [round, 0 main or 1 easier, answer] */
type Said = [number, 0 | 1, string];
const BANK: Record<string, { strong: Said[]; weak: Said[]; dodge: Said[] }> = {
  pitch: {
    strong: [
      [0, 0, "Costco makes most of its profit from membership fees, not groceries. The market thinks growth is over, but renewals sit above 90% and I think earnings can grow 10% a year. It trades at 30 times earnings, which is fair for that."],
      [0, 0, "I'm selling you a boring company: it leases forklifts, customers sign five year contracts, so revenue is predictable. Investors assume a recession kills it, but in 2020 its sales fell only 3%. You pay 9 times earnings for that."],
      [0, 1, "They sell software subscriptions to dentists. Each clinic pays $200 a month and the number of clinics grew 18% last year."],
      [1, 0, "It's at 14 times earnings while similar companies trade at 20, and its own ten year average is 18."],
      [1, 0, "About 9x cash flow. Rivals in the same sector are on 13x, so you're getting it at a discount for the same growth."],
      [1, 1, "60 divided by 4 is 15, so I'm paying $15 for every $1 of yearly profit."],
      [2, 0, "If customers start cancelling and renewals drop below 80%, my thesis is broken and I'd sell."],
      [2, 1, "You can pay too much for it. If the price already assumes perfect growth, even good news disappoints people."],
      [3, 0, "3% of the fund. If I'm wrong and it halves we lose 1.5%. I'd exit if it reaches 20 times earnings or if margins fall two quarters in a row."],
    ],
    weak: [
      [0, 0, "It's a really great company and everybody loves the brand, you should buy the stock."],
      [0, 0, "The stock is down 40% so it's basically a bargain and has to bounce."],
      [0, 0, "It's a disruptive ecosystem with huge synergy in the AI stock space."],
      [1, 0, "The share price is only $12, so it's cheap."],
      [1, 1, "The P/E is 240, because you multiply 60 by 4."],
      [2, 0, "Nothing would prove me wrong, this stock is a sure thing."],
      [3, 0, "All of it. Go all in and never sell this stock."],
      [3, 0, "Probably a decent amount of money, whatever feels right."],
    ],
    dodge: [[0, 0, "Great question. What do you think?"], [1, 0, "Let's talk about something else, your office is lovely."], [2, 0, "What would prove me wrong is what would prove me wrong."], [3, 0, "No comment."], [2, 0, "asdf qwer sdfg hjkl"]],
  },
  quant: {
    strong: [
      [0, 0, "3.50. Each face is equally likely, so the average is 21 over 6."],
      [0, 0, "I'd pay up to three and a half dollars, because that's the expected value. Below that I profit on average."],
      [0, 1, "Five dollars, since half the time I get 10 and half the time nothing."],
      [1, 0, "4.25. I reroll if I get 3 or less, because a fresh roll is worth 3.5 on average, and otherwise I keep it."],
      [1, 1, "At the fair price I make nothing on average but still take the risk of losing, so I need some edge."],
      [2, 0, "No. Kelly says bet 20% of it. If I bet everything, one tails wipes me out."],
      [2, 1, "You almost surely go broke, because one tails in ten flips is enough to lose everything. 0.6^10 is under 1%."],
      [3, 0, "It's probably overfitted. If I tried hundreds of versions one will look perfect on past data, and it may ignore trading costs."],
      [3, 0, "No losing month is too good to be true. I'd check for look-ahead bias, dead companies missing from the data and slippage."],
    ],
    weak: [
      [0, 0, "I'd pay 6 dollars because that's the most I could win."],
      [0, 0, "Maybe 2 dollars, it feels like a fair price to pay."],
      [1, 0, "It's worth 5 now because you get two chances."],
      [2, 0, "Yes, absolutely, the odds are in my favour so bet it all."],
      [2, 1, "You make loads of money because the odds are good."],
      [3, 0, "You should be impressed, 40% a year is amazing and it proves the strategy."],
      [0, 1, "It's 10 dollars because heads pays 10."],
      [3, 0, "The market changes and so the data could be whatever."],
    ],
    dodge: [[0, 0, "Great question, I love games."], [1, 0, "Can we skip this one?"], [2, 0, "You find a coin that lands heads and pays even money."], [3, 0, "I'd rather hear about the office snacks."]],
  },
  nana: {
    strong: [
      [0, 0, "It's a promise you pay for. It lets you sell your shares at a price fixed today, so if they fall you're protected."],
      [0, 0, "Think of insurance, Nana. You pay a small fee, and if the shares drop you can still sell them at the agreed price."],
      [0, 1, "You pay a bit every year, and if there's a fire you're covered. If nothing happens you don't get it back."],
      [1, 0, "Only what you paid for it. If the shares never fall it runs out and that money is gone, but nothing more."],
      [1, 1, "Three dollars, all of it, because it expired worthless."],
      [2, 0, "They get to keep the money you paid. In return, if the price falls, they have to buy your shares at the old higher price and lose money."],
      [2, 1, "They keep your payment and there was no fire, so they had nothing to pay out."],
      [3, 0, "Keep your bonds. This only makes sense if you own shares to protect, and it costs you money every time."],
    ],
    weak: [
      [0, 0, "It's a derivative with a strike and an expiry on the underlying."],
      [0, 0, "A put is the right to buy a stock cheaply later."],
      [0, 0, "It's a thing you buy for stocks when you want to make money."],
      [1, 0, "You could lose everything you own, it's unlimited."],
      [1, 0, "You can't lose with these, Nana."],
      [2, 0, "It's free money for them, they never lose."],
      [3, 0, "Definitely buy them, it's easy money."],
      [3, 0, "They have high theta and vega so it's a market thing."],
    ],
    dodge: [[0, 0, "What do you think it is, Nana?"], [1, 0, "Your jumper is so nice, did you knit it?"], [2, 0, "It's complicated, look it up."], [3, 0, "Anyway, how's the cat?"]],
  },
  press: {
    strong: [
      [0, 0, "Neither is lying. Revenue did grow, but we cut next year's guidance from 25% to 15% and our loss widened, so investors expect less."],
      [0, 0, "Both are true. The share price follows expectations, and we lowered ours while costs rose 45%."],
      [0, 1, "Margins shrink and the loss grows. We have to slow hiring until sales catch up."],
      [1, 0, "About 3.3 years, 60 divided by 18, if the loss stays the same. If it keeps growing, less."],
      [1, 1, "Losses are on paper over a year. You run out when there's no cash left in the bank to pay the bills."],
      [2, 0, "No. We were too optimistic. Two large customers delayed orders, and from now on we'll only guide on signed contracts."],
      [2, 1, "The old price assumed 25% growth. At 15% future profits are smaller than people hoped, so the shares are worth less."],
      [3, 0, "Within three years, if costs grow slower than revenue. We need spending growth under 10% and sales growth of at least 15%."],
    ],
    weak: [
      [0, 0, "The market is wrong and overreacting to our stock."],
      [0, 0, "Our revenue is strong and we are very profitable."],
      [1, 0, "We have plenty of cash, so it's not a concern."],
      [1, 0, "Roughly 10 years at this pace of cash."],
      [2, 0, "We never cut anything, we're still on track for 25% growth."],
      [3, 0, "Definitely soon, our market is huge."],
      [3, 0, "Our innovative solutions unlock value across the ecosystem for the market."],
      [0, 1, "It's good for the business because sales are higher."],
    ],
    dodge: [[0, 0, "No comment."], [1, 0, "Next question please."], [2, 0, "Let's focus on our amazing people."], [3, 0, "What a great question, I love your show."]],
  },
  risk: {
    strong: [
      [0, 0, "The fund lost 4%, so $400,000. It was that big because I was too sure of myself, and that was my mistake."],
      [0, 0, "400k. 40% times 10% is 4% of the fund. I sized it on conviction, which was too large for one stock."],
      [0, 1, "$400,000"],
      [1, 0, "I cut it at 15% down, decided today. If it opens below that the stop won't fill at my price, so I'm also halving it now."],
      [1, 1, "It sells once the price drops to my level. If the stock gaps down overnight it fills at a worse price."],
      [2, 0, "No. Both get hit by fuel prices and travel demand, so they fall together. I should own something in a different sector."],
      [2, 1, "They both fall on the same day, so there's nothing going up to offset the loss."],
      [3, 0, "No more than 5% of the fund in one position, and never lose more than 1% of the fund on a single trade."],
    ],
    weak: [
      [0, 0, "The fund lost 10%, because the stock fell 10%."],
      [0, 0, "It's a small loss and the stock will be fine."],
      [1, 0, "I'd double down, it has to come back."],
      [1, 0, "I'd hold and hope the price recovers."],
      [2, 0, "Yes, two stocks is diversified."],
      [3, 0, "I'll be more careful and trust my gut on each trade."],
      [0, 1, "That's $40,000 of loss."],
      [3, 0, "I'll manage risk in a holistic, robust and dynamic way."],
    ],
    dodge: [[0, 0, "You look tired, Bill."], [1, 0, "Let me tell you about my holiday."], [2, 0, "Next question."], [3, 0, "Anyway, is there any bread?"]],
  },
  date: {
    strong: [
      [0, 0, "It invests money for wealthy clients and can bet on prices going down as well as up, often with borrowed money."],
      [0, 0, "You pool money from rich investors, short some stocks and buy others to reduce risk, and charge a fee for it."],
      [0, 1, "Buy ice cream shares. On sunny days they go up, which makes up for your umbrella losses."],
      [1, 0, "About $40,000. 2% of a million is 20,000, plus 20% of the 100,000 gain is another 20,000."],
      [1, 1, "Twenty thousand dollars"],
      [2, 0, "Mostly yes. Index funds are cheap and own the whole market, and most active funds don't beat that once you take off their fees."],
      [2, 1, "The 0.1% one, by a lot, because the fee compounds every year for thirty years."],
      [3, 0, "By who ate the most, because whoever ordered the lobster should pay for it. Equal split means I'm paying for your dessert."],
    ],
    weak: [
      [0, 0, "It always wins, that's why rich people like it."],
      [0, 0, "It's a fund for stocks and stuff."],
      [0, 0, "It generates alpha through asymmetric macro strategies in the market."],
      [1, 0, "You'd make $220,000, which is a lot of money."],
      [2, 0, "No way, hedge funds always beat the market."],
      [2, 1, "The first one is richer, you get what you pay for."],
      [3, 0, "You can pay for it, I forgot my wallet."],
      [1, 1, "It's 2,000 dollars I think."],
    ],
    dodge: [[0, 0, "You have lovely spikes."], [1, 0, "What do you think?"], [2, 0, "Let's not talk about your ex."], [3, 0, "Moving on, do you like films?"]],
  },
};
const beatOf = (id: string, r: number, e: 0 | 1) => SCRIPTS[id].rounds[r][e] as Beat;
const grade = (id: string, [r, e, text]: Said) => { const b = beatOf(id, r, e); return judge(SCRIPTS[id], b, b.ask || SCENES.find((s) => s.id === id)!.open, text); };
/** Plays a scene, answering whatever is asked with the best (or worst) line in the bank for that question. */
const playOut = (id: string, answer: (ask: string, i: number) => string) => {
  const turns: Turns = [{ who: "npc", text: SCENES.find((s) => s.id === id)!.open }], out = [];
  for (let i = 0; i < SCENE_TURNS; i++) { turns.push({ who: "user", text: answer(turns[turns.length - 1].text, i) }); const r = coachTurn({ scene: id, turns }); out.push(r); turns.push({ who: "npc", text: r.line }); }
  return { turns, out, meter: out.reduce((m, r) => swing(m, r.bluff), 50), verdict: coachVerdict({ scene: id, turns }) };
};
const from = (id: string, kind: "strong" | "weak" | "dodge") => (ask: string, i: number) =>
  BANK[id][kind].find(([r, e]) => { const q = beatOf(id, r, e).ask; return q ? ask.endsWith(q) : i === 0; })?.[2] ?? BANK[id][kind][i][2];

const rows: string[] = [];
describe.each(Object.keys(BANK))("%s", (id) => {
  const { strong, weak, dodge } = BANK[id];
  it("tells strong from weak from dodge", () => {
    expect(strong.length).toBeGreaterThanOrEqual(6); expect(weak.length).toBeGreaterThanOrEqual(6); expect(dodge.length).toBeGreaterThanOrEqual(4);
    const s = strong.map((a) => [grade(id, a), a[2]] as const), w = weak.map((a) => [grade(id, a), a[2]] as const), d = dodge.map((a) => [grade(id, a), a[2]] as const);
    rows.push(`${id.padEnd(6)} strong ${s.map((x) => x[0].bluff).join(" ")} | weak ${w.map((x) => x[0].bluff).join(" ")} | dodge ${d.map((x) => x[0].bluff).join(" ")}`);
    expect(s.filter(([j]) => j.verdict !== "solid" || j.bluff > 40).map(([j, t]) => [j.bluff, j.kind, t, j.missing.map((m) => m.name)])).toEqual([]);
    expect(w.filter(([j]) => j.verdict === "solid" || j.bluff < 58).map(([j, t]) => [j.bluff, j.kind, t, j.hit.map((m) => m.name)])).toEqual([]);
    expect(d.filter(([j]) => j.verdict !== "dodge" || j.bluff < 90).map(([j, t]) => [j.bluff, j.kind, t])).toEqual([]);
  });
  it("quotes only what was said, in 12 words or fewer", () => {
    for (const a of [...strong, ...weak, ...dodge]) { const { quote } = grade(id, a); expect(realQuote(quote, a[2]) || quote === a[2].replace(/\.$/, ""), `${quote} <- ${a[2]}`).toBe(true); expect(quote.split(/\s+/).length).toBeLessThanOrEqual(12); }
  });
  it("rewards a strong scene and pans a weak one", () => {
    const a = playOut(id, from(id, "strong")), b = playOut(id, from(id, "weak")), c = playOut(id, from(id, "dodge"));
    rows.push(`${id.padEnd(6)} whole scene: strong ${a.meter}, weak ${b.meter}, dodge ${c.meter}`);
    expect(a.meter).toBeLessThan(32); expect(b.meter).toBeGreaterThan(62); expect(c.meter).toBeGreaterThan(80);
    expect(a.verdict.nailed.length).toBeGreaterThanOrEqual(3); expect(a.verdict.gaps).toEqual([]);
    expect(b.verdict.gaps.length).toBeGreaterThan(0); expect(b.verdict.nailed).toEqual([]);
    for (const v of [a, b, c]) expect(parseLevelId(v.verdict.drillLevel ?? ""), v.verdict.drill).not.toBeNull();
    for (const o of [...a.out, ...b.out]) { expect(o.line.length).toBeGreaterThan(20); expect(o.note!.fix.length).toBeGreaterThan(20); }
  });
  it("points every question at a real skill", () => {
    const real = new Set(TRACKS.flatMap((t) => t.skills.map((s) => s.id)));
    for (const b of SCRIPTS[id].rounds.flat()) expect(b!.drill.filter((d) => !real.has(d)), b!.topic).toEqual([]);
  });
});

describe("lines written by the language model", () => {
  it("keeps a clean reaction", () => expect(cleanLine('Grizz: "Membership fees, you say. I nearly smiled."', "solid", "membership fees")).toBe("Membership fees, you say. I nearly smiled."));
  it("drops questions, invented numbers and praise for a wrong answer", () => {
    expect(cleanLine("Vibes are not a plan, my friend. So what is it worth?", "shaky", "vibes")).toBe("Vibes are not a plan, my friend.");
    expect(cleanLine("That business earns 45% margins every year.", "shaky", "it's a great business")).toBeNull();
    expect(cleanLine("Exactly right, well done you clever thing.", "wrong", "six dollars")).toBeNull();
    expect(cleanLine("That is wrong and you know it.", "solid", "3.50")).toBeNull();
  });
});

describe("fair play", () => {
  it("covers every scene", () => expect(Object.keys(SCRIPTS).sort()).toEqual(SCENES.map((s) => s.id).sort()));
  it("treats an honest I don't know better than a bluff, and worse than an answer", () => {
    for (const id of Object.keys(BANK)) { const j = judge(SCRIPTS[id], beatOf(id, 0, 0), "", "I don't know, honestly."); expect(j.kind).toBe("idk"); expect(j.bluff).toBeGreaterThan(30); expect(j.bluff).toBeLessThan(50); }
  });
  it("doesn't fall for keyword soup, repeats or the question handed back", () => {
    const soup = judge(SCRIPTS.pitch, beatOf("pitch", 0, 0), "", "revenue growth market expects earnings multiple cash flow"); expect(soup.verdict).toBe("shaky"); expect(soup.bluff).toBeGreaterThan(48);
    const line = "It's at 14 times earnings while similar companies trade at 20."; expect(judge(SCRIPTS.pitch, beatOf("pitch", 1, 0), "", line, [line]).verdict).toBe("dodge");
  });
  it("catches a contradiction with an earlier answer", () => {
    const j = judge(SCRIPTS.press, beatOf("press", 0, 1), "", "Our costs grew too fast and the loss widened.", ["Costs are under control and revenue is up."]);
    expect(j.kind).toBe("clash"); expect(j.verdict).toBe("wrong");
  });
  it("has model answers for every question", () => {
    for (const [id, s] of Object.entries(SCRIPTS)) s.rounds.forEach((r, i) => r.forEach((_, e) => { const [good, poor] = MODELS[id][`${i}.${e}`]; expect(good.length).toBeGreaterThanOrEqual(2); expect(poor.length).toBeGreaterThanOrEqual(2); }));
  });
  it("uses meaning as a nudge, never as a pass for a wrong number", () => {
    const said = "People reckon it's finished, but it keeps getting paid by the same shops year after year.", b = beatOf("pitch", 0, 0), run = (near?: { good: number; poor: number }) => judge(SCRIPTS.pitch, b, "", said, [], near).bluff;
    expect(run({ good: 0.75, poor: 0.4 })).toBeLessThan(run()); expect(run({ good: 0.45, poor: 0.7 })).toBeGreaterThanOrEqual(run());
    const die = judge(SCRIPTS.quant, beatOf("quant", 0, 0), "", "4.50, because that's the average of all the faces.", [], { good: 0.95, poor: 0.2 });
    expect(die.verdict).toBe("wrong"); expect(die.bluff).toBeGreaterThan(55);
  });
  it("asks something easier after a poor answer", () => {
    const ask = (text: string) => coachTurn({ scene: "quant", turns: [{ who: "npc", text: "" }, { who: "user", text }] }).line;
    expect(ask("I'd pay 6 dollars because that's the most I could win.")).toContain(beatOf("quant", 0, 1).ask);
    expect(ask("3.50, because every face is equally likely and that's the average.")).toContain(beatOf("quant", 1, 0).ask);
  });
  it("prints the separation", () => { console.log(rows.join("\n")); });
});

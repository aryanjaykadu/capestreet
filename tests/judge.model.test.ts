// @vitest-environment node
import { existsSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { AutoModelForSequenceClassification, AutoTokenizer, env } from "@huggingface/transformers";
import { IDEAS } from "../src/tracks";
import { conclude, lineUp, plainly, type Judged } from "../src/mind/judge";

/** The last exam for the model that ships with the app. These answers were written before the final model was trained and are in none of its training files. */
const RIGHT: [string, string][] = [
  ["Buying power", "whether your paycheck still covers the same groceries"], ["Compounding", "the money your money made starts earning too"], ["Emergency fund", "cash set aside so losing your job doesn't wreck you"],
  ["Index fund", "one fund that just owns the whole market instead of picking"], ["Expense ratio", "the slice of your fund they take each year to run it"], ["Market cap", "price of one share times how many there are"],
  ["Limit order", "only buy it if it gets to my price or better"], ["Buyback", "they spend spare cash scooping up their own shares so fewer are left"], ["Short selling", "you borrow shares, sell them, and hope to rebuy lower"],
  ["Call", "lets you buy the stock at a set price before a date"], ["Put", "you can sell at a locked price even if the stock crashes"], ["Theta", "options bleed a little value every day that passes"],
  ["Delta", "if the stock goes up a dollar, how much the option moves"], ["Expected value", "average result if you played the bet a thousand times"], ["Standard deviation", "how far from the average things normally land"],
  ["Correlation", "whether two things tend to move together"], ["Sharpe ratio", "how much extra return you got for each bit of bumpiness"], ["Duration", "how much a bond's price drops when rates go up a point"],
  ["GDP", "the value of everything a country produces in a year"], ["Coupon", "the regular payments you collect for owning the bond"], ["VaR", "on a normal bad day you shouldn't lose more than this"],
  ["Total return", "count the price gain and the payouts together"], ["Stop order", "it wakes up and trades once the price touches my level"], ["Leverage", "trading with borrowed money so wins and losses get bigger"],
];
const WRONG: [string, string][] = [
  ["Buying power", "how many hours you have to work each week"], ["Compounding", "you earn the same amount every year on what you first put in"], ["Emergency fund", "money you invest in risky stocks to get rich fast"],
  ["Index fund", "a fund where a star manager picks the winners"], ["Expense ratio", "how much profit the company makes on each sale"], ["Market cap", "all the money the company has in the bank"],
  ["Limit order", "buy right now at whatever the price is"], ["Buyback", "the company printing new shares to raise money"], ["Short selling", "buying a stock and selling it after a few minutes"],
  ["Call", "the right to sell a stock at a fixed price"], ["Put", "the right to buy the stock at a fixed price"], ["Theta", "how much the option moves when volatility changes"],
  ["Delta", "how much value the option loses each day"], ["Expected value", "the biggest amount you could win"], ["Standard deviation", "the middle number when you line them all up"],
  ["Correlation", "proof that one thing causes the other"], ["Sharpe ratio", "the total return with no regard for risk"], ["Duration", "the interest payment the bond makes every year"],
  ["GDP", "how much money the government owes"], ["Coupon", "a discount code for cheaper bonds"], ["VaR", "a hard ceiling on losses, it can never get worse than that"],
  ["Total return", "only the change in the price, ignore the payouts"], ["Stop order", "a guarantee you get out at exactly that price"], ["Leverage", "keeping lots of cash so you never owe anyone"],
];
/** Words from the six newer courses, which the model never saw in training. */
const NEW_RIGHT: [string, string][] = [
  ["SIP", "putting the same money into a fund every month automatically"], ["Direct plan", "you skip the middleman so nobody earns commission on it"], ["Slab", "a chunk of your income that gets taxed at its own rate"], ["TDS", "tax cut from your pay before it reaches your account"],
  ["Deposit insurance", "if the bank goes bust you still get some of your savings back"], ["UPI PIN", "the code you type when you want to send money"], ["Demat account", "the online locker that keeps your shares"], ["Circuit breaker", "trading gets paused when the market crashes too fast"],
  ["Hash", "a fingerprint of the data that changes if you touch anything"], ["Seed phrase", "the twelve words that bring your wallet back"], ["Halving", "miners start getting half as many new coins"], ["Depeg", "the coin stops being worth a dollar"], ["Token unlock", "coins that were frozen can now be sold"],
  ["Support", "a price where it keeps bouncing back up"], ["Moving average", "the mean of the last so many days of prices"], ["VWAP", "average price for the day where bigger trades count more"], ["Overfitting", "your rule only learned the noise in old data"],
  ["Free cash flow", "cash left from the business after paying for equipment"], ["Gross margin", "how much of each sale is left after the cost of making it"], ["Channel stuffing", "shipping shops way too much so sales look bigger"],
  ["CAC", "how much you spend to get one new customer"], ["Runway", "how many months before the startup is broke"], ["Dilution", "you own a smaller piece since they made new shares"], ["Churn", "how many customers quit each month"],
  ["Loss aversion", "losing hurts more than winning the same amount feels good"], ["Anchor", "the first number you hear drags your guess toward it"], ["Sunk cost", "money that's already gone and can't come back"], ["FOMO", "scared everyone else is getting rich without you"],
];
const NEW_WRONG: [string, string][] = [
  ["SIP", "putting all your money in at once when the market is low"], ["Direct plan", "a fund where you pay the agent a yearly commission"], ["Slab", "the total tax you pay in the year"], ["TDS", "a fine for filing your taxes late"],
  ["Deposit insurance", "a policy that pays if you lose your phone"], ["UPI PIN", "the code you enter to receive money"], ["Demat account", "a savings account that pays interest"], ["Circuit breaker", "a rule that stops you from selling at a loss"],
  ["Hash", "a password that unlocks the original data"], ["Seed phrase", "the public address people send coins to"], ["Halving", "the price of bitcoin dropping by half"], ["Depeg", "when a coin is linked to the dollar"], ["Token unlock", "coins being destroyed for ever"],
  ["Support", "a price where rises usually stop"], ["Moving average", "the highest price of the last month"], ["VWAP", "the last price of the day"], ["Overfitting", "testing a rule on data it has never seen"],
  ["Free cash flow", "all the money customers paid this year"], ["Gross margin", "total sales before any costs"], ["Channel stuffing", "selling the same product on many websites"],
  ["CAC", "how much profit one customer brings you"], ["Runway", "how much the company is worth"], ["Dilution", "getting more shares for free"], ["Churn", "how many new customers join each month"],
  ["Loss aversion", "enjoying risky bets more than safe ones"], ["Anchor", "a stock you hold for ever"], ["Sunk cost", "money you will have to pay next year"], ["FOMO", "being happy to miss a risky trade"],
];
const EMPTY = ["it's a really important thing in finance", "something to do with the market i guess", "you hear about it a lot on the news", "its just a number people look at", "it depends"];

const ideaOf = (term: string) => IDEAS.find((i) => i.term.toLowerCase() === term.toLowerCase());
const here = existsSync("public/judge/1/onnx/model_quantized.onnx");
let ask: (term: string, said: string) => Promise<Judged>;
beforeAll(async () => {
  if (!here) return;
  env.allowRemoteModels = false; env.localModelPath = "public/";
  const [tok, model] = await Promise.all([AutoTokenizer.from_pretrained("judge/1"), AutoModelForSequenceClassification.from_pretrained("judge/1", { dtype: "q8" })]);
  ask = async (term, said) => {
    const idea = ideaOf(term)!, quick = plainly(idea, said, false);
    if (quick) return { call: quick, p: 1 };
    const { near, read } = lineUp(idea), { logits } = await model(tok(read, { text_pair: Array(read.length).fill(said), padding: true, truncation: true, max_length: 160 }));
    return conclude(idea, near, (logits.tolist() as number[][]).map((r) => { const e = r.map(Math.exp), z = e.reduce((a, b) => a + b, 0); return e.map((v) => v / z); }));
  };
}, 60_000);

describe.runIf(here)("the judge that ships with the app", () => {
  const share = async (rows: [string, string][], ok: (j: Judged) => boolean) => { const miss: string[] = []; for (const [t, s] of rows) { const j = await ask(t, s); if (!ok(j)) miss.push(`${t}: ${s} -> ${j.call} ${j.p.toFixed(2)}`); } if (process.env.SHOW) console.log(`${rows.length - miss.length} of ${rows.length}`, miss); return 1 - miss.length / rows.length; };
  it("knows every term in this test", () => { expect([...RIGHT, ...WRONG, ...NEW_RIGHT, ...NEW_WRONG].filter(([t]) => !ideaOf(t)).map(([t]) => t)).toEqual([]); });
  it("accepts most right answers in words it has never seen", async () => { expect(await share(RIGHT, (j) => j.call === "right")).toBeGreaterThanOrEqual(0.7); }, 60_000);
  it("turns away most wrong ones", async () => { expect(await share(WRONG, (j) => j.call !== "right")).toBeGreaterThanOrEqual(0.8); }, 60_000);
  it("still works on courses it was never trained on", async () => { expect(await share(NEW_RIGHT, (j) => j.call === "right")).toBeGreaterThanOrEqual(0.7); expect(await share(NEW_WRONG, (j) => j.call !== "right")).toBeGreaterThanOrEqual(0.75); }, 60_000);
  it("never accepts an empty answer", async () => { expect(await share(["Buying power", "Delta", "GDP", "Leverage"].flatMap((t) => EMPTY.map((s): [string, string] => [t, s])), (j) => j.call !== "right")).toBe(1); }, 60_000);
});

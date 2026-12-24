import type { GameId } from "../games/ids";

/** The curriculum. Every exercise carries a `why`, because being told "wrong" teaches nothing. */

export type CurveId =
  | "inflation" | "compound" | "diversify" | "drawdown" | "leverage"
  | "present" | "bond" | "call" | "put" | "bell" | "kelly";

export type Candle = [open: number, high: number, low: number, close: number];

export type Exercise =
  /** Something to read. `prime` makes it a picture story, a set of new words or a worked example instead of plain text. */
  | { t: "teach"; title: string; body: string; big?: string; prime?: Prime }
  | { t: "pick"; q: string; opts: string[]; a: number; why: string }
  | { t: "swipe"; card: string; l?: string; r?: string; a: "l" | "r"; why: string }
  | { t: "slide"; q: string; curve: CurveId; min: number; max: number; step: number; start: number; a: number; tol: number; why: string }
  | { t: "match"; pairs: [string, string][]; why: string }
  | { t: "build"; q: string; lead: string; tiles: string[]; a: string[]; why: string }
  | { t: "tap"; q: string; candles: Candle[]; level?: number; a: number; why: string }
  | { t: "num"; q: string; a: number; tol?: number; pre?: string; post?: string; why: string }
  /** One line of maths, built from named pieces and checked against many sets of numbers. */
  | { t: "formula"; q: string; vars: [name: string, means: string, eg: number][]; a: string; unit?: "₹" | "%" | "×"; why: string }
  /** A Python challenge or a trading signal to write. Skipping it costs nothing. */
  | { t: "code"; lang: "py" | "alpha"; id: string; q: string; why: string }
  /** A hands-on game. Always the last card of a level, so older saved mistakes still point at the right question. */
  | { t: "play"; game: GameId; skill: string; level: number; seed: number; q: string; why: string };

/** The gentle cards that come before a question. They step forward one tap at a time. */
export type Prime =
  | { k: "show"; steps: [text: string, pic: string][]; /** The topic, so its film can be offered. */ skill?: string }
  | { k: "words"; words: [word: string, means: string][] }
  | { k: "watch"; q: string; lines: string[]; a: string };

export type Hue = "pink" | "blue" | "butter" | "magenta" | "mint" | "lilac" | "navy" | "ember" | "violet" | "lime" | "teal" | "plum" | "coral" | "sky" | "moss" | "rose";

export interface Lesson { id: string; title: string; ex: Exercise[]; }
export interface Unit { id: string; title: string; line: string; hue: Hue; key: string[]; lessons: Lesson[]; }

/** Curves behind the slider exercises. y is what the player watches change as they drag. */
export const CURVES: Record<CurveId, { f: (x: number) => number; y: (v: number) => string; x: (v: number) => string; yLabel: string }> = {
  inflation: { f: (t) => 100 / 1.05 ** t, y: (v) => `$${v.toFixed(0)}`, x: (v) => `Year ${v}`, yLabel: "What $100 still buys" },
  compound: { f: (t) => 1000 * 1.1 ** t, y: (v) => `$${Math.round(v).toLocaleString("en-US")}`, x: (v) => `Year ${v}`, yLabel: "Your $1,000 is now" },
  diversify: { f: (n) => 40 * Math.sqrt(1 / n + (1 - 1 / n) * 0.25), y: (v) => `${v.toFixed(1)}%`, x: (v) => `${v} ${v === 1 ? "stock" : "stocks"}`, yLabel: "Portfolio wobble" },
  drawdown: { f: (l) => (l / (100 - l)) * 100, y: (v) => `+${v.toFixed(0)}%`, x: (v) => `Lose ${v}%`, yLabel: "Gain needed to recover" },
  leverage: { f: (l) => Math.max(0, 100 * (1 - 0.2 * l)), y: (v) => `$${v.toFixed(0)}`, x: (v) => `${v}× leverage`, yLabel: "Left of your $100 after a 20% drop" },
  present: { f: (r) => 100 / (1 + r / 100) ** 10, y: (v) => `$${v.toFixed(0)}`, x: (v) => `${v}% rate`, yLabel: "Today's value of $100 in ten years" },
  bond: {
    f: (y) => { const r = y / 100; let p = 0; for (let i = 1; i <= 10; i++) p += 5 / (1 + r) ** i; return p + 100 / (1 + r) ** 10; },
    y: (v) => `$${v.toFixed(0)}`, x: (v) => `${v}% yield`, yLabel: "Price of a 10-year, 5% bond",
  },
  call: { f: (s) => Math.max(0, s - 50) - 5, y: (v) => `${v < 0 ? "−" : "+"}$${Math.abs(v).toFixed(0)}`, x: (v) => `Stock at $${v}`, yLabel: "Profit on a $50 call that cost $5" },
  put: { f: (s) => Math.max(0, 50 - s) - 5, y: (v) => `${v < 0 ? "−" : "+"}$${Math.abs(v).toFixed(0)}`, x: (v) => `Stock at $${v}`, yLabel: "Profit on a $50 put that cost $5" },
  bell: { f: (s) => 100 * erf(s / Math.SQRT2), y: (v) => `${v.toFixed(0)}%`, x: (v) => `±${v} std devs`, yLabel: "Days that land inside" },
  kelly: { f: (p) => 100 * (0.6 * Math.log(1 + p / 100) + 0.4 * Math.log(1 - p / 100)), y: (v) => `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(2)}%`, x: (v) => `Bet ${v}%`, yLabel: "Long-run growth per bet" },
};

function erf(x: number) {
  const t = 1 / (1 + 0.3275911 * x);
  return 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
}

const myth = { l: "Myth", r: "Legit" };

export const UNITS: Unit[] = [
  {
    id: "u1", title: "Cheddar basics", line: "Street level. Everyone starts here.", hue: "pink",
    key: ["Real return ≈ what you earned minus inflation.", "Rule of 72: years to double ≈ 72 ÷ yearly return.", "Pay off high-interest debt before you invest."],
    lessons: [
      { id: "u1l1", title: "Why cash melts", ex: [
        { t: "teach", title: "Cash quietly shrinks", big: "$100 → $95", body: "Inflation means prices rise over time. At 5% inflation, a $100 bill in a drawer still says $100 next year. It just buys about $95 worth of stuff." },
        { t: "pick", q: "Prices rose 6% this year. Your savings account paid 4%. What happened to your buying power?", opts: ["It grew about 4%", "It shrank about 2%", "It stayed the same", "It grew about 10%"], a: 1, why: "Real return ≈ 4% − 6% = −2%. The number went up, but it buys less." },
        { t: "slide", q: "At 5% inflation, slide to the year when $100 buys only $50 worth.", curve: "inflation", min: 0, max: 30, step: 1, start: 3, a: 14, tol: 1, why: "About 14 years. 72 ÷ 5 ≈ 14, and the same shortcut works for doubling your money." },
        { t: "swipe", card: "Keeping all your money in cash has zero risk.", ...myth, a: "l", why: "Cash dodges market swings, but inflation is a near-certain slow loss." },
        { t: "match", pairs: [["Inflation", "Prices rising over time"], ["Real return", "Return after inflation"], ["Nominal return", "Return before inflation"], ["Buying power", "What money can get you"]], why: "Always ask whether a return is real or nominal." },
        { t: "build", q: "Build the shortcut for what you actually earned.", lead: "Real return ≈", tiles: ["Inflation", "Nominal return", "−", "+", "Share price"], a: ["Nominal return", "−", "Inflation"], why: "Subtract inflation from the headline number to see what you really gained." },
      ] },
      { id: "u1l2", title: "Money that makes money", ex: [
        { t: "teach", title: "Returns on your returns", big: "72 ÷ rate", body: "Compounding means last year's gains start earning too. To estimate how long money takes to double, divide 72 by the yearly return. At 6%, that's about 12 years." },
        { t: "num", q: "Using the rule of 72, about how many years does money take to double at 8% a year?", a: 9, post: "years", why: "72 ÷ 8 = 9." },
        { t: "slide", q: "$1,000 grows 10% a year. Slide to when it first reaches about $4,000.", curve: "compound", min: 0, max: 30, step: 0.5, start: 4, a: 14.5, tol: 1, why: "Two doublings, a bit over 7 years each. Notice how much steeper the curve gets on the right." },
        { t: "num", q: "$200 grows 10%, then grows 10% again. How much do you have?", a: 242, pre: "$", why: "200 × 1.1 = 220, then 220 × 1.1 = 242. The extra $2 is the second year's return on the first year's gain." },
        { t: "pick", q: "Ana invests $100 a month from age 20 to 30, then stops. Ben invests $100 a month from 30 to 60. Both earn 8%. Who has more at 60?", opts: ["Ana, about $200k to $149k", "Ben, by a mile", "Exactly equal", "Neither beats inflation"], a: 0, why: "Ana put in a third of the money, but it had thirty more years to compound." },
        { t: "swipe", card: "Earning 10% two years in a row adds up to exactly 20%.", ...myth, a: "l", why: "It's 21%. 1.1 × 1.1 = 1.21." },
      ] },
      { id: "u1l3", title: "Debt and safety nets", ex: [
        { t: "teach", title: "Debt compounds too", big: "24% guaranteed", body: "A credit card charging 24% compounds against you. Paying it off saves that 24% for certain. No investment can promise the same." },
        { t: "pick", q: "You have $1,000 spare, a card balance at 24% interest and a hot stock tip. What's the best first move?", opts: ["Buy the stock", "Pay down the card", "Split it three ways", "Wait for a dip"], a: 1, why: "Clearing the card is a guaranteed 24% saving. The tip guarantees nothing." },
        { t: "num", q: "You owe $500 on a card at 24% a year. Roughly how much interest builds up in one month?", a: 10, pre: "$", why: "24% ÷ 12 = 2% a month, and 2% of $500 is $10." },
        { t: "pick", q: "How big is a commonly recommended emergency fund?", opts: ["One week of expenses", "3 to 6 months of expenses", "Five years of salary", "Whatever is left over"], a: 1, why: "Three to six months covers most job losses and repairs without selling investments at a bad time." },
        { t: "build", q: "Put spare cash to work in a sensible order.", lead: "First to last:", tiles: ["Invest the rest", "Starter emergency cash", "Kill high-interest debt"], a: ["Starter emergency cash", "Kill high-interest debt", "Invest the rest"], why: "A little cash stops new debt. Killing old debt is a sure return. Then you invest." },
        { t: "match", pairs: [["APR", "Yearly cost of borrowing"], ["Principal", "Amount first borrowed"], ["Minimum payment", "Least you must pay"], ["Emergency fund", "Cash for surprises"]], why: "Paying only the minimum mostly covers interest, so the principal barely moves." },
      ] },
    ],
  },
  {
    id: "u2", title: "Owning a slice", line: "First floor. You get a badge now.", hue: "blue",
    key: ["Market cap = share price × number of shares.", "Limit orders control price. Market orders control speed.", "Index funds buy the whole haystack, cheaply."],
    lessons: [
      { id: "u2l1", title: "What a share is", ex: [
        { t: "teach", title: "A slice of a business", big: "Price × shares", body: "A share is part ownership of a company. Multiply the share price by the number of shares and you get market cap, which is what the market says the whole company is worth." },
        { t: "num", q: "A company has 10 million shares at $25 each. What's its market cap, in millions?", a: 250, pre: "$", post: "M", why: "10 million × $25 = $250 million." },
        { t: "swipe", card: "A $5 stock is cheaper than a $500 stock.", ...myth, a: "l", why: "Share price alone says nothing. A $5 stock with 10 billion shares is a $50 billion company." },
        { t: "build", q: "Build the formula.", lead: "Market cap =", tiles: ["Yearly profit", "Share price", "×", "÷", "Number of shares"], a: ["Share price", "×", "Number of shares"], why: "Price per slice times number of slices gives you the whole cake." },
        { t: "match", pairs: [["Dividend", "Cash paid to shareholders"], ["IPO", "First public sale of shares"], ["Buyback", "Company buys its own shares"], ["Ticker", "Short code for a stock"]], why: "Dividends and buybacks are the two main ways companies hand money back to owners." },
        { t: "pick", q: "What does owning one share give you?", opts: ["A fixed yearly payment", "A tiny claim on the company's profits and assets", "A discount on its products", "A promise you'll get your money back"], a: 1, why: "You're a part owner. Lenders get promises, and owners get whatever is left over." },
      ] },
      { id: "u2l2", title: "Placing an order", ex: [
        { t: "teach", title: "Fast or fussy", big: "Market vs limit", body: "A market order says “get me in now” at whatever price is available. A limit order says “only at this price or better”, and may never fill. A stop order wakes up when the price hits a level you set." },
        { t: "pick", q: "A stock trades at $43. You want in, but only at $40 or less. Which order?", opts: ["Market order", "Limit order at $40", "Stop order at $43", "No order can do that"], a: 1, why: "A limit order caps what you pay. The trade-off is that it might never fill." },
        { t: "swipe", card: "A market order guarantees the price you see on screen.", ...myth, a: "l", why: "It aims for a fast fill, not a price. In thin or fast markets you can get a worse one. That's called slippage." },
        { t: "num", q: "The bid is $9.98 and the ask is $10.03. How wide is the spread, in cents?", a: 5, post: "¢", why: "$10.03 − $9.98 = $0.05. You pay that gap every time you jump in and straight back out." },
        { t: "match", pairs: [["Bid", "Best price buyers offer"], ["Ask", "Best price sellers accept"], ["Spread", "Gap between bid and ask"], ["Liquidity", "How easily it trades"]], why: "Liquid stocks have tight spreads. Illiquid ones charge you for the privilege." },
        { t: "pick", q: "You own shares at $50 and want out automatically if they fall to $45. What do you set?", opts: ["A buy limit at $45", "A stop order at $45", "A market order", "A dividend"], a: 1, why: "A stop at $45 becomes a market order once the price gets there. In a sharp gap down, you may sell lower than $45." },
      ] },
      { id: "u2l3", title: "Buying the haystack", ex: [
        { t: "teach", title: "Skip the needle", big: "1 fund, 500 stocks", body: "An index fund holds every stock in a list, such as the 500 in the S&P 500. You stop guessing who wins, and you pay very little for it." },
        { t: "slide", q: "Slide until your portfolio's wobble falls to about 22%.", curve: "diversify", min: 1, max: 40, step: 1, start: 1, a: 14, tol: 3, why: "The first dozen stocks do most of the work. After that the line flattens, because market-wide risk can't be diversified away." },
        { t: "num", q: "You invest $10,000. Fund A charges 1% a year, fund B charges 0.05%. How much more does A cost in the first year?", a: 95, pre: "$", why: "$100 versus $5. Fees compound too, just not in your favour." },
        { t: "swipe", card: "Over 15 years, most actively managed stock funds beat their index.", ...myth, a: "l", why: "Long-running scorecards keep finding the opposite. After fees, most trail their index." },
        { t: "pick", q: "The S&P 500 falls 2% today. What does your S&P 500 index fund do?", opts: ["Falls about 2%", "Stays flat, it's diversified", "Rises about 2%", "Closes for the day"], a: 0, why: "Diversifying removes single-company risk. It doesn't remove the market's own moves." },
        { t: "swipe", card: "An ETF is a fund you can buy and sell on an exchange like a stock.", ...myth, a: "r", why: "ETF stands for exchange-traded fund. Many simply track an index." },
      ] },
    ],
  },
  {
    id: "u3", title: "Reading the tape", line: "Mezzanine. The screens are blinking.", hue: "butter",
    key: ["A candle shows open, high, low and close.", "Volume tells you how many people agreed.", "Random data makes convincing patterns too."],
    lessons: [
      { id: "u3l1", title: "Candles", ex: [
        { t: "teach", title: "One candle, four prices", big: "O H L C", body: "The thick body runs from the open to the close. The thin wicks reach the high and the low. Here, blue candles closed higher and pink candles closed lower." },
        { t: "tap", q: "Tap the biggest down day.", candles: [[20, 23, 19, 22], [22, 24, 21, 23.5], [23.5, 24, 17, 18], [18, 20, 17.5, 19], [19, 19.5, 17.8, 18.4], [18.4, 21, 18, 20.6]], a: 2, why: "Opened at $23.50, closed at $18. The longest pink body is the biggest fall from open to close." },
        { t: "num", q: "Open $20, high $26, low $18, close $24. What was the day's full range?", a: 8, pre: "$", why: "Range is high minus low: 26 − 18 = 8. Open and close don't matter here." },
        { t: "swipe", card: "Opened at $52. Closed at $49.", l: "Down candle", r: "Up candle", a: "l", why: "It closed below where it opened, so the body is a down candle, whatever happened in between." },
        { t: "tap", q: "Sellers slammed it, then buyers dragged it back up. Tap the candle with the long lower wick.", candles: [[30, 32, 29.5, 31.5], [31.5, 32, 30, 30.4], [30.4, 30.9, 29.2, 29.5], [29.5, 30.6, 24, 30.2], [30.2, 32.5, 30, 32], [32, 33.4, 31.4, 33]], a: 3, why: "Price sank to $24 and still closed near $30. Traders call this a hammer. It's a clue, not a promise." },
        { t: "match", pairs: [["Body", "Open to close"], ["Upper wick", "Reaches the high"], ["Lower wick", "Reaches the low"], ["Tiny body", "Neither side won"]], why: "A tiny body is called a doji. Open and close landed in nearly the same place." },
      ] },
      { id: "u3l2", title: "Trends and volume", ex: [
        { t: "teach", title: "Is anyone else buying this?", big: "Price + volume", body: "An uptrend makes higher highs and higher lows. Volume counts the shares traded. A big move on heavy volume means many people acted. The same move on light volume is easier to reverse." },
        { t: "tap", q: "Tap the candle that set the highest high.", candles: [[40, 42, 39, 41], [41, 44, 40.5, 43.5], [43.5, 48, 43, 44], [44, 46.5, 43.5, 46], [46, 47, 45, 46.8], [46.8, 47.5, 44, 44.5]], a: 2, why: "Its wick touched $48, even though it closed at $44. Later closes were higher, but none traded above $48." },
        { t: "num", q: "The last three closes were $10, $12 and $14. What's the 3-day moving average?", a: 12, pre: "$", why: "(10 + 12 + 14) ÷ 3 = 12." },
        { t: "pick", q: "A stock jumps 8% on a fraction of its normal volume. How should you read it?", opts: ["Rock-solid signal", "Weaker evidence, few traders were involved", "Guaranteed to double", "The exchange is broken"], a: 1, why: "Thin volume means a handful of orders moved the price. It can unwind just as easily." },
        { t: "build", q: "Build the moving average.", lead: "Moving average =", tiles: ["N", "Highest close", "÷", "×", "Sum of the last N closes"], a: ["Sum of the last N closes", "÷", "N"], why: "It's just an average that slides forward each day. That also means it always lags." },
        { t: "swipe", card: "A moving average predicts tomorrow's price.", ...myth, a: "l", why: "It summarises prices that already happened. It can describe a trend but can't see ahead." },
      ] },
      { id: "u3l3", title: "Staying honest", ex: [
        { t: "teach", title: "Your brain loves patterns", big: "Coin flips trend too", body: "Chart a few hundred coin flips and you'll see “support”, “breakouts” and “head and shoulders”. A pattern is a question to test, not an answer." },
        { t: "slide", q: "Slide to the loss that needs a 100% gain just to get back to even.", curve: "drawdown", min: 5, max: 80, step: 1, start: 10, a: 50, tol: 2, why: "Halve $100 and you have $50. You need to double it to get back. Losses hurt more than equal gains help." },
        { t: "tap", q: "You set a stop at the dashed line. Tap the first candle that triggers it.", level: 26, candles: [[30, 32, 29, 31], [31, 31.5, 28, 28.5], [28.5, 29, 26.6, 27.4], [27.4, 28, 25.2, 27.6], [27.6, 28.4, 24, 24.6], [24.6, 27, 24.2, 26.8]], a: 3, why: "Its low wick dipped to $25.20, under your $26 stop, even though it closed back above. Stops care about touches, not closes." },
        { t: "pick", q: "A trader posts one incredible chart call. What do you ask first?", opts: ["Which broker?", "How many calls did you make in total?", "What's your next one?", "Can I copy you?"], a: 1, why: "One hit among a hundred misses is luck with good marketing. You need the whole record." },
        { t: "swipe", card: "A strategy that looks great on past charts can still be pure luck.", ...myth, a: "r", why: "Try enough ideas on old data and one will look brilliant by accident. You'll meet this again on the quant floor." },
        { t: "num", q: "Your $80 stock falls 25%. What's it worth now?", a: 60, pre: "$", why: "25% of 80 is 20, so 80 − 20 = 60. Getting back to $80 now takes a 33% gain." },
      ] },
    ],
  },
  {
    id: "u4", title: "Don't blow up", line: "Risk desk. Quietest, richest people here.", hue: "magenta",
    key: ["Shares = dollars you'll risk ÷ distance to your stop.", "Leverage multiplies losses exactly as well as gains.", "Things that fall together don't diversify each other."],
    lessons: [
      { id: "u4l1", title: "How much to buy", ex: [
        { t: "teach", title: "Decide the loss first", big: "1% per idea", body: "Many traders risk about 1% of their account on one idea. Pick where you'd admit you're wrong, measure the distance, and let that set how many shares you buy." },
        { t: "build", q: "Build the sizing formula.", lead: "Shares to buy =", tiles: ["Distance to stop", "Dollars at risk", "Gut feeling", "÷", "×"], a: ["Dollars at risk", "÷", "Distance to stop"], why: "A wider stop means fewer shares. The dollars you can lose stay the same." },
        { t: "num", q: "Account: $10,000. You risk 1%. You buy at $50 with a stop at $45. How many shares?", a: 20, post: "shares", why: "1% is $100. Each share risks $5. 100 ÷ 5 = 20." },
        { t: "pick", q: "You risk 1% per trade and lose five in a row. Roughly how much of your account is gone?", opts: ["About 5%", "About 25%", "Half", "All of it"], a: 0, why: "Annoying, but survivable. At 20% per trade, the same streak costs you about 67%." },
        { t: "swipe", card: "If you're very confident, position size stops mattering.", ...myth, a: "l", why: "Confidence and accuracy are different things. Oversized “sure things” are how accounts end." },
        { t: "num", q: "You buy at $20 with a stop at $18 and a target of $26. How many dollars of reward per dollar of risk?", a: 3, why: "Reward is $6, risk is $2. That's 3 to 1, so you can be wrong more often than right and still come out ahead." },
      ] },
      { id: "u4l2", title: "Leverage bites", ex: [
        { t: "teach", title: "Borrowed cheese", big: "2× up, 2× down", body: "Leverage means investing with borrowed money. At 2×, a 10% rise makes you about 20%. A 10% fall costs you about 20%. The lender gets paid either way." },
        { t: "num", q: "You use 3× leverage and the stock falls 10%. What percent of your own money is gone?", a: 30, post: "%", why: "3 × 10% = 30%, before interest." },
        { t: "slide", q: "The stock drops 20%. Slide to the leverage that wipes you out completely.", curve: "leverage", min: 1, max: 8, step: 0.5, start: 1, a: 5, tol: 0, why: "5 × 20% = 100%. In practice your broker sells you out before you hit zero." },
        { t: "pick", q: "What's a margin call?", opts: ["A friendly check-in", "Your broker demanding more cash because your cushion got too thin", "A bonus for good trades", "A type of option"], a: 1, why: "Miss it and the broker can sell your positions, often at the worst moment. In this app it just means you ran out of hearts." },
        { t: "swipe", card: "Leverage makes a bad strategy good.", ...myth, a: "l", why: "It only makes everything bigger. A losing idea just loses faster." },
        { t: "match", pairs: [["Leverage", "Investing borrowed money"], ["Margin", "Your own money as cushion"], ["Liquidation", "Broker force-sells you"], ["Short selling", "Profiting if price falls"]], why: "Short sellers borrow shares, sell them, and hope to buy them back cheaper." },
      ] },
      { id: "u4l3", title: "Not all in one hole", ex: [
        { t: "teach", title: "Ten of the same is one", big: "Correlation", body: "Correlation runs from +1 (always move together) to −1 (move opposite). Diversification works when your holdings don't all have a bad day for the same reason." },
        { t: "pick", q: "Which pair spreads risk best?", opts: ["Two airlines", "An airline and an oil producer", "Two banks on one street", "The same stock, twice"], a: 1, why: "Expensive oil hurts airlines and helps producers. One reason, opposite effects." },
        { t: "num", q: "Half your money falls 20%. The other half rises 10%. What percent did the whole portfolio lose?", a: 5, post: "%", why: "0.5 × −20% + 0.5 × 10% = −5%." },
        { t: "swipe", card: "Ten different tech stocks make a well-diversified portfolio.", ...myth, a: "l", why: "They share customers, interest-rate risk and mood. In a tech sell-off they tend to drop together." },
        { t: "match", pairs: [["Correlation +1", "Move in lockstep"], ["Correlation 0", "No linear link"], ["Correlation −1", "Move exactly opposite"], ["Drawdown", "Fall from peak to low"]], why: "In a panic, correlations usually jump towards +1. That's when you most wanted them low." },
        { t: "pick", q: "Everyone's bragging about a coin that tripled this week. You feel sick for missing it. What's the pro move?", opts: ["Go all in before it's gone", "Borrow to catch up", "Check your plan and size it like any other risk", "Delete every app"], a: 2, why: "FOMO is a feeling, not a signal. If it's worth owning, it's worth sizing properly." },
      ] },
    ],
  },
  {
    id: "u5", title: "What's it worth?", line: "Corner office. Nice plant.", hue: "mint",
    key: ["P/E = price ÷ earnings per share.", "A dollar later is worth less than a dollar now.", "Bond prices and yields sit on a seesaw."],
    lessons: [
      { id: "u5l1", title: "Paying for profit", ex: [
        { t: "teach", title: "Price per dollar of profit", big: "P/E", body: "Earnings per share (EPS) is profit divided by shares. The P/E ratio is price divided by EPS. A P/E of 20 means you pay $20 for each $1 of yearly profit." },
        { t: "num", q: "A company earns $50 million and has 25 million shares. What's its EPS?", a: 2, pre: "$", why: "50 ÷ 25 = $2 of profit per share." },
        { t: "num", q: "The share price is $60 and EPS is $3. What's the P/E?", a: 20, why: "60 ÷ 3 = 20." },
        { t: "pick", q: "Why might a company trade at a P/E of 60?", opts: ["Investors expect profits to grow a lot", "It must be a scam", "It pays huge dividends", "Its shares are rare"], a: 0, why: "A high P/E prices in future growth. If the growth doesn't show up, the price has a long way to fall." },
        { t: "swipe", card: "A low P/E always means a bargain.", ...myth, a: "l", why: "Sometimes profits are about to shrink and the market already knows. That's a value trap." },
        { t: "build", q: "Build the ratio.", lead: "P/E =", tiles: ["Earnings per share", "Share price", "Revenue", "×", "÷"], a: ["Share price", "÷", "Earnings per share"], why: "Compare it with similar companies. A software firm and a steel mill live on different scales." },
      ] },
      { id: "u5l2", title: "Later is worth less", ex: [
        { t: "teach", title: "Shrink the future", big: "Discounting", body: "$100 today can be invested, so it beats $100 next year. Discounting runs compounding backwards to turn future cash into today's value. Add up all of it and you have a DCF." },
        { t: "num", q: "You'll get $110 in one year. At a 10% rate, what's that worth today?", a: 100, pre: "$", why: "110 ÷ 1.10 = 100. If you had $100 now, you could grow it into $110 yourself." },
        { t: "slide", q: "Slide to the rate that makes $100 in ten years worth only $50 today.", curve: "present", min: 0, max: 20, step: 0.1, start: 1, a: 7.2, tol: 0.5, why: "About 7.2%. It's the rule of 72 again, running backwards." },
        { t: "pick", q: "Interest rates jump. Which company's value usually takes the bigger hit?", opts: ["One earning steady profits today", "One promising big profits in ten years", "Both the same", "Neither"], a: 1, why: "Cash far in the future is discounted more times, so higher rates shrink it more." },
        { t: "build", q: "Discount one payment.", lead: "Value today =", tiles: ["(1 + rate) ^ years", "Future cash", "Past profit", "÷", "−"], a: ["Future cash", "÷", "(1 + rate) ^ years"], why: "Each extra year divides by (1 + rate) once more." },
        { t: "swipe", card: "A DCF gives the one true value of a company.", ...myth, a: "l", why: "Nudge growth or the rate by 1% and the answer swings wildly. It's a way to test your assumptions." },
      ] },
      { id: "u5l3", title: "The bond seesaw", ex: [
        { t: "teach", title: "You're the bank now", big: "Price ↑ Yield ↓", body: "Buy a bond and you're lending money. It pays fixed interest, the coupon, then returns the loan at maturity. Because the payments are fixed, the price has to move when interest rates do." },
        { t: "swipe", card: "New bonds suddenly pay 5%. Yours pays 3%. What happens to the price of yours?", l: "It falls", r: "It rises", a: "l", why: "Nobody pays full price for 3% when 5% is on the shelf. Your price drops until its yield competes." },
        { t: "slide", q: "This bond pays a 5% coupon. Slide to the yield where it trades at exactly $100.", curve: "bond", min: 1, max: 12, step: 0.5, start: 2, a: 5, tol: 0, why: "When yield equals coupon, a bond trades at face value, or “par”. Lower yields push the price above it." },
        { t: "num", q: "A bond pays $4 a year and trades at $80. What's its current yield?", a: 5, post: "%", why: "4 ÷ 80 = 5%. Same $4, lower price, higher yield." },
        { t: "match", pairs: [["Coupon", "Fixed interest it pays"], ["Maturity", "When the loan is repaid"], ["Default", "Borrower fails to pay"], ["Par", "Face value of the bond"]], why: "Riskier borrowers have to offer higher yields to tempt you." },
        { t: "pick", q: "What's an inverted yield curve?", opts: ["Short-term yields above long-term yields", "Bond prices going negative", "A chart held upside down", "Zero interest rates"], a: 0, why: "It suggests investors expect rates to fall later. It has come before many US recessions, though not on a schedule." },
      ] },
    ],
  },
  {
    id: "u6", title: "Options, carefully", line: "Upper floors. The windows don't open.", hue: "lilac",
    key: ["Call = right to buy. Put = right to sell.", "Buyers can lose only the premium.", "Time decay works against option buyers."],
    lessons: [
      { id: "u6l1", title: "Calls and puts", ex: [
        { t: "teach", title: "The right, not the duty", big: "Call ↑ Put ↓", body: "A call lets you buy a stock at a set price, the strike, until a set date. A put lets you sell at the strike. You pay a premium for that choice, and you can always walk away." },
        { t: "match", pairs: [["Call", "Right to buy"], ["Put", "Right to sell"], ["Strike", "The agreed price"], ["Premium", "What the option costs"]], why: "Those four words cover most of what an options chain shows you." },
        { t: "swipe", card: "You own a stock and want protection if it crashes.", l: "Buy a put", r: "Buy a call", a: "l", why: "A put locks in a selling price. If the stock sinks, the put gains." },
        { t: "slide", q: "Slide the stock price to where this call breaks even.", curve: "call", min: 35, max: 75, step: 1, start: 45, a: 55, tol: 0, why: "Strike plus premium: 50 + 5 = 55. Between $50 and $55 it's worth something, but not what you paid." },
        { t: "num", q: "You buy a $100 call for $4. The stock ends at $112. What's your profit per share?", a: 8, pre: "$", why: "The call is worth 112 − 100 = 12. Take off the $4 you paid and you keep $8." },
        { t: "pick", q: "What's the most an option buyer can lose?", opts: ["Unlimited money", "The premium they paid", "The strike price", "Nothing"], a: 1, why: "Your loss stops at the premium. It's also common to lose all of it." },
      ] },
      { id: "u6l2", title: "Time and nerves", ex: [
        { t: "teach", title: "A melting ice cube", big: "Theta and vega", body: "An option loses value as expiry gets closer. That's theta. It gains value when traders expect bigger moves. That's vega. You can be right about direction and still lose to both." },
        { t: "match", pairs: [["Delta", "Reacts to stock price"], ["Theta", "Reacts to time passing"], ["Vega", "Reacts to volatility"], ["Gamma", "How fast delta changes"]], why: "Together they're “the Greeks”. Vega isn't actually a Greek letter, and nobody has ever fixed it." },
        { t: "num", q: "Your call has a delta of 0.40. The stock rises $5. About how much does the option gain?", a: 2, pre: "$", why: "0.40 × $5 = $2, roughly. Delta itself shifts as the price moves." },
        { t: "swipe", card: "Higher expected volatility makes options more expensive.", ...myth, a: "r", why: "Bigger possible swings mean a better chance of a big payoff, so sellers charge more." },
        { t: "pick", q: "You buy a call before earnings. The stock rises 1% and your call loses money. Why?", opts: ["The broker cheated", "Expected volatility collapsed once the news was out", "Calls lose when stocks rise", "Dividends"], a: 1, why: "It's called IV crush. The premium was priced for a big move and only a small one came." },
        { t: "swipe", card: "Nothing happens for a week. An option you bought is worth…", l: "Less", r: "More", a: "l", why: "All else equal, a week of theta has melted away. Time is on the seller's side." },
      ] },
      { id: "u6l3", title: "Using them sanely", ex: [
        { t: "teach", title: "Insurance and rent", big: "Hedge or income", body: "A protective put insures shares you own. A covered call collects a premium on shares you own, in exchange for capping your upside. Selling calls without owning the shares is a different animal." },
        { t: "slide", q: "Slide the stock price to where this put breaks even.", curve: "put", min: 25, max: 65, step: 1, start: 58, a: 45, tol: 0, why: "Strike minus premium: 50 − 5 = 45. Below that, every dollar down is a dollar of profit." },
        { t: "build", q: "Build the break-even for a put you bought.", lead: "Put break-even =", tiles: ["Premium", "Strike", "Stock price", "+", "−"], a: ["Strike", "−", "Premium"], why: "The stock has to fall far enough to pay back the premium." },
        { t: "pick", q: "You sell a call without owning the stock. What's the most you could lose?", opts: ["The premium", "The strike price", "In theory, there's no limit", "Nothing, you got paid"], a: 2, why: "A stock can keep rising, and you'd have to buy it at any price to deliver it." },
        { t: "pick", q: "What do you give up when you sell a covered call?", opts: ["Your shares, immediately", "Gains above the strike price", "All dividends forever", "The premium"], a: 1, why: "You keep the premium, but if the stock soars, your shares get bought at the strike." },
        { t: "num", q: "You own a stock at $100 and pay $3 for a $95 put. What's the most you can lose per share?", a: 8, pre: "$", why: "$5 down to the strike, plus the $3 premium. That's your insurance deductible." },
      ] },
    ],
  },
  {
    id: "u7", title: "The quant floor", line: "Penthouse. Everyone here is a frog.", hue: "navy",
    key: ["EV = win chance × win size − loss chance × loss size.", "Sharpe = extra return per unit of wobble.", "If you tested 200 ideas, one was going to look great."],
    lessons: [
      { id: "u7l1", title: "Expected value", ex: [
        { t: "teach", title: "Average over many tries", big: "EV", body: "Multiply each outcome by its chance and add them up. A bet with positive expected value makes money on average, if you size it so you survive the bad runs." },
        { t: "num", q: "40% of the time you win $30. 60% of the time you lose $10. What's the expected value?", a: 6, pre: "$", why: "0.4 × 30 − 0.6 × 10 = 12 − 6 = 6. You lose most of the time and still come out ahead." },
        { t: "swipe", card: "A strategy that wins 90% of the time must be profitable.", ...myth, a: "l", why: "Win $1 nine times, lose $20 once, and you're down $11." },
        { t: "num", q: "Interview classic: a fair die pays you its face value in dollars. What's a fair price to play?", a: 3.5, pre: "$", why: "(1 + 2 + 3 + 4 + 5 + 6) ÷ 6 = 3.5." },
        { t: "pick", q: "Now you may reroll once, but must keep the second roll. What's the game worth?", opts: ["$3.50", "$4.00", "$4.25", "$5.00"], a: 2, why: "Keep a 4, 5 or 6 (average 5) and reroll anything lower (worth 3.5). Half and half gives 4.25." },
        { t: "build", q: "Build expected value.", lead: "EV =", tiles: ["− Loss chance × Loss size", "Win chance × Win size", "+ Lucky feeling", "÷ 2"], a: ["Win chance × Win size", "− Loss chance × Loss size"], why: "Win rate alone is half the story. Size is the other half." },
      ] },
      { id: "u7l2", title: "Measuring wobble", ex: [
        { t: "teach", title: "Return per unit of stress", big: "Sharpe", body: "Standard deviation measures how far returns stray from their average. The Sharpe ratio divides your extra return, above the risk-free rate, by that wobble. Higher is better." },
        { t: "slide", q: "For a bell curve, slide to where about 95% of days land inside.", curve: "bell", min: 0, max: 4, step: 0.1, start: 0.5, a: 2, tol: 0.1, why: "Roughly ±2 standard deviations. One covers about 68%, three covers about 99.7%." },
        { t: "num", q: "A fund returns 14%. The risk-free rate is 4% and volatility is 20%. What's the Sharpe ratio?", a: 0.5, why: "(14 − 4) ÷ 20 = 0.5." },
        { t: "build", q: "Build the Sharpe ratio.", lead: "Sharpe =", tiles: ["Volatility", "(Return − risk-free rate)", "Market cap", "÷", "×"], a: ["(Return − risk-free rate)", "÷", "Volatility"], why: "Two funds can both make 10%. The one that did it calmly has the higher Sharpe." },
        { t: "num", q: "Daily volatility is 1%. There are about 252 trading days and √252 ≈ 16. What's the yearly volatility?", a: 16, tol: 0.2, post: "%", why: "Volatility scales with the square root of time, not with time: 1% × 16 = 16%." },
        { t: "pick", q: "Real markets have more extreme days than a bell curve predicts. What's that called?", opts: ["Fat tails", "Bull flags", "Alpha", "Rounding error"], a: 0, why: "A “once in a million years” crash seems to turn up every decade or so. The curve was wrong, not the crash." },
      ] },
      { id: "u7l3", title: "Fooling yourself", ex: [
        { t: "teach", title: "The best backtest is a trap", big: "Overfitting", body: "Tweak a strategy until it fits the past perfectly and you've mostly memorised noise. Test it on data it has never seen before you believe a word of it." },
        { t: "pick", q: "You test 200 random strategies and pick the one with the best past returns. What have you probably found?", opts: ["A money machine", "The luckiest of 200", "The safest one", "Insider information"], a: 1, why: "With enough tries, something always looks brilliant. That's called multiple testing." },
        { t: "match", pairs: [["Look-ahead bias", "Using data from the future"], ["Survivorship bias", "Ignoring dead companies"], ["Overfitting", "Memorising the noise"], ["Out-of-sample", "Testing on unseen data"]], why: "Most amazing backtests die of one of the first three." },
        { t: "slide", q: "You win 60% of even-money bets. Slide to the bet size that grows your money fastest.", curve: "kelly", min: 0, max: 60, step: 1, start: 50, a: 20, tol: 3, why: "That's the Kelly bet: 60% − 40% = 20%. Bet past about 39% and you shrink, even with an edge." },
        { t: "num", q: "You win 55% of even-money bets. What does the Kelly formula say to bet?", a: 10, post: "%", why: "For even-money bets, Kelly = win chance − loss chance = 55 − 45 = 10. Many people bet half of that, to sleep." },
        { t: "swipe", card: "Betting more than Kelly grows your money faster in the long run.", ...myth, a: "l", why: "Past the peak, extra risk lowers growth. The curve you just dragged bends down for a reason." },
      ] },
    ],
  },
];

export const LESSONS: Lesson[] = UNITS.flatMap((u) => u.lessons);
export const findLesson = (id: string) => LESSONS.find((l) => l.id === id);
export const unitOf = (lessonId: string) => UNITS.find((u) => lessonId.startsWith(u.id))!;

/** Everything on the path, in climbing order. */
export type Stop =
  | { kind: "lesson"; id: string; unit: Unit; lesson: Lesson }
  | { kind: "chest"; id: string; unit: Unit }
  | { kind: "boss"; id: string; unit: Unit };

export const stopsFor = (u: Unit): Stop[] => [
  { kind: "lesson", id: u.lessons[0].id, unit: u, lesson: u.lessons[0] },
  { kind: "lesson", id: u.lessons[1].id, unit: u, lesson: u.lessons[1] },
  { kind: "chest", id: `${u.id}chest`, unit: u },
  { kind: "lesson", id: u.lessons[2].id, unit: u, lesson: u.lessons[2] },
  { kind: "boss", id: `${u.id}boss`, unit: u },
];
export const STOPS: Stop[] = UNITS.flatMap(stopsFor);

export const questionsOf = (ex: Exercise[]) => ex.filter((e) => e.t !== "teach");

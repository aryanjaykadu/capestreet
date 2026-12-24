/** The Type school. Each drill is seen, then typed over ghost text, then written from its sentence alone. */
export interface Drill { id: string; name: string; /** One plain sentence. It has to be enough to write the line from. */ say: string; code: string; /** Something worth noticing. */ tip: string; /** Numbers to show beside the score. */ cols: [label: string, code: string][]; }
export interface Chapter { id: string; name: string; line: string; drills: Drill[]; }
const d = (id: string, name: string, code: string, say: string, tip: string, ...cols: [string, string][]): Drill => ({ id, name, code, say, tip, cols });
const CLOSE: [string, string] = ["Last", "close"], OPEN: [string, string] = ["First", "open"], MOVE: [string, string] = ["Today's move", "returns"], WEEK: [string, string] = ["5-day average move", "ts_mean(returns, 5)"], CHEAP: [string, string] = ["Cheapness", "value"], EARN: [string, string] = ["Profit", "profit"], VOL: [string, string] = ["Shares traded", "volume"], USUAL: [string, string] = ["20-day average", "ts_mean(volume, 20)"];

export const CHAPTERS: Chapter[] = [
  { id: "c1", name: "Price words", line: "One word at a time.", drills: [
    d("w1", "Close", "close", "The last price of the day.", "Shops close in the evening. So do markets, and this is the price they closed on."),
    d("w2", "Open", "open", "The first price of the day.", "It's often a little different from last night's close, because news arrives while everyone sleeps."),
    d("w3", "High", "high", "The highest price anyone paid today.", "Somebody bought right at the top. It happens every day."),
    d("w4", "Low", "low", "The lowest price anyone paid today.", "High and low together show how wild the day was."),
    d("w5", "Volume", "volume", "How many shares changed hands today.", "Orbit Labs is very busy. Something probably happened there."),
    d("w6", "Returns", "returns", "How much the price moved today, written as a part of 1.", "0.01 means up 1%. −0.05 means down 5%."),
    d("w7", "Value", "value", "How cheap the company is. A bigger number means cheaper.", "It's what the company owns for each rupee of its price."),
    d("w8", "Profit", "profit", "How much the company earns for each rupee its owners put in.", "Orbit Labs earns the most, and it's also the least cheap. That's common."),
  ] },
  { id: "c2", name: "Plus, minus, divide", line: "Make a new number from two old ones.", drills: [
    d("m1", "Flip it", "-returns", "Today's move turned upside down, so the biggest faller gets the top score.", "One minus sign changes who you'd buy. It's the most powerful key on the keyboard.", MOVE),
    d("m2", "The day's gain", "close - open", "The last price minus the first price.", "Plus means it rose during the day. Minus means it fell.", CLOSE, OPEN),
    d("m3", "The day's drop", "open - close", "The first price minus the last price, so falling gives a big score.", "Same two words, other way round, opposite bets.", OPEN, CLOSE),
    d("m4", "How wide", "high - low", "The highest price minus the lowest price.", "A quiet day is narrow and a wild day is wide.", ["Highest", "high"], ["Lowest", "low"]),
    d("m5", "How many times", "close / open", "The last price divided by the first price.", "Exactly 1 means it didn't move. 1.1 means up 10%.", CLOSE, OPEN),
    d("m6", "A fair gain", "(close - open) / open", "The last price minus the first, then all of it divided by the first price.", "3 rupees is a lot for a cheap share and nothing for a pricey one. Dividing makes it fair. The brackets say what happens first.", CLOSE, OPEN),
    d("m7", "A fair width", "(high - low) / close", "The highest price minus the lowest, then all of it divided by the last price.", "Without the brackets it would divide first and give nonsense.", ["Highest", "high"], ["Lowest", "low"], CLOSE),
    d("m8", "Both at once", "value * profit", "Cheapness times profit.", "Multiplying rewards companies that are good at both. Zero in one means zero in total.", CHEAP, EARN),
  ] },
  { id: "c3", name: "Looking back", line: "Ask what happened before today.", drills: [
    d("b1", "Yesterday", "delay(close, 1)", "Yesterday's last price.", "The first part says what. The second says how many days ago.", CLOSE),
    d("b2", "A week ago", "delay(close, 5)", "The last price from 5 days ago.", "Markets shut at weekends, so 5 days is a whole trading week.", CLOSE),
    d("b3", "The week's change", "close - delay(close, 5)", "Today's last price minus the one from 5 days ago.", "You just measured a week.", CLOSE, ["5 days ago", "delay(close, 5)"]),
    d("b4", "The short way", "delta(close, 5)", "How much the last price changed over 5 days.", "delta does the minus for you. Both ways give the same numbers, so both count.", CLOSE, ["5 days ago", "delay(close, 5)"]),
    d("b5", "An average", "ts_mean(returns, 5)", "The average daily move over the last 5 days.", "ts is short for time series, which just means a list of days. Averaging calms a jumpy number down.", MOVE),
    d("b6", "The worst week", "-ts_mean(returns, 5)", "The average daily move over 5 days, turned upside down.", "This one buys what had a bad week and hopes for a bounce.", WEEK),
    d("b7", "Above normal", "close / ts_mean(close, 20)", "Today's last price divided by its average over 20 days.", "20 days is about a month. Above 1 means pricier than usual.", CLOSE, ["20-day average", "ts_mean(close, 20)"]),
    d("b8", "The month's top", "ts_max(high, 20)", "The highest price anyone paid in the last 20 days.", "ts_min does the same for the bottom.", ["Today's high", "high"]),
    d("b9", "How jumpy", "ts_std(returns, 20)", "How much the daily moves jumped around over 20 days.", "Big means bumpy. People often call this risk.", MOVE),
  ] },
  { id: "c4", name: "Lining up", line: "Turn wild numbers into a fair queue.", drills: [
    d("r1", "Tallest price", "rank(close)", "Line the companies up by last price, from 0 for the lowest to 1 for the highest.", "It keeps the order and throws the size away.", CLOSE),
    d("r2", "Today's winners", "rank(returns)", "Line the companies up by today's move, with the biggest riser on 1.", "Orbit's jump was huge, but in a queue it's only one place ahead.", MOVE),
    d("r3", "Today's fallers", "rank(-returns)", "Line the companies up by today's move, with the biggest faller on 1.", "The minus goes inside, before the queue is made.", MOVE),
    d("r4", "Bargains", "rank(value)", "Line the companies up by cheapness, with the cheapest on 1.", "Short, slow and old. Ideas like this have often outlived cleverer ones.", CHEAP),
    d("r5", "Bad weeks first", "rank(-ts_mean(returns, 5))", "Line the companies up by their average move over 5 days, with the worst week on 1.", "Read it from the inside out: average, flip, line up.", WEEK),
    d("r6", "Two queues", "rank(value) + rank(profit)", "The cheapness line-up plus the profit line-up.", "Cheap and good don't always go together, so the mix is steadier than either.", CHEAP, EARN),
    d("r7", "Fair fight", "sector_neutral(rank(value))", "The cheapness line-up, minus the average of each company's own sector.", "Now banks only race banks, and tech only races tech.", CHEAP, ["Line-up", "rank(value)"]),
    d("r8", "How unusual", "zscore(volume)", "How unusual each company's volume is today, in standard deviations.", "0 is normal. Above 2 is rare.", VOL),
  ] },
  { id: "c5", name: "If this, then that", line: "Make a signal that knows when to act.", drills: [
    d("i1", "A yes or no", "close > open", "1 if the last price is above the first price, and 0 if it isn't.", "A question gives 1 for yes and 0 for no.", CLOSE, OPEN),
    d("i2", "Busier than usual", "volume > ts_mean(volume, 20)", "1 if today's volume is above its 20-day average, and 0 if it isn't.", "Two of the five are having a busy day.", VOL, USUAL),
    d("i3", "One or minus one", "if_else(close > open, 1, -1)", "1 if the last price is above the first price, otherwise minus 1.", "Three parts: the question, the score for yes, the score for no.", CLOSE, OPEN),
    d("i4", "Only the fallers", "if_else(returns < 0, value, 0)", "The cheapness of companies that moved down today, and 0 for the rest.", "0 is a quiet way of saying no opinion.", MOVE, CHEAP),
    d("i5", "Two questions", "close > open and value > 1", "1 if the last price is above the first price and cheapness is above 1. Otherwise 0.", "Both have to be true. Use or when one is enough.", CLOSE, OPEN, CHEAP),
    d("i6", "Loud drops", "if_else(volume > ts_mean(volume, 20), -returns, 0)", "When volume is above its 20-day average, today's move turned upside down. Otherwise 0.", "A drop on a busy day often means more than a drop on a sleepy one.", MOVE, VOL, USUAL),
    d("i7", "Cheap and rising", "if_else(close > ts_mean(close, 20), rank(value), 0)", "The cheapness line-up for companies whose last price is above its 20-day average, and 0 for the rest.", "Cheap things can stay cheap. This waits until the price turns up.", CLOSE, ["20-day average", "ts_mean(close, 20)"], CHEAP),
  ] },
  { id: "c6", name: "Whole signals", line: "Several lines, like a real researcher.", drills: [
    d("s1", "Change slowly", "decay(rank(-ts_mean(returns, 5)), 4)", "Line up by the average move over 5 days with the worst week on 1, then smooth it over 4 days with decay.", "decay changes its mind slowly, so you pay fewer trading costs.", WEEK),
    d("s2", "The long climb", "rank(delay(close, 20) / delay(close, 120))", "Divide the last price from 20 days ago by the one from 120 days ago, and line that up.", "This is called momentum. It skips the newest month on purpose.", ["20 days ago", "delay(close, 20)"], ["120 days ago", "delay(close, 120)"]),
    d("s3", "Give it a name", "week = ts_mean(returns, 5)\nrank(-week)", "Call the average move over 5 days week. On the next line, line up by week with the lowest on 1.", "Any line can name a piece. The last line is the signal.", WEEK),
    d("s4", "Three short lines", "cheap = rank(value)\ngood = rank(profit)\ncheap + good", "Name the cheapness line-up cheap and the profit line-up good. Then add them.", "Good names make code read like a sentence.", CHEAP, EARN),
    d("s5", "Busy days only", "busy = volume > ts_mean(volume, 20)\ndrop = rank(-returns)\nif_else(busy, drop, 0.5)", "On days when volume is above its 20-day average, line up today's fallers with the biggest on 1. Otherwise score 0.5.", "0.5 is the middle of the queue, so it means no strong view.", MOVE, VOL, USUAL),
    d("s6", "Fair and lazy", "mix = rank(value) + rank(profit)\nfair = sector_neutral(mix)\ndecay(fair, 5)", "Add the cheapness and profit line-ups. Take away each sector's average. Then smooth it over 5 days with decay.", "Mix, make it fair, slow it down. Many real signals have this shape.", CHEAP, EARN),
    d("s7", "The big one", "trend = delay(close, 20) / delay(close, 120)\nmix = rank(value) + rank(profit) + rank(trend)\nsector_neutral(mix)", "Trend is the last price 20 days ago divided by the one 120 days ago. Add the line-ups of cheapness, profit and trend, then take away each sector's average.", "Three ideas that wobble at different times. If you can write this, you can write any signal here.", CHEAP, EARN, ["Trend", "delay(close, 20) / delay(close, 120)"]),
  ] },
];
export const DRILLS = CHAPTERS.flatMap((c) => c.drills);
export const drillById = (id: string) => DRILLS.find((x) => x.id === id);
export const chapterOf = (id: string) => CHAPTERS.find((c) => c.drills.some((x) => x.id === id))!;

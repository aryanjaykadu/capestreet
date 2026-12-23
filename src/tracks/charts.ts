import { N0, N1, PCT, PCT1, PCT2, USD2, ask, bd, m, nn, pc, pk, taps, type TrackDef } from "./kit";

export const charts: TrackDef = {
  id: "charts", name: "Charts and trends", line: "Read a chart without fooling yourself.", hue: "navy", icon: "charts",
  skills: [
    {
      id: "charts.trend", name: "Trends", line: "Which way, and for how long.",
      teach: [
        ["Higher highs, higher lows", "↗ up  ↘ down  → sideways", "An uptrend makes each peak and each dip a bit higher than the last. When a dip goes lower than the one before, the pattern is in doubt."],
        ["Zoom out first", "A falling week in a rising year", "The same share can be falling on a one-week chart and rising on a five-year one. Pick the time that matches how long you plan to hold."],
        ["Random looks like a pattern", "Flip a coin 100 times", "Coin flips make streaks that look just like trends. That's why one nice-looking chart proves very little."],
        ["Trends do exist, a little", "Momentum: winners kept winning, on average", "Long studies found that shares which rose over the past year tended to keep doing better for a while. It's a small edge with sharp reversals."],
      ],
      terms: [["Uptrend", "Peaks and dips that keep getting higher"], ["Downtrend", "Peaks and dips that keep getting lower"], ["Pullback", "A short drop inside a longer rise"], ["Momentum", "The habit of recent winners to keep winning for a while"], ["Reversal", "When a trend turns the other way"], ["Timeframe", "How much time each bar on a chart covers"]],
      myths: [["An uptrend needs every day to close higher.", 0, "It needs higher peaks and dips. Plenty of days fall."], ["Random prices can look like a trend.", 1, "Coin flips make convincing streaks."], ["A trend on a 5-minute chart tells you where the next year goes.", 0, "Match the chart to how long you'll hold."], ["Momentum has been found in long studies of many markets.", 1, "It's real on average, small, and sometimes reverses hard."]],
      facts: [bd("Build an uptrend.", "An uptrend is", ["higher highs", "and", "higher lows"], ["lower volume"], "Both parts matter."), taps.up, pk("Peaks at $50, $54, $58. Dips at $46, $49, $45. What changed?", "The last dip broke the uptrend", ["Nothing, still an uptrend", "It became less risky", "The peaks are falling"], "$45 is below the dip before it.")],
      gens: [
        (r, l) => { const a = r.int(20, 200), b = a + r.int(2, 60); return ask(r, l, `A share rises from ${m(a)} to ${m(b)}. What's the percent gain?`, (100 * (b - a)) / a, [b - a, (100 * (b - a)) / b, (100 * a) / b], PCT1, `(${b} − ${a}) ÷ ${a} = ${pc((100 * (b - a)) / a, 1)}.`); },
        (r, l) => { const hi = r.int(60, 200), k = r.int(4, 35); return ask(r, l, `A share peaks at ${m(hi)} and pulls back ${k}%. Where is it now?`, hi * (1 - k / 100), [hi - k, hi * (k / 100), hi / (1 + k / 100)], USD2, `${m(hi)} × ${nn(1 - k / 100)} = ${m(hi * (1 - k / 100))}.`); },
        (r, l) => { const n = r.int(3, 7); return ask(r, l, `If each day were a coin flip, what's the chance of ${n} up days in a row?`, 100 / 2 ** n, [100 / n, 50 / n, 100 / 2 ** (n - 1)], PCT1, `½ multiplied ${n} times is ${pc(100 / 2 ** n, 1)}. Over a whole year you'd see it many times.`, "pick"); },
        taps.gapless,
      ],
    },
    {
      id: "charts.levels", name: "Support and resistance", line: "Prices people remember.",
      teach: [
        ["Floors and ceilings", "Support below, resistance above", "Support is a price where falls have stopped before. Resistance is where rises have stalled. They're zones, not exact lines."],
        ["Why they can work", "People remember what they paid", "Someone who bought at $50 and watched it drop may sell the moment it's back. Enough people like that make a ceiling."],
        ["Broken floors turn into ceilings", "Support → resistance", "Once a level breaks, buyers there are now losing. Many sell when the price returns, so the old floor can act as a lid."],
        ["Round numbers pull orders", "$100, ₹1,000, 25,000", "Orders cluster at round prices. If your stop sits exactly on one, you're standing where everyone else is."],
      ],
      terms: [["Support", "A price area where falls have stopped before"], ["Resistance", "A price area where rises have stalled before"], ["Breakout", "A move past a level that held before"], ["False breakout", "A break that quickly comes back inside"], ["Range", "A stretch where price bounces between two levels"], ["Risk to reward", "What you could lose next to what you could gain"]],
      myths: [["A support level is one exact price.", 0, "It's a zone. Prices often poke through a little."], ["Old support can become resistance after it breaks.", 1, "People stuck there tend to sell when price returns."], ["The more times a level is tested, the safer it always gets.", 0, "Each test uses up buyers. Levels do break."], ["Many breakouts fail.", 1, "Plan for it before you trade one."]],
      facts: [bd("Build risk to reward.", "Reward to risk =", ["Target − Entry", "÷", "Entry − Stop"], ["×", "Support"], "Aim for more than 1, and check how often you win."), taps.stop, pk("A share has bounced near $40 three times. You buy at $42. Where does a stop make sense?", "A bit below $40", ["At $41.90", "At $60", "Nowhere, it always bounces"], "If the floor breaks, your reason to own it is gone.")],
      gens: [
        (r, l) => { const e = r.int(40, 200), s = e - r.int(2, 12), t = e + r.int(4, 40); return ask(r, l, `You buy at ${m(e)} with a stop at ${m(s)} and a target of ${m(t)}. How much do you stand to gain for every $1 at risk?`, (t - e) / (e - s), [(e - s) / (t - e), t - e, (t - s) / (e - s)], { pre: "$", d: 2 }, `${m(t - e)} ÷ ${m(e - s)} = ${nn((t - e) / (e - s))}.`); },
        (r, l) => { const k = r.of([1, 1.5, 2, 3, 4]); return ask(r, l, `Your winners make ${nn(k)} times what your losers cost. How often must you win to break even?`, 100 / (1 + k), [50, 100 - 100 / (1 + k) + (k === 1 ? 10 : 0), 100 / k - (k === 1 ? 20 : 0)], PCT1, `1 ÷ (1 + ${nn(k)}) = ${pc(100 / (1 + k), 1)}.`, "pick"); },
        (r, l) => { const a = r.int(20, 90), b = a + r.int(4, 24); return ask(r, l, `A share bounces between ${m(a)} and ${m(b)}. How wide is the range, as a percent of the low?`, (100 * (b - a)) / a, [b - a, (100 * (b - a)) / b, (50 * (b - a)) / a], PCT1, `${m(b - a)} ÷ ${m(a)} = ${pc((100 * (b - a)) / a, 1)}.`); },
        taps.range,
      ],
    },
    {
      id: "charts.average", name: "Moving averages", line: "Smoothing out the noise.",
      teach: [
        ["The average of the last few", "20 days added up, divided by 20", "Each day the oldest price drops off and the newest joins. The line shows the direction with less noise."],
        ["Longer is smoother and later", "200-day: calm. 10-day: jumpy", "A long average ignores small wobbles, but it also turns long after the price has."],
        ["It lags by design", "It can only see the past", "An average is made of old prices. It never predicts. It just makes the recent path easier to see."],
        ["Crossovers", "Short over long", "Some traders buy when a short average rises above a long one. It catches big moves and loses a little, often, when prices go sideways."],
      ],
      terms: [["Moving average", "The average price over the last set number of days"], ["Exponential average", "One that counts recent days more"], ["Golden cross", "The 50-day average rising above the 200-day"], ["Death cross", "The 50-day average falling below the 200-day"], ["Lag", "How late a signal is behind the price"], ["Whipsaw", "Being pushed in and out by back-and-forth prices"]],
      myths: [["A moving average predicts tomorrow's price.", 0, "It only describes prices that already happened."], ["A 200-day average reacts more slowly than a 20-day one.", 1, "One new day is a much smaller part of it."], ["A golden cross always means a rise is coming.", 0, "It works sometimes and arrives late."], ["Crossover rules tend to lose in sideways markets.", 1, "Each fake turn costs a little, plus fees."]],
      facts: [bd("Build a 3-day average.", "Average =", ["(Day 1 + Day 2 + Day 3)", "÷", "3"], ["×", "Volume"], "Tomorrow, day 1 drops out and day 4 joins."), pk("Price jumps 10% today. Which average moves most?", "5-day", ["20-day", "50-day", "200-day"], "Today is a fifth of it."), pk("Prices chop sideways for months. What happens to a crossover trader?", "Many small losses", ["One huge gain", "Nothing at all", "Steady income"], "That's called getting whipsawed.")],
      gens: [
        (r, l) => { const p = Array.from({ length: l > 10 ? 5 : 3 }, () => r.int(20, 80)), a = p.reduce((x, y) => x + y, 0) / p.length; return ask(r, l, `The last ${p.length} closes were ${p.map((x) => m(x)).join(", ")}. What's the ${p.length}-day average?`, a, [p[p.length - 1] + 0.4, a * 1.1, (Math.max(...p) + Math.min(...p)) / 2 + 0.3], USD2, `Add them up and divide by ${p.length}: ${m(a)}.`); },
        (r, l) => { const n = r.of([5, 10, 20]), a = r.int(30, 90), o = a - r.int(1, 12), w = a + r.int(1, 20); return ask(r, l, `The ${n}-day average is ${m(a)}. Tomorrow a ${m(o)} close drops out and a ${m(w)} close joins. What's the new average?`, a + (w - o) / n, [a + (w - o), w, a - (w - o) / n], USD2, `${m(a)} + (${m(w)} − ${m(o)}) ÷ ${n} = ${m(a + (w - o) / n)}.`); },
        (r, l) => { const a = r.int(40, 160), k = r.int(3, 30), p = a * (1 + k / 100); return ask(r, l, `The price is ${m(p)} and its 200-day average is ${m(a)}. How far above the average is it?`, k, [p - a + 0.3, k / 2, 100 - k], PCT, `(${m(p)} − ${m(a)}) ÷ ${m(a)} = ${k}%.`); },
      ],
    },
    {
      id: "charts.momentum", name: "RSI and momentum", line: "Fast, slow and overheated.",
      teach: [
        ["Speed, not direction", "RSI runs from 0 to 100", "The relative strength index compares the size of recent rises and falls. High means rises have dominated lately."],
        ["70 and 30", "Hot above 70, cold below 30", "Those lines are habits, not laws. In a strong rise, RSI can sit above 70 for weeks while the price keeps climbing."],
        ["Overbought isn't a sell order", "Hot can get hotter", "People who sell every high reading miss the biggest runs. Use it as a question, not an answer."],
        ["Two tools, one story", "RSI, MACD, stochastic…", "Most indicators are made from the same prices. Three that agree aren't three separate reasons."],
      ],
      terms: [["RSI", "A 0 to 100 score comparing recent rises and falls"], ["Overbought", "Rising fast enough that some expect a pause"], ["Oversold", "Falling fast enough that some expect a bounce"], ["Divergence", "Price makes a new high while the indicator doesn't"], ["MACD", "The gap between a fast and a slow average"], ["Oscillator", "An indicator that swings between two limits"]],
      myths: [["An RSI above 70 means the price will fall tomorrow.", 0, "Strong trends stay above 70 for a long time."], ["RSI is made only from past prices.", 1, "It has no new information the chart didn't have."], ["Using ten indicators makes a signal ten times stronger.", 0, "They're cousins. They mostly repeat each other."], ["RSI can't go above 100.", 1, "It's built to stay between 0 and 100."]],
      facts: [bd("Build relative strength.", "RS =", ["Average gain", "÷", "Average loss"], ["×", "Support"], "Then RSI = 100 − 100 ÷ (1 + RS)."), pk("Average gain and average loss are equal. What's the RSI?", "50", ["0", "70", "100"], "RS is 1, and 100 − 100 ÷ 2 = 50."), pk("A share climbs for three months with RSI near 75 all along. What did selling at 70 cost?", "Most of the rise", ["Nothing", "A small fee", "It avoided a loss"], "Overbought is common in strong trends.")],
      gens: [
        (r, l) => { const g = r.int(2, 40) / 10, d = r.int(2, 40) / 10, rs = g / d; return ask(r, l, `Average gain is ${nn(g)} and average loss is ${nn(d)}. What's the RSI?`, 100 - 100 / (1 + rs), [100 / (1 + rs) + (g === d ? 9 : 0), rs * 10, 50 + g - d + 3], N1, `RS = ${nn(rs)}. 100 − 100 ÷ ${nn(1 + rs)} = ${nn(100 - 100 / (1 + rs), 1)}.`); },
        (r, l) => { const a = r.int(20, 90), b = a + r.int(-12, 30); return ask(r, l, `A share was ${m(a)} ten days ago and is ${m(b)} now. What's its 10-day rate of change?`, (100 * (b - a)) / a, [b - a + 0.3, (100 * (a - b)) / a + 0.2, (10 * (b - a)) / a], PCT2, `(${b} − ${a}) ÷ ${a} = ${pc((100 * (b - a)) / a)}.`, "pick"); },
        (r, l) => { const n = r.of([20, 50, 100]), w = r.int(35, 60), a = Math.round((n * w) / 100); return ask(r, l, `A signal fired ${n} times and the price rose after ${a} of them. How often did it work?`, (100 * a) / n, [100 - (100 * a) / n + 3, a + 1.5, (50 * a) / n], PCT, `${a} ÷ ${n} = ${pc((100 * a) / n, 0)}. ${(100 * a) / n > 55 ? "Better than a coin, if it holds up." : "About as good as a coin."}`); },
      ],
    },
    {
      id: "charts.volume", name: "Volume and VWAP", line: "How many people meant it.",
      teach: [
        ["Volume is effort", "Shares traded in a day", "A big move with lots of trading had many people behind it. The same move on a quiet day may be one large order."],
        ["Compare with normal", "Today ÷ usual = relative volume", "Ten million shares could be huge for one company and sleepy for another. Always compare a share with itself."],
        ["VWAP: the fair price of the day", "Every trade, weighted by size", "It averages the day's prices, counting big trades more. Funds use it to check whether they bought well."],
        ["Every sale has a buyer", "More sellers than buyers can't happen", "Each trade has one of each. Price falls because sellers accepted less, not because there were more of them."],
      ],
      terms: [["Volume", "How many shares changed hands"], ["Relative volume", "Today's trading compared with a normal day"], ["VWAP", "The day's average price, weighted by trade size"], ["Turnover", "The money value of everything traded"], ["Block trade", "One very large order"], ["Liquidity gap", "A stretch of prices with few orders waiting"]],
      myths: [["A day can have more sellers than buyers.", 0, "Every trade has both. Price moves until they match."], ["A breakout on heavy volume had more people behind it.", 1, "It still can fail, but it wasn't one lonely order."], ["VWAP counts a 10,000-share trade more than a 10-share trade.", 1, "That's the V in the name."], ["Low volume means a share is safe.", 0, "It can mean you won't find a buyer when you need one."]],
      facts: [bd("Build VWAP.", "VWAP =", ["Money traded", "÷", "Shares traded"], ["×", "RSI"], "It resets every day."), pk("You need to sell 50,000 shares of something that trades 60,000 a day. What's the problem?", "Your own order will push the price down", ["None", "It's against the rules", "You'll get a better price"], "You'd be most of the day's trading."), pk("A fund bought at an average of $49.80 on a day when VWAP was $50.10. How did it do?", "A bit better than the average buyer", ["Worse than average", "Exactly average", "You can't tell"], "It paid 30 cents less.")],
      gens: [
        (r, l) => { const a = r.int(5, 80), u = r.int(5, 40); return ask(r, l, `A share usually trades ${u} million a day. Today it traded ${a} million. What's the relative volume?`, a / u, [u / a, a - u, (a / u) * 10], { post: "x", d: 2 }, `${a} ÷ ${u} = ${nn(a / u)}.`, "pick"); },
        (r, l) => { const p = [r.int(20, 60), r.int(20, 60)], q = [r.int(1, 9) * 100, r.int(1, 9) * 100], v = (p[0] * q[0] + p[1] * q[1]) / (q[0] + q[1]); return ask(r, l, `${q[0]} shares trade at ${m(p[0])} and ${q[1]} at ${m(p[1])}. What's the VWAP?`, v, [(p[0] + p[1]) / 2 + (q[0] === q[1] ? 1 : 0), Math.max(...p) + 0.5, (p[0] * q[1] + p[1] * q[0]) / (q[0] + q[1]) + 0.2], USD2, `${m(p[0] * q[0] + p[1] * q[1])} ÷ ${q[0] + q[1]} shares = ${m(v)}.`); },
        (r, l) => { const v = r.int(2, 40) * 100000, s = r.int(1, 15); return ask(r, l, `A share trades ${nn(v)} a day. You don't want to be more than ${s}% of that. What's the most you should sell in a day?`, (v * s) / 100, [(v * s) / 1000, v - (v * s) / 100, v / s], N0, `${nn(v)} × ${s}% = ${nn((v * s) / 100)}.`); },
      ],
    },
    {
      id: "charts.proof", name: "Does it really work?", line: "Testing a rule without tricking yourself.",
      teach: [
        ["Try enough rules, one will shine", "100 useless rules → about 5 look good", "If you test at the usual 5% bar, about one in twenty worthless ideas passes by luck."],
        ["Save some data for later", "Build on the past, test on the unseen", "Make your rule on one stretch of history and try it once on another. If it only works on the first, you memorised noise."],
        ["Costs change everything", "0.2% a trade × 250 trades = 50%", "Many rules look fine until you add fees, taxes and the gap between buying and selling prices."],
        ["Compare with doing nothing", "Did it beat just holding?", "A rule that makes 9% while the index made 12% didn't work. It cost you 3%."],
      ],
      terms: [["Backtest", "Trying a rule on past prices"], ["Overfitting", "Fitting a rule to noise that won't repeat"], ["Out-of-sample test", "Checking a rule on data it has never seen"], ["Survivorship bias", "Testing only on companies that are still around"], ["Look-ahead bias", "Using information nobody had at the time"], ["Benchmark", "What you compare your result with"]],
      myths: [["A rule with a perfect past will have a perfect future.", 0, "The more perfect it looks, the more likely it was fitted to noise."], ["Testing only on today's big companies makes results look too good.", 1, "The ones that failed are missing from your test."], ["Fees hardly matter if you trade every day.", 0, "Small costs times hundreds of trades is a lot."], ["A strategy should be compared with just holding an index.", 1, "Doing nothing is the opponent to beat."]],
      facts: [bd("Put an honest test in order.", "First", ["write the rule", "then", "test on old data", "then", "test on unseen data"], ["keep changing it until it wins"], "Every tweak after seeing the result makes it less honest."), pk("You try 60 rules and show a friend the best one. What's missing?", "The 59 that failed", ["A nicer chart", "More decimals", "A bigger account"], "The best of many random tries always looks clever."), pk("Your test buys at the day's lowest price. What's wrong?", "Nobody knows the low until the day is over", ["Nothing", "It's too cautious", "It ignores volume"], "That's look-ahead bias.")],
      gens: [
        (r, l) => { const n = r.int(2, 30) * 20; return ask(r, l, `You test ${n} useless rules. Each has a 5% chance of looking good by luck. How many do you expect to look good?`, n * 0.05, [n * 0.5, n * 0.95, 5 + n * 0.01], N0, `${n} × 5% = ${nn(n * 0.05)}. None of them works.`); },
        (r, l) => { const c = r.int(1, 6) / 20, n = r.int(4, 25) * 10; return ask(r, l, `Each trade costs ${pc(c)} all in. You make ${n} trades a year with your whole account. About how much goes on costs?`, c * n, [c * 100, (c * n) / 10, c + n / 10], PCT1, `${pc(c)} × ${n} = ${pc(c * n, 1)} a year, before you've made anything.`); },
        (r, l) => { const a = r.int(4, 25), c = r.int(1, 12), b = r.int(5, 15); return ask(r, l, `A strategy made ${a}% before ${c}% in costs. The index made ${b}%. By how much did it beat the index?`, a - c - b, [a - b, b - a + c, a - c], PCT, `${a} − ${c} − ${b} = ${nn(a - c - b)} percentage points.${a - c < b ? " Holding was better." : ""}`, "pick"); },
        (r, l) => { const w = r.int(35, 65), g = r.int(2, 20) * 10, b = r.int(2, 20) * 10, e = (w * g - (100 - w) * b) / 100; return ask(r, l, `A rule wins ${w}% of the time. Wins make $${g} and losses cost $${b}. What does it make per trade, on average?`, e, [g - b + 0.5, -e, (w * g) / 100], USD2, `${w}% × $${g} − ${100 - w}% × $${b} = ${m(e)}.`, "pick"); },
      ],
    },
  ],
};

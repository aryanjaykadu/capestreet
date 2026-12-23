import { N0, PCT, PCT1, USD, USD2, ask, bd, m, nn, pc, pk, slides, type TrackDef } from "./kit";
import { compound } from "./math";

export const mindset: TrackDef = {
  id: "mindset", name: "Money mind", line: "The tricks your brain plays with cash.", hue: "plum", icon: "mindset",
  skills: [
    {
      id: "mindset.loss", name: "Loss aversion", line: "Why losing $50 hurts more than finding it feels good.", real: "Daniel Kahneman and Amos Tversky described this in 1979. Kahneman won the Nobel prize in economics in 2002.",
      teach: [
        ["Losses shout", "−$100 feels about as strong as +$200", "In many experiments, people needed to be offered around twice as much before they'd risk an even bet."],
        ["Selling winners, keeping losers", "The disposition effect", "Selling a winner feels like being right. Selling a loser means admitting a mistake. So people do the first too soon and the second too late."],
        ["Checking makes it worse", "Look daily: about half the days are red", "Shares fall on nearly half of all days but far fewer years. Look less often and you feel fewer losses from the same investment."],
        ["Decide before it hurts", "Write the exit when you're calm", "A stop price or a rule set in advance beats any decision you make while watching money disappear."],
      ],
      terms: [["Loss aversion", "Feeling losses more strongly than equal gains"], ["Disposition effect", "Selling winners too early and holding losers too long"], ["Break-even trap", "Waiting to get back to what you paid"], ["Risk tolerance", "How much loss you can take without panicking"], ["Framing", "How the wording of a choice changes the answer"], ["Endowment effect", "Valuing something more because you own it"]],
      myths: [["Most people feel a $100 loss about as strongly as a $100 gain.", 0, "Losses tend to feel roughly twice as strong."], ["The price you paid tells you whether to sell today.", 0, "The market doesn't know what you paid. Only the future matters."], ["Checking your investments less often can make you a calmer investor.", 1, "You see fewer red days."], ["Setting a sell rule in advance helps against loss aversion.", 1, "You decide while you're calm."]],
      facts: [bd("Build the question that cuts through it.", "Ask yourself:", ["would I", "buy this", "today", "at this price?"], ["what did I pay?"], "If the answer is no, why hold it?"), pk("A share you bought at $80 is now $50. You'd never buy it today. Why hold?", "Selling would make the loss feel real", ["It's bound to come back", "It's cheaper to hold", "The company owes you"], "The loss already happened."), pk("90% survive, or 10% die. Same surgery. Which wording makes more people say yes?", "90% survive", ["10% die", "No difference", "It depends on age"], "That's framing.")],
      gens: [
        (r, l) => { const g = r.int(10, 60) * 10; return ask(r, l, `Losses feel twice as strong to you. A coin flip costs ${m(g)} if you lose. How much would the win have to pay to feel fair?`, g * 2, [g, g / 2, g * 4], USD, `2 × ${m(g)} = ${m(g * 2)}. Any prize above ${m(g)} is already a good bet on paper.`); },
        (r, l) => { const k = r.int(10, 60); return ask(r, l, `A share falls ${k}%. How much does it have to rise to get back to where it was?`, (100 * k) / (100 - k), [k, 100 - k, k * 2 + 1], PCT1, `${k} ÷ ${100 - k} = ${pc((100 * k) / (100 - k), 1)}.`); },
        (r, l) => { const g = r.int(12, 40) * 10, b = r.int(5, 11) * 10; return ask(r, l, `You're offered a coin flip: win ${m(g)} or lose ${m(b)}. What's it worth on average?`, (g - b) / 2, [g - b, g / 2, (g + b) / 2], USD2, `½ × ${m(g)} − ½ × ${m(b)} = ${m((g - b) / 2)}. Many people still say no.`); },
        (r, l) => { const d = r.int(51, 55), n = r.of([20, 100, 250]); return ask(r, l, `Shares rise on ${d}% of days. If you check ${n} days in a row, about how many red days do you see?`, (n * (100 - d)) / 100, [(n * d) / 100, n / 10, n / 4], N0, `${n} × ${100 - d}% = ${nn((n * (100 - d)) / 100, 0)}.`); },
      ],
    },
    {
      id: "mindset.anchor", name: "Anchoring", line: "The first number you hear wins.",
      teach: [
        ["Stuck to the first number", "Was ₹5,000. Now ₹2,499!", "The first price you see sets the scale for everything after it. Even a number that means nothing can drag your guess."],
        ["The high of the year isn't a price tag", "Down 60% doesn't mean cheap", "A share that fell from $100 to $40 can still be worth $15. Its old price tells you what people used to think."],
        ["Whoever speaks first", "Salaries and house offers", "The first offer pulls the final deal towards it. Know your own number before you hear theirs."],
        ["Break the anchor", "Work out your number first", "Decide what something is worth to you before you look at the tag. Write it down. Then look."],
      ],
      terms: [["Anchor", "A first number that pulls your judgement towards it"], ["Reference price", "What you compare a price with"], ["Decoy", "An option added to make another look good"], ["52-week high", "The top price of the last year"], ["Intrinsic value", "What something is worth, whatever its price"], ["Negotiation range", "The gap between your best and worst acceptable deal"]],
      myths: [["A share that has fallen 70% must be cheap.", 0, "It can fall another 70%."], ["The first offer in a negotiation tends to pull the result.", 1, "That's why it helps to prepare a number."], ["Anchors only fool people who don't know about them.", 0, "Experts are pulled too, just less."], ["A crossed-out price can change what you're willing to pay.", 1, "That's exactly why it's printed there."]],
      facts: [bd("Put a fair purchase in order.", "First", ["decide what it's worth", "then", "look at the price", "then", "decide"], ["look at the discount"], "The order is the whole trick."), pk("Small popcorn $4, medium $7.50, large $8. What is the medium for?", "Making the large look like a deal", ["Medium-hungry people", "Using up cups", "Nothing"], "That's a decoy."), pk("Which question is free of anchoring?", "What will this business earn?", ["How far is it below its high?", "What did I pay?", "What was it last year?"], "Only one is about the future.")],
      gens: [
        (r, l) => { const p = r.int(10, 90) * 10, k = r.int(15, 70); return ask(r, l, `A jacket is marked "${k}% off ${m(p)}". What do you pay?`, p * (1 - k / 100), [(p * k) / 100, p - k, p * (1 - k / 200)], USD2, `${m(p)} × ${nn(1 - k / 100)} = ${m(p * (1 - k / 100))}. Would you have paid that with no sign?`); },
        (r, l) => { const a = r.int(20, 50), b = r.int(20, 50); return ask(r, l, `A shop takes ${a}% off, then another ${b}% off the new price. What's the total discount?`, 100 - ((100 - a) * (100 - b)) / 100, [a + b, Math.max(a, b), (a + b) / 2 + 0.6], PCT1, `You pay ${nn(1 - a / 100)} × ${nn(1 - b / 100)} = ${nn(((100 - a) * (100 - b)) / 10000)} of the price. It's less than ${a + b}%.`); },
        (r, l) => { const h = r.int(80, 300), k = r.int(30, 80), k2 = r.int(20, 70); return ask(r, l, `A share falls ${k}% from ${m(h)}. "Cheap!" It then falls another ${k2}%. Where is it?`, h * (1 - k / 100) * (1 - k2 / 100), [h * (1 - Math.min(95, k + k2) / 100), h * (1 - k / 100), h * (1 - k2 / 100)], USD2, `${m(h)} × ${nn(1 - k / 100)} × ${nn(1 - k2 / 100)} = ${m(h * (1 - k / 100) * (1 - k2 / 100))}.`); },
      ],
    },
    {
      id: "mindset.sure", name: "Overconfidence", line: "Being sure and being right.",
      teach: [
        ["Certain isn't correct", "\"90% sure\" is often right 70% of the time", "When people give answers they're very sure about, they tend to be wrong more often than they expect. That gap is what the gut check in this app measures."],
        ["Trading more, earning less", "The busiest traders did worst", "A well-known study of 66,000 US households found that the ones who traded most earned clearly less than the market."],
        ["You remember your wins", "And forget the reasons for the rest", "Without notes, a lucky guess turns into skill in your memory. A trade diary is cheap and brutally honest."],
        ["Say it as a number", "\"70% likely\" can be checked", "\"Probably\" can't be wrong. A number can. Track your numbers and you'll find out how good your gut really is."],
      ],
      terms: [["Overconfidence", "Being more certain than your results deserve"], ["Calibration", "How well your certainty matches how often you're right"], ["Hindsight bias", "Believing afterwards that you knew all along"], ["Confirmation bias", "Noticing only what agrees with you"], ["Illusion of control", "Thinking your actions change pure chance"], ["Base rate", "How often something happens in general"]],
      myths: [["People who trade more tend to earn more.", 0, "On average, costs and bad timing leave them behind."], ["If you say 80% and you're right 8 times in 10, you're well calibrated.", 1, "Your certainty matches your results."], ["Feeling sure is good evidence that you're right.", 0, "It's weak evidence. Checking is better."], ["Writing down your reasons before a trade helps you learn.", 1, "You can't rewrite them afterwards."]],
      facts: [bd("Build your calibration gap.", "Gap =", ["how sure you said", "−", "how often you were right"], ["×", "price"], "Zero is perfect. Above zero is overconfident."), slides.bell, pk("A friend says a share will \"probably\" rise. It falls. Were they wrong?", "You can't tell, because they gave no number", ["Yes, completely", "No, never", "Only if they own it"], "Vague words can't be scored.")],
      gens: [
        (r, l) => { const n = r.of([20, 25, 40, 50]), s = r.of([70, 80, 90]), a = Math.round((n * (s - r.int(5, 35))) / 100); return ask(r, l, `You said ${s}% sure on ${n} answers and got ${a} right. How big is your gap?`, s - (100 * a) / n, [s - a + 0.5, (100 * a) / n, 100 - s + 0.5], { post: "points", d: 0 }, `You were right ${pc((100 * a) / n, 0)} of the time. ${s} − ${nn((100 * a) / n, 0)} = ${nn(s - (100 * a) / n, 0)}.`, "pick"); },
        (r, l) => { const p = r.of([60, 70, 80, 90]), n = r.int(2, 4); return ask(r, l, `Your plan needs ${n} things to go right. You're ${p}% sure of each. What's the chance they all do?`, 100 * (p / 100) ** n, [p, 100 - n * (100 - p) + 0.5, p / n], PCT1, `${nn(p / 100)}^${n} = ${pc(100 * (p / 100) ** n, 1)}.`); },
        (r, l) => { const m0 = r.int(6, 12), c = r.int(1, 8) / 2; return ask(r, l, `The market makes ${m0}% a year. Your trading matches it before costs, and costs ${pc(c)}. After 10 years, how much less do you have from $10,000?`, compound(10000, m0, 10) - compound(10000, m0 - c, 10), [10000 * (c / 100) * 10, 10000 * (c / 100), compound(10000, c, 10) + 40], USD, `${m(compound(10000, m0, 10), 0)} against ${m(compound(10000, m0 - c, 10), 0)}.`, "pick"); },
      ],
    },
    {
      id: "mindset.herd", name: "Following the herd", line: "Everyone's buying. Should you?", real: "South Sea Company shares rose about eightfold in 1720 and lost most of it the same year.",
      teach: [
        ["Safe in a crowd", "If everyone's wrong, it feels fine", "Copying others kept our ancestors alive. In markets, it means buying when prices are highest, because that's when everyone is talking."],
        ["FOMO has a pattern", "Rise → stories → rush → top", "By the time a friend at a party tells you about it, most of the people who can buy already have."],
        ["Bubbles need a good story", "This time is different", "Railways, the internet and AI all really did change the world. Plenty of people who were right about that still lost money by paying too much."],
        ["Be early or be patient", "You don't have to play", "Skipping a boom costs you nothing but envy. Joining at the end can cost years."],
      ],
      terms: [["Herding", "Copying what everyone else is doing"], ["FOMO", "Fear of missing out on other people's gains"], ["Bubble", "Prices rising mostly because prices are rising"], ["Greater fool", "Buying only because someone may pay more later"], ["Contrarian", "Someone who bets against the crowd"], ["Social proof", "Trusting something because others do"]],
      myths: [["If a million people own it, it must be a good price.", 0, "Popularity and price are different questions."], ["You can be right about a technology and still lose money on its shares.", 1, "It depends on the price you pay."], ["Bubbles are obvious while they're happening.", 0, "They look like progress until they don't."], ["Doing the opposite of the crowd always works.", 0, "The crowd is right for long stretches."]],
      facts: [bd("Build a cool-off rule.", "Before buying hype:", ["wait", "48 hours", "and", "write why"], ["ask the group chat"], "If the reason is \"it's going up\", that's not one."), pk("Taxi drivers, cousins and ads all push the same coin. What does it suggest?", "Most buyers are already in", ["It's just starting", "It's risk-free", "Prices can't fall"], "Someone has to buy after you."), pk("What's the one question that separates investing from hoping for a greater fool?", "What will it pay me if nobody ever buys it from me?", ["Who else owns it?", "How fast did it rise?", "Is there an app?"], "Rent, profit or interest count. A hope doesn't.")],
      gens: [
        (r, l) => { const a = r.int(5, 60), u = r.int(3, 12), d = r.int(60, 92); return ask(r, l, `A share goes from ${m(a)} up ${u} times over, then falls ${d}%. Where does it end?`, a * u * (1 - d / 100), [a * u, a * (1 - d / 100), a * u - d], USD2, `${m(a * u)} × ${nn(1 - d / 100)} = ${m(a * u * (1 - d / 100))}.`); },
        (r, l) => { const p = r.int(5, 40) * 100, u = r.int(20, 80), d = r.int(20, 80); return ask(r, l, `You put ${m(p)} into a craze. It rises ${u}%, you hold on, then it falls ${d}%. What's left?`, p * (1 + u / 100) * (1 - d / 100), [p * (1 + (u - d) / 100), p, p * (1 - d / 100)], USD2, `${m(p)} × ${nn(1 + u / 100)} × ${nn(1 - d / 100)} = ${m(p * (1 + u / 100) * (1 - d / 100))}.`); },
        (r, l) => { const n = r.int(3, 9); return ask(r, l, `Each person tells 3 more about a hot tip. You're in round ${n}. How many people heard in that round?`, 3 ** n, [3 * n, 3 ** (n - 1), 2 ** n], N0, `3^${n} = ${nn(3 ** n)}. You're not early.`, "pick"); },
      ],
    },
    {
      id: "mindset.sunk", name: "Sunk costs", line: "Money that's gone shouldn't vote.",
      teach: [
        ["It's spent either way", "A bad film you paid for", "The ticket is gone whether you stay or leave. The only question is how to spend the next hour."],
        ["Averaging down in the dark", "Buying more to feel better", "Buying more of a falling share lowers your average price. It also makes a mistake bigger. Only do it if you'd buy it fresh today."],
        ["Projects have this too", "We've already spent so much", "Governments built Concorde long after the numbers stopped working. Past spending was the argument for more."],
        ["What else could it do?", "Opportunity cost", "Money stuck in a loser can't be in something better. The real cost is the other thing you didn't do."],
      ],
      terms: [["Sunk cost", "Money already spent that you can't get back"], ["Opportunity cost", "What you give up by choosing one thing over another"], ["Averaging down", "Buying more of something that has fallen"], ["Escalation of commitment", "Putting in more because you already put in a lot"], ["Exit rule", "A condition decided earlier for when to stop"], ["Fresh start test", "Asking if you'd begin this today"]],
      myths: [["You should finish a course you hate because you paid for it.", 0, "The fee is gone. Your time isn't."], ["Averaging down always lowers your risk.", 0, "It lowers your average price and raises what you can lose."], ["Opportunity cost is a real cost, even though no bill arrives.", 1, "Your money could have been elsewhere."], ["A good decision ignores what can't be recovered.", 1, "Only the future can still be changed."]],
      facts: [bd("Build the fair choice.", "Compare", ["future gain", "with", "future cost"], ["past spending"], "What's gone stays off the page."), pk("You've spent $8,000 fixing an old car worth $3,000. It needs $2,500 more. What matters now?", "Whether $2,500 buys you enough more driving", ["The $8,000", "Your pride", "What the first owner paid"], "The $8,000 is gone in both cases."), pk("A company has spent $90m of a $100m project that will earn $5m in total. Finish it?", "No, $10m more to earn $5m loses again", ["Yes, it's 90% done", "Yes, to save the $90m", "Only if nobody notices"], "Look only at what's ahead.")],
      gens: [
        (r, l) => { const s = r.int(20, 90) * 100, c = r.int(5, 40) * 100, v = r.int(5, 60) * 100; return ask(r, l, `You've spent ${m(s)}. Finishing costs ${m(c)} more and brings in ${m(v)}. What do you gain by finishing, from here on?`, v - c, [v - c - s, v, v + c], USD, `${m(v)} − ${m(c)} = ${m(v - c)}. The ${m(s)} is gone whichever you choose.`, "pick"); },
        (r, l) => { const a = r.int(2, 9) * 10, p = r.int(40, 100), q = r.int(10, 35), n = r.int(2, 9) * 10; return ask(r, l, `You own ${a} shares bought at ${m(p)}. You buy ${n} more at ${m(q)}. What's your average price now?`, (a * p + n * q) / (a + n), [(p + q) / 2 + (a === n ? 1.5 : 0), q, p], USD2, `${m(a * p + n * q)} ÷ ${a + n} = ${m((a * p + n * q) / (a + n))}. You now have ${m(a * p + n * q)} at stake, up from ${m(a * p)}.`); },
        (r, l) => { const v = r.int(10, 90) * 100, k = r.int(6, 12), y = r.int(3, 10); return ask(r, l, `You keep ${m(v)} in a dead share for ${y} years. An index grew ${k}% a year. What did waiting cost?`, compound(v, k, y) - v, [(v * k * y) / 100, compound(v, k, y), (v * k) / 100], USD, `${m(v)} would have become ${m(compound(v, k, y), 0)}. The gap is ${m(compound(v, k, y) - v, 0)}.`, "pick"); },
      ],
    },
    {
      id: "mindset.habits", name: "Habits that stick", line: "Make the good choice the lazy one.",
      teach: [
        ["Now shouts, later whispers", "$100 today or $120 next year?", "We pull rewards towards today. It's why saving is hard even when we know better."],
        ["Automatic beats willpower", "Move the money before you see it", "Set the transfer for payday. You can't spend what never arrives in your spending account."],
        ["Defaults are quietly powerful", "Opt out, not opt in", "When companies signed workers up for pensions automatically, far more of them saved. Set your own defaults."],
        ["Add some friction", "Wait a day, delete the saved card", "A 24-hour rule for anything above a set price kills most impulse buys without any willpower."],
      ],
      terms: [["Present bias", "Wanting rewards now more than larger ones later"], ["Default", "What happens if you do nothing"], ["Pay yourself first", "Saving on payday before spending anything"], ["Lifestyle creep", "Spending rising along with your income"], ["Mental accounting", "Treating the same money differently by where it came from"], ["Commitment device", "A rule you set now to control yourself later"]],
      myths: [["A bonus is different from salary, so it's fine to blow it.", 0, "Money is money. That's mental accounting."], ["Automatic saving works better than deciding each month.", 1, "It takes the decision away."], ["If your income doubles, your savings double by themselves.", 0, "Spending usually grows first."], ["Making something slightly harder to buy cuts impulse spending.", 1, "Most urges fade within a day."]],
      facts: [bd("Put payday in the right order.", "First", ["save", "then", "pay bills", "then", "spend the rest"], ["save what's left"], "What's left at the end is usually nothing."), slides.compound, pk("You get a 10% raise. Which move beats lifestyle creep?", "Send half of the raise to savings automatically", ["Upgrade everything a little", "Wait and see what's left", "Celebrate monthly"], "You still get a raise, and so does future you.")],
      gens: [
        (r, l) => { const d = r.int(2, 15); return ask(r, l, `A ${m(d)} treat every day. How much is that in a year?`, d * 365, [d * 30, d * 52, d * 250], USD, `${m(d)} × 365 = ${m(d * 365)}. Keep it if you love it. Just know the price.`); },
        (r, l) => { const s = r.int(20, 90) * 100, k = r.int(4, 15), h = r.of([25, 50, 75]); return ask(r, l, `You earn ${m(s)} a month and get a ${k}% raise. You save ${h}% of the raise. How much more do you save each month?`, (s * k * h) / 10000, [(s * k) / 100, (s * h) / 100, (s * k * h) / 100000], USD2, `${m(s)} × ${k}% = ${m((s * k) / 100)}. ${h}% of that is ${m((s * k * h) / 10000)}.`); },
        (r, l) => { const a = r.int(5, 30) * 10, k = r.int(5, 50), b = Math.round(a * (1 + k / 100)); return ask(r, l, `You can have ${m(a)} today or ${m(b)} in a year. What yearly return is waiting worth?`, (100 * (b - a)) / a, [b - a + 0.5, (100 * (b - a)) / b, 100 - k], PCT, `(${b} − ${a}) ÷ ${a} = ${pc((100 * (b - a)) / a, 0)}. ${(100 * (b - a)) / a > 12 ? "Few investments pay that." : "A decent saving rate."}`); },
        (r, l) => { const m0 = r.int(1, 8) * 50, y = r.int(5, 25); return ask(r, l, `You save ${m(m0)} on every payday, 12 times a year, with no interest. What do you have after ${y} years?`, m0 * 12 * y, [m0 * y, m0 * 12, m0 * 10 * y], USD, `${m(m0)} × 12 × ${y} = ${m(m0 * 12 * y)}. Growth would come on top.`); },
      ],
    },
  ],
};

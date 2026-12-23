import { PCT1, USD, USD2, X2, ask, bd, m, nn, pc, pk, type TrackDef } from "./kit";
const MM = { pre: "$", post: "million", d: 0 } as const, mm = (v: number) => `${m(v, 1)} million`;

export const accounts: TrackDef = {
  id: "accounts", name: "Company accounts", line: "Find the truth in the numbers.", hue: "lime", icon: "accounts",
  skills: [
    {
      id: "accounts.income", name: "Income statement", line: "From sales down to profit.",
      teach: [
        ["Read it top to bottom", "Sales → costs → profit", "Start with everything customers paid. Each line takes something away, until what's left belongs to the owners."],
        ["Three profits, not one", "Gross, operating, net", "Gross takes off the cost of making things. Operating also takes off running the place. Net takes off interest and tax too."],
        ["Sales aren't cash", "Counted when earned, not when paid", "A sale is booked when the product is delivered, even if the customer pays in 90 days. That gap is where many tricks live."],
        ["Look past the one-offs", "Sold a building? That's not a business", "A company can post a great year by selling an office. Ask what it earned from doing its actual job."],
      ],
      terms: [["Revenue", "Everything customers were charged for the period"], ["Cost of goods sold", "What it cost to make or buy what was sold"], ["Gross profit", "Sales minus the cost of making what was sold"], ["Operating profit", "What the business earns before interest and tax"], ["Net profit", "What's left for owners after every cost"], ["Depreciation", "Spreading the cost of a big purchase over its life"]],
      myths: [["Revenue and profit are the same thing.", 0, "Revenue is the top line. Profit is what survives the costs."], ["A company can report a profit and still run out of cash.", 1, "Customers may not have paid yet."], ["Depreciation is money leaving the bank this year.", 0, "The cash left when the machine was bought."], ["Selling a building can make one year's profit look unusually good.", 1, "It won't happen again next year."]],
      facts: [bd("Build operating profit.", "Operating profit =", ["Gross profit", "−", "Running costs"], ["+", "Tax"], "Interest and tax come later."), pk("Two companies each make $10 million net profit. One made it selling a factory. Which profit is better?", "The one from normal business", ["The factory one", "They're equal", "Neither counts"], "You can only sell a factory once."), pk("A shop sells a $900 sofa on credit in March and gets paid in June. When does the sale count?", "March", ["June", "Half and half", "When the sofa wears out"], "It's counted when it's delivered.")],
      gens: [
        (r, l) => { const s = r.int(20, 900), c = Math.round((s * r.int(30, 80)) / 100); return ask(r, l, `Sales are ${mm(s)} and making the goods cost ${mm(c)}. What's gross profit?`, s - c, [s + c, c, s - c / 2], MM, `${s} − ${c} = ${s - c}.`, "pick"); },
        (r, l) => { const g = r.int(80, 500), o = r.int(20, 75); return ask(r, l, `Gross profit is ${mm(g)} and running costs are ${mm(o)}. What's operating profit?`, g - o, [g + o, g, o], MM, `${g} − ${o} = ${g - o}.`, "pick"); },
        (r, l) => { const o = r.int(60, 400), i = r.int(5, 50), t = r.of([20, 25, 30]), a = (o - i) * (1 - t / 100); return ask(r, l, `Operating profit is ${mm(o)}, interest is ${mm(i)} and tax is ${t}%. What's net profit?`, a, [o * (1 - t / 100), o - i, o - i - t], { ...MM, d: 1 }, `(${o} − ${i}) × ${nn(1 - t / 100)} = ${nn(a, 1)}.`, "pick"); },
        (r, l) => { const p = r.int(2, 60) * 10000, y = r.of([4, 5, 8, 10]); return ask(r, l, `A ${m(p)} machine lasts ${y} years. How much depreciation is counted each year, spread evenly?`, p / y, [p, p / (y + 1), p * 0.2 + (y === 5 ? 1000 : 0)], USD, `${m(p)} ÷ ${y} = ${m(p / y)}.`); },
      ],
    },
    {
      id: "accounts.balance", name: "Balance sheet", line: "What it owns and what it owes.",
      teach: [
        ["Always balances", "Assets = debts + owners' share", "Everything a company has was paid for by lenders or by owners. Both sides match, every time, by definition."],
        ["Current means within a year", "Soon vs later", "Current assets should turn into cash within a year. Current debts must be paid within one. Compare the two first."],
        ["Goodwill is air with a price", "Paid $100m for a $60m company", "The extra $40 million is recorded as goodwill. If the deal turns out badly, it gets written off in one painful line."],
        ["A photo, not a film", "One day's position", "It shows a single date. Companies can tidy up just before the photo, so look at several in a row."],
      ],
      terms: [["Asset", "Something a company owns that has value"], ["Liability", "Something a company owes"], ["Equity", "What's left for owners after debts"], ["Working capital", "Current assets minus current debts"], ["Goodwill", "Extra paid when buying another company"], ["Inventory", "Goods waiting to be sold"]],
      myths: [["A balance sheet shows a whole year of activity.", 0, "It's one day. The income statement covers the year."], ["If assets rise and debts don't, equity rises.", 1, "Both sides have to match."], ["Goodwill can be sold for its value in an emergency.", 0, "It isn't a thing you can sell."], ["A company with more current debts than current assets may struggle to pay bills.", 1, "It depends on how fast cash comes in, but it's a warning."]],
      facts: [bd("Build the owners' share.", "Equity =", ["Assets", "−", "Liabilities"], ["×", "Revenue"], "If it's below zero, the company owes more than it has."), pk("A company borrows $5 million and keeps it in the bank. What happens?", "Assets and debts both rise by $5 million", ["Equity rises", "Profit rises", "Only debts rise"], "Borrowing isn't earning."), pk("Inventory has doubled while sales stayed flat. What's the worry?", "Goods aren't selling", ["Sales will double", "Nothing", "Debts will fall"], "Old stock often ends up sold at a loss.")],
      gens: [
        (r, l) => { const a = r.int(100, 900), d = r.int(20, a - 20); return ask(r, l, `Assets are ${mm(a)} and debts are ${mm(d)}. What's equity?`, a - d, [a + d, d, a], MM, `${a} − ${d} = ${a - d}.`, "pick"); },
        (r, l) => { const a = r.int(40, 300), d = r.int(30, 200); return ask(r, l, `Current assets are ${mm(a)} and current debts are ${mm(d)}. What's the current ratio?`, a / d, [d / a, a - d, (a + d) / d], X2, `${a} ÷ ${d} = ${nn(a / d)}. ${a < d ? "Below 1 deserves a closer look." : "Above 1 means bills are covered on paper."}`, "pick"); },
        (r, l) => { const d = r.int(20, 500), e = r.int(50, 400); return ask(r, l, `Debt is ${mm(d)} and equity is ${mm(e)}. What's debt to equity?`, d / e, [e / d, d / (d + e), d - e], X2, `${d} ÷ ${e} = ${nn(d / e)}.`, "pick"); },
        (r, l) => { const p = r.int(80, 900), f = r.int(20, p - 10); return ask(r, l, `One company buys another for ${mm(p)}. Its net assets are worth ${mm(f)}. How much goodwill is recorded?`, p - f, [p, f, p + f], MM, `${p} − ${f} = ${p - f}.`, "pick"); },
      ],
    },
    {
      id: "accounts.cash", name: "Cash flow", line: "The hardest number to fake.",
      teach: [
        ["Three taps", "Operating, investing, financing", "Cash comes from running the business, from buying and selling big things, and from lenders or investors. Good companies live off the first tap."],
        ["Free cash flow", "Operating cash − equipment", "What's left after keeping the lights on and the machines working. It can pay owners, clear debt or fund growth."],
        ["Profit without cash", "Net profit up, operating cash down", "One year can be timing. Several years in a row often means the profit isn't real."],
        ["Growth eats cash", "Stock and unpaid bills come first", "A fast-growing company pays for goods before customers pay it. It can be booming and broke in the same month."],
      ],
      terms: [["Operating cash flow", "Cash made by running the business"], ["Capital expenditure", "Cash spent on buildings and equipment"], ["Free cash flow", "Operating cash left after equipment spending"], ["Accounts receivable", "Money customers still owe"], ["Accounts payable", "Money owed to suppliers"], ["Cash conversion", "How much profit turns into real cash"]],
      myths: [["Rising profit always means rising cash.", 0, "Unpaid sales count as profit before any cash arrives."], ["Taking a loan increases cash.", 1, "It shows up under financing, not operating."], ["Free cash flow can be negative in a healthy growing company.", 1, "It may be building something. Check that it stops one day."], ["Cash flow is easier to fake than profit.", 0, "Cash has to match the bank. Profit depends on judgement calls."]],
      facts: [bd("Build free cash flow.", "Free cash flow =", ["Operating cash", "−", "Equipment spending"], ["+", "Goodwill"], "It's the money owners can really use."), pk("Profit is $50 million a year for four years. Operating cash is about zero each year. What should you do?", "Be suspicious and find out why", ["Celebrate the profit", "Ignore cash", "Assume a typo"], "Four years is not a timing quirk."), pk("Customers take 90 days to pay. Suppliers want paying in 30. What does the company need?", "Cash to cover the gap", ["Nothing", "Fewer customers", "A higher share price"], "That gap is why growing firms borrow.")],
      gens: [
        (r, l) => { const o = r.int(50, 600), c = r.int(10, 45); return ask(r, l, `Operating cash flow is ${mm(o)} and equipment spending is ${mm(c)}. What's free cash flow?`, o - c, [o + c, o, c], MM, `${o} − ${c} = ${o - c}.`, "pick"); },
        (r, l) => { const p = r.int(40, 400), k = r.int(30, 140), o = Math.round((p * k) / 100); return ask(r, l, `Net profit is ${mm(p)} and operating cash flow is ${mm(o)}. How much of the profit turned into cash?`, (100 * o) / p, [(100 * p) / o, o - p + 0.5, 100 - (100 * o) / p], PCT1, `${o} ÷ ${p} = ${pc((100 * o) / p, 1)}.`); },
        (r, l) => { const s = r.int(100, 900), d = r.int(10, 100); return ask(r, l, `Sales are ${mm(s)} a year and customers owe ${mm(d)}. How many days do they take to pay?`, (365 * d) / s, [(365 * s) / d / 100, d, (30 * d) / s], { post: "days", d: 0 }, `${d} ÷ ${s} × 365 = ${nn((365 * d) / s, 0)} days.`, "pick"); },
      ],
    },
    {
      id: "accounts.margins", name: "Margins", line: "How much of each sale it keeps.",
      teach: [
        ["Cents from every dollar", "Margin = profit ÷ sales", "Dollars of profit tell you the size. Margins tell you how good the business is at keeping what it earns."],
        ["Compare like with like", "Supermarket 3%, software 25%", "A thin margin is normal for a grocer that sells its stock every two weeks. Compare a company with its own rivals and its own past."],
        ["Fixed costs cut both ways", "Sales +10% → profit +30%", "If most costs don't change with sales, small changes in sales make large changes in profit. In both directions."],
        ["Pricing power", "Raise prices, keep customers", "Margins that hold up when costs rise are a sign that customers don't want to leave."],
      ],
      terms: [["Gross margin", "Share of sales left after making the product"], ["Operating margin", "Share of sales left after running the business"], ["Net margin", "Share of sales left after every cost"], ["Fixed cost", "A cost that stays the same however much you sell"], ["Variable cost", "A cost that rises with each sale"], ["Operating leverage", "How strongly profit reacts to a change in sales"]],
      myths: [["A 3% net margin always means a bad company.", 0, "Some great shops live on 3% and huge volume."], ["If costs are mostly fixed, a small fall in sales can wipe out profit.", 1, "The rent doesn't shrink when customers do."], ["Margins should be compared with rivals in the same business.", 1, "A software company and a grocer aren't playing the same game."], ["Growing sales always grow margins.", 0, "Not if the extra sales came from big discounts."]],
      facts: [bd("Build net margin.", "Net margin =", ["Net profit", "÷", "Sales", "×", "100"], ["+", "Equity"], "It answers: of each dollar, how much is kept?"), pk("Costs rise 8% for everyone. Company A raises prices 8% and keeps its customers. What does it have?", "Pricing power", ["High fixed costs", "Too much stock", "A tax problem"], "People don't want to switch."), pk("Which costs are mostly fixed for a cinema?", "Rent and screens", ["Popcorn", "Paper cups", "Card fees"], "An empty show costs nearly as much as a full one.")],
      gens: [
        (r, l) => { const s = r.int(50, 900), k = r.int(3, 40), p = Math.round((s * k) / 100); return ask(r, l, `Sales are ${mm(s)} and net profit is ${mm(p)}. What's the net margin?`, (100 * p) / s, [p, (10 * p) / s, 100 - (100 * p) / s], PCT1, `${p} ÷ ${s} = ${pc((100 * p) / s, 1)}.`); },
        (r, l) => { const p = r.int(10, 200), c = Math.round((p * r.int(30, 85)) / 100); return ask(r, l, `A product sells for ${m(p)} and costs ${m(c)} to make. What's the gross margin?`, (100 * (p - c)) / p, [(100 * c) / p, (100 * (p - c)) / c, p - c + 0.5], PCT1, `(${p} − ${c}) ÷ ${p} = ${pc((100 * (p - c)) / p, 1)}. Dividing by cost instead gives the markup, which is larger.`); },
        (r, l) => { const p = r.int(8, 60), v = Math.round(p * r.int(30, 70) / 100), f = r.int(5, 60) * 1000; return ask(r, l, `You sell mugs for ${m(p)}. Each costs ${m(v)} to make, and rent is ${m(f)}. How many must you sell to break even?`, Math.ceil(f / (p - v)), [Math.ceil(f / p), Math.ceil(f / v), Math.ceil(f / (p - v)) * 2], { post: "mugs", d: 0 }, `${m(f)} ÷ (${m(p)} − ${m(v)}) = ${nn(f / (p - v), 1)}, so ${nn(Math.ceil(f / (p - v)))} mugs.`, "pick"); },
      ],
    },
    {
      id: "accounts.returns", name: "Returns on capital", line: "How well it uses its money.",
      teach: [
        ["Profit per dollar put in", "ROE = net profit ÷ equity", "Two shops earn $1 million. One needed $5 million to do it, the other $50 million. The first is the better machine."],
        ["Debt flatters ROE", "Less equity, higher ratio", "Borrow to shrink the owners' share and ROE jumps, with no improvement in the business. Check how much debt is behind it."],
        ["ROCE sees through it", "Operating profit ÷ (equity + debt)", "Return on capital employed counts all the money used, whoever supplied it. It's harder to dress up."],
        ["Three levers", "Margin × turnover × leverage", "ROE comes from keeping more per sale, selling more per dollar of assets, or borrowing more. Only two of those are skill."],
      ],
      terms: [["Return on equity", "Profit earned on the owners' money"], ["Return on capital employed", "Operating profit earned on all the money used"], ["Asset turnover", "Sales made for each dollar of assets"], ["Interest cover", "How many times profit covers the interest bill"], ["Leverage", "Using borrowed money to do more"], ["Cost of capital", "What a company pays for the money it uses"]],
      myths: [["A high ROE always means a great business.", 0, "Heavy debt can produce the same number."], ["If a company earns less than its cost of capital, growing makes owners poorer.", 1, "Each new dollar earns less than it costs."], ["ROCE counts borrowed money too.", 1, "That's what makes it harder to flatter."], ["Buying back shares can raise ROE without raising profit.", 1, "It shrinks the equity below the line."]],
      facts: [bd("Build ROE from its three parts.", "ROE =", ["Net margin", "×", "Asset turnover", "×", "Leverage"], ["÷", "Volume"], "It's called the DuPont formula."), pk("Interest cover drops from 8 to 1.3 times. What does it mean?", "Profit barely covers the interest", ["Debt has been repaid", "Sales are rising fast", "Tax went up"], "One bad year and it can't pay."), pk("Company A: ROE 25%, no debt. Company B: ROE 25%, heavy debt. Which is more impressive?", "Company A", ["Company B", "They're the same", "Neither"], "A did it without borrowing.")],
      gens: [
        (r, l) => { const e = r.int(50, 800), k = r.int(4, 40), p = Math.round((e * k) / 100); return ask(r, l, `Net profit is ${mm(p)} and equity is ${mm(e)}. What's the return on equity?`, (100 * p) / e, [p, (100 * e) / p / 10, (50 * p) / e], PCT1, `${p} ÷ ${e} = ${pc((100 * p) / e, 1)}.`); },
        (r, l) => { const e = r.int(50, 500), d = r.int(20, 400), o = Math.round(((e + d) * r.int(5, 35)) / 100); return ask(r, l, `Operating profit is ${mm(o)}, equity is ${mm(e)} and debt is ${mm(d)}. What's ROCE?`, (100 * o) / (e + d), [(100 * o) / e, (100 * o) / d, (100 * o) / (e + d) / 2], PCT1, `${o} ÷ (${e} + ${d}) = ${pc((100 * o) / (e + d), 1)}.`); },
        (r, l) => { const a = r.int(3, 20), t = r.int(5, 25) / 10, v = r.int(10, 40) / 10; return ask(r, l, `Net margin is ${a}%, asset turnover is ${nn(t)} and leverage is ${nn(v)}. What's ROE?`, a * t * v, [a + t + v, a * t, a * v + 0.4], PCT1, `${a}% × ${nn(t)} × ${nn(v)} = ${pc(a * t * v, 1)}.`); },
        (r, l) => { const i = r.int(5, 60), o = Math.round((i * r.int(11, 90)) / 10); return ask(r, l, `Operating profit is ${mm(o)} and the interest bill is ${mm(i)}. How many times is it covered?`, o / i, [i / o, o - i, (o - i) / i], { post: "x", d: 1 }, `${o} ÷ ${i} = ${nn(o / i, 1)}.`, "pick"); },
      ],
    },
    {
      id: "accounts.flags", name: "Red flags", line: "How cooked books smell.", real: "In January 2009, the founder of Satyam admitted that about ₹5,000 crore of its cash didn't exist.",
      teach: [
        ["Customers who never pay", "Receivables growing faster than sales", "If sales rise 10% and unpaid bills rise 60%, some of those sales may not be real."],
        ["Changing the rules mid-game", "New auditor, new method, new story", "Switching how sales are counted or swapping auditors twice in three years isn't proof. It's a reason to read the notes."],
        ["Deals with friends", "Related party transactions", "When a company sells to a firm owned by its boss, the price can be whatever they like. The notes have to list these."],
        ["Too smooth to be true", "+12%, +12%, +12%, +12%", "Real businesses have bad quarters. Numbers that never wobble deserve more questions, not fewer."],
      ],
      terms: [["Auditor", "An outside firm that checks the accounts"], ["Qualified opinion", "An auditor saying something isn't right"], ["Related party", "Someone with close ties to the people in charge"], ["Channel stuffing", "Pushing extra goods onto shops to lift sales"], ["Contingent liability", "A debt that might land, like a lawsuit"], ["Restatement", "Correcting accounts that were wrong"]],
      myths: [["Clean audited accounts can't contain fraud.", 0, "Enron, Wirecard and Satyam all had auditors."], ["Receivables growing much faster than sales is a warning.", 1, "Sales may be booked that nobody is paying for."], ["Profit that never varies is always a good sign.", 0, "Real life is bumpy. Perfect lines can be drawn."], ["The notes at the back can matter more than the front page.", 1, "That's where the awkward things have to go."]],
      facts: [bd("Build a quick lie detector.", "Warning when", ["receivables growth", ">", "sales growth"], ["<", "goodwill"], "Check it over several years."), pk("A company says it has $1 billion in cash and borrows at 12%. What's odd?", "Why borrow so dearly with so much cash?", ["Nothing", "It should borrow more", "Cash is a debt"], "Maybe the cash isn't there."), pk("In the last week of the quarter, a maker ships shops twice what they normally order. What is it?", "Channel stuffing", ["Good planning", "A stock split", "Depreciation"], "Next quarter's sales were just used up.")],
      gens: [
        (r, l) => { const s = r.int(3, 25), v = s + r.int(5, 70); return ask(r, l, `Sales grew ${s}% and unpaid customer bills grew ${v}%. How many points faster did the bills grow?`, v - s, [v + s, v, v / s], { post: "points", d: 0 }, `${v} − ${s} = ${v - s}. ${v - s > 20 ? "That's a gap worth explaining." : "Worth watching."}`, "pick"); },
        (r, l) => { const p = r.int(50, 400), c = r.int(-40, 40); return ask(r, l, `Net profit is ${mm(p)} and operating cash flow is ${mm(c)}. How much profit hasn't shown up as cash?`, p - c, [p + c + (c === 0 ? 5 : 0), c, p], MM, `${p} − ${nn(c)} = ${p - c}.`, "pick"); },
        (r, l) => { const a = r.int(100, 600), f = r.int(20, 90); return ask(r, l, `A company claims ${mm(a)} in cash. Investigators find ${f}% of it is missing. How much is really there?`, a * (1 - f / 100), [(a * f) / 100, a - f, a], { ...MM, d: 1 }, `${a} × ${nn(1 - f / 100)} = ${nn(a * (1 - f / 100), 1)}.`, "pick"); },
        (r, l) => { const e = r.int(20, 90) / 10, k = r.int(15, 70); return ask(r, l, `Reported earnings are ${m(e)} a share, but ${k}% came from selling land. What did the real business earn?`, e * (1 - k / 100), [(e * k) / 100, e, e * (1 + k / 100)], USD2, `${m(e)} × ${nn(1 - k / 100)} = ${m(e * (1 - k / 100))}.`); },
      ],
    },
  ],
};

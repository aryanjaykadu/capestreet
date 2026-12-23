import { PCT1, USD, USD2, X1, ask, bd, m, nn, pc, pk, type TrackDef } from "./kit";
const MM = { pre: "$", post: "million", d: 1 } as const, MO = { post: "months", d: 1 } as const, mm = (v: number) => `${m(v, 2)} million`;

export const startups: TrackDef = {
  id: "startups", name: "Startups and funding", line: "Equity, burn and who owns what.", hue: "teal", icon: "startups",
  skills: [
    {
      id: "startups.unit", name: "Unit economics", line: "Do you make money on one customer?",
      teach: [
        ["Start with one customer", "What they bring − what they cost", "If you lose money on one, a million of them is a million times worse. Fix the single sale before you grow."],
        ["CAC: the price of a customer", "Marketing ÷ new customers", "Count ads, salaries and discounts. Free users who came from friends don't make the paid ones cheaper."],
        ["LTV: what they're worth", "Monthly profit × months they stay", "Use profit, not sales. And be honest about how long people stay, because that's where most plans dream."],
        ["The ratio investors ask for", "LTV ÷ CAC ≥ 3", "Three is a rule of thumb. Below one, every new customer digs the hole deeper."],
      ],
      terms: [["CAC", "What it costs to win one customer"], ["LTV", "The profit one customer brings before leaving"], ["Payback period", "Months until a customer repays what they cost to win"], ["Contribution margin", "What's left of a sale after its own costs"], ["Cohort", "Customers who joined in the same month"], ["Organic growth", "Customers who come without paid ads"]],
      myths: [["If you lose money on every sale, you can make it up in volume.", 0, "More sales means more losses."], ["LTV should be worked out from profit, not revenue.", 1, "Revenue ignores what it costs to serve them."], ["A short payback period means you need less outside money.", 1, "Customers fund the next customers."], ["CAC only includes the money spent on ads.", 0, "Sales salaries, tools and discounts count too."]],
      facts: [bd("Build customer lifetime value.", "LTV =", ["Monthly profit per customer", "×", "Months they stay"], ["÷", "Shares"], "Double how long people stay and you double it."), pk("CAC is $90 and LTV is $60. You have $1 million for ads. What do you do?", "Stop and fix the product or price", ["Spend it all", "Spend it faster", "Hire more salespeople"], "Each customer loses $30."), pk("Which change helps LTV most honestly?", "People staying twice as long", ["Renaming revenue as profit", "A bigger logo", "More free users"], "Staying is the lever that compounds.")],
      gens: [
        (r, l) => { const n = r.int(20, 400), c = r.int(8, 120); return ask(r, l, `You spend ${m(n * c)} and win ${n} customers. What's the CAC?`, c, [n / c, c * 2, c + 10], USD, `${m(n * c)} ÷ ${n} = ${m(c)}.`); },
        (r, l) => { const p = r.int(8, 60), k = r.int(30, 85), t = r.int(5, 40); return ask(r, l, `A customer pays ${m(p)} a month, you keep ${k}% as profit, and they stay ${t} months. What's the LTV?`, (p * k * t) / 100, [p * t, (p * k) / 100, (p * k * t) / 1000], USD2, `${m(p)} × ${k}% × ${t} = ${m((p * k * t) / 100)}.`); },
        (r, l) => { const c = r.int(20, 200), v = r.int(30, 900); return ask(r, l, `LTV is ${m(v)} and CAC is ${m(c)}. What's the ratio?`, v / c, [c / v, v - c, (v - c) / c + 0.15], X1, `${v} ÷ ${c} = ${nn(v / c, 1)}. ${v / c >= 3 ? "Healthy." : v / c < 1 ? "Losing money on each one." : "It works, with little room for error."}`, "pick"); },
        (r, l) => { const c = r.int(30, 300), p = r.int(4, 40); return ask(r, l, `It costs ${m(c)} to win a customer who brings ${m(p)} profit a month. How long until they've paid you back?`, c / p, [p / c, c / p / 2, c - p], MO, `${m(c)} ÷ ${m(p)} = ${nn(c / p, 1)} months.`, "pick"); },
      ],
    },
    {
      id: "startups.runway", name: "Burn and runway", line: "How long until the money's gone.",
      teach: [
        ["Two kinds of burn", "Gross: everything out. Net: out − in", "Gross burn is what you spend each month. Net burn takes off what customers paid you. Runway uses net."],
        ["Runway is your clock", "Cash ÷ net burn = months", "Twelve months sounds long. Raising money takes about six, so you really have half that to show progress."],
        ["Default alive or dead?", "Will you reach profit before zero?", "If growth and costs carry on as they are, do you become profitable before the cash ends? Knowing early gives you choices."],
        ["Cutting early is kinder", "One deep cut beats three small ones", "Slow cuts drain trust and cash together. Most founders who made it say they waited too long."],
      ],
      terms: [["Gross burn", "All the cash spent in a month"], ["Net burn", "Cash spent minus cash earned in a month"], ["Runway", "Months until the money runs out"], ["Bootstrapping", "Growing on customers' money, without investors"], ["Bridge round", "A small raise to reach the next one"], ["Default alive", "On course to reach profit before cash runs out"]],
      myths: [["Runway is cash divided by net burn.", 1, "Months left, if nothing changes."], ["You should start raising money when a month of cash is left.", 0, "Investors take months and can smell a deadline."], ["A company making sales can't run out of cash.", 0, "If it spends more than it earns, it's on a clock."], ["Bootstrapped companies keep more of their ownership.", 1, "They didn't sell shares to grow."]],
      facts: [bd("Build runway.", "Runway =", ["Cash in the bank", "÷", "Net burn"], ["×", "Valuation"], "Work it out every month."), pk("Two years of cash, and you plan to hire 20 people tomorrow. What happens to runway?", "It gets shorter", ["It stays the same", "It gets longer", "It doubles"], "Burn goes up on day one."), pk("You have 5 months left and need money. What's your position?", "Weak, because investors can wait", ["Strong", "The same as with 18 months", "It doesn't matter"], "Time is bargaining power.")],
      gens: [
        (r, l) => { const b = r.int(4, 60) * 5, n = r.int(4, 30); return ask(r, l, `You have ${m(b * n * 1000)} and lose ${m(b * 1000)} a month. How many months of runway?`, n, [n * 12, n / 2, n + 6], { post: "months", d: 0 }, `${m(b * n * 1000)} ÷ ${m(b * 1000)} = ${n}.`, "pick"); },
        (r, l) => { const o = r.int(50, 400), i = r.int(5, 45); return ask(r, l, `You spend ${m(o * 1000)} a month and customers pay you ${m(i * 1000)}. What's net burn?`, (o - i) * 1000, [o * 1000, (o + i) * 1000, i * 1000], USD, `${m(o * 1000)} − ${m(i * 1000)} = ${m((o - i) * 1000)}.`); },
        (r, l) => { const c = r.int(6, 40) * 100000, b = r.int(5, 20) * 10000, k = r.of([20, 25, 40, 50]); return ask(r, l, `You have ${m(c)} and burn ${m(b)} a month. You cut the burn by ${k}%. What's the new runway?`, c / (b * (1 - k / 100)), [c / b, c / (b * (1 + k / 100)), (c / b) * (k / 100)], MO, `${m(c)} ÷ ${m(b * (1 - k / 100))} = ${nn(c / (b * (1 - k / 100)), 1)} months, up from ${nn(c / b, 1)}.`, "pick"); },
      ],
    },
    {
      id: "startups.value", name: "Valuation", line: "Pre-money, post-money and the trick between.",
      teach: [
        ["Before and after", "Post = pre + new money", "A $8 million company that takes $2 million is worth $10 million the moment the money lands."],
        ["What the investor owns", "Investment ÷ post-money", "$2 million into $10 million post is 20%. Divide by the pre-money and you'll promise 25% by mistake."],
        ["A story with a number on it", "No profit to multiply", "Young companies are priced on what others paid for similar ones, the team, and how badly investors want in."],
        ["Higher isn't always better", "A price you have to grow into", "Raise at a dizzy price and the next round may be lower. A down round costs shares, pride and staff."],
      ],
      terms: [["Pre-money valuation", "What the company is worth before the new money"], ["Post-money valuation", "The value after the new money is added"], ["Down round", "Raising money at a lower price than last time"], ["Angel investor", "A person investing their own money early"], ["Venture capital", "Funds that buy parts of young companies"], ["Unicorn", "A private company valued above a billion dollars"]],
      myths: [["Post-money is pre-money plus the investment.", 1, "The cash is now part of the company."], ["If you raise $1 million at $4 million pre-money, the investor owns 25%.", 0, "It's 1 ÷ 5 = 20%."], ["A billion-dollar valuation means a billion dollars in the bank.", 0, "It's the last price times all the shares."], ["The highest valuation is always the best deal.", 0, "Terms and the next round matter too."]],
      facts: [bd("Build the investor's share.", "Investor owns", ["Investment", "÷", "Post-money"], ["Pre-money", "×"], "Always post, never pre."), pk("Offer A: $2m at $8m pre. Offer B: $2m at $8m post. Which leaves you owning more?", "Offer A", ["Offer B", "They're the same", "You can't tell"], "A gives up 20%. B gives up 25%."), pk("Last round valued you at $50m. This one is $30m. What is it called?", "A down round", ["A bridge", "An exit", "A split"], "Early investors may be protected. You may not.")],
      gens: [
        (r, l) => { const p = r.int(4, 60), i = r.int(1, 15); return ask(r, l, `Pre-money is ${mm(p)} and ${mm(i)} comes in. What's post-money?`, p + i, [p - i, p * i, p], MM, `${p} + ${i} = ${p + i}.`, "pick"); },
        (r, l) => { const p = r.int(4, 60), i = r.int(1, 15); return ask(r, l, `An investor puts ${mm(i)} into a company at ${mm(p)} pre-money. What share do they get?`, (100 * i) / (p + i), [(100 * i) / p, 100 - (100 * i) / (p + i), i], PCT1, `${i} ÷ (${p} + ${i}) = ${pc((100 * i) / (p + i), 1)}.`); },
        (r, l) => { const i = r.int(1, 12), s = r.of([5, 8, 10, 12.5, 15, 20, 25]); return ask(r, l, `Someone offers ${mm(i)} for ${nn(s)}% of your company. What post-money value does that imply?`, (100 * i) / s, [(100 * i) / s - i, i * s, (100 * i) / s + i], MM, `${i} ÷ ${nn(s)}% = ${nn((100 * i) / s, 1)}.`, "pick"); },
        (r, l) => { const x = r.int(5, 60) / 10, k = r.int(3, 20); return ask(r, l, `Similar companies are valued at ${k} times yearly sales. Yours sells ${mm(x)}. What does that suggest?`, x * k, [x + k, x * k * 2, k / x], MM, `${nn(x)} × ${k} = ${nn(x * k, 1)}.`, "pick"); },
      ],
    },
    {
      id: "startups.dilute", name: "Dilution", line: "Your slice of a growing pie.",
      teach: [
        ["New shares shrink every slice", "Your shares stay, the total grows", "Nobody takes your shares. The company makes new ones, so the same number is a smaller part of the whole."],
        ["Rounds multiply", "80% × 80% × 85% = 54%", "Each round leaves you a fraction of what you had. Multiply the fractions, don't add up the percents."],
        ["Smaller slice, bigger pie", "50% of $2m < 20% of $50m", "Dilution is only bad if the pie doesn't grow. Compare what your slice is worth, not just its size."],
        ["Vesting keeps it fair", "4 years, with a 1-year cliff", "Founders and staff earn their shares over time. Leave in month eight with a one-year cliff and you get none."],
      ],
      terms: [["Dilution", "Owning a smaller share because new shares were made"], ["Cap table", "The list of who owns what"], ["Option pool", "Shares set aside for employees"], ["Vesting cliff", "The first date any of your shares become yours"], ["Pro rata right", "The right to invest again and keep your share"], ["Convertible note", "A loan that turns into shares later"]],
      myths: [["Dilution takes shares out of your account.", 0, "You have the same number. There are just more in total."], ["Two rounds of 20% leave a founder with 60% of what they had.", 0, "80% × 80% = 64%."], ["An option pool usually comes out of the founders' part.", 1, "Investors often ask for it before they come in."], ["A one-year cliff means nothing is yours until month 12.", 1, "Then a quarter arrives at once."]],
      facts: [bd("Build your share after a round.", "New share =", ["Old share", "×", "(1 − Investor's share)"], ["+", "Runway"], "Do it once for each round."), pk("You own 40%. A round sells 25% of the company. What do you own now?", "30%", ["15%", "40%", "25%"], "40% × 75% = 30%."), pk("Your slice drops from 50% to 35%, and the company goes from $4m to $20m. How did you do?", "Much better off", ["Worse off", "The same", "You lost 15%"], "$2 million became $7 million.")],
      gens: [
        (r, l) => { const a = r.int(4, 18) * 5, s = r.of([10, 15, 20, 25]); return ask(r, l, `You own ${a}%. A new round sells ${s}% of the company. What do you own after?`, (a * (100 - s)) / 100, [a - s, a, (a * s) / 100], PCT1, `${a}% × ${nn(1 - s / 100)} = ${pc((a * (100 - s)) / 100, 1)}.`); },
        (r, l) => { const s = [r.of([10, 15, 20]), r.of([10, 15, 20, 25]), r.of([8, 10, 12])], k = s.reduce((x, y) => x * (1 - y / 100), 100); return ask(r, l, `A founder starts with 100%. Three rounds sell ${s[0]}%, ${s[1]}% and ${s[2]}%. What's left?`, k, [100 - s[0] - s[1] - s[2], 100 - s[2], k * 0.8], PCT1, `${nn(1 - s[0] / 100)} × ${nn(1 - s[1] / 100)} × ${nn(1 - s[2] / 100)} = ${pc(k, 1)}.`); },
        (r, l) => { const n = r.int(2, 48) * 1000, t = r.of([6, 9, 12, 18, 24, 30, 36]); return ask(r, l, `You're given ${nn(n)} shares over 4 years with a 1-year cliff. You leave after ${t} months. How many do you keep?`, t < 12 ? 0 : (n * t) / 48, [t < 12 ? (n * t) / 48 : 0, n, (n * t) / 96 + 1], { post: "shares", d: 0 }, t < 12 ? "You left before the cliff, so none." : `${nn(n)} × ${t} ÷ 48 = ${nn((n * t) / 48)}.`, "pick"); },
      ],
    },
    {
      id: "startups.terms", name: "Term sheets", line: "The small print that decides who gets paid.",
      teach: [
        ["Who gets paid first", "1x preference = money back first", "If the company sells for less than hoped, investors often take back what they put in before anyone else gets a cent."],
        ["Better of two", "Take the money back or take the share", "Most investors choose whichever pays more. In a great sale, the share wins and the preference doesn't matter."],
        ["Participating means twice", "Money back and a share too", "With participation, investors take their money first and then share what's left. Founders usually try to refuse it."],
        ["Control isn't ownership", "Board seats and vetoes", "You can own 60% and still need permission to sell, hire a chief executive or raise more. Read the rights, not just the percent."],
      ],
      terms: [["Term sheet", "A short summary of an investment deal"], ["Liquidation preference", "The right to be paid back before others in a sale"], ["Participating preferred", "Getting money back and then a share as well"], ["Anti-dilution", "Protection for investors if a later price is lower"], ["Board seat", "A vote on the company's biggest decisions"], ["Exit", "When owners turn shares into money"]],
      myths: [["Owning 20% of a company means getting 20% of any sale.", 0, "Preferences are paid first."], ["In a very large sale, a 1x preference usually changes nothing.", 1, "The plain share is worth more, so investors take that."], ["A founder with 60% can always do what they want.", 0, "Investors can hold vetoes in the contract."], ["Participating preferred is good news for founders.", 0, "Investors get paid twice."]],
      facts: [bd("Put a small sale in order.", "Paid first:", ["lenders", "then", "preferred investors", "then", "founders and staff"], ["customers"], "In a small sale, the last group may get nothing."), pk("An investor put in $5m for 25% with a 1x preference. The company sells for $8m. What do they take?", "$5 million", ["$2 million", "$8 million", "$1.25 million"], "25% of $8m is $2m, so they take their $5m back instead."), pk("Same investor, but the sale is $100m. What do they take?", "$25 million", ["$5 million", "$30 million", "$100 million"], "The 25% share now beats the $5m.")],
      gens: [
        (r, l) => { const i = r.int(2, 12), s = r.of([10, 20, 25]), x = r.int(3, 120), a = Math.min(x, Math.max(i, (x * s) / 100)); return ask(r, l, `An investor put in ${mm(i)} for ${s}%, with a 1x preference. The company sells for ${mm(x)}. They take whichever is more. How much?`, a, [Math.min(i, (x * s) / 100) + 0.3, i + (x * s) / 100, x - a + 0.7], MM, `The larger of ${mm(i)} and ${s}% of ${mm(x)} (${mm((x * s) / 100)}) is ${mm(a)}.`, "pick"); },
        (r, l) => { const i = r.int(2, 10), s = r.of([10, 20, 25]), x = i + r.int(5, 60), a = x - Math.max(i, (x * s) / 100); return ask(r, l, `Investors put in ${mm(i)} for ${s}%, with a 1x preference. The sale is ${mm(x)}. What's left for everyone else?`, a, [(x * (100 - s)) / 100 + (Math.abs((x * (100 - s)) / 100 - a) < 0.2 ? 2.5 : 0), x, Math.max(i, (x * s) / 100) + 0.4], MM, `${mm(x)} − ${mm(Math.max(i, (x * s) / 100))} = ${mm(a)}.`, "pick"); },
        (r, l) => { const i = r.int(2, 12), s = r.of([10, 20, 25, 40]); return ask(r, l, `An investor put in ${mm(i)} for ${s}%. Above what sale price does the share beat getting their money back?`, (100 * i) / s, [i, i * s, (100 * i) / s / 2], MM, `${i} ÷ ${s}% = ${nn((100 * i) / s, 1)}.`, "pick"); },
      ],
    },
    {
      id: "startups.growth", name: "Growth and churn", line: "A bucket with a hole in it.",
      teach: [
        ["Recurring money", "MRR × 12 = ARR", "Subscriptions repeat, so investors love them. One-off sales don't belong in the number, however nice they look."],
        ["Churn is the hole", "5% a month ≈ 46% a year", "Losing 5% each month sounds small. After a year, almost half your customers are gone."],
        ["Compounding works for you too", "7% a week ≈ 33 times a year", "Small steady growth beats a noisy launch. The number that matters is the one you can repeat."],
        ["Vanity numbers", "Downloads, sign-ups, page views", "They only go up, so they always look good. Ask how many people came back this week and how many paid."],
      ],
      terms: [["MRR", "Subscription money that repeats every month"], ["ARR", "A year's worth of repeating subscription money"], ["Churn", "The share of customers who leave in a period"], ["Retention", "The share of customers who stay"], ["Net revenue retention", "Money from last year's customers, counting upgrades and losses"], ["Vanity metric", "A number that looks good and changes nothing"]],
      myths: [["5% monthly churn means losing 60% of customers in a year.", 0, "0.95^12 = 54% stay, so 46% leave."], ["Net revenue retention above 100% means old customers grew.", 1, "Upgrades were larger than losses."], ["Total sign-ups is the best sign of health.", 0, "It never goes down, even when everyone has left."], ["Halving churn doubles how long customers stay.", 1, "Average stay is about 1 ÷ churn."]],
      facts: [bd("Build how long customers stay.", "Average months =", ["1", "÷", "Monthly churn"], ["×", "ARR"], "At 4% churn, it's 25 months."), pk("You add 100 customers a month and lose 100. What's happening?", "You're paying to stand still", ["Healthy growth", "Zero churn", "Runway is growing"], "Fix the hole before you pour faster."), pk("Which number would you show a skeptical investor?", "People still paying after 6 months", ["App downloads", "Followers", "Total sign-ups"], "It's hard to fake and it's what counts.")],
      gens: [
        (r, l) => { const n = r.int(50, 900), p = r.int(5, 60); return ask(r, l, `${n} subscribers pay ${m(p)} a month. What's the yearly run rate?`, n * p * 12, [n * p, n * p * 10, (n * p) / 12], USD, `${n} × ${m(p)} × 12 = ${m(n * p * 12)}.`); },
        (r, l) => { const c = r.of([2, 3, 4, 5, 8, 10]); return ask(r, l, `${c}% of customers leave each month. What share is left after a year?`, 100 * (1 - c / 100) ** 12, [100 - c * 12 + (c > 8 ? 25 : 0), 100 - c, 100 * (1 - (1 - c / 100) ** 12)], PCT1, `${nn(1 - c / 100)}^12 = ${pc(100 * (1 - c / 100) ** 12, 1)}.`, "pick"); },
        (r, l) => { const c = r.of([2, 2.5, 4, 5, 8, 10, 12.5]); return ask(r, l, `Monthly churn is ${nn(c)}%. How long does the average customer stay?`, 100 / c, [c, 12 / c, 100 - c], MO, `1 ÷ ${nn(c / 100, 3)} = ${nn(100 / c, 1)} months.`, "pick"); },
        (r, l) => { const a = r.int(2, 60) * 100, b = Math.round(a * (1 + r.int(3, 40) / 100)); return ask(r, l, `You had ${nn(a)} customers last month and ${nn(b)} now. What's the monthly growth?`, (100 * (b - a)) / a, [b - a, (100 * (b - a)) / b + 0.3, (1200 * (b - a)) / a], PCT1, `(${nn(b)} − ${nn(a)}) ÷ ${nn(a)} = ${pc((100 * (b - a)) / a, 1)}.`); },
      ],
    },
  ],
};

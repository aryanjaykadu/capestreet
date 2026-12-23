import { N0, PCT1, PCT2, USD, USD2, ask, bd, m, nn, pc, pk, type TrackDef } from "./kit";

export const crypto: TrackDef = {
  id: "crypto", name: "Crypto and blockchain", line: "How it works under the hype.", hue: "violet", icon: "crypto",
  skills: [
    {
      id: "crypto.chain", name: "Blocks and hashes", line: "Why old records can't be quietly changed.", real: "Bitcoin aims for one new block about every ten minutes, whatever the number of miners.",
      teach: [
        ["A shared list", "Everyone keeps a copy", "A blockchain is a list of payments kept by thousands of computers at once. To cheat, you'd have to convince most of them."],
        ["A fingerprint for data", "Change one letter, change it all", "A hash turns any data into a short code. The smallest edit gives a completely different code, so tampering shows."],
        ["Each block holds the last one's hash", "Block 3 → Block 2 → Block 1", "Edit an old block and its hash changes, which breaks the next block, and the next. You'd have to redo everything after it."],
        ["Proof of work", "Guess until it starts with zeros", "Miners try number after number until the block's hash starts with enough zeros. It's hard to find and takes one step to check."],
      ],
      terms: [["Block", "A bundle of transactions added together"], ["Hash", "A short code made from data that changes if the data does"], ["Nonce", "The number miners change to get a new hash"], ["Proof of work", "Showing you spent computing power to add a block"], ["Proof of stake", "Locking up coins for the right to add blocks"], ["51% attack", "One group controlling enough power to rewrite recent history"]],
      myths: [["Changing one letter in a block changes its whole hash.", 1, "That's what makes edits easy to spot."], ["A hash can be run backwards to get the original data.", 0, "It only works one way. All you can do is guess and check."], ["Bitcoin is run by a company.", 0, "It's open software run by many separate people."], ["Checking a proof of work is much easier than finding it.", 1, "Finding takes huge numbers of guesses. Checking takes one."]],
      facts: [bd("Build what goes into a block's hash.", "Hash of", ["Transactions", "+", "Previous hash", "+", "Nonce"], ["÷", "Share price"], "Change any of the three and the hash changes."), pk("Someone edits a payment in block 50 of a 90-block chain. Which blocks no longer fit?", "Block 50 and every one after it", ["Only block 50", "Every one before it", "None of them"], "Each block carries the hash of the one before."), pk("What does proof of stake use in place of electricity?", "Coins locked up as a deposit", ["Faster internet", "Votes from users", "Gold"], "Cheat and you can lose the deposit.")],
      gens: [
        (r, l) => { const n = r.int(1, 24); return ask(r, l, `A block arrives about every 10 minutes. How many is that in ${n} ${n === 1 ? "hour" : "hours"}?`, n * 6, [n * 10, n * 60, n * 6 + 10], N0, `60 ÷ 10 = 6 an hour. × ${n} = ${n * 6}.`); },
        (r, l) => { const z = r.int(1, 5); return ask(r, l, `Each character of a hash is one of 16. On average, how many guesses until one starts with ${z} ${z === 1 ? "zero" : "zeros"}?`, 16 ** z, [16 * z, 10 ** z, 2 ** z], N0, `16${z > 1 ? `^${z}` : ""} = ${nn(16 ** z)}. Every extra zero makes it 16 times harder.`, "pick"); },
        (r, l) => { const c = r.int(1, 8); return ask(r, l, `A shop waits for ${c + 1} confirmations. At 10 minutes a block, about how long is that?`, (c + 1) * 10, [(c + 1) * 6, c + 1, (c + 1) * 60], { post: "minutes", d: 0 }, `${c + 1} × 10 = ${(c + 1) * 10} minutes.`, "pick"); },
      ],
    },
    {
      id: "crypto.keys", name: "Keys and wallets", line: "Who really owns the coins.", real: "Researchers think a few million bitcoin are gone for good, mostly because of lost keys.",
      teach: [
        ["Two keys", "Public: share it. Private: never", "Your address is like an email address. The private key is what lets someone send the coins, so whoever has it owns them."],
        ["Twelve words", "The recovery phrase is the wallet", "Those words rebuild your keys on any device. A thief who sees them needs nothing else. No real support team will ever ask for them."],
        ["Not your keys", "On an exchange, you hold a promise", "Coins on an exchange are in the exchange's wallet. If it fails or freezes, you're waiting in line with everyone else."],
        ["No undo button", "Sent is sent", "There's no bank to reverse a payment. Send to the wrong address and it's gone, so test with a small amount first."],
      ],
      terms: [["Private key", "The secret that lets you spend your coins"], ["Public address", "Where other people send you coins"], ["Seed phrase", "Words that can rebuild your whole wallet"], ["Cold wallet", "Keys kept on something that never goes online"], ["Custodian", "A company that holds your coins for you"], ["Multisig", "A wallet that needs more than one key to spend"]],
      myths: [["The coins are stored inside your wallet app.", 0, "The coins are on the chain. The wallet holds the keys."], ["If you lose your seed phrase and your device, support can reset it.", 0, "Nobody can. That's the deal with holding your own keys."], ["It's safe to share your public address.", 1, "People can send to it and look at it, not spend from it."], ["A crypto payment to the wrong address can be cancelled.", 0, "There's nobody to reverse it."]],
      facts: [bd("Put the wallet steps in order.", "First", ["write down the seed phrase", "then", "send a small test", "then", "send the rest"], ["share the private key"], "A test costs a small fee and can save everything."), pk("A helpful admin in a chat asks for your 12 words to fix a stuck payment. Who is it?", "A thief", ["Real support", "Another user testing", "The exchange"], "Nobody honest ever needs those words."), pk("An exchange you use stops withdrawals. What do you actually hold?", "A claim against a company", ["Coins on the chain in your name", "Insured cash", "Shares in the exchange"], "The exchange has the keys.")],
      gens: [
        (r, l) => { const a = r.int(2, 5), b = a + r.int(1, 4); return ask(r, l, `A shared wallet has ${b} keys and needs ${a} to spend. How many keys can be lost before the money is stuck?`, b - a, [b - a + 1, a, b], N0, `${b} − ${a} = ${b - a}. Lose one more and nobody can spend.`, "pick"); },
        (r, l) => { const p = r.int(200, 900) * 100, k = r.int(1, 40) / 100; return ask(r, l, `You own ${nn(k)} bitcoin and the price is ${m(p)}. What's it worth?`, p * k, [p / k / 1000, p * k * 10, p * (k + 0.05)], USD, `${nn(k)} × ${m(p)} = ${m(p * k)}.`); },
        (r, l) => { const a = r.int(5, 60) * 100, f = r.int(5, 60) / 10; return ask(r, l, `You send ${m(a)} in two parts, a small test and then the rest. Each costs a ${m(f)} fee. What do the fees come to as a share of the total?`, (200 * f) / a, [(100 * f) / a, f, (20 * f) / a], PCT2, `2 × ${m(f)} ÷ ${m(a)} = ${pc((200 * f) / a)}. Cheap insurance.`); },
      ],
    },
    {
      id: "crypto.supply", name: "Bitcoin's supply", line: "21 million, and why it slows down.", real: "The April 2024 halving cut the reward for each block to 3.125 bitcoin.",
      teach: [
        ["A fixed schedule", "Never more than 21 million", "The software decides how many new coins appear, and when. No government or company can print extra."],
        ["The halving", "Every 210,000 blocks, about 4 years", "The reward for adding a block is cut in half. It began at 50 and has halved four times."],
        ["Scarce isn't the same as valuable", "Supply is half the story", "A fixed supply only lifts the price if people want it. Plenty of rare things are worth nothing."],
        ["Everyone knows the date", "Is it already in the price?", "Halvings are public years ahead. Past ones were followed by rises and then deep falls, and four examples can't prove a rule."],
      ],
      terms: [["Halving", "The moment the reward for new blocks is cut in half"], ["Block reward", "New coins paid to whoever adds a block"], ["Satoshi", "One hundred-millionth of a bitcoin"], ["Supply cap", "The most coins that can ever exist"], ["Miner fee", "What users pay to get into a block"], ["Hash rate", "How much computing power is guarding the network"]],
      myths: [["There will never be more than 21 million bitcoin.", 1, "It's written into the rules everyone's software checks."], ["You have to buy a whole bitcoin.", 0, "It splits into 100 million parts."], ["A fixed supply guarantees a rising price.", 0, "Demand can fall too, and has, by more than 70% several times."], ["The block reward was 50 bitcoin at the start.", 1, "It has been halved four times since."]],
      facts: [bd("Build today's reward from the first one.", "3.125 =", ["50", "÷", "2", "÷", "2", "÷", "2", "÷", "2"], ["×"], "Four halvings."), pk("What pays miners once new coins run out?", "Transaction fees", ["The government", "Interest", "Nothing, it stops"], "Fees are meant to take over bit by bit."), pk("Bitcoin has halved four times and the price rose after each. What does that prove?", "Not much, four is a tiny sample", ["It always rises", "It will rise next time", "Halvings cause crashes"], "Other things were happening in those years too.")],
      gens: [
        (r, l) => { const k = r.int(1, 5); return ask(r, l, `The reward began at 50 bitcoin. What is it after ${k} ${k === 1 ? "halving" : "halvings"}?`, 50 / 2 ** k, [50 / (k + 1) + 0.4, 50 - k * 10 + 1, 100 / 2 ** k], { d: 4 }, `50 ÷ 2${k > 1 ? `^${k}` : ""} = ${nn(50 / 2 ** k, 4)}.`, "pick"); },
        (r, l) => { const k = r.int(1, 30); return ask(r, l, `At 3.125 bitcoin a block and 144 blocks a day, how many new coins appear in ${k} ${k === 1 ? "day" : "days"}?`, 450 * k, [144 * k, 900 * k, 3.125 * k], N0, `3.125 × 144 = 450 a day. × ${k} = ${nn(450 * k)}.`); },
        (r, l) => { const p = r.int(300, 1200) * 100, d = r.of([10, 20, 25, 50, 100]); return ask(r, l, `Bitcoin costs ${m(p)}. How many satoshis does ${m(d)} buy? One bitcoin is 100 million satoshis.`, (d / p) * 1e8, [(d / p) * 1e6, p / d, (d / p) * 1e9], N0, `${m(d)} ÷ ${m(p)} × 100,000,000 = ${nn((d / p) * 1e8, 0)}.`, "pick"); },
        (r, l) => { const a = r.int(30, 69) * 1000, f = r.int(55, 80); return ask(r, l, `Bitcoin falls ${f}% from ${m(a)}. Where does it land?`, a * (1 - f / 100), [a * (f / 100), a - f * 100, a * (1 - f / 200)], USD, `${m(a)} × ${nn(1 - f / 100)} = ${m(a * (1 - f / 100))}. Falls this size have happened more than once.`); },
      ],
    },
    {
      id: "crypto.stable", name: "Stablecoins", line: "A dollar that isn't quite a dollar.", real: "In May 2022, the TerraUSD stablecoin lost its peg and fell to almost nothing within days.",
      teach: [
        ["Built to stay at $1", "One coin = one dollar", "A stablecoin tries to hold a steady price so people can move money on a blockchain without the wild swings."],
        ["What's behind it?", "Reserves: cash and short government bonds", "The safest kind keeps a real dollar, or something very close, for every coin. Always ask who checks."],
        ["Losing the peg", "$1.00 → $0.90 → panic", "If people doubt they'll get a dollar back, they rush to sell. The rush itself pushes the price down."],
        ["The ones with nothing behind them", "A formula can't pay you", "Algorithmic coins try to hold $1 by printing a partner coin. When trust goes, both fall together. TerraUSD wiped out tens of billions."],
      ],
      terms: [["Stablecoin", "A coin designed to stay at one steady price"], ["Peg", "The price a coin is meant to hold"], ["Reserves", "What an issuer holds to back its coins"], ["Depeg", "When a coin drifts away from its target price"], ["Redemption", "Swapping the coin back for real money"], ["Algorithmic stablecoin", "One held up by a formula rather than cash"]],
      myths: [["Every stablecoin has a real dollar behind it.", 0, "Some do, some hold riskier things, and some hold nothing."], ["A stablecoin can fall below $1.", 1, "It has happened to well-known ones, some for hours and some for good."], ["Earning 20% on a stablecoin is as safe as a bank.", 0, "The interest has to come from someone taking a risk. That someone is you."], ["A run can break a coin that was fine the day before.", 1, "Fear makes people sell at once, just like at a bank."]],
      facts: [bd("Build how well a coin is backed.", "Backing =", ["Reserves", "÷", "Coins issued"], ["×", "Hash rate"], "Below 100% means not everyone can be paid."), pk("A coin offers 19% interest with no clear source. What's the sensible reading?", "The risk is hidden, not missing", ["It's a safe bargain", "The dollar is rising", "Banks are being greedy"], "TerraUSD's savings scheme paid about that much."), pk("A stablecoin trades at $0.97. What are sellers saying?", "They doubt they'll get a full dollar", ["The dollar fell 3%", "It pays 3% interest", "Nothing, it's rounding"], "They'd rather take 97 cents now.")],
      gens: [
        (r, l) => { const c = r.int(10, 90), k = r.int(70, 104); return ask(r, l, `An issuer has ${c} billion coins out and ${nn((c * k) / 100)} billion dollars in reserve. What share is backed?`, k, [100, 100 - k + 3, k / 2], { post: "%", d: 0 }, `${nn((c * k) / 100)} ÷ ${c} = ${k}%.`); },
        (r, l) => { const n = r.int(2, 90) * 100, p = r.int(80, 99) / 100; return ask(r, l, `You hold ${nn(n)} coins that should be $1 each. They trade at ${m(p)}. How much have you lost?`, n * (1 - p), [n * p, (1 - p) * 100, n * (1 - p) * 10], USD2, `${nn(n)} × (${m(1)} − ${m(p)}) = ${m(n * (1 - p))}.`); },
        (r, l) => { const a = r.int(5, 60) * 1000, b = r.int(10, 60); return ask(r, l, `A coin has ${nn(a)} million in reserve. ${b}% of it can be sold today. How much can it pay out today?`, (a * b) / 100, [a, a - b, (a * (100 - b)) / 100 + 1], { post: "million", d: 0 }, `${nn(a)} × ${b}% = ${nn((a * b) / 100)} million. If more people ask, there's a problem.`, "pick"); },
      ],
    },
    {
      id: "crypto.defi", name: "Fees and DeFi", line: "Banking by software, risks included.",
      teach: [
        ["You pay to use the road", "Gas: a fee for every action", "Each step on a network like Ethereum costs a fee, whatever the size of your payment. When it's busy, the fee jumps."],
        ["Code in place of a clerk", "Smart contracts run by themselves", "A smart contract follows its rules exactly, mistakes included. A bug can be drained in minutes and no one can press stop."],
        ["Borrowing against coins", "Lock $150 to borrow $100", "Most DeFi loans need you to lock up more than you borrow. If your coins fall too far, they're sold automatically."],
        ["Yield comes from somewhere", "If you can't see it, it's you", "Rewards can be real fees, or just new tokens being printed. When the printing slows, so does the yield."],
      ],
      terms: [["Gas fee", "What you pay the network to run your action"], ["Smart contract", "A program on a blockchain that runs by itself"], ["Collateral", "What you lock up to borrow"], ["Liquidation", "Your locked coins being sold because they fell too far"], ["Liquidity pool", "Money people lock up so others can trade"], ["Rug pull", "Makers of a project taking the money and leaving"]],
      myths: [["A $20 payment and a $20,000 one can cost the same gas.", 1, "You pay for the work done, not the amount."], ["A smart contract can't be hacked, because it's code.", 0, "Code has bugs, and people hunt for them."], ["A yield paid in a brand new token is as good as cash.", 0, "It's worth what someone will pay when you try to sell."], ["If your collateral falls too far, it can be sold without asking you.", 1, "The contract does it by itself."]],
      facts: [bd("Build how safe a loan is.", "Loan to value =", ["Borrowed", "÷", "Collateral value"], ["+", "Gas fee"], "The closer to the limit, the smaller the drop that ends it."), pk("The fee is $6. Which payment is it silly for?", "$15", ["$3,000", "$900", "$20,000"], "$6 on $15 is 40%."), pk("A new coin's makers hold 90% of the money in its trading pool, unlocked. What's the danger?", "They can take it and leave", ["None, it shows they care", "The coin becomes stable", "Fees go to zero"], "That's a rug pull waiting to happen.")],
      gens: [
        (r, l) => { const g = r.int(2, 24) / 2, a = r.int(2, 60) * 10; return ask(r, l, `You swap ${m(a)} and the gas fee is ${m(g)}. What percent goes on the fee?`, (100 * g) / a, [g, (10 * g) / a, (100 * g) / (a + g) + 1.5], PCT1, `${m(g)} ÷ ${m(a)} = ${pc((100 * g) / a, 1)}.`); },
        (r, l) => { const c = r.int(12, 60) * 100, b = Math.round((c * r.int(40, 65)) / 1000) * 10; return ask(r, l, `You lock ${m(c)} of coins and borrow ${m(b)}. What's the loan to value?`, (100 * b) / c, [(100 * c) / b, 100 - (100 * b) / c, (50 * b) / c], PCT1, `${m(b)} ÷ ${m(c)} = ${pc((100 * b) / c, 1)}.`); },
        (r, l) => { const c = r.int(12, 60) * 100, t = r.of([40, 45, 50, 60]), lim = r.of([75, 80]), b = (c * t) / 100, fall = 100 * (1 - t / lim); return ask(r, l, `You lock ${m(c)} and borrow ${m(b)}. You're sold out if the loan reaches ${lim}% of your collateral. How far can the coins fall first?`, fall, [lim - t, 100 - t, 100 - lim], PCT1, `${m(b)} ÷ ${lim}% = ${m((b * 100) / lim)}. That's ${pc(fall, 1)} below ${m(c)}.`); },
        (r, l) => { const p = r.int(5, 50) * 100, y = r.int(5, 60); return ask(r, l, `A pool pays ${y}% a year on ${m(p)}, in its own token. The token falls 80%. What's a year's reward really worth?`, (p * y) / 500, [(p * y) / 100, (p * y) / 125 + 1, p * 0.2], USD, `${m((p * y) / 100)} in tokens, × 20% left = ${m((p * y) / 500)}.`); },
      ],
    },
    {
      id: "crypto.tokens", name: "Reading a token", line: "The numbers behind a coin's price.", real: "Anyone can make a new token in minutes, and thousands appear every day.",
      teach: [
        ["Price means nothing alone", "$0.001 isn't cheap", "Multiply price by the number of coins. A coin at a tenth of a cent with a trillion coins is a billion-dollar bet."],
        ["Coins that haven't arrived", "Fully diluted value", "Many projects have only released a small part. Fully diluted value counts them all, and the rest will be sold to someone."],
        ["Unlock days", "Insiders get to sell", "Founders and early investors often wait a year or more. When their coins unlock, supply can jump in one morning."],
        ["What is it for?", "Fees, votes, or just hope", "Ask why anyone needs the coin. If the only use is selling it to someone else for more, the last person loses."],
      ],
      terms: [["Market cap", "Price times the coins in circulation"], ["Fully diluted value", "Price times every coin that will ever exist"], ["Circulating supply", "Coins that can be traded today"], ["Token unlock", "Locked coins becoming free to sell"], ["Vesting", "Getting your coins a bit at a time"], ["Wash trading", "Trading with yourself to look busy"]],
      myths: [["A coin at $0.0001 has more room to grow than one at $100.", 0, "Price per coin tells you nothing without the supply."], ["Big unlocks add to the supply people can sell.", 1, "More sellers, same buyers."], ["High trading volume can be faked.", 1, "Wash trading is easy where nobody checks."], ["If a celebrity promotes a coin, they've checked it.", 0, "Most were paid. Some were fined for not saying so."]],
      facts: [bd("Build a coin's market cap.", "Market cap =", ["Price", "×", "Coins in circulation"], ["÷", "Gas fee"], "It's the same idea as a company's."), pk("Coin A costs $2 with 10 million coins. Coin B costs $0.01 with 50 billion. Which is the bigger bet by market cap?", "Coin B", ["Coin A", "They're equal", "You can't tell"], "$20 million against $500 million."), pk("Only 10% of a token's supply is trading. What should you ask first?", "When does the rest unlock?", ["What colour is the logo?", "Who has the most followers?", "Is the price under $1?"], "Ninety percent of the supply is still to come.")],
      gens: [
        (r, l) => { const p = r.int(1, 90) / 100, c = r.int(2, 90) * 10; return ask(r, l, `A coin costs ${m(p)} and ${c} million are trading. What's the market cap?`, p * c, [c / p, p * c * 10, c], { pre: "$", post: "million", d: 1 }, `${m(p)} × ${c} million = ${m(p * c)} million.`, "pick"); },
        (r, l) => { const c = r.int(5, 60), t = c * r.of([2, 4, 5, 10]); return ask(r, l, `${c} million coins are trading and ${t} million will exist one day. What share is out?`, (100 * c) / t, [100 - (100 * c) / t, (10 * c) / t, 100 / c], PCT1, `${c} ÷ ${t} = ${pc((100 * c) / t, 1)}.`); },
        (r, l) => { const p = r.int(2, 60) / 10, c = r.int(5, 40), k = r.of([2, 4, 5, 8]); return ask(r, l, `A token at ${m(p)} has a market cap of ${m(p * c)} million, but ${k} times as many coins will exist one day. What's the fully diluted value?`, p * c * k, [p * c, (p * c) / k, p * k], { pre: "$", post: "million", d: 1 }, `${m(p * c)} million × ${k} = ${m(p * c * k)} million.`, "pick"); },
        (r, l) => { const c = r.int(20, 90), u = r.int(5, 40); return ask(r, l, `${c} million coins trade today. ${u} million unlock tomorrow. By how much does the supply grow?`, (100 * u) / c, [u, (100 * u) / (c + u), (100 * c) / u], PCT1, `${u} ÷ ${c} = ${pc((100 * u) / c, 1)}.`); },
      ],
    },
  ],
};

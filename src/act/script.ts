/** What the on-device coach listens for. Every beat is one question with the ideas a good answer contains. */
export interface Check { /** Short name for the idea. */ name: string; re: RegExp; w: number; /** What the character says when it's missing. */ poke: string; }
export interface Slip { re: RegExp; fix: string; /** Skip the slip when this also matches. */ unless?: RegExp; }
export interface Beat {
  ask: string; topic: string; /** Skills to practise, best first. */ drill: string[];
  need: number; checks: Check[]; slips?: Slip[];
  /** For questions with one right number: digits the question itself mentions, so others count as an answer. */
  given?: string[]; numeric?: boolean;
  why: string; win: string; nail: string;
}
export interface Script {
  /** [question, easier follow-up] for each round. */
  rounds: [Beat, Beat?][];
  jargon?: RegExp; conflicts?: { a: RegExp; b: RegExp; fix: string }[];
  weak: string[]; wrong: string[]; dodge: string[]; idk: string;
  end: [good: string, mid: string, bad: string]; headline: [good: string, mid: string, bad: string];
}

const MONEY = /revenue|sales|earn(s|ed|ing|ings)?\b|profit|margin|cash flow|customers?|subscri|sells?\b|makes? money|fees?\b|orders/i;
const METRIC = /\bp\s?\/?\s?e\b|price.to.(earnings|sales|book)|times (its |their |this year'?s |next year'?s |forward )?(earnings|sales|profits?|cash flow|revenue)|multiple|ev\s?\/\s?ebitda|cash flow yield|\bdcf\b|undervalued|earnings per share|\d+x\b/i;

export const SCRIPTS: Record<string, Script> = {
  pitch: {
    rounds: [
      [{
        ask: "", topic: "A real thesis", drill: ["stocks.pe", "stocks.dcf"], need: 2,
        checks: [
          { name: "how it makes money", re: MONEY, w: 1, poke: "I still don't know how this thing makes money." },
          { name: "what the market is missing", re: /market (still )?(expects?|thinks?|assumes?|is missing|missed|misses|underestimates?|prices?|treats?|hasn'?t)|mispric|priced in|underestimat|consensus|expect(s|ed|ations?)|overlook|investors (think|assume|worry|treat|ignore)|analysts/i, w: 1, poke: "You skipped the part I asked about. Why is the market wrong?" },
          { name: "what it costs", re: METRIC, w: 1, poke: "You told me it's good. You didn't tell me what it costs." },
        ],
        slips: [
          { re: /(down|dropped|fell|fallen|crashed|dipped|tanked)\b.{0,50}(cheap|bargain|bounce|has to|must|on sale|discount)|buy the dip/i, fix: "A falling price says nothing about value. Something down 40% can fall another 40%. Compare the price with earnings or cash flow." },
          { re: /guarantee|can'?t lose|risk.?free|no risk|only go(es)? up|definitely going up|sure thing/i, fix: "No stock is guaranteed. A pitch that can't be wrong tells me you haven't looked for the risk." },
          { re: /everyone('?s| is)? (buying|talking|knows|loves)|trending|tiktok|reddit|influencer|my (friend|uncle|cousin|brother)/i, fix: "Popularity isn't a thesis. By the time everyone is buying, the price already knows." },
          { re: /only (costs? )?\$\d+ (a|per) share|low share price|shares? (is|are) only \$/i, fix: "A low share price isn't a low valuation. What counts is price against profit." },
        ],
        why: "A thesis has three parts: how the business earns, what the market expects, and why the market is wrong.", win: "Hm. That's an actual thesis. I hate it when that happens.", nail: "Building a thesis, not just a compliment",
      }, {
        ask: "Small steps. How does this company make money, and is that growing?", topic: "How a business earns", drill: ["stocks.statements"], need: 1.8,
        checks: [
          { name: "where revenue comes from", re: /sell(s|ing)?\b|subscri|\bads?\b|advert|fees?\b|charg(es|ing)|customers|revenue|licen|orders/i, w: 1, poke: "Someone hands them money. Who, and for what?" },
          { name: "how fast it's growing", re: /gr(ow|ew|owth|own)|increas|rising|rose|\bup \d|\d+ ?%|expand|shrink|declin/i, w: 1, poke: "Is it growing? By how much?" },
        ],
        why: "Start with who pays, what they pay for, and whether more of them pay every year.", win: "There we go. A business, with customers. Beautiful.", nail: "Explaining how a business earns",
      }],
      [{
        ask: "So what am I paying for it, and compared with what?", topic: "Valuation", drill: ["stocks.pe", "stocks.dcf"], need: 2,
        checks: [
          { name: "a valuation measure", re: METRIC, w: 1.1, poke: "Give me a multiple. Price against something." },
          { name: "a comparison", re: /peers?|competitors?|rivals?|histor|average|industry|sector|similar compan|compared (to|with)|versus|\bvs\b|than (its|the|other)|its own|the market('s)?/i, w: 0.9, poke: "Compared with what? Twelve could be cheap or a robbery." },
          { name: "an actual number", re: /\d/, w: 0.4, poke: "Numbers. I like numbers." },
        ],
        slips: [
          { re: /(price|share|stock)( price)? is (only |just )?\$\d+(?!.*(earn|profit|p\s?\/?\s?e))/i, fix: "The share price alone tells me nothing. Divide it by earnings per share and compare that with similar companies." },
          { re: /(doesn'?t|don'?t|does not) matter|price is irrelevant|any price/i, fix: "The price always matters. A great company at a silly price is a bad investment." },
        ],
        why: "Say the multiple, then say what similar companies trade at.", win: "A multiple and a comparison. My heart grew half a size.", nail: "Putting a price in context",
      }, {
        ask: "Say it earns $4 a share and trades at $60. What's the P/E, and what does that number mean?", topic: "Reading a P/E", drill: ["stocks.pe", "stocks.dcf"], need: 1.9, numeric: true, given: ["4", "60"],
        checks: [
          { name: "the right P/E of 15", re: /\b15\b|fifteen/i, w: 1.3, poke: "Sixty divided by four. Take your time." },
          { name: "what it means", re: /pay(ing)?\b|years?\b|(every|each|per|one) (dollar|\$)|of (profit|earnings)|\$1 of/i, w: 0.8, poke: "Fine, but what does the number mean?" },
        ],
        why: "60 ÷ 4 = 15. You pay $15 for every $1 of yearly profit.", win: "Fifteen. Correct, and you know what it means.", nail: "Working out a P/E",
      }],
      [{
        ask: "What would prove you wrong? And don't say nothing.", topic: "Knowing the risks", drill: ["stocks.statements", "stocks.beta"], need: 1.9,
        checks: [
          { name: "a named risk", re: /competit|regulat|\bdebt|slow(s|ed|er|ing|down)?\b|margins?|churn|recession|interest rates?|demand|costs?\b|supply|lawsuit|rivals?|cop(y|ies)|(customers?|users?|clients?|people) .{0,20}(leav|cancel|switch|quit)|renewals?/i, w: 1, poke: "Name one thing that could hurt it. One." },
          { name: "a trigger you'd watch for", re: /(if|when|once|unless)\b.{0,90}(drop|fall|fell|below|miss|slow|shrink|los|declin|under|worse|cancel|less than|leav|cut)/i, w: 1, poke: "What number would you see on a bad day?" },
          { name: "what you'd do then", re: /\bsell\b|exit|cut (it|the|my)|get out|walk away|change my mind|admit|i'?d be wrong|thesis is (wrong|dead|broken)/i, w: 0.5, poke: "And then you'd do what?" },
        ],
        slips: [{ re: /^\W*(nothing|no way|impossible)|nothing (would|could|can|will)|can'?t be wrong|never (be )?wrong/i, fix: "Every thesis can be wrong. Name the number that would make you sell before you buy." }],
        why: "Pick a risk, a number to watch, and what you'd do when it breaks.", win: "You've thought about losing. That's most of the job.", nail: "Naming what would prove you wrong",
      }, {
        ask: "Easier one. A great company can be a bad stock. How?", topic: "Price versus quality", drill: ["stocks.dcf", "stocks.pe"], need: 1.3,
        checks: [
          { name: "paying too much", re: /too (much|high|expensive|pric)|over(pay|paid|valu|pric)|expensive|high (price|valuation|multiple)|pay(ing)? .{0,20}more than|costs more than/i, w: 1.2, poke: "Think about the price tag." },
          { name: "expectations already in the price", re: /already|expect|priced in|hype|optimis|perfection|good news/i, w: 0.6, poke: "What if everybody already knows it's great?" },
        ],
        why: "If the price already assumes perfection, even good news disappoints.", win: "Exactly. Price is what you pay. Remember that when I'm gone.", nail: "Telling a good company from a good price",
      }],
      [{
        ask: "Say you're right. How much of the fund goes in, and when do we get out?", topic: "Position sizing", drill: ["risk.sizing", "quant.kelly"], need: 1.9,
        checks: [
          { name: "a size", re: /\d+(\.\d+)? ?(%|percent)|small (position|slice|part)|slice|fraction|portion|(two|three|five|ten) percent/i, w: 1, poke: "How much? A percentage." },
          { name: "why not more", re: /diversif|\brisk|lose\b|loss|wrong|concentrat|volatil|eggs/i, w: 0.6, poke: "Why not more? Say it out loud." },
          { name: "an exit", re: /\bsell\b|\bexit|stop\b|target|trim|get out|take profit|when it (hits|reaches)|until/i, w: 0.8, poke: "And the exit? Everyone forgets the exit." },
        ],
        slips: [{ re: /all of it|everything|all.?in\b|100 ?%|(whole|entire) (fund|thing)|as much as (we|you) can/i, unless: /not (all|every)|never (all|every|more)|wouldn'?t/i, fix: "One stock can halve. Size it so being wrong hurts but doesn't end the fund." }],
        why: "Pick a small percentage, say what you lose if you're wrong, and set the exit first.", win: "Small, with an exit. Who raised you?", nail: "Sizing a position",
      }],
    ],
    weak: ["That's half an answer, and it's the easy half.", "I've heard weather reports with more detail.", "Hm. No."],
    wrong: ["No. And I say that with affection I don't have.", "Stop. That's how funds become parking lots."],
    dodge: ["That was a lovely noise. It wasn't an answer.", "You're pitching me fog."],
    idk: "Honest. I'll take that over a speech.",
    end: ["Send me the write-up. I might even read it before I say no.", "There's something in there. Go and find it, then come back.", "The door's that way. Take the pastry, you've earned nothing else."],
    headline: ["You came with a thesis and left with my attention. Annoying.", "Half a pitch. The other half was hope.", "I've seen fortune cookies with better research."],
  },

  quant: {
    rounds: [
      [{
        ask: "", topic: "Expected value", drill: ["quant.ev", "quant.prob"], need: 2, numeric: true, given: ["1", "2", "3", "4", "5", "6", "21", "1/6"],
        checks: [
          { name: "$3.50", re: /\b3[.,]50?\b|three (and a half|fifty|point five)|\b7\/2\b/i, w: 1.4, poke: "The number, please." },
          { name: "the averaging", re: /averag|expect(ed|ation)|\bmean\b|\b21\b|\bsum\b|add(ed|ing)? (them |all |up )|1\/6|one.sixth|equally likely|probabilit/i, w: 0.8, poke: "And the reasoning? I collect reasoning." },
        ],
        slips: [{ re: /\$?6\b.{0,30}(max|because|win|highest|could)|(max|pay|worth)\w* .{0,12}(\$ ?6|six)\b/i, fix: "Six is the best case, not the fair price. (1+2+3+4+5+6) ÷ 6 = 3.5." }],
        why: "(1+2+3+4+5+6) ÷ 6 = 3.5. Pay less than $3.50 and you come out ahead on average.", win: "Correct, and you showed the working. Rare.", nail: "Pricing a game by its expected value",
      }, {
        ask: "Simpler. I flip a fair coin. Heads pays you $10, tails pays nothing. What's one flip worth on average, and why?", topic: "Expected value", drill: ["quant.ev", "quant.prob"], need: 1.8, numeric: true, given: ["10", "0", "50", "0.5", "1/2", "2"],
        checks: [
          { name: "$5", re: /\$? ?\b5(\.00)?\b(?! ?0)|\bfive\b/i, w: 1.3, poke: "Half the time ten, half the time nothing." },
          { name: "why", re: /half|50 ?%|50.50|0\.5|averag|expected|1\/2|chance|probab/i, w: 0.7, poke: "Why five?" },
        ],
        why: "Half the time $10, half the time $0. 0.5 × 10 = $5.", win: "Five. Good. The coin thanks you.", nail: "Averaging over outcomes",
      }],
      [{
        ask: "Same die, but now you may reroll once, and you must keep the second roll. What is it worth, and when do you reroll?", topic: "Optimal decisions", drill: ["quant.ev", "quant.prob"], need: 2, numeric: true, given: ["1", "2", "3", "4", "5", "6", "3.5", "3.50", "0.5", "50", "1/2"],
        checks: [
          { name: "$4.25", re: /\b4[.,]25\b|four (and a quarter|twenty.?five|point two five)|\b17\/4\b/i, w: 1.2, poke: "You gave me a rule. What's the game worth?" },
          { name: "when to reroll", re: /(re.?roll|roll again|try again).{0,60}(\b[123]\b|below|under|less|low|three)|(\b1,? ?(2,?)?( ?(or|and|to|-))? ?3\b|three or (less|lower|below))|keep.{0,30}(\b[456]\b|four|above|high)/i, w: 0.8, poke: "And when exactly do you reroll?" },
          { name: "comparing with 3.5", re: /averag|expected|3\.5|half/i, w: 0.4, poke: "Compare your roll with what a fresh roll is worth." },
        ],
        why: "Keep 4, 5 or 6 (average 5), otherwise reroll for 3.5. Half of each is 4.25.", win: "4.25. I felt something. Possibly joy.", nail: "Deciding with expected value",
      }, {
        ask: "No trick this time. Why should you pay less than the average value of a game?", topic: "Edge", drill: ["quant.ev", "quant.mm"], need: 1.2,
        checks: [
          { name: "profit on average", re: /profit|\bedge\b|make money|come out ahead|margin|gain|advantage|positive|win (more|over)|on average/i, w: 1, poke: "What's left for you if you pay full price?" },
          { name: "risk", re: /\brisk|varian|\blos(e|es|ing|s)\b|luck|uncertain|volatil|bad run|cushion|swing/i, w: 0.8, poke: "And what about bad luck?" },
        ],
        why: "At the fair price you make nothing on average and still carry the risk. The gap is your edge.", win: "Edge. You understand edge. We may proceed.", nail: "Demanding an edge",
      }],
      [{
        ask: "You find a coin that lands heads 60% of the time and pays even money. You have $100. Do you bet it all?", topic: "Bet sizing", drill: ["quant.kelly", "risk.sizing"], need: 1.8,
        checks: [
          { name: "not all of it", re: /\bno\b|not all|never|wouldn'?t|don'?t|small|fraction|(a |only )?(part|portion)|some of/i, w: 0.7, poke: "All of it? Really?" },
          { name: "the 20% Kelly bet", re: /\b20 ?(%|percent|dollars)|\$ ?20\b|kelly|twenty/i, w: 0.9, poke: "How much, then? There's a formula with a name." },
          { name: "going broke", re: /ruin|bust|broke|lose (it all|everything)|wipe|\bzero\b|40 ?%|compound|long run|one (bad|tails|loss)|nothing left/i, w: 0.8, poke: "What does one tails do to you?" },
        ],
        slips: [{ re: /\b(yes|yeah|sure|absolutely|of course)\b|bet (it all|everything)|all.?in\b/i, unless: /\bno\b|not|never|n'?t\b|if (you|i) bet/i, fix: "One tails and you're out. Kelly says bet 60% − 40% = 20% of your money, and many people bet half that." }],
        why: "Kelly at even money is 60% − 40% = 20%. Bet everything and one tails ends the game.", win: "You sized it. Most people just cheer at the coin.", nail: "Sizing a bet with an edge",
      }, {
        ask: "Suppose you did bet everything on that coin, ten times in a row. What probably happens?", topic: "Risk of ruin", drill: ["quant.kelly", "quant.prob"], need: 1.5,
        checks: [
          { name: "you go broke", re: /\blos(e|es|ing|t)\b|broke|bust|nothing|\bzero\b|ruin|\bgone\b|wiped/i, w: 1.1, poke: "Follow it through. Ten times." },
          { name: "how likely", re: /0?\.6\s?(\^|\*\*|to the)|multipl|each time|one (tails|loss)|eventually|almost (certain|sure)|unlikely|less than|under 1|0\.6 ?%|every (time|flip)|ten (heads|wins) in a row|just once/i, w: 0.7, poke: "How likely are ten heads in a row?" },
        ],
        why: "You need ten heads in a row: 0.6 to the power of 10 is about 0.6%. You almost surely end with nothing.", win: "Correct. An edge you can't survive isn't an edge.", nail: "Seeing the risk of ruin",
      }],
      [{
        ask: "Trap question. Your backtest made 40% a year with no losing month. Why am I not impressed?", topic: "Backtest traps", drill: ["quant.strategy", "quant.infer"], need: 1.8,
        checks: [
          { name: "overfitting", re: /over.?fit|curve.?fit|data.?(mining|snoop|dredg)|cherry|tried (many|lots|hundreds|loads|a lot)|(fit|fitted|tuned|memoris|memoriz)\w* .{0,20}(noise|past|history)/i, w: 1, poke: "How many versions did you try before this one?" },
          { name: "using the future", re: /look.?ahead|future (data|info|prices)|leak|hindsight|survivor|delisted|bankrupt|didn'?t exist/i, w: 1, poke: "Could it have known something it shouldn't?" },
          { name: "trading costs", re: /\bcosts?\b|fees?\b|slippage|spread|commission|liquidity|market impact/i, w: 0.8, poke: "Did it pay to trade?" },
          { name: "testing on unseen data", re: /out.?of.?sample|unseen|live (trading|test|money|market)|forward test|hold.?out|new data|past (performance|returns|results)|too good to be true/i, w: 0.8, poke: "Has it ever met data it hadn't seen?" },
        ],
        slips: [{ re: /you should be|it('?s| is) (amazing|great|proof|proven|perfect)|it (clearly )?works|proves/i, fix: "A perfect past usually means the test was wrong. Look for overfitting, peeking at the future and missing costs." }],
        why: "Suspect overfitting, peeking at future data, dead companies left out, and costs ignored.", win: "You distrust beautiful charts. Welcome home.", nail: "Doubting a perfect backtest",
      }],
    ],
    weak: ["Partly. I grade on the other part.", "Your words are warm. Your number is missing.", "Incomplete."],
    wrong: ["No. Ribbit, which is to say, no.", "Incorrect. I admire the confidence."],
    dodge: ["That is a sentence. I asked for an answer.", "I will write down 'charming' and move on."],
    idk: "You said you don't know. That is worth more than a wrong number.",
    end: ["You reason out loud and you check yourself. Bring that on Monday.", "Good instincts, loose arithmetic. We can fix arithmetic.", "The lift is behind you. It only goes down."],
    headline: ["Clear thinking under pressure. The pond approves.", "Right ideas, half the working.", "Confident, and wrong with great posture."],
  },

  nana: {
    jargon: /\b(premiums?|strikes?( price)?|underlying|derivatives?|deltas?|theta|vega|volatility|intrinsic|out of the money|in the money|otm|itm|expiry|leverage|hedg(e|ing)|bearish|bullish)\b/i,
    rounds: [
      [{
        ask: "", topic: "What a put is", drill: ["options.puts", "options.calls"], need: 1.9,
        checks: [
          { name: "a right to sell", re: /(right|choice|lets? you|allow|able to|can|get to|promise|option).{0,60}\bsell|insur|(promis\w*|agree\w*|has|have) to buy|will buy (it|them|your)/i, w: 1.1, poke: "But what does it let me do, dear?" },
          { name: "at a price fixed today", re: /(set|fixed|agreed|certain|locked|guaranteed|today'?s|same|promised|chosen) (price|amount)|for \$ ?\d+|lock(s|ed)? in/i, w: 0.6, poke: "Sell it for how much? Whatever they fancy?" },
          { name: "helps when prices fall", re: /(goes?|going|went) down|\bfall|\bdrop|crash|tank|sink|plunge|lower|protect|worth less|loses? value/i, w: 0.7, poke: "And when would I be glad I had one?" },
        ],
        slips: [
          { re: /right to buy|put.{0,50}(gains?|goes? up|worth more|make money).{0,30}(rises?|goes up|climbs)/i, fix: "That's a call. A put is the right to sell, and it gains when the price falls." },
          { re: /(you |you'?ll )?(have|must|forced|obligated|required) to sell/i, unless: /don'?t have to|not (forced|obligated|required)/i, fix: "A put is a choice, never a duty. The buyer may sell at the set price, and can also just walk away." },
        ],
        why: "A put is the right to sell something at a price fixed today, so it helps if the price falls.", win: "So it's like insuring the good china. Now you're making sense.", nail: "Explaining a put in plain words",
      }, {
        ask: "Let's use my house. I pay for insurance every year. How is your put like that?", topic: "Options as insurance", drill: ["options.puts", "options.hedge"], need: 1.8,
        checks: [
          { name: "a small cost up front", re: /\bpay|\bcosts?\b|\bfee\b|small|up.?front|each year/i, w: 0.8, poke: "I pay something first, don't I?" },
          { name: "it covers a bad event", re: /fire|bad|\bfall|\bdrop|crash|happens|protect|cover|damage|goes wrong|down/i, w: 0.8, poke: "And what is it protecting me from?" },
          { name: "otherwise the money is gone", re: /nothing happens|don'?t (need|use)|only lose|lose (the|what|just)|wasted|gone|expire|runs? out|don'?t get it back/i, w: 0.6, poke: "And if nothing bad happens?" },
        ],
        why: "You pay a little up front. If prices crash it pays out, and if they don't, the fee is gone.", win: "There. Fire insurance for shares. Was that so hard?", nail: "Finding a good comparison",
      }],
      [{
        ask: "And what's the most I can lose if I buy one? Be honest, I knit fast.", topic: "Maximum loss", drill: ["options.puts", "options.calls"], need: 1.3,
        checks: [
          { name: "only what you paid", re: /(what|only|just|amount|price|money|most|more than|cost).{0,40}(paid|\bpay\b|spent|spend|\bcost|put in)|the (fee|cost|price) (you|of)|premium|whatever you paid/i, w: 1.2, poke: "How much, in pounds of wool?" },
          { name: "it can run out", re: /expire|runs? out|worthless|end date|deadline|by (that|the) date|time/i, w: 0.4, poke: "Does it go off, like milk?" },
        ],
        slips: [
          { re: /unlimited|infinite|everything you (own|have)|your (house|home|savings)/i, unless: /not (unlimited|infinite|everything|your)|isn'?t/i, fix: "Buying an option can only lose what you paid for it. The open-ended risk sits with some sellers." },
          { re: /(can'?t|cannot|won'?t|never) lose\b(?!.{0,12}(more|beyond|over))|lose nothing|no risk|zero risk/i, fix: "You can lose all of what you paid, and buyers often do. You just can't lose more than that." },
        ],
        why: "The most a buyer can lose is what they paid. It can expire worth nothing.", win: "So the fee and not a penny more. I can live with that.", nail: "Knowing a buyer's worst case",
      }, {
        ask: "Say I pay $3 for one and the stock never falls. How much have I lost, dear?", topic: "Maximum loss", drill: ["options.puts", "options.calls"], need: 1.4, numeric: true, given: ["0"],
        checks: [
          { name: "$3", re: /\$ ?3\b|\b3 (dollars|bucks)|\bthree\b|\b3\b|\b300\b/i, w: 1.1, poke: "It's the number I just said." },
          { name: "because it ran out", re: /expire|worthless|\bpaid|\bcost|ran out|runs out|nothing (else|more)|all of it|whole/i, w: 0.5, poke: "And why is it gone?" },
        ],
        why: "All $3, and nothing more. It expired worth nothing.", win: "Three dollars. A cheaper lesson than your grandfather's boat.", nail: "Working out a buyer's loss",
      }],
      [{
        ask: "Then who's the fool selling them to me? What do they get out of it?", topic: "The seller's side", drill: ["options.hedge", "options.puts"], need: 1.8,
        checks: [
          { name: "they keep your payment", re: /(get|gets|getting) (paid|the money|your|money|to keep)|premium|\bfee\b|collect|income|keeps?\b|earns?|paid (up ?front|first|now)|your (money|payment)|what you paid/i, w: 1.1, poke: "They must get something. Nobody gives me things." },
          { name: "they carry the risk", re: /\brisk|\blos(e|es|ing|s)\b|ha(s|ve) to (buy|pay)|obligat|must (buy|pay)|on the hook|if (it|the (price|stock)) (falls?|drops?|crash)|owes?|promis/i, w: 1, poke: "And what if it all goes wrong for them?" },
          { name: "like an insurer", re: /insur|most(ly)? (expire|of the time)|odds|probab|usually|bet(ting)?/i, w: 0.4, poke: "Who else sells promises for a living?" },
        ],
        slips: [{ re: /free money|(sellers?|they) (can'?t|never) lose|no risk (for|to) (them|the seller)/i, fix: "Sellers get paid first and carry the danger after. If the price crashes, they must buy at the old, higher price." }],
        why: "The seller keeps your payment, and in return must buy at the set price if things go wrong.", win: "So they're the insurance company. Not fools at all.", nail: "Seeing the seller's side",
      }, {
        ask: "The company that insures my house. Why do they love me in a quiet year?", topic: "The seller's side", drill: ["options.hedge", "options.puts"], need: 1.3,
        checks: [
          { name: "they keep the fee", re: /keep|collect|got paid|get(s)? paid|profit|your (money|payment|fee)|premium|earn/i, w: 1, poke: "I paid them, didn't I?" },
          { name: "they pay nothing out", re: /no (fire|claim|payout|damage)|(don'?t|didn'?t|never) (have to )?(pay|claim)|nothing (happened|went wrong|to pay)|without paying/i, w: 0.6, poke: "And what did they have to pay me?" },
        ],
        why: "They keep the fee and pay nothing out. Option sellers hope for the same quiet year.", win: "Quite right. They sent me a calendar.", nail: "Explaining why anyone sells protection",
      }],
      [{
        ask: "Last one. Should your Nana buy some, or keep her nice bonds?", topic: "Matching a tool to a need", drill: ["options.hedge", "options.puts"], need: 1.7,
        checks: [
          { name: "it depends on what she owns", re: /depends|what you (need|want|own|have)|goals?|do you (own|have)|(own|hold|have) (any )?(stocks?|shares)|if you/i, w: 0.9, poke: "Did you ask what I own, dear?" },
          { name: "it costs money every time", re: /\bcosts?\b|expire|\blose\b|\bpay|run(s)? out|every (time|month|year)|fee/i, w: 0.7, poke: "And what would it cost me to keep buying them?" },
          { name: "bonds don't need this", re: /don'?t need|no need|nothing .{0,20}(protect|insure|cover)|(only|just|all) (hold|have|own) bonds|without (stocks|shares)|bonds (are|already|don'?t|do)|keep (your|the) bonds|only (useful|makes sense|worth)|no (stocks|shares)/i, w: 0.9, poke: "I hold bonds. What would I be insuring?" },
        ],
        slips: [{ re: /definitely buy|absolutely (buy|yes)|yes,? (buy|all|put)|guaranteed|get rich|easy money|sell (all )?(your|the) bonds/i, fix: "Insurance on something you don't own is just a bet. With no shares to protect, she doesn't need puts." }],
        why: "Puts protect shares. If she owns only bonds, there's nothing for them to insure.", win: "Sensible. You may have the last biscuit.", nail: "Matching the tool to the person",
      }],
    ],
    weak: ["Mm-hm. That's what the man on the television said, too.", "You've lost me, sweetheart, and I was only pretending to be lost."],
    wrong: ["Oh, sweetheart. No.", "I taught your mother better than that."],
    dodge: ["You always changed the subject when you broke something.", "That's lovely, dear. Now answer the question."],
    idk: "Good. Saying so is how you avoid buying a boat.",
    end: ["You explained that without showing off. I'm proud, and I'm still keeping the bonds.", "Nearly there. Try it again without looking at the ceiling.", "I'll ask the cat, dear. Have some soup."],
    headline: ["Plain words, right facts. That's my grandchild.", "Warm heart, wobbly middle.", "I understood the tie. Nothing after that."],
  },

  press: {
    conflicts: [
      { a: /(costs?|spending) (are|is) (fully |well |completely )?(under control|fine|in line)/i, b: /costs? (grew|rose|jumped|increased|are up|went up|are too high)/i, fix: "Earlier you said costs were under control. Now they grew too fast. The room noticed." },
      { a: /(we'?re|we are|company is|already) (very |highly )?profitable/i, b: /\bloss(es)?\b|losing|burn(ing)?|runway|not (yet )?profitable/i, fix: "First you were profitable, now you're explaining losses. Pick one, and pick the true one." },
    ],
    rounds: [
      [{
        ask: "", topic: "Expectations move prices", drill: ["stocks.pe", "stocks.statements"], need: 1.7,
        checks: [
          { name: "expectations fell", re: /expect|guidance|forecast|outlook|\bfuture|next year|slow(er|ing|ed)?|15 ?%|25 ?%|priced/i, w: 1.1, poke: "You haven't mentioned the guidance cut. I have." },
          { name: "costs and losses", re: /\bcosts?\b|\bloss(es)?\b|spend|margins?|45 ?%|\$? ?18\b|profit/i, w: 0.7, poke: "And the loss that more than tripled?" },
          { name: "both numbers are true", re: /neither|both (are |numbers )?(true|right|real|honest)?|not lying|no contradiction|isn'?t lying/i, w: 0.4, poke: "So which is it, one liar or none?" },
        ],
        slips: [
          { re: /market is (wrong|irrational|crazy|stupid|overreacting)|overreact|short.?sellers|manipulat|haters/i, fix: "Blaming the market dodges your own numbers: guidance cut to 15% and losses up from $5M to $18M." },
          { re: /(we'?re|we are|already) (very |highly )?profitable|making (great|good|lots of) (money|profits?)/i, unless: /not (yet )?profitable/i, fix: "Your cue card says an $18M loss. Revenue growing isn't the same as profit." },
        ],
        why: "Neither lies. Sales grew, but prices follow expectations, and you cut growth to 15% while losses rose.", win: "An executive who reads their own release. Refreshing.", nail: "Separating results from expectations",
      }, {
        ask: "Let me help. Costs grew 45% while sales grew 20%. What does that do to a business?", topic: "Margins", drill: ["stocks.statements"], need: 1.3,
        checks: [
          { name: "margins shrink", re: /loss(es)?\b|margins?|less profit|shrink|squeez|losing|burn|wors|eats?|unprofitable/i, w: 1.1, poke: "Follow the money. What's left at the bottom?" },
          { name: "what you'd do about it", re: /\bcut|reduc|invest|hir(e|ing)|slow|\bplan|control|fix|until/i, w: 0.5, poke: "And you'll do what about it?" },
        ],
        why: "When costs outgrow sales, margins shrink and the loss grows.", win: "Good. Was that so painful?", nail: "Reading a margin squeeze",
      }],
      [{
        ask: "You hold $60 million in cash and lost $18 million this year. How long does that last?", topic: "Cash runway", drill: ["stocks.dcf", "stocks.statements"], need: 1.8,
        numeric: true, given: ["60", "18", "45", "20", "15", "25", "120", "5"],
        checks: [
          { name: "about 3.3 years", re: /\b3([.,][34]\d*)?\b|three|3 ?(1\/3|and a (third|bit))|40 months/i, w: 1.1, poke: "Sixty divided by eighteen. I'll wait." },
          { name: "the method", re: /60.{0,25}18|divid|burn|runway|(a|per|each|every) year|cash/i, w: 0.5, poke: "How did you get there?" },
          { name: "the catch", re: /\bif\b|assum|unless|faster|keeps?|same (pace|rate|loss)|grow|\bcut/i, w: 0.5, poke: "And if the loss keeps growing?" },
        ],
        slips: [{ re: /forever|plenty|no problem|not (a )?(worr|concern)|for ?ages|years and years|indefinitely/i, fix: "Put a number on it. $60M ÷ $18M a year is about 3.3 years, and less if losses keep growing." }],
        why: "60 ÷ 18 is about 3.3 years, if the loss doesn't keep growing.", win: "A number and a caveat. Write that down, someone.", nail: "Working out a runway",
      }, {
        ask: "What's the difference between losing money and running out of it?", topic: "Profit versus cash", drill: ["stocks.dcf", "stocks.statements"], need: 1.7,
        checks: [
          { name: "cash in the bank", re: /\bcash\b|\bbank\b|runway|reserves|savings/i, w: 0.8, poke: "Where does the money physically sit?" },
          { name: "losses on paper", re: /profit|\bloss|accounting|on paper|expenses|spend(ing)? more|earn/i, w: 0.6, poke: "And a loss is what, exactly?" },
          { name: "ways to keep going", re: /raise|borrow|\bdebt|investors|run(s|ning)? out|\bbills|\bpay|bankrupt|survive|shut/i, w: 0.7, poke: "What finally kills a company?" },
        ],
        why: "A company can lose money for years if it has cash. It dies when it can't pay its bills.", win: "Correct. Companies die of thirst, not of bad grades.", nail: "Telling profit from cash",
      }],
      [{
        ask: "You cut growth guidance from 25% to 15%. Did you know that when you promised 25%?", topic: "Owning a forecast", drill: ["stocks.pe", "stocks.statements"], need: 1.8,
        checks: [
          { name: "owning it", re: /we (were|got|missed|set|should|didn'?t)|\bi (was|got|take|should|missed)|mistake|\bwrong|responsib|too optimistic|\bown (it|that|this)|my fault|\bno[,.]/i, w: 0.8, poke: "That's a reason. I asked about you." },
          { name: "a specific cause", re: /because|demand|customers?|delay|slower|cycle|\bcosts?|supply|churn|competit|orders|hiring/i, w: 0.7, poke: "What changed, specifically?" },
          { name: "what changes now", re: /\bnow\b|\bwill\b|we'?ll|\bplan|going forward|from now|conservativ|\bnext\b|every (quarter|month)|update/i, w: 0.6, poke: "And why believe 15%?" },
        ],
        slips: [{ re: /(didn'?t|never|have not|haven'?t) (cut|chang|promis|lower)|still (at |on track for )?25|no change/i, fix: "The release says 15%. Denying a printed number costs more trust than missing it." }],
        why: "Say what you got wrong, what changed, and why the new number is safer.", win: "You answered that like a person. It'll make a terrible headline.", nail: "Owning a bad forecast",
      }, {
        ask: "Then explain this to my readers. Why sell a company whose sales are still growing?", topic: "Expectations move prices", drill: ["stocks.pe", "stocks.dcf"], need: 1.3,
        checks: [
          { name: "it grew less than hoped", re: /expect|priced|already|hoped|slower|less than|guidance|forecast|future|disappoint/i, w: 1.1, poke: "Growing compared with what?" },
          { name: "what that does to value", re: /worth|valu|profit|\bpay|paid|multiple|price/i, w: 0.5, poke: "And the price does what?" },
        ],
        why: "The old price assumed faster growth. When growth disappoints, the same company is worth less.", win: "Clear enough to print.", nail: "Explaining why good news can sink a stock",
      }],
      [{
        ask: "Last question. When do you turn a profit, and what has to be true?", topic: "Path to profit", drill: ["stocks.statements"], need: 1.9,
        checks: [
          { name: "a date", re: /\b20\d\d\b|quarter|\byears?\b|months?|by the end|within|\bq[1-4]\b/i, w: 0.8, poke: "I didn't hear a date." },
          { name: "conditions", re: /\bif\b|\bwhen\b|needs?|has to|have to|\bonce\b|as long as|\bmust\b|requires|assum/i, w: 0.6, poke: "What has to go right?" },
          { name: "costs or growth", re: /\bcosts?|margins?|growth|\bgrow|revenue|spend|pric(e|ing)|customers?|sales/i, w: 0.7, poke: "Which line on the accounts has to move?" },
        ],
        slips: [{ re: /guarantee|next week|tomorrow|we already (are|make)|definitely|no doubt|soon enough/i, fix: "Promises without conditions are how you got here. Give a date and the cost and growth it depends on." }],
        why: "Give a date, then the two things it depends on, like costs growing slower than sales.", win: "A date with conditions attached. My editor will weep.", nail: "Laying out a path to profit",
      }],
    ],
    weak: ["I'll print that as 'the CEO mumbled'.", "That's the brochure. I asked for the business."],
    wrong: ["That contradicts your own press release.", "Would you like to try that again before I press send?"],
    dodge: ["You've answered a question nobody asked.", "I'll put you down as 'declined to make sense'."],
    idk: "A CEO who says 'I don't know'. I'll check whether that's legal.",
    end: ["That was honest, and it had numbers in it. I may need a new headline.", "Better than most. Your shareholders will still read the footnotes.", "Thank you. The stock is down another 6% since you started talking."],
    headline: ["Straight answers on a bad day. That's worth more than 14%.", "Some truth, some brochure.", "Quantum Acorn CEO discovers numbers, live on air."],
  },

  risk: {
    conflicts: [{ a: /(no|without|don'?t (use|have|need)) (a )?stop/i, b: /(had|have|set|use) (a )?stop (order|loss|at|already)/i, fix: "A minute ago there was no stop order. Now there is one. I keep notes." }],
    rounds: [
      [{
        ask: "", topic: "Position size and loss", drill: ["risk.sizing", "quant.kelly"], need: 1.7, numeric: true, given: ["40", "10", "4000000", "10000000", "4"],
        checks: [
          { name: "a 4% loss, $400,000", re: /\b4 ?(%|percent)|four percent|400[ ,]?000|400 ?k\b|0?\.4 ?(m\b|mil)|four hundred (thousand|k)/i, w: 1.1, poke: "The number. How much is gone?" },
          { name: "why it was that big", re: /because|too (big|much|large)|conviction|thesis|\bedge|should(n'?t| not| have)|mistake|\bmy fault|oversiz|research|concentrat|upside/i, w: 0.7, poke: "And who decided 40% was a normal number?" },
        ],
        slips: [{ re: /(lost|loss|down|fund).{0,25}\b10 ?(%|percent)(?!.{0,60}(4 ?%|400))|\$ ?1 ?(million|m)\b/i, fix: "Only the 40% slice fell 10%. 0.40 × 10% = 4% of the fund, or $400,000." }],
        why: "40% of the fund fell 10%, so the fund lost 4%: $400,000.", win: "Correct. Sad, but correct.", nail: "Turning a position loss into a fund loss",
      }, {
        ask: "Slower. You hold $4 million of it and it falls 10%. How many dollars is that?", topic: "Position size and loss", drill: ["risk.sizing", "quant.kelly"], need: 1, numeric: true, given: ["4", "10", "4000000", "0.1"],
        checks: [{ name: "$400,000", re: /400[ ,]?000|400 ?k\b|0?\.4 ?(m\b|mil)|four hundred (thousand|k)/i, w: 1, poke: "Move the decimal point one place." }],
        why: "10% of $4,000,000 is $400,000.", win: "Yes. That was somebody's bonus.", nail: "Working out a loss in dollars",
      }],
      [{
        ask: "What's the plan if it opens another 20% lower tomorrow?", topic: "Exit plans", drill: ["risk.plan", "stocks.orders"], need: 1.8,
        checks: [
          { name: "getting out or cutting", re: /\bstop|\bsell|\bexit|\bcut|reduc|\btrim|\bclose\b|get out/i, w: 0.9, poke: "What do you actually do? A verb, please." },
          { name: "a level decided in advance", re: /\bat \$? ?\d|\d+ ?%|before|already|pre.?set|\blimit|\blevel|\brule|in advance|today/i, w: 0.6, poke: "Decided when? Before or after the crying?" },
          { name: "the overnight gap", re: /\bgap|overnight|\bputs?\b|\bhedg|not fill|won'?t (fill|help|save)|slip|worse price|opens? (lower|below)|insur/i, w: 0.7, poke: "It opens lower. Your stop doesn't fill where you hoped. Then what?" },
        ],
        slips: [{ re: /doubl(e|ing) down|averag(e|ing) down|buy(ing)? more|add(ing)? (more|to it)|(it'?ll|it will|has to|must|always) (come|bounce|go) (back|up)|diamond hands|\bpray|\bhope\b|hold (it )?forever/i, unless: /not (doubl|buy|add|averag)|won'?t (doubl|buy|add)|never/i, fix: "Adding to a loser because it 'has to come back' turns small losses into big ones. Decide the exit before the trade." }],
        why: "Choose the exit before the trade, and remember a stop can fill far lower after an overnight gap.", win: "A plan that expects to be wrong. I'm moved. Internally.", nail: "Planning the exit first",
      }, {
        ask: "What does a stop order do, and when does it let you down?", topic: "Stop orders", drill: ["risk.plan", "stocks.orders"], need: 1.6,
        checks: [
          { name: "sells when the price hits a level", re: /(sell|order|trigger|automatic|close).{0,80}(price|hits?|reach|falls?|drops?|below|level)|(price|hits?|reach|falls?|drops?|below).{0,60}(sell|order|trigger)/i, w: 1, poke: "What sets it off?" },
          { name: "gaps and bad fills", re: /\bgap|overnight|\bfast|slip|worse (price)?|next (available )?price|(not|isn'?t) guaranteed|closed|jumps?|crash|lower than/i, w: 0.8, poke: "And on the day it matters?" },
        ],
        why: "It sells once the price hits your level, at the next available price. After a gap, that can be much worse.", win: "Yes. A seat belt, not a force field.", nail: "Knowing what a stop can't do",
      }],
      [{
        ask: "Your second biggest holding is also an airline. So that's diversified, yes?", topic: "Correlation", drill: ["quant.corr", "stocks.beta"], need: 1.6,
        checks: [
          { name: "no", re: /\bno\b|\bnot\b|isn'?t|hardly|nope|barely/i, w: 0.4, poke: "Yes or no would be a start." },
          { name: "they fall together", re: /correlat|same (industry|sector|risks?|thing|reasons?|factors?|news|time)|\bfuel|\boil|together|both (fall|drop|airlines|get|would|are)|travel|move alike/i, w: 1.1, poke: "Fuel doubles. What happens to both of them?" },
          { name: "something different", re: /different|other (sectors?|industr|assets?)|\bbonds?|unrelated|spread (it|across|out)|uncorrelated/i, w: 0.4, poke: "What would actually help?" },
        ],
        slips: [{ re: /\b(yes|yeah|sure|exactly|correct)\b|(it'?s|it is|we'?re|that'?s) (very |well )?diversified|two (stocks|companies|airlines) (is|are|means)/i, unless: /\bno\b|\bnot\b|n'?t\b|same|together|correlat/i, fix: "Two airlines share fuel, travel demand and headlines, so they fall together. Counting stocks isn't diversifying." }],
        why: "Both depend on fuel and travel, so they drop on the same day. Diversify by cause, not by count.", win: "Correct. Two umbrellas with the same hole.", nail: "Spotting hidden correlation",
      }, {
        ask: "Why do two stocks that move together protect you less than two that don't?", topic: "Correlation", drill: ["quant.corr", "stocks.beta"], need: 1.2,
        checks: [
          { name: "they fall at once", re: /both|same time|together|at once|same day/i, w: 0.8, poke: "Picture the bad day. Who's falling?" },
          { name: "nothing offsets the loss", re: /offset|cancel|balanc|cushion|smooth|one .{0,30}(other|while)|make up for|(goes|is) up/i, w: 0.7, poke: "And who's catching you?" },
        ],
        why: "If both fall at once, nothing offsets the loss. If they move differently, one can cushion the other.", win: "There it is. It only took one crash.", nail: "Explaining diversification",
      }],
      [{
        ask: "Give me one sizing rule you'll actually follow from Monday.", topic: "Sizing rules", drill: ["risk.sizing", "quant.kelly"], need: 1.8,
        checks: [
          { name: "a number", re: /\d+(\.\d+)? ?(%|percent)|(one|two|three|five|ten) percent|\bhalf\b/i, w: 0.9, poke: "Where's the number? 'Careful' isn't a number." },
          { name: "of what", re: /per (trade|position|stock|idea)|of (the |my |our )?(fund|account|portfolio|capital|money)|\bmax|at most|(no|never) more than|\bcap\b|limit|in (any |a )?(one|single)/i, w: 0.6, poke: "A percentage of what?" },
          { name: "tied to the loss", re: /\blose\b|\bloss|\brisk|\bstop|volatil|if (i'?m|it'?s|i am) wrong/i, w: 0.5, poke: "And how much do you lose when you're wrong?" },
        ],
        slips: [{ re: /my gut|\bfeel|instinct|be (more |very |extra )?careful|try (harder|my best)|\bvibes?/i, unless: /\d ?%/, fix: "Feelings don't have a maximum. Try: never risk more than 1% of the fund on one trade." }],
        why: "For example: no position above 10%, and never lose more than 1% of the fund on one idea.", win: "I'm printing that and taping it to your screen.", nail: "Setting a sizing rule",
      }],
    ],
    weak: ["I'm writing 'sort of' in the incident report.", "Half of that was risk management. The other half was risk."],
    wrong: ["Quack. That's the technical term for no.", "I've closed desks for less than that."],
    dodge: ["You're describing the weather while the boat sinks.", "I'll note that you moved your mouth."],
    idk: "Unknown risk, honestly labelled. That's the best kind.",
    end: ["You may keep your screens. Half of them.", "Fix the size, set the exit, and I'll stop standing behind you.", "Please step away from the keyboard and leave the mouse where I can see it."],
    headline: ["Knows the loss, has a plan. I'm almost out of a job.", "Understands risk, mostly afterwards.", "This is why I count the exits."],
  },

  date: {
    jargon: /\b(alpha|synergy|quantitative easing|macro|beta|risk.?adjusted|ebitda|asymmetric|convexity|basis points)\b/i,
    rounds: [
      [{
        ask: "", topic: "What a hedge fund does", drill: ["money.fees", "stocks.short"], need: 1.6,
        checks: [
          { name: "it invests other people's money", re: /\binvest|other people|clients?|wealthy|rich|pool|manag\w* (money|a fund|funds)|raises? money/i, w: 0.7, poke: "Whose money is it, though?" },
          { name: "it can bet both ways or hedge", re: /\bshort|\bhedg(e|es|ing) (risk|against|their|its|bets)|both (ways|directions)|leverage|\bborrow|derivativ|\bbets? (on|against)|goes? down|any market|reduc\w* risk|offset|protect/i, w: 1, poke: "So does my aunt's savings club. What makes it a hedge fund?" },
          { name: "the fees", re: /\bfees?\b|2 (and|&) 20|two and twenty|charge|performance/i, w: 0.4, poke: "You haven't mentioned what I charge. Brave." },
        ],
        slips: [
          { re: /always (win|make|beat|profit)|guarantee|never los(e|es)|can'?t lose/i, fix: "Hedge funds lose money too, and plenty close. The name describes the tools, not the results." },
          { re: /garden|shrub|bush(es)?|hedge ?trimm|gardening/i, fix: "Lovely hedge, wrong hedge. A hedge here is a bet that pays when your other bets go wrong." },
        ],
        why: "It pools money from wealthy investors and can bet on prices rising or falling, often with borrowing.", win: "You do know. I was ready to be so disappointed.", nail: "Explaining what a hedge fund does",
      }, {
        ask: "Oh dear. Okay. I own umbrella shares and I'm scared of sunshine. How do I hedge?", topic: "Hedging", drill: ["options.hedge", "quant.corr"], need: 1.4,
        checks: [
          { name: "something that likes sun", re: /\bsun|ice.?cream|beach|opposite|\bshorts?\b|\bputs?\b|good weather|dry/i, w: 1, poke: "Who gets rich on a sunny day?" },
          { name: "gains cover losses", re: /offset|balanc|cancel|cover|make up|protect|gains?|(go|goes) up|makes? up|does well|either way|while/i, w: 0.6, poke: "And what does that do for my umbrellas?" },
        ],
        why: "Own something that gains when it's sunny, like ice cream shares. One covers the other.", win: "Ice cream against umbrellas. You get it.", nail: "Building a simple hedge",
      }],
      [{
        ask: "I charge 2 and 20. On $1 million that grows 10% this year, what do I earn? Roughly. This isn't a second interview.", topic: "Fund fees", drill: ["money.fees"], need: 1.6, numeric: true, given: ["2", "20", "1", "10", "1000000", "100000", "20000", "100", "80000", "16000"],
        checks: [
          { name: "about $40,000", re: /\b40[ ,]?000|\b40 ?k\b|\b36[ ,]?000|\b36 ?k\b|forty (thousand|k|grand)|40 grand/i, w: 1.1, poke: "And altogether? Out loud." },
          { name: "both fees", re: /2 ?%|20 ?%|\b20[ ,]?000|20 ?k\b|management|performance|of the (profit|gain|growth)|100[ ,]?000|\bboth\b/i, w: 0.6, poke: "There are two fees. That's the whole trick." },
        ],
        slips: [{ re: /220[ ,]?000|220 ?k|22 ?%|200[ ,]?000|200 ?k/i, fix: "The 20 is a share of the profit, not of the whole million. $20,000 + 20% of $100,000 = $40,000." }],
        why: "2% of $1 million is $20,000. 20% of the $100,000 gain is another $20,000. About $40,000.", win: "Forty thousand. You did sums at dinner. I'm blushing under the spikes.", nail: "Working out 2 and 20",
      }, {
        ask: "What's 2% of a million? Take your time. I'm only judging a little.", topic: "Fund fees", drill: ["money.fees", "money.compound"], need: 1, numeric: true, given: ["2", "1", "1000000", "0.02"],
        checks: [{ name: "$20,000", re: /\b20[ ,]?000|\b20 ?k\b|twenty (thousand|k|grand)|20 grand/i, w: 1, poke: "One percent is ten thousand. Double it." }],
        why: "1% of $1,000,000 is $10,000, so 2% is $20,000. Every year, win or lose.", win: "Yes. And I charge it even when I lose. Isn't that awful?", nail: "Turning a percentage into dollars",
      }],
      [{
        ask: "My ex said index funds beat most of us after fees. Was my ex right?", topic: "Index funds and fees", drill: ["money.index", "money.fees"], need: 1.7,
        checks: [
          { name: "mostly yes", re: /\byes\b|\byeah\b|right|\bmost|often|usually|majority|\bmany\b/i, w: 0.5, poke: "That wasn't a yes. I noticed." },
          { name: "fees are the reason", re: /\bfees?\b|\bcosts?\b|expens|charg/i, w: 0.8, poke: "And why would that be? Look at my watch for a hint." },
          { name: "what an index fund is", re: /cheap|low.?cost|diversif|whole market|every(thing| company)|average|the market|simple|passive/i, w: 0.5, poke: "What does an index fund even do?" },
          { name: "some nuance", re: /\bsome\b|\bfew\b|not all|hard to (pick|know|tell)|different (goal|job|purpose)|depends|less risk/i, w: 0.4, poke: "Any mercy for me at all?" },
        ],
        slips: [{ re: /hedge funds (always|usually) (win|beat)|index funds are (a |for )?(scam|bad|stupid|losers|idiots)|ex (is|was) (wrong|an idiot|stupid)|no way/i, unless: /not wrong|wasn'?t wrong/i, fix: "Over long periods most active funds trail a cheap index after fees. The fee is certain, beating the market isn't." }],
        why: "Over long periods, most active funds trail a cheap index fund once fees are taken out.", win: "Ugh. Yes. And you said it kindly.", nail: "Being honest about fees and index funds",
      }, {
        ask: "Two funds, same investments. One charges 2%, the other 0.1%. Thirty years later, who's richer?", topic: "Fees compound", drill: ["money.fees", "money.compound"], need: 1.3,
        checks: [
          { name: "the cheap one", re: /0?\.1|cheap|low(er)?( fee)?|\bsecond\b|charg\w* less|smaller fee|the other/i, w: 1, poke: "Which one? Point with your fork." },
          { name: "fees add up", re: /compound|every year|adds? up|over time|\bgrow|each year|thirty|30/i, w: 0.6, poke: "And why does so little matter so much?" },
        ],
        slips: [{ re: /(2 ?%|expensive|first)( one| fund)?.{0,25}(richer|better|wins?|more money)|same|no difference/i, unless: /cheap|0?\.1|low/i, fix: "Same investments, so only the fee differs. A 2% bite every year compounds into a huge gap." }],
        why: "The cheap one, by a lot. 2% a year compounds against you for thirty years.", win: "The cheap one. I'd like to cancel dessert.", nail: "Seeing fees compound",
      }],
      [{
        ask: "The bill's here. Split it equally, by weight, or by who ate the most? Defend your method.", topic: "Weighting", drill: ["money.index"], need: 1.6,
        checks: [
          { name: "a method", re: /equal|evenly|\bhalf\b|50.?50|weight|market.?cap|who ate|ate (more|most)|proportion|each pay|split/i, w: 0.8, poke: "Pick one. I'm holding a pen." },
          { name: "a reason", re: /because|since|\bfair|so that|\bso\b|pays? for|incentiv|otherwise|simpl/i, w: 0.6, poke: "Defend it. That was the fun part." },
          { name: "how weighting works", re: /bigger|\bsize|share|percent|%|consum|cost|more than|the same|bread|dessert|ordered/i, w: 0.5, poke: "What does that do to whoever had the lobster?" },
        ],
        slips: [{ re: /you('?ll| can| should)? (pay|get|cover) (it|for|this|everything)?|your treat|forgot my wallet|on you|run away/i, unless: /each|both|split|half/i, fix: "Leaving someone else with the whole cost is called an externality. Pick a rule and defend it." }],
        why: "Any rule works if you can defend it. Equal weight treats everyone the same, cap weight follows size.", win: "Reasoned, fair, and you left room for dessert.", nail: "Defending a weighting",
      }],
    ],
    weak: ["I'm nodding, but only to be polite.", "Mm. Is that what your profile meant by 'finance'?"],
    wrong: ["I just felt a spike fall out.", "Oh no. And you have such nice eyes."],
    dodge: ["You changed the subject. Smoothly, but I trade for a living.", "That was charming. It was also nothing."],
    idk: "You admitted it. That's the most attractive thing anyone's said to me all quarter.",
    end: ["Second date? I'll bring the prospectus.", "I had a nice time. Read one article, then call me.", "It's not you, it's your grasp of percentages."],
    headline: ["Funny, honest, understands fees. Buy and hold.", "Promising, with some volatility.", "The bread was the best conversation at this table."],
  },
};

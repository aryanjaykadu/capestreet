/** Which hands-on game belongs to which skill. Kept free of React so lessons can be built and tested without it. */
export type GameId = "book" | "forge" | "stops" | "timing" | "payoff" | "tightrope" | "drop" | "crowd" | "cloud" | "stakes" | "lineup" | "pile" | "pour" | "paycheck" | "avalanche" | "books" | "seesaw" | "banker" | "belief" | "inbox"
  | "flight" | "whack" | "slice" | "flip" | "merge" | "tower" | "bubble" | "beat" | "miner" | "audit" | "line" | "split" | "tug" | "typer" | "chef" | "snake" | "runner";

const FOR: Record<string, GameId[]> = {
  "money.inflation": ["pile", "lineup"], "money.compound": ["pile", "merge", "snake"], "money.debt": ["avalanche", "pile", "snake"], "money.budget": ["paycheck", "slice"], "money.index": ["timing", "pile", "beat"], "money.fees": ["pile", "whack"], "money.tax": ["pour", "runner"], "money.retire": ["pile", "timing", "snake"], "money.loans": ["lineup", "avalanche", "pile"], "money.behave": ["timing", "paycheck"],
  "stocks.basics": ["lineup", "book", "runner"], "stocks.orders": ["book", "tug"], "stocks.statements": ["books", "audit"], "stocks.pe": ["lineup", "belief"], "stocks.dcf": ["belief"], "stocks.cape": ["belief", "timing"], "stocks.dividends": ["lineup", "pile"], "stocks.candles": ["forge"], "stocks.short": ["stops", "tug"], "stocks.beta": ["cloud"],
  "options.calls": ["payoff"], "options.puts": ["payoff", "tug"], "options.value": ["drop"], "options.parity": ["payoff"], "options.greeks": ["tightrope"], "options.iv": ["drop", "payoff"], "options.spreads": ["payoff"], "options.hedge": ["payoff", "tightrope"], "options.pricing": ["drop", "payoff"], "options.risk": ["payoff", "tightrope"],
  "quant.ev": ["drop", "stakes"], "quant.prob": ["drop", "crowd"], "quant.bayes": ["crowd"], "quant.stats": ["drop", "tug"], "quant.sharpe": ["lineup", "cloud"], "quant.corr": ["cloud"], "quant.kelly": ["stakes"], "quant.mm": ["book", "tightrope"], "quant.strategy": ["stops", "timing", "drop"], "quant.infer": ["drop", "crowd"],
  "economy.bonds": ["seesaw", "chef"], "economy.duration": ["seesaw", "lineup"], "economy.curve": ["lineup", "seesaw"], "economy.central": ["banker", "tug"], "economy.cpi": ["banker", "pile"], "economy.gdp": ["banker", "tug"], "economy.fx": ["lineup", "banker"], "economy.credit": ["pour", "lineup"], "economy.crises": ["timing", "pour"], "economy.commod": ["cloud", "banker"],
  "risk.sizing": ["stops", "stakes"], "risk.drawdown": ["pile", "drop", "runner"], "risk.var": ["drop"], "risk.leverage": ["stops", "pile", "tower"], "risk.bitcoin": ["inbox", "lineup"], "risk.crypto": ["lineup", "inbox"], "risk.exec": ["book"], "risk.hedging": ["tightrope", "payoff", "cloud"], "risk.scams": ["inbox", "tug"], "risk.plan": ["paycheck", "timing", "chef"],
  "india.sip": ["beat", "merge", "snake"], "india.tax": ["flight", "pour"], "india.safe": ["pile", "flip", "chef"], "india.pay": ["whack", "inbox"], "india.ipo": ["flip", "book"], "india.markets": ["flight", "timing", "runner"],
  "crypto.chain": ["miner"], "crypto.keys": ["flip", "inbox"], "crypto.supply": ["merge", "flip"], "crypto.stable": ["bubble", "flip"], "crypto.defi": ["whack", "tower"], "crypto.tokens": ["bubble", "inbox"],
  "charts.trend": ["line", "forge"], "charts.levels": ["line", "stops"], "charts.average": ["flip", "line"], "charts.momentum": ["bubble", "line"], "charts.volume": ["book", "flip"], "charts.proof": ["drop", "crowd"],
  "accounts.income": ["audit", "books"], "accounts.balance": ["books", "audit"], "accounts.cash": ["audit", "flip"], "accounts.margins": ["lineup", "audit"], "accounts.returns": ["tower", "flip"], "accounts.flags": ["audit", "inbox"],
  "startups.unit": ["flight", "flip"], "startups.runway": ["flight", "paycheck"], "startups.value": ["split"], "startups.dilute": ["split", "flip"], "startups.terms": ["split", "pour"], "startups.growth": ["merge", "flip"],
  "mindset.loss": ["stakes", "timing", "chef"], "mindset.anchor": ["whack", "flip"], "mindset.sure": ["crowd", "stakes"], "mindset.herd": ["bubble", "timing"], "mindset.sunk": ["flip", "tower"], "mindset.habits": ["slice", "paycheck"],
  "trading.session": ["book", "tug"], "trading.entries": ["stops", "line"], "trading.futures": ["tower", "tightrope"], "trading.news": ["bubble", "inbox"], "trading.journal": ["flip", "stops"], "trading.system": ["stakes", "timing"],
  "alphas.signal": ["lineup", "flip", "typer"], "alphas.rank": ["lineup", "cloud", "typer"], "alphas.time": ["forge", "line", "typer"], "alphas.cost": ["whack", "book"], "alphas.test": ["drop", "crowd"], "alphas.mix": ["cloud", "merge", "typer"],
  "life.rent": ["avalanche", "pile"], "life.health": ["crowd", "inbox"], "life.cover": ["drop", "flip"], "life.study": ["avalanche", "flight"], "life.car": ["slice", "whack"], "life.family": ["flip", "split"],
  "earn.payslip": ["pour", "flight"], "earn.offer": ["lineup", "slice"], "earn.raise": ["tug", "flip"], "earn.free": ["paycheck", "flight"], "earn.side": ["paycheck", "audit"], "earn.stock": ["split", "bubble"],
};
export const gamesFor = (skillId: string): GameId[] => FOR[skillId] ?? [];
export const gameFor = (skillId: string, level: number): GameId | null => { const g = gamesFor(skillId); return g.length ? g[(level - 1) % g.length] : null; };
export const skillsFor = (game: GameId) => Object.keys(FOR).filter((k) => FOR[k].includes(game));

/** The line shown above each game: what you're here to do. */
export const ASK: Record<GameId, string> = {
  typer: "Catch the signal before it lands.",
  chef: "Cook the mix that fits.",
  snake: "Grow your tail. Then grow it faster.",
  runner: "Run through the right answer.",
  book: "You're the exchange. Fill the order.", forge: "Turn the day into one candle.", stops: "Plan the trade before you place it.", timing: "Can you beat just holding on?", payoff: "Build the position that matches the line.", tightrope: "Keep your risk level.", drop: "Drop 140 futures.", crowd: "How many alarms are real?", cloud: "Read the cloud.", stakes: "Bet to survive.",
  lineup: "Line them up.", pile: "Guess the pile.", pour: "Pour the money down.", paycheck: "Make it to the end of the month.", avalanche: "Kill the debt cheaply.", books: "Balance the books.", seesaw: "Tip the rate seesaw.", banker: "Run the central bank.", belief: "What does the price believe?", inbox: "Spot the scam.",
  flight: "Fly through the right answer.", whack: "Whack the bad ones.", slice: "Slice the extras.", flip: "Find the pairs.", merge: "Double your money.", tower: "Build high. Don't fall.", bubble: "Get out before it pops.", beat: "Buy on the beat.", miner: "Mine the block.", audit: "Find the lie.", line: "Draw the hidden line.", split: "Cut the right slice.", tug: "Pull them into the mud.",
};

/** How to play, in one or two plain sentences. */
export const HOW: Record<GameId, string> = {
  typer: "Type each falling piece, or tap its key. Then see what your signal really does.",
  chef: "Read what they need. Add ten scoops, then serve before they lose patience.",
  snake: "Swipe to steer. Eat coins, dodge fees, and bank your tail before you trip on it.",
  runner: "Swipe to change lanes and jump. Dodge bears, grab coins, run through the right gate.",
  tug: "Tap the right answer to pull. A wrong one lets them pull you.", flight: "Hold to rise, let go to fall. Fly through the right answer and grab the coins.", bubble: "Hold the button and your money grows. Let go before it pops, or it's gone.", slice: "Swipe through things you don't really need. Leave rent, food and medicine alone.",
  tower: "Tap to drop each block of borrowed money. Stop while the tower can still survive a shake.", beat: "Tap each time a dot crosses the line. Every tap buys $100 worth.", miner: "Keep guessing until the code starts with a zero. Then find what a cheat would break.", merge: "Swipe to slide the piles. Two equal piles join and double.",
  audit: "Add up the lines. One total is wrong. Tap it.", whack: "Tap the sneaky fees when they pop up. Don't hit the good ones.", line: "Drag the line until it touches the turning points. Prices tend to turn there again.", split: "Drag the slice until it matches what they really own.", flip: "Turn over two cards at a time. Match each word with its meaning.",
  drop: "Watch the balls pile up, then judge how often the bet pays.", banker: "Slide the interest rate. Keep prices calm without losing jobs.", payoff: "Tap the pieces until your solid line matches the dotted one.", timing: "Get out before the drops and back in before the rises. Can you beat doing nothing?", book: "Tap the best price first, until the whole order is filled.",
  tightrope: "Slide your shares up and down to keep the beam level.", inbox: "Tap the parts that feel wrong. Then decide if it's a scam.", forge: "Watch one day of prices. Then shape the candle to match it.", seesaw: "When rates go up, bond prices go down. Drag the plank to where the price lands.", crowd: "Guess how many of the alarms are real. It's usually fewer than you'd think.",
  stops: "Choose where you'd give up and where you'd cash in. Then let it run.", belief: "Slide until the bars add up to the share price.", paycheck: "Tap the jars to hand out 20 coins. Then see if you get through the month.", pour: "Fill the first layer, then the next, until nothing is left.", avalanche: "Tap a debt to throw your spare cash at it. Clear them all for the least interest.",
  books: "Swipe left if the company owns it, right if it owes it.", cloud: "Look at the dots. Do the two things move together, apart, or neither?", stakes: "Choose how much to bet, then flip. Grow your money without going broke.", pile: "Guess how big the pile gets. Then watch the years go by.", lineup: "Drag the cards into the right order.",
};

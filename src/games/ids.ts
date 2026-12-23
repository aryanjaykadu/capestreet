/** Which hands-on game belongs to which skill. Kept free of React so lessons can be built and tested without it. */
export type GameId = "book" | "forge" | "stops" | "timing" | "payoff" | "tightrope" | "drop" | "crowd" | "cloud" | "stakes" | "lineup" | "pile" | "pour" | "paycheck" | "avalanche" | "books" | "seesaw" | "banker" | "belief" | "inbox"
  | "flight" | "whack" | "slice" | "flip" | "merge" | "tower" | "bubble" | "beat" | "miner" | "audit" | "line" | "split";

const FOR: Record<string, GameId[]> = {
  "money.inflation": ["pile", "lineup"], "money.compound": ["pile", "merge"], "money.debt": ["avalanche", "pile"], "money.budget": ["paycheck", "slice"], "money.index": ["timing", "pile", "beat"], "money.fees": ["pile", "whack"], "money.tax": ["pour"], "money.retire": ["pile", "timing"], "money.loans": ["lineup", "avalanche", "pile"], "money.behave": ["timing", "paycheck"],
  "stocks.basics": ["lineup", "book"], "stocks.orders": ["book"], "stocks.statements": ["books", "audit"], "stocks.pe": ["lineup", "belief"], "stocks.dcf": ["belief"], "stocks.cape": ["belief", "timing"], "stocks.dividends": ["lineup", "pile"], "stocks.candles": ["forge"], "stocks.short": ["stops"], "stocks.beta": ["cloud"],
  "options.calls": ["payoff"], "options.puts": ["payoff"], "options.value": ["drop"], "options.parity": ["payoff"], "options.greeks": ["tightrope"], "options.iv": ["drop", "payoff"], "options.spreads": ["payoff"], "options.hedge": ["payoff", "tightrope"], "options.pricing": ["drop", "payoff"], "options.risk": ["payoff", "tightrope"],
  "quant.ev": ["drop", "stakes"], "quant.prob": ["drop", "crowd"], "quant.bayes": ["crowd"], "quant.stats": ["drop"], "quant.sharpe": ["lineup", "cloud"], "quant.corr": ["cloud"], "quant.kelly": ["stakes"], "quant.mm": ["book", "tightrope"], "quant.strategy": ["stops", "timing", "drop"], "quant.infer": ["drop", "crowd"],
  "economy.bonds": ["seesaw"], "economy.duration": ["seesaw", "lineup"], "economy.curve": ["lineup", "seesaw"], "economy.central": ["banker"], "economy.cpi": ["banker", "pile"], "economy.gdp": ["banker"], "economy.fx": ["lineup", "banker"], "economy.credit": ["pour", "lineup"], "economy.crises": ["timing", "pour"], "economy.commod": ["cloud", "banker"],
  "risk.sizing": ["stops", "stakes"], "risk.drawdown": ["pile", "drop"], "risk.var": ["drop"], "risk.leverage": ["stops", "pile", "tower"], "risk.bitcoin": ["inbox", "lineup"], "risk.crypto": ["lineup", "inbox"], "risk.exec": ["book"], "risk.hedging": ["tightrope", "payoff", "cloud"], "risk.scams": ["inbox"], "risk.plan": ["paycheck", "timing"],
  "india.sip": ["beat", "merge"], "india.tax": ["flight", "pour"], "india.safe": ["pile", "flip"], "india.pay": ["whack", "inbox"], "india.ipo": ["flip", "book"], "india.markets": ["flight", "timing"],
  "crypto.chain": ["miner"], "crypto.keys": ["flip", "inbox"], "crypto.supply": ["merge", "flip"], "crypto.stable": ["bubble", "flip"], "crypto.defi": ["whack", "tower"], "crypto.tokens": ["bubble", "inbox"],
  "charts.trend": ["line", "forge"], "charts.levels": ["line", "stops"], "charts.average": ["flip", "line"], "charts.momentum": ["bubble", "line"], "charts.volume": ["book", "flip"], "charts.proof": ["drop", "crowd"],
  "accounts.income": ["audit", "books"], "accounts.balance": ["books", "audit"], "accounts.cash": ["audit", "flip"], "accounts.margins": ["lineup", "audit"], "accounts.returns": ["tower", "flip"], "accounts.flags": ["audit", "inbox"],
  "startups.unit": ["flight", "flip"], "startups.runway": ["flight", "paycheck"], "startups.value": ["split"], "startups.dilute": ["split", "flip"], "startups.terms": ["split", "pour"], "startups.growth": ["merge", "flip"],
  "mindset.loss": ["stakes", "timing"], "mindset.anchor": ["whack", "flip"], "mindset.sure": ["crowd", "stakes"], "mindset.herd": ["bubble", "timing"], "mindset.sunk": ["flip", "tower"], "mindset.habits": ["slice", "paycheck"],
};
export const gamesFor = (skillId: string): GameId[] => FOR[skillId] ?? [];
export const gameFor = (skillId: string, level: number): GameId | null => { const g = gamesFor(skillId); return g.length ? g[(level - 1) % g.length] : null; };
export const skillsFor = (game: GameId) => Object.keys(FOR).filter((k) => FOR[k].includes(game));

/** The line shown above each game: what you're here to do. */
export const ASK: Record<GameId, string> = {
  book: "You're the exchange. Fill the order.", forge: "Turn the day into one candle.", stops: "Plan the trade before you place it.", timing: "Can you beat just holding on?", payoff: "Build the position that matches the line.", tightrope: "Keep your risk level.", drop: "Drop 140 futures.", crowd: "How many alarms are real?", cloud: "Read the cloud.", stakes: "Bet to survive.",
  lineup: "Line them up.", pile: "Guess the pile.", pour: "Pour the money down.", paycheck: "Make it to the end of the month.", avalanche: "Kill the debt cheaply.", books: "Balance the books.", seesaw: "Tip the rate seesaw.", banker: "Run the central bank.", belief: "What does the price believe?", inbox: "Spot the scam.",
  flight: "Fly through the right answer.", whack: "Whack the bad ones.", slice: "Slice the extras.", flip: "Find the pairs.", merge: "Double your money.", tower: "Build high. Don't fall.", bubble: "Get out before it pops.", beat: "Buy on the beat.", miner: "Mine the block.", audit: "Find the lie.", line: "Draw the hidden line.", split: "Cut the right slice.",
};

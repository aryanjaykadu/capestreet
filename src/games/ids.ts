/** Which hands-on game belongs to which skill. Kept free of React so lessons can be built and tested without it. */
export type GameId = "book" | "forge" | "stops" | "timing" | "payoff" | "tightrope" | "drop" | "crowd" | "cloud" | "stakes" | "lineup" | "pile" | "pour" | "paycheck" | "avalanche" | "books" | "seesaw" | "banker" | "belief" | "inbox";

const FOR: Record<string, GameId[]> = {
  "money.inflation": ["pile", "lineup"], "money.compound": ["pile"], "money.debt": ["avalanche", "pile"], "money.budget": ["paycheck"], "money.index": ["timing", "pile"], "money.fees": ["pile"], "money.tax": ["pour"], "money.retire": ["pile", "timing"], "money.loans": ["lineup", "avalanche", "pile"], "money.behave": ["timing", "paycheck"],
  "stocks.basics": ["lineup", "book"], "stocks.orders": ["book"], "stocks.statements": ["books"], "stocks.pe": ["lineup", "belief"], "stocks.dcf": ["belief"], "stocks.cape": ["belief", "timing"], "stocks.dividends": ["lineup", "pile"], "stocks.candles": ["forge"], "stocks.short": ["stops"], "stocks.beta": ["cloud"],
  "options.calls": ["payoff"], "options.puts": ["payoff"], "options.value": ["drop"], "options.parity": ["payoff"], "options.greeks": ["tightrope"], "options.iv": ["drop", "payoff"], "options.spreads": ["payoff"], "options.hedge": ["payoff", "tightrope"], "options.pricing": ["drop", "payoff"], "options.risk": ["payoff", "tightrope"],
  "quant.ev": ["drop", "stakes"], "quant.prob": ["drop", "crowd"], "quant.bayes": ["crowd"], "quant.stats": ["drop"], "quant.sharpe": ["lineup", "cloud"], "quant.corr": ["cloud"], "quant.kelly": ["stakes"], "quant.mm": ["book", "tightrope"], "quant.strategy": ["stops", "timing", "drop"], "quant.infer": ["drop", "crowd"],
  "economy.bonds": ["seesaw"], "economy.duration": ["seesaw", "lineup"], "economy.curve": ["lineup", "seesaw"], "economy.central": ["banker"], "economy.cpi": ["banker", "pile"], "economy.gdp": ["banker"], "economy.fx": ["lineup", "banker"], "economy.credit": ["pour", "lineup"], "economy.crises": ["timing", "pour"], "economy.commod": ["cloud", "banker"],
  "risk.sizing": ["stops", "stakes"], "risk.drawdown": ["pile", "drop"], "risk.var": ["drop"], "risk.leverage": ["stops", "pile"], "risk.bitcoin": ["inbox", "lineup"], "risk.crypto": ["lineup", "inbox"], "risk.exec": ["book"], "risk.hedging": ["tightrope", "payoff", "cloud"], "risk.scams": ["inbox"], "risk.plan": ["paycheck", "timing"],
};
export const gamesFor = (skillId: string): GameId[] => FOR[skillId] ?? [];
export const gameFor = (skillId: string, level: number): GameId | null => { const g = gamesFor(skillId); return g.length ? g[(level - 1) % g.length] : null; };
export const skillsFor = (game: GameId) => Object.keys(FOR).filter((k) => FOR[k].includes(game));

/** The line shown above each game: what you're here to do. */
export const ASK: Record<GameId, string> = {
  book: "You're the exchange. Fill the order.", forge: "Turn the day into one candle.", stops: "Plan the trade before you place it.", timing: "Can you beat just holding on?", payoff: "Build the position that matches the line.", tightrope: "Keep your risk level.", drop: "Drop 140 futures.", crowd: "How many alarms are real?", cloud: "Read the cloud.", stakes: "Bet to survive.",
  lineup: "Line them up.", pile: "Guess the pile.", pour: "Pour the money down.", paycheck: "Make it to the end of the month.", avalanche: "Kill the debt cheaply.", books: "Balance the books.", seesaw: "Tip the rate seesaw.", banker: "Run the central bank.", belief: "What does the price believe?", inbox: "Spot the scam.",
};

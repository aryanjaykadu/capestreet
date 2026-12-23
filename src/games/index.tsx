import { lazy, type FC } from "react";
import type { Hue } from "../data/course";
import type { GameId } from "./ids";
import type { GameProps } from "./kit";

export interface GameDef { id: GameId; name: string; line: string; learn: string; track: string; hue: Hue; View: FC<GameProps>; }
const from = <K extends string>(load: () => Promise<Record<K, FC<GameProps>>>, k: K) => lazy(() => load().then((m) => ({ default: m[k] })));
const market = () => import("./market"), options = () => import("./options"), data = () => import("./data"), money = () => import("./money"), macro = () => import("./macro");

export const GAMES: GameDef[] = [
  { id: "drop", name: "Drop zone", line: "Rain 140 futures and price the bet", learn: "Expected value, options and tail risk", track: "quant", hue: "lilac", View: from(options, "DropZone") },
  { id: "banker", name: "Central banker", line: "One lever. A whole economy.", learn: "Inflation, jobs and interest rates", track: "economy", hue: "mint", View: from(macro, "Banker") },
  { id: "payoff", name: "Payoff builder", line: "Stack options until the lines meet", learn: "Calls, puts and spreads", track: "options", hue: "magenta", View: from(options, "Payoff") },
  { id: "timing", name: "Beat the market", line: "Real history. You don't know the year.", learn: "Why time in the market wins", track: "money", hue: "pink", View: from(market, "Timing") },
  { id: "book", name: "Fill the order", line: "Be the stock exchange", learn: "Bids, asks, limits and slippage", track: "stocks", hue: "blue", View: from(market, "Book") },
  { id: "tightrope", name: "Delta tightrope", line: "Hedge while the price wobbles", learn: "Delta, gamma and hedging", track: "options", hue: "magenta", View: from(options, "Tightrope") },
  { id: "inbox", name: "Scam inbox", line: "Tap the lies before they cost you", learn: "Fraud, pressure and fake returns", track: "risk", hue: "butter", View: from(macro, "Inbox") },
  { id: "forge", name: "Candle forge", line: "Hammer a day into one candle", learn: "Open, high, low and close", track: "stocks", hue: "blue", View: from(market, "Forge") },
  { id: "seesaw", name: "Rate seesaw", line: "Tip rates, feel bonds move", learn: "Bond prices and duration", track: "economy", hue: "mint", View: from(macro, "Seesaw") },
  { id: "crowd", name: "False alarm", line: "400 dots and one shaky test", learn: "Base rates and Bayes", track: "quant", hue: "lilac", View: from(data, "Crowd") },
  { id: "stops", name: "Plan the trade", line: "Drag the stop, then let it run", learn: "Position size and risk", track: "risk", hue: "butter", View: from(market, "Stops") },
  { id: "belief", name: "Priced in", line: "Work out what a price expects", learn: "Discounted cash flow, backwards", track: "stocks", hue: "blue", View: from(macro, "Belief") },
  { id: "paycheck", name: "Make rent", line: "Twenty coins, five jars, real life", learn: "Budgets and safety nets", track: "money", hue: "pink", View: from(money, "Paycheck") },
  { id: "pour", name: "Who gets paid", line: "Pour cash through the layers", learn: "Bankruptcy order and tax bands", track: "economy", hue: "mint", View: from(money, "Pour") },
  { id: "avalanche", name: "Kill the debt", line: "Pick a debt. Hit it hard.", learn: "Interest and payoff order", track: "money", hue: "pink", View: from(money, "Avalanche") },
  { id: "books", name: "Balance the books", line: "Catch what falls on the right side", learn: "Assets, debts and equity", track: "stocks", hue: "blue", View: from(money, "Books") },
  { id: "cloud", name: "Read the cloud", line: "Guess the link between two things", learn: "Correlation and beta", track: "quant", hue: "lilac", View: from(data, "Cloud") },
  { id: "stakes", name: "Bet to survive", line: "A winning coin can still ruin you", learn: "Kelly and bet sizing", track: "risk", hue: "butter", View: from(data, "Stakes") },
  { id: "pile", name: "Guess the pile", line: "Drag the bar, then run the years", learn: "Compounding, fees and inflation", track: "money", hue: "pink", View: from(money, "Pile") },
  { id: "lineup", name: "Line them up", line: "Drag the cards into order", learn: "Comparing value, risk and cost", track: "quant", hue: "lilac", View: from(data, "Lineup") },
];
export const gameById = (id: string) => GAMES.find((g) => g.id === id);

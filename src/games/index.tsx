import { lazy, type FC } from "react";
import type { Hue } from "../data/course";
import type { GameId } from "./ids";
import type { GameProps } from "./kit";

export interface GameDef { id: GameId; name: string; line: string; learn: string; track: string; hue: Hue; View: FC<GameProps>; }
const from = <K extends string>(load: () => Promise<Record<K, FC<GameProps>>>, k: K) => lazy(() => load().then((m) => ({ default: m[k] })));
const market = () => import("./market"), options = () => import("./options"), data = () => import("./data"), money = () => import("./money"), macro = () => import("./macro"), action = () => import("./action"), nerve = () => import("./nerve"), craft = () => import("./craft"), runner = () => import("./Runner"), snake = () => import("./Snake"), chef = () => import("./Chef"), typer = () => import("./Typer"), tug = () => import("./Tug");

export const GAMES: GameDef[] = [
  { id: "typer", name: "Alpha typer", line: "Type a trading idea out of the sky", learn: "Writing real trading signals", track: "alphas", hue: "rose", View: from(typer, "Typer") },
  { id: "chef", name: "Portfolio kitchen", line: "Hungry customers, ten scoops, no time", learn: "Mixing shares, bonds, gold and cash", track: "risk", hue: "coral", View: from(chef, "Chef") },
  { id: "snake", name: "Compound snake", line: "Your tail earns interest on itself", learn: "Compounding, fees and when to bank", track: "money", hue: "moss", View: from(snake, "Snake") },
  { id: "runner", name: "Bull run", line: "Three lanes, angry bears, quick answers", learn: "Market words and quick sums, at a sprint", track: "stocks", hue: "sky", View: from(runner, "Runner") },
  { id: "tug", name: "Tug of war", line: "Right answers pull. Wrong ones slip.", learn: "A bit of everything, in quick easy questions", track: "economy", hue: "violet", View: from(tug, "Tug") },
  { id: "flight", name: "Cape run", line: "Fly through the right answer", learn: "Quick money sums, without a calculator", track: "india", hue: "ember", View: from(action, "Flight") },
  { id: "bubble", name: "Ride the bubble", line: "Hold on, but not too long", learn: "Bubbles, greed and selling rules", track: "mindset", hue: "plum", View: from(nerve, "Bubble") },
  { id: "slice", name: "Slice", line: "Cut the extras in mid-air", learn: "Needs, wants and a budget that works", track: "money", hue: "pink", View: from(action, "Slicer") },
  { id: "tower", name: "Leverage tower", line: "Stack borrowed money, then hold your breath", learn: "Why leverage falls over", track: "risk", hue: "butter", View: from(nerve, "Tower") },
  { id: "beat", name: "Buy on the beat", line: "A rhythm game for your savings", learn: "Regular investing and average cost", track: "india", hue: "ember", View: from(nerve, "Beat") },
  { id: "miner", name: "Mine the block", line: "Hunt for zeros, then catch a forger", learn: "Hashes, mining and why chains hold", track: "crypto", hue: "violet", View: from(craft, "Miner") },
  { id: "merge", name: "Double up", line: "Merge piles until one is huge", learn: "Doubling and the rule of 72", track: "startups", hue: "teal", View: from(nerve, "Merge") },
  { id: "audit", name: "Cook the books", line: "One total is a lie. Find it.", learn: "How company accounts add up", track: "accounts", hue: "lime", View: from(craft, "Audit") },
  { id: "whack", name: "Whack the fee", line: "Hit the sneaky ones, spare the rest", learn: "Hidden fees, scams and pressure tricks", track: "money", hue: "pink", View: from(action, "Whack") },
  { id: "line", name: "Draw the line", line: "Find the hidden floor", learn: "Support, resistance and breakouts", track: "charts", hue: "navy", View: from(craft, "DrawLine") },
  { id: "split", name: "Cut the pie", line: "Who owns what after the deal?", learn: "Valuation, dilution and payouts", track: "startups", hue: "teal", View: from(craft, "CutPie") },
  { id: "flip", name: "Flip", line: "Match words with what they mean", learn: "The language of money", track: "mindset", hue: "plum", View: from(action, "Flip") },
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

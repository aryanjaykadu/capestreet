import { TRACKS } from "../tracks";
import { ALPHA_TASKS, PY_TASKS } from "./totals";
import type { Hue } from "../data/course";

/** Three jobs, broken into things you can actually do here. Every line is measured from real progress, never from time spent. */
export interface Facts { done: Record<string, number>; code: number; alphas: number; signals: number; rank: number; trades: number; closed: number; stars: number; cases: number; acts: string[]; arena: number; }
export interface Need { say: string; have: number; goal: number; go: { at: "level"; id: string } | { at: "tab"; tab: "lab" | "arcade" | "trade" | "act" }; }
export interface Stage { name: string; why: string; needs: (f: Facts) => Need[]; }
export interface Path { id: "quant" | "trader" | "founder"; name: string; line: string; hue: Hue; /** What finishing it does and doesn't mean. */ honest: string; stages: Stage[]; }
const name = (id: string) => TRACKS.flatMap((t) => t.skills).find((s) => s.id === id)!.name;
export const cleared = (f: Facts, skill: string) => { let n = 0; for (let i = 1; i <= 20; i++) if (`${skill}:${i}` in f.done) n++; return n; };
const learn = (skill: string, goal: number) => (f: Facts): Need => { const have = cleared(f, skill); let n = 1; while (n < 20 && `${skill}:${n}` in f.done) n++; return { say: `${name(skill)}, ${goal} levels`, have: Math.min(have, goal), goal, go: { at: "level", id: `${skill}:${n}` } }; };
const lab = (say: string, have: (f: Facts) => number, goal: number) => (f: Facts): Need => ({ say, have: Math.min(goal, have(f)), goal, go: { at: "tab", tab: "lab" } });
const tab = (say: string, have: (f: Facts) => number, goal: number, t: "arcade" | "trade" | "act") => (f: Facts): Need => ({ say, have: Math.min(goal, have(f)), goal, go: { at: "tab", tab: t } });
const all = (...l: ((f: Facts) => Need)[]) => (f: Facts) => l.map((x) => x(f));
const py = (n: number) => lab(`${n} Python challenges`, (f) => f.code, n), alpha = (n: number) => lab(`${n} alpha missions`, (f) => f.alphas, n);

export const PATHS: Path[] = [
  { id: "quant", name: "Quant engineer", line: "Find an edge, prove it, and write the code.", hue: "lilac", honest: "Finish this and you'll hold your own in a first quant or data interview. Firms will also want university-level maths, bigger projects and practice under pressure, so keep building after the badge.", stages: [
    { name: "Think in odds", why: "Every quant job starts with expected value.", needs: all(learn("quant.ev", 8), learn("quant.prob", 8), learn("quant.stats", 8)) },
    { name: "Write code", why: "An idea you can't code is an opinion.", needs: all(py(12), learn("quant.bayes", 6)) },
    { name: "Know the market", why: "Clever maths on a market you don't understand loses money politely.", needs: all(learn("stocks.basics", 8), learn("charts.average", 6), learn("risk.sizing", 8), py(18)) },
    { name: "Build signals", why: "This is the daily work: test, doubt, improve.", needs: all(alpha(8), learn("quant.sharpe", 10), learn("quant.corr", 10), learn("quant.infer", 10)) },
    { name: "Run your own fund", why: "Several honest ideas beat one brilliant one.", needs: all(alpha(ALPHA_TASKS), lab("3 saved signals", (f) => f.signals, 3), py(PY_TASKS), learn("options.pricing", 8)) },
    { name: "Face the interview", why: "Knowing it is half. Saying it under pressure is the other half.", needs: all(tab("Quant interview in Role play", (f) => +f.acts.includes("quant"), 1, "act"), lab("Score 12 in the Probability arena", (f) => f.arena, 12), tab("Reach Gold in ranked", (f) => f.rank, 1200, "arcade")) } ] },
  { id: "trader", name: "Stock trader", line: "Size it, plan it, and survive being wrong.", hue: "blue", honest: "This teaches the habits that keep people in the game. It can't promise profits. Most day traders lose money, and years of steady practice results should come before any real rupee.", stages: [
    { name: "How it works", why: "Know what you're buying and what it costs to buy it.", needs: all(learn("stocks.basics", 10), learn("stocks.orders", 8), learn("money.fees", 5)) },
    { name: "Read the price", why: "Charts show what people did. Learn what they can't show.", needs: all(learn("charts.trend", 8), learn("charts.levels", 8), learn("charts.volume", 6), learn("charts.proof", 6)) },
    { name: "Stay alive", why: "Size decides how long you last, more than picking does.", needs: all(learn("risk.sizing", 12), learn("risk.drawdown", 8), learn("risk.leverage", 8), learn("mindset.loss", 6)) },
    { name: "Trade it", why: "Practice money, real prices, real charges.", needs: all(tab("30 practice trades", (f) => f.trades, 30, "trade"), tab("10 trades closed", (f) => f.closed, 10, "trade"), learn("risk.plan", 10)) },
    { name: "Know the company", why: "A price means nothing without a business behind it.", needs: all(learn("stocks.pe", 10), learn("accounts.income", 8), learn("accounts.flags", 8), learn("stocks.statements", 8)) },
    { name: "Test yourself", why: "Rules you haven't tested are superstitions.", needs: all(py(12), alpha(5), tab("Close 3 case files", (f) => f.cases, 3, "arcade"), tab("Reach Gold in ranked", (f) => f.rank, 1200, "arcade")) } ] },
  { id: "founder", name: "Founder", line: "Build it, sell it, and don't run out of money.", hue: "teal", honest: "You'll read a term sheet, know your numbers and see trouble coming. Only talking to customers and shipping something real can teach you the rest. Start that this week, alongside this.", stages: [
    { name: "Does it make money?", why: "Losing on every sale doesn't get better with more sales.", needs: all(learn("startups.unit", 10), learn("accounts.margins", 8), learn("accounts.income", 6)) },
    { name: "Stay alive", why: "Running out of cash is how nearly all of them end.", needs: all(learn("startups.runway", 10), learn("accounts.cash", 8), lab("Survive 24 months in Founder", (f) => +(f.stars >= 1), 1)) },
    { name: "Grow it", why: "Keeping customers is cheaper than finding them.", needs: all(learn("startups.growth", 12), learn("mindset.anchor", 6), lab("Two stars in Founder", (f) => f.stars, 2)) },
    { name: "Raise money", why: "Know what you're giving away before you're offered it.", needs: all(learn("startups.value", 10), learn("startups.dilute", 10), learn("startups.terms", 10)) },
    { name: "Read your own data", why: "A founder who can check a number doesn't need to trust one.", needs: all(py(8), learn("quant.stats", 6), learn("accounts.balance", 6)) },
    { name: "Pitch", why: "If you can't explain it to a bear, you can't sell it to anyone.", needs: all(tab("Pitch in Role play", (f) => +f.acts.includes("pitch"), 1, "act"), lab("Three stars in Founder", (f) => f.stars, 3), learn("economy.central", 5)) } ] },
];
export const pathById = (id: string) => PATHS.find((p) => p.id === id);
export interface Progress { stages: { needs: Need[]; share: number; ok: boolean }[]; share: number; at: number; done: boolean; }
export function progressOf(p: Path, f: Facts): Progress { const stages = p.stages.map((s) => { const needs = s.needs(f), share = needs.reduce((n, x) => n + x.have / x.goal, 0) / needs.length; return { needs, share, ok: needs.every((x) => x.have >= x.goal) }; }), at = stages.findIndex((s) => !s.ok); return { stages, share: stages.reduce((n, s) => n + s.share, 0) / stages.length, at: at < 0 ? stages.length - 1 : at, done: at < 0 }; }

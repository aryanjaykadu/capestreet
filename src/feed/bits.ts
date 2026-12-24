import type { Who } from "../components/Cast";
import type { Rng } from "../tracks/kit";
import { nn } from "../tracks/kit";

/** What a card holds. Everything is plain JSON, so a saved card stays exactly as it was. */
export type Body =
  | { k: "story"; steps: [text: string, pic: string][] }
  | { k: "choice"; q: string; opts: string[]; a: number; why: string }
  | { k: "truth"; line: string; yes: boolean; why: string }
  | { k: "word"; word: string; means: string }
  | { k: "who"; who: [Who, Who]; lines: [string, string]; a: number; why: string }
  | { k: "catch"; who: Who; lines: string[]; a: number; why: string }
  | { k: "odd"; q: string; opts: string[]; a: number; why: string }
  | { k: "bigger"; q: string; sides: [Side, Side]; a: number; why: string }
  | { k: "number"; q: string; min: number; max: number; step: number; start: number; truth: number; near: number; pre: string; post: string; why: string }
  | { k: "sum"; q: string; opts: string[]; a: number; why: string }
  | { k: "case"; title: string; year: string; place: string; beats: string[]; q: string; opts: string[]; a: number; why: string }
  | { k: "picture"; line: string; pics: [string, string]; a: number; why: string }
  | { k: "hold"; start: number; rate: number; sign: string; why: string }
  | { k: "top"; line: number[]; why: string };
export interface Side { label: string; n: number; show: string; }
export type Kind = Body["k"];

/** A hand-made card. `fact` is what it teaches, so the same thing never comes up twice in one sitting. */
export interface Bit { fact: string; skill: string; make: (r: Rng) => Body; }

const usd = (n: number) => `$${nn(n, n % 1 ? 2 : 0)}`, inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const cat = (skill: string, fact: string, who: Who, lines: string[], a: number, why: string): Bit => ({ skill, fact: `catch/${fact}`, make: () => ({ k: "catch", who, lines, a, why }) });
const odd = (skill: string, fact: string, q: string, right: string, rest: string[], why: string): Bit => ({ skill, fact: `odd/${fact}`, make: (r) => { const opts = r.mix([right, ...rest]); return { k: "odd", q, opts, a: opts.indexOf(right), why }; } });
const big = (skill: string, fact: string, x: Side, y: Side, why: string, q = "Which is bigger?"): Bit => ({ skill, fact: `bigger/${fact}`, make: (r) => { const sides = r.n() < 0.5 ? [x, y] as [Side, Side] : [y, x] as [Side, Side]; return { k: "bigger", q, sides, a: sides[0].n > sides[1].n ? 0 : 1, why }; } });
const num = (skill: string, fact: string, q: string, truth: number, max: number, step: number, near: number, pre: string, post: string, why: string): Bit => ({ skill, fact: `number/${fact}`, make: () => ({ k: "number", q, min: 0, max, step, start: Math.round((max * (truth > max / 2 ? 0.2 : 0.8)) / step) * step, truth, near, pre, post, why }) });
/** A sum small enough to do in your head. */
const sum = (skill: string, fact: string, f: (r: Rng) => { q: string; a: number; wrong: number[]; show: (n: number) => string; why: string }): Bit => ({ skill, fact: `sum/${fact}`, make: (r) => { const { q, a, wrong, show, why } = f(r), spare = [a * 2, a + 10, a * 3, a + 7], out: number[] = []; for (const x of [...wrong, ...spare]) if (out.length < 3 && x > 0 && x !== a && !out.includes(x)) out.push(x); const opts = r.mix([a, ...out]); return { k: "sum", q, opts: opts.map(show), a: opts.indexOf(a), why }; } });
const story = (skill: string, id: string, title: string, year: string, place: string, beats: [string, string, string], q: string, right: string, wrong: string[], why: string): Bit => ({ skill, fact: `case/${id}`, make: (r) => { const opts = r.mix([right, ...wrong]); return { k: "case", title, year, place, beats, q, opts, a: opts.indexOf(right), why }; } });

export const BITS: Bit[] = [
  /* Someone says three things, and one of them is wrong. */
  cat("money.compound", "ten-twice", "duck", ["My $100 grows 10% a year.", "After one year I have $110.", "After two years I have exactly $120."], 2, "It's $121. In year two, the first $10 grows as well."),
  cat("risk.drawdown", "half-back", "cat", ["This share fell from $100 to $50.", "Now it goes up 50%.", "So it's back to $100."], 2, "50% of $50 is $25. It's only back to $75."),
  cat("stocks.statements", "sales-profit", "hog", ["I sold ₹5,000 of cakes.", "Making them cost me ₹4,000.", "So my profit is ₹5,000."], 2, "Take the costs off first. The profit is ₹1,000."),
  cat("india.pay", "pin", "cat", ["Someone wants to send me money on UPI.", "They asked me to type my PIN.", "So I'll type it to get paid."], 2, "A PIN only sends money out. You never need one to get paid."),
  cat("mindset.anchor", "sale", "hog", ["The shop says it was $100, now $60.", "Not buying it costs me $40.", "I should ask if I'd want it at $60."], 1, "Not buying it costs you nothing. You keep all $60."),
  cat("money.inflation", "slower", "vix", ["Prices rose 6% last year and 3% this year.", "So things are cheaper now.", "Prices went up both times."], 1, "They're still rising, only more slowly."),
  cat("money.inflation", "savings-lag", "nana", ["Prices went up 5% this year.", "My savings grew by 2%.", "So now I can buy more than before."], 2, "Prices ran ahead of the savings, so the money buys less."),
  cat("stocks.basics", "one-share", "duck", ["I bought one share.", "The company has 1,000 shares.", "So half of the company is mine."], 2, "One out of 1,000 is a tiny slice, but it's really theirs."),
  cat("stocks.basics", "cheap-share", "duck", ["A share is one slice of a company.", "A $5 share is always a better deal than a $500 one.", "It matters how many slices there are."], 1, "The price of one slice tells you nothing about the whole pizza."),
  cat("money.debt", "smallest", "hog", ["I owe $500 on my card.", "I paid the smallest amount they allow.", "So there's no more interest to pay."], 2, "Interest keeps growing on whatever you still owe."),
  cat("money.index", "one-fails", "grizz", ["My fund owns 500 companies.", "One of them went broke.", "So my fund is worth nothing now."], 2, "It was one small piece out of 500."),
  cat("risk.scams", "certain", "cat", ["They'll double my money in a week.", "They promise nothing can go wrong.", "So it must be safe."], 2, "Nobody can promise that. A big gain with no risk is the oldest trick there is."),
  cat("economy.bonds", "own-lend", "nana", ["I lent the government $100.", "It pays me $5 a year.", "So I own a part of the government."], 2, "Lending makes you a lender, not an owner. You get the $100 back at the end."),
  cat("quant.prob", "due", "sigma", ["This coin is fair.", "It landed on heads five times in a row.", "So tails has a better chance next."], 2, "The coin has no memory. It's still 1 in 2."),
  cat("money.budget", "leftover", "hog", ["I'll spend first this month.", "Then I'll save whatever is left.", "That way I'll surely save a lot."], 2, "There's usually nothing left by then. Save first, on payday."),
  cat("mindset.sunk", "ticket", "cat", ["I paid $10 for this film.", "It's awful.", "If I leave, I lose the $10."], 2, "The $10 is gone either way. Leaving saves an hour."),

  /* Spot the odd one out */
  odd("risk.scams", "flags", "Three of these are signs of a trick. Which one isn't?", "Take your time and read it first", ["Only today, so hurry", "You can't lose", "Don't tell anyone about this"], "Real offers can wait while you think."),
  odd("money.budget", "needs", "Three of these are needs. Which one is a want?", "A new game", ["Rent", "Food", "Medicine"], "You can wait for a game. You can't wait for dinner."),
  odd("accounts.balance", "owe", "Three of these are things you own. Which one do you owe?", "A loan", ["A bike", "Savings", "A phone"], "A loan has to be paid back, so it counts against you."),
  odd("quant.prob", "half", "Three of these are the same chance. Which one isn't?", "1 out of 5", ["Half the time", "50%", "1 out of 2"], "1 out of 5 is 20%. The others are all a half."),
  odd("stocks.statements", "costs", "You run a lemonade stand. Which one isn't a cost?", "The money customers pay you", ["Lemons", "Paper cups", "Sugar"], "That's money coming in. The other three are money going out."),
  odd("money.inflation", "price-up", "Three of these can push a price up. Which one can't?", "Fewer people want it", ["More people want it", "There's less of it to sell", "It costs more to make"], "When fewer people want something, sellers often have to ask for less."),
  odd("money.compound", "grow", "Three of these help savings grow. Which one doesn't?", "Taking the money out every year", ["Starting early", "Leaving the growth in", "Adding a bit each month"], "What you take out can't grow any more."),
  odd("stocks.basics", "company-cash", "Three of these bring cash to a company. Which one doesn't?", "Its share price going up", ["Selling things", "Borrowing", "Selling brand new shares"], "A higher price makes the owners richer. No cash lands at the company."),
  odd("india.pay", "secret", "Three of these must stay secret. Which one can you share?", "Your UPI ID", ["Your PIN", "A code sent to your phone", "Your card's CVV number"], "A UPI ID only lets people pay you, like an address."),

  /* Which is bigger? Every number is worked out here, so none can drift. */
  big("money.compound", "penny", { label: "1 cent today, doubling every day, on day 30", n: 0.01 * 2 ** 29, show: usd(0.01 * 2 ** 29) }, { label: "$1 million right now", n: 1e6, show: usd(1e6) }, "Doubling looks silly for weeks, and then it explodes."),
  big("money.budget", "daily", { label: "₹100 a day for 30 days", n: 3000, show: inr(3000) }, { label: "₹2,500 once", n: 2500, show: inr(2500) }, "₹100 × 30 = ₹3,000. Small daily amounts add up fast."),
  big("money.budget", "percent", { label: "10% of ₹1,000", n: 100, show: inr(100) }, { label: "₹90", n: 90, show: inr(90) }, "For 10%, take one zero off. ₹1,000 becomes ₹100."),
  big("mindset.anchor", "two-sales", { label: "20% off, then another 20% off", n: 36, show: "36% off" }, { label: "40% off, once", n: 40, show: "40% off" }, "The second 20% comes off a smaller price, so together they're only 36%.", "Which saves you more?"),
  big("money.compound", "twenty", { label: "$100 growing 10% a year for 20 years", n: 100 * 1.1 ** 20, show: usd(Math.round(100 * 1.1 ** 20)) }, { label: "$500 in a drawer", n: 500, show: usd(500) }, "It earns on its own earnings for 20 years. A drawer earns nothing."),
  big("risk.drawdown", "up-down", { label: "$100 that rises 50%, then falls 50%", n: 75, show: usd(75) }, { label: "$100 that never moves", n: 100, show: usd(100) }, "$100 becomes $150. Half of $150 is gone, so $75 is left.", "Which ends with more?"),
  big("india.markets", "lakh", { label: "1 million", n: 1e6, show: "10 lakh" }, { label: "5 lakh", n: 5e5, show: "5 lakh" }, "1 lakh is 100,000, so a million is 10 lakh."),
  big("money.debt", "monthly", { label: "Interest on $100 at 2% a month, for a year", n: 100 * 1.02 ** 12 - 100, show: usd(Math.round((100 * 1.02 ** 12 - 100) * 100) / 100) }, { label: "$24", n: 24, show: usd(24) }, "12 × 2 is 24, but each month also charges interest on the last one."),
  big("stocks.basics", "whole", { label: "10 shares at $5 each", n: 50, show: usd(50) }, { label: "2 shares at $20 each", n: 40, show: usd(40) }, "10 × $5 = $50, and 2 × $20 = $40. Count the slices, not only the price.", "Which company is worth more?"),

  /* Guess the number */
  num("money.budget", "snack", "You buy a $5 snack every day. What does that cost in a year?", 1825, 4000, 25, 200, "$", "", "$5 × 365 days = $1,825."),
  num("money.compound", "billion", "A million seconds is about 12 days. How many years is a billion seconds?", 32, 100, 1, 5, "", " years", "A billion is a thousand millions, so it's 12,000 days. That's about 32 years."),
  num("money.inflation", "burger", "A burger costs $5. Prices rise 5% every year. What does it cost in 20 years?", 13, 40, 1, 2, "$", "", "$5 × 1.05, twenty times over, is about $13.27."),
  num("money.fees", "one-percent", "A fund keeps 1% of your pile every year. How much of the pile has it kept after 30 years?", 26, 100, 1, 5, "", "%", "0.99 multiplied by itself 30 times is 0.74. So about 26% is gone."),
  num("money.compound", "double", "Money grows 8% a year. How many years until it doubles?", 9, 30, 1, 1, "", " years", "A quick trick: 72 ÷ 8 = 9 years."),
  num("money.compound", "thirty", "$1,000 grows 10% a year for 30 years. What does it become?", 17400, 40000, 200, 2500, "$", "", "$1,000 × 1.10, thirty times over, is about $17,449. Most of it arrives in the last ten years."),
  num("stocks.cape", "fall", "The 500 biggest US companies as a group fell between 2007 and 2009. By how much?", 57, 100, 1, 8, "", "%", "About 57% from top to bottom. It's rare, but it has happened."),
  num("accounts.flags", "satyam", "In 2009 an Indian company called Satyam admitted its cash was fake. Out of every ₹100 it claimed, how much didn't exist?", 94, 100, 1, 8, "₹", "", "About ₹94 of every ₹100. One question to the bank would have shown it."),

  /* Sums for your head */
  sum("money.budget", "tenth", (r) => { const n = r.int(2, 9) * 100; return { q: `You get $${n} and save 10% of it. How much is that?`, a: n / 10, wrong: [n / 100, n / 5, n / 10 + 5], show: usd, why: `For 10%, take one zero off. $${n} becomes $${n / 10}.` }; }),
  sum("stocks.statements", "stand", (r) => { const c = r.int(2, 6), p = c + r.int(1, 4), n = r.of([10, 20]); return { q: `A cup costs you $${c} to make. You sell ${n} cups at $${p}. What's your profit?`, a: (p - c) * n, wrong: [p * n, c * n, p - c], show: usd, why: `You keep $${p - c} a cup. $${p - c} × ${n} = $${(p - c) * n}.` }; }),
  sum("stocks.basics", "slices", (r) => { const n = r.of([10, 20, 100]), p = r.int(3, 9); return { q: `A company has ${n} shares at $${p} each. What's all of it worth?`, a: n * p, wrong: [n + p, (n * p) / 10, n * p + n], show: usd, why: `${n} × $${p} = $${n * p}.` }; }),
  sum("money.inflation", "basket", (r) => { const p = r.int(2, 9); return { q: `A $100 basket of food goes up ${p}%. What does it cost now?`, a: 100 + p, wrong: [100 - p, p, 100 + p * 10], show: usd, why: `${p}% of $100 is $${p}, so $100 + $${p} = $${100 + p}.` }; }),
  sum("india.sip", "months", (r) => { const m = r.int(2, 9) * 100; return { q: `You put away ₹${m} every month. How much do you put in over a year?`, a: m * 12, wrong: [m * 10, m * 6, m + 12], show: inr, why: `₹${m} × 12 months = ${inr(m * 12)}.` }; }),
  sum("money.debt", "card", (r) => { const n = r.int(2, 9) * 100; return { q: `You owe $${n} and the card adds 2% this month. How much does it add?`, a: n / 50, wrong: [n / 5, n / 100, 2], show: usd, why: `1% of $${n} is $${n / 100}. Double it for 2%: $${n / 50}.` }; }),
  sum("startups.runway", "left", (r) => { const m = r.int(3, 9), b = r.int(2, 9) * 10; return { q: `You have $${m * b} and spend $${b} a month. How many months does it last?`, a: m, wrong: [m + 2, m * 10, Math.max(1, m - 1)], show: (n) => `${n} months`, why: `$${m * b} ÷ $${b} = ${m} months.` }; }),
  sum("money.budget", "split", (r) => { const n = r.of([2, 4, 5]), t = r.int(3, 9) * 20; return { q: `${n} friends share a $${t} bill equally. What does each one pay?`, a: t / n, wrong: [t / 2 === t / n ? t : t / 2, t / n + 5, t - n], show: usd, why: `$${t} ÷ ${n} = ${usd(t / n)}.` }; }),

  /* Real collapses in three beats. The figures match the case files. */
  story("accounts.flags", "satyam", "The cash that wasn't there", "2009", "Hyderabad, India", ["Satyam was one of India's four biggest IT firms. Everyone admired its chairman.", "It said it had over ₹5,000 crore in the bank. It never quite explained why it kept so much.", "Then the chairman wrote a letter. About 94% of that cash was invented."], "What could have caught it early?", "Asking the bank to prove the cash", ["Looking at its trophies"], "Cash is the easiest number to check, so check it."),
  story("economy.duration", "svb", "The $42 billion day", "2023", "Santa Clara, California", ["A bank for start-ups was full of cash, so it bought safe bonds that last for years.", "Interest rates shot up. New bonds paid more, so its old ones lost value.", "Customers got scared. In one day they tried to take out $42 billion."], "The bonds were safe. So what went wrong?", "Everyone wanted their money back at once", ["The bonds were never paid back"], "The bonds would have paid in the end. The bank couldn't wait that long."),
  story("accounts.income", "enron", "The company nobody could explain", "2001", "Houston, Texas", ["Enron was the seventh-largest company in America. Its sales jumped 151% in one year.", "From each $100 of sales it kept less than $1. Some of its debts sat in other companies.", "When people looked closely, it fell apart within weeks. Staff lost jobs and savings."], "You can't work out how a company makes money. What's wise?", "Stay away until you can", ["Trust it, because it's huge"], "Big isn't the same as sound. If you can't explain it, you can't judge it."),
  story("risk.leverage", "ltcm", "The smartest fund in the room", "1998", "Greenwich, Connecticut", ["Two of its partners had won the Nobel prize. It had never had a losing year.", "For each $1 of its own, it held about $27 of bets, using borrowed money.", "Markets moved the wrong way. In one month it lost about 44% of its own money."], "Why did small moves hurt so much?", "Borrowing made every loss bigger", ["The partners weren't clever enough"], "At 27 times, a fall of under 4% wipes out everything you own."),
  story("stocks.short", "gamestop", "The squeeze", "2021", "Everywhere, on phones", ["Big funds borrowed GameStop shares and sold them, betting the price would fall.", "Crowds online started buying. The price rose, so those funds had to buy shares back too.", "It went from under $20 to a high of $483. Weeks later it was near $40."], "Who lost the most from the crowd?", "Many who joined in the last week", ["The people who bought first"], "The last ones in paid the highest prices, and then the buyers ran out."),
  story("risk.plan", "barings", "Account 88888", "1995", "Singapore and London", ["One trader worked for Britain's oldest merchant bank. The same trader also kept the records.", "Losses went into a hidden account. Each time, the next bet was made bigger to win it back.", "The losses reached £827 million. The bank was 233 years old, and it was sold for £1."], "What should the bank have done?", "Let someone else check the trades", ["Let the trader keep going"], "Nobody should mark their own homework."),

  /* Press and hold: watch money double */
  ...([["money.compound", 10, 1000, "$"], ["india.safe", 6, 1000, "₹"], ["money.retire", 12, 100, "$"], ["money.debt", 24, 100, "$"]] as const).map(([skill, rate, start, sign]): Bit => ({ skill, fact: `hold/${rate}`, make: () => ({ k: "hold", start, rate, sign, why: `At ${rate}% a year it takes about ${nn(doubling(rate), 1)} years. A quick trick: 72 ÷ ${rate} = ${nn(72 / rate, 1)}.${skill === "money.debt" ? " Money you owe doubles too." : ""}` }) })),
  /* Try to stop at the top of a made-up price */
  ...["mindset.herd", "charts.trend", "money.behave"].map((skill, i): Bit => ({ skill, fact: `top/${i}`, make: (r) => ({ k: "top", line: wander(r), why: "You can only see the top after it has passed. That's why people who invest for years don't try to guess it." }) })),
];

/** Years until money has doubled. */
export const doubling = (rate: number) => Math.log(2) / Math.log(1 + rate / 100);
/** A made-up price that climbs, peaks somewhere in the middle and falls away. */
export function wander(r: Rng): number[] {
  const n = 48, peak = r.int(20, 38), out: number[] = []; let v = 24;
  for (let i = 0; i < n; i++) { v += (i < peak ? 1.6 : -3.2) + (r.n() - 0.5) * 9; out.push(+Math.max(6, Math.min(94, v)).toFixed(1)); }
  return out;
}

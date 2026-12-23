/** Two jars, thirty years. The rates are an example and the page says so. */
export const RISE = 0.06, GROW = 0.1, YEARS = 30, START = 100, SNACK = 10;
export const invested = (years: number) => START * (1 + GROW) ** years;
/** How many ₹10 snacks the untouched ₹100 still buys once prices have gone up. */
export const snacks = (years: number) => START / (SNACK * (1 + RISE) ** years);
export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

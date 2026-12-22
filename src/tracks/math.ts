/** The formulas behind the questions. Tests recompute the important ones another way. */
export const compound = (p: number, ratePct: number, years: number) => p * (1 + ratePct / 100) ** years;
export const futureOfSaving = (yearly: number, ratePct: number, years: number) => { let v = 0; for (let i = 0; i < years; i++) v = v * (1 + ratePct / 100) + yearly; return v; };
export const presentValue = (f: number, ratePct: number, years: number) => f / (1 + ratePct / 100) ** years;
export const loanPayment = (p: number, yearlyPct: number, months: number) => { const r = yearlyPct / 1200; return (p * r) / (1 - (1 + r) ** -months); };
export const bondPrice = (face: number, couponPct: number, yieldPct: number, years: number) => { let v = 0; const c = (face * couponPct) / 100; for (let i = 1; i <= years; i++) v += presentValue(c, yieldPct, i); return v + presentValue(face, yieldPct, years); };
export const macaulay = (couponPct: number, yieldPct: number, years: number) => { let t = 0; for (let i = 1; i <= years; i++) t += i * presentValue(couponPct + (i === years ? 100 : 0), yieldPct, i); return t / bondPrice(100, couponPct, yieldPct, years); };
export const kelly = (winPct: number, payoff: number) => (100 * ((winPct / 100) * payoff - (1 - winPct / 100))) / payoff;
export const sharpe = (ret: number, rf: number, vol: number) => (ret - rf) / vol;
export const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
export const variance = (x: number[], sample = false) => { const m = mean(x); return x.reduce((a, b) => a + (b - m) ** 2, 0) / (x.length - (sample ? 1 : 0)); };
export const choose = (n: number, k: number) => { let v = 1; for (let i = 1; i <= k; i++) v = (v * (n - k + i)) / i; return Math.round(v); };
export const bayes = (prior: number, hit: number, falseAlarm: number) => (100 * prior * hit) / (prior * hit + (100 - prior) * falseAlarm);
/** Normal CDF, Abramowitz and Stegun 26.2.17. Good to about seven decimals. */
export function cdf(x: number): number {
  if (x < 0) return 1 - cdf(-x);
  const t = 1 / (1 + 0.2316419 * x);
  return 1 - (Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI)) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
}
export function blackScholes(s: number, k: number, years: number, ratePct: number, volPct: number) {
  const r = ratePct / 100, v = volPct / 100, q = v * Math.sqrt(years);
  const d1 = (Math.log(s / k) + (r + (v * v) / 2) * years) / q, d2 = d1 - q, df = Math.exp(-r * years);
  return { call: s * cdf(d1) - k * df * cdf(d2), put: k * df * cdf(-d2) - s * cdf(-d1), delta: cdf(d1), d1, d2 };
}

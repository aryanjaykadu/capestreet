/** What the city looks like, worked out from the clock and from how someone plays. No 3D in here, so it can be tested. */
export type Weather = "clear" | "cloudy" | "rain" | "storm" | "snow";
export interface World { /** 0 to 24, with fractions. */ hour: number; weather: Weather; /** 0 to 1. */ crowd: number; traffic: number; balloons: boolean; aurora: boolean; rainbow: boolean; fireworks: boolean; glow: number; /** Why it looks like this, in one line. */ why: string; }
export interface Life { now: Date; /** Days in a row, after today is counted. */ streak: number; /** Has this person ever finished a lesson? */ played: boolean; xpToday: number; goal: number; hearts: number; level: number; }

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const hourOf = (d: Date) => d.getHours() + d.getMinutes() / 60;
export const isNight = (h: number) => h < 5.6 || h >= 19.2;
const winter = (d: Date) => (d.getMonth() === 11 && d.getDate() >= 15) || (d.getMonth() === 0 && d.getDate() <= 5);

export function worldOf(l: Life): World {
  const hour = hourOf(l.now), night = isNight(hour), met = l.xpToday >= l.goal, lost = l.played && l.streak === 0;
  const weather: Weather = l.hearts <= 0 ? "storm" : lost ? "rain" : met ? (winter(l.now) && night ? "snow" : "clear") : winter(l.now) ? "snow" : l.xpToday === 0 && l.streak > 0 && hour >= 17 ? "cloudy" : "clear";
  const why = weather === "storm" ? "Out of hearts, so a storm rolled in. Refill to clear it."
    : weather === "rain" ? "Your streak ended, so it's raining. One lesson brings the sun back."
    : met ? (night ? "You hit today's goal. The city is celebrating." : "You hit today's goal. Look for the rainbow.")
    : weather === "cloudy" ? "Clouds are gathering. Play today to keep your streak."
    : l.xpToday > 0 ? `${Math.max(1, l.goal - l.xpToday)} XP to go, then watch the sky.`
    : l.streak >= 7 ? `${l.streak} days in a row. The balloons are for you.`
    : !l.played ? "Your street. Light the first window." : "A fresh day on the Street.";
  return { hour, weather, crowd: clamp(0.25 + l.level / 24 + (met ? 0.3 : 0) - (weather === "storm" ? 0.5 : weather === "rain" ? 0.25 : 0)), traffic: clamp(0.3 + l.xpToday / Math.max(30, l.goal * 2)), balloons: l.streak >= 3 && weather !== "storm" && weather !== "rain", aurora: night && l.streak >= 7 && weather !== "storm" && weather !== "rain", rainbow: met && !night && weather === "clear", fireworks: met && night && weather !== "storm" && weather !== "rain", glow: clamp(l.level / 30), why };
}

/* ---- Light through the day ---- */
export interface Light { top: string; mid: string; low: string; sun: string; power: number; fill: string; fillPower: number; ground: string; /** 0 by day, 1 at night: how strongly lamps and windows shine. */ dark: number; }
type Key = [at: number, l: Light];
const NIGHT: Light = { top: "#070A2A", mid: "#1B2168", low: "#4A3A9C", sun: "#A9BCFF", power: 1.25, fill: "#7F8CF0", fillPower: 1.25, ground: "#3A3270", dark: 1 };
const KEYS: Key[] = [
  [0, NIGHT], [4.6, NIGHT],
  [5.8, { top: "#26357F", mid: "#B4668F", low: "#FFB07A", sun: "#FFB08A", power: 1.5, fill: "#9A86D8", fillPower: 0.9, ground: "#5C4470", dark: 0.72 }],
  [7.2, { top: "#4C8FE8", mid: "#FFC9A0", low: "#FFE3B4", sun: "#FFD3A0", power: 2.7, fill: "#B9CCFF", fillPower: 1.1, ground: "#9A7F86", dark: 0.12 }],
  [10, { top: "#2F8DF2", mid: "#8FD0FF", low: "#E6F6FF", sun: "#FFF3DC", power: 3.3, fill: "#CBE4FF", fillPower: 1.25, ground: "#B9A78E", dark: 0 }],
  [15, { top: "#3A92EE", mid: "#9BD3FB", low: "#FFF1D6", sun: "#FFEBC4", power: 3.2, fill: "#CBE1FF", fillPower: 1.2, ground: "#C0A685", dark: 0 }],
  [17.2, { top: "#3E63C8", mid: "#FF9E7A", low: "#FFD48A", sun: "#FFB061", power: 2.9, fill: "#C09CE0", fillPower: 1, ground: "#A06B66", dark: 0.3 }],
  [18.6, { top: "#2A2478", mid: "#E0508C", low: "#FF9C5C", sun: "#FF8A5C", power: 1.8, fill: "#8D6ADC", fillPower: 0.9, ground: "#5E3A66", dark: 0.8 }],
  [20, NIGHT], [24, NIGHT],
];
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const blend = (a: string, b: string, t: number) => `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
/** The light at any time, smoothly between the key moments, then dulled by weather. */
export function lightAt(hour: number, weather: Weather = "clear"): Light {
  const h = ((hour % 24) + 24) % 24, i = Math.max(1, KEYS.findIndex(([at]) => at > h)), [t0, a] = KEYS[i - 1], [t1, b] = KEYS[i], t = clamp((h - t0) / (t1 - t0));
  const out = Object.fromEntries((Object.keys(a) as (keyof Light)[]).map((k) => [k, typeof a[k] === "string" ? blend(a[k] as string, b[k] as string, t) : (a[k] as number) + ((b[k] as number) - (a[k] as number)) * t])) as unknown as Light;
  const dull = weather === "storm" ? 0.72 : weather === "rain" ? 0.55 : weather === "cloudy" ? 0.38 : weather === "snow" ? 0.16 : 0; if (!dull) return out;
  const grey = blend("#8C97AE", "#1A2040", out.dark), pale = blend("#C3CBD8", "#343A66", out.dark);
  return { ...out, top: blend(out.top, grey, dull), mid: blend(out.mid, pale, dull * 0.9), low: blend(out.low, pale, dull * 0.8), power: out.power * (1 - dull * 0.72), fillPower: out.fillPower * (1 + dull * 0.1), dark: Math.max(out.dark, dull * 0.75) };
}
/** Where the sun, or the moon at night, sits: -1 is the left horizon, 1 the right. */
export function orbAt(hour: number): { x: number; y: number; moon: boolean } { const moon = hour < 5.6 || hour >= 18.9, from = moon ? 18.9 : 5.6, span = moon ? 10.7 : 13.3, t = (((hour - from) % 24) + 24) % 24 / span; return { x: t * 2 - 1, y: Math.sin(clamp(t) * Math.PI), moon }; }

/** The colour the whole painted street is washed in, so one set of drawings works at every hour. */
const WASH: [number, string][] = [[0, "#5560B4"], [4.8, "#5560B4"], [5.9, "#C792B4"], [7.3, "#FFD9C2"], [9.5, "#FFFFFF"], [15.5, "#FFFBF0"], [17.3, "#FFC79A"], [18.6, "#D8789C"], [19.8, "#5A5FB2"], [24, "#5560B4"]];
export function washAt(hour: number, weather: Weather = "clear"): string { const h = ((hour % 24) + 24) % 24, i = Math.max(1, WASH.findIndex(([a]) => a > h)), [a, x] = WASH[i - 1], [b, y] = WASH[i], c = blend(x, y, clamp((h - a) / (b - a))), k = weather === "storm" ? 0.62 : weather === "rain" ? 0.46 : weather === "cloudy" ? 0.26 : 0; return k ? blend(c, "#7C86B8", k) : c; }
/** Three flat tones for the clouds: lit side, middle, and shade. */
export function cloudTones(hour: number, weather: Weather = "clear"): [string, string, string] { const l = lightAt(hour, weather), d = l.dark, heavy = weather === "storm" || weather === "rain" ? 0.5 : 0; return [blend(blend("#FFFFFF", l.sun, 0.12 + d * 0.3), l.mid, d * 0.62 + heavy * 0.5), blend(blend("#DCE6FF", l.low, 0.3), l.mid, 0.12 + d * 0.62 + heavy * 0.4), blend(blend("#A9BCEB", l.mid, 0.4), l.top, 0.1 + d * 0.62 + heavy * 0.4)]; }

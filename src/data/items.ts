export type Slot = "head" | "eyes" | "neck" | "fur" | "back";
export interface Item { id: string; slot: Slot; name: string; price: number; plus?: boolean; line: string; }

export const ITEMS: Item[] = [
  { id: "horns", slot: "head", name: "Cardboard horns", price: 0, line: "Made from a pizza box." },
  { id: "bare", slot: "head", name: "Just ears", price: 0, line: "Off the clock." },
  { id: "visor", slot: "head", name: "Dealer visor", price: 80, line: "Everything looks green." },
  { id: "party", slot: "head", name: "Bonus day hat", price: 120, line: "Comes once a year." },
  { id: "tophat", slot: "head", name: "Tycoon hat", price: 220, line: "You own a railroad now." },
  { id: "goldhorns", slot: "head", name: "Golden horns", price: 400, line: "Not cardboard. Probably." },
  { id: "crown", slot: "head", name: "Blue Chip crown", price: 0, plus: true, line: "For members of the fund." },
  { id: "noeyes", slot: "eyes", name: "No glasses", price: 0, line: "20/20 hindsight." },
  { id: "round", slot: "eyes", name: "Analyst rounds", price: 60, line: "Adds 10 IQ points." },
  { id: "shades", slot: "eyes", name: "Bull run shades", price: 150, line: "The future's bright." },
  { id: "monocle", slot: "eyes", name: "Old money monocle", price: 180, line: "Indubitably." },
  { id: "hearts", slot: "eyes", name: "Diamond-eyed", price: 240, line: "In love with one stock." },
  { id: "noneck", slot: "neck", name: "Open collar", price: 0, line: "Casual Friday." },
  { id: "tie", slot: "neck", name: "Power tie", price: 0, line: "Clip-on." },
  { id: "bow", slot: "neck", name: "Gala bow", price: 90, line: "Black tie, pink bow." },
  { id: "scarf", slot: "neck", name: "Bear market scarf", price: 110, line: "It gets cold down there." },
  { id: "chain", slot: "neck", name: "Cheddar chain", price: 260, line: "24-carat gouda." },
  { id: "sky", slot: "fur", name: "Powder blue", price: 0, line: "The original." },
  { id: "rose", slot: "fur", name: "Dusty rose", price: 70, line: "Soft landing." },
  { id: "mint", slot: "fur", name: "Mint condition", price: 70, line: "Never traded." },
  { id: "butter", slot: "fur", name: "Butter", price: 70, line: "Melts under pressure." },
  { id: "plum", slot: "fur", name: "Magenta memo", price: 130, line: "Urgent and stylish." },
  { id: "ink", slot: "fur", name: "After hours", price: 130, line: "Trades at night." },
  { id: "office", slot: "back", name: "Tiny office", price: 0, line: "One window." },
  { id: "sunset", slot: "back", name: "Closing bell", price: 90, line: "4 p.m., every day." },
  { id: "city", slot: "back", name: "Candle skyline", price: 160, line: "Every tower is a chart." },
  { id: "moon", slot: "back", name: "To the moon", price: 300, line: "No fundamentals up here." },
];
export const itemById = (id: string) => ITEMS.find((i) => i.id === id)!;
export const FREE_ITEMS = ITEMS.filter((i) => i.price === 0 && !i.plus).map((i) => i.id);

export const FUR: Record<string, { base: string; dark: string; light: string; inner: string }> = {
  sky: { base: "#8DBDF7", dark: "#69A1E6", light: "#E6EEF9", inner: "#FF98BD" },
  rose: { base: "#FDA4C3", dark: "#E780A7", light: "#FCEAF0", inner: "#E15092" },
  mint: { base: "#7CD7B9", dark: "#4CBA98", light: "#E6F6F0", inner: "#FF98BD" },
  butter: { base: "#F4C752", dark: "#DBA711", light: "#FDF5DD", inner: "#FF8BAF" },
  plum: { base: "#D8589C", dark: "#B5397F", light: "#F7D2E5", inner: "#FFB2CD" },
  ink: { base: "#6861A3", dark: "#4F4887", light: "#C8C4EF", inner: "#F87FB5" },
};

export const TITLES = [
  "Cardboard Intern", "Coffee Associate", "Spreadsheet Apprentice", "Analyst-ish", "Actual Analyst",
  "Associate", "Risk Whisperer", "Vice President", "Portfolio Manager", "Managing Director", "Partner", "The Real Deal",
];
export const titleFor = (level: number) => TITLES[Math.min(TITLES.length - 1, Math.floor((level - 1) / 2))];

/** XP needed to go from `level` to `level + 1`. */
export const xpStep = (level: number) => 40 + (level - 1) * 20;
export function levelOf(xp: number) {
  let level = 1, rest = xp;
  while (rest >= xpStep(level)) { rest -= xpStep(level); level++; }
  return { level, into: rest, need: xpStep(level) };
}

export const BADGES: { id: string; name: string; line: string }[] = [
  { id: "first", name: "First trade", line: "Finish a lesson" },
  { id: "perfect", name: "No slippage", line: "Finish a lesson with no mistakes" },
  { id: "streak3", name: "Three green candles", line: "Reach a 3-day streak" },
  { id: "streak7", name: "Weekly close", line: "Reach a 7-day streak" },
  { id: "boss", name: "Bear hunter", line: "Beat a Grizz boss fight" },
  { id: "trader", name: "On the floor", line: "Make 5 paper trades" },
  { id: "larp", name: "In character", line: "Finish a LARP Room scene" },
  { id: "legit", name: "Not a LARP", line: "Finish a scene under 25% bluff" },
  { id: "forge", name: "Blacksmith", line: "Forge your own lesson" },
  { id: "dressed", name: "Dressed for it", line: "Own 3 wardrobe items you bought" },
  { id: "rich", name: "Big cheese", line: "Hold 500 cheddar" },
  { id: "teacher", name: "Professor", line: "Teach Pip 10 ideas" },
  { id: "caller", name: "Forecaster", line: "Settle 20 calls and beat a coin" },
  { id: "quant", name: "Honorary frog", line: "Beat the quant floor" },
];

export type QuestKind = "xp" | "lesson" | "perfect" | "combo" | "trade" | "practice" | "larp";
export interface Quest { id: string; kind: QuestKind; goal: number; name: string; pay: number; }
const QUESTS: Quest[] = [
  { id: "xp30", kind: "xp", goal: 30, name: "Earn 30 XP", pay: 15 },
  { id: "xp60", kind: "xp", goal: 60, name: "Earn 60 XP", pay: 25 },
  { id: "les2", kind: "lesson", goal: 2, name: "Finish 2 lessons", pay: 20 },
  { id: "per1", kind: "perfect", goal: 1, name: "Finish a lesson with no mistakes", pay: 25 },
  { id: "com5", kind: "combo", goal: 5, name: "Get 5 right in a row", pay: 15 },
  { id: "tra2", kind: "trade", goal: 2, name: "Make 2 paper trades", pay: 15 },
  { id: "pra1", kind: "practice", goal: 1, name: "Finish a review", pay: 15 },
];
/** Three quests a day, the same for everyone on a given date. */
export function questsFor(day: string): Quest[] {
  const seed = [...day].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rest = QUESTS.slice(2);
  const i = seed % rest.length;
  const j = (i + 1 + ((seed >>> 5) % (rest.length - 1))) % rest.length;
  return [QUESTS[seed % 2], rest[i], rest[j]];
}

export const PRICES = { hearts: 60, stopLoss: 80, boost: 50, larp: 40, forge: 40 };
export const PACKS = [
  { id: "wedge", name: "Wedge", cheddar: 300, usd: 1.99 },
  { id: "wheel", name: "Wheel", cheddar: 900, usd: 4.99 },
  { id: "vault", name: "Vault", cheddar: 2500, usd: 9.99 },
] as const;
export const PLUS_USD = 4.99;

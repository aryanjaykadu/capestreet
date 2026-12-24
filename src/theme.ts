import type { Hue } from "./data/course";
import type { PaletteId } from "./store";
import BAKED from "./look/looks.json";

/** Material 3 colour. The built-in looks are worked out ahead of time (see look/mix.ts), so starting the app only means reading them. */

/** [hue, colourfulness] of the lead colour, then of the counter colour. Named after dyes, spices and stones. */
export interface Look { name: string; lead: [number, number]; counter: [number, number]; }
export const PALETTES: Record<Exclude<PaletteId, "own">, Look> = {
  sorbet: { name: "Peacock", lead: [205, 46], counter: [76, 66] },
  blueberry: { name: "Cobalt", lead: [268, 76], counter: [38, 72] },
  magenta: { name: "Rani", lead: [2, 80], counter: [205, 42] },
  pistachio: { name: "Neem", lead: [155, 48], counter: [350, 66] },
  butter: { name: "Marigold", lead: [66, 66], counter: [268, 60] },
};
export const lookOf = (palette: PaletteId, own: number): Look => (palette === "own" ? { name: "Yours", lead: [own, 58], counter: [(own + 150) % 360, 58] } : PALETTES[palette] ?? PALETTES.sorbet);

type Roles = Record<string, string>;
type Pair = { light: Roles; dark: Roles };
const side = (p: Pair, dark: boolean) => (dark ? p.dark : p.light), kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/* Someone's own colour needs the real engine. The last one is kept, so the app opens in the right colours straight away. */
const KEY = "capestreet-own-look"; let own: { hue: number; pair: Pair } | null = null; try { own = JSON.parse(localStorage.getItem(KEY) ?? "null") as typeof own; } catch { /* private mode */ }
let engine: typeof import("./look/mix") | null = null;
const keep = (hue: number) => { own = { hue, pair: engine!.mixOwn(lookOf("own", hue)) as Pair }; try { localStorage.setItem(KEY, JSON.stringify(own)); } catch { /* private mode */ } return own.pair; };
/** Fetches the colour engine. Needed only to mix a colour of your own. */
export const loadMix = async () => { engine ??= await import("./look/mix"); };

/** Every Material colour role for one look, as hex. An own colour that isn't mixed yet borrows the first look. */
export function rolesFor(palette: PaletteId, hue: number, dark: boolean): Roles {
  const built = (BAKED.roles as Record<string, Pair>)[palette]; if (built) return side(built, dark);
  return side(own?.hue === hue ? own.pair : engine ? keep(hue) : own?.pair ?? (BAKED.roles as Record<string, Pair>).sorbet, dark);
}

/** Subject colours. `b` and `bt` are the big solid block and its text, `h` a line or small mark, `s` and `d` the quiet container and its text. */
export const hueSet = (h: Hue, dark: boolean) => side((BAKED.hues as Record<Hue, Pair>)[h], dark) as Record<"b" | "bt" | "h" | "ht" | "e" | "s" | "d", string>;

let turn = 0;
export function applyLook(palette: PaletteId, dark: boolean, hue = 205) {
  const root = document.documentElement, mine = ++turn, r = rolesFor(palette, hue, dark), set = (k: string, v: string) => root.style.setProperty(k, v);
  for (const [k, v] of Object.entries(r)) set(`--md-sys-color-${kebab(k)}`, v);
  for (const h of Object.keys(BAKED.hues) as Hue[]) for (const [k, v] of Object.entries(hueSet(h, dark))) set(`--${h}-${k}`, v);
  for (const [k, v] of Object.entries(side(BAKED.marks as Pair, dark))) set(`--${k}`, v);
  root.dataset.dark = String(dark);
  root.style.colorScheme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? r.surface : r.surfaceContainer);
  if (palette === "own" && own?.hue !== hue && !engine) void loadMix().then(() => { if (mine === turn) applyLook(palette, dark, hue); });
}

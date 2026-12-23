import { createTheme } from "@mui/material/styles";
import { DynamicScheme, Hct, MaterialDynamicColors, TonalPalette, Variant, hexFromArgb } from "@material/material-color-utilities";
import type { Hue } from "./data/course";
import type { PaletteId } from "./store";

/** Material 3 colour. Google's own HCT engine turns one hue into every role, in light and dark, with readable contrast. */

/** [hue, colourfulness] of the lead colour, then of the counter colour. Named after dyes, spices and stones. */
interface Look { name: string; lead: [number, number]; counter: [number, number]; }
export const PALETTES: Record<Exclude<PaletteId, "own">, Look> = {
  sorbet: { name: "Peacock", lead: [205, 46], counter: [76, 66] },
  blueberry: { name: "Cobalt", lead: [268, 76], counter: [38, 72] },
  magenta: { name: "Rani", lead: [2, 80], counter: [205, 42] },
  pistachio: { name: "Neem", lead: [155, 48], counter: [350, 66] },
  butter: { name: "Marigold", lead: [66, 66], counter: [268, 60] },
};
export const lookOf = (palette: PaletteId, own: number): Look => (palette === "own" ? { name: "Yours", lead: [own, 58], counter: [(own + 150) % 360, 58] } : PALETTES[palette] ?? PALETTES.sorbet);

/** The seven subject colours: hue, colourfulness, then the tone of the solid block in light mode. */
const HUE: Record<Hue, [number, number, number]> = {
  pink: [4, 84, 45], blue: [268, 80, 42], butter: [78, 72, 80], magenta: [330, 58, 34], mint: [155, 50, 38], lilac: [40, 80, 48.5], navy: [215, 46, 36],
  ember: [27, 92, 48], violet: [300, 74, 42], lime: [122, 58, 42], teal: [190, 48, 38], plum: [350, 62, 32],
};
export const HUE_IDS = Object.keys(HUE) as Hue[];

const mdc = new MaterialDynamicColors();
const ROLES = ["primary", "onPrimary", "primaryContainer", "onPrimaryContainer", "secondary", "onSecondary", "secondaryContainer", "onSecondaryContainer", "tertiary", "onTertiary", "tertiaryContainer", "onTertiaryContainer", "error", "onError", "errorContainer", "onErrorContainer", "surface", "onSurface", "surfaceVariant", "onSurfaceVariant", "surfaceDim", "surfaceBright", "surfaceContainerLowest", "surfaceContainerLow", "surfaceContainer", "surfaceContainerHigh", "surfaceContainerHighest", "outline", "outlineVariant", "inverseSurface", "inverseOnSurface", "inversePrimary", "scrim", "shadow", "primaryFixed", "onPrimaryFixed", "primaryFixedDim", "tertiaryFixed", "onTertiaryFixed", "tertiaryFixedDim"] as const;
type Role = (typeof ROLES)[number];
const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const pal = (h: number, c: number) => TonalPalette.fromHueAndChroma(h, c);
const hex = (p: TonalPalette, tone: number) => hexFromArgb(p.tone(tone));

/** Every Material colour role for one look, as hex. */
export function roles(look: Look, dark: boolean): Record<Role, string> {
  const [h, c] = look.lead;
  const s = new DynamicScheme({
    sourceColorHct: Hct.from(h, c, 50), variant: Variant.TONAL_SPOT, contrastLevel: 0, isDark: dark,
    primaryPalette: pal(h, c), secondaryPalette: pal(h, Math.min(26, c * 0.42)), tertiaryPalette: pal(...look.counter), neutralPalette: pal(h, 9), neutralVariantPalette: pal(h, 14),
  });
  const read = mdc as unknown as Record<Role, () => { getArgb(x: DynamicScheme): number }>;
  const out = Object.fromEntries(ROLES.map((r) => [r, hexFromArgb(read[r]().getArgb(s))])) as Record<Role, string>;
  // Large tinted areas look neon at full strength in light mode, so they get a calmer cut of the same hue.
  if (!dark) { const soft = pal(h, Math.min(c, 34)); out.primaryContainer = hex(soft, 86); out.onPrimaryContainer = hex(soft, 16); out.secondaryContainer = hex(pal(h, Math.min(c, 22)), 89); }
  return out;
}

/** Subject colours. `b` and `bt` are the big solid block and its text, `h` a line or small mark, `s` and `d` the quiet container and its text. */
export function hueSet(h: Hue, dark: boolean) {
  const [hue, chroma, tone] = HUE[h], p = pal(hue, chroma), q = pal(hue, Math.min(chroma, dark ? 40 : 34)), bright = tone > 60;
  return dark
    ? { b: hex(p, bright ? 72 : Math.max(34, tone - 4)), bt: bright ? hex(p, 12) : "#ffffff", h: hex(p, 78), ht: hex(p, 16), e: hex(p, 86), s: hex(q, 24), d: hex(q, 90) }
    : { b: hex(p, tone), bt: bright ? hex(p, 14) : "#ffffff", h: hex(p, bright ? 50 : tone), ht: "#ffffff", e: hex(p, bright ? 38 : tone - 10), s: hex(q, 91), d: hex(p, 22) };
}

export function applyLook(palette: PaletteId, dark: boolean, own = 205) {
  const root = document.documentElement, r = roles(lookOf(palette, own), dark), set = (k: string, v: string) => root.style.setProperty(k, v);
  for (const k of ROLES) set(`--md-sys-color-${kebab(k)}`, r[k]);
  for (const h of HUE_IDS) for (const [k, v] of Object.entries(hueSet(h, dark))) set(`--${h}-${k}`, v);
  for (const [k, p] of [["up", pal(150, 56)], ["down", pal(22, 80)]] as const) {
    set(`--${k}`, hex(p, dark ? 78 : 38)); set(`--${k}-fill`, hex(p, dark ? 40 : 38)); set(`--${k}-soft`, hex(pal(p.hue, 34), dark ? 24 : 92)); set(`--${k}-ink`, hex(p, dark ? 90 : 22));
  }
  root.dataset.dark = String(dark);
  root.style.colorScheme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? r.surface : r.surfaceContainer);
}

/** Dialogs, drawers and snackbars still come from Material UI. This hands them the same colours. */
export function muiTheme(palette: PaletteId, dark: boolean, own = 205) {
  const r = roles(lookOf(palette, own), dark);
  return createTheme({
    palette: { mode: dark ? "dark" : "light", primary: { main: r.primary, contrastText: r.onPrimary }, text: { primary: r.onSurface, secondary: r.onSurfaceVariant }, background: { default: r.surfaceContainer, paper: r.surfaceContainerLow } },
    shape: { borderRadius: 16 },
    typography: { fontFamily: '"Google Sans Flex Variable", system-ui, sans-serif' },
    components: {
      MuiDialog: { styleOverrides: { paper: { borderRadius: 28, backgroundImage: "none", boxShadow: "none", margin: 16 } } },
      MuiDrawer: { styleOverrides: { paper: { backgroundImage: "none", boxShadow: "none", borderRadius: "28px 28px 0 0", maxWidth: 640, margin: "0 auto", maxHeight: "92dvh" } } },
      MuiBackdrop: { styleOverrides: { root: { "&:not(.MuiBackdrop-invisible)": { backgroundColor: "rgba(0,0,0,.42)" } } } },
    },
  });
}

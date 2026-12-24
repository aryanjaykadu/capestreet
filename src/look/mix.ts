import { DynamicScheme, Hct, MaterialDynamicColors, TonalPalette, Variant, hexFromArgb } from "@material/material-color-utilities";
import type { Hue } from "../data/course";
import { PALETTES, type Look } from "../theme";

/** Google's own HCT colour engine turns one hue into every Material role, in light and dark, with readable contrast.
 *  It's big, so the app doesn't carry it: `npm run looks` bakes the built-in looks into looks.json. It's only fetched for someone's own colour. */
/** The subject colours: hue, colourfulness, then the tone of the solid block in light mode. */
const HUE: Record<Hue, [number, number, number]> = {
  pink: [4, 84, 45], blue: [268, 80, 42], butter: [78, 72, 80], magenta: [330, 58, 34], mint: [155, 50, 38], lilac: [40, 80, 48.5], navy: [215, 46, 36],
  ember: [27, 92, 48], violet: [300, 74, 42], lime: [122, 58, 42], teal: [190, 48, 38], plum: [350, 62, 32],
  coral: [36, 78, 42], sky: [236, 58, 44], moss: [140, 40, 36], rose: [12, 60, 38],
};
export const HUE_IDS = Object.keys(HUE) as Hue[];

const mdc = new MaterialDynamicColors();
const ROLES = ["primary", "onPrimary", "primaryContainer", "onPrimaryContainer", "secondary", "onSecondary", "secondaryContainer", "onSecondaryContainer", "tertiary", "onTertiary", "tertiaryContainer", "onTertiaryContainer", "error", "onError", "errorContainer", "onErrorContainer", "surface", "onSurface", "surfaceVariant", "onSurfaceVariant", "surfaceDim", "surfaceBright", "surfaceContainerLowest", "surfaceContainerLow", "surfaceContainer", "surfaceContainerHigh", "surfaceContainerHighest", "outline", "outlineVariant", "inverseSurface", "inverseOnSurface", "inversePrimary", "scrim", "shadow", "primaryFixed", "onPrimaryFixed", "primaryFixedDim", "tertiaryFixed", "onTertiaryFixed", "tertiaryFixedDim"] as const;
type Role = (typeof ROLES)[number];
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

/** Rising and falling, the same in every look. */
export const upDown = (dark: boolean) => Object.fromEntries((["up", "down"] as const).flatMap((k) => { const p = k === "up" ? pal(150, 56) : pal(22, 80); return [[k, hex(p, dark ? 78 : 38)], [`${k}-fill`, hex(p, dark ? 40 : 38)], [`${k}-soft`, hex(pal(p.hue, 34), dark ? 24 : 92)], [`${k}-ink`, hex(p, dark ? 90 : 22)]]; })) as Record<string, string>;
const both = <T,>(f: (dark: boolean) => T) => ({ light: f(false), dark: f(true) });
export const bake = () => ({ roles: Object.fromEntries(Object.entries(PALETTES).map(([id, l]) => [id, both((d) => roles(l, d))])), hues: Object.fromEntries(HUE_IDS.map((h) => [h, both((d) => hueSet(h, d))])), marks: both(upDown) });
export const mixOwn = (l: Look) => both((d) => roles(l, d));

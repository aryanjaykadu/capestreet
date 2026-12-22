/** The rules that turn measurements of a photo into a cartoon hero. Kept free of the DOM so they can be tested. */
import { lum, mix } from "./art";
import { BROWS, EYES, FACIAL, GLASSES, HAIR_COLORS, HAIR_STYLES, MOUTHS, SKINS, type HeroLook } from "./types";

export interface Traits {
  skin: string; hair: string | null;
  /** Hair pixels divided by face-box pixels. */
  hairAmount: number;
  /** How far hair hangs past the chin, in face heights. Negative stops above the chin. */
  hairDrop: number;
  /** Hair height above the hairline, in face heights. */
  hairTop: number;
  /** Hair width, in face widths. */
  hairWide: number;
  /** Share of the forehead covered by hair. */
  fringe: number;
  /** Where the parting sits: -1 left, 0 middle, 1 right. */
  part: number;
  /** Outline length against area. Curls make a rough outline. */
  rough: number;
  faceRatio: number; smile: number; open: number; blink: number; browLift: number; browDrop: number; browDark: number;
  hat: number; glasses: number; dark: number; lipDark: number; chinDark: number; jawDark: number;
}

const near = (hex: string, list: string[]) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = p(hex), w = [0.9, 1.2, 0.8];
  return list.reduce((best, c) => { const b = p(c), d = b.reduce((s, v, i) => s + w[i] * (v - a[i]) ** 2, 0); return d < best.d ? { c, d } : best; }, { c: list[0], d: Infinity }).c;
};
/** Coloured light shifts hue far more than brightness, so the odder the tint, the more we lean on a real skin tone of that brightness. */
export function skinFor(hex: string): string {
  const warmth = (h: string) => Math.log(Math.max(1, parseInt(h.slice(1, 3), 16)) / Math.max(1, parseInt(h.slice(5, 7), 16)));
  const same = SKINS.reduce((a, c) => (Math.abs(lum(c) - lum(hex)) < Math.abs(lum(a) - lum(hex)) ? c : a));
  return mix(hex, same, Math.min(0.92, 0.5 + Math.max(0, Math.abs(warmth(hex) - warmth(same)) - 0.12) * 1.6));
}
/** Photo hair is dimmer than it looks, so weak colour with some light in it means grey. */
export function hairColorFor(hex: string): string {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), hi = Math.max(...c), sat = hi ? (hi - Math.min(...c)) / hi : 0;
  if (sat < 0.17 && hi > 92) return mix(hex, hi > 165 ? "#DADAE2" : "#9A9AA6", 0.7);
  return mix(hex, near(hex, HAIR_COLORS.filter((x) => x !== "#9A9AA6").slice(0, 7)), 0.6);
}
const name = (list: { id: string; name: string }[], id: string) => list.find((x) => x.id === id)?.name ?? id;

export function hairStyleFor(t: Traits): string {
  if (t.hairAmount < 0.05) return "bald";
  if (t.hairAmount < 0.3 && t.hairDrop < -0.4) return "buzz";
  if (t.hairAmount < 0.17 && t.hairDrop < 0) return t.hat > 0.4 ? "crop" : "buzz";
  if (t.hairTop > 0.34 && t.hairWide > 1.5 && t.hairDrop < 0.35) return "afro";
  if (t.hairDrop > 0.3) return t.fringe > 0.5 ? "bangs" : "long";
  if (t.rough > 7.2 && t.hairAmount > 0.35) return "curly";
  if (t.hairDrop > -0.02) return "bob";
  if (t.hairDrop > -0.28 && t.hairWide > 1.22 && Math.abs(t.part) < 0.45) return "curtain";
  if (t.fringe > 0.42) return "crop";
  if (t.hairTop > 0.42) return "quiff";
  return Math.abs(t.part) > 0.22 ? "side" : "crop";
}

export function toLook(t: Traits): { look: Partial<HeroLook>; saw: string[] } {
  const hairStyle = hairStyleFor(t);
  const skin = skinFor(t.skin);
  const hair = t.hair ? hairColorFor(t.hair) : "#3E2A27";
  const glasses = t.glasses > 0.5 ? (t.dark > 0.5 ? "shades" : t.glasses > 0.8 ? "clear" : "round") : "none";
  const mouth = t.open > 0.12 && t.smile > 0.35 ? "grin" : t.smile > 0.3 ? "smile" : t.smile > 0.12 ? "small" : "calm";
  const eyes = t.blink > 0.55 && t.smile > 0.4 ? "happy" : hairStyle === "long" || hairStyle === "bangs" || hairStyle === "bob" ? "bright" : "dot";
  const brows = t.browDrop - t.smile * 0.6 > 0.35 ? "fierce" : t.browLift > 0.4 ? "arch" : t.browDark > 0.42 ? "thick" : t.browDark < 0.14 ? "thin" : "soft";
  const facial = t.jawDark > 0.3 && t.chinDark > 0.3 && (t.lipDark > 0.22 || t.jawDark > 0.5) ? "beard" : t.chinDark > 0.32 && t.lipDark > 0.25 ? "goatee" : t.lipDark > 0.34 ? "moustache" : t.jawDark > 0.22 && t.lipDark > 0.22 && t.chinDark > 0.16 ? "stubble" : "none";
  const headW = Math.max(0, Math.min(1, (t.faceRatio - 0.66) / 0.26));
  const saw = [
    `${name(HAIR_STYLES, hairStyle)} hair`, `${name(MOUTHS, mouth)} mouth`, `${name(BROWS, brows)} brows`, `${name(EYES, eyes)} eyes`,
    glasses === "none" ? "No glasses" : `${name(GLASSES, glasses)} glasses`, ...(facial === "none" ? [] : [name(FACIAL, facial)]), ...(t.hat > 0.4 ? ["Hat"] : []),
  ];
  return { look: { skin, hair, hairStyle, glasses, glassesColor: glasses === "round" ? "#D9A94A" : "#4A4250", mouth, eyes, brows, facial, headW, ears: true, blush: 0.4, freckles: false, extra: t.hat > 0.4 ? "cap" : "none", volume: Math.max(0.2, Math.min(1, t.hairTop * 1.8)) }, saw };
}

import { createTheme } from "@mui/material/styles";
import type { Hue } from "./data/course";
import type { PaletteId } from "./store";

export const HUES: Record<Hue, { base: string; edge: string; soft: string; deep: string }> = {
  pink: { base: "#DE7FA2", edge: "#B95C80", soft: "#FBE3EB", deep: "#8C3A5B" },
  blue: { base: "#6B9BD1", edge: "#4B79AF", soft: "#DFEBF8", deep: "#335F92" },
  butter: { base: "#DDA93F", edge: "#9A6E1F", soft: "#FBF0D3", deep: "#7E5A14" },
  magenta: { base: "#B5527F", edge: "#8A395E", soft: "#F6DDE8", deep: "#7A2E51" },
  mint: { base: "#5BAF90", edge: "#3F8A6F", soft: "#DDF2EA", deep: "#2A6B54" },
  lilac: { base: "#9A86CF", edge: "#7562AB", soft: "#E9E3F7", deep: "#574490" },
  navy: { base: "#5468A8", edge: "#3C4D83", soft: "#DFE4F4", deep: "#34447A" },
};

interface Look { name: string; bg: string; accent: string; edge: string; soft: string; sky: string[]; aurora: string[]; }
/** `sky` runs from street level to the penthouse. */
export const PALETTES: Record<PaletteId, Look> = {
  sorbet: { name: "Sorbet", bg: "#F3F4FA", accent: "#B5527F", edge: "#8A395E", soft: "#F8E1EB", sky: ["#FBE1EA", "#DCE9F8", "#FBEBCB", "#F2CFDF", "#D3EDE3", "#D9CFF1", "#8D9BCB"], aurora: ["#F8D3E0", "#CFE1F6", "#E9D9F6", "#FBE7C6"] },
  blueberry: { name: "Blueberry", bg: "#EFF4FB", accent: "#4B79AF", edge: "#335A89", soft: "#DCE9F7", sky: ["#E6F0FB", "#D3E5F7", "#DDE3F8", "#C9DAF1", "#CFE8EE", "#CBCDEE", "#7F93C6"], aurora: ["#CFE2F8", "#DDD8F6", "#C6E9EE", "#F3DCE9"] },
  magenta: { name: "Magenta hour", bg: "#FAF1F5", accent: "#9E3F6C", edge: "#752A4E", soft: "#F6D9E5", sky: ["#FBE3EC", "#F7CFDF", "#F9DCD3", "#EBB9D0", "#E3CDEC", "#C6A5D2", "#87649F"], aurora: ["#F3C1D6", "#E2CBF0", "#FBD8CF", "#CFDCF6"] },
  pistachio: { name: "Pistachio", bg: "#F1F7F3", accent: "#3F8A6F", edge: "#2B6450", soft: "#D8EFE5", sky: ["#E9F6EE", "#D3EDE1", "#F6F1CF", "#CDE8DC", "#C9E6EA", "#CFD5EE", "#7FA3B5"], aurora: ["#CDEBDD", "#E9F0C9", "#C8E3F0", "#F6DCE4"] },
  butter: { name: "Butter", bg: "#F8F5EC", accent: "#A8731B", edge: "#7E5511", soft: "#F9EBC8", sky: ["#FCF1D2", "#FBE3CB", "#F9EBC0", "#F6CFCB", "#E9E3C9", "#E0C8DB", "#A08BB4"], aurora: ["#FAE3B5", "#F9CFC8", "#E6DCF2", "#D3E8E0"] },
};

export function applyLook(palette: PaletteId, dark: boolean) {
  const p = PALETTES[palette];
  const v: Record<string, string> = dark
    ? { bg: "#17122A", card: "#2A2142", card2: "#352A52", line: "#46396A", ink: "#F5EEF8", mute: "#B7A9C6", soft: `color-mix(in srgb, ${p.accent} 32%, #2C2439)`, onsoft: "#FBE9F2" }
    : { bg: p.bg, card: "#FFFFFF", card2: "#F7F6FB", line: "#E3E1EE", ink: "#36283F", mute: "#766983", soft: p.soft, onsoft: p.edge };
  const root = document.documentElement;
  for (const [k, val] of Object.entries(v)) root.style.setProperty(`--${k}`, val);
  root.style.setProperty("--accent", p.accent);
  root.style.setProperty("--edge", p.edge);
  root.dataset.dark = String(dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#201A2B" : p.bg);
}

const spring = "cubic-bezier(.3,1.5,.5,1)";

/** Material UI components, reshaped to feel like iOS controls. */
export function muiTheme(palette: PaletteId, dark: boolean) {
  const p = PALETTES[palette];
  return createTheme({
    palette: {
      mode: dark ? "dark" : "light",
      primary: { main: p.accent, dark: p.edge },
      text: { primary: dark ? "#F5EEF8" : "#36283F", secondary: dark ? "#B7A9C6" : "#766983" },
      background: { default: dark ? "#201A2B" : p.bg, paper: dark ? "#2C2439" : "#FFFFFF" },
    },
    shape: { borderRadius: 18 },
    typography: { fontFamily: '"Onest Variable", system-ui, sans-serif' },
    components: {
      MuiSwitch: {
        defaultProps: { disableRipple: true },
        styleOverrides: {
          root: { width: 54, height: 32, padding: 0 },
          switchBase: {
            padding: 3, transitionDuration: "260ms", transitionTimingFunction: spring,
            "&.Mui-checked": { transform: "translateX(22px)", color: "#fff", "& + .MuiSwitch-track": { opacity: 1, backgroundColor: p.accent } },
            "&.Mui-focusVisible .MuiSwitch-thumb": { outline: `3px solid ${p.accent}` },
          },
          thumb: { width: 26, height: 26, color: "#fff", boxShadow: "0 2px 6px rgba(54,40,63,.28)" },
          track: { borderRadius: 16, opacity: 1, backgroundColor: dark ? "#55476B" : "#D8D4E4" },
        },
      },
      MuiSlider: {
        styleOverrides: {
          root: { height: 12, padding: "18px 0" },
          rail: { opacity: 1, backgroundColor: dark ? "#46395A" : "#E3E1EE" },
          track: { border: 0 },
          thumb: {
            width: 32, height: 32, backgroundColor: "#fff", border: "3px solid currentColor", boxShadow: "0 3px 0 currentColor",
            transition: `transform .2s ${spring}`,
            "&:hover, &.Mui-focusVisible": { boxShadow: "0 3px 0 currentColor, 0 0 0 7px color-mix(in srgb, currentColor 18%, transparent)" },
            "&.Mui-active": { transform: "translate(-50%, -50%) scale(1.18)" },
          },
        },
      },
      MuiDialog: { styleOverrides: { paper: { borderRadius: 30, backgroundImage: "none", margin: 16 } } },
      MuiDrawer: { styleOverrides: { paper: { backgroundImage: "none", borderRadius: "30px 30px 0 0", maxWidth: 560, margin: "0 auto", maxHeight: "92dvh" } } },
      MuiBackdrop: { styleOverrides: { root: { "&:not(.MuiBackdrop-invisible)": { backgroundColor: "rgba(54,40,63,.42)", backdropFilter: "blur(6px)" } } } },
      MuiTooltip: { styleOverrides: { tooltip: { fontSize: 13, borderRadius: 10, padding: "7px 11px", backgroundColor: "#36283F" } } },
      MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 18, fontSize: 17 } } },
    },
  });
}

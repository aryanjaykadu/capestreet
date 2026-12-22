import { INK, lum, mix } from "./art";
import { suitById, type HeroLook } from "./types";

/** Paints the card at print size and hands back a PNG. */
export async function cardPng(svg: SVGSVGElement, look: HeroLook, name: string, level: number, title: string): Promise<Blob> {
  await document.fonts.ready;
  const W = 900, H = 1260, c = document.createElement("canvas"), g = c.getContext("2d")!;
  c.width = W; c.height = H;
  const dark = lum(look.bg) < 0.5, ink = dark ? "#FFF7FB" : INK;
  const display = getComputedStyle(document.querySelector("h1") ?? document.body).fontFamily;
  const foil = g.createLinearGradient(0, 0, W, H);
  ["#F4B9D3", "#C7B4F2", "#A6D5F2", "#C4EFD9", "#F8E0AE", "#F4B9D3"].forEach((x, i) => foil.addColorStop(i / 5, x));
  g.fillStyle = foil; g.beginPath(); g.roundRect(0, 0, W, H, 78); g.fill();
  g.save(); g.beginPath(); g.roundRect(22, 22, W - 44, H - 44, 60); g.clip();
  const bg = g.createRadialGradient(W / 2, H * 0.4, 40, W / 2, H * 0.45, H * 0.72);
  bg.addColorStop(0, mix(look.bg, "#FFFFFF", dark ? 0.18 : 0.6)); bg.addColorStop(0.55, look.bg); bg.addColorStop(1, mix(look.bg, look.capeColor, dark ? 0.35 : 0.3));
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.globalAlpha = dark ? 0.08 : 0.28; g.fillStyle = "#fff";
  for (let i = 0; i < 18; i += 1) { const a = (i / 18) * Math.PI * 2, b = a + Math.PI / 22; g.beginPath(); g.moveTo(W / 2, H * 0.45); g.lineTo(W / 2 + Math.cos(a) * 1200, H * 0.45 + Math.sin(a) * 1200); g.lineTo(W / 2 + Math.cos(b) * 1200, H * 0.45 + Math.sin(b) * 1200); g.fill(); }
  g.globalAlpha = 0.3; g.globalCompositeOperation = "soft-light"; g.fillStyle = foil; g.fillRect(0, 0, W, H);
  g.restore();
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg"); copy.setAttribute("width", "820"); copy.setAttribute("height", "820");
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await img.decode();
  g.drawImage(img, 40, 150, 820, 820);
  g.fillStyle = ink; g.textBaseline = "alphabetic";
  g.font = `800 38px ${display}`; g.textAlign = "left"; g.fillText("Cape Street", 74, 112); g.textAlign = "right"; g.fillText(`LV ${level}`, W - 74, 112);
  g.textAlign = "center";
  let size = 86;
  do g.font = `800 ${size}px ${display}`; while (g.measureText(name).width > W - 150 && (size -= 4) > 30);
  g.fillText(name, W / 2, 1090); g.globalAlpha = 0.75; g.font = `600 36px ${display}`; g.fillText(`${title} · ${suitById(look.suit).name} suit`, W / 2, 1156);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no image"))), "image/png"));
}

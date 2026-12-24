import { WORTH, type Tick } from "./market";
import type { Deal } from "./shadow";
import type { Story } from "./replay";

/** Paints the round as a 1080 by 1350 picture: the ride, where you got on and off, and what it did to you. */
export async function nightPng(ticks: Tick[], deals: Deal[], story: Story, end: number, shadow: number, hero: SVGSVGElement | null): Promise<Blob> {
  await document.fonts.ready; const W = 1080, H = 1350, el = document.createElement("canvas"), g = el.getContext("2d")!, show = getComputedStyle(document.querySelector(".cn h1") ?? document.body).fontFamily, body = `"Google Sans Flex Variable", sans-serif`; el.width = W; el.height = H;
  g.fillStyle = "#1c144a"; g.fillRect(0, 0, W, H); g.fillStyle = "#fff"; let size = 104; do g.font = `780 ${size}px ${show}`; while (g.measureText(story.headline).width > W - 160 && (size -= 4) > 40); g.fillText(story.headline, 80, 210);
  g.fillStyle = "#c9bff5"; g.font = `600 40px ${body}`; g.fillText(`The price went from ${WORTH} to ${Math.round(story.high)}. The company never changed.`, 80, 282, W - 160);
  const top = 370, tall = 470, hi = story.high * 1.06, lo = Math.min(...ticks.map((t) => t.price)) * 0.9, X = (k: number) => 80 + (k / Math.max(1, ticks.length - 1)) * (W - 160), Y = (p: number) => top + tall - ((p - lo) / (hi - lo)) * tall, line = () => { g.beginPath(); ticks.forEach((t, i) => (i ? g.lineTo(X(i), Y(t.price)) : g.moveTo(X(i), Y(t.price)))); };
  g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 5; g.lineCap = "round"; g.lineJoin = "round"; g.setLineDash([4, 18]); g.beginPath(); g.moveTo(80, Y(WORTH)); g.lineTo(W - 80, Y(WORTH)); g.stroke(); g.setLineDash([]); line(); g.strokeStyle = "#120c2b"; g.lineWidth = 26; g.stroke(); line(); g.strokeStyle = "#ffd21f"; g.lineWidth = 13; g.stroke();
  for (const d of deals) { g.beginPath(); g.arc(X(d.k), Y(d.p), 19, 0, 7); g.fillStyle = d.v > 0 ? "#49c6ff" : "#ff8fc7"; g.fill(); g.strokeStyle = "#120c2b"; g.lineWidth = 7; g.stroke(); }
  g.font = `650 34px ${body}`; g.fillStyle = "#49c6ff"; g.fillText("Blue: bought", 80, top + tall + 70); g.fillStyle = "#ff8fc7"; g.fillText("Pink: sold", 330, top + tall + 70);
  g.fillStyle = "#fff"; g.font = `780 88px ${show}`; g.fillText(end.toLocaleString("en-US"), 80, 1090); g.font = `600 36px ${body}`; g.fillStyle = "#c9bff5"; g.fillText("coins, from 1,000", 80, 1138); g.fillText(`My Shadow got ${shadow.toLocaleString("en-US")}`, 80, 1194); g.fillText("capestreet.vercel.app/#crash", 80, 1276);
  if (hero) { const c = hero.cloneNode(true) as SVGSVGElement, img = new Image(); c.setAttribute("xmlns", "http://www.w3.org/2000/svg"); c.setAttribute("width", "340"); c.setAttribute("height", "453"); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(c))}`; await img.decode(); g.drawImage(img, W - 400, H - 470, 330, 440); }
  return new Promise((ok, no) => el.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/png"));
}
export async function shareNight(png: Blob, text: string): Promise<"shared" | "saved" | "closed"> {
  const file = new File([png], "crash-night.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] }) && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ files: [file], text }); return "shared"; } catch (e) { if ((e as Error).name === "AbortError") return "closed"; } }
  const url = URL.createObjectURL(file), a = document.createElement("a"); a.href = url; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10_000); return "saved";
}

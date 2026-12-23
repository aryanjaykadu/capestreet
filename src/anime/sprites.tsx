import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { BOX, Chibi, type Pose } from "../hero/Chibi";
import { Hero } from "../hero/Hero";
import type { HeroLook } from "../hero/types";
import { canvas } from "./paint";

/** Turns a drawing into a picture the scene can move around quickly. */
async function snap(el: React.ReactElement, w: number, h: number, res: number): Promise<HTMLCanvasElement> {
  await new Promise((r) => setTimeout(r)); const box = document.createElement("div"), root = createRoot(box); flushSync(() => root.render(el)); const svg = box.querySelector("svg")!; svg.setAttribute("xmlns", "http://www.w3.org/2000/svg"); svg.setAttribute("width", String(w * res)); svg.setAttribute("height", String(h * res)); const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`; root.unmount();
  const img = new Image(); img.src = src; await img.decode(); const c = canvas(w * res, h * res); c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height); return c;
}
export type Cast = Record<Pose | "face", HTMLCanvasElement>;
export async function cast(look: HeroLook, res = 0.9): Promise<Cast> {
  const poses = Object.keys(BOX) as Pose[], made = await Promise.all([...poses.map((p) => snap(<Chibi look={look} pose={p} />, ...BOX[p], res)), snap(<Hero look={{ ...look, brows: "fierce" }} bust still mood="smug" size={900} />, 900, 900, 1)]);
  return Object.fromEntries([...poses, "face" as const].map((p, i) => [p, made[i]])) as Cast;
}

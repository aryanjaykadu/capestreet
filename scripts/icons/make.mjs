// Draws the other app icons (the main one is made by cash.mjs) to the files phones, browsers and Windows ask for. Run `npm run dev` first, then `npm run icons`.
import { chromium } from "playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const base = process.argv[2] ?? "http://localhost:5173", out = "public/icons";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "msedge" }), page = await browser.newPage({ viewport: { width: 600, height: 600 } });
await page.goto(base);
const icons = await page.evaluate(async () => {
  const { draw, ids } = await import("/scripts/icons/art.tsx");
  return ids.map((id) => ({ id, round: draw({ id, round: true }), full: draw({ id }), safe: draw({ id, safe: true }) }));
});
const shot = async (svg, px, file) => {
  await page.setViewportSize({ width: px, height: px });
  await page.setContent(`<style>*{margin:0}svg{display:block;width:${px}px;height:${px}px}</style>${svg}`);
  await page.screenshot({ path: `${out}/${file}`, omitBackground: true });
};
const manifest = JSON.parse(await readFile("public/manifest.webmanifest", "utf8"));
for (const { id: art, round, full, safe } of icons) {
  const id = art === "classic" ? "mask" : art;
  await writeFile(`${out}/${id}.svg`, round);
  await shot(round, 192, `${id}-192.png`); await shot(round, 512, `${id}-512.png`); await shot(full, 180, `${id}-180.png`); await shot(safe, 512, `${id}-mask.png`);
  const icons = [{ src: `/icons/${id}-192.png`, sizes: "192x192", type: "image/png" }, { src: `/icons/${id}-512.png`, sizes: "512x512", type: "image/png" }, { src: `/icons/${id}-mask.png`, sizes: "512x512", type: "image/png", purpose: "maskable" }];
  // Each look has its own manifest. The app id stays the same, so the browser sees one app with a new icon.
  await writeFile(`${out}/${id}.webmanifest`, JSON.stringify({ ...manifest, icons }, null, 2) + "\n");
}
await browser.close();
console.log(`${icons.length} icons drawn`);

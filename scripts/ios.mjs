// Copies the built web app into the iPhone app, with a word list for the widget. Run with `npm run ios`.
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { createServer } from "vite";
const www = "ios/CapeStreet/www";
await rm(www, { recursive: true, force: true }); await mkdir(www, { recursive: true }); await cp("dist", www, { recursive: true });
const vite = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const { IDEAS } = await vite.ssrLoadModule("/src/tracks/index.ts"); await vite.close();
await writeFile("ios/Widget/words.json", JSON.stringify(IDEAS.map(({ term, meaning }) => ({ term, meaning })).filter((x) => x.meaning.length <= 70)));
console.log("The web app and", IDEAS.length, "words are in the iPhone app.");

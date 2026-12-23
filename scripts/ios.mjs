// Copies the built web app into the iPhone app, with a word list for the widget. Run with `npm run ios`.
import { copyFile, cp, mkdir, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
const www = "ios/CapeStreet/www";
await rm(www, { recursive: true, force: true }); await mkdir(www, { recursive: true }); await cp("dist", www, { recursive: true });
// The widgets on both phones start with the same words and questions.
execFileSync(process.execPath, ["scripts/android.mjs"], { stdio: "inherit" });
await copyFile("android/app/src/main/assets/starter.json", "ios/Widget/starter.json");
console.log("The web app is in the iPhone app.");

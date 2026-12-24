// Works out every built-in colour and saves it for the app. Run `npm run looks` after changing a colour in src/look/mix.ts or src/theme.ts.
import { writeFileSync, existsSync } from "node:fs";
import { createServer } from "vite";
if (!existsSync("src/look/looks.json")) writeFileSync("src/look/looks.json", '{"roles":{},"hues":{},"marks":{}}');
const v = await createServer({ server: { middlewareMode: true, ws: false, hmr: false }, appType: "custom", logLevel: "error", cacheDir: "node_modules/.vite-scripts", optimizeDeps: { noDiscovery: true, include: [] }, ssr: { noExternal: ["@material/material-color-utilities"] } });
const { bake } = await v.ssrLoadModule("/src/look/mix.ts"), out = JSON.stringify(bake());
writeFileSync("src/look/looks.json", out + "\n"); console.log(`Baked ${(out.length / 1024).toFixed(1)} KB of colours.`); await v.close(); process.exit(0);

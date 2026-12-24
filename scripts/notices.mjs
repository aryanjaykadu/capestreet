// Lists every open source part that ships with the app, with its licence. Run with `npm run notices` after changing packages.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
const { packages } = JSON.parse(readFileSync("package-lock.json", "utf8")), read = (f) => readFileSync(f, "utf8").replaceAll("\r\n", "\n").trim();
const SERVER = /node_modules\/(onnxruntime-node|global-agent|sharp)(\/|$)/, BY = { "@micropython/micropython-webassembly-pyscript": "Damien P. George and others", "onnxruntime-common": "Microsoft Corporation", "onnxruntime-web": "Microsoft Corporation", "fancy-canvas": "TradingView, Inc." };
const byText = new Map(), plain = [];
for (const [at, p] of Object.entries(packages)) {
  // Parts that only build the app, or only run on a server, never reach a player.
  if (!at || p.dev || p.optional || !existsSync(at) || SERVER.test(at)) continue;
  const name = `${at.replace(/^.*node_modules\//, "")} ${p.version}`, own = JSON.parse(readFileSync(`${at}/package.json`, "utf8")), kind = p.license ?? own.license ?? "see its website";
  const files = readdirSync(at).filter((f) => /^(licen[sc]e|copying|notice)/i.test(f) && !/\.(js|json|ts)$/.test(f)).sort();
  if (!files.length) { const who = BY[at.replace(/^.*node_modules\//, "")] ?? (typeof own.author === "string" ? own.author : own.author?.name); plain.push(`${name} (${kind})${who ? `, by ${who.replace(/\s*<[^>]*>/, "")}` : ""}${own.homepage ? `, ${own.homepage}` : ""}`); continue; }
  const text = files.map((f) => read(`${at}/${f}`)).join("\n\n"); byText.set(text, [...(byText.get(text) ?? []), `${name} (${kind})`]);
}
const line = "=".repeat(72), extra = `Charts: TradingView Lightweight Charts(tm), Copyright (c) TradingView, Inc. https://www.tradingview.com/

Models people can download inside the app:
Qwen3 1.7B by Alibaba Qwen (Apache-2.0), https://huggingface.co/Qwen/Qwen3-1.7B
all-MiniLM-L6-v2 by Sentence Transformers (Apache-2.0), https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2
Face and hair models by Google MediaPipe, https://ai.google.dev/edge/mediapipe
Cape Judge started from xtremedistil-l6-h256 by Microsoft (MIT), https://huggingface.co/microsoft/xtremedistil-l6-h256-uncased`;
writeFileSync("public/licences.txt", `Cape Street is Copyright (c) 2026 aryanjaykadu. All rights reserved.
The parts below were made by other people and belong to them. Thank you to all of them.

${extra}

Parts that name their licence but don't include its full text:
${plain.sort().join("\n")}

The MIT licence, for the ones above that use it:
Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

${[...byText].map(([t, n]) => `${line}\n${n.sort().join("\n")}\n${line}\n\n${t}`).join("\n\n")}\n`);
for (const [t, n] of [...byText].sort((a, b) => b[0].length - a[0].length).slice(0, 3)) console.log(Math.round(t.length / 1000), "KB", n[0]);
console.log(byText.size, "licence texts,", plain.length, "without one");

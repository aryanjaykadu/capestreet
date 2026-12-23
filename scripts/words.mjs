// Turns src/i18n/words/table.txt (English | Hindi | Hinglish | Spanish) into one small file per language. Run `npm run words` after editing it.
import { readFile, writeFile } from "node:fs/promises";
const dir = "src/i18n/words/", names = ["hi", "hinglish", "es"], out = names.map(() => ({})), slots = (s) => (s.match(/\{\d\}/g) ?? []).sort().join();
for (const line of (await readFile(dir + "table.txt", "utf8")).split(/\r?\n/)) {
  if (!line.trim()) continue; const [en, ...rest] = line.split("|");
  if (rest.length !== 3 || rest.some((x) => !x.trim())) throw new Error(`Needs four parts: ${line}`);
  rest.forEach((x, i) => { if (slots(x) !== slots(en)) throw new Error(`Numbers don't match: ${line}`); if (en in out[i]) throw new Error(`Twice: ${en}`); out[i][en] = x.trim(); });
}
for (const [i, n] of names.entries()) await writeFile(`${dir}${n}.ts`, `// Made from table.txt by \`npm run words\`. Edit that file instead.\nexport default ${JSON.stringify(out[i], null, 1)} as Record<string, string>;\n`);
console.log(Object.keys(out[0]).length, "phrases in", names.join(", "));

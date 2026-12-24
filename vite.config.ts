import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { Readable } from "node:stream";
import site from "./vercel.json" with { type: "json" };

/** Runs the Vercel functions in /api inside the Vite dev server, so `npm run dev` is the whole app. */
function apiDev(): Plugin {
  return {
    name: "capestreet-api-dev",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const name = req.url?.match(/^\/api\/([a-z]+)(?:\?|$)/)?.[1];
        if (!name) return next();
        try {
          const mod = await server.ssrLoadModule(`/api/${name}.ts`);
          const handler = mod[req.method ?? "GET"];
          if (!handler) {
            res.statusCode = 405;
            return res.end();
          }
          const chunks: Buffer[] = [];
          for await (const c of req) chunks.push(c as Buffer);
          const request = new Request(`http://${req.headers.host}${req.url}`, {
            method: req.method,
            headers: req.headers as Record<string, string>,
            body: chunks.length ? Buffer.concat(chunks) : undefined,
          });
          const out: Response = await handler(request);
          res.statusCode = out.status;
          out.headers.forEach((v, k) => res.setHeader(k, v));
          if (!out.body) return res.end();
          Readable.fromWeb(out.body as never).pipe(res);
        } catch (err) {
          server.config.logger.error(String(err));
          res.statusCode = 500;
          res.end(JSON.stringify({ error: "The dev API crashed. Check the terminal." }));
        }
      });
    },
  };
}

/** Our JSX runtime is part of the app. If Vite bundled it as a dependency, it would get its own copy of the chosen language. */
function ownRuntime(): Plugin {
  const ours = (id: string) => id.startsWith("@i18n/");
  return { name: "capestreet-own-runtime", enforce: "post", configResolved(c) { const all = [c.optimizeDeps, ...Object.values(c.environments ?? {}).map((e) => e.optimizeDeps)]; for (const o of all) if (o?.include) o.include = o.include.filter((id) => !ours(id)); } };
}

export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ["STRIPE_"]));
  return { plugins: [react({ jsxImportSource: "@i18n" }), ownRuntime(), apiDev()], resolve: { alias: { "@i18n": `${import.meta.dirname.replace(/\\/g, "/")}/src/i18n` } }, server: { port: 5173 }, /* `npm run preview` sends the same security headers as the live site. */ preview: { headers: Object.fromEntries(site.headers[0].headers.map((h) => [h.key, h.value])) }, /* The colour engine ships files Node can't load by itself, so tests let Vite read it. */ test: { testTimeout: 30_000, server: { deps: { inline: ["@material/material-color-utilities"] } } }, worker: { format: "es" } };
});

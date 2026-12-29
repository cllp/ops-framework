/**
 * En riktig karta i en riktig webbläsare (cllp/lifehub.app#1842), ritad ur KÄLLAN. Delad av `karta-montage.mjs` och de som vill mäta kartan med riktiga rutor.
 *
 * ⛔ SIDAN HÄMTAS FRÅN EN EGEN ADRESS, inte med `setContent`: MapLibres worker är en egen modul (`setWorkerUrl` i `OpsKartaVy`), och en sida utan adress kan inte starta den.
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { build } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";

/** @param {{ rot: string }} val @returns {Promise<{ adress: string, stang: () => void }>} */
export async function kartasida({ rot }) {
  const mapp = fs.mkdtempSync(path.join(rot, ".ops-karta-"));
  /** @type {Map<string, [string, string | Buffer]>} */
  const filer = new Map();
  try {
    const entryFil = path.join(mapp, "entry.jsx");
    fs.writeFileSync(entryFil, fs.readFileSync(path.join(rot, "scripts", "lib", "karta-yta.jsx"), "utf8").replaceAll("OPS_SRC", path.join(rot, "src")));
    const js = await build({ entryPoints: [entryFil], bundle: true, write: false, format: "esm", jsx: "automatic", platform: "browser", target: ["es2022"], define: { "process.env.NODE_ENV": '"production"' }, loader: { ".css": "empty" }, logLevel: "error", nodePaths: [path.join(rot, "node_modules")] });
    filer.set("/app.js", ["text/javascript", js.outputFiles[0].text]);
    const css = (await postcss([tailwind()]).process(`@import "tailwindcss" source(none);\n@import "${path.join(rot, "tokens", "tokens.css")}";\n@source "${path.join(rot, "src")}";\n@source "${entryFil}";\n`, { from: path.join(mapp, "app.css") })).css;
    const font = (/** @type {string} */ p) => fs.readFileSync(path.join(rot, p)).toString("base64");
    const jakarta = `@font-face{font-family:'Plus Jakarta Sans';font-weight:200 800;font-display:block;src:url(data:font/woff2;base64,${font("scripts/lib/typsnitt/plus-jakarta-sans/plus-jakarta-sans-latin-wght.woff2")}) format('woff2');}`;
    const medMarke = css.replace(/url\(["']?[^)"']*glacial-indifference-400\.woff2["']?\)/g, `url(data:font/woff2;base64,${font("fonts/glacial-indifference/glacial-indifference-400.woff2")})`);
    filer.set("/app.css", ["text/css", `${medMarke}\n${jakarta}\n${fs.readFileSync(path.join(rot, "node_modules/maplibre-gl/dist/maplibre-gl.css"), "utf8")}`]);
  } finally {
    fs.rmSync(mapp, { recursive: true, force: true });
  }
  const server = http.createServer((req, res) => {
    const vag = new URL(req.url ?? "/", "http://x").pathname;
    const fil = filer.get(vag);
    if (fil) return void res.writeHead(200, { "content-type": fil[0] }).end(fil[1]);
    // Bara MapLibres egna filer, med ett filnamn utan sökväg.
    const ml = /^\/maplibre-gl\/dist\/([\w.-]+\.mjs)$/.exec(vag);
    if (ml) return void res.writeHead(200, { "content-type": "text/javascript" }).end(fs.readFileSync(path.join(rot, "node_modules/maplibre-gl/dist", ml[1])));
    res.writeHead(vag === "/" ? 200 : 404, { "content-type": "text/html" }).end('<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/app.css"></head><body class="bg-canvas text-ink font-sans"><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
  });
  await new Promise((klar) => server.listen(0, "127.0.0.1", () => klar(undefined)));
  const { port } = /** @type {import("node:net").AddressInfo} */ (server.address());
  return { adress: `http://127.0.0.1:${port}/`, stang: () => server.close() };
}

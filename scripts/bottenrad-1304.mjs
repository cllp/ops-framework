import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { byggYta } from "./lib/byggYta.mjs";
import { startaWebblasare } from "./lib/matVyport.mjs";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [ut, appRot, brandRot] = process.argv.slice(2);
if (!ut || !appRot) throw new Error("Ange bildmapp och appens arbetskopia.");
fs.mkdirSync(ut, { recursive: true });
const data = (f) => `data:image/png;base64,${fs.readFileSync(f).toString("base64")}`;
const bild = { logga: { ljus: data(path.join(brandRot, "lifehub-header-mork-ruta.png")), mork: data(path.join(brandRot, "lifehub-header-ljus-ruta.png")) }, ikon: { ljus: data(path.join(appRot, "web/varumarke/my/ikon/ikon-ljus.png")), mork: data(path.join(appRot, "web/varumarke/my/ikon/ikon-mork.png")) } };
const app = await byggYta({ rot, yta: "scripts/lib/bottenrad-1304-yta.jsx", namn: "bottenrad-1304" });
const { browser } = await startaWebblasare();
const matt = [];
try {
 for (const grupp of ["hem", "prov"]) for (const tema of ["light", "dark"]) {
  const sida = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: tema });
  const fel = []; sida.on("pageerror", (e) => fel.push(e.message));
  await sida.setContent(app.sida.replace("<head>", `<head><script>window.__bottenprov=${JSON.stringify({ bild, grupp })}</script><style>:root{--marke-logga-hojd:28px}</style>`));
  await sida.locator('[data-provvy="/idag"]').waitFor({ timeout: 5000 }).catch((e) => { throw new Error(fel.join("; ") || e.message); }); await sida.evaluate(() => document.fonts.ready);
  const rad = sida.getByRole("navigation", { name: "Snabbnavigering" });
  for (const [vy, label] of [["idag", "Idag"], ["kalender", "Kalender"]]) {
   const knapp = rad.getByRole("link", { name: label, exact: true });
   if (await knapp.getAttribute("href") !== `/${vy}`) throw new Error("Flikens adress är fel");
   await knapp.click(); await sida.locator(`[data-provvy="/${vy}"]`).waitFor();
   if (await knapp.getAttribute("aria-current") !== "page") throw new Error("Fliken visar inte vald vy");
   if (await rad.getByRole("link", { name: /Meddelanden/ }).count()) throw new Error("Meddelanden står i bottenraden");
   await sida.getByRole("link", { name: /Meddelanden/ }).first().waitFor({ state: "visible" });
   const horisontell = await sida.evaluate(() => document.documentElement.scrollWidth > innerWidth);
   if (horisontell) throw new Error("Horisontell sidrullning");
   if (fel.length) throw new Error(fel.join("; "));
   const bildfil = `${grupp}-${tema}-${vy}-390.png`;
   await sida.screenshot({ path: path.join(ut, bildfil), fullPage: true });
   matt.push({ grupp, tema, vy, bildfil, egnaFlikar: true, meddelandenIHuvudet: true, horisontell: false });
  }
  await sida.close();
 }
 fs.writeFileSync(path.join(ut, "matningar.json"), JSON.stringify(matt, null, 2));
 console.log(`${matt.length} byggda fall gröna, hemgrupp och annan grupp i båda teman.`);
} finally { await browser.close(); app.stada(); }

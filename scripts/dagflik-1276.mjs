/** Mäter byggda komponenter, aldrig jsdom eller ersatt produkt-CSS. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { byggYta } from "./lib/byggYta.mjs";
import { startaWebblasare } from "./lib/matVyport.mjs";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [ut, bildmapp, appRot, dist] = process.argv.slice(2);
if (!ut || !bildmapp || !appRot) throw new Error("Ange utmapp, originalbildernas mapp och appens arbetskopia, se docs/arbete-1276.md.");
fs.mkdirSync(ut, { recursive: true });
const data = (fil) => `data:image/png;base64,${fs.readFileSync(fil).toString("base64")}`;
const lifehub = {
  logga: { ljus: data(path.join(bildmapp, "lifehub-header-mork-ruta.png")), mork: data(path.join(bildmapp, "lifehub-header-ljus-ruta.png")) },
  ikon: { ljus: data(path.join(appRot, "web/varumarke/my/ikon/ikon-ljus.png")), mork: data(path.join(appRot, "web/varumarke/my/ikon/ikon-mork.png")) },
};
const sessionstudio = {
  logga: { ljus: data(path.join(appRot, "web/varumarke/sessionstudio/logga/SessionStudio_rubrik_light.png")), mork: data(path.join(appRot, "web/varumarke/sessionstudio/logga/SessionStudio_rubrik_dark.png")) },
  ikon: { ljus: data(path.join(appRot, "web/varumarke/sessionstudio/ikoner/favicon-192.png")), mork: data(path.join(appRot, "web/varumarke/sessionstudio/ikoner/favicon-192.png")) },
};
const app = await byggYta({ rot, yta: "scripts/lib/dagflik-1276-yta.jsx", namn: "dagflik-1276", ...(dist ? { dist: path.resolve(dist) } : {}) });
const { browser } = await startaWebblasare();
const fel = [];
const matningar = [];
const krav = (villkor, text) => { if (!villkor) throw new Error(text); };
try {
  for (const [marke, bild, hojd] of [["lifehub", lifehub, 28], ["sessionstudio", sessionstudio, 23]]) {
    for (const tema of ["ljus", "mork"]) {
      for (const width of [390, 1280]) {
        const namn = `${marke}-${tema}-${width}`;
        const sida = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: tema === "mork" ? "dark" : "light" });
        sida.setDefaultTimeout(5000);
        const sidfel = [];
        sida.on("pageerror", (e) => sidfel.push(e.message));
        try {
          const html = app.sida.replace("<head>", `<head><script>window.__dagprov=${JSON.stringify({ bild })}</script><style>:root{--marke-logga-hojd:${hojd}px}</style>`);
          await sida.setContent(html);
          await sida.locator("[data-provvy]").waitFor();
          await sida.evaluate(() => document.fonts.ready);
          await sida.screenshot({ path: path.join(ut, `${namn}.png`), fullPage: true });
          krav(sidfel.length === 0, sidfel.join("; "));
          if (width === 1280) {
            const matt = await sida.evaluate(() => {
              const imgs = [...document.querySelectorAll('[data-marke="ordmarke"] img')];
              const img = imgs.find((n) => getComputedStyle(n).display !== "none");
              const bild = img?.getBoundingClientRect();
              const grupp = document.querySelector("[data-gruppkort]")?.getBoundingClientRect();
              return { hojd: bild?.height, mitt: bild ? bild.x + bild.width / 2 : null, gruppMitt: grupp ? grupp.x + grupp.width / 2 : null };
            });
            matningar.push({ namn, ...matt });
            krav(Math.abs(matt.hojd - hojd) <= 1, `Loggans höjd ${matt.hojd}, väntat ${hojd}`);
            krav(matt.mitt !== null && matt.gruppMitt !== null && Math.abs(matt.mitt - matt.gruppMitt) <= 1, `Loggan och gruppkortet är inte centrerade: ${JSON.stringify(matt)}`);
            await sida.getByRole("button", { name: "Fäll ihop grupplistan" }).click();
            await sida.waitForFunction(() => getComputedStyle(document.querySelector('[data-marke="monogram"]')).opacity === "1");
            const ikon = await sida.locator('[data-marke-ikon] img').evaluateAll((imgs) => {
              const img = imgs.find((n) => getComputedStyle(n).display !== "none");
              const r = img?.getBoundingClientRect();
              return r ? { bredd: r.width, hojd: r.height } : null;
            });
            krav(ikon && Math.abs(ikon.bredd - 40) <= 1 && Math.abs(ikon.hojd - 40) <= 1, "Den infällda ikonen ändrade mått");
          } else {
            const rad = sida.getByRole("navigation", { name: "Snabbnavigering" });
            const flik = rad.getByRole("link", { name: "Byt till Kalender", exact: true });
            krav(await flik.getAttribute("href") === "/kalender", "Trycket leder inte till Kalender");
            krav(await flik.locator("[data-dagprick]").count() === 2, "Två prickar saknas");
            const ikonMatt = await flik.locator("svg").first().boundingBox();
            const prickMatt = await flik.locator("[data-dagprick]").first().boundingBox();
            krav(ikonMatt && Math.abs(ikonMatt.width - 22) <= 0.1 && Math.abs(ikonMatt.height - 22) <= 0.1, "Dagflikens ikon är inte 22 px");
            krav(prickMatt && Math.abs(prickMatt.width - 3) <= 0.1 && Math.abs(prickMatt.height - 3) <= 0.1, "Dagflikens prickar är inte 3 px");
            await rad.screenshot({ path: path.join(ut, `${namn}-idag-rad.png`) });
            const baslinjer = await rad.locator("a > span:last-child,button > span:last-child").evaluateAll((els) => els.filter((el) => el.textContent.trim() && getComputedStyle(el).position !== "absolute").map((el) => el.getBoundingClientRect().y));
            krav(baslinjer.length === 4 && Math.max(...baslinjer) - Math.min(...baslinjer) <= 1, `Etiketterna står olika: ${baslinjer}`);
            const chattIHuvudet = sida.locator("header").getByRole("link", { name: /Meddelanden/ });
            krav(await chattIHuvudet.count() === 0 || !await chattIHuvudet.first().isVisible(), "Chatten står kvar i telefonens huvud");
            await flik.click();
            await sida.locator('[data-provvy="/kalender"]').waitFor();
            await rad.screenshot({ path: path.join(ut, `${namn}-kalender-rad.png`) });
            await rad.getByRole("link", { name: /Meddelanden/ }).click();
            await rad.screenshot({ path: path.join(ut, `${namn}-meddelanden-rad.png`) });
            krav(await rad.getByRole("link", { name: "Gå till Kalender" }).getAttribute("href") === "/kalender", "Den senast besökta vyn glöms");
            await rad.getByRole("link", { name: "Gå till Kalender" }).click();
            await sida.locator('[data-provvy="/kalender"]').waitFor();
            const datum = sida.locator('[data-cal-day="2026-12-14"]');
            await datum.first().click();
            const knapp = rad.locator("[data-ops-dagflik]");
            await knapp.dispatchEvent("pointerdown", { button: 0, pointerType: "touch", clientX: 35, clientY: 850 });
            await sida.waitForTimeout(650);
            await knapp.dispatchEvent("pointerup", { pointerType: "touch" });
            const meny = sida.getByRole("dialog", { name: "Idag och Kalender" });
            await meny.waitFor();
            await sida.screenshot({ path: path.join(ut, `${namn}-meny.png`), fullPage: true });
            await meny.getByRole("button", { name: "Ny händelse" }).click();
            await sida.waitForFunction(() => window.__dagprov.skapad?.includes("2026-12-14"));
            matningar.push({ namn, baslinjer, datum: "2026-12-14", meny: "samma komponent som Verktyg" });
          }
          console.log(`GRÖN ${namn}`);
        } catch (e) {
          fel.push(`${namn}: ${e.message}`);
          await sida.screenshot({ path: path.join(ut, `${namn}-fel.png`), fullPage: true }).catch(() => {});
        } finally { await sida.close(); }
      }
    }
  }
} finally {
  await browser.close();
  app.stada();
}
fs.writeFileSync(path.join(ut, "matningar.json"), JSON.stringify({ matningar, fel }, null, 2));
for (const f of fel) console.log(`RÖD ${f}`);
console.log(`8 fall, ${fel.length} fel`);
process.exitCode = fel.length ? 1 : 0;

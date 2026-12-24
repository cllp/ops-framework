#!/usr/bin/env node
/**
 * Mäter att medlemslistans rader linjerar (cllp/lifehub.app#1508, #1552).
 * En rad utan ⋮ ska ha samma vänsterkant och samma högerkant som en rad med.
 * jsdom har ingen layout, så måttet tas i webbläsaren.
 */
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/postcss";
import { chromium } from "playwright";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "__tests__", "fixtures", "medlemslista-1552");

const server = await createServer({
  configFile: false,
  root: rot,
  plugins: [react()],
  css: { postcss: { plugins: [tailwind()] } },
  server: { port: 0, strictPort: false, host: "127.0.0.1" },
  resolve: { dedupe: ["react", "react-dom"] },
});
await server.listen();
const adress = server.resolvedUrls?.local?.[0];
if (!adress) {
  await server.close();
  throw new Error("medlemslista-linje-1552: Vite gav ingen adress.");
}

const chrome = process.env.OPS_CHROMIUM || "/usr/local/bin/google-chrome";
const browser = await chromium.launch({ executablePath: chrome, headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(adress, { waitUntil: "networkidle" });
  await page.getByText("Kim", { exact: true }).waitFor();
  const matt = await page.evaluate(() => {
    const kant = (id) => {
      const rad = document.querySelector(`[data-medlemslist-rad="${id}"]`);
      const form = rad?.querySelector("[data-medlemsrad-form]");
      if (!(form instanceof HTMLElement)) throw new Error(`ingen rad ${id}`);
      return form.getBoundingClientRect().left;
    };
    const hoger = (id) => {
      const rad = document.querySelector(`[data-medlemslist-rad="${id}"]`);
      if (!(rad instanceof HTMLElement)) throw new Error(`ingen rad ${id}`);
      return rad.getBoundingClientRect().right;
    };
    return { utan: kant("kim"), med: kant("bo"), agent: kant("agent_grok"), hogerUtan: hoger("kim"), hogerMed: hoger("bo") };
  });
  const fel = [];
  if (Math.abs(matt.utan - matt.med) > 1) fel.push(`vänster Kim ${matt.utan} mot Bo ${matt.med}`);
  if (Math.abs(matt.utan - matt.agent) > 1) fel.push(`vänster Kim ${matt.utan} mot agent ${matt.agent}`);
  if (Math.abs(matt.hogerUtan - matt.hogerMed) > 1) fel.push(`höger Kim ${matt.hogerUtan} mot Bo ${matt.hogerMed}`);
  if (fel.length) {
    console.error(`medlemslista-linje-1552: RÖTT. ${fel.join("; ")}`);
    process.exitCode = 1;
  } else {
    console.log(`medlemslista-linje-1552: vänster ${matt.utan}, höger ${matt.hogerUtan}, rader med och utan åtgärder linjerar.`);
  }
} finally {
  await browser.close();
  await server.close();
}

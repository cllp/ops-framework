#!/usr/bin/env node
/**
 * Vakt: det som sätts ihop för hand i stället för att hämtas ur ramverket (cllp/lifehub.app#1840). Vilken del som gäller står i `KOMPONENTER.md`.
 * Taken är dagens antal och får bara sjunka. I ramverket ingår de delar som äger saken (`OpsFilePicker` äger sitt filfält, `OpsButton` sin knapp).
 *
 *   node scripts/check-hopsatta-delar.mjs                                             (ramverkets komponenter)
 *   node node_modules/ops-framework/scripts/check-hopsatta-delar.mjs src/verktyg --tak-filfalt=2 ...   (en apps verktyg)
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { kor } from "./lib/dubbel.mjs";

const element = (/** @type {any} */ n, /** @type {string} */ namn) => n.type === "JSXOpeningElement" && n.name?.name === namn;
const attribut = (/** @type {any} */ n, /** @type {string} */ namn, /** @type {string} */ varde) =>
  n.attributes?.some((/** @type {any} */ a) => a.type === "JSXAttribute" && a.name?.name === namn && a.value?.type === "StringLiteral" && a.value.value === varde);

/** @type {import("./lib/dubbel.mjs").Regel[]} */
export const REGLER = [
  { namn: "filfalt", text: "Välj fil med OpsFilePicker.", traffar: (n) => element(n, "input") && attribut(n, "type", "file") },
  { namn: "urklipp", text: "Skriv inte till urklipp själv; använd en gemensam kopiera-knapp.", traffar: (n) => n.type === "MemberExpression" && n.object?.name === "navigator" && n.property?.name === "clipboard" },
  { namn: "portal", text: "Dialoger och ark är OpsModal och OpsAtgardsblad.", traffar: (n) => n.type === "CallExpression" && (n.callee?.name === "createPortal" || n.callee?.property?.name === "createPortal") },
  { namn: "felrad", text: "Fel visas med OpsBanner.", traffar: (n) => element(n, "p") && attribut(n, "role", "alert") },
  { namn: "lista", text: "Listor är OpsListrad och OpsListradLista.", traffar: (n) => element(n, "ul") },
  { namn: "knapp", text: "Knappar är OpsButton.", traffar: (n) => element(n, "button") },
];

const TAK = { filfalt: 14, urklipp: 7, portal: 4, felrad: 142, lista: 96, knapp: 314 };

kor({ namn: "check-hopsatta-delar", rot: path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), egenKatalog: "src/components", egnaTak: TAK, egetGolv: 150, regler: REGLER });

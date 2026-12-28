#!/usr/bin/env node
/**
 * Vakt: serverns prövning och svar byggs inte en gång till (cllp/lifehub.app#1840). Medlemskapet prövas på ett ställe och nekandet har en form.
 * Taken är dagens antal och får bara sjunka.
 *
 *   node scripts/check-server-provning.mjs                                               (ramverkets src/node)
 *   node node_modules/ops-framework/scripts/check-server-provning.mjs functions --tak-status=52 ...   (en apps server)
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { kor } from "./lib/dubbel.mjs";

const strang = (/** @type {any} */ n) => (n?.type === "StringLiteral" ? n.value : n?.type === "TemplateElement" ? n.value.cooked : null);

/** @type {import("./lib/dubbel.mjs").Regel[]} */
export const REGLER = [
  { namn: "status", text: "Pröva medlemskapet på ett ställe.", traffar: (n) => n.type === "BinaryExpression" && /^!==?$/.test(n.operator) && (strang(n.right) === "aktiv" || strang(n.left) === "aktiv") },
  { namn: "nekande", text: "Meningen ska komma ur en gemensam prövning.", traffar: (n) => ["Du är inte med i gruppen.", "Logga in först."].includes(strang(n) ?? "") },
  { namn: "egetnej", text: "Använd serverns gemensamma nej.", traffar: (n) => (n.type === "FunctionDeclaration" && n.id?.name === "nej") || (n.type === "VariableDeclarator" && n.id?.name === "nej" && /Function/.test(n.init?.type ?? "")) },
  { namn: "andrad", text: "Säg ändrad på ett sätt i svaren.", traffar: (n) => n.type === "ObjectProperty" && ["andrad", "andrat"].includes(n.key?.name ?? n.key?.value) },
];

const TAK = { status: 5, nekande: 0, egetnej: 2, andrad: 6 };

kor({ namn: "check-server-provning", rot: path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), egenKatalog: "src/node", egnaTak: TAK, egetGolv: 5, regler: REGLER });

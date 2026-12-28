#!/usr/bin/env node
/**
 * Vakt: de fasta orden och tiden skrivs inte en gång till (cllp/lifehub.app#1840). Orden står i `FASTA_ORD` (`src/lib/ord.js`), tid och dag i `src/lib/format.js`.
 * Taken är dagens antal och får bara sjunka.
 *
 *   node scripts/check-fasta-ord.mjs                                                   (ramverkets src)
 *   node node_modules/ops-framework/scripts/check-fasta-ord.mjs src --tak-fastaord=40 ...   (en apps källor)
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FASTA_ORD } from "../src/lib/ord.js";
import { kor } from "./lib/dubbel.mjs";

const PAR = new Set(Object.values(FASTA_ORD).map((o) => `${o.sv}|${o.en}`));
const strang = (/** @type {any} */ n) => (n?.type === "StringLiteral" ? n.value : n?.type === "TemplateElement" ? n.value.cooked : null);
const falt = (/** @type {any} */ n, /** @type {string} */ namn) => strang(n.properties?.find((/** @type {any} */ p) => p.type === "ObjectProperty" && (p.key?.name ?? p.key?.value) === namn)?.value);
const arEgen = (/** @type {string} */ fil) => /(^|\/)lib\/(ord|format)\.js$/.test(fil);

/** @type {import("./lib/dubbel.mjs").Regel[]} */
export const REGLER = [
  { namn: "fastaord", text: "Hämta ordet ur FASTA_ORD.", traffar: (n, fil) => !arEgen(fil) && n.type === "ObjectExpression" && PAR.has(`${falt(n, "sv")}|${falt(n, "en")}`) },
  { namn: "verktygsord", text: "Ett verktyg läggs till och tas bort, det installeras inte och slås inte på.", traffar: (n) => /(^|[^\p{L}])(installera\p{L}*|påslagen|påslagna)(?!\p{L})/iu.test(strang(n) ?? "") },
  {
    namn: "egentid",
    text: "Dag och klockslag kommer ur format.js (formatTime, formatNar, formatDate).",
    traffar: (n, fil) =>
      !arEgen(fil) &&
      ((n.type === "FunctionDeclaration" && /^(klockslag(et)?|narText)$/.test(n.id?.name ?? "")) ||
        (n.type === "VariableDeclarator" && /^(klockslag(et)?|narText)$/.test(n.id?.name ?? "")) ||
        (n.type === "CallExpression" && /^toLocale(Time|Date)?String$/.test(n.callee?.property?.name ?? ""))),
  },
];

const TAK = { fastaord: 97, verktygsord: 22, egentid: 8 };

kor({ namn: "check-fasta-ord", rot: path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), egenKatalog: "src", egnaTak: TAK, egetGolv: 200, regler: REGLER });

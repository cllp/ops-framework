/**
 * Läsningen bakom `check-sprak` (cllp/lifehub.app#1769): varje text i en komponentfil som kan nå skärmen, en skärmläsare eller en tooltip
 * utan att språket frågats. Samma slags läsning som appens `check-hardkodad-svenska`, men strängare: ramverket ritar inget eget ord
 * utanför en ordbok, så en text på en synlig plats räknas vilket språk den än står på.
 *
 * Tre regler:
 *  1. JSX-text med en bokstav.
 *  2. En sträng på en synlig plats (barn i JSX, eller ett attribut som läses eller hörs), också i en ternär, `??`, `||` eller mall.
 *  3. Var som helst annars: en sträng som ser svensk ut (å, ä, ö eller ett ord ur listan), och en sträng som ser ut som prosa.
 *
 * Det som INTE räknas, och varför:
 *  - ordböcker (`{ sv, en }`), `ORD_*`, `*_SV`/`*_EN` och val på `"en"`/`"sv"`: det är språkhanteringen själv.
 *  - `new …Error(…)`, `throw`, `console.*`, `utvecklingsvarning` och `rapporteraFel`: till den som bygger och till loggen, aldrig till personen.
 *  - kod: import, jämförelser, nycklar, klasser, id:n, adresser.
 */
import { parse } from "@babel/parser";

/** Svenska ord utan å, ä och ö som en komponent kan rita. Inget ord som också är engelska eller kod. */
const SVENSKA_ORD = new Set(
  ("och att inte ingen inga alla bara eller med utan efter fel gick gar utfall slag spara sparar sparat avbryt visa visar dolj ta bort byt namn ny nytt nya " +
    "redigera medlemmar medlem agare ladda ned upp sok soker hamta hamtar mer fler mindre spela pausa spola ljud ljudet fil filen filer grupp gruppen dag vecka tid tider " +
    "idag i har kan ska det detta ett den dem mina sina din ditt dina hur vad vem vidare tillbaka kvar innan eftersom alltid aldrig kommer igen senaste forsta hela " +
    "totalt summa inget valj vald valt flytta jobb verktyg typer rader steg regel regler kunder gaster oversikt skriv till om av som den finns saknas okant uppmatt stod sedan").split(" "),
);
// Ord som ensamma är för vanliga i kod för att räknas utan sällskap.
const AMBIG = new Set(["i", "om", "av", "som", "till", "med", "slag", "grupp", "fil", "tid", "dag", "steg", "ny", "namn", "kan", "den", "har", "upp", "mer", "ta"]);

/** @param {string} t */
export function arSvensk(t) {
  if (/[åäöÅÄÖ]/.test(t)) return true;
  const s = t.trim();
  const ord = s.split(/[\s,.:;!?()"'«»/…·]+/).filter((o) => /^[A-Za-z]+$/.test(o));
  const mening = /\s/.test(s);
  if (!mening && !/^[A-Z]/.test(s)) return false;
  return ord.some((o) => SVENSKA_ORD.has(o.toLowerCase()) && (!AMBIG.has(o.toLowerCase()) || /^[A-Z]/.test(s)));
}

/** Prosa: börjar med versal eller innehåller två riktiga ord, och bär inga tecken som hör till kod eller klasser. */
export function arProsa(t) {
  const s = t.trim();
  if (/[-_:=\[\]{}<>\\|#@$%^*~`]|\w\.\w|\(\)|\//.test(s)) return false;
  if (/^[A-Z][a-z]{2,}( [a-z]+)+[.?!…]?$/.test(s)) return true;
  return /^[A-Z][a-z]{2,}[.?!…]$/.test(s);
}

/** Attribut vars sträng läses, hörs eller visas. */
const SYNLIGT_ATTRIBUT = /^(aria-label|aria-valuetext|aria-description|aria-roledescription|title|alt|placeholder|label|hint|description|text|tooltip|message|body|heading|subtitle|caption|summary|banner|rubrik|etikett|beskrivning|.*(Label|Etikett|Text|Titel|Title|Rubrik|Beskrivning|Hint|Namn))$/;

const HAR_BOKSTAV = /\p{L}/u;

/**
 * @param {string} kod
 * @returns {{ rad: number, text: string }[]}
 */
export function traffarIFil(kod) {
  const ast = parse(kod, { sourceType: "module", plugins: ["jsx"] });
  /** @type {{ rad: number, text: string }[]} */
  const ut = [];
  const lagg = (/** @type {any} */ n, /** @type {string} */ t) => ut.push({ rad: n.loc.start.line, text: t.trim().replace(/\s+/g, " ") });

  const namn = (/** @type {any} */ p) => (p?.type === "ObjectProperty" && !p.computed ? (p.key.name ?? p.key.value) : null);
  const harNyckel = (/** @type {any} */ o, /** @type {string} */ k) => o?.type === "ObjectExpression" && o.properties.some((/** @type {any} */ p) => namn(p) === k);
  const anrop = (/** @type {any} */ a) => (a.type === "CallExpression" || a.type === "OptionalCallExpression" ? (a.callee.name ?? a.callee.property?.name ?? "") : "");

  /** Är noden värdet på en synlig plats? Går uppåt genom ternär, logik och mall. */
  function synlig(/** @type {any} */ n, /** @type {any[]} */ anor) {
    let barn = n;
    for (let i = anor.length - 1; i >= 0; i--) {
      const a = anor[i];
      if (a.type === "ConditionalExpression" && a.test !== barn) barn = a;
      else if (a.type === "LogicalExpression" || a.type === "TemplateLiteral" || (a.type === "BinaryExpression" && a.operator === "+")) barn = a;
      else if (a.type === "JSXExpressionContainer") {
        const over = anor[i - 1];
        if (over?.type === "JSXAttribute") return SYNLIGT_ATTRIBUT.test(String(over.name.name));
        return over?.type === "JSXElement" || over?.type === "JSXFragment";
      } else if (a.type === "JSXAttribute") return SYNLIGT_ATTRIBUT.test(String(a.name.name));
      else return false;
    }
    return false;
  }

  function undantagen(/** @type {any} */ n, /** @type {any[]} */ anor) {
    const over = anor[anor.length - 1];
    if (!over) return false;
    if (/^(ImportDeclaration|ExportAllDeclaration|ExportNamedDeclaration)$/.test(over.type)) return true;
    if (over.type === "ObjectProperty" && over.key === n) return true;
    if (over.type === "BinaryExpression" && /^[=!]==?$/.test(over.operator)) return true;
    if (over.type === "JSXAttribute" && (over.name.name === "enterKeyHint" || !SYNLIGT_ATTRIBUT.test(String(over.name.name)))) return true;
    return anor.some((a) => {
      if (a.type === "ThrowStatement") return true;
      if (a.type === "NewExpression" && /Error$/.test(a.callee.name ?? "")) return true;
      const f = anrop(a);
      if (f === "utvecklingsvarning" || f === "rapporteraFel" || f === "ordet") return true;
      if (a.type === "CallExpression" && a.callee.type === "MemberExpression" && a.callee.object.name === "console") return true;
      if (a.type === "VariableDeclarator" && /(^|_)(SV|EN)($|_)|^ORD(_|$)|^(sv|en)$/.test(a.id.name ?? "")) return true;
      if (a.type === "ConditionalExpression" && /["'](en|sv)["']/.test(kod.slice(a.test.start, a.test.end))) return true;
      return false;
    });
  }

  function ga(/** @type {any} */ n, /** @type {any[]} */ anor) {
    if (!n || typeof n.type !== "string") return;
    // En ordbok är språkhanteringen. Bara en engelsk rad med å, ä eller ö är fel även här.
    if (harNyckel(n, "sv") && harNyckel(n, "en")) {
      for (const p of n.properties) {
        if (namn(p) !== "en") continue;
        const v = p.value;
        if (v.type === "StringLiteral" && /[åäöÅÄÖ]/.test(v.value)) lagg(v, v.value);
      }
      return;
    }
    let text = null;
    if (n.type === "JSXText") text = n.value;
    else if (n.type === "StringLiteral") text = n.value;
    else if (n.type === "TemplateElement") text = n.value.cooked ?? n.value.raw;
    if (text !== null && HAR_BOKSTAV.test(text)) {
      if (n.type === "JSXText") lagg(n, text);
      else if (!undantagen(n, anor) && (synlig(n, anor) || arSvensk(text) || arProsa(text))) lagg(n, text);
    }
    for (const k of Object.keys(n)) {
      if (k === "loc" || k === "leadingComments" || k === "trailingComments" || k === "innerComments" || k === "comments") continue;
      const v = n[k];
      if (Array.isArray(v)) for (const c of v) ga(c, [...anor, n]);
      else if (v && typeof v.type === "string") ga(v, [...anor, n]);
    }
  }
  ga(ast.program, []);
  return ut;
}

import { describe, expect, it } from "vitest";
import { arDatumformat } from "../lib/officefil.js";
import { arSystemfil } from "../lib/zipfil.js";
import { githubMarkdown } from "../lib/githubdokument.js";
import { htmlSomText, tolkaEml } from "../lib/mejlfil.js";
import { markdownSomText, splitInline, splitMarkdown, utanLankar } from "../lib/markdown.js";
import { sieOre, tolkaSie } from "../lib/sie.js";
import { textfilnamn } from "../lib/textfil.js";
import { tolkaEfaktura } from "../lib/efaktura.js";
import { tolkaIcs, tolkaVcf } from "../lib/kalenderfil.js";
import { tolkaImport } from "../lib/kalenderimport.js";
import { lasXml } from "../lib/xmlnod.js";

/*
 * Ingen tolk får ta kvadratisk tid på en trasig eller fientlig fil (cllp/lifehub.app#884): en enda sådan fil låste fliken.
 *
 * ⛔ PROVET MÄTER TILLVÄXTEN, INTE MILLISEKUNDERNA. Fyra gånger så lång indata ska ta ungefär fyra gånger så lång tid; kvadratiskt tar sexton.
 * Gränsen är nio, mitt emellan, så att en långsam dator eller en skräpsamling inte fäller ett linjärt fall. Under `BRUS_MS` mäts bara klockan.
 */
const LANGDER = [20_000, 40_000, 80_000];
const KVOT_MAX = 9;
const BRUS_MS = 0.5;

/** `tecken` upprepat till ungefär `n` tecken. */
const upp = (tecken, n) => tecken.repeat(Math.max(1, Math.floor(n / tecken.length)));

/** Så många varv tiderna mäts. Det bästa per längd räknas. */
const VARV = 5;

/** Tiden för ett anrop i ms, mätt en gång: snabba anrop upprepas tills de går att mäta. */
function matEnGang(fn) {
  let antal = 0;
  const start = performance.now();
  let gatt = 0;
  do {
    fn();
    antal += 1;
    gatt = performance.now() - start;
  } while (gatt < 10);
  return gatt / antal;
}

/**
 * Den bästa tiden för varje anrop. Last på datorn kan bara göra en mätning långsammare, så den minsta är närmast sanningen.
 * ⛔ VARVEN GÅR ÖVER ALLA LÄNGDER: en tillfällig last ska inte träffa alla mätningar av en och samma längd och förvrida kvoten.
 */
function matTider(anrop) {
  const basta = anrop.map(() => Infinity);
  for (let varv = 0; varv < VARV; varv += 1) {
    anrop.forEach((fn, i) => {
      basta[i] = Math.min(basta[i], matEnGang(fn));
    });
    // Ett anrop på över en sekund är redan kvadratiskt, och fler varv säger inget nytt.
    if (basta.some((t) => t > 1000)) break;
  }
  return basta;
}

const byte = (s) => new TextEncoder().encode(s);
const eml = (rubriker, kropp = "") => byte(`Subject: x\r\n${rubriker}\r\n\r\n${kropp}`);
const ics = (rader) => `BEGIN:VCALENDAR\r\n${rader}\r\nEND:VCALENDAR\r\n`;

/** @type {Array<[string, (n: number) => unknown, (indata: any) => unknown]>} */
const FALL = [
  ["xml: långt attributnamn utan =", (n) => `<a ${upp("b", n)}/>`, lasXml],
  ["xml: namn och blanksteg utan =", (n) => `<a ${upp("b", n / 2)}${upp(" ", n / 2)}/>`, lasXml],
  ["xml: = och blanksteg utan citat", (n) => `<a ${upp("b= ", n)}/>`, lasXml],
  ["xml: oavslutat citat", (n) => `<a b="${upp("x", n)}`, lasXml],
  ["xml: oavslutade taggar", (n) => upp("<", n), lasXml],
  ["xml: oavslutade kommentarer", (n) => upp("<!--", n), lasXml],
  ["xml: många namnrymder och element", (n) => `<a ${Array.from({ length: n / 40 }, (_, i) => `xmlns:n${i}="u"`).join(" ")}>${upp("<b/>", n / 2)}</a>`, lasXml],
  ["xml: entiteter", (n) => `<a>${upp("&a", n)}</a>`, lasXml],
  ["xml: barn med egna namnrymder", (n) => `<a ${Array.from({ length: n / 40 }, (_, i) => `xmlns:n${i}="u"`).join(" ")}>${upp(`<b xmlns="v"/>`, n / 2)}</a>`, lasXml],
  ["e-faktura: långt tal", (n) => `<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" ${upp("b", n)}><ID>${upp("1", n)}</ID></Invoice>`, (s) => tolkaEfaktura(byte(s))],

  ["mejl html: <", (n) => upp("<", n), htmlSomText],
  ["mejl html: blanksteg utan radbrytning", (n) => `${upp(" ", n)}x`, htmlSomText],
  ["mejl html: tabbar utan radbrytning", (n) => `a${upp("\t", n)}x`, htmlSomText],
  ["mejl html: oavslutade <script", (n) => upp("<script", n), htmlSomText],
  ["mejl html: oavslutade <style>", (n) => upp("<style>", n), htmlSomText],
  ["mejl html: <br och blanksteg", (n) => `<br${upp(" ", n)}`, htmlSomText],
  ["mejl html: &#", (n) => upp("&#1", n), htmlSomText],
  ["mejl: html-del med <", (n) => eml("Content-Type: text/html", upp("<", n)), tolkaEml],
  ["mejl: kodade ord utan slut", (n) => eml(`From: ${upp("=?", n)}`), tolkaEml],
  ["mejl: kodat ord och blanksteg", (n) => eml(`From: =?utf-8?Q?a?=${upp(" ", n)}x`), tolkaEml],
  ["mejl: parametrar med citat", (n) => eml(`Content-Type: text/plain; a=${upp('"', n)}`), tolkaEml],
  ["mejl: vikta rader", (n) => eml(`From: a${upp("\r\n ", n)}`), tolkaEml],
  ["mejl: datum", (n) => eml(`Date: ${upp("1 ", n)}`), tolkaEml],

  ["office: datumformat med [", (n) => upp("[", n), arDatumformat],
  ["office: datumformat med citat", (n) => upp('"a', n), arDatumformat],
  ["office: datumformat med omvända snedstreck", (n) => upp("\\", n), arDatumformat],
  ["zip: systemfilsnamn", (n) => upp("/._", n), arSystemfil],

  ["md: [", (n) => upp("[", n), splitInline],
  ["md: ![", (n) => upp("![", n), splitInline],
  ["md: [a]( utan )", (n) => upp("[a](", n), splitInline],
  ["md: ![a]( utan )", (n) => upp("![a](", n), splitInline],
  ["md: nästlad bild med osäkert namn", (n) => `${upp("![", n)}a](%)`, (s) => splitInline(s, { bilder: true })],
  ["md: tom länkadress", (n) => `${upp("[", n)}a]()`, splitInline],
  ["md: stjärnor", (n) => upp("*a ", n), splitInline],
  ["md: understreck", (n) => upp(" _a", n), splitInline],
  ["md: backtick", (n) => `\`${upp("a", n)}`, splitInline],
  ["md: adress med punkter", (n) => `http://${upp(".", n)}a`, splitInline],
  ["md: rubrik med radavgränsare", (n) => `#${upp(" ", n)}\u2028x`, splitMarkdown],
  ["md: punkt med radavgränsare", (n) => `-${upp(" ", n)}\u2028x`, splitMarkdown],
  ["md: kryssruta med radavgränsare", (n) => `- [x]${upp(" ", n)}\u2028x`, splitMarkdown],
  ["md: tabellstreck", (n) => `|a|\n${upp("| ", n)}x`, splitMarkdown],
  ["md: listpunkt på många rader", (n) => `- a\n${upp("bbbbbbb\n", n)}`, splitMarkdown],
  ["md: utdrag", (n) => upp("[", n), markdownSomText],
  ["md: tomrader efter borttagen länk", (n) => `x http://a.se${upp("\n ", n)}y`, (s) => utanLankar(s, ["http://a.se"])],
  ["github: bild utan )", (n) => `![](${upp("a", n)}`, githubMarkdown],
  ["github: många ![]( utan )", (n) => upp("![](", n), githubMarkdown],
  ["github: många [a]( utan )", (n) => upp("[a](", n), githubMarkdown],
  ["github: [", (n) => `${upp("[", n)})`, githubMarkdown],

  ["sie: citattecken", (n) => `#FLAGGA 0\n#FNAMN ${upp('"', n)}`, tolkaSie],
  ["sie: lång rad", (n) => `#FLAGGA 0\n#KONTO 1 "${upp("\\", n)}`, tolkaSie],
  ["sie: klamrar", (n) => `#FLAGGA 0\n#VER ${upp("{", n)}`, tolkaSie],
  ["sie: långt belopp", (n) => `${upp("1", n)}x`, sieOre],
  ["ics: lång rad utan kolon", (n) => ics(upp("A;", n)), tolkaIcs],
  ["ics: citattecken", (n) => ics(upp('"', n)), tolkaIcs],
  ["ics: vikta rader", (n) => ics(`SUMMARY:a${upp("\r\n ", n)}`), tolkaIcs],
  ["ics: många larm", (n) => ics(`BEGIN:VEVENT\r\n${upp("BEGIN:VALARM\r\n", n)}`), tolkaIcs],
  ["vcf: quoted-printable", (n) => `BEGIN:VCARD\r\nFN;ENCODING=QUOTED-PRINTABLE:${upp("=", n)}\r\nEND:VCARD`, tolkaVcf],
  ["vcf: semikolon", (n) => `BEGIN:VCARD\r\nN:${upp(";", n)}\r\nEND:VCARD`, tolkaVcf],
  ["kalenderimport: samma UID många gånger", (n) => ics(upp("BEGIN:VEVENT\r\nUID:a\r\nDTSTART:20300101\r\nEND:VEVENT\r\n", n * 8)), tolkaImport],
  ["textfil: filnamn ur blanksteg", (n) => `${upp("a ", n)}`, textfilnamn],
];

describe("tolkarnas tid växer linjärt", () => {
  it.each(FALL)(
    "%s",
    (_namn, bygg, kor) => {
      const tider = matTider(
        LANGDER.map((n) => {
          const indata = bygg(n);
          return () => kor(indata);
        }),
      );
      const kvot = tider[2] / Math.max(tider[0], BRUS_MS);
      const text = LANGDER.map((n, i) => `${n / 1000}k ${tider[i].toFixed(2)} ms`).join(", ");
      if (process.env.VISA_TID) process.stdout.write(`TID\t${_namn}\t${text}\tkvot ${(tider[2] / tider[0]).toFixed(1)}\n`);
      expect(kvot, text).toBeLessThan(KVOT_MAX);
    },
    120_000,
  );
});

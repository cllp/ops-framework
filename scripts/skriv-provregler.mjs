#!/usr/bin/env node
/**
 * Skriver provreglerna ur regelfragmentet, inför emulatorkörningen.
 *
 * ⛔ GENERERAD OCH ALDRIG HANDSKRIVEN. Provas en handskriven kopia av reglerna
 * bevisar proven att någon skrev rätt en gång, inte att `regelfragment()` gör
 * det. Det är samma falska grönhet som arbetsreglernas "tautologisk lista":
 * provet kan inte faila på det det finns för att fånga.
 *
 * ⛔ FILEN ÄR GIT-IGNORERAD. Två sanningar om samma regeltext, en genererad och
 * en committad, glider isär i samma sekund som någon rättar den incheckade.
 *
 * Kör: node scripts/skriv-provregler.mjs
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { mejlregelfragment } from "../src/lib/mejl.js";
import { beskrivenappdataregelfragment, beskrivningsregelfragment, bibliotekregelfragment, delningsregelfragment, gastregelfragment, lagringsregelfragment, gruppadSamling, handelseregelfragment, kalenderregelfragment, kalendervalsregelfragment, katalogregelfragment, konfigloggregelfragment, minnesregelfragment, modulinstallningsregelfragment, platsregelfragment, regelfragment, samtalsregelfragment, versionsregelfragment } from "../src/lib/regler.js";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ut = path.join(rot, "rules", "provregler.rules");

/*
 * ⛔ `handelser` OCH `konfig` ÄR PÅHITTADE APP-SAMLINGAR, med flit. Ramverket
 * äger dem inte, och det är just det proven ska visa: samma fragment skyddar en
 * samling ramverket aldrig hört talas om. `konfig` kräver ägare, så skillnaden
 * mellan de två skrivvillkoren också blir mätt.
 *
 * ⛔ `stampelrader` (0.135.0, lifehub.app#409) ÄR EN APPS EGEN SAMLING med `skaparfalt: "skapadAv"`: `gruppadSamling` prövar inte skaparen inuti, så en app som vill
 *   att en klient aldrig ska kunna skriva eller ta bort `via` på sina rader anger fältet. Provet i `rules/__tests__/skapare-via.test.mjs` mäter att valet faktiskt gör det.
 *
 * ⛔ `kataloger` ÄR RAMVERKETS EGET FRAGMENT (#162), INTE `gruppadSamling`
 * direkt: `katalogregelfragment` är den funktion en app faktiskt limmar in,
 * och provet ska mäta DEN, inte mönstret den råkar bygga på.
 *
 * ⛔ `konfiglogg` ÄR RAMVERKETS FRAGMENT FÖR ÄNDRINGSLOGGEN (0.39.0, #188), med samlingsnamnet som en app skickar in det.
 *
 * ⛔ `samtal` MED FÖRVALDA NAMN (0.34.0): samma skäl, det är `samtalsregelfragment()` som provas. `tradar` (0.68.0) skickas UTTRYCKLIGEN: den har inget förval.
 *   Samma sak för chattens nattskiva (#273): `status` och de undersamlingar och fält som följer, alla uttryckligen påslagna, så att
 *   `rules/__tests__/chattnatt.test.mjs` mäter dem. Att de är AVSLAGNA utan nyckel mäts byte för byte i jsdom-proven.
 *
 * ⛔ KALENDRARNA MED FÖRVALDA NAMN (0.36.0, #179 F0): `kalenderregelfragment()`, alltså `gruppkalendrar`,
 * `users/{uid}/minaKalendrar` och `users/{uid}/kalenderposter`.
 *
 * ⛔ KALENDERDELNINGARNA (0.154.0, cllp/lifehub.app#485): `kalenderregelfragment({ kalenderdelningar: "kalenderdelningar" })`. Namnet är påhittat, som hos en app. Med det släpps
 *   mottagarens läsning av en delad kalender och dess poster in; utan det är texten byte för byte 0.153.0:s (mätt i `src/__tests__/kalenderdelning.test.js`), och
 *   `rules/__tests__/kalendrar.test.mjs` visar att ingen annan läser något ändå.
 *
 * ⛔ KALENDERVALEN (0.151.0): `kalendervalsregelfragment("kalenderval")`, alltså `users/{uid}/kalenderval/{gruppId}`. Namnet är påhittat, som hos en app. Bara personen själv läser och skriver.
 *
 * ⛔ HÄNDELSEMODELLEN MED FÖRVALDA NAMN (0.37.0, #179 F3): `handelseregelfragment()`, alltså svaren under
 * `handelser/{hid}/svar/{uid}`. `kalhandelser` är en påhittad APP-samling vars block är skrivet som en app skriver sitt:
 * handskrivet, med ramverkets `opsHandelsefaltGiltiga` anropad. Det är den funktionen provet mäter, inte blocket runt den.
 *
 * ⛔ DELTAGANDET (0.285.0, cllp/lifehub.app#1067): `handelseregelfragment({ deltagande: "deltagande" })`. Namnet är påhittat, som hos en app. Med det
 *   får fragmentet blocket `handelser/{hid}/deltagande/{pid}` och `opsHandelsefaltGiltiga` prövar `utfall`; utan det är texten byte för byte den förra
 *   (mätt i `src/__tests__/deltagande-1067.test.jsx`). `rules/__tests__/deltagande.test.mjs` mäter blocket och utfallet i `kalhandelser`.
 *
 * ⛔ MEJLKÖN (0.76.0, #101): `mejlregelfragment("mejlko")`. Namnet är påhittat här, precis som hos en app.
 *   Catch-all nekar också, så provet läser att just det här blocket finns i den genererade texten.
 *
 * ⛔ MODULINSTÄLLNINGAR (0.88.0): `modulinstallningsregelfragment("modulinstallningar")`. Namnet är påhittat,
 *   samma sak som hos en app. Pinnen till huvudmenyn provas inte här: den ligger kvar på gruppen.
 *
 * ⛔ DELNINGSLÄNKARNA (0.119.0, lifehub.app#356): `delningsregelfragment("delningar", { gruppdelar: true })` (gruppdelarna 0.125.0, lifehub.app#377). Namnet är påhittat, som hos en app. Catch-all nekar
 *   också, så `rules/__tests__/delningar.test.mjs` läser att just det här blocket finns i den genererade texten.
 *
 * ⛔ GÄSTINBJUDNINGARNA (0.131.0, lifehub.app#389): `gastregelfragment("gastinbjudningar")`. Namnet är påhittat, som hos en app. Sessionerna, platserna och räknarna (`gastsessioner`, `gastplatser`,
 *   `gastraknare` i `rules/__tests__/gaster.test.mjs`) har MEDVETET ingen match: catch-allen nekar dem, och provet läser att det är så.
 *
 * ⛔ EN HÄNDELSES FILER (0.121.0, lifehub.app#366): `bibliotekregelfragment("bibliotek", { handelser: "handelser" })` och
 *   `lagringsregelfragment({ bibliotek: { ..., handelsefiler: true } })`. `handelser` är samma påhittade app-samling som ovan
 *   (`gruppadSamling("handelser")`), så händelsens grupp slås upp där. Utan flaggorna är båda texterna byte för byte de förra.
 *
 * ⛔ ETT ÄRENDES FILER (0.122.0, lifehub.app#366 punkt 3): `bibliotekregelfragment("bibliotek", { handelser: "handelser", arenden: "inkorg" })` och
 *   `lagringsregelfragment({ bibliotek: { ..., handelsefiler: true, arendefiler: true } })`. `inkorg` är appens ärendesamling (där ett ärende bor: inkorgsposten),
 *   här en påhittad samling utan block av eget: regelfragmentet slår bara upp posten, så klienten når den inte i provet, och den läggs in med reglerna avstängda.
 *   Händelsens och ärendets grenar ligger i samma fil, så att proven för en händelse också visar att den inte rubbats av ärendets.
 *
 * ⛔ GRUPPENS EGNA PLATSER (0.155.0, cllp/ops-framework#469): `bibliotekregelfragment("bibliotek", { ..., platser: true })`, `lagringsregelfragment({ bibliotek: { ..., platser: true } })` och
 *   `platsregelfragment("bibliotekplatser")` (platsernas egen samling, namnet påhittat som hos en app). Platsen `plats~<grupp>~<id>` slås inte upp: `rules/__tests__/platser.test.mjs`.
 *
 * ⛔ HTML-DOKUMENTENS VERSIONER (0.156.0, cllp/ops-framework#472): `bibliotekregelfragment("bibliotek", { ..., versioner: "bibliotekversioner" })` och `versionsregelfragment("bibliotekversioner", { bibliotek: "bibliotek" })`
 *   (versionernas egen samling, namnet påhittat som hos en app). `rules/__tests__/htmldokument.test.mjs`.
 *
 * ⛔ BESKRIVNA APPAR (0.99.0): `beskrivenappdataregelfragment("appdata")` och `beskrivningsregelfragment("appbeskrivningar")`.
 *   Namnen är påhittade, som hos en app.
 */
const SAMTALSVAL = /** @type {const} */ ({ tradar: "tradar", status: "status", reaktioner: "reaktioner", omrostningsval: "omrostningsval", omrostningsroster: "omrostningsroster", omnamnanden: true, citat: true, fasta: "fasta", bilagor: true, bilagaSamling: "bilagor", tyst: "tyst", amnen: true, projekt: true, flera: true });
const text = `rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {

${regelfragment()}
${gruppadSamling("handelser")}
${gruppadSamling("konfig", { agareKravsForSkrivning: true })}
${gruppadSamling("stampelrader", { skaparfalt: "skapadAv" })}
${katalogregelfragment("kataloger")}
${konfigloggregelfragment("konfiglogg")}
${samtalsregelfragment(SAMTALSVAL)}
${kalenderregelfragment({ kalenderdelningar: "kalenderdelningar" })}
${kalendervalsregelfragment("kalenderval")}
${handelseregelfragment({ deltagande: "deltagande" })}
${mejlregelfragment("mejlko")}
${bibliotekregelfragment("bibliotek", { handelser: "handelser", arenden: "inkorg", platser: true, versioner: "bibliotekversioner" })}
${versionsregelfragment("bibliotekversioner", { bibliotek: "bibliotek" })}
${platsregelfragment("bibliotekplatser")}
${delningsregelfragment("delningar", { gruppdelar: true })}
${gastregelfragment("gastinbjudningar")}
${minnesregelfragment("gruppmine", { nekaUrMejl: SAMTALSVAL })}
${modulinstallningsregelfragment("modulinstallningar")}
${beskrivenappdataregelfragment("appdata")}
${beskrivningsregelfragment("appbeskrivningar")}
    // Påhittad app-samling (se filhuvudet): appens eget block, med ramverkets fält prövade av opsHandelsefaltGiltiga.
    match /kalhandelser/{id} {
      allow read: if opsArMedlem(resource.data.groupId);
      allow create: if opsArMedlem(request.resource.data.groupId)
        && opsHandelsefaltGiltiga(request.resource.data, {});
      allow update: if opsArMedlem(resource.data.groupId)
        && request.resource.data.groupId == resource.data.groupId
        && opsHandelsefaltGiltiga(request.resource.data, resource.data);
      allow delete: if false;
    }
    // ⛔ Catch-all sist, och den nekar. En samling utan block ska falla här och
    // inte råka ärva någon annans villkor.
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
`;

fs.mkdirSync(path.dirname(ut), { recursive: true });
fs.writeFileSync(ut, text, "utf8");
console.log(`skriv-provregler: ${path.relative(rot, ut)}, ${text.split("\n").length} rader`);

/*
 * ⛔ DIREKTSAMTALEN (cllp/lifehub.app#946 skiva 1): samma regler, med samtalens fragment byggt med `direkt: true`. En egen fil och inte provreglerna: mutationsproven i `chattnatt` och `tradar`
 * letar efter den exakta texten utan direktsamtal, och den ska de fortsätta hitta. `rules/__tests__/direktsamtal.test.mjs` läser den här, och provet kräver att resten är byte för byte samma.
 */
const utan = samtalsregelfragment(SAMTALSVAL);
const med = samtalsregelfragment({ ...SAMTALSVAL, direkt: true });
if (!text.includes(utan)) throw new Error("skriv-provregler: samtalens fragment hittas inte i provreglerna, och direktsamtalens fil kan inte byggas ur dem.");
const utDirekt = path.join(rot, "rules", "provregler-direkt.rules");
fs.writeFileSync(utDirekt, text.replace(utan, () => med), "utf8");
console.log(`skriv-provregler: ${path.relative(rot, utDirekt)}, samtalen med direktsamtal`);

/*
 * ⛔ STORAGE-REGLERNA PROVAS OCKSÅ (granskningen av PR 365, 0.101.0). `lagringsregelfragment({ bibliotek })` hade inget prov i något
 * repo, och Mitt biblioteks gren där var alltså ett påstående. Samma namn som Firestore-reglerna ovan, så att storage-regelns
 * uppslag (`firestore.get`) träffar de rader proven lägger in.
 */
const utLagring = path.join(rot, "rules", "provlagring.rules");
const lagring = `rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
${lagringsregelfragment({ bibliotek: { gruppPrefix: "grupper", postPrefix: "bibliotek", samling: "bibliotek", handelsefiler: true, arendefiler: true, platser: true } })}
    match /{allaFiler=**} {
      allow read, write: if false;
    }
  }
}
`;
fs.writeFileSync(utLagring, lagring, "utf8");
console.log(`skriv-provregler: ${path.relative(rot, utLagring)}, ${lagring.split("\n").length} rader`);
process.exit(0);

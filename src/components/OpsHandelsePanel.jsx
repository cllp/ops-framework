import { useEffect, useId, useRef, useState } from "react";
import { definierade, forvalda, ordet } from "../lib/ord.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { cx } from "../lib/cx.js";
import { attachmentSize, isImage } from "../lib/file.js";
import { handelsetid } from "../lib/handelsepanel.js";
import { DATUM_EJ_SATT } from "../lib/handelsemodell.js";
import { fargprick } from "../lib/kalenderfarg.js";
import { slagPrick } from "../lib/slag.js";
import { text } from "../lib/sprak.js";
import { tillaggFor } from "../lib/tillagg.js";
import { AndraIkon, DatumIkon, FilIkon, KalenderIkon, KlockaIkon, LankIkon, PilHogerIkon, PlatsIkon } from "./icons.jsx";
import { OpsAtgardsblad } from "./OpsAtgardsblad.jsx";
import { OpsEmpty } from "./OpsEmpty.jsx";
import { OpsHelp } from "./OpsHelp.jsx";
import { OpsStatusDot } from "./OpsStatusDot.jsx";
import { TillbakaKnapp } from "./TillbakaKnapp.jsx";
import { HandelseDelning, ORD_HANDELSEDELNING } from "./HandelseDelning.jsx";
import { HandelseFlytta } from "./HandelseFlytta.jsx";
import { HandelseKopiera } from "./HandelseKopiera.jsx";
import { Ursprungsrad } from "./Ursprungsrad.jsx";
import { Knapprad } from "./Knapprad.jsx";
import { useOpsDetaljlage } from "./detaljlage.js";

/**
 * Händelsepanelen: en händelse på en egen sida, med Tillbaka överst (0.40.0, #214).
 *
 * ══ ⛔ SESSIONSTUDIOS EVENTDETAIL, I SS ORDNING (CP 2026-10-01) ═════════════════════════════════════════════════════
 *
 * CP: "Vi behöver en händelsepanel. Så man navigerar dit från kalender och från idag. Händelsepanelen skall ha en tillbaka knapp.
 * Kolla SessionStudio." SS `views/EventDetailRouteView.jsx:97-104` är en rad "‹ Tillbaka" (`text-sm text-muted`, `ChevronLeft w-5`)
 * och `components/eventDetail/EventDetailInlinePanel.jsx:54-83` + `EventDetailInfoTabInline.jsx:129-165` ritar händelsen under den, i den här
 * ordningen, och den här panelen ritar samma:
 *
 *   1. Tillbaka.
 *   2. Titeln (`text-lg sm:text-xl font-bold`) med statusen på samma rad, till höger.
 *   3. Raden under titeln: typen (ikon och ord), gruppen ("Grupp: Namn") och kalendern.
 *   4. Informationsrutan: datumet stort med en kalenderikon, tiden med en klocka, platsen. Bara det händelsen HAR.
 *   5. Beskrivningen, i en egen ruta.
 *   6. Svaren (Kommer / Kommer inte), bara för en händelse som kräver svar.
 *
 * ⛔ DET SOM INTE ÄR MED, OCH VARFÖR: SS har fyra flikar under rubriken (Info, Bibliotek, Chatt, Aktivitet), en statusväljare, redigera
 * och exportknappar, serie, datumomröstning och bokade resurser. Det är appens data och appens åtgärder, och ramverket känner inte
 * ett bibliotek eller en chatt. Det en app vill lägga till går in som `atgarder` (knapparna högst upp, som SS penna och export) och
 * som `svar`; flikar och bibliotek hör till en senare leverans och ritas inte som döda flikar i väntan på den.
 * ⛔ 0.60.0 (#251, beslut 0003): en APP som vill lägga till en sektion gör det som ett tillägg på platsen `handelse.sektion` (`moduler`
 * och `grupp` nedan), aldrig genom att ändra panelen.
 *
 * ══ ⛔ ALLTID EN VÄG TILLBAKA ═════════════════════════════════════════════════════════════════════════════════════════
 *
 * Tillbaka står överst i ALLA tre lägen: händelsen finns, den läses (`laddar`) och den finns inte (`handelse` är `null`). En länk
 * till en händelse som tagits bort, eller som personen inte får se, ska inte lämna någon på en tom sida utan utgång. "Finns inte"
 * skrivs ut som ett svar och inte som en tom ruta (arbetsreglernas punkt 5), och är inte detsamma som "läses".
 *
 * ══ ⛔ RAMVERKET KÄNNER INTE APPENS DATA ═════════════════════════════════════════════════════════════════════════════
 *
 * Panelen får en färdig `handelse` ur appens egen källa, i de fält ramverket redan läser på en händelse (`HANDELSEKONTRAKT`: `datum`,
 * `slutDatum`, `tid`, `slutTid`, `heldag`, `kravSvar`) plus det appen löst upp till ord: titel, typens namn och ikon, gruppens namn.
 * Svaren kommer som `svar`, en färdig nod (appens `<OpsSvar>` med sin källa): ramverket vet inte var svaren ligger. Kräver händelsen
 * svar (`kravSvar`) och `svar` saknas kastar panelen, för då hade en händelse som frågar visat sig utan frågan.
 *
 * ⛔ Panelen öppnas av skalet (`OpsAppShell` `handelsepanel`, adressen `?handelse=<id>`, se `lib/handelsepanel.js`). Den kan också
 * ritas fristående, med en egen `onTillbaka`.
 *
 * @typedef {object} HandelseVy
 * @property {string} id
 * @property {string} titel
 * @property {string} [datum] `YYYY-MM-DD`. ⛔ Saknas i läget "Datum ej satt" (0.127.0, `lib/handelsemodell.js`): informationsrutan säger då `datumEjSattEtikett`
 *   i stället för ett datum, och ritar ingen tid.
 * @property {string} [nar] (0.145.0, cllp/ops-framework#446) När, i appens egna ord ("Om 3 dagar, senast 28 okt"), för en rad som inte har ett riktigt datum
 *   (en rad i Idag har bara en text). Står i informationsrutan i stället för "Datum ej satt" när `datum` saknas. Har raden ett `datum` gäller datumet.
 * @property {string} [narTillagg] (0.327.0, lifehub.app#1346) Det som följer `nar` i grått på samma rad ("76 dagar sen" efter "Förföll 30 sep").
 * @property {boolean} [forsenad] (0.327.0) Posten är försenad: datumraden står i rött. Ordet står i `nar` ("Förföll"), så färgen bär inte betydelsen ensam.
 * @property {ReadonlyArray<{ etikett: string, varde: import("react").ReactNode, under?: import("react").ReactNode }>} [fakta] (0.327.0) Faktan som etikett och
 *   värde, med luft och utan streck. `under` står i grått under värdet (ett organisationsnummer under namnet). Ersätter en tabell i `beskrivning`.
 * @property {string} [anteckning] (0.327.0) En anteckning skriven för en människa, i en mjuk ruta under faktan.
 * @property {string} [hjalp] (0.327.0) Systemtext om posten ("Försvinner när underlaget ändras"): står bakom frågetecknet överst, inte i faktan.
 * @property {string} [slutDatum] Sista dagen, inklusive.
 * @property {string} [tid] `HH:MM`.
 * @property {string} [slutTid] `HH:MM`.
 * @property {boolean} [heldag]
 * @property {{ namn: string, ikon?: import("react").ReactNode, slag?: 1 | 2 | 3 }} [typ] Typen i appens ord. `slag` färgar ikonen (samma ton som raden i Idag), och `namn` står alltid bredvid: en färg ensam säger ingenting.
 * @property {"oppet" | "pagar" | "vantar" | "klart" | "akut"} [status] Kräver `statusWords`.
 * @property {{ namn: string, farg: 1 | 2 | 3 | 4 | 5 | 6 | string }} [kalender] Kalendern händelsen ligger i. Färgen står aldrig ensam: namnet står bredvid.
 * @property {string} [grupp] Gruppens namn.
 * @property {string} [plats]
 * @property {string} [kalla] (0.134.0) Var händelsen hör hemma när den INTE ändras här, appens ord, till exempel "Från Apple, ändras i Apple". Står under typ, grupp och kalender som ett eget faktum.
 *   Ramverket skriver inte orden själv: bara appen vet att källan är Apple och inte Google.
 * @property {{ namn: string, typ?: "manniska" | "agent" | "okand" } | string} [skapadAv] (0.43.0, #224) Vem som skapade händelsen, i `laesSkapare`s form.
 * @property {string} [skapad] (0.43.0, #224) När, ISO-8601. Raden "Skapad av Namn, 29 sep 09:12" ritas bara när båda finns, som i listan.
 * @property {import("./Ursprungsrad.jsx").Ursprung} [ursprung] (0.43.0, #224) Var händelsen hör hemma: modulen, och valfritt en länk tillbaka.
 * @property {import("react").ReactNode} [beskrivning] Löptext, eller en färdig nod (en app som visar markdown skickar `<OpsMarkdown>`).
 * @property {boolean} [kravSvar] Gruppens medlemmar ombeds svara. Kräver `svar`.
 * @property {import("../lib/file.js").Bilaga | null} [bilaga] (0.45.0, #221) En bild eller ett dokument, i SAMMA form som ett ärendes bilaga
 *   (`OpsFilePicker` och `lib/file.js`): en data-URL i händelsens eget dokument. ⛔ LAGRINGEN OCH TAKET ÄR APPENS. Ramverket ritar bara det
 *   appen skickar; hur stor bilagan får vara (`maxChars` på `OpsFilePicker`) följer av var appen lagrar den. I Firestore är dokumentets gräns
 *   1 048 576 byte och dokumentet bär mer än bilagan, så taket ska ligga under den med marginal (bolag-ops: 700 000 tecken, samma som ärenden).
 *   Ska bilagorna bli många, stora eller långlivade är svaret en fillagring och inte ett högre tak.
 *
 * @param {object} props
 * @param {HandelseVy | null} props.handelse `null`: händelsen finns inte (och `laddar` är inte sant).
 * @param {boolean} [props.laddar] Appen läser händelsen ännu. Visar en väntan i stället för "finns inte".
 * @param {() => void} props.onTillbaka
 * @param {import("react").ReactNode} [props.svar] Svaren. Ritas bara när `handelse.kravSvar` är sant.
 * @param {import("react").ReactNode} [props.deltagande] (0.285.0, cllp/lifehub.app#1067) Vilka som var med och hur länge, normalt appens `<OpsDeltagande>` med sin källa, för de
 *   händelsetyper appen låter fråga. Ritas efter svaren och före kommentarerna. Komponenten avgör själv när den syns (efter slutet, eller med ett utfall), så panelen lägger ingen rubrik och inget villkor.
 * @param {import("react").ReactNode} [props.kommentarer] (0.48.0, #232) Tråden, normalt appens `<OpsKommentarer>` med sin källa. Ritas sist,
 *   under svaren, för varje händelse som får den. Ramverket vet inte var kommentarerna ligger.
 * @param {import("react").ReactNode} [props.filer] (0.121.0, cllp/lifehub.app#366) Händelsens filer, normalt appens `<OpsHandelsefiler>` med sin källa. Ritas efter bilagan och före svaren, för varje
 *   händelse som får den. Sektionen har sin egen rubrik ("Filer"), så panelen lägger ingen. Ramverket vet inte var filerna ligger. Den singulära `bilaga` ovan är kvar tills appen migrerat den (beslut 0002, steg 3).
 * @param {() => void} [props.onRedigera] (0.40.0) Pennan: SS redigera. Ritas BARA när appen ger den, så att en person som inte får ändra händelsen inte ser en knapp som nekas. Normalt `() => oppna("handelse", { id })` ur `useOppnaSkapa()`, som öppnar skalets skapa-panel i redigeringsläge. Ramverket känner varken regeln eller datan: appen avgör vem som får, och formuläret och sparandet är appens.
 * @param {string} [props.redigeraEtikett] Pennans namn för skärmläsaren. Förval "Redigera".
 * @param {string} [props.flyttaEtikett] (0.123.0) Knappen och rutans rubrik. Förval "Flytta till kalender".
 * @param {string} [props.flyttaMinaRubrik] (0.123.0) Rubriken över mina egna kalendrar i rutan. Förval "Mina kalendrar".
 * @param {string} [props.bekraftaTitel] (0.123.0) Bekräftelsens rubrik när en post blir en gruppens händelse. Förval "Flytta till gruppens kalender?".
 * @param {string} [props.bekraftaText] (0.123.0) Bekräftelsens text, med `{titel}`, `{grupp}` och `{kalender}`. Förval säger att gruppens medlemmar ser den och att den tas bort ur den egna kalendern.
 * @param {string} [props.bekraftaKnapp] (0.123.0) Förval "Flytta".
 * @param {string} [props.avbrytEtikett] (0.123.0) Förval "Avbryt".
 * @param {string} [props.stangEtikett] (0.123.0) Skärmläsarnamn på rutans stängknapp. Förval "Stäng".
 * @param {string} [props.flyttFelEtikett] (0.123.0) Orden före orsaken när en flytt faller. Förval "Det gick inte att flytta".
 * @param {ReadonlyArray<import("../lib/flytta.js").Flyttmal>} [props.flyttmal] (0.123.0, cllp/lifehub.app#371) Vart den här posten eller händelsen får flyttas, ur
 *   `flyttmal()`. Med minst ett val ritar panelen "Flytta till kalender" under informationsrutan; tom eller utelämnad ritar ingenting (en knapp
 *   utan val är en död knapp). ⛔ Listan är ett ERBJUDANDE och ingen behörighet: servern (`createFlyttaService`) prövar allt på nytt.
 * @param {(mal: import("../lib/flytta.js").Flyttmal) => void | Promise<void>} [props.onFlytta] (0.123.0) Anropas med valet. Appen anropar rätt serveranrop efter
 *   `mal.atgard` (`byt`: `flyttaPost` eller `flyttaHandelse`, `konvertera`: `goraPostTillHandelse`) och navigerar efteråt, till exempel till den nya händelsen.
 *   Kräver `flyttmal`-val (kastar annars). Kastar anropet visar panelen orsaken och lämnar rutan öppen. En `konvertera` frågar först: "gruppens medlemmar ser den då".
 * @param {ReadonlyArray<import("./LankRad.jsx").Lank>} [props.delningar] (0.125.0, cllp/lifehub.app#377) Händelsens aktiva publika länkar, ur `lista({ uid, groupId, handelseId })` med `url` ifylld (`delningsUrl(bas, rad.sokvag)`; en gammal rad utan `sokvag` är ingen händelselänk). Varje länk står i panelen med sin FULLA adress som text,
 *   sin rättighet, om den har kod och när den går ut, med Kopiera och Återkalla, så att den går att klippa ur och skicka. Utan länkar står en rad som säger det. Krävs med `onDela` (kastar annars): en tom lista är "inga länkar", en utelämnad är "inte läst".
 * @param {(val: { dagar: number | null, kod: string | null, gruppdel: string, handelsedel: string }) => Promise<import("./LankRad.jsx").Lank>} [props.onDela] (0.125.0) Ritar sektionen "Delade länkar" med knappen Dela. Anropas med valen i rutan (`dagar` är `null` för ingen gräns, som är förvalet; `kod` är `null` utan kod; `gruppdel` och `handelsedel` är
 *   rensade adressdelar) och ska svara med den nya länken `{ id, url, giltigTill, harKod }`, normalt anropet till `createDelningService().skapa({ handelseId, gruppdel, handelsedel, dagar, kod })` och `delningsUrl(bas, svar.sokvag)`. Kastar anropet visas orsaken och rutan står kvar; är felets `kod` `adress-upptagen` föreslås en annan adress. ⛔ Ritas bara när appen ger den, som `onRedigera`: servern prövar medlemskapet och appens regel.
 * @param {(arg: { id: string }) => Promise<void>} [props.onAterkalla] (0.125.0) Återkallar en länk (`createDelningService().aterkalla`). Krävs med `onDela`. Raden försvinner först när anropet lyckats; kastar det visas orsaken i raden.
 * @param {(inmatning: { id: string, url: string, till: string }) => Promise<void | boolean> | void | boolean} [props.onMejlaLank] (0.128.0, cllp/lifehub.app#356) Skickar den nyss skapade länken med mejl (appens mejlväg). Med den visar dialogen Dela efter skapandet fältet "Skicka till mejl" och knappen Skicka; ramverket prövar adressen (`epostFel`) innan anropet och visar svaret, lyckat eller inte. Hör till `onDela`. Utan den syns inget fält.
 * @param {string} [props.delningGruppdel] (0.125.0, granskningen av PR 417) Gruppdelen gruppen redan använt i en länk (`gruppdelar({ uid, groupId }).senaste`), föreslagen i Dela-rutan före ett namn ur gruppens namn. En gruppdel tillhör en grupp för alltid: tar en annan grupp den först svarar servern `adress-upptagen` med `del: "gruppdel"` och rutan föreslår en annan.
 * @param {ReadonlyArray<{ id: string, namn: string, farg?: 1|2|3|4|5|6|string }>} [props.kopieraTill] (0.134.0, cllp/lifehub.app#402) Kalendrarna personen får skapa i, ur appens regler. Med minst ett val ritar panelen "Kopiera till…" under
 *   informationsrutan, för ALLA händelser, egna som externa. Tom eller utelämnad ritar ingen knapp. ⛔ Listan är ett ERBJUDANDE och ingen behörighet: appen prövar på nytt när kopian skapas.
 * @param {(arg: { handelse: HandelseVy, malKalenderId: string }) => void | Promise<void>} [props.onKopiera] (0.134.0) Anropas med händelsen och vald kalender. ⛔ Ramverket öppnar inget formulär själv: appen öppnar Ny händelse ifylld, eller skapar kopian direkt.
 *   Kastar anropet visas orsaken och rutan står kvar. Kräver `kopieraTill` med val (kastar annars).
 * @param {ReadonlyArray<{ kalenderId: string, namn: string }>} [props.kopierad] (0.134.0) Var händelsen redan är kopierad. Med minst en rad står "Redan kopierad till X" i panelen, och väljs en sådan kalender frågar rutan innan en ny kopia görs.
 * @param {string} [props.kopieraEtikett] (0.134.0) Knappen. Förval "Kopiera till…".
 * @param {string} [props.kopieraRubrik] (0.134.0) Rutans rubrik. Förval "Kopiera till kalender".
 * @param {string} [props.kopieradEtikett] (0.134.0) Raden när en kopia finns, med `{kalendrar}`. Förval "Redan kopierad till {kalendrar}".
 * @param {string} [props.kopieraRedanOrd] (0.134.0) Under en kalender i listan som redan har en kopia. Förval "Redan kopierad".
 * @param {string} [props.kopieraVarningTitel] (0.134.0) Förval "Kopiera igen?".
 * @param {string} [props.kopieraVarningText] (0.134.0) Varningen, med `{titel}` och `{kalender}`.
 * @param {string} [props.kopieraIgenKnapp] (0.134.0) Förval "Kopiera ändå".
 * @param {string} [props.kopieraFelEtikett] (0.134.0) Orden före orsaken när en kopia faller. Förval "Det gick inte att kopiera".
 * @param {{ atgarder: ReadonlyArray<import("../lib/radkallor.js").Atgard>, dela: import("../lib/radkallor.js").Delning | null }} [props.knapprad] (0.145.0, cllp/ops-framework#446) Knappraden längst ned, för en rad som inte är en
 *   händelse (en påminnelse, en faktura, ett ärende), ur `losKnapprad` på radens källa i `kallor`. Raden står alltid sist och fast i botten, med källans knappar och Dela sist; går raden inte att
 *   dela står skälet i klartext och ingen död knapp ritas (`dela.skal`). `dela: null` betyder att källan inte svarat, och då gäller ramverkets förvalda skäl. Utelämnad ritas ingen rad: en händelse är som förut.
 *   Appen skickar sällan den själv: `OpsRadPanel` bygger den ur manifestet.
 * @param {string} [props.knappradEtikett] (0.145.0) Skärmläsarens namn på knappraden. Förval "Åtgärder".
 * @param {string} [props.delaEtikett] (0.145.0) Dela-knappen. Förval "Dela".
 * @param {string} [props.delaSkalForord] (0.145.0) Ordet före skälet när raden inte går att dela. Förval "Går inte att dela:".
 * @param {string} [props.delaIstalletForord] (0.145.0) Ordet före vad man gör i stället. Förval "Gör så här i stället:".
 * @param {string} [props.delaStandardSkal] (0.145.0) Skälet när källan inte har svarat på `dela`. Förval "Den här raden går inte att dela härifrån ännu."
 * @param {string} [props.atgardFelEtikett] (0.147.0, cllp/ops-framework#451) Felraden i knappraden när en åtgärd avslås utan text. Med text står texten. Förval "Det gick inte."
 * @param {import("react").ReactNode} [props.atgarder] Appens egna knappar, högst upp till höger bredvid titeln (SS export m.fl.), efter pennan.
 * @param {ReadonlyArray<import("./OpsAtgardsblad.jsx").Atgard>} [props.meny] (cllp/lifehub.app#1866) Appens rader i en meny med tre punkter sist i titelraden. Med listan, också en tom, ligger panelens egna
 *   Flytta till kalender, Kopiera till och Dela i samma meny i stället för som knappar på sidan, och öppnar samma rutor. De står efter appens rader men före en rad med `fara`. Listan Delade länkar och raden
 *   "Redan kopierad till" ritas då bara när det finns något där. Utelämnad: knapparna står på sidan som förut.
 * @param {boolean} [props.svarForst] (cllp/lifehub.app#1866) Svaren och deltagandet står direkt efter när och var. Förval: efter filerna, som förut.
 * @param {{ oppet?: string, pagar?: string, vantar?: string, klart?: string, akut?: string }} [props.statusWords] KRÄVS för varje status som förekommer, som i `OpsEventList`.
 * @param {string} [props.sprak] Datumens språk, "sv" eller "en". Förval "sv".
 * @param {string} [props.tillbakaEtikett] Förval "Tillbaka".
 * @param {string} [props.gruppEtikett] Orden före gruppens namn. Förval "Grupp".
 * @param {string} [props.laddarEtikett] Förval "Hämtar händelsen".
 * @param {string} [props.saknasTitel] Förval "Händelsen finns inte".
 * @param {string} [props.saknasText] Förval "Den kan ha tagits bort, eller så får du inte se den."
 * @param {string} [props.tillEtikett] Skärmläsarens ord mellan två datum. Förval "till".
 * @param {string} [props.datumEjSattEtikett] (0.127.0) Det som står i stället för datumet när händelsen saknar `datum`. Förval "Datum ej satt" (`DATUM_EJ_SATT`, samma ord som kalenderns preliminära poster).
 * @param {string} [props.bilagaEtikett] (0.45.0, #221) Rubriken över bilagan, och ordet i bildens alt-text. Förval "Bilaga".
 * @param {string} [props.skapadAvEtikett] (0.43.0, #224) Förval "Skapad av".
 * @param {string} [props.iModulEtikett] (0.43.0, #224) Ordet före modulen efter en skapare. Förval "i".
 * @param {string} [props.franModulEtikett] (0.43.0, #224) Ordet före modulen utan skapare. Förval "Från".
 * @param {string} [props.hjalpEtikett] (0.327.0) Frågeteckets namn för skärmläsaren. Förval "Om posten".
 * @param {string} [props.anteckningEtikett] (0.327.0) Rubriken i anteckningens ruta. Förval "Anteckning".
 * @param {(href: string, event: any) => void} [props.onNavigate] (0.43.0, #224) Anropas när länken tillbaka till modulens post trycks, i stället för webbläsarens navigering.
 * @param {ReadonlyArray<import("../lib/modul.js").Modul>} [props.moduler] (0.60.0, #251) Appens moduler, ur `validateModuler`. Deras tillägg på platsen
 *   `handelse.sektion` ritas som sektioner efter informationsrutan, med etiketten som rubrik och komponenten med `{ handelse, grupp }`.
 * @param {{ id: string, moduler: ReadonlyArray<string> } & Record<string, unknown>} [props.grupp] (0.60.0, #251) Gruppen händelsen hör till. ⛔ Bara
 *   moduler i dess `moduler` ritas; en avslagen moduls komponent anropas inte. Utan grupp ritas inga tillägg.
 */
function OpsHandelsePanelRitad({
  handelse,
  laddar = false,
  onTillbaka,
  svar,
  deltagande,
  kommentarer,
  filer,
  atgarder,
  meny,
  svarForst = false,
  knapprad,
  knappradEtikett = ORD_OPSHANDELSEPANEL.knappradEtikett.sv,
  delaEtikett = ORD_OPSHANDELSEPANEL.delaEtikett.sv,
  delaSkalForord = ORD_OPSHANDELSEPANEL.delaSkalForord.sv,
  delaIstalletForord = ORD_OPSHANDELSEPANEL.delaIstalletForord.sv,
  delaStandardSkal = ORD_OPSHANDELSEPANEL.delaStandardSkal.sv,
  atgardFelEtikett = ORD_OPSHANDELSEPANEL.atgardFelEtikett.sv,
  onRedigera,
  redigeraEtikett = ORD_OPSHANDELSEPANEL.redigeraEtikett.sv,
  flyttmal,
  onFlytta,
  kopieraTill,
  onKopiera,
  kopierad,
  kopieraEtikett = ORD_OPSHANDELSEPANEL.kopieraEtikett.sv,
  kopieraRubrik = ORD_OPSHANDELSEPANEL.kopieraRubrik.sv,
  kopieradEtikett = ORD_OPSHANDELSEPANEL.kopieradEtikett.sv,
  kopieraRedanOrd = ORD_OPSHANDELSEPANEL.kopieraRedanOrd.sv,
  kopieraVarningTitel = ORD_OPSHANDELSEPANEL.kopieraVarningTitel.sv,
  kopieraVarningText = ORD_OPSHANDELSEPANEL.kopieraVarningText.sv,
  kopieraIgenKnapp = ORD_OPSHANDELSEPANEL.kopieraIgenKnapp.sv,
  kopieraFelEtikett = ORD_OPSHANDELSEPANEL.kopieraFelEtikett.sv,
  delningar,
  onDela,
  onAterkalla,
  onMejlaLank,
  delningGruppdel,
  flyttaEtikett = ORD_OPSHANDELSEPANEL.flyttaEtikett.sv,
  flyttaMinaRubrik = ORD_OPSHANDELSEPANEL.flyttaMinaRubrik.sv,
  bekraftaTitel = ORD_OPSHANDELSEPANEL.bekraftaTitel.sv,
  bekraftaText = ORD_OPSHANDELSEPANEL.bekraftaText.sv,
  bekraftaKnapp = ORD_OPSHANDELSEPANEL.bekraftaKnapp.sv,
  avbrytEtikett = ORD_OPSHANDELSEPANEL.avbrytEtikett.sv,
  stangEtikett = ORD_OPSHANDELSEPANEL.stangEtikett.sv,
  flyttFelEtikett = ORD_OPSHANDELSEPANEL.flyttFelEtikett.sv,
  statusWords = {},
  sprak = "sv",
  tillbakaEtikett = ORD_OPSHANDELSEPANEL.tillbakaEtikett.sv,
  gruppEtikett = ORD_OPSHANDELSEPANEL.gruppEtikett.sv,
  laddarEtikett = ORD_OPSHANDELSEPANEL.laddarEtikett.sv,
  saknasTitel = ORD_OPSHANDELSEPANEL.saknasTitel.sv,
  saknasText = ORD_OPSHANDELSEPANEL.saknasText.sv,
  tillEtikett = ORD_OPSHANDELSEPANEL.tillEtikett.sv,
  datumEjSattEtikett = ORD_OPSHANDELSEPANEL.datumEjSattEtikett.sv,
  bilagaEtikett = ORD_OPSHANDELSEPANEL.bilagaEtikett.sv,
  skapadAvEtikett = ORD_OPSHANDELSEPANEL.skapadAvEtikett.sv,
  iModulEtikett = ORD_OPSHANDELSEPANEL.iModulEtikett.sv,
  franModulEtikett = ORD_OPSHANDELSEPANEL.franModulEtikett.sv,
  hjalpEtikett = ORD_OPSHANDELSEPANEL.hjalpEtikett.sv,
  anteckningEtikett = ORD_OPSHANDELSEPANEL.anteckningEtikett.sv,
  onNavigate,
  moduler,
  grupp,
}) {
  const rubrikId = useId();
  const ref = useRef(/** @type {HTMLElement | null} */ (null));
  // ⛔ EN RUTA I TAGET, ÖPPNAD UR MENYN (`meny`). Utan menyn sköter knapparna sina egna rutor.
  const [ruta, setRuta] = useState(/** @type {"flytta" | "kopiera" | "dela" | null} */ (null));
  // ⛔ FOKUS FLYTTAS TILL PANELEN NÄR DEN ÖPPNAS. Länken man tryckte på ligger nu i en dold vy, och fokus som blir kvar där försvinner till `body`:
  // tangentbords- och skärmläsaranvändaren börjar då om från sidans topp. Panelen får fokus (och läses upp med rubriken som namn), och skalet
  // ger fokus tillbaka till länken vid Tillbaka.
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  if (typeof onTillbaka !== "function") {
    throw new Error("OpsHandelsePanel: onTillbaka krävs. En panel utan väg tillbaka är en sida man inte kommer ut ur.");
  }
  if (knapprad !== undefined && (!knapprad || !Array.isArray(knapprad.atgarder))) {
    throw new Error("OpsHandelsePanel: knapprad har formen { atgarder: lista, dela: Delning | null } (ur losKnapprad), eller utelämnas.");
  }
  if (meny !== undefined && !Array.isArray(meny)) {
    throw new Error("OpsHandelsePanel: meny måste vara en lista med rader { id, etikett, onValj, ikon?, fara? }, eller utelämnas.");
  }
  if (onRedigera !== undefined && typeof onRedigera !== "function") {
    throw new Error("OpsHandelsePanel: onRedigera måste vara en funktion (eller utelämnas). En penna utan åtgärd är en död knapp.");
  }
  if (flyttmal !== undefined && !Array.isArray(flyttmal)) {
    throw new Error("OpsHandelsePanel: flyttmal måste vara en lista (ur flyttmal()), eller utelämnas.");
  }
  if (onFlytta !== undefined && typeof onFlytta !== "function") {
    throw new Error("OpsHandelsePanel: onFlytta måste vara en funktion (eller utelämnas).");
  }
  if (flyttmal && flyttmal.length > 0 && typeof onFlytta !== "function") {
    throw new Error("OpsHandelsePanel: flyttmal har val men onFlytta saknas. Ett val som inte gör något är en död knapp.");
  }
  if (kopieraTill !== undefined && !Array.isArray(kopieraTill)) {
    throw new Error("OpsHandelsePanel: kopieraTill måste vara en lista med kalendrar { id, namn, farg? }, eller utelämnas.");
  }
  if (onKopiera !== undefined && typeof onKopiera !== "function") {
    throw new Error("OpsHandelsePanel: onKopiera måste vara en funktion (eller utelämnas).");
  }
  if (kopieraTill && kopieraTill.length > 0 && typeof onKopiera !== "function") {
    throw new Error("OpsHandelsePanel: kopieraTill har val men onKopiera saknas. Ett val som inte gör något är en död knapp.");
  }
  for (const m of kopieraTill ?? []) {
    if (!m || typeof m.id !== "string" || !m.id || typeof m.namn !== "string") {
      throw new Error("OpsHandelsePanel: ett kopieraTill-val har formen { id, namn, farg? }.");
    }
  }
  if (kopierad !== undefined && !Array.isArray(kopierad)) {
    throw new Error("OpsHandelsePanel: kopierad måste vara en lista { kalenderId, namn }, eller utelämnas.");
  }
  for (const k of kopierad ?? []) {
    if (!k || typeof k.kalenderId !== "string" || typeof k.namn !== "string" || !k.namn) {
      throw new Error("OpsHandelsePanel: en rad i kopierad har formen { kalenderId, namn }. Utan namnet kan raden inte säga vart händelsen kopierats.");
    }
  }
  if (onDela !== undefined && typeof onDela !== "function") {
    throw new Error("OpsHandelsePanel: onDela måste vara en funktion (eller utelämnas).");
  }
  if (onDela && typeof onAterkalla !== "function") {
    throw new Error("OpsHandelsePanel: onDela finns men onAterkalla saknas. En länk man kan skapa men inte stänga är en länk som lever för alltid.");
  }
  if (onDela && !Array.isArray(delningar)) {
    throw new Error("OpsHandelsePanel: onDela finns men delningar saknas. Ge listan med de aktiva länkarna, tom när det inte finns några: utan den går det inte att skilja 'inga länkar' från 'inte läst'.");
  }
  if (!onDela && (onAterkalla !== undefined || delningar !== undefined || delningGruppdel !== undefined || onMejlaLank !== undefined)) {
    throw new Error("OpsHandelsePanel: delningar, onAterkalla, onMejlaLank och delningGruppdel hör till onDela. Utan onDela ritas ingen sektion, och listan hade bara varit en dold yta.");
  }
  for (const m of flyttmal ?? []) {
    if (!m || typeof m.id !== "string" || typeof m.namn !== "string" || (m.atgard !== "byt" && m.atgard !== "konvertera")) {
      throw new Error("OpsHandelsePanel: ett flyttmal har formen { id, namn, farg, ikon, atgard: \"byt\" | \"konvertera\", groupId?, gruppnamn? } (flyttmal()).");
    }
    if ((m.atgard === "konvertera" || m.groupId) && typeof m.gruppnamn !== "string") {
      throw new Error(`OpsHandelsePanel: flyttmålet "${m.namn}" hör till en grupp men saknar gruppnamn. Bekräftelsen och listan måste säga vilken grupp.`);
    }
  }
  if (handelse && handelse.status && !statusWords[handelse.status]) {
    throw new Error(`OpsHandelsePanel: händelsen har status ${handelse.status} men statusWords saknar ordet. En färgad prick utan ord bär betydelsen ensam, och då är statusen osynlig för skärmläsaren.`);
  }
  if (handelse && handelse.bilaga != null && !(typeof handelse.bilaga === "object" && typeof handelse.bilaga.dataUrl === "string" && handelse.bilaga.dataUrl)) {
    throw new Error("OpsHandelsePanel: handelse.bilaga saknar dataUrl. En bilaga som inte går att visa ritades förut inte alls, och då ser en händelse med en trasig bilaga ut som en händelse utan bilaga (#221). Skicka `null` när det inte finns någon.");
  }
  if (handelse && handelse.kravSvar === true && (svar === undefined || svar === null)) {
    throw new Error("OpsHandelsePanel: händelsen kräver svar (kravSvar) men panelen fick inget `svar`. Utan det visas en händelse som frågar utan frågan, och ingen kan svara.");
  }

  // ⛔ (cllp/lifehub.app#1473) EN HÄNDELSE PÅ TELEFON ÄR EN DETALJ: skalets smala rad bär tillbaka och titeln, och panelen ritar ingen egen "Tillbaka". Den stora rubriken,
  // statusen och pennan står kvar i sidan: de är händelsens innehåll (CP:s skiss, lifehub.app#1346), inte navigering.
  const iDetalj = useOpsDetaljlage({
    titel: handelse?.titel?.trim() ? handelse.titel : laddar ? laddarEtikett : saknasTitel,
    onTillbaka,
    tillbakaEtikett,
  });

  const kolumn = cx("mx-auto flex w-full max-w-4xl flex-col px-4 pb-8 md:pt-4", iDetalj ? "pt-3" : "pt-2");

  if (!handelse) {
    return (
      <section ref={ref} tabIndex={-1} aria-label={laddar ? laddarEtikett : saknasTitel} data-handelsepanel="" className={cx(kolumn, "outline-none")}>
        {iDetalj ? null : <TillbakaKnapp onClick={onTillbaka} etikett={tillbakaEtikett} className="self-start" />}
        <div className="mt-2">
          {laddar ? <OpsEmpty title={laddarEtikett} busy busyLabel={laddarEtikett} /> : <OpsEmpty title={saknasTitel} description={saknasText} />}
        </div>
      </section>
    );
  }

  const tid = handelsetid(handelse, sprak);
  // ⛔ SAMMA SMALA KANT SOM RADEN I LISTAN (0.327.0, lifehub.app#1346), ur samma palett och med typens namn som ord.
  const kantklass = handelse.typ ? slagPrick(handelse.typ.slag, handelse.typ.namn, "OpsHandelsePanel") : null;
  const statusord = handelse.status ? (statusWords[handelse.status] ?? "") : "";
  const harMetarad = Boolean(handelse.typ || handelse.grupp || handelse.kalender || handelse.kalla);
  const kopieraVal = kopieraTill ?? [];
  const kopieradPa = kopierad ?? [];
  // ⛔ "FRÅN EKONOMI" STÅR EN GÅNG (0.327.0). Källraden (`kalla`) och ursprunget sade samma sak på två rader. Ursprungsraden står kvar när den säger mer:
  // vem som skapade posten, eller en länk tillbaka till modulen.
  const visaUrsprung = Boolean((handelse.skapadAv && handelse.skapad) || (handelse.ursprung && (!handelse.kalla || handelse.ursprung.url)));
  /*
   * ⛔ SYSTEMTEXTEN BAKOM FRÅGETECKNET (CP 2026-12-15: "systemtext bakom frågetecknet"). Det panelen vet om posten men som inte är posten: när den
   * försvinner (`hjalp`), och varför den inte går att dela. Det skälet stod till 0.322 längst ned ovanför knappen, med ett streck över; nu står bara
   * huvudknappen där, och skälet går att läsa den som undrar.
   */
  const delaSkal = knapprad ? (knapprad.dela ?? { skal: delaStandardSkal }) : null;
  const hjalptext = [
    handelse.hjalp ? <p key="hjalp" className="m-0">{handelse.hjalp}</p> : null,
    delaSkal && delaSkal.skal !== undefined ? (
      <p key="dela" data-knapprad-skal="" className="m-0 wrap-anywhere">
        <span className="font-medium text-ink">{delaSkalForord}</span> {delaSkal.skal}
        {delaSkal.istallet ? (
          <>
            {" "}
            <span className="font-medium text-ink">{delaIstalletForord}</span> {delaSkal.istallet}
          </>
        ) : null}
      </p>
    ) : null,
  ].filter(Boolean);
  const kanFlytta = Boolean(flyttmal && flyttmal.length > 0 && onFlytta);
  /** @param {"flytta" | "kopiera" | "dela"} vilken */
  const styrd = (vilken) => (meny ? { oppen: ruta === vilken, onOppen: (/** @type {boolean} */ v) => setRuta(v ? vilken : null) } : undefined);
  /** @type {ReadonlyArray<import("./OpsAtgardsblad.jsx").Atgard>} */
  const menyrader = meny
    ? [
        ...meny.filter((r) => !r.fara),
        ...(kanFlytta ? [{ id: "ops-flytta", etikett: flyttaEtikett, ikon: <KalenderIkon size={16} />, onValj: () => setRuta("flytta") }] : []),
        ...(onKopiera && kopieraVal.length > 0 ? [{ id: "ops-kopiera", etikett: kopieraEtikett, ikon: <KalenderIkon size={16} />, onValj: () => setRuta("kopiera") }] : []),
        ...(onDela && onAterkalla && delningar ? [{ id: "ops-dela", etikett: ordet(ORD_HANDELSEDELNING, "dela", sprak), ikon: <LankIkon size={16} />, onValj: () => setRuta("dela") }] : []),
        ...meny.filter((r) => r.fara),
      ]
    : [];
  const svaren = (
    <>
      {handelse.kravSvar === true ? (
        <div data-handelsesvar="" className="mt-6">
          {svar}
        </div>
      ) : null}

      {deltagande ? (
        <div data-handelsedeltagande="" className="mt-6">
          {deltagande}
        </div>
      ) : null}
    </>
  );
  const fakta = (handelse.fakta ?? []).filter((f) => f && f.etikett && f.varde !== undefined && f.varde !== null && f.varde !== "");
  return (
    <section ref={ref} tabIndex={-1} aria-labelledby={rubrikId} data-handelsepanel="" className={cx(kolumn, "outline-none", knapprad && "min-h-full")}>
      {/* ⛔ SS `mb-2 sm:mb-4` under raden: luften bor i raden och inte i rubriken, så den följer med om raden byts. Frågetecknet till höger. */}
      <div className={cx("flex items-start justify-between gap-3 md:mb-2", iDetalj && hjalptext.length === 0 && "hidden")}>
        {iDetalj ? <span /> : <TillbakaKnapp onClick={onTillbaka} etikett={tillbakaEtikett} className="self-start" />}
        {hjalptext.length > 0 ? (
          <div data-handelsehjalp="" className="flex min-w-0 flex-col items-end text-right">
            <OpsHelp title={null} label={hjalpEtikett}>
              <div className="flex max-w-prose flex-col gap-1 text-left">{hjalptext}</div>
            </OpsHelp>
          </div>
        ) : null}
      </div>

      {/* ⛔ TITELN, META-RADEN OCH KANTEN I ETT BLOCK (0.327.0): kanten står bredvid båda, som raden i listan. Statusen till höger om titeln (SS
          `EventDetailInlinePanel.jsx:56-60`). Titeln bryter hellre än trunkeras: på en egen sida ska ett långt namn gå att läsa. */}
      <div className="mt-1 flex items-start gap-3">
        {kantklass ? <span aria-hidden="true" data-handelsekant="" className={cx("my-1 w-0.75 shrink-0 self-stretch rounded-full", kantklass)} /> : null}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start justify-between gap-3">
            <h1 id={rubrikId} className="m-0 min-w-0 flex-1 text-titel leading-tight text-ink wrap-anywhere md:text-sida">
              {handelse.titel}
            </h1>
            {handelse.status ? (
              <span data-handelsestatus="" className="flex shrink-0 items-center gap-1.5 pt-0.5 text-meta font-medium text-ink-secondary">
                <OpsStatusDot status={handelse.status} label={statusord} />
                {/* ⛔ ORDET SYNS HÄR, och inte bara för skärmläsaren: på en egen sida finns plats. `akut` skriver `OpsStatusDot` ut själv. */}
                {handelse.status !== "akut" ? <span aria-hidden="true">{statusord}</span> : null}
              </span>
            ) : null}
            {/* ⛔ PENNAN STÅR I TITELRADEN, TILL HÖGER OM STATUSEN (SS `EventDetailInlinePanel.jsx:84-86`). Under md är träffytan 44 px. */}
            {onRedigera || atgarder || menyrader.length > 0 ? (
              <div className="flex shrink-0 items-center gap-1">
                {onRedigera ? (
                  <button
                    type="button"
                    data-handelse-redigera=""
                    onClick={onRedigera}
                    aria-label={redigeraEtikett}
                    title={redigeraEtikett}
                    className="-my-1 inline-flex size-11 cursor-pointer items-center justify-center rounded-base text-ink-muted transition-colors duration-(--duration-fast) ease-standard hover:bg-accent-faint hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent md:size-9"
                  >
                    <AndraIkon size={20} />
                  </button>
                ) : null}
                {atgarder}
                {menyrader.length > 0 ? <OpsAtgardsblad namn={handelse.titel?.trim() ? handelse.titel : knappradEtikett} poster={menyrader} baraKnapp /> : null}
              </div>
            ) : null}
          </div>

          {/* ⛔ EN META-RAD (0.327.0): "Faktum · Från Ekonomi". Typen, gruppen, kalendern och källan stod till 0.322 på två och tre rader. */}
          {harMetarad ? (
            <div data-handelsemeta="" className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-meta text-ink-muted">
              {[
                handelse.typ ? (
                  <span key="typ" className="flex min-w-0 items-center gap-1">
                    {handelse.typ.ikon ? (
                      <span aria-hidden="true" className="flex shrink-0 items-center">
                        {handelse.typ.ikon}
                      </span>
                    ) : null}
                    <span className="min-w-0">{handelse.typ.namn}</span>
                  </span>
                ) : null,
                handelse.grupp ? (
                  <span key="grupp" className="min-w-0">
                    {gruppEtikett}: <span className="font-medium text-ink-secondary">{handelse.grupp}</span>
                  </span>
                ) : null,
                handelse.kalender ? (
                  <span key="kalender" data-handelsekalender="" className="flex min-w-0 items-center gap-1.5">
                    <span aria-hidden="true" className={cx("size-2 shrink-0 rounded-full", fargprick(handelse.kalender.farg).klass)} style={fargprick(handelse.kalender.farg).stil} />
                    {handelse.kalender.namn}
                  </span>
                ) : null,
                /* ⛔ KÄLLAN (0.134.0): en händelse som hör hemma i en annan tjänst säger det. Bara det appen skickar, aldrig en gissning. */
                handelse.kalla ? (
                  <span key="kalla" data-handelsekalla="" className="min-w-0 wrap-anywhere">
                    {handelse.kalla}
                  </span>
                ) : null,
              ]
                .filter(Boolean)
                .flatMap((del, i) => (i === 0 ? [del] : [<span key={`skiljetecken-${i}`} aria-hidden="true">·</span>, del]))}
            </div>
          ) : null}

          {/* ⛔ VEM OCH VAR (0.43.0, #224). Samma rad som i listan, ur samma komponent, under typen och gruppen. */}
          {visaUrsprung ? (
            <Ursprungsrad
              skapadAv={handelse.skapadAv}
              skapad={handelse.skapad}
              ursprung={handelse.ursprung}
              skapadAvEtikett={skapadAvEtikett}
              iModulEtikett={iModulEtikett}
              franModulEtikett={franModulEtikett}
              sprak={sprak}
              onNavigate={onNavigate}
              komponent="OpsHandelsePanel"
            />
          ) : null}
        </div>
      </div>

      {/*
        ⛔ NÄR, UTAN RUTA (0.327.0, lifehub.app#1346: "inga rutor och inga streck"). Datumet är en rad med kalenderikonen, i rött när posten är försenad
        (`forsenad`), och det som följer i grått ("Förföll 30 sep · 76 dagar sen"). Tiden och platsen står på egna rader under det, bara när händelsen har dem.
        Till 0.322 stod det här i en ram med upphöjd bakgrund, och datumet var sidans största text.
      */}
      <div data-handelseinfo="" className={cx("mt-5 flex flex-col gap-2", kantklass && "pl-3.75")}>
        <div className={cx("flex items-start gap-2", handelse.forsenad ? "text-danger" : "text-ink")}>
          <span className="mt-0.5 flex shrink-0 items-center">
            <DatumIkon size={16} />
          </span>
          <span data-handelsedatum={tid.start ? "" : "ej-satt"} className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-etikett font-medium">
            {/* ⛔ "DATUM EJ SATT" ÄR ETT SVAR OCH INGEN TOM RAD (0.127.0, punkt 5): en händelse som väntar på att gruppen väljer dag. */}
            <span>{tid.start || handelse.nar || datumEjSattEtikett}</span>
            {tid.slut ? (
              <>
                <span className="flex shrink-0 items-center text-ink-muted">
                  <PilHogerIkon size={14} />
                  <span className="sr-only">{tillEtikett}</span>
                </span>
                <span>{tid.slut}</span>
              </>
            ) : null}
            {!tid.start && handelse.nar && handelse.narTillagg ? (
              <span data-handelsedatum-tillagg="" className="font-normal text-ink-muted">
                · {handelse.narTillagg}
              </span>
            ) : null}
          </span>
        </div>
        {tid.tid ? (
          <div className="flex items-center gap-2 text-ink-secondary">
            <span className="flex shrink-0 items-center">
              <KlockaIkon size={16} />
            </span>
            <span data-handelsetid="" className="text-etikett">
              {tid.tid}
            </span>
          </div>
        ) : null}
        {handelse.plats ? (
          <div className="flex min-w-0 items-center gap-2 text-ink-secondary">
            <span className="flex shrink-0 items-center">
              <PlatsIkon size={16} />
            </span>
            <span data-handelseplats="" className="min-w-0 text-etikett wrap-anywhere">
              {handelse.plats}
            </span>
          </div>
        ) : null}
      </div>

      {svarForst ? svaren : null}

      {/* ⛔ FAKTAN SOM ETIKETT OCH VÄRDE, MED LUFT OCH UTAN STRECK (0.327.0). Organisationsnumret och liknande står i grått under värdet (`under`). */}
      {fakta.length > 0 ? (
        <dl data-handelsefakta="" className={cx("m-0 mt-5 grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 md:grid-cols-[9.5rem_minmax(0,1fr)]", kantklass && "pl-3.75")}>
          {fakta.map((f) => (
            <div key={f.etikett} className="contents">
              <dt className="pt-0.5 text-meta text-ink-muted">{f.etikett}</dt>
              <dd className="m-0 min-w-0 text-etikett text-ink wrap-anywhere">
                {f.varde}
                {f.under ? <span className="block text-meta text-ink-muted">{f.under}</span> : null}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      {/* ⛔ ANTECKNINGEN I EN MJUK RUTA, skriven för en människa (CP 2026-12-15). Ingen ram: tonen skiljer den från faktan. */}
      {handelse.anteckning ? (
        <div data-handelseanteckning="" className={cx("mt-5 rounded-lg bg-hover px-3.5 py-3 text-etikett leading-relaxed text-ink-secondary wrap-anywhere", kantklass && "ml-3.75")}>
          <p className="m-0 mb-1 text-meta font-medium text-ink-muted">{anteckningEtikett}</p>
          <p className="m-0 whitespace-pre-line">{handelse.anteckning}</p>
        </div>
      ) : null}
      {/* ⛔ FLYTTA TILL KALENDER (0.123.0, cllp/lifehub.app#371): under informationsrutan, bara när det finns något att flytta till. Se `HandelseFlytta`. */}
      {kanFlytta && flyttmal && onFlytta ? (
        <HandelseFlytta
          styrd={styrd("flytta")}
          mal={flyttmal}
          onFlytta={onFlytta}
          titel={handelse.titel}
          ord={{ flyttaEtikett, flyttaMinaRubrik, bekraftaTitel, bekraftaText, bekraftaKnapp, avbrytEtikett, stangEtikett, flyttFelEtikett }}
        />
      ) : null}

      {/* ⛔ KOPIERA TILL… (0.134.0, cllp/lifehub.app#402): för alla händelser, också de som inte går att ändra här. Se `HandelseKopiera`. */}
      {onKopiera && (kopieraVal.length > 0 || kopieradPa.length > 0) ? (
        <HandelseKopiera
          styrd={styrd("kopiera")}
          mal={kopieraVal}
          kopierad={kopieradPa}
          onKopiera={onKopiera}
          handelse={handelse}
          ord={{ kopieraEtikett, kopieraRubrik, kopieradEtikett, kopieraRedanOrd, kopieraVarningTitel, kopieraVarningText, kopieraIgenKnapp, kopieraFelEtikett, stangEtikett, avbrytEtikett }}
        />
      ) : null}

      {/* ⛔ DELADE LÄNKAR (0.125.0, cllp/lifehub.app#377): varje aktiv publik länk med sin fulla adress, Kopiera och Återkalla, och Dela för en ny. Se `HandelseDelning`. */}
      {onDela && onAterkalla && delningar ? (
        <HandelseDelning styrd={styrd("dela")} handelse={{ titel: handelse.titel, grupp: handelse.grupp }} delningar={delningar} onDela={onDela} onAterkalla={onAterkalla} onMejlaLank={onMejlaLank} gruppdel={delningGruppdel} sprak={sprak} />
      ) : null}

      {/* ⛔ PLATSEN `handelse.sektion` (0.60.0, #251, beslut 0003): appens tillägg, efter informationsrutan. Ramverket äger platsen och
          rubriken, modulen äger innehållet. Komponenten får `{ handelse, grupp }` och inget annat. */}
      {tillaggFor({ moduler, grupp, plats: "handelse.sektion" }).map((t) => (
        <HandelseTillagg key={`${t.modulId}:${t.id}`} tillagg={t} handelse={handelse} grupp={/** @type {any} */ (grupp)} sprak={sprak} />
      ))}

      {/* ⛔ SS `CollapsibleDescription.jsx`: `text-base` (16) med tre rader och "Visa hela beskrivningen". Texten här är HELA beskrivningen utan tak: panelen
          är sidan där man läser den, och ett "visa mer" för tre rader på en egen sida är ett tryck för ingenting. Storleken är SS. */}
      {handelse.beskrivning ? (
        <div data-handelsebeskrivning="" className={cx("mt-5 rounded-lg bg-hover px-3.5 py-3 text-etikett leading-relaxed text-ink-secondary whitespace-pre-line wrap-anywhere", kantklass && "ml-3.75")}>
          {handelse.beskrivning}
        </div>
      ) : null}

      {/* ⛔ BILAGAN (0.45.0, #221), som ett ärendes i inkorgen: en bild visas, annat är en länk med namn och storlek. En inbäddad PDF
          renderas olika i varje webbläsare och en ruta som ibland är tom ser ut som att filen inte kom fram; namnet och storleken svarar på
          de två frågor man har. `download` med filnamnet, annars heter den nedladdade filen något i stil med "ab12cd" (källan är en data-URL). */}
      {handelse.bilaga ? <HandelseBilaga bilaga={handelse.bilaga} titel={handelse.titel} etikett={bilagaEtikett} sprak={sprak} /> : null}

      {filer ? (
        <div data-handelsefiler-slot="" className="mt-6">
          {filer}
        </div>
      ) : null}

      {svarForst ? null : svaren}

      {kommentarer ? (
        <div data-handelsekommentarer="" className="mt-6">
          {kommentarer}
        </div>
      ) : null}

      {/* ⛔ KNAPPRADEN (0.145.0, cllp/ops-framework#446): panelens sista element, fast i botten, med källans knappar och Dela sist. Se `Knapprad`.
          ⛔ DIREKT I PANELENS KOLUMN, INTE I EN EGEN RUTA (lifehub.app#1337, CP:s inspelning 2026-12-15 av Inkorgens detalj). Ett `sticky`
          element rör sig bara inom sin förälder. Rutan runt raden var lika hög som raden, så `sticky bottom-0` grep aldrig: i en lång panel låg
          knappen sist i flödet och man fick rulla för att nå den. Luften före raden står i en egen tom ruta som växer i en kort panel. */}
      {knapprad ? (
        <>
          <div aria-hidden="true" data-knapprad-luft="" className="mt-6 flex-1" />
          <Knapprad
            atgarder={knapprad.atgarder}
            dela={knapprad.dela ?? { skal: delaStandardSkal }}
            ord={{ etikett: knappradEtikett, delaEtikett, delaSkalForord, delaIstalletForord, atgardFelEtikett }}
            onKlar={onTillbaka}
            indragen={Boolean(kantklass)}
          />
        </>
      ) : null}
    </section>
  );
}

/**
 * Ett tillägg på platsen `handelse.sektion`, i samma form som bilagan: en rubrik i sektionsstil och innehållet under.
 * @param {{ tillagg: import("../lib/modul.js").Tillagg & { modulId: string }, handelse: HandelseVy, grupp: any, sprak: string }} props
 */
function HandelseTillagg({ tillagg, handelse, grupp, sprak }) {
  const rubrikId = useId();
  const Komponent = /** @type {import("react").ComponentType<{ handelse: HandelseVy, grupp: any }>} */ (tillagg.komponent);
  return (
    <section data-tillagg={`${tillagg.modulId}:${tillagg.id}`} aria-labelledby={rubrikId} className="mt-4 flex flex-col gap-2">
      <h2 id={rubrikId} className="m-0 text-sektion uppercase text-ink-muted">{text(tillagg.etikett, sprak)}</h2>
      <Komponent handelse={handelse} grupp={grupp} />
    </section>
  );
}

/**
 * @param {{ bilaga: import("../lib/file.js").Bilaga, titel: string, etikett: string, sprak: string }} props
 */
function HandelseBilaga({ bilaga, titel, etikett, sprak }) {
  const namn = bilaga.namn || etikett;
  const storlek = typeof bilaga.tecken === "number" && bilaga.tecken > 0 ? attachmentSize(bilaga.tecken, bilaga.dataUrl) : "";
  const rubrikId = useId();
  const lank = "font-medium text-ink underline decoration-line-strong underline-offset-2 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent wrap-anywhere";
  return (
    <section data-handelsebilaga="" aria-labelledby={rubrikId} className="mt-4 flex flex-col gap-2">
      <h2 id={rubrikId} className="m-0 text-sektion uppercase text-ink-muted">{etikett}</h2>
      {isImage(bilaga.typ) ? (
        <figure className="m-0 flex flex-col gap-1.5">
          {/* ⛔ Bilden är också en länk till sig själv i full storlek: på en telefon är rutan liten, och att kunna öppna bilden är skälet att den finns här (jfr #509). */}
          <a href={bilaga.dataUrl} target="_blank" rel="noopener" className="block self-start overflow-hidden rounded-base border border-line bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
            <img src={bilaga.dataUrl} alt={`${etikett} ${sprak === "en" ? "for" : "till"} ${titel}: ${namn}`} className="block max-h-72 max-w-full" />
          </a>
          <figcaption className="text-meta text-ink-muted">
            <a href={bilaga.dataUrl} download={bilaga.namn || "bilaga"} className={lank}>
              {namn}
            </a>
            {storlek ? ` · ${storlek}` : ""}
          </figcaption>
        </figure>
      ) : (
        <p className="m-0 flex min-w-0 items-center gap-2 text-etikett text-ink-secondary">
          <span className="flex shrink-0 items-center text-ink-muted">
            <FilIkon size={20} />
          </span>
          <a href={bilaga.dataUrl} download={bilaga.namn || "bilaga"} className={lank}>
            {namn}
          </a>
          {storlek ? <span className="shrink-0 text-ink-muted">· {storlek}</span> : null}
        </p>
      )}
    </section>
  );
}

/**
 * OpsHandelsePanels förvalda texter (0.46.0, cllp/bolag-ops#528). Den enda källan till dem: den inre komponentens förval pekar hit.
 * @type {import("../lib/ord.js").Ordbok}
 */
export const ORD_OPSHANDELSEPANEL = {
  redigeraEtikett: { sv: "Redigera", en: "Edit" },
  flyttaEtikett: { sv: "Flytta till kalender", en: "Move to calendar" },
  flyttaMinaRubrik: { sv: "Mina kalendrar", en: "My calendars" },
  bekraftaTitel: { sv: "Flytta till gruppens kalender?", en: "Move to the group's calendar?" },
  bekraftaText: {
    sv: "{titel} blir en händelse i {grupp}, i kalendern {kalender}. Gruppens medlemmar ser den då. Den tas bort från din egen kalender.",
    en: "{titel} becomes an event in {grupp}, in the calendar {kalender}. The group's members will then see it. It is removed from your own calendar.",
  },
  bekraftaKnapp: { sv: "Flytta", en: "Move" },
  avbrytEtikett: { sv: "Avbryt", en: "Cancel" },
  stangEtikett: { sv: "Stäng", en: "Close" },
  flyttFelEtikett: { sv: "Det gick inte att flytta", en: "Could not move" },
  kopieraEtikett: { sv: "Kopiera till…", en: "Copy to…" },
  kopieraRubrik: { sv: "Kopiera till kalender", en: "Copy to calendar" },
  kopieradEtikett: { sv: "Redan kopierad till {kalendrar}", en: "Already copied to {kalendrar}" },
  kopieraRedanOrd: { sv: "Redan kopierad", en: "Already copied" },
  kopieraVarningTitel: { sv: "Kopiera igen?", en: "Copy again?" },
  kopieraVarningText: {
    sv: "{titel} är redan kopierad till {kalender}. En ny kopia blir en dubblett.",
    en: "{titel} is already copied to {kalender}. Another copy will be a duplicate.",
  },
  kopieraIgenKnapp: { sv: "Kopiera ändå", en: "Copy anyway" },
  kopieraFelEtikett: { sv: "Det gick inte att kopiera", en: "Could not copy" },
  knappradEtikett: { sv: "Åtgärder", en: "Actions" },
  delaEtikett: { sv: "Dela", en: "Share" },
  delaSkalForord: { sv: "Går inte att dela:", en: "Can't be shared:" },
  delaIstalletForord: { sv: "Gör så här i stället:", en: "Do this instead:" },
  delaStandardSkal: { sv: "Den här raden går inte att dela härifrån ännu.", en: "This row can't be shared from here yet." },
  atgardFelEtikett: { sv: "Det gick inte.", en: "That did not work." },
  tillbakaEtikett: { sv: "Tillbaka", en: "Back" },
  gruppEtikett: { sv: "Grupp", en: "Group" },
  laddarEtikett: { sv: "Hämtar händelsen", en: "Loading the event" },
  saknasTitel: { sv: "Händelsen finns inte", en: "The event does not exist" },
  saknasText: { sv: "Den kan ha tagits bort, eller så får du inte se den.", en: "It may have been removed, or you may not have access to it." },
  tillEtikett: { sv: "till", en: "to" },
  datumEjSattEtikett: DATUM_EJ_SATT,
  bilagaEtikett: { sv: "Bilaga", en: "Attachment" },
  skapadAvEtikett: { sv: "Skapad av", en: "Created by" },
  iModulEtikett: { sv: "i", en: "in" },
  franModulEtikett: { sv: "Från", en: "From" },
  hjalpEtikett: { sv: "Om posten", en: "About this item" },
  anteckningEtikett: { sv: "Anteckning", en: "Note" },
};

/**
 * OpsHandelsePanel på det språk appen ritas på (`OpsSprakProvider`), med ordbokens texter där appen inte skickat egna.
 * @param {Parameters<typeof OpsHandelsePanelRitad>[0]} props
 */
export function OpsHandelsePanel(props) {
  const kontext = useOpsSprak();
  const sprak = props.sprak ?? kontext;
  return <OpsHandelsePanelRitad {...forvalda(ORD_OPSHANDELSEPANEL, sprak)} {...definierade(props)} sprak={sprak} />;
}

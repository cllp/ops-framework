/**
 * Typerna för de tolkade filformaten i Biblioteket (0.270.0, cllp/lifehub.app#884), utan tolkarna.
 *
 * ⛔ VARFÖR EN EGEN FIL. `lib/bibliotek.js` behöver typerna i `FILMIME` och `mimeUrFilnamn`, och den ligger i varje apps startfil. Importerade den typerna ur
 * `lib/sie.js`, `lib/kalenderfil.js` och `lib/mejlfil.js` följde tolkarna med in i startfilen, också när förhandsvisningarna hämtas först när de visas
 * (`BibliotekFilvisningLat`): `check:delbarhet` mätte `tolkaSie`, `tolkaIcs` och `tolkaEml` i startfilen. ⛔ ETT HEM (regel 2): tolkarna exporterar dem vidare härifrån.
 */

/** Ändelserna en SIE-fil har: `.se` (typ 1 till 4), `.si` (typ 4i) och `.sie`. */
export const SIE_ANDELSER = Object.freeze(["se", "si", "sie"]);

/** MIME en SIE-fil får i Biblioteket. SIE har ingen registrerad typ, så det här är vår (0.268.0). */
export const SIE_MIME = "text/x-sie";

/** Kalenderfilens MIME i Biblioteket. ⛔ INTE `ICS_MIME` i `node/ics.js`: den är bilagans typ i ett mejl, med teckenkodningen, och hör till en annan väg. */
export const KALENDERFIL_MIME = "text/calendar";

/** Kontaktfilens MIME (RFC 6350). Äldre program säger `text/x-vcard` eller `text/directory` (`MIMEALIAS`). */
export const KONTAKTFIL_MIME = "text/vcard";

/** Typen ett sparat mejl har. */
export const MEJLFIL_MIME = "message/rfc822";

/**
 * Ändelsen som gör en fil till en ritning, skissramverkets spec (cllp/lifehub.app#989). Ett hem för strängen: `mimeForFil` i `bibliotek.js` ger en sådan fil `RITNING_MIME`,
 * och `arRitning` i `ritning.js` känner igen gamla uppladdningar på den.
 */
export const RITNING_ANDELSE = ".skiss.json";

/**
 * Typen en ritning får i Biblioteket (cllp/lifehub.app#989, steg 3). Skissramverkets spec har ingen registrerad typ, så det här är vår, i leverantörsträdet (`vnd.`) med suffixet `+json`
 * så att den fortfarande säger att innehållet är JSON. En egen typ och inte `application/json`, eftersom typen är det som gör en fil till ett dokument med versioner (`VERSIONERADMIME`
 * i `bibliotek.js`), i reglerna lika väl som i koden: en vanlig JSON-fil ska inte få versioner för att den råkar ha ett visst fält.
 */
export const RITNING_MIME = "application/vnd.skiss+json";

/**
 * En karta från verktyget Kartor (cllp/lifehub.app#1842): kartans beskrivning som JSON, utan motorn. Verktyget ritar den på platsen `bibliotek.visare` (`tillagg.js`), med den motor som finns just då.
 * En egen typ, av samma skäl som ritningen: typen är det som gör filen till ett dokument med versioner (`VERSIONERADMIME`) och säger vem som ritar den. Ramverket tolkar aldrig innehållet.
 */
export const KARTA_MIME = "application/vnd.lifehub.karta+json";

/** Ändelsen på en sådan fil. */
export const KARTA_ANDELSE = ".karta";

/**
 * Office-dokumentens typer (0.180.0 i `FILMIME`, och sedan 0.277.0 med ett hem här, cllp/lifehub.app#884). Word, Excel och PowerPoint i sina nuvarande format.
 * `bibliotek.js` läser dem i `FILMIME` och `mimeUrFilnamn`, och `lib/officefil.js` säger vilken som är vilken.
 */
export const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
export const PPTX_MIME = "application/vnd.openxmlformats-officedocument.presentationml.presentation";

/**
 * Typen en XML-fil får i Biblioteket (cllp/lifehub.app#884). Om filen är en e-faktura (Peppol BIS 3, UBL 2.1) avgörs av innehållet när den visas (`efakturaSort` i `efaktura.js`),
 * aldrig av namnet: en faktura heter `faktura.xml` lika ofta som `12345.xml`. Webbläsare säger ibland `text/xml` (`MIMEALIAS` i `bibliotek.js`).
 */
export const XML_MIME = "application/xml";

/**
 * Apples iWork-dokument (cllp/lifehub.app#884 punkt 3, CP 2026-11-18: "Apple-dokument (`.pages`, `.numbers`, `.key`): förhandsvisning via den inbäddade PDF:en eller miniatyren
 * i paketet, och nedladdning annars"). De registrerade typerna (IANA). Safari och Chrome på en Mac säger `application/x-iwork-pages-sffpages` och motsvarande (`MIMEALIAS` i
 * `bibliotek.js`), och Windows och Android ingenting (då ger ändelsen typen, `mimeUrFilnamn`). `lib/iworkfil.js` hittar förhandsvisningen i paketet.
 */
export const PAGES_MIME = "application/vnd.apple.pages";
export const NUMBERS_MIME = "application/vnd.apple.numbers";
export const KEYNOTE_MIME = "application/vnd.apple.keynote";

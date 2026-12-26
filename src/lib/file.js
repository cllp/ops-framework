/**
 * Läser en vald fil till en data-URL som ryms i ett dokument.
 *
 * ══ ⛔ VARFÖR EN DATA-URL OCH INTE EN UPPLADDNING ════════════════════════
 *
 * Ramverket vet inte om plattformen har en fillagring, och får inte anta det.
 * En data-URL går att skriva i samma dokument som resten av posten, alltså EN
 * skrivning som antingen lyckas eller misslyckas. Två skrivningar ger två
 * felfall, och det ena är en föräldralös fil som ingen städar.
 *
 * ⛔ DET HÄR SLUTAR VARA RÄTT när bilagorna ska vara många, stora eller
 * långlivade. Då är en riktig fillagring svaret och den här filen ska bort, inte
 * byggas ut med undantag.
 *
 * ══ ⛔ BILDER KRYMPS, ANDRA FILER GÖR DET INTE ═══════════════════════════
 *
 * En bild går att skala ned utan att sluta vara samma bild. En PDF, ett
 * kalkylark eller ett kontoutdrag gör det inte: det finns inget "nästan lika bra"
 * att falla tillbaka på. Därför krymps bilder i steg, och allt annat får antingen
 * plats eller avvisas med besked.
 *
 * ⛔ Storleken kontrolleras INNAN filen läses in när den omöjligt kan rymmas. Att
 * läsa in en 40 MB fil för att sedan säga nej är ett sätt att låta webbläsaren
 * hänga i flera sekunder på en telefon, och det ser ut som att appen kraschat.
 */

import { arHeic, heicSomBitmapp } from "./heic.js";

/** Längsta sidan i pixlar efter nedskalning. En telefonbild är 3000 px och behöver inte vara det. */
export const MAX_SIDE = 1600;

/** Kvalitetssteg, i fallande ordning. Sista steget är fult men läsbart. */
const QUALITIES = [0.75, 0.6, 0.45, 0.3];

/**
 * Hur många tecken en data-URL blir per byte.
 *
 * ⛔ Base64 är 4 tecken per 3 byte, alltså 1,333, plus prefixet `data:...;base64,`.
 * 1,4 är en avrundning UPPÅT med flit: en förhandsbedömning som underskattar
 * släpper igenom filer som sedan avvisas efter inläsningen, och då har man väntat
 * i onödan.
 */
const CHARS_PER_BYTE = 1.4;

/**
 * @typedef {object} Bilaga
 * @property {string} dataUrl
 * @property {string} namn Filens namn som användaren ser det.
 * @property {string} typ MIME-typ, tom sträng när webbläsaren inte vet.
 * @property {number} tecken Längden på data-URL:en, alltså vad den kostar i dokumentet.
 * @property {number} [bredd] Bara för bilder som gick att läsa.
 * @property {number} [hojd] Bara för bilder som gick att läsa.
 */

/**
 * Är det här en bild?
 *
 * ⛔ Tar MIME-TYPEN och inte filen, så samma fråga går att ställa om en fil man
 * just valt och om en bilaga man läst ur en databas. Två funktioner för samma
 * fråga hade varit två ställen att glömma `image/svg+xml` på.
 *
 * @param {string} kind
 */
export function isImage(kind) {
  return typeof kind === "string" && kind.indexOf("image/") === 0;
}

/**
 * Är det här ett ljud?
 *
 * ⛔ Samma skäl som `isImage`: frågan ställs både om en fil man just valde och om
 * en bilaga ur databasen. En andra funktion i Bibliotek och en tredje i chatten
 * hade svarat olika den dag en typ lades till.
 *
 * @param {string} kind
 */
export function isAudio(kind) {
  return typeof kind === "string" && kind.startsWith("audio/");
}

/**
 * Ungefär hur stor en LAGRAD bilaga är, utifrån vad den kostar i dokumentet.
 *
 * ⛔ FINNS FÖR ATT `CHARS_PER_BYTE` INTE SKA STÅ I EN APP. En bilaga lagrar
 * `chars` och inte byte, eftersom det är tecknen som räknas mot dokumentgränsen.
 * En vy som vill visa en storlek måste då räkna tillbaka, och gjorde den det
 * själv skulle 1,4 stå i varje app som visar en bilaga. Det är samma tal på tre
 * ställen, och det tredje är alltid det som glöms den dag det ändras.
 *
 * ⛔ Resultatet är en UNGEFÄRLIG storlek och ska läsas så. Base64-overheaden är
 * inte exakt 1,4, och prefixet räknas med. Skillnaden syns inte i "2 kB", vilket
 * är precis den precision frågan har.
 *
 * ⛔ #524 (2026-10-31): med `dataUrl` räknas storleken EXAKT ur base64-delen. En fil på 40 B visades som "56 B",
 * eftersom prefixet och overheaden räknades med. Små filer är just de där felet syns.
 *
 * @param {number} chars
 * @param {string} [dataUrl]
 */
export function attachmentSize(chars, dataUrl) {
  const exakt = dataUrlBytes(dataUrl);
  if (exakt !== null) return sizeText(exakt);
  return sizeText(Math.round(chars / CHARS_PER_BYTE));
}

/**
 * Exakt antal byte i en base64-data-URL, eller `null` när adressen inte är en sådan (#524).
 * @param {unknown} dataUrl
 * @returns {number | null}
 */
export function dataUrlBytes(dataUrl) {
  if (typeof dataUrl !== "string") return null;
  const m = /^data:[^,]*;base64,/.exec(dataUrl);
  if (!m) return null;
  const b = dataUrl.slice(m[0].length).replace(/\s/g, "");
  const fyll = b.endsWith("==") ? 2 : b.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((b.length * 3) / 4) - fyll);
}

/** @param {number} byte */
export function sizeText(byte) {
  if (!Number.isFinite(byte) || byte <= 0) return "";
  if (byte < 1024) return `${byte} B`;
  if (byte < 1024 * 1024) return `${Math.round(byte / 1024)} kB`;
  return `${(byte / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

/** @param {number} width @param {number} height */
function scaled(width, height) {
  const longest = Math.max(width, height);
  if (longest <= MAX_SIDE) return { width, height };
  const factor = MAX_SIDE / longest;
  return { width: Math.round(width * factor), height: Math.round(height * factor) };
}

/** @param {File | Blob} file @returns {Promise<string>} */
function readAsDataUrl(file) {
  return new Promise((done, error) => {
    const reader = new FileReader();
    reader.onerror = () => error(new Error("Filen kunde inte läsas."));
    reader.onload = () => done(String(reader.result || ""));
    reader.readAsDataURL(file);
  });
}

/**
 * @param {File | Blob} file
 * @param {number} maxChars
 * @returns {Promise<Bilaga | null>} null när bilden inte gick att avkoda, så anroparen kan falla tillbaka på att bifoga den som fil.
 */
async function shrinkImage(file, maxChars, sprak = "sv") {
  /** @type {ImageBitmap | null} */
  let bitmap = null;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    // ⛔ Inte ett fel här, utan ett "nej". Webbläsare skiljer sig i vilka
    // bildformat de kan AVKODA (HEIC är det vanliga fallet), och en fil som inte
    // går att visa går fortfarande utmärkt att bifoga. Anroparen avgör.
  }
  // ⛔ (#572) EN HEIC SOM WEBBLÄSAREN INTE KAN LÄSA (Chrome, Firefox) LÄSES AV libheif, som hämtas först här (`lib/heic.js`). Förut
  // bifogades den som den var: en fil ingen utom Safari kunde visa, eller "Filen är för stor" när den inte rymdes. Ett kast betyder att
  // avkodaren inte gick att hämta, och det får nå personen som det är.
  if (!bitmap && arHeic(file)) bitmap = await heicSomBitmapp(file);
  if (!bitmap) return null;

  const { width, height } = scaled(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const painter = canvas.getContext("2d");
  if (!painter) {
    bitmap.close?.();
    return null;
  }
  painter.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  for (const quality of QUALITIES) {
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    if (dataUrl.length <= maxChars) {
      return {
        dataUrl,
        namn: filensNamn(file, sprak),
        // ⛔ `image/jpeg` och inte filens ursprungliga typ. Duken har skrivit om
        // den, och en HEIC som sparas märkt `image/heic` men innehåller JPEG är
        // en lögn nästa läsare tror på.
        typ: "image/jpeg",
        tecken: dataUrl.length,
        bredd: width,
        hojd: height,
      };
    }
  }
  return null;
}

/**
 * Namnet på en fil som användaren ser det. Urklippsbilder är en Blob utan namn och heter "Urklipp", annat utan namn heter "Fil".
 *
 * ⛔ Exporterad för att väljaren ska kunna nämna filen i ett besked utan att härleda namnet en andra gång: samma fråga ställd på två ställen
 * hade svarat olika första gången en tredje sorts namnlös fil dök upp.
 *
 * @param {File | Blob} file
 * @param {string} [sprak] Reservnamnets språk (`"en"`, annars svenska). Filens eget namn ändras aldrig.
 */
export function filensNamn(file, sprak = "sv") {
  const name = /** @type {any} */ (file).name;
  if (typeof name === "string" && name) return name;
  // Urklippsbilder är Blob utan namn. Ett tomt namn i en lista ser ut som en
  // trasig post, så den får säga vad den är.
  return isImage(file.type) ? (sprak === "en" ? "Clipboard" : "Urklipp") : sprak === "en" ? "File" : "Fil";
}

/**
 * Läser filen till en bilaga, eller kastar med ett besked användaren kan agera på.
 *
 * ⛔ FELMEDDELANDENA SÄGER VAD MAN SKA GÖRA. "Kunde inte spara" lämnar den som
 * försöker med ett val mellan att ge upp och att försöka igen i blindo, och det
 * är så folk slutar rapportera saker.
 *
 * ⛔ `typer` (0.73.0, bolag-ops#570) ÄR TYPERNA SOM FÅR KOMMA UT, inte de som får väljas. En bild krymps till `image/jpeg` och
 * prövas efteråt, så en PNG eller en HEIC går igenom fast bara JPEG står i listan (en HEIC som webbläsaren inte kan läsa läses av libheif, #572). Allt annat prövas
 * INNAN filen läses, av samma skäl som storleken: att läsa in en fil för att sedan säga nej är väntan i onödan.
 *
 * @param {File | Blob} file
 * @param {{ maxChars: number, typer?: readonly string[], sprak?: string }} granser `sprak`: beskedens språk (`"en"`, annars svenska).
 * @returns {Promise<Bilaga>}
 */
export async function readAttachment(file, { maxChars, typer, sprak = "sv" }) {
  const en = sprak === "en";
  if (!file) throw new Error(en ? "No file chosen." : "Ingen fil vald.");
  const tillaten = (/** @type {string} */ typ) => !typer || typer.includes(typ);
  const felTyp = (/** @type {string} */ typ) =>
    new Error(
      en
        ? `The file type ${typ ? `"${typ}"` : "is unknown and"} cannot be attached here. Allowed: ${typer ? typer.join(", ") : ""}.`
        : `Filtypen ${typ ? `"${typ}"` : "är okänd och"} går inte att bifoga här. Tillåtna: ${typer ? typer.join(", ") : ""}.`,
    );

  // ⛔ (#572) `arHeic` OCKSÅ: en .heic utan typ eller med `application/octet-stream` (Chrome på Windows och Android, telefonens dela-ark) är en bild.
  if (isImage(file.type) || arHeic(file)) {
    const shrunk = await shrinkImage(file, maxChars, sprak);
    if (shrunk && tillaten(shrunk.typ)) return shrunk;
    // Gick inte att avkoda eller inte att krympa nog. Faller igenom till
    // råvägen nedan, som bifogar filen som den är om den ryms.
  }
  if (!tillaten(file.type || "")) throw felTyp(file.type || "");

  const size = typeof (/** @type {any} */ (file).size) === "number" ? /** @type {any} */ (file).size : 0;
  if (size * CHARS_PER_BYTE > maxChars) {
    const rad = isImage(file.type)
      ? en
        ? "This browser could not read the image format, so it cannot shrink it. Save it as JPEG or PNG, or paste a screenshot."
        : "Den här webbläsaren kunde inte läsa bildformatet och kan därför inte krympa den. Spara om den som JPEG eller PNG, eller klistra in en skärmbild."
      : en
        ? "Split it up, or send a page or a screenshot of the relevant part."
        : "Dela upp den, eller skicka en sida eller en skärmbild av det som är relevant.";
    throw new Error(`${en ? "The file is too large" : "Filen är för stor"} (${sizeText(size)}). ${rad}`);
  }

  const dataUrl = await readAsDataUrl(file).catch((e) => {
    throw en ? new Error("The file could not be read.") : e;
  });
  if (dataUrl.length > maxChars) {
    throw new Error(
      en ? `The file is too large (${sizeText(size)}). Send an extract or a screenshot instead.` : `Filen är för stor (${sizeText(size)}). Skicka ett utdrag eller en skärmbild i stället.`,
    );
  }
  return { dataUrl, namn: filensNamn(file, sprak), typ: file.type || "", tecken: dataUrl.length };
}

/**
 * Bilagans innehåll som en Blob (0.155.0, cllp/ops-framework#469). En bilaga bär sin fil som en data-URL (`data:<typ>;base64,<innehåll>`), och en Blob är vad Biblioteket tar emot (`laddaUppFil`).
 * Typen tas ur data-URL:en och inte ur `bilaga.typ`: regeln för bilagan kräver att prefixet är exakt typen, så de två är samma sak, och en Blob som bär en annan typ än sitt innehåll vore en fil som
 * ser ut att vara något den inte är. Kastar med skälet hellre än att ge en tom fil: en kopia utan innehåll hade sett ut som att den lyckats (regel 5).
 *
 * @param {{ dataUrl?: unknown }} bilaga
 * @returns {Blob}
 */
export function bilagaTillBlob(bilaga) {
  const url = typeof bilaga?.dataUrl === "string" ? bilaga.dataUrl : "";
  const m = /^data:([^,;]+(?:;[^,;=]+=[^,;]+)*);base64,([A-Za-z0-9+/]*={0,2})$/.exec(url);
  if (!m) throw new Error("Bilagan har inget innehåll att kopiera (ingen giltig data-URL).");
  let binar;
  try {
    binar = atob(m[2]);
  } catch {
    throw new Error("Bilagans innehåll går inte att läsa (ogiltig base64).");
  }
  const bytes = new Uint8Array(binar.length);
  for (let i = 0; i < binar.length; i += 1) bytes[i] = binar.charCodeAt(i);
  if (bytes.length === 0) throw new Error("Bilagan är tom.");
  return new Blob([bytes], { type: m[1] });
}

/**
 * Katalogen: vad en kategori ÄR, och vad som avvisas vid uppstart.
 *
 * ══ ⛔ VARFÖR EN KATALOG OCH INTE EN LISTA I APPEN (#108) ══════════════
 *
 * Beslutat av CP 2026-09-25 i cllp/bolag-ops#359. Appens sorter, kategorier och
 * status låg som listor i koden, vilket betyder att en ny kategori kräver en
 * utvecklare, en release och en driftsättning. Med en katalog lägger den som
 * äger verksamheten till en kategori själv.
 *
 * ══ ⛔ FAST SKELETT BAKOM DET FRIA ═════════════════════════════════════
 *
 * Det fria är namnet, färgen, ikonen och ordningen. Det fasta är FASEN: varje
 * kategori hör till en av fem, och de fem är ramverkets och går inte att lägga
 * till.
 *
 * Skälet är att vyer, filter och räknare måste kunna fråga "är den klar" utan
 * att veta vad kategorin heter hos just den här kunden. En helt fri lista utan
 * skelett betyder att varje vy måste konfigureras lika mycket som katalogen,
 * och då har ingenting vunnits.
 *
 * ══ ⛔ TRE VAL SOM SER UT SOM DETALJER OCH INTE ÄR DET ════════════════
 *
 * `id` ÄNDRAS ALDRIG, `namn` FÅR ÄNDRAS FRITT. Varje rad i databasen pekar på
 * `id`. Vore namnet nyckeln skulle en omdöpning i inställningsvyn förlora
 * kopplingen till allt som redan skrivits, och det upptäcks månader senare som
 * rader utan kategori.
 *
 * FÄRG ÄR EN PALETTPLATS OCH INTE HEX. En hex i konfigurationen är ett tema
 * som inte följer med när mörkt läge eller en ny identitet kommer. Platsen gör
 * att paletten äger färgen. Platserna är `SLAGPLATSER` i `lib/slag.js`, och de
 * är tre eftersom fler inte går att skilja åt som prickar (noten i
 * `tokens.css` har mätningarna).
 *
 * IKONEN ÄR ETT NAMN UR EN TILLÅTELSELISTA. Ett fritt namn blir en tom ruta i
 * vyn den dag någon stavar fel, och en tom ruta ser ut som ett fel i appen i
 * stället för ett fel i konfigurationen.
 *
 * ══ ⛔ VALIDERINGEN KÖRS VID UPPSTART, INTE VID ANVÄNDNING ════════════
 *
 * Samma form som `validateNav`. En trasig katalogpost som upptäcks först när
 * någon öppnar ett filter är ett fel i knäet på användaren. Vid uppstart är det
 * ett fel för den som ändrade, och felet säger vilken katalog och vilket fält.
 */

import { GRUPPKULOR_FORM } from "./gruppfarg.js";
import { SLAGPLATSER } from "./slag.js";
import { byggNamn, text } from "./sprak.js";
import { ordet } from "./ord.js";

/**
 * Fälten en kategori får bära. Allt annat avvisas.
 *
 * ⛔ LISTAN FINNS FÖR ATT DET TYSTA ÄR VÄRRE ÄN DET SOM SAKNAS (#117). Innan
 * den fanns byggde `byggKategori` ett objekt av sju fält och slängde resten
 * utan ett ljud. Mätt: en kategori skriven med `lofte` och `titleHint` högst
 * upp kom ut utan båda, och ingenting kastades. Den som skrev fick en grön
 * uppstart och en tom rad i vyn, alltså letade i vyn efter ett fel som låg i
 * katalogen.
 */
/*
 * ⛔ `groupId` LADES TILL HÄR 2026-09-28 (#162, CP-beslut väg C i #160).
 *
 * Fram till dess kastade `byggKategori` på fältet, eftersom det inte stod i
 * listan: allt utanför listan avvisas (se noten strax nedan). Det var mätt i
 * cllp/bolag-ops#447 av appens egen utvecklare, som ville skriva `groupId` på
 * en kategori för att skilja miranda ab:s händelsetyper från cps-ab:s, och
 * fick tillbaka "fälten groupId ... känns inte igen".
 *
 * ⛔ OCH SEDAN 0.33.0 ÄR DET OBLIGATORISKT, INTE BARA TILLÅTET. I 0.29.0 till
 * 0.32.1 krävdes det bara när anroparen kom ihåg `grupp: true`, och förvalet
 * var att släppa igenom en kategori utan grupp. Det betydde att varje ny väg
 * som läste eller skrev en katalog var ogrupperad tills någon tänkte på det,
 * alltså att isoleringen hängde på en flagga man kunde glömma. Nu är det
 * tvärtom: `byggKategori` kräver `groupId` om inte anroparen UTTRYCKLIGEN
 * säger `grupp: false`, och det gör bara två sorters anropare, båda utan en
 * databasgrupp att peka på: en MALL (appens standardvärden, som ännu inte
 * seedats in i någon grupp) och en MODULS EGEN KLASSIFICERING i kod
 * (`examples/paminnelser/index.js`, `kallor.js`), som delas likadan av varje
 * grupp som installerar modulen. `check-gruppnyckel` bevisar förvalet genom
 * att bygga en kategori utan groupId och kräva ett kast.
 */
export const KATEGORIFALT = ["id", "namn", "farg", "ikon", "fas", "ordning", "arkiverad", "texter", "groupId"];

/**
 * ⛔ EN TEXTNYCKEL FÅR INTE BÄRA PUNKT ELLER MELLANSLAG, av samma skäl som
 * `id`: den blir en sökväg i en Firestore-regel, alltså `texter.titleHint`.
 * Versaler är däremot tillåtna här och inte i `id`, eftersom nycklarna är
 * kodens egna namn på texterna och inte något två personer skriver in var för
 * sig.
 */
const TEXTNYCKEL_FORM = /^[a-zA-Z][a-zA-Z0-9_]*$/;

/**
 * Faserna. Ramverkets skelett, och de går inte att lägga till.
 *
 * ⛔ "vantar" FINNS OCH ÄR INTE SAMMA SAK SOM "aktiv". Skillnaden är om det
 * ligger på oss eller på någon annan, och den skillnaden är hela poängen med en
 * lista som ska gå att tömma: det man väntar på ska inte ligga och skava som
 * något man borde göra.
 *
 * ⛔ "avskriven" FINNS OCH ÄR INTE SAMMA SAK SOM "klar". Klar betyder gjort,
 * avskriven betyder att någon tagit ställning till att inget skulle göras. Utan
 * den skillnaden blir statistiken en lögn och en avskriven rad ser ut som en
 * utförd.
 */
export const FASER = /** @type {const} */ (["ny", "aktiv", "vantar", "klar", "avskriven"]);

/** Faserna som betyder att raden är ur vägen. För räknare och filter. */
export const AVSLUTADE_FASER = /** @type {const} */ (["klar", "avskriven"]);

/**
 * @typedef {object} Kategori
 * @property {string} id Maskinnyckeln. Ändras aldrig.
 * @property {import("./sprak.js").Namn} namn Det som visas.
 * @property {number|string|null} farg Palettplats ur `SLAGPLATSER`, aldrig hex. `null` i en katalog utan färger. En kulör, `kulor:<grader>`, bara i en katalog med `kulorer` (gruppkalendrarna, 0.238.0).
 * @property {string} ikon Namn ur katalogens tillåtelselista.
 * @property {"ny"|"aktiv"|"vantar"|"klar"|"avskriven"|null} fas `null` i en sortkatalog, se noten i `byggKategori`.
 * @property {number} ordning Lägre först.
 * @property {boolean} arkiverad Går inte att välja för nya poster.
 * @property {Record<string, import("./sprak.js").Namn>} texter Fria, namngivna texter. Se nedan.
 * @property {string} [groupId] Gruppen katalogen hör till (#162). Finns på varje kategori som byggts
 *   med förvalet (0.33.0). Saknas helt, aldrig `null`, i en mall eller en moduls kodkatalog (`grupp: false`):
 *   ett `groupId: null` föll på konsumenters `hasOnly`-regler utan groupId (0.29.1).
 */

/**
 * ══ ⛔ VARFÖR `texter` OCH INTE FLER FASTA FÄLT (#117) ═════════════════
 *
 * En kategori behöver fler ord än ett namn, och det är mätt i appens listor:
 * plural i filtret ("Uppgifter"), singular på raden ("Uppgift"), en kort form i
 * smala kontroller ("Ekonomi"), och för inkorgens sorter dessutom nio
 * hjälptexter var. Vyn får inte hugga av ett långt ord för att det inte ryms,
 * eftersom en avhuggning i en vy är en andra vokabulär.
 *
 * ⛔ DE ÄR PRODUKTTEXT OCH INTE FYLLNAD. Tappas de blir resultatet ett
 * formulär med tomma fält och inga exempel, alltså sämre än listan de ersatte.
 * Det gäller särskilt en kategori som läggs till i inställningsvyn: den föds
 * utan dem om ingen frågar efter dem.
 *
 * ⛔ EN PÅSE OCH INTE FASTA FÄLT, eftersom vilka texter som behövs är appens
 * fråga och inte ramverkets. Ramverket vet inte vad en "rubrikhjälp" är. Det
 * det kan veta är att varje text är ett `Namn`, alltså har svenska, och att
 * katalogen kan KRÄVA vissa nycklar. Det andra är `textnycklar` nedan, och utan
 * det kravet vore "texterna tappas inte" ett löfte utan vakt.
 */

/** @param {unknown} v @returns {string} */
const rensa = (v) => (typeof v === "string" ? v.trim() : "");

/**
 * ⛔ ETT `id` FÅR INTE BÄRA VERSALER, MELLANSLAG ELLER PUNKTER.
 *
 * Punkten är den som kostar: ett `id` med punkt i blir en sökväg i en
 * Firestore-regel och i ett fältnamn, och då betyder `data.kategori.mat` två
 * olika saker beroende på var det står. Versaler och mellanslag är mildare,
 * men de gör två `id` som ser lika ut till olika nycklar.
 */
/*
 * ⛔ EXPORTERAD INTERNT, FÖR ATT MODULMANIFESTET HAR SAMMA KRAV (#128). Ett
 * modul-id blir en nyckel på samma sätt som ett kategori-id, och en andra
 * regexp med samma avsikt är två sanningar om samma faktum: den dag den ena
 * släpper in en punkt gör den andra det inte, och felet syns först i en
 * Firestore-regel. Den går inte ut genom `index.js`, alltså är den ramverkets
 * och inte en app-yta.
 */
export const ID_FORM = /^[a-z0-9][a-z0-9_-]*$/;

/**
 * Ett id ur ett namn, för inställningsvyn där ingen ska behöva hitta på en nyckel (0.130.0).
 *
 * ══ ⛔ ID:T ÄR NYCKELN, OCH DET ÄR DÄRFÖR DET HÄRLEDS OCH INTE FRÅGAS EFTER ═══════════════
 *
 * CP 2026-10-20, om formuläret "Lägg till kategori": "Ett formulär värre än att gå till passpolisen." Första fältet var
 * en Nyckel, med en text om att den aldrig ändras. Den som lägger till en kategori vet inte vad en nyckel är, och den
 * enda rätta nyckeln går att räkna ut ur namnet. Ett fält man inte kan svara på rätt är ett fält som borde vara
 * ett beslut ramverket tar.
 *
 * Gemener, å och ä till a, ö till o (och övriga bokstäver med accent till sin grundbokstav), allt som inte är
 * bokstav eller siffra till ett bindestreck, ett enda bindestreck mellan orden, inget i början eller slutet. Ger
 * namnet inga tecken alls som går att använda (bara symboler eller ett annat skriftsystem) blir id:t `kategori`.
 *
 * ⛔ UNIKT INOM KATALOGEN genom ett suffix: `arende`, `arende-2`, `arende-3`. De som redan finns räknas också när de är
 * arkiverade, eftersom en arkiverad kategori fortfarande är nyckeln raderna pekar på. Ett id som redan finns delas
 * aldrig ut en gång till.
 *
 * ⛔ ÄNDRAS ALDRIG EFTER ATT KATEGORIN FINNS. Funktionen anropas bara när en NY kategori byggs. En omdöpning rör namnet och
 * låter id:t vara, för varje rad i databasen pekar på det.
 *
 * Utdata uppfyller alltid `ID_FORM`; det mäts i provet och är inte ett löfte på ord.
 *
 * @param {unknown} namn
 * @param {Iterable<string>} [upptagna] Id:n som redan finns i katalogen, arkiverade med.
 * @returns {string}
 */
export function harledKategoriId(namn, upptagna = []) {
  const bas = slugUrNamn(namn, 48) || "kategori";
  const finns = new Set(upptagna);
  if (!finns.has(bas)) return bas;
  for (let n = 2; ; n += 1) {
    const kandidat = `${bas}-${n}`;
    if (!finns.has(kandidat)) return kandidat;
  }
}

/**
 * Ett namn som id-tecken: gemener, å och ä till a, ö till o (och övriga bokstäver med accent till sin grundbokstav), allt som inte är bokstav eller siffra till ett bindestreck, ett enda bindestreck mellan orden,
 * inget i början eller slutet, högst `max` tecken. Tomt när namnet inte ger något tecken som går att använda. Den gemensamma delen av `harledKategoriId` och `harledPlatsId` (regel 2: en normalisering, inte två).
 *
 * @param {unknown} namn
 * @param {number} max
 * @returns {string}
 */
export function slugUrNamn(namn, max) {
  return (
    rensa(namn)
      .toLowerCase()
      // Några bokstäver har ingen grundbokstav i Unicode (de är egna tecken, inte bokstav plus accent).
      .replace(/æ/g, "ae")
      .replace(/œ/g, "oe")
      .replace(/ø/g, "o")
      .replace(/ß/g, "ss")
      .replace(/đ/g, "d")
      .replace(/ł/g, "l")
      // Bokstav plus accent till bokstaven: å, ä, ö, é, ü och resten.
      .normalize("NFD")
      .replace(/\p{M}+/gu, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, max)
      .replace(/-+$/g, "")
  );
}

/**
 * De av `byggKategori`s fel en person kan möta i Hantera kalendrar, på svenska och engelska (cllp/lifehub.app#1457). Förvalet är svenska,
 * ordagrant som förut. Resten (id, groupId, faser, textnycklar) är fel till utvecklaren och står kvar på svenska. Fältnamnen är data.
 * @type {import("./ord.js").Ordbok}
 */
const ORD_KATALOGFEL = {
  forFalt: { sv: '{falt} för "{id}"', en: '{falt} for "{id}"' },
  falten: { sv: "fälten", en: "the fields" },
  okanda: {
    sv: 'känns inte igen. En kategori bär {falt}. Är det text som ska visas hör den hemma i texter, alltså texter: { {forsta}: { sv: "..." } }, och där följer den med i stället för att försvinna.',
    en: 'are not recognised. A category carries {falt}. Text that is to be shown belongs in texter, that is texter: { {forsta}: { sv: "..." } }, where it is kept instead of disappearing.',
  },
  namn: { sv: "namn", en: "name" },
  svKravs: {
    sv: "sv krävs. Svenska är reserven för alla andra språk, så ett namn utan svenska har ingenting att falla tillbaka på.",
    en: "sv is required. Swedish is the fallback for every other language, so a name without Swedish has nothing to fall back on.",
  },
  farg: {
    sv: "måste vara en palettplats ({platser}){kulor}, inte {varde}. En hex i konfigurationen följer inte med när mörkt läge eller en ny identitet kommer.",
    en: "must be a palette slot ({platser}){kulor}, not {varde}. A hex value in the configuration does not follow dark mode or a new identity.",
  },
  ellerKulor: { sv: " eller en kulör, kulor:0 till kulor:359", en: " or a hue, kulor:0 to kulor:359" },
  ikonKravs: {
    sv: "krävs. En kategori utan ikon ritas som ett hål i en rad som har ikoner överallt annars.",
    en: "is required. A category without an icon is drawn as a gap in a row that has icons everywhere else.",
  },
  ikonOkand: {
    sv: "finns inte i tillåtelselistan ({lista}). Ett fritt namn blir en tom ruta i vyn, och en tom ruta ser ut som ett fel i appen i stället för ett fel i konfigurationen.",
    en: "is not in the list of allowed icons ({lista}). A free name becomes an empty box in the view, and an empty box looks like a fault in the app rather than in the configuration.",
  },
  ochTill: { sv: "{lista} och {antal} till", en: "{lista} and {antal} more" },
};

/** @param {string} nyckel @param {string} sprak @param {Record<string, unknown>} [vard] @returns {string} */
function katalogord(nyckel, sprak, vard = {}) {
  return ordet(ORD_KATALOGFEL, nyckel, sprak).replace(/\{(\w+)\}/g, (/** @type {string} */ hel, /** @type {string} */ n) => (Object.hasOwn(vard, n) ? String(vard[n]) : hel));
}

/**
 * Bygger en kategori, eller kastar med skälet.
 *
 * ⛔ KASTAR I STÄLLET FÖR ATT LAGA. En kategori med okänd fas kunde fås att
 * bli "ny" i tysthet, och då hade en felstavning i inställningsvyn blivit en
 * rad som ligger kvar i fel lista för alltid. En okänd sort är ett programfel
 * och inte data, samma regel som resten av ramverket.
 *
 * @param {Record<string, any>} d
 * @param {{ ikoner?: readonly string[], platser?: readonly number[], katalog?: string, textnycklar?: readonly string[], faser?: boolean, farger?: boolean, grupp?: boolean, kulorer?: boolean, sprak?: string }} [config] `sprak`: språket på de fel en person kan möta, förval svenska.
 *   `kulorer` (0.238.0, cllp/lifehub.app#882, förval `false`): färgen får också vara en KULÖR, `kulor:<grader>` (`GRUPPKULOR_FORM`),
 *   utöver platserna. Bara gruppkalendrarna, som väljer kulör sedan 0.238.0 och vars äldre toner (platserna 1 till 6) läses vidare.
 *   Slagpalettens kategorier har det inte: deras platser ska gå att skilja åt utan ord (`OpsFargval.jsx`, palettläget).
 *   `grupp` (#162, förval `true` sedan 0.33.0): kategorin är en grupps egen och kräver `groupId`.
 *   `false` bara för en mall (standardvärden före seedningen) eller en moduls kodkatalog. Se noten
 *   vid `KATEGORIFALT`.
 * @returns {Kategori}
 */
export function byggKategori(d, { ikoner, platser = SLAGPLATSER, katalog = "katalog", textnycklar, faser = true, farger = true, grupp = true, kulorer = false, sprak = "sv" } = {}) {
  const o = (/** @type {string} */ nyckel, /** @type {Record<string, unknown>} */ vard = {}) => katalogord(nyckel, sprak, vard);
  const var_ = (/** @type {string} */ falt, /** @type {string} */ skal) =>
    new Error(`${katalog}: ${falt} ${skal}`);
  const forFalt = (/** @type {string} */ falt, /** @type {string} */ id_) => o("forFalt", { falt, id: id_ });

  const id = rensa(d && d.id);
  if (!id) throw var_("id", "krävs. Det är nyckeln varje rad i databasen pekar på.");
  if (!ID_FORM.test(id)) {
    throw var_(
      `id "${id}"`,
      "får bara innehålla små bokstäver, siffror, bindestreck och understreck. En punkt blir en sökväg i en Firestore-regel, och versaler gör två id som ser lika ut till olika nycklar.",
    );
  }

  /*
   * ⛔ OKÄNDA FÄLT AVVISAS, DE SLÄNGS INTE. Se noten vid `KATEGORIFALT`. Den
   * här kontrollen står före resten med flit: har någon skrivit `lofte` högst
   * upp är det den upplysningen hen behöver, och inte att `farg` också saknas
   * i det utkast hen höll på att skriva.
   */
  const okanda = Object.keys(d && typeof d === "object" ? d : {}).filter((n) => !KATEGORIFALT.includes(n));
  if (okanda.length > 0) {
    throw var_(forFalt(`${o("falten")} ${okanda.join(", ")}`, id), o("okanda", { falt: KATEGORIFALT.join(", "), forsta: okanda[0] }));
  }

  let namn;
  try {
    namn = byggNamn(d.namn && typeof d.namn === "object" ? d.namn : { sv: rensa(d.namn) });
  } catch (fel) {
    // `byggNamn` har ett enda fel: svenska saknas.
    throw var_(forFalt(o("namn"), id), fel instanceof Error && !fel.message.startsWith("byggNamn: sv krävs") ? fel.message : o("svKravs"));
  }

  /*
   * ⛔ EN KATALOG UTAN FÄRGER, AV SAMMA SKÄL SOM EN UTAN FASER (#121).
   *
   * Slagpaletten har TRE platser, och det är en mätt gräns och ingen
   * startpunkt: fyra faller i mörkt läge. En katalog med fler kategorier än så
   * kan alltså inte ge dem var sin färg, och två kategorier med samma färg är
   * en färg som slutat betyda något.
   *
   * Mätt i cllp/bolag-ops#384: inkorgens SEX sorter skiljs åt med ikon och
   * aldrig med färg, varken i vyn eller i datan. Att kräva en palettplats av
   * dem hade tvingat fram dubbletter i ett schema som annars är strikt.
   *
   * ⛔ OCH EN FÄRG SOM ÄNDÅ SKICKAS IN AVVISAS. Samma skäl som för fasen: det
   * är katalogen som avgör, inte raden, annars kan ingen vy lita på svaret.
   */
  if (!farger && d.farg !== undefined && d.farg !== null) {
    throw var_(
      `farg för "${id}"`,
      `hör inte hemma i den här katalogen. Den är deklarerad utan färger, alltså skiljs kategorierna åt med ikon. Slagpaletten har bara ${platser.length} platser, så en katalog med fler kategorier än så kan inte ge dem var sin.`,
    );
  }

  // ⛔ En kulör (`kulorer`) sparas som den står, i sin enda form: `kulor:7`, aldrig `kulor:007` (`GRUPPKULOR_FORM`).
  const kulor = kulorer && typeof d.farg === "string" && GRUPPKULOR_FORM.test(d.farg) ? d.farg : null;
  const farg = kulor ?? Number(d.farg);
  if (farger && kulor === null && !platser.includes(/** @type {number} */ (farg))) {
    throw var_(forFalt("farg", id), o("farg", { platser: platser.join(", "), kulor: kulorer ? o("ellerKulor") : "", varde: JSON.stringify(d.farg) }));
  }

  const ikon = rensa(d.ikon);
  if (!ikon) throw var_(forFalt("ikon", id), o("ikonKravs"));
  if (ikoner && !ikoner.includes(ikon)) {
    const lista = ikoner.length > 20 ? o("ochTill", { lista: ikoner.slice(0, 20).join(", "), antal: ikoner.length - 20 }) : ikoner.join(", ");
    throw var_(forFalt(`ikon "${ikon}"`, id), o("ikonOkand", { lista }));
  }

  /*
   * ⛔ EN SORTKATALOG HAR INGEN FAS, OCH DET ÄR INTE SAMMA SAK SOM ATT
   * FÄLTET ÄR VALFRITT (#119).
   *
   * Fasen finns för att en vy ska kunna fråga om en rad är klar utan att veta
   * vad kategorin heter. Det gäller en STATUSKATALOG, där kategorierna är
   * stegen i ett flöde. I en SORTKATALOG är kategorierna slag av rader
   * (uppgift, påminnelse, faktum, kvitto), och om en sådan rad är klar avgörs
   * av radens egen status, aldrig av dess sort.
   *
   * Mätt i cllp/bolag-ops#384: av appens åtta listor är varenda en som flyttar
   * en sortlista, och `arAvslutad` och `AVSLUTADE_FASER` används ingenstans i
   * appen. Att ändå skriva `fas: "aktiv"` på nio kategorier vore ett påhittat
   * obligatoriskt värde, och ett sådant är hur ett schema slutar gå att lita
   * på. Det hade dessutom stått som en rullgardin utan betydelse i
   * inställningsvyn.
   *
   * ⛔ OCH DET ÄR KATALOGEN SOM AVGÖR, INTE RADEN. Vore `fas` bara valfri
   * kunde två kategorier i samma katalog skilja sig åt, och då kan ingen vy
   * lita på svaret. Därför avvisas en fas här i stället för att ignoreras.
   */
  if (!faser) {
    if (d.fas !== undefined && d.fas !== null) {
      throw var_(
        `fas för "${id}"`,
        'hör inte hemma i den här katalogen. Den är deklarerad utan faser, alltså en sortkatalog: om en rad är klar avgörs av radens status och inte av dess sort. Ska katalogen ha faser, sätt faser: true.',
      );
    }
  }

  const fas = rensa(d.fas);
  if (faser && !(/** @type {readonly string[]} */ (FASER).includes(fas))) {
    throw var_(`fas "${fas}" för "${id}"`, `finns inte. Faserna är ramverkets och går inte att lägga till: ${FASER.join(", ")}.`);
  }

  /*
   * ══ ⛔ GRUPPEN, NÄR KATALOGEN ÄR GRUPPENS EGEN (#162) ═════════════════
   *
   * Samma mönster som `farg`/`fas` precis ovan: KONFIGURATIONEN avgör, inte
   * raden. En mall eller kodkatalog (`grupp: false`) tillåter inte fältet
   * alls, av samma skäl som en katalog utan färger inte tillåter `farg`: ett
   * värde som ändå skulle skickas in vore en grupp ingen kod läser, alltså ett
   * löfte om isolering som inte infrias.
   *
   * ⛔ OCH EN GRUPPAD KATALOG KRÄVER DET, PRECIS SOM `id`. Väg C (#160,
   * CP-beslut i cllp/bolag-ops#359) är att kategorierna ÄR gruppens data: utan
   * ett `groupId` på varje rad ser miranda ab cps-ab:s händelsetyper i sin
   * rullgardin och tvärtom, exakt det beslutet finns för att stoppa.
   *
   * ⛔ SAMMA FORM SOM `ID_FORM`, EFTERSOM DET ÄR EN GRUPPS EGET ID. `byggGrupp`
   * kräver redan den formen av en grupp, och `groupId` här pekar på precis en
   * sådan rad. En annan form hade gjort två sanningar om vad ett grupp-id får
   * se ut som (arbetsreglernas punkt 2).
   */
  if (!grupp) {
    if (d.groupId !== undefined && d.groupId !== null) {
      throw var_(
        `groupId för "${id}"`,
        "hör inte hemma i den här katalogen. Den är byggd med grupp: false, alltså en mall eller en moduls kodkatalog som delas av alla. Ska katalogen vara en grupps egen, ta bort grupp: false.",
      );
    }
  }

  const groupId = rensa(d.groupId);
  if (grupp && !groupId) {
    throw var_(
      `groupId för "${id}"`,
      'krävs. En kategori är en grupps egen (#162, obligatoriskt sedan 0.33.0): utan ett groupId på raden kan en annan grupp se eller ändra den. Är det här en mall (standardvärden) eller en moduls kodkatalog, bygg den med grupp: false.',
    );
  }
  if (grupp && !ID_FORM.test(groupId)) {
    throw var_(
      `groupId "${groupId}" för "${id}"`,
      "får bara innehålla små bokstäver, siffror, bindestreck och understreck, samma form som gruppens eget id. En punkt blir en sökväg i en Firestore-regel.",
    );
  }

  const texter = byggTexter(d.texter, { id, katalog, textnycklar });

  return {
    id,
    namn,
    farg: farger ? farg : null,
    ikon,
    fas: faser ? /** @type {Kategori["fas"]} */ (fas) : null,
    ordning: Number.isFinite(Number(d.ordning)) ? Number(d.ordning) : 0,
    arkiverad: d.arkiverad === true,
    texter,
    // ⛔ Nyckeln finns bara i grupperat läge. 0.29.0 skrev `groupId: null` i
    // ogrupperat läge, och det gjorde varje konsuments `hasOnly`-regel utan
    // groupId röd: bolag-ops regelprov föll 10 av 151 (PERMISSION_DENIED på
    // varje kategoriskrivning). En mall bär alltså ingen nyckel alls.
    ...(grupp ? { groupId } : {}),
  };
}

/**
 * Bygger textpåsen, eller kastar med skälet.
 *
 * ⛔ VARJE TEXT GÅR GENOM `byggNamn`, alltså kräver svenska. Skälet är
 * `sprak.js`: svenska är reserven för alla andra språk, så en text utan
 * svenska har ingenting att falla tillbaka på och blir en tom sträng i vyn.
 *
 * ⛔ EN STRÄNG TAS EMOT OCH BLIR `{ sv }`. Samma migreringsordning som resten
 * av epiken: läsaren tål båda formerna innan skrivarna byter. Appens listor är
 * i dag strängar, och `saknadeSprak` räknar upp varje sådan så att toleransen
 * inte blir tyst.
 *
 * @param {unknown} varde
 * @param {{ id: string, katalog: string, textnycklar?: readonly string[] }} config
 * @returns {Record<string, import("./sprak.js").Namn>}
 */
function byggTexter(varde, { id, katalog, textnycklar }) {
  if (varde !== undefined && varde !== null && (typeof varde !== "object" || Array.isArray(varde))) {
    throw new Error(`${katalog}: texter för "${id}" måste vara ett objekt med namngivna texter, inte ${Array.isArray(varde) ? "en lista" : typeof varde}.`);
  }

  /** @type {Record<string, import("./sprak.js").Namn>} */
  const ut = {};
  for (const [nyckel, text_] of Object.entries(/** @type {Record<string, unknown>} */ (varde || {}))) {
    if (!TEXTNYCKEL_FORM.test(nyckel)) {
      throw new Error(
        `${katalog}: textnyckeln "${nyckel}" för "${id}" får bara innehålla bokstäver, siffror och understreck, och måste börja på en bokstav. En punkt blir en sökväg i en Firestore-regel.`,
      );
    }
    try {
      ut[nyckel] = byggNamn(typeof text_ === "string" ? { sv: text_ } : /** @type {any} */ (text_) || {});
    } catch (fel) {
      throw new Error(`${katalog}: texten "${nyckel}" för "${id}" ${fel instanceof Error ? fel.message.replace(/^byggNamn: /, "") : String(fel)}`);
    }
  }

  /*
   * ⛔ KRAVET STÅR HÄR OCH INTE I VARJE ANROPSSTÄLLE. Utan det är "texterna
   * tappas inte i flytten" ett löfte utan vakt, och det som faktiskt händer är
   * att en kategori som lagts till i inställningsvyn föds utan hjälptexter och
   * ger ett formulär med tomma fält och inga exempel.
   */
  const saknade = (textnycklar || []).filter((n) => !Object.hasOwn(ut, n));
  if (saknade.length > 0) {
    throw new Error(
      `${katalog}: texterna ${saknade.join(", ")} saknas för "${id}". Katalogen kräver dem, och utan dem ritas formuläret med tomma hjälpfält i stället för med de exempel som gör det begripligt.`,
    );
  }

  return ut;
}

/**
 * En text ur påsen, på valt språk.
 *
 * ⛔ SVARAR TOM STRÄNG OCH KASTAR ALDRIG, till skillnad från bygget ovan. Det
 * körs vid uppstart och ska stoppa en felaktig uppsättning. Den här körs i en
 * vy, på en rad som kan peka på en kategori som hunnit arkiveras eller tas bort
 * ur standardvärdena, och en vy som kastar där tar ned hela listan i stället
 * för en rad. Samma val som `beteendet()` i `beteenden.js`.
 *
 * @param {unknown} kategori
 * @param {unknown} nyckel
 * @param {string} [sprak]
 * @returns {string}
 */
export function texten(kategori, nyckel, sprak = "sv") {
  const n = rensa(nyckel);
  if (!n || !kategori || typeof kategori !== "object") return "";
  const pase = /** @type {any} */ (kategori).texter;
  if (!pase || typeof pase !== "object") return "";
  return text(pase[n], sprak);
}

/**
 * Validerar en hel katalog vid uppstart.
 *
 * ⛔ KASTAR PÅ FÖRSTA FELET, med katalogens namn och fältet i meddelandet.
 * Samla-alla-fel vore snällare men gör meddelandet långt, och den som just
 * ändrat en rad vet vilken rad det var.
 *
 * ⛔ DUBBLETTER AV `id` ÄR ETT EGET FEL. Två kategorier med samma id ser ut som
 * en i varje vy, och den andra försvinner tyst: raderna som pekar på den ritas
 * med den förstas namn och färg. Det är den sortens fel som tar en dag att tro
 * på.
 *
 * ⛔ EN TOM KATALOG ÄR TILLÅTEN. Den är läget innan seedningen körts, och ett
 * fel där hade gjort en app omöjlig att starta första gången.
 *
 * ⛔ `textnycklar` GÄLLER HELA KATALOGEN OCH INTE EN RAD. Det är just vad som
 * gör den till en vakt: kravet formuleras en gång, av appen som vet vilka
 * texter dess vyer ritar, och varenda kategori mäts mot det. Skrevs kravet per
 * rad skulle en ny kategori kunna läggas till utan, och då finns kravet
 * kvar men inte dess verkan.
 *
 * @param {unknown} kategorier
 * @param {{ ikoner?: readonly string[], platser?: readonly number[], katalog?: string, textnycklar?: readonly string[], faser?: boolean, farger?: boolean, grupp?: boolean, kulorer?: boolean }} [config]
 * @returns {Kategori[]}
 */
export function validateKatalog(kategorier, config = {}) {
  const katalog = config.katalog || "katalog";
  if (!Array.isArray(kategorier)) {
    throw new Error(`${katalog}: kategorier krävs och måste vara en lista. Fick ${typeof kategorier}.`);
  }

  /** @type {Map<string, true>} */
  const sedda = new Map();
  const ut = kategorier.map((rad) => {
    const k = byggKategori(rad, config);
    if (sedda.has(k.id)) {
      throw new Error(
        `${katalog}: id "${k.id}" finns två gånger. Två kategorier med samma id ser ut som en i varje vy, och raderna som pekar på den andra ritas med den förstas namn och färg.`,
      );
    }
    sedda.set(k.id, true);
    return k;
  });

  return ut;
}

/**
 * Kategorierna som går att välja, i ordning.
 *
 * ⛔ ARKIVERADE FALLER BORT HÄR OCH INTE I VARJE VY. Görs filtreringen i vyn
 * glöms den i den fjärde vyn någon skriver, och då dyker en arkiverad kategori
 * upp i just ett formulär.
 *
 * ⛔ SORTERINGEN ÄR `ordning` OCH SEDAN NAMNET. Utan det andra ledet ligger tre
 * kategorier med `ordning: 0` i den ordning databasen råkar svara, och den
 * ordningen ändrar sig mellan två laddningar. En lista som byter ordning av sig
 * själv får folk att tro att något ändrats.
 *
 * @param {Kategori[]} kategorier
 * @param {string} [sprak]
 * @returns {Kategori[]}
 */
export function valjbara(kategorier, sprak = "sv") {
  return (Array.isArray(kategorier) ? kategorier : [])
    .filter((k) => k && !k.arkiverad)
    .slice()
    .sort((a, b) => a.ordning - b.ordning || text(a.namn, sprak).localeCompare(text(b.namn, sprak), sprak));
}

/**
 * Slår upp en kategori på id.
 *
 * ⛔ SVARAR `null` OCH KASTAR INTE. En rad i databasen kan peka på en kategori
 * som arkiverats eller tagits bort ur standardvärdena, och en vy som kastar på
 * en sådan rad tar ned hela listan i stället för att rita en rad utan
 * kategorinamn.
 *
 * @param {Kategori[]} kategorier @param {unknown} id @returns {Kategori | null}
 */
export function kategorin(kategorier, id) {
  const nyckel = rensa(id);
  if (!nyckel) return null;
  return (Array.isArray(kategorier) ? kategorier : []).find((k) => k && k.id === nyckel) || null;
}

/**
 * Om fasen betyder att raden är ur vägen.
 *
 * @param {unknown} fas @returns {boolean}
 */
export const arAvslutad = (fas) => /** @type {readonly string[]} */ (AVSLUTADE_FASER).includes(rensa(fas));

/*
 * ═══════════════════════════════════════════════════════════════════════
 * ⛔ LAGRINGSNYCKELN OCH GRUPPENS RADER (0.33.0, #162)
 * ═══════════════════════════════════════════════════════════════════════
 */

/**
 * Avgränsaren i en lagrad katalognyckel. Olaglig i ett `id` (`ID_FORM`), giltig
 * i ett Firestore-dokument-id, samma val som `medlemskapsId` i `grupp.js`.
 */
export const KATALOGAVGRANSARE = "|";

/**
 * Dokumentets nyckel i en katalogsamling: `groupId|id`.
 *
 * ⛔ VARFÖR INTE BARA `id`. Samlingen är delad av alla grupper (#162), och
 * kategorins `id` är bara unikt inom en grupps katalog. Med `id` som
 * dokumentnyckel pekar två gruppers "uppgift" på SAMMA dokument, och den som
 * sparar sist skriver över den andra. Det hände i det första provet som seedade
 * två grupper mot samma minneskälla: fyra kategorier seedade, två kvar.
 *
 * ⛔ EXPORTERAD SEDAN 0.33.0, FÖR ATT FLER ÄN EN SKRIVVÄG FINNS. Katalogkällan,
 * `skapaGrupp`, bakfyllnaden och appens egen skrivväg i klienten måste härleda
 * SAMMA nyckel. Fyra kopior av en mall-sträng är fyra ställen den kan bli olika
 * (arbetsreglernas punkt 2), och regelfragmentet (`katalogregelfragment`) låser
 * dessutom formen: ett dokument vars nyckel inte börjar på radens egen grupp
 * avvisas.
 *
 * @param {string} groupId @param {string} id @returns {string}
 */
export function katalognyckel(groupId, id) {
  const g = rensa(groupId);
  const i = rensa(id);
  if (!ID_FORM.test(g) || !ID_FORM.test(i)) {
    throw new Error(`katalognyckel: både groupId och id måste ha id-formen (små bokstäver, siffror, - och _). Fick groupId "${g}" och id "${i}".`);
  }
  return `${g}${KATALOGAVGRANSARE}${i}`;
}

/**
 * En grupps rader ur en katalogsamling, klara för `validateKatalog`.
 *
 * ⛔ REN FUNKTION, OCH DEN ENDA PLATSEN SOM TOLKAR EN LAGRAD RAD. Katalogkällan
 * (`createCatalogSource`) och en app som prenumererar själv (bolag-ops läser
 * med `useLiveCollection`) ska svara likadant på samma rader, annars ser
 * functions och klienten olika kataloger. Därför ligger tolkningen här och
 * inte i källan.
 *
 * Vad den gör med varje rad:
 *
 *   rad med DEN HÄR gruppens groupId   med, nyckeln packas upp till `id`
 *   rad med en ANNAN grupps groupId     bort. Den är en annan grupps data
 *   rad utan groupId, `overgang`        med, stämplad med den här gruppen
 *   rad utan groupId, utan `overgang`   med OFÖRÄNDRAD, så att valideringen
 *                                       kastar "groupId krävs" och felet syns
 *
 * ══ ⛔ `overgang` ÄR ÖVERGÅNGEN I EN APP SOM HADE KATALOGER FÖRE #162 ══
 *
 * bolag-ops har katalograder utan `groupId`, skrivna innan katalogerna blev
 * gruppernas. Ramverket vet inte vems de är, men APPEN vet: den hade en enda
 * grupp när de skrevs. `overgang: true` är appens uttryckliga påstående att
 * raderna utan grupp är den här gruppens, och det gäller bara tills
 * bakfyllnaden (`bakfyllKatalogGrupp`) har gett dem `groupId`. Ordningen står i
 * CHANGELOG 0.33.0.
 *
 * ⛔ OCH ANTALET SVARAS ALLTID, också när det är noll. `utanGrupp` är hur man ser
 * att övergången är klar: noll rader utan grupp betyder att `overgang` kan tas
 * bort. En räknare som bara fanns när den var större än noll hade gjort "klar"
 * och "inte mätt" omöjliga att skilja åt (arbetsreglernas punkt 5).
 *
 * @param {unknown} rader Råa rader ur databasen, med dokumentnyckeln som `id`.
 * @param {{ groupId: string, overgang?: boolean }} config
 * @returns {{ rader: Record<string, any>[], utanGrupp: number, andraGrupper: number }}
 */
export function gruppensRader(rader, config) {
  const groupId = rensa(config && config.groupId);
  if (!ID_FORM.test(groupId)) {
    throw new Error(`gruppensRader: groupId krävs och måste ha id-formen. Fick "${groupId}". Katalogerna är gruppernas egna (#162), och en läsning utan grupp är en läsning av allas.`);
  }
  const overgang = Boolean(config && config.overgang);
  const prefix = `${groupId}${KATALOGAVGRANSARE}`;
  /** @type {Record<string, any>[]} */
  const ut = [];
  let utanGrupp = 0;
  let andraGrupper = 0;
  for (const rad of Array.isArray(rader) ? rader : []) {
    if (!rad || typeof rad !== "object") {
      ut.push(/** @type {any} */ (rad));
      continue;
    }
    const r = /** @type {Record<string, any>} */ (rad);
    const radensGrupp = rensa(r.groupId);
    const nyckel = typeof r.id === "string" ? r.id : "";
    if (radensGrupp) {
      if (radensGrupp !== groupId) {
        andraGrupper += 1;
        continue;
      }
      ut.push({ ...r, id: nyckel.startsWith(prefix) ? nyckel.slice(prefix.length) : nyckel });
      continue;
    }
    utanGrupp += 1;
    ut.push(overgang ? { ...r, groupId } : r);
  }
  return { rader: ut, utanGrupp, andraGrupper };
}

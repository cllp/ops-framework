import { HubIkon, HusIkon, IdagIkon, KalenderIkon } from "./icons.jsx";
import { validateLangtryck, validateNav, validateSkapaNyckel } from "../lib/nav.js";
import { text } from "../lib/sprak.js";

/**
 * De FASTA posterna i skalets navigering: Idag, Kalender, Hub (0.30.0, #173), och Hem först när appen ger den (cllp/lifehub.app#1743).
 *
 * ══ ⛔ VARFÖR RAMVERKET ÄGER ORDNING, NAMN OCH IKONER ═══════════════════════
 *
 * CP 2026-09-29: menyn i toppraden och bottenraden ska vara "som SessionStudio",
 * och SessionStudios är Idag, Kalender och sedan resten. Före 0.30.0 skickade
 * appen en fri `nav`-lista, och bolag-ops hade tretton poster i den: Händelser,
 * Översikt, Ekonomi med fem barn, och så vidare, allt i toppraden eller bakom
 * "Meny". Ordningen, namnen och ikonerna var appens, och därför olika i varje
 * app. En ny plattform fick börja om med samma fråga och nå ett annat svar.
 *
 * Nu är de tre ramverkets: appen säger BARA vart var och en leder (`href`).
 * Allt annat i appen är en MODUL, och moduler bor i Hub, aldrig i menyn.
 *
 * ⛔ HUB ÄR EN POST MED BARN, OCH BARNEN ÄR MODULERNA. Toppraden ritar den som
 * vilken post med undermeny som helst (etikett som länk, chevron som knapp,
 * se `RowEntry`), så ingen ny mekanik behövs för att nå modulerna från en dator.
 *
 * ══ ⛔ HEM ÄR DEN FÖRSTA FLIKEN, OCH DEN ÄR FRIVILLIG (cllp/lifehub.app#1743) ═══════════════════════════════════════════
 *
 * CP godkände skissen: Hem, Idag, Kalender, Verktyg. Hem är startsidan för gruppen man står i. Appen räknar ut adressen (`fasta.hem.href`) och
 * byter den när gruppen byts; ramverket vet aldrig var starten ligger. Med `fasta.hem` ritas inget hus i huvudet: Hem finns på ett ställe per
 * skärm. En app som inte ger `fasta.hem` har exakt de tre den hade, och huset kvar. Därför krävs de tre andra alltid och Hem aldrig.
 */

/** Namnen är ramverkets och på båda språken. */
export const FASTA_NAMN = /** @type {const} */ ({
  hem: { sv: "Hem", en: "Home" },
  idag: { sv: "Idag", en: "Today" },
  kalender: { sv: "Kalender", en: "Calendar" },
  // ⛔ "Appar", INTE "Hub" (CP 2026-10-03): "Moduler som vi kallar det idag är egentligen appar som man installerar."
  // Ordet "hub" betydde dessutom två saker: instansen på identity ("Dina hubbar") och listan med moduler här inne.
  // Nyckeln `hub` står kvar: den är mekanik, och ett namnbyte i API:t är ett eget arbete i varje app.
  // ⛔ "Verktyg", INTE "Appar" (0.227.0, CP 2026-11-14: "Kör på Verktyg"). "App" betydde tre saker: LIFE HUB-appen i
  // telefonen, appar i App Store, och Bibliotek, Projekt och Ekonomi i en grupp. Visionen säger redan "genom enkla verktyg",
  // och meningen ska gå att säga: "En grupp behöver ett nytt verktyg, inte en ny plattform."
  hub: { sv: "Verktyg", en: "Tools" },
});

/** Ordningen är ramverkets och går inte att ändra. Hem ritas bara när appen ger `fasta.hem` (`fastaNycklar`). */
export const FASTA_ORDNING = /** @type {const} */ (["hem", "idag", "kalender", "hub"]);

/** @typedef {(typeof FASTA_ORDNING)[number]} FastNyckel */

/**
 * De poster appen har, i ramverkets ordning: alla utom Hem krävs, och Hem är med när den ges.
 * @param {any} fasta @returns {FastNyckel[]}
 */
const fastaNycklar = (fasta) => FASTA_ORDNING.filter((n) => n !== "hem" || fasta.hem !== undefined);

/**
 * Vad ett långtryck på en fast post skapar när appen inte sagt något (0.103.0). CP 2026-10-14: "håller man inne knappen på kalender
 * kommer man direkt in i skapa ny händelse". Kalendern är ramverkets och Ny händelse ramverkets rad, så den genvägen är ramverkets.
 * ⛔ Idag och Appar har ingen: vad Idag skapar är inte givet, och "Skapa app" är appens registrering, inte ramverkets. Appen sätter
 * `fasta.hub.skapa` till den nyckeln. Ett `null` stänger av genvägen.
 */
export const FASTA_SKAPA = /** @type {const} */ ({ hem: null, idag: null, kalender: "handelse", hub: null });

/**
 * ⛔ `langtryck` PÅ EN FAST POST (cllp/ops-framework#685). CP 2026-12-04 00.30: "alla ikoner får långpress actions. Även idag skall ha en
 * långpress action." Förslaget i ärendet, som gäller tills CP säger annat:
 *
 *   | Ikon     | Långtryck                                   | Vem äger det                                             |
 *   | Hem      | Inget förval (cllp/lifehub.app#1743)        | Appen: `fasta.hem.langtryck`                             |
 *   | Idag     | Snabbval: Idag, Kommande och Dagen          | Appen: `fasta.idag.langtryck`                            |
 *   | Kalender | Ny händelse                                 | Ramverket, sedan 0.103.0 (`FASTA_SKAPA.kalender`)         |
 *   | Verktyg  | De tre senast använda verktygen             | Appen: `fasta.hub.langtryck` (bara appen vet vad som använts) |
 *   | Meny     | Gruppanelen (#727, förut gruppkolumnen)     | Ramverket (`OpsAppShell`, när appen ger `grupper`)       |
 *   | Mikrofon | Som i dag (skapa-listan)                    | Ramverket                                                |
 *
 * `langtryck` ersätter `skapa` på posten: med `langtryck` på Kalender gäller inte förvalet Ny händelse. Båda utskrivna kastar (`validateLangtryck`).
 *
 * ⛔ RÄKNAREN (`badge`, 0.329.0, lifehub.app#1349). CP 2026-12-15: "Kan vi ha räknare på alla verktyg överallt som har den funktionen?", också i
 * bottenraden. Verktygen ligger bakom posten Verktyg där, så posten kan bära deras tal (appen summerar, som appens ikon). Ett heltal från 0;
 * 0 eller utelämnad ritar inget märke.
 *
 * @typedef {object} FastaKonfiguration
 * @property {{ href: string, skapa?: string | null, langtryck?: import("../lib/nav.js").Langtrycket | null, badge?: number }} [hem] (cllp/lifehub.app#1743)
 *   Gruppens startsida, den första fliken. `href` är adressen till starten för gruppen personen står i, och appen byter den när gruppen byts. Fliken
 *   är vald när `activeHref` är samma adress. ⛔ Adressen får inte vara samma som någon av de andra tre: då är två flikar valda på en gång. Utelämnad:
 *   ingen flik Hem, och huset i huvudet som förut. Given ritas inget hus, och `grupper.hem` och `grupper.oversikt` behövs inte.
 * @property {{ href: string, skapa?: string | null, langtryck?: import("../lib/nav.js").Langtrycket | null, badge?: number }} idag
 * @property {{ href: string, skapa?: string | null, langtryck?: import("../lib/nav.js").Langtrycket | null, badge?: number }} kalender `skapa` förval "handelse" (`FASTA_SKAPA`).
 * @property {{ href: string, skapa?: string | null, langtryck?: import("../lib/nav.js").Langtrycket | null, badge?: number }} hub
 */

/**
 * @param {any} fasta
 * @param {string} vem
 */
export function validateFasta(fasta, vem) {
  if (!fasta || typeof fasta !== "object") {
    throw new Error(`${vem}: fasta måste vara ett objekt { idag: { href }, kalender: { href }, hub: { href } }, och hem: { href } om appen har en startsida per grupp.`);
  }
  for (const nyckel of fastaNycklar(fasta)) {
    if (!fasta[nyckel] || typeof fasta[nyckel].href !== "string" || fasta[nyckel].href === "") {
      if (nyckel === "hem") throw new Error(`${vem}: fasta.hem.href saknas. Hem leder till startsidan för gruppen personen står i. Utelämna fasta.hem om appen inte har någon.`);
      throw new Error(`${vem}: fasta.${nyckel}.href saknas. De tre fasta posterna är Idag, Kalender och Hub, och alla tre måste veta vart de leder. Ordning, namn och ikon äger ramverket.`);
    }
    validateSkapaNyckel(fasta[nyckel].skapa, vem, `fasta.${nyckel}`);
    validateLangtryck({ ...fasta[nyckel], label: `fasta.${nyckel}` }, vem);
    const b = fasta[nyckel].badge;
    if (b !== undefined && !(typeof b === "number" && Number.isInteger(b) && b >= 0)) {
      throw new Error(`${vem}: fasta.${nyckel}.badge ska vara ett heltal från 0, eller utelämnas. Fick ${JSON.stringify(b)}.`);
    }
  }
}

/**
 * De fasta posterna som `NavPost`, Hem först när den ges, med Hub sist och bärande modulerna som barn.
 * @param {FastaKonfiguration} fasta
 * @param {import("../lib/nav.js").NavPost[]} moduler
 * @param {string} sprak
 * @returns {import("../lib/nav.js").NavPost[]}
 */
export function byggFasta(fasta, moduler, sprak) {
  validateNav(moduler, "OpsAppShell: moduler");
  /** @param {FastNyckel} n */
  const skapa = (n) => {
    // ⛔ #685: ett eget långtryck tar förvalets plats. Annars hade Kalender burit både Ny händelse och appens långtryck.
    const post = fasta[n];
    if (post?.langtryck) return { langtryck: post.langtryck };
    const s = post?.skapa === undefined ? FASTA_SKAPA[n] : post.skapa;
    return s ? { skapa: s } : {};
  };
  /** @param {FastNyckel} n */
  const marke = (n) => {
    const antal = fasta[n]?.badge;
    return typeof antal === "number" && antal > 0 ? { badge: antal } : {};
  };
  return [
    ...(fasta.hem ? [{ href: fasta.hem.href, label: text(FASTA_NAMN.hem, sprak), icon: <HusIkon />, ...skapa("hem"), ...marke("hem") }] : []),
    { href: fasta.idag.href, label: text(FASTA_NAMN.idag, sprak), icon: <IdagIkon />, ...skapa("idag"), ...marke("idag") },
    { href: fasta.kalender.href, label: text(FASTA_NAMN.kalender, sprak), icon: <KalenderIkon />, ...skapa("kalender"), ...marke("kalender") },
    // ⛔ Barnen är modulerna, med sina egna barn (en nivå) i sin tur. `validateNav`
    // godtar bara EN nivå, och det är modulernas nivå: Hubs egen rad skickas
    // därför aldrig genom den.
    { href: fasta.hub.href, label: text(FASTA_NAMN.hub, sprak), icon: <HubIkon />, ...skapa("hub"), ...marke("hub"), children: /** @type {any} */ (moduler) },
  ];
}

/**
 * Sant om posten eller något under den, på vilken nivå som helst, är sidan man
 * står på. `entryActive` ser bara ETT steg ner, och Hub har modulernas barn två steg ner.
 * @param {{ href: string, children?: any[] }} post
 * @param {string} activeHref
 * @returns {boolean}
 */
export function djupAktiv(post, activeHref) {
  if (post.href === activeHref) return true;
  return (post.children ?? []).some((barn) => djupAktiv(barn, activeHref));
}

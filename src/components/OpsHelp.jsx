import { cx } from "../lib/cx.js";
import { forvalda } from "../lib/ord.js";
import { useOpsSprak } from "./OpsSprak.jsx";

/**
 * Frågetecknets ord för skärmläsaren (0.304.0, lifehub.app#1090). Förut stod "Visa förklaring" som svenskt förval i parameterlistan, och
 * vyhuvudet skickade "Öppna hjälpen" och "Visa förklaring" själv, så en app på engelska fick dem på svenska.
 * @type {import("../lib/ord.js").Ordbok}
 */
const ORD_OPSHELP = {
  visaForklaring: { sv: "Visa förklaring", en: "Show explanation" },
  oppnaHjalpen: { sv: "Öppna hjälpen", en: "Open help" },
};

/**
 * En rubrik med sin förklaring bakom ett frågetecken.
 *
 * ══ ⛔ VAD DEN LÖSER ═══════════════════════════════════════════════════
 *
 * CP 2026-09-22: "Låt texter komma fram med hjälp av att man trycker på ett
 * frågetecken, så blir appen lite renare."
 *
 * Varje vy inledde med en rubrik och en mening under den. Meningen är sann och
 * värd att ha, men den läses en gång och står kvar för alltid, och på en telefon
 * betalar man för den varje gång man öppnar sidan: den trycker ner det man kom
 * för. Bakom ett frågetecken finns den kvar för den som undrar och är borta för
 * den som inte gör det.
 *
 * ══ ⛔ `<details>` OCH INTE EN KNAPP MED STATE ═════════════════════════
 *
 * Samma skäl som står i `OpsDisclosure`, och det är värt att upprepa eftersom
 * frestelsen är större här: en liten knapp ser ut som något man kan skriva på
 * fem rader. En hopfällning gjord av `<div onClick>` tappar tangentbord
 * (Enter/Space), fokusordning och skärmläsarens "expanderad/hopfälld" gratis,
 * och någon måste återuppfinna dem, oftast fel. `<details>` bär allt det i
 * plattformen.
 *
 * ⛔ HELA RUBRIKRADEN ÄR TRÄFFYTAN, INTE BARA TECKNET, och det är ett val och
 * inte en genväg. `<summary>` är ETT element: ska frågetecknet vara den enda
 * klickytan måste texten ligga någon annanstans än inuti, och då är man tillbaka
 * i en egen knapp med eget state. Bytet är dessutom till användarens fördel på
 * telefon, där ett 20 px tecken är en dålig tumträff. Frågetecknet är det man
 * SER och siktar på; raden är det som tar emot.
 *
 * ⛔ ETT `<h1>` FÅR LIGGA I ETT `<summary>`. Innehållsmodellen tillåter
 * uttryckligen ett rubrikelement, så rubriken förblir en rubrik för den som
 * navigerar på rubriker.
 *
 * ⛔ INGET FRÅGETECKEN UTAN TEXT. Saknas `children` ritas rubriken naken, utan
 * `<details>`. En knapp som öppnar ingenting är ett löfte som inte infrias, och
 * det är samma regel som kalenderkortets chevron fick.
 *
 * ⛔ STÄNGD FRÅN START, ALLTID. Ett minne per webbläsare (`storageKey`, som
 * `OpsDisclosure` har) vore lätt att lägga till och fel: hjälptexten är något
 * man läser en gång. Mindes den sig öppen vore vi tillbaka i en mening som står
 * kvar för alltid, alltså precis det som skulle bort.
 *
 * @param {object} props
 * @param {import("react").ReactNode} props.title Rubriken. Ett rubrikelement, inte en sträng.
 * @param {import("react").ReactNode} [props.children] Förklaringen. Saknas den (och `href`) ritas ingen knapp.
 * @param {string} [props.label] Skärmläsarens ord för tecknet. Förval "Visa förklaring", och "Öppna hjälpen" när `href` finns, på språket ur
 *   `OpsSprakProvider` (0.304.0, lifehub.app#1090: förvalet stod på svenska också i en app på engelska).
 * @param {string} [props.href] (0.92.1) När satt är frågetecknet en länk till hjälpsidan (djuplänk), inte en hopfällning.
 * @param {(href: string, event: any) => void} [props.onNavigate]
 */
export function OpsHelp({ title, children, label: labelProp, href, onNavigate }) {
  const o = forvalda(ORD_OPSHELP, useOpsSprak());
  const label = labelProp ?? (href ? o.oppnaHjalpen : o.visaForklaring);
  const ring = (/** @type {boolean} */ oppen) => (
    <span
      aria-hidden="true"
      className={cx(
        "inline-flex size-6 shrink-0 items-center justify-center rounded-full",
        "border border-ink-secondary text-etikett font-semibold text-ink-secondary",
        "transition-colors duration-(--duration-fast) ease-standard",
        oppen ? "group-open:border-accent group-open:text-accent" : null,
      )}
    >
      ?
    </span>
  );

  /*
   * ⛔ LÄNK NÄR `href` FINNS (0.92.1). Modulramen och vyer som pekar på
   * `#hjalp/<modulId>` ska öppna hjälpsidan, inte fälla ut en mening som redan
   * står där. Finns både href och children vinner länken: barnen är då bara
   * skärmläsarens ledtråd via `title` på länken om de är en sträng.
   */
  if (href) {
    const tip = typeof children === "string" ? children : undefined;
    return (
      <div className="flex min-w-0 items-center gap-2">
        {title}
        <a
          href={href}
          title={tip}
          onClick={(e) => onNavigate?.(href, e)}
          aria-label={label}
          data-hjalp-lank=""
          className={cx(
            "inline-flex size-11 shrink-0 items-center justify-center rounded-lg",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          )}
        >
          {ring(false)}
        </a>
      </div>
    );
  }

  if (!children) return title;

  return (
    <details className="group min-w-0">
      <summary
        className={cx(
          // ⛔ `w-fit max-w-full` (CP 2026-12-02: "Ikoner som hoppar"). Utan den var raden lika bred som `details`, och `details` blir lika
          // bred som förklaringen när den fälls ut. Rubriken har `flex-1` (`VYRUBRIK_KLASS`), så frågetecknet flyttade sig från rubriken
          // till högerkanten vid varje tryck, och ringen runt raden blev en ram över halva vyn. Nu är raden lika bred som rubriken och
          // tecknet, öppen eller stängd. `max-w-full` låter en lång rubrik kortas av som förut.
          "flex w-fit max-w-full min-h-11 cursor-pointer list-none items-center gap-2",
          // Native marker bort, den ligger annars kvar bredvid frågetecknet.
          "[&::-webkit-details-marker]:hidden",
          "rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        )}
      >
        {title}
        {/*
          ⛔ ETT TECKEN OCH INTE EN BILD. "?" betyder förklaring i varje
          gränssnitt som finns, och en ikon hade varit en bild till att ladda och
          en till att välja. Ringen gör det till en knapp för ögat.

          ⛔ `shrink-0` SÅ DET INTE KLÄMS. Utan den krymper cirkeln till en oval
          så fort rubriken är lång, och en oval frågetecken-knapp ser trasig ut.
        */}
        {/*
          ⛔ RINGEN RITAS I SAMMA BLÄCK SOM TECKNET, INTE I `border-line`.

          CP 2026-09-24, mörkt läge på telefon: frågetecknet såg "hängande" ut,
          alltså tecknet utan ring. Det var inte en känsla. MÄTT som WCAG-kvot
          mot ytan:

            border-line, mörkt     1,14:1
            border-line, ljust     1,19:1

          Golvet för en kontrollyta är 3:1. Ringen fanns alltså inte, i BÅDA
          lägena; att den rapporterades i mörkt är en slump i vilken skärm som
          var framme.

          ⛔ OCH TOKENET FICK INTE HÖJAS. `--color-line` ritar dividers och
          kortkanter, som ska viska. Höjs det syns varje linje i appen, alltså
          hade en hel yta ändrats för att en knapp var otydlig.

          Ringen är en KONTROLL och ska bära samma vikt som tecknet i den. Mätt:

            ink-muted      mörkt 3,13 på yta men 2,84 på upphöjd, alltså UNDER
            ink-secondary  mörkt 4,93 och 4,47, ljust 9,47 och 8,84

          `ink-secondary` var redan teckenfärgen, så ringen och tecknet blir ett.

          ⛔ ÖPPET LÄGE ÄR OFÖRÄNDRAT. Skillnaden ska vara att texten fälls ut
          och att ringen blir ljusare, inte att ringen dyker upp ur ingenting.
        */}
        {ring(true)}
        <span className="sr-only">{label}</span>
      </summary>
      <div className="mt-1 text-etikett text-ink-secondary">{children}</div>
    </details>
  );
}

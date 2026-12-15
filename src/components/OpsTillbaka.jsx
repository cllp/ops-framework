import { useOpsSprak } from "./OpsSprak.jsx";
import { modulTillbaka } from "../lib/modulram.js";
import { cx } from "../lib/cx.js";
import { PlusIkon } from "./icons.jsx";
import { ChevronVansterIkon } from "./icons.jsx";
import { useIHuvudmenyn } from "./OpsHuvudmeny.jsx";

/**
 * Tillbaka-raden: EN komponent för VARJE sida under Hub (0.31.2, CP 2026-09-29 20:57).
 *
 * ══ ⛔ EN TEXTLÄNK MED CHEVRON OCH SIDANS RUBRIK UNDER, SOM SESSIONSSTUDIO ══════
 *
 * CP, med en bild från telefonen av `/hub/ekonomi`: "Navigeringen tillbaka ser inget bra ut. Gör samma som SessionStudio och
 * aktivitet." På bilden var raden ett bandformat fält över hela bredden med en linje under sig ("‹ Hub / Ekonomi", `sticky`,
 * `border-b`, `bg-canvas`), och sidans första kort hade sin överkant under bandet. SessionStudio ritar det som en textlänk:
 * `GroupEditRouteView.jsx:41` och `GroupDetailView.jsx:83` är `flex items-center gap-2 text-sm text-muted hover:text-primary mb-3`,
 * en `ChevronLeft` (20 px) och ordet "Tillbaka", och sidans rubrik (`<h1 text-xl>`) står under den. Ramverkets egen
 * Aktivitet-panel har samma gest (`MenyTillbakaKnapp`: chevron, ingen ram, ingen platta).
 *
 * ⛔ Därför: ingen `sticky`, ingen `border`, ingen bakgrund, inget brödsmulespår. Ett spår ("Hub / Ekonomi / Inkomster") är en
 * bredare sak än en tillbakaknapp, och SS har aldrig haft det. Länken leder ETT steg upp: senaste `steg`, annars Hub.
 * Rubriken ritas av raden (`rubrik`) på modulens sida (`OpsHubModul`); på en sida som redan har `OpsViewHeader` ritas den inte
 * (en sida har en `<h1>`).
 */

/**
 * Sidans rubrik (0.90.1, lifehub.app#146).
 *
 * SessionStudio ritar den som `text-xl font-semibold`: 20 px, vikt 600
 * (`GroupDetailView`). `text-sida` är 1.25rem och sedan 0.94.0 också vikt 600,
 * som rollens egen vikt (lifehub.app#165). Före det stod rollen på 700 och den här
 * klassen lade `font-semibold` ovanpå, och 0.90.1 kom till eftersom 700 på den
 * storleken såg ut som fel typsnitt (lifehub.app#146). `--font-display` är
 * `--font-sans`, Plus Jakarta Sans, samma familj. Samma klass i
 * `OpsViewHeader` och `OpsInstallningar`.
 */
export const SIDRUBRIK_KLASS = "m-0 font-display text-sida leading-tight tracking-tight text-ink";

/**
 * ⛔ VYNS HUVUD ÄR MEDDELANDENS HUVUD (0.102.0). CP 2026-10-14 med skärmbilder av Meddelanden, Bibliotek och Inkorg från
 * telefonen: "Kolla header panelen på chatt. Den är mycket tunnare och bättre än bibliotek. Gör dessa enhetliga med
 * utgångspunkt från meddelanden. Inkorgen börjar nästan i halva panelen." Biblioteket och Inkorgen hade en rubrik i 20 px på
 * egen rad, med luft under, och Meddelanden en enda rad: modulens ikon i accent, namnet i etikettens storlek och vikt 600, och
 * åtgärderna till höger. Den raden är nu huvudet överallt, i `OpsHubTillbaka`, `OpsViewHeader` och `OpsMeddelanden`, med
 * samma två klasser, så att de inte kan glida isär.
 */
export const VYHUVUD_KLASS = "flex min-w-0 items-center gap-2";
/**
 * Namnet i vyns huvud. Se `VYHUVUD_KLASS`.
 *
 * ⛔ `font-display` står kvar fast storleken blev etikettens. Utan den följde rubriken brödtextens typsnitt, och en
 * brandfil som byter `--font-display` ändrade inte längre vyns namn: `check:brand` blev röd i CI på 0.102.0 (9a1bfed).
 * Storleken är en roll, typsnittet en annan, och båda ska gå att byta var för sig.
 */
export const VYRUBRIK_KLASS = "m-0 min-w-0 flex-1 truncate font-display text-etikett font-semibold text-ink";
/**
 * En åtgärd i vyns huvud: "+ Nytt meddelande", "+ Skapa app" (0.103.0).
 *
 * ⛔ EN KNAPP FÖR VARJE VYS SKAPA, MED MEDDELANDENS FORM. CP 2026-10-14 med en skärmbild av Appar: "App panelen och Skapa app kan
 * få vara enligt samma princip i header som meddelanden." Meddelanden hade sin knapp handskriven, och Appar ett eget kort med en
 * knapp och en förklarande rad. Nu är det samma komponent, accentfärgad text med plus, 44 px hög, och den står i huvudets rad.
 *
 * @param {{ children: import("react").ReactNode, onClick: () => void, pressed?: boolean, ariaLabel?: string, plus?: boolean }} props
 */
export function OpsVyAtgard({ children, onClick, pressed, ariaLabel, plus = true }) {
  if (typeof onClick !== "function") throw new Error("OpsVyAtgard: onClick krävs. En knapp i huvudet som inte gör något är en tyst nedsläppsväg.");
  return (
    <button
      type="button"
      data-vy-atgard=""
      aria-pressed={pressed}
      aria-label={ariaLabel}
      onClick={onClick}
      className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-base px-2 text-meta font-medium text-accent transition-colors duration-(--duration-fast) ease-standard hover:bg-accent-faint focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      {plus ? <PlusIkon size={14} /> : null}
      <span>{children}</span>
    </button>
  );
}

/** Ikonens plats i vyns huvud, i accent. */
export const VYIKON_KLASS = "inline-flex shrink-0 text-accent [&>svg]:size-[18px]";

/**
 * @param {object} props
 * @param {string} props.hubHref Hubbens `href`: länkens mål när `steg` är tom.
 * @param {string} props.etikett Den nuvarande sidans namn. Rubriken när `rubrik` är sant.
 * @param {ReadonlyArray<{ href: string, label: string }>} [props.steg] Mellanliggande sidor mellan Hub och den nuvarande. Länken leder till den sista.
 * @param {string} [props.hubEtikett] Förval "Verktyg" (0.227.0; "Appar" sedan 0.50.0, tidigare "Hub"). Ingår i skärmläsarnamnet när länken leder till Hub.
 * @param {(href: string, event: any) => void} [props.onNavigate]
 * @param {string} [props.brodsmulaEtikett] Skärmläsarnamn på raden. Förval "Var du är" ("Where you are" på engelska, lifehub.app#1156).
 * @param {string} [props.tillbakaEtikett] Ordet på länken. Förval "Tillbaka".
 * @param {string} [props.tillbakaTillEtikett] Skärmläsarens "Tillbaka till". Förval "Tillbaka till".
 * @param {boolean} [props.rubrik] Rita sidans rubrik under länken. Förval falskt.
 * @param {string} [props.modul] (0.88.1) Modulens id. Står modulen i huvudmenyn (`OpsHuvudmenyProvider`) ritas ingen länk, bara rubriken: en fäst modul är inbyggd.
 * @param {import("react").ReactNode} [props.atgard] (0.89.0) Något till höger om rubriken, på samma rad. Kugghjulet i modulramen. Utan rubrik och utan åtgärd ritas ingenting när modulen är fäst.
 * @param {import("react").ReactNode} [props.ikon] (0.102.0) Modulens ikon före namnet, i accent, som i Meddelanden.
 * @param {string} [props.beskrivning] (lifehub.app#1156, B14) En mening under rubriken som alltid syns, i `meta`. Bara med `rubrik`: utan rubrik
 *   finns inget att beskriva. För en sida vars namn inte säger vad som står där (Minne: vad är det, och vem läser det?). Längre än en
 *   mening hör bakom frågetecknet (`OpsHelp`), inte här.
 */
export function OpsHubTillbaka({ hubHref, etikett, steg = [], hubEtikett: hubEtikettProp, onNavigate, brodsmulaEtikett: brodsmulaEtikettProp, tillbakaEtikett: tillbakaEtikettProp, tillbakaTillEtikett: tillbakaTillEtikettProp, rubrik = false, modul, atgard = null, ikon = null, beskrivning }) {
  const sprak = useOpsSprak();
  const forval = modulTillbaka({ namn: etikett, hubHref, sprak });
  const hubEtikett = hubEtikettProp ?? forval.hubEtikett;
  const tillbakaEtikett = tillbakaEtikettProp ?? forval.tillbakaEtikett;
  const tillbakaTillEtikett = tillbakaTillEtikettProp ?? forval.tillbakaTillEtikett;
  const brodsmulaEtikett = brodsmulaEtikettProp ?? forval.brodsmulaEtikett;
  const fast = useIHuvudmenyn(modul);
  if (typeof hubHref !== "string" || hubHref === "") {
    throw new Error("OpsHubTillbaka: hubHref krävs. Tillbaka-raden är ett steg upp till Hub, och en rad som inte vet vart den leder är en knapp som inte gör något.");
  }
  if (typeof etikett !== "string" || etikett === "") {
    throw new Error("OpsHubTillbaka: etikett krävs, den nuvarande sidans namn. Raden utan det säger inte var man är.");
  }
  const mal = steg.length > 0 ? steg[steg.length - 1] : { href: hubHref, label: hubEtikett };
  if (fast && !rubrik && !atgard) return null;
  /*
   * ⛔ PÅ TELEFONEN STÅR INGEN TILLBAKA-RAD UPP TILL HUB (lifehub.app#1337, CP 2026-12-15: "Om jag öppnar meddelande i verktyg får jag en
   * tillbaka länk längst upp istället för att få hela utrymmet"). Raden tog en hel rad av skärmen. Vägen ut är bottenraden, som alltid
   * syns under `md`: Verktyg öppnar listan med verktyg (eller Verktyg-sidan där appen inte har arket) och de andra flikarna går dit de
   * står. Från `md` finns ingen bottenrad, och där står raden kvar.
   * ⛔ MED `steg` STÅR DEN KVAR ÄVEN PÅ TELEFONEN: den leder då till en mellansida som ingen flik i bottenraden når (granskningen av PR 742).
   */
  const lank = fast ? null : (
    <nav aria-label={brodsmulaEtikett} className={steg.length > 0 ? undefined : "hidden md:block"} data-tillbaka-lank="">
      <a
        href={mal.href}
        onClick={(e) => onNavigate?.(mal.href, e)}
        aria-label={`${tillbakaTillEtikett} ${mal.label}`}
        className={cx(
          "inline-flex min-h-11 items-center gap-2 rounded-base text-etikett text-ink-secondary transition-colors duration-(--duration-fast) ease-standard hover:text-ink",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        )}
      >
        <ChevronVansterIkon size={20} />
        <span>{tillbakaEtikett}</span>
      </a>
    </nav>
  );
  /*
   * ⛔ EN RAD: IKON, NAMN OCH ÅTGÄRD (0.102.0, se `VYHUVUD_KLASS`). Tillbaka står på egen rad ovanför när modulen inte är fäst.
   * Förut stod kugghjulet på Tillbaka-raden och namnet i 20 px under den, så huvudet tog tre rader. Nu kortas ett långt namn
   * ("Meddelanden · Inställningar") med `truncate` i stället för att trycka åtgärden ur raden.
   */
  const atgardsplats = atgard ? <div data-modul-huvud-atgard="" className="ml-auto flex shrink-0 items-center gap-1">{atgard}</div> : null;
  const rubrikrad = rubrik ? (
    <div data-vyhuvud="" className={VYHUVUD_KLASS}>
      {ikon ? <span aria-hidden="true" className={VYIKON_KLASS}>{ikon}</span> : null}
      <h1 className={VYRUBRIK_KLASS}>{etikett}</h1>
      {atgardsplats}
    </div>
  ) : atgard ? (
    <div className={VYHUVUD_KLASS}>{atgardsplats}</div>
  ) : null;
  // ⛔ BESKRIVNINGEN STÅR I HUVUDET, INTE FÖRST I SIDANS INNEHÅLL (lifehub.app#1156, B14). Där hade vyns `gap-4` skilt den från rubriken
  // den beskriver, och en rad från appen hade hamnat ovanför rubriken. Här står den 4 px under, som en del av samma huvud.
  const beskrivningsrad = rubrik && beskrivning ? (
    <p data-vyhuvud-beskrivning="" className="m-0 max-w-prose text-meta text-ink-secondary">{beskrivning}</p>
  ) : null;
  return (
    <div className="flex w-full flex-col gap-1" data-tillbaka-fast={fast ? "" : undefined} data-modul-huvud={atgard ? "" : undefined}>
      {lank}
      {rubrikrad}
      {beskrivningsrad}
    </div>
  );
}

import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import * as Dialog from "@radix-ui/react-dialog";
import { cx } from "../lib/cx.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { KryssIkon, ReglageIkon, SortIcon } from "./icons.jsx";
import { Counter } from "./counter.jsx";
import { ValRad } from "./ValRad.jsx";
import { radBehallare, radKlass, radRubrikKlass } from "../lib/radKlass.js";

/**
 * Filter i flera dimensioner, bakom EN knapp, plus sortering.
 *
 * ── ⛔ VARFÖR EN TILL OCH INTE `OpsFilterChip` ─────────────────────────
 *
 * `OpsFilterChip` filtrerar på EN sak. Ska en lista filtreras på slag, status
 * och tid finns två vägar: tre piller bredvid varandra, eller en knapp som
 * öppnar allt. Tre piller är mätbart fel här: verktygsraden på Idag har redan
 * ett segment i mitten, och vid 390 px finns inte plats för tre piller till
 * utan att raden bryts. En bruten verktygsrad flyttar dessutom listan nedåt på
 * varje besök, för kontroller man rör en gång i veckan.
 *
 * ⛔ DEN ERSÄTTER INTE `OpsFilterChip`. En lista med en enda filterdimension
 * ska fortsätta använda pillret: en panel för ett val är ett klick extra utan
 * att något blir tydligare.
 *
 * ── ⛔ KNAPPEN BYTER FORM MED VALET, OCH DET ÄR HELA POÄNGEN ───────────
 *
 * CP 2026-09-21, med två bilder ur SessionStudio: "Ingen text när inget filter
 * är valt, endast när det är valt."
 *
 *   inget valt  -> rund ikonknapp, ingen text
 *   ett valt    -> piller med ikon plus DEN VALDA ETIKETTEN
 *   flera valda -> samma piller plus en räknare i hörnet
 *
 * Skälet är att ett filter som ser likadant ut oavsett val låter en läsa en
 * beskuren lista i tron att den är komplett. Ordet i knappen är svaret på
 * "vad har jag filtrerat bort", och det ska synas utan att man öppnar något.
 *
 * ⛔ ORDET SITTER I KNAPPEN OCH INTE PÅ EN EGEN RAD UNDER. Idag hade en sådan
 * rad, och den flyttade hela listan nedåt så fort man filtrerade. Knappen bär
 * sitt eget tillstånd, precis som pillret gör.
 *
 * ── ⛔ SORTERING RÄKNAS ALDRIG SOM ETT FILTER ──────────────────────────
 *
 * Räknaren och ordet i knappen visar bara FILTER. En sorterad lista är
 * fortfarande komplett, och att låta en sortering tända filterknappen hade
 * sagt "något är dolt" när ingenting är dolt. Sorteringen ligger ändå i samma
 * panel, eftersom det är samma fråga ställd av samma person vid samma tillfälle.
 *
 * ══ ⛔ TVÅ UTFÖRANDEN, OCH SKÄLET ÄR HÖJDEN ════════════════════════════
 *
 * CP 2026-09-22, med bild: "Detta filtret är absurt stort. Vi måste hitta ett
 * bättre sätt att filtrera poster. En ikon för varje Lägen, Tid, Roller och
 * sortering, vänsterställda så de får plats i mobil, och belys ikonen om det är
 * ett aktivt filter."
 *
 * Med fyra dimensioner plus sortering blev den samlade panelen en lista på
 * tjugo rader som täckte halva skärmen. Den formen är rätt när dimensionerna är
 * två eller tre och fel när de är fem: man rullar i en meny för att hitta en
 * rad man redan vet namnet på.
 *
 *   `layout="samlad"`  EN knapp, alla grupper i en panel. Standard, och rätt så
 *                      länge panelen ryms utan att rullas.
 *   `layout="ikoner"`  EN IKON PER GRUPP, bredvid varandra, var och en med sin
 *                      egen lilla meny. Ikonen lyser när just den gruppen är
 *                      satt, så raden visar hela filtertillståndet utan att
 *                      något öppnas.
 *
 * ⛔ SAMMA KOMPONENT OCH INTE TVÅ. Raderna, bockarna, "Alla"-valet och regeln om
 * att sortering aldrig tänder ett filter är identiska i båda utförandena. Som
 * två komponenter hade de glidit isär första gången någon rättade en av dem, och
 * `OpsFilterPanel` används redan på två sidor.
 *
 * ⛔ I IKONLÄGET BÄR VARJE GRUPP SIN EGEN IKON, och appen skickar den. Ramverket
 * äger formen, appen äger bilden: vilken ikon som betyder "roll" beror på vad
 * rollerna ÄR hos just den appen. Saknas en faller gruppen tillbaka på
 * reglageikonen, vilket är precis vad CP bad om för Typ.
 */

/**
 * @typedef {object} FilterGroup
 * @property {string} id Nyckeln i `value`.
 * @property {string} label Rubriken i panelen, t.ex. "Status".
 * @property {string} [allLabel] Texten för "inget valt" i gruppen. Standard "Alla".
 * @property {import("react").ReactNode} [icon] Gruppens egen ikon i `layout="ikoner"`.
 *   ⛔ Saknas den faller gruppen tillbaka på reglageikonen.
 * @property {{ value: string, label: string, icon?: import("react").ReactNode, bild?: import("react").ReactNode, badge?: number }[]} options `bild` (cllp/lifehub.app#1853):
 *   en persons eller agents bild (`OpsIdentity`), som ritas före namnet i varje utförande, också i bladet. `icon` ritas som förut bara i raderna. Namnet är bara `label`.
 * @property {number} [allBadge] Antalet på "Alla"-raden. ⛔ Räknas gruppen, räknas varje rad, se `kravAntal`.
 */

/**
 * ⛔ EN GRUPP RÄKNAS HELT ELLER INTE ALLS (0.73.0, cllp/bolag-ops#569). CP 2026-10-06: "Finns många initialt, sedan agent 0st
 * och jag 2st. Går inte jämnt ut." En grupp där bara några rader bär ett tal låter den som läser lägga ihop talen och få en
 * summa som inte är listans, och en saknad siffra går inte att skilja från 0 (regel 5). Därför kastar panelen: antingen bär
 * "Alla" och varje alternativ ett tal, eller ingen av dem.
 *
 * ⛔ SUMMAN PRÖVAS INTE HÄR. Alla grupper delar inte listan i delar som inte överlappar, och om en grupp gör det är appens
 * sak att bevisa i sitt eget prov, mot sina egna rader. Ett ramverk som räknade ihop talen och skrev summan på "Alla" hade
 * gjort summan rätt per definition och dolt precis den rad som inte hörde till något alternativ.
 *
 * @param {FilterGroup} g
 */
function kravAntal(g) {
  const medTal = g.options.filter((o) => typeof o.badge === "number").length;
  const allaHar = typeof g.allBadge === "number";
  if (medTal === 0 && !allaHar) return;
  if (medTal !== g.options.length || !allaHar) {
    throw new Error(
      `OpsFilterPanel: gruppen "${g.id}" räknar bara en del av sina rader (${medTal} av ${g.options.length} alternativ, "Alla" ${allaHar ? "med" : "utan"} tal). Ge varje alternativ och allBadge ett tal, eller inget av dem.`,
    );
  }
}

/**
 * @param {object} props
 * @param {FilterGroup[]} props.groups ⛔ Minst en. En panel utan grupper är en knapp som inte gör något.
 * @param {Record<string, string | null>} props.value Vad som är valt per grupp, `null` = alla.
 * @param {(value: Record<string, string | null>) => void} props.onChange Hela kartan, inte en delmängd.
 * @param {string} props.ariaLabel Vad knappen öppnar, t.ex. "Filter och sortering".
 * @param {{ label: string, value: string, options: { value: string, label: string }[], onChange: (v: string) => void, icon?: import("react").ReactNode, fallback?: string }} [props.sorting]
 *   ⛔ `fallback` säger vilket val som är "orörd". Utan den räknas det första
 *   alternativet som standard, vilket är sant i båda apparna idag men är en
 *   gissning så snart någon listar sitt förval någon annanstans än först.
 * @param {"samlad"|"ikoner"|"blad"} [props.layout] Standard `"samlad"`, alltså en knapp för allt. `"blad"` (0.321.0, lifehub.app#1240): en knapp
 *   som öppnar ett blad med alla grupper som chips, sorteringen och `children`. Visa det som är filtrerat med `OpsFilterChips` bredvid listan.
 * @param {boolean} [props.extraAktiv] (0.321.0) Med `"blad"`: något i `children` är ändrat, t.ex. en dold kalender. Tänder knappen som ett filter.
 * @param {import("react").ReactNode} [props.children] (0.321.0) Med `"blad"`: mer i bladet, efter sorteringen (appens egna val, som Kalendrar).
 * @param {string} [props.klarLabel] (0.321.0) Bladets stängknapp ("Stäng", inte "Klar": ett statusval heter ofta Klar, och två knappar med samma namn i samma blad går inte att skilja på). Förval ur `ORD_FILTERBLAD`.
 * @param {string} [props.clearLabel]
 * @param {string} [props.moreLabel] Ordet efter antalet när mer än ett filter är satt, t.ex. "filter".
 */
export function OpsFilterPanel({
  groups,
  value,
  onChange,
  ariaLabel,
  sorting,
  clearLabel: clearLabelVal,
  moreLabel = "filter",
  layout = "samlad",
  extraAktiv = false,
  children = null,
  klarLabel,
}) {
  const sprak = useOpsSprak();
  const alla = sprak === "en" ? "All" : "Alla";
  const clearLabel = clearLabelVal === undefined ? (sprak === "en" ? "Clear" : "Rensa") : clearLabelVal;
  const [oppen, setOppen] = useState(false);
  const [oppenGrupp, setOppenGrupp] = useState(/** @type {string | null} */ (null));

  if (layout !== "samlad" && layout !== "ikoner" && layout !== "blad") {
    throw new Error(`OpsFilterPanel: okänd layout "${layout}". Giltiga: samlad, ikoner, blad.`);
  }

  if (!Array.isArray(groups) || groups.length === 0) {
    throw new Error("OpsFilterPanel: groups krävs. En panel utan grupper är en knapp som inte gör något.");
  }
  if (!ariaLabel) {
    throw new Error("OpsFilterPanel: ariaLabel krävs. En knapp med bara en ikon har inget namn för den som inte ser den.");
  }

  for (const g of groups) kravAntal(g);

  /** @type {Record<string, string | null>} */
  const choice = value || {};

  /** @type {{ grupp: FilterGroup, chosen: { value: string, label: string } }[]} */
  const aktiva = [];
  for (const g of groups) {
    const chosen = g.options.find((o) => o.value === choice[g.id]);
    if (chosen) aktiva.push({ grupp: g, chosen });
  }

  /*
   * ⛔ ETIKETTEN KOMMER UR DET VALDA ALTERNATIVET, inte ur gruppens rubrik.
   * "Väntar" säger vad som visas; "Status" säger bara vilken sorts filter som
   * är satt, alltså precis det man redan ser av att knappen är tänd.
   */
  const text = aktiva.length > 0 ? aktiva[0].chosen.label : "";

  /** @param {string} id @param {string | null} nytt */
  const vlj = (id, nytt) => onChange({ ...choice, [id]: nytt });

  const rensa = () => {
    // ⛔ Alla grupper nollställs, även de som inte var satta. Ett `onChange`
    // med en delmängd hade lämnat appens karta halvfylld, och nästa läsning
    // hade sett en nyckel som saknas som "aldrig konfigurerad".
    /** @type {Record<string, string | null>} */
    const empty = {};
    for (const g of groups) empty[g.id] = null;
    onChange(empty);
  };

  /**
   * En grupps rader: "Alla" överst och sedan alternativen.
   *
   * ⛔ EN FUNKTION OCH INTE TVÅ KOPIOR. Raderna är identiska i båda
   * utförandena, och två kopior hade glidit isär första gången någon rättade
   * den ena.
   *
   * @param {FilterGroup} g
   */
  const groupRows = (g) => (
    <>
      <Row chosen={!choice[g.id]} onClick={() => vlj(g.id, null)} text={g.allLabel || alla} antal={g.allBadge} />
      {g.options.map((o) => (
        <Row key={o.value} chosen={choice[g.id] === o.value} onClick={() => vlj(g.id, o.value)} text={o.label} ikon={o.bild ?? o.icon} antal={o.badge} />
      ))}
    </>
  );

  /** Sorteringens rader, likaså delade. */
  const sortRows = () =>
    sorting ? (
      <>
        {sorting.options.map((o) => (
          <Row key={o.value} chosen={sorting.value === o.value} onClick={() => sorting.onChange(o.value)} text={o.label} />
        ))}
      </>
    ) : null;

  if (layout === "blad") {
    /*
     * ══ ⛔ BLADET (0.321.0, lifehub.app#1240, Idag 2.4) ═══════════════════════
     *
     * CP valde Idag 2.4 2026-12-14: sex ikoner under Idag/Kommande blir EN knapp, och den öppnar ett blad med alla val. Det som är filtrerat
     * syns som borttagbara chips bredvid listan (`OpsFilterChips`), så raden med sex ikoner behövs inte för att se tillståndet.
     *
     * ⛔ SAMMA GRUPPER, SAMMA VÄRDEN OCH SAMMA `onChange` SOM I DE ANDRA UTFÖRANDENA. Bara formen skiljer. Varje val är ett chip med
     * `aria-pressed`, "Alla" först, och ett tryck byter direkt: bladet har ingen Spara, för ett filter har inget att spara (`OpsFilterChip`).
     *
     * ⛔ KNAPPEN TÄNDS AV FILTER, AV ÄNDRAD SORTERING OCH AV `extraAktiv`, och pricken säger att något i bladet inte står på sitt förval.
     * Sorteringen kräver `fallback` av samma skäl som i ikonläget.
     */
    if (sorting && sorting.fallback === undefined) {
      throw new Error("OpsFilterPanel: sorting.fallback krävs i bladet. Utan den vet knappen inte om sorteringen är ändrad.");
    }
    const sortRord = Boolean(sorting && sorting.value !== sorting.fallback);
    const tand = aktiva.length > 0 || sortRord || extraAktiv;
    /** @param {boolean} vald @param {() => void} onClick @param {import("react").ReactNode} text @param {string} nyckel @param {import("react").ReactNode} [bild] */
    const chip = (vald, onClick, text, nyckel, bild) => (
      <button
        key={nyckel}
        type="button"
        aria-pressed={vald}
        onClick={onClick}
        className={cx(
          "inline-flex min-h-9 cursor-pointer items-center rounded-full border px-3 text-etikett transition-colors duration-(--duration-fast) ease-standard",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          vald ? "border-accent bg-accent-faint font-medium text-ink" : "border-line text-ink-secondary hover:bg-surface",
          bild ? "gap-1.5" : null,
        )}
      >
        {bild ? <span aria-hidden="true" className="flex shrink-0">{bild}</span> : null}
        {text}
      </button>
    );
    return (
      <Dialog.Root open={oppen} onOpenChange={setOppen}>
        <Dialog.Trigger
          aria-label={aktiva.length > 0 ? `${ariaLabel}: ${aktiva.map((a) => a.chosen.label).join(", ")}` : ariaLabel}
          aria-pressed={tand}
          data-filterblad-knapp=""
          className={cx(
            "relative inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full transition-colors duration-(--duration-fast) ease-standard",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            tand ? "text-accent" : "text-ink-secondary hover:bg-accent-faint hover:text-ink",
          )}
        >
          <ReglageIkon size={20} />
          {tand ? <span aria-hidden="true" className="absolute top-2 right-2 size-2 rounded-full bg-accent" /> : null}
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-(--z-overlay) bg-scrim backdrop-blur-sm" />
          <Dialog.Content
            data-filterblad=""
            aria-describedby={undefined}
            className={cx(
              "fixed inset-x-0 bottom-0 z-(--z-modal) flex max-h-[85dvh] flex-col gap-5 overflow-y-auto rounded-t-3xl bg-raised/95 px-5 pt-4 pb-[max(1.25rem,var(--safe-bottom))] shadow-lg backdrop-blur-xl outline-none",
              "md:inset-auto md:top-1/2 md:left-1/2 md:w-[min(32rem,calc(100vw-3rem))] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-3xl md:pb-5",
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <Dialog.Title className="m-0 text-etikett font-semibold text-ink">{ariaLabel}</Dialog.Title>
              <Dialog.Close className="min-h-11 cursor-pointer rounded-full px-3 text-etikett font-medium text-accent focus-visible:outline-2 focus-visible:outline-accent">
                {klarLabel ?? ORD_FILTERBLAD.klar[sprak === "en" ? "en" : "sv"]}
              </Dialog.Close>
            </div>
            {groups.map((g) => (
              <section key={g.id} className="flex flex-col gap-2" aria-label={g.label}>
                <h3 className="m-0 text-meta font-medium text-ink-muted">{g.label}</h3>
                <div className="flex flex-wrap gap-2">
                  {chip(!choice[g.id], () => vlj(g.id, null), g.allLabel || alla, "__alla")}
                  {g.options.map((o) => chip(choice[g.id] === o.value, () => vlj(g.id, o.value), o.label, o.value, o.bild))}
                </div>
              </section>
            ))}
            {sorting ? (
              <section className="flex flex-col gap-2" aria-label={sorting.label}>
                <h3 className="m-0 text-meta font-medium text-ink-muted">{sorting.label}</h3>
                <div className="flex flex-wrap gap-2">
                  {sorting.options.map((o) => chip(sorting.value === o.value, () => sorting.onChange(o.value), o.label, o.value))}
                </div>
              </section>
            ) : null}
            {children}
            {aktiva.length > 0 ? (
              <button type="button" onClick={rensa} className="min-h-11 cursor-pointer self-start rounded-full px-3 text-etikett font-medium text-accent hover:bg-accent-faint focus-visible:outline-2 focus-visible:outline-accent">
                {clearLabel}
              </button>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    );
  }

  if (layout === "ikoner") {
    /*
     * ⛔ SORTERINGEN ÄR "RÖRD" NÄR DEN INTE STÅR PÅ SITT FÖRVAL, och det är inte
     * samma sak som att den är ett filter. Ikonen lyser för att säga "du har
     * ändrat den här", inte "något är dolt". Räknaren och ordet i den samlade
     * knappen visar fortfarande bara filter.
     */
    /*
     * ⛔ `fallback` KRÄVS OCH GISSAS INTE LÄNGRE, och skälet är ett fel som
     * ingen app kunde upptäcka i sina egna prov.
     *
     * Reserven var "det FÖRSTA alternativet". Den är rätt precis så länge
     * förvalet råkar ligga först i listan, och den dagen någon sorterar om
     * `options` blir ikonen tänd från start utan att någon rört den, eller
     * släckt fast den är ändrad. Ingenting går sönder, sidan ser bara ut att
     * ljuga om sitt eget tillstånd.
     *
     * bolag-ops hade exakt den fällan uppskriven i sin kod: förvalet råkade
     * ligga först, så en planterad defekt som tog bort `fallback` förblev grön.
     * Ett hål som bara går att bevaka med en kommentar hör hemma i ramverket
     * som ett kast.
     *
     * ⛔ KRAVET GÄLLER BARA IKONLÄGET, med flit. I den samlade panelen tänds
     * ingenting, alltså läses `fallback` aldrig, och att kräva in data som
     * ingen använder är att lära den som läser felet att kravet är godtyckligt.
     */
    if (sorting && sorting.fallback === undefined) {
      throw new Error(
        "OpsFilterPanel: sorting.fallback krävs. Utan den gissas förvalet till första alternativet, och ikonen ljuger om sitt tillstånd så fort listan sorteras om.",
      );
    }
    const sortDefault = sorting ? sorting.fallback : undefined;
    // ⛔ Bunden till en const: TypeScript smalnar inte av `sorting` genom ett
    // `Boolean(...) &&`, så uttrycket måste ställa frågan på den bundna.
    const sortTouched = sorting ? sorting.value !== sortDefault : false;

    return (
      /*
       * ⛔ VÄNSTERSTÄLLD RAD SOM FÅR BRYTAS. CP: "Låt dessa ikoner vara
       * vänsterställda så att de får plats i mobil." Fem ikoner à 44 px plus
       * mellanrum är omkring 240 px, alltså ryms de på en rad även vid 390.
       * `flex-wrap` finns ändå kvar som golv: går appen från fem dimensioner
       * till åtta ska raden bryta i stället för att rinna ut ur skärmen.
       */
      <div role="group" aria-label={ariaLabel} className="flex flex-wrap items-center gap-1">
        {groups.map((g) => {
          const chosen = g.options.find((o) => o.value === choice[g.id]);
          return (
            <Popover.Root
              key={g.id}
              open={oppenGrupp === g.id}
              onOpenChange={(next) => setOppenGrupp(next ? g.id : null)}
            >
              <Popover.Trigger
                aria-label={chosen ? `${g.label}: ${chosen.label}` : g.label}
                aria-pressed={Boolean(chosen)}
                className={cx(
                  "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl",
                  "transition-colors duration-(--duration-fast) ease-standard",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  // ⛔ TÄND IKON = SATT FILTER, och det är hela skälet till att
                  // raden finns: filtertillståndet ska synas utan att något
                  // öppnas. Samma två lägen som den samlade knappen har, fast
                  // per dimension.
                  chosen
                    ? "border border-line bg-surface text-ink"
                    : "text-ink-secondary hover:bg-accent-faint hover:text-ink",
                )}
              >
                {g.icon || <ReglageIkon size={20} />}
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content
                  align="start"
                  sideOffset={6}
                  className={cx("z-(--z-dropdown) max-h-[70vh] w-56 overflow-y-auto p-1", radBehallare())}
                >
                  <p className={radRubrikKlass}>{g.label}</p>
                  <div className="flex flex-col">{groupRows(g)}</div>
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
          );
        })}

        {sorting ? (
          <Popover.Root
            open={oppenGrupp === "__sortering"}
            onOpenChange={(next) => setOppenGrupp(next ? "__sortering" : null)}
          >
            <Popover.Trigger
              aria-label={`${sorting.label}: ${sorting.options.find((o) => o.value === sorting.value)?.label ?? ""}`}
              aria-pressed={sortTouched}
              className={cx(
                "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl",
                "transition-colors duration-(--duration-fast) ease-standard",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                sortTouched
                  ? "border border-line bg-surface text-ink"
                  : "text-ink-secondary hover:bg-accent-faint hover:text-ink",
              )}
            >
              {sorting.icon || <SortIcon size={20} />}
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content
                align="start"
                sideOffset={6}
                className={cx("z-(--z-dropdown) max-h-[70vh] w-56 overflow-y-auto p-1", radBehallare())}
              >
                <p className={radRubrikKlass}>
                  {sorting.label}
                </p>
                <div className="flex flex-col">{sortRows()}</div>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        ) : null}

        {/* ⛔ Rensa syns bara när det finns något att rensa, precis som i den
            samlade panelen.

            ⛔ ETT KRYSS OCH INTE ORDET, och den förra raden här sa motsatsen:
            att "rensa" saknar en bild som betyder det utan att först förklaras.
            Det stämmer om krysset står ensamt. Det gör det aldrig: knappen finns
            bara när minst en ikon till vänster om den LYSER, och ett kryss sist i
            en rad tända ikoner läses som "släck dem". Ordet finns dessutom kvar
            som knappens namn, så den som lyssnar hör "Rensa" och inte "kryss".

            ⛔ KRYSSET SPARAR INGEN BREDD, OCH DET SKA STÅ HÄR. CP frågade
            2026-09-22: "Går det att ersätta rensa med ett kryss eller nåt annat
            grepp som gör att allt får plats i en liten skärm?" Svaret ser ut att
            vara ja och är nej. Mätt på den här komponenten i Chromium: raden är
            286 px med ordet och 284 px med krysset. Två pixlar.

            Skälet är att en ikonknapp som respekterar sin träffyta är `min-w-11`,
            alltså 44 px, och ordet "Rensa" med `px-3` är 46. Bilden är smalare än
            ordet, knappen är det inte. ⛔ EN IKON I STÄLLET FÖR ETT ORD SPARAR
            ALLTSÅ INGEN PLATS så länge träffytan är kvar, och den som räknar med
            det räknar fel. Det som gjorde att raden rymdes var att en HEL kontroll
            flyttade till en annan rad.

            Krysset är kvar för att det är det CP bad om och för att raden blir
            tystare utan ett ord i accentfärg. Men det är ett utseendeval, inte en
            passformsfix, och den skillnaden är hela skälet till att det står
            utskrivet: nästa gång någon behöver nitton pixlar ska den inte leta
            efter dem här. */}
        {aktiva.length > 0 ? (
          <button
            type="button"
            onClick={rensa}
            aria-label={clearLabel}
            className={cx(
              "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl text-accent",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent hover:bg-accent-faint",
            )}
          >
            <KryssIkon size={18} />
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <Popover.Root open={oppen} onOpenChange={setOppen}>
      <Popover.Trigger
        aria-label={aktiva.length > 0 ? `${ariaLabel}: ${text}` : ariaLabel}
        aria-pressed={aktiva.length > 0}
        className={cx(
          "relative inline-flex cursor-pointer items-center justify-center gap-2 transition-colors duration-(--duration-fast) ease-standard",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          // ⛔ SAMMA HÖJD I BÅDA LÄGENA (min-h-11, alltså 44 px träffyta). Byter
          // knappen höjd när man filtrerar hoppar raden under, och det är
          // exakt det felet som mättes bort ur bubblan i #242.
          "min-h-11",
          aktiva.length > 0
            ? "rounded-full border border-line bg-surface px-4 text-etikett font-medium text-ink"
            : "min-w-11 rounded-xl text-ink-secondary hover:bg-accent-faint hover:text-ink",
        )}
      >
        <ReglageIkon size={20} />
        {aktiva.length > 0 ? <span className="max-w-40 truncate">{text}</span> : null}
        {/* ⛔ Räknaren visas BARA när ordet inte räcker, alltså från två filter
            och uppåt. Vid ett filter står hela sanningen redan i knappen, och en
            etta i ett hörn hade varit dekor. */}
        {aktiva.length > 1 ? <Counter count={aktiva.length} text={moreLabel} /> : null}
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          className={cx("z-(--z-dropdown) max-h-[70vh] w-72 overflow-y-auto p-1", radBehallare())}
        >
          <div className="flex flex-col gap-3">
            {groups.map((g) => (
              <div key={g.id} className="flex flex-col">
                <p className={radRubrikKlass}>{g.label}</p>
                {groupRows(g)}
              </div>
            ))}

            {sorting ? (
              <div className="flex flex-col pt-2">
                <p className={radRubrikKlass}>
                  {sorting.label}
                </p>
                {sortRows()}
              </div>
            ) : null}

            {/* ⛔ Rensa syns bara när det finns något att rensa. En alltid
                synlig knapp som inte gör något lär en att den inte gör något. */}
            {aktiva.length > 0 ? (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    rensa();
                    setOppen(false);
                  }}
                  className={cx(radKlass({ accentFarg: true }), "font-semibold")}
                >
                  {clearLabel}
                </button>
              </div>
            ) : null}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/**
 * En rad i panelen: `ValRad`, samma rad som alla andra valmenyer (0.31.2). Grupperna, sorteringen och "alla"-raden
 * ritas likadant, och en rad skrivs på ETT ställe.
 *
 * @param {{ chosen: boolean, onClick: () => void, text: string, ikon?: import("react").ReactNode, antal?: number }} props
 */
function Row({ chosen, onClick, text, ikon, antal }) {
  return (
    <ValRad chosen={chosen} onClick={onClick} ikon={ikon} antal={antal}>
      {text}
    </ValRad>
  );
}

/**
 * Det som är filtrerat, som borttagbara chips (0.321.0, lifehub.app#1240, Idag 2.4). Står bredvid listan när filtret ligger i ett blad
 * (`OpsFilterPanel layout="blad"`): "Vem: Du ×". Ritar ingenting när inget är filtrerat, så raden tar ingen plats i grundläget.
 *
 * ⛔ SORTERINGEN FÅR INGET CHIP. En sorterad lista är komplett (se överst i filen), och ett chip säger "något är dolt".
 *
 * @param {object} props
 * @param {FilterGroup[]} props.groups Samma grupper som filtret.
 * @param {Record<string, string | null>} props.value
 * @param {(value: Record<string, string | null>) => void} props.onChange Hela kartan, som i `OpsFilterPanel`.
 * @param {{ key: string, text: string, onRemove: () => void }[]} [props.extra] Appens egna filter i bladet, t.ex. "Kalendrar: 4 av 5".
 * @param {string} [props.ariaLabel] Förval ur `ORD_FILTERBLAD`.
 * @param {string} [props.taBortLabel] Ordet före chipets text i knappens namn. Förval ur `ORD_FILTERBLAD`.
 */
export function OpsFilterChips({ groups, value, onChange, extra = [], ariaLabel, taBortLabel }) {
  const sprak = useOpsSprak() === "en" ? "en" : "sv";
  const namn = ariaLabel ?? ORD_FILTERBLAD.filtrerat[sprak];
  const taBort = taBortLabel ?? ORD_FILTERBLAD.taBort[sprak];
  const choice = value || {};
  /** @type {{ key: string, text: string, onRemove: () => void }[]} */
  const chips = [];
  for (const g of groups) {
    const chosen = g.options.find((o) => o.value === choice[g.id]);
    if (chosen) chips.push({ key: g.id, text: `${g.label}: ${chosen.label}`, onRemove: () => onChange({ ...choice, [g.id]: null }) });
  }
  chips.push(...extra);
  if (chips.length === 0) return null;
  return (
    <div role="group" aria-label={namn} className="flex flex-wrap gap-2" data-filterchips="">
      {chips.map((c) => (
        <button
          key={c.key}
          type="button"
          onClick={c.onRemove}
          aria-label={`${taBort} ${c.text}`}
          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-accent-faint px-3 text-meta font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span>{c.text}</span>
          <KryssIkon size={14} />
        </button>
      ))}
    </div>
  );
}

/**
 * Bladets och chipsens förvalda ord (0.321.0). En ordbok och inte svenska förval i parametrarna (`check-sprak`).
 * @type {import("../lib/ord.js").Ordbok}
 */
export const ORD_FILTERBLAD = {
  klar: { sv: "Stäng", en: "Close" },
  filtrerat: { sv: "Filtrerat", en: "Filtered" },
  taBort: { sv: "Ta bort", en: "Remove" },
};

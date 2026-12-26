import { useEffect, useId, useRef, useState } from "react";
import { cx } from "../lib/cx.js";
import { ordet } from "../lib/ord.js";
import { useUndanMikrofonen } from "../lib/undanMikrofonen.js";
import { ChevronNedIkon } from "./icons.jsx";
import { OpsButton } from "./OpsButton.jsx";
import { OpsPanelFot, PanelStang } from "./OpsPanelFot.jsx";
import { OpsSkapaRubrik } from "./OpsSkapaRubrik.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { PANEL, usePanelRegistrering } from "../lib/panellager.js";
import { SkapaPanelArKlarKontext, SkapaPanelKlarKontext, SkapaPanelStatusKontext } from "./skapaPanelStatus.js";

/** Panelens egna ord. Appens ord går före. */
const ORD = { skapasI: { sv: "Skapas i", en: "Created in" } };

/**
 * Raden "Kalender: Styrelse" eller "Skapas i: ...", som knapp när det går att byta. Panelen ritar den överst. Med
 * `HandelseSkapare.egetFalt` (cllp/lifehub.app#1763) får formuläret i stället raden och placerar den själv.
 * @param {{ etikett?: string, namn: string, onByt?: () => void, className?: string }} props
 */
export function SkapasIRad({ etikett, namn, onByt, className }) {
  const sprak = useOpsSprak();
  const ord = etikett ?? ordet(ORD, "skapasI", sprak);
  return (
    <div className={cx("flex min-w-0 items-center gap-2 text-etikett text-ink-secondary", className)}>
      <span className="shrink-0 whitespace-nowrap">{ord}:</span>
      {onByt ? (
        <button
          type="button"
          onClick={onByt}
          aria-label={`${ord}: ${namn}`}
          className="inline-flex min-h-11 min-w-0 cursor-pointer items-center gap-1 rounded-base px-2 font-medium text-ink transition-colors duration-(--duration-fast) ease-standard hover:bg-accent-faint focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
        >
          <span className="truncate">{namn}</span>
          <ChevronNedIkon size={14} />
        </button>
      ) : (
        <span className="min-w-0 truncate font-medium text-ink">{namn}</span>
      )}
    </div>
  );
}

/**
 * Skapa-panelen: en SIDA i innehållskolumnen, inte en dialog (0.31.0).
 *
 * ══ ⛔ SESSIONSTUDIO SKAPAR I EN PANEL (CP 2026-09-29) ═══════════════════
 *
 * CP: "Skapa nytt i ramverket. Låt det vara paneler istället för modaler precis som i sessionstudio." SS "Ny grupp":
 * `GroupEditRouteView.jsx:36-47` är en rad "‹ Tillbaka" (`text-sm text-muted`, `ChevronLeft w-5`), och under den formuläret
 * (`ManageGroupModal inline`, `:454` rubrikraden, `:479` kroppen som rullar, `:640` knappraden längst ned med
 * `border-t`). Huvudet och gruppanelen står kvar. Här ritas samma delar: Tillbaka, rubrik, en rad "Skapas i", formuläret i en
 * kolumn (SS bredd per formulär, se `kolumn`, centrerad) och en FAST knapprad längst ned till höger (Avbryt som textknapp, Spara som
 * fylld accentknapp). ⛔ Utan SS streck: inget under huvudet och inget ovanför knappraden (0.329.0, cllp/lifehub.app#1348 och del av #1346, CP
 * 2026-12-15 om "Skapa grupp" vid 1000 px: "Får du bort dessa jävla streck????"). Knappraden behåller `bg-canvas`, så att det som rullar bakom
 * den inte syns igenom, och skiljs från formuläret av luften.
 *
 * ⛔ TILLBAKA GÅR TILLBAKA DIT MAN VAR. Skalet håller appens vy monterad men dold medan panelen visas, så ett tryck på
 * Tillbaka återställer exakt den vy (och rullposition) man kom från, i stället för att appen ritar om från noll.
 *
 * ⛔ EN PANEL HAR INGEN `role="dialog"`. Den är en del av sidan, inte ett lager över den: skärmläsaren ska inte få veta att
 * resten av sidan är utom räckhåll. Den har en rubrik (`aria-labelledby`) och är en region.
 *
 * ⛔ UNDER `md` ÄR PANELEN HELSKÄRM (`fixed inset-0`) med en EGEN rubrikrad (Tillbaka och titel), en kropp som rullar och en
 * knapprad som ligger kvar längst ned inom `--safe-bottom`. Höjden följer `visualViewport`, så när tangentbordet öppnas krymper
 * panelen med det och knappraden och det aktiva fältet ligger ovanför tangentbordet, inte under det. Bottenraden täcktes: skapa är
 * ett läge man är i, och en bottenrad som ligger över knappraden är precis det som gjorde arket inträngt (CP 2026-09-29 15:01).
 *
 * ⛔ ÄNDRAT 0.231.0: PANELEN SLUTAR OVANFÖR BOTTENRADEN (cllp/ops-framework#602). CP 2026-11-15: "TAlk finns ju inte när man skall skriva text
 * i ärenden mm." Sedan 0.230.0 är TALK den enda röstknappen och skriver i fältet där markören står, och den knappen stod i bottenraden under
 * panelen. Skissen CP godkände ("Snyggt kör på skissen"): panelen slutar ovanför raden (`--panel-botten`, med mikrofonens lyft), knappraden
 * ligger över den och syns hel, och raden syns med TALK i mitten. Det som stycket ovan skyddade står kvar: raden ligger aldrig ÖVER
 * knappraden, och de andra flikarna är dämpade och `inert` medan panelen är öppen (`usePanelRegistrering`, `OpsBottomNav`), så att ingen lämnar
 * ett halvskrivet ärende av misstag. Den säkra ytan nedtill bär raden; utan rad lägger knappraden den på sin egen `padding-bottom`, som förut.
 *
 * ⛔ KNAPPRADEN ÄR SKALETS, FORMULÄRET ÄR APPENS. `Spara` är en `type="submit" form={formId}`: appens formulär ger sitt
 * `<form>` `id={formId}` (skalet skickar `formId` till formuläret). Ritas ingen `Spara` (`sparaEtikett` utelämnad) är det
 * för att formuläret har en egen knapp, och då är bara `Avbryt` skalets.
 *
 * ══ ⛔ PANELEN VISAR FORMULÄRETS VÄNTAN (0.129.0, cllp/lifehub.app#365) ═══════════════════════════════════════════
 *
 * Formuläret rapporterar att det väntar och med vilken text (`useSkapaPanelStatus`), och panelen gör två saker med det: `Spara` blir upptagen
 * (snurra, `aria-busy`, spärr) och texten skrivs bredvid knapparna i en `role="status"`-yta som finns hela tiden, så att den som lyssnar
 * redan har den när texten kommer. Knappraden är fast längst ned och syns alltså också när formuläret är långt. `Avbryt` är orört: att
 * lämna panelen medan något skapas är ett val, och panelen avgör inte åt någon att det inte går.
 *
 * ══ ⛔ KLART DÖLJER KNAPPRADEN (0.153.0, cllp/ops-framework#460 punkt 4) ═══════════════════════════════════════════
 *
 * Formuläret kan också säga att det är KLART (`useSkapaPanelKlar`): det har sparat och ritar ett kvitto ("Lägg in en till"). Då döljs hela knappraden, `Spara` och `Avbryt` med, eftersom ingen av dem
 * längre betyder något: en `Spara` på ett kvitto sparar en dubblett, och `Avbryt` av något som redan skapats avbryter ingenting. `Tillbaka` högst upp finns kvar, och kvittot bär sina egna val. Startar formuläret om
 * rapporterar det `false` och knapparna kommer tillbaka. QA-fynd 12c i lifehub.app#482.
 *
 * @param {object} props
 * ══ ⛔ KOLUMNBREDDEN ÄR SS, PER FORMULÄR (0.32.0, #180) ═══════════════════════════════════════════════════════════
 *
 * Före 0.32.0 var kolumnen 880 px (`max-w-[55rem]`) för ALLA formulär. SS har olika bredd per formulär: `GroupEditRouteView.jsx:40` är
 * `max-w-2xl` (672 px) och `EventEditRouteView.jsx:145` är `max-w-4xl` (896 px). Bredden är därför en prop, `kolumn`: `"smal"` (672, grupp) och
 * `"bred"` (896, händelse, ärende och en moduls formulär). Båda breddarna inkluderar sidomarginalen `px-4`, som SS `box-border`. Skalet väljer.
 *
 * ══ ⛔ TITEL OCH KRYSS, INGET STRECK (0.329.0, cllp/lifehub.app#1348) ═══════════════════════════════════════════════════════════
 *
 * CP 2026-12-15, mönstret för alla paneler: samma huvud (titel och stäng) och samma fot (Avbryt och huvudknappen till höger, samma storlek). Panelen
 * hade "‹ Tillbaka" ovanför rubriken (helskärm: bredvid en centrerad rubrik, med ett streck under raden) och ett streck ovanför knappraden, och
 * dialogerna (`OpsModal`) hade titel och kryss utan streck. Nu har panelen samma huvud som dialogen: titeln till vänster, krysset till höger
 * (`PanelStang`), och foten är `OpsPanelFot`. Krysset gör samma sak som Tillbaka gjorde (`onTillbaka`): appens vy kommer tillbaka som den var.
 *
 * @param {string} props.titel
 * @param {() => void} props.onTillbaka Krysset och Avbryt.
 * @param {string} [props.tillbakaEtikett] (före 0.329.0 Tillbaka-knappens ord) Tas emot och används inte: krysset heter "Stäng" (`stangEtikett`).
 * @param {string} [props.stangEtikett] Krysset för skärmläsaren. Förval "Stäng" eller "Close".
 * @param {string} [props.skapasIEtikett] Förval "Skapas i" eller "Created in" efter appens språk.
 * @param {string | null} [props.skapasI] Namnet på målet. Utelämnad/`null`: ingen rad.
 * @param {() => void} [props.onByt] Öppnar väljaren. Utan den är raden inte en knapp.
 * @param {string} [props.avbrytEtikett] Förval "Avbryt" eller "Cancel" efter appens språk.
 * @param {string} [props.sparaEtikett] Ritar en `Spara`-knapp kopplad till `formId`.
 * @param {string} [props.formId]
 * @param {"smal"|"bred"} [props.kolumn] `smal` = 672 px (SS `max-w-2xl`, grupp), `bred` = 896 px (SS `max-w-4xl`, händelse). Förval `bred`.
 * @param {import("react").ReactNode} props.children
 */
export function OpsSkapaPanel({ kolumn = "bred", titel, onTillbaka, stangEtikett, skapasIEtikett, skapasI = null, onByt, avbrytEtikett, sparaEtikett, formId, children }) {
  const sprak = useOpsSprak();
  const skapasIOrd = skapasIEtikett ?? ordet(ORD, "skapasI", sprak);
  const ref = useRef(/** @type {HTMLElement | null} */ (null));
  const [status, setStatus] = useState(/** @type {import("./skapaPanelStatus.js").SkapaStatus} */ (null));
  const [klar, setKlar] = useState(false);
  const [hojd, setHojd] = useState(/** @type {number | null} */ (null));
  // ⛔ 0.231.0: MEDAN PANELEN ÄR MONTERAD ÄR DEN ÖPPEN, och bottenraden dämpar sina flikar (se filhuvudet).
  usePanelRegistrering(true);
  const knapparRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const undan = useUndanMikrofonen(knapparRef);

  // ⛔ Höjden ur `visualViewport`: `dvh` följer inte iOS-tangentbordet, `visualViewport.height` gör det.
  useEffect(() => {
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    if (!vv) return undefined;
    const lyssna = () => setHojd(vv.height);
    lyssna();
    vv.addEventListener("resize", lyssna);
    return () => vv.removeEventListener("resize", lyssna);
  }, []);

  useEffect(() => {
    ref.current?.scrollIntoView?.({ block: "start" });
  }, []);

  const rubrikId = useId();
  return (
    <SkapaPanelStatusKontext.Provider value={setStatus}>
      <SkapaPanelKlarKontext.Provider value={setKlar}>
      <SkapaPanelArKlarKontext.Provider value={klar}>
      <section
        ref={ref}
        aria-labelledby={rubrikId}
        data-skapa-panel=""
        {...{ [PANEL]: "" }}
        style={hojd ? /** @type {any} */ ({ "--skapa-hojd": `${hojd}px` }) : undefined}
        className={cx(
          // Under md: helskärm. Från md: en sida i kolumnen som är minst lika hög som fönstret, så knappraden vilar nere.
          "flex flex-col bg-canvas max-md:fixed max-md:inset-x-0 max-md:top-0 max-md:z-(--z-modal) max-md:h-[calc(var(--skapa-hojd,100dvh)-var(--panel-botten))]",
          "md:min-h-[calc(100dvh-var(--safe-top)-var(--topbar-height))]",
        )}
      >
        <div className={cx("mx-auto flex w-full min-h-0 flex-1 flex-col px-4 max-md:pt-(--safe-top) md:pt-4", kolumn === "smal" ? "max-w-2xl" : "max-w-4xl")}>
          {/* ⛔ (0.329.0) Titel och kryss på en rad, som `OpsModal`, och inget streck under. `OpsSkapaRubrik`: ingen plusikon. Plusset hör
              till ingången, inte till vyn. */}
          <div data-skapa-huvud="" className="flex min-h-14 shrink-0 items-center justify-between gap-4">
            <OpsSkapaRubrik id={rubrikId}>{titel}</OpsSkapaRubrik>
            <PanelStang onClick={onTillbaka} etikett={stangEtikett} />
          </div>
          {/* ⛔ `pt-4`: LUFT MELLAN HUVUDET OCH FÖRSTA RADEN (0.32.1). CP 2026-09-30 08:12, med en skärmbild av "Nytt ärende"
              vid 390 px: "Vidare är det skönt om det är lite luft mellan första raden och headern." Formulärets första rad låg
              direkt under huvudets linje. SS har 16 px där i båda sina inline-formulär: `ManageGroupModal` (`py-4` på kroppen,
              `ManageGroupModal.jsx:479`) och `EventModal` (`formPad: "py-4 ..."`, `eventModal/sizeClasses.js:7`). Luften bor här
              i panelens innehållsbehållare och inte i varje formulär, så att inget formulär kan glömma den. */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-4 pb-4 md:overflow-visible">
            {skapasI ? <SkapasIRad etikett={skapasIOrd} namn={skapasI} onByt={onByt} className="mb-4" /> : null}
            {children}
          </div>
        </div>
        {klar ? null : (
        <div
          data-skapa-knappar=""
          // ⛔ `--panel-lyft` (cllp/lifehub.app#1351): med den flytande raden går panelen till skärmens kant och knappraden står ovanför kapslarna.
          // (0.329.0) Ingen kantlinje ovanför: foten är `OpsPanelFot`, samma som dialogernas.
          className="sticky bottom-0 shrink-0 bg-canvas mb-(--panel-lyft) pb-(--panel-sakerhet)"
        >
          {/* ⛔ Knapparna håller sig undan den flytande mikrofonen på datorn (cllp/lifehub.app#1360): en reservation till höger, inget z-index. */}
          <div ref={knapparRef} className={cx("mx-auto flex w-full items-center justify-end gap-2 px-4 py-3", kolumn === "smal" ? "max-w-2xl" : "max-w-4xl")} style={undan > 0 ? { paddingRight: `max(1rem, ${undan}px)` } : undefined}>
            {/* ⛔ YTAN FINNS HELA TIDEN, TOM NÄR INGET VÄNTAR: en `role="status"` som skapas samtidigt som texten läses inte alltid upp. */}
            <OpsPanelFot onAvbryt={onTillbaka} avbrytEtikett={avbrytEtikett} status={status?.text ?? ""}>
              {sparaEtikett ? (
                <OpsButton variant="primary" type="submit" form={formId} busy={status ? true : undefined}>
                  {sparaEtikett}
                </OpsButton>
              ) : null}
            </OpsPanelFot>
          </div>
        </div>
        )}
      </section>
      </SkapaPanelArKlarKontext.Provider>
      </SkapaPanelKlarKontext.Provider>
    </SkapaPanelStatusKontext.Provider>
  );
}

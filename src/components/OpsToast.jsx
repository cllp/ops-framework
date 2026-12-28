import { createContext, useCallback, useContext, useMemo, useState } from "react";
import * as Toast from "@radix-ui/react-toast";
import { cx } from "../lib/cx.js";
import { ordet, forvalda } from "../lib/ord.js";
import { OpsButton } from "./OpsButton.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { ANGRA_MS } from "./OpsSvepRad.jsx";
import { OVANFOR_PANEL } from "../lib/panellager.js";
import { KryssIkon } from "./icons.jsx";

/**
 * Kortlivad återkoppling: "Sparat", "Kunde inte spara".
 *
 * ⛔ En toast får ALDRIG bära information som bara finns där. Den försvinner av
 * sig själv, den kan missas av den som tittade bort, och den är borta för den
 * som kommer tillbaka till fliken. Allt som måste gå att läsa igen hör hemma i
 * en `OpsBanner` eller i vyn.
 *
 * ⛔ Den får heller aldrig vara enda platsen ett fel visas. Ett fel som hör till
 * ett fält hör till fältet. En toast som säger "något gick fel" och försvinner
 * lämnar användaren utan väg vidare.
 *
 * CP 2026-12-13 (lifehub.app#1310): tillfälliga källfel får visas flytande med `kompakt: true`, en rad och kryss. Senast hämtade uppgifter ska ligga kvar i vyn.
 * Den som läser källan äger omförsök och att samma fel inte upprepas förrän källan fungerat igen. Fältfel hör fortfarande till fältet.
 *
 * ══ ⛔ EN ÅTGÄRD PÅ TOASTEN: ÅNGRA (0.153.0, cllp/ops-framework#460 punkt 1) ═══════════════════════════════════════════════════
 *
 * `atgard: { etikett, onKlick, beskrivning? }` ritar en knapp i toasten, normalt "Ångra". `beskrivning` är skärmläsarens text (Radix `altText`), förval "Ångra: tryck F8 för att nå knappen i aviseringen.". Händelsen: lifehub.app byggde en egen yta för "Händelsen är borttagen" med Ångra
 * (`AngraBesked.jsx`, `OpsBanner` plus `OpsButton`), eftersom `OpsToast` bekräftade men inte kunde erbjuda något, och `OpsSvepRad` väntar innan åtgärden sker och tar
 * inte tillbaka något som redan skett. En andra yta för samma sak är regel 2 på fel sida.
 *
 *   - TIDSFÖNSTRET ÄR `ANGRA_MS` (åtta sekunder, ur `OpsSvepRad`), inte toastens sex. En toast med en knapp ska ge tid att läsa, förstå och trycka, och det är samma fönster som
 *     svepradens Ångra: två Ångra i samma app med olika tid vore två sanningar. Radix pausar nedräkningen medan pekaren är över toasten eller fokus är i den.
 *   - KNAPPEN ÄR EN `OpsButton`, 44 PX HÖG PÅ TELEFON och upptagen medan åtgärden väntar. Toasten står kvar tills åtgärden är klar och stängs sedan, lyckad eller inte.
 *   - ⛔ ETT FEL I ÅTGÄRDEN BLIR EN NY TOAST, ALDRIG TYST, OCH DEN STÅR KVAR TILLS DEN STÄNGS (0.162.0). `onKlick` får vara asynkron; kastar den eller avvisas löftet visas felets text i en `danger`-toast. En Ångra som inte gick
 *     igenom och som ser ut att ha gjort det är värre än ingen Ångra (arbetsreglernas punkt 5).
 *   - Toasten med åtgärd är fortfarande en BEKRÄFTELSE: den bär ingen information som bara finns där, och åtgärden får inte vara den enda vägen till det den gör.
 */

/**
 * @typedef {{ etikett: string, onKlick: () => void | Promise<unknown>, beskrivning?: string, utanRam?: boolean }} Toastatgard
 * `utanRam` (cllp/lifehub.app#1837): knappen utan egen ram och fyllning, så att den kompakta rutan blir en ruta och inte två. Bara med `kompakt`.
 * @typedef {{ id: number, title: string, description?: string, tone: "success"|"danger"|"info", atgard?: Toastatgard, kvar?: boolean, kompakt?: boolean, nyckel?: string }} Toastpost
 */

/** @type {import("react").Context<{ show: (t: Omit<Toastpost, "id">) => void } | null>} */
const ToastContext = createContext(/** @type {{ show: (t: Omit<Toastpost, "id">) => void } | null} */ (null));

export const ORD_OPSTOAST = {
  closeLabel: { sv: "Stäng", en: "Close" },
  atgardFel: { sv: "Det gick inte", en: "That did not work" },
  // ⛔ Skärmläsarens beskrivning av åtgärden (Radix `Toast.Action altText`, granskningen av PR 464): toasten läses upp, men knappen i den nås inte med Tab från där man står. F8 är Radix förvalda
  // kortkommando till aviseringarna (`Toast.Viewport hotkey`). `{etikett}` byts mot knappens ord.
  atgardBeskrivning: { sv: "{etikett}: tryck F8 för att nå knappen i aviseringen.", en: "{etikett}: press F8 to reach the button in the notification." },
};

// ⛔ bolag-ops#535 (CP 2026-10-02, inkorgsbild): bekräftelserutan "tog in massa
// bakgrund, text". `bg-success-bg` är 10–14 % opacitet (tokenkontraktet, tint
// för piller/banderoller INUTI en yta). En toast ligger ÖVER sidan i en portal,
// så den genomskinliga tinten läste in sidans text rakt genom rutan. Samma klass
// av fel som sticky-cellerna i OpsTable: flytande yta kräver opak bakgrund.
// `bg-elevated` är ytstegen för det som ligger över kortet (popover, meny).
// Tonen bärs av kant + rubrikfärg, inte av genomskinlig fyllnad.
const TONER = {
  success: "border-success/40 bg-elevated text-success",
  danger: "border-danger/40 bg-elevated text-danger",
  info: "border-info/40 bg-elevated text-info",
};

/**
 * Läggs en gång, högst upp i appen.
 * @param {object} props
 * @param {import("react").ReactNode} props.children
 * @param {string} [props.closeLabel]
 */
export function OpsToastProvider({ children, closeLabel: closeLabelVal }) {
  const sprak = useOpsSprak();
  const o = forvalda(ORD_OPSTOAST, sprak);
  const closeLabel = closeLabelVal === undefined ? o.closeLabel : closeLabelVal;
  const [entries, setPoster] = useState(/** @type {Toastpost[]} */ ([]));

  const show = useCallback((/** @type {Omit<Toastpost, "id">} */ entry) => {
    if (entry.atgard !== undefined && (typeof entry.atgard?.etikett !== "string" || !entry.atgard.etikett.trim() || typeof entry.atgard.onKlick !== "function")) {
      throw new Error("OpsToast: atgard kräver { etikett, onKlick }. En knapp utan ord eller utan funktion är en knapp som inte gör något.");
    }
    if (entry.atgard?.beskrivning !== undefined && (typeof entry.atgard.beskrivning !== "string" || !entry.atgard.beskrivning.trim())) {
      throw new Error("OpsToast: atgard.beskrivning är skärmläsarens väg till åtgärden och får inte vara tom. Utelämna den för förvalet.");
    }
    if (entry.kompakt && entry.description) {
      throw new Error("OpsToast: kompakt har en rad. Lägg beskedet i title utan description.");
    }
    if (entry.atgard?.utanRam && !entry.kompakt) {
      throw new Error("OpsToast: atgard.utanRam hör till den kompakta rutan. Sätt kompakt, eller utelämna utanRam.");
    }
    if (entry.nyckel !== undefined && (typeof entry.nyckel !== "string" || !entry.nyckel.trim())) {
      throw new Error("OpsToast: nyckel ska vara en text som inte är tom.");
    }
    setPoster((tidigare) => [...tidigare.filter((t) => entry.nyckel === undefined || t.nyckel !== entry.nyckel), { ...entry, id: Date.now() + Math.random() }]);
  }, []);

  const stang = useCallback((/** @type {number} */ id) => setPoster((tidigare) => tidigare.filter((t) => t.id !== id)), []);

  /**
   * Åtgärden körs, och toasten står kvar medan den väntar (knappen är upptagen, `OpsButton` sköter det när `onClick` ger ett löfte). Ett fel (kast eller avvisat löfte) blir en egen toast med felets text.
   * Toasten stängs när åtgärden är klar, lyckad eller inte.
   */
  const kor = useCallback(
    async (/** @type {Toastatgard} */ atgard, /** @type {number} */ id) => {
      try {
        await atgard.onKlick();
      } catch (e) {
        // ⛔ FELET STÅR KVAR TILLS DET STÄNGS (0.162.0): en Ångra som inte gick och vars besked försvann efter sex sekunder lämnar personen utan att veta. Det var skälet till lifehub.app:s egen yta (`AngraBesked`).
        setPoster((tidigare) => [...tidigare, { title: ordet(ORD_OPSTOAST, "atgardFel", sprak), description: e instanceof Error ? e.message : String(e), tone: "danger", kvar: true, id: Date.now() + Math.random() }]);
      }
      stang(id);
    },
    [show, stang, sprak],
  );

  const contextValue = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={contextValue}>
      {/* `duration` är 6 sekunder, inte 3. Tre räcker inte för att läsa en
          mening på ett språk man inte läser snabbt, och Radix pausar ändå
          nedräkningen när pekaren är över eller fokus är i. */}
      <Toast.Provider duration={6000} swipeDirection="right">
        {children}
        {entries.map((p) => (
          <Toast.Root
            key={p.id}
            // ⛔ En toast med åtgärd lever lika länge som svepradens Ångra (`ANGRA_MS`), se filhuvudet.
            duration={p.kvar ? Infinity : p.atgard ? ANGRA_MS : undefined}
            data-toast-atgard={p.atgard ? "" : undefined}
            data-toast-kvar={p.kvar ? "" : undefined}
            data-toast-kompakt={p.kompakt ? "" : undefined}
            onOpenChange={(open) => {
              if (!open) setPoster((tidigare) => tidigare.filter((t) => t.id !== p.id));
            }}
            className={cx("pointer-events-auto flex rounded-md border shadow-md", p.kompakt ? "items-center gap-1 py-0 pl-3 pr-0" : "items-start gap-3 p-3", TONER[p.tone] ?? TONER.info)}
          >
            <div className={cx("min-w-0 flex-1", p.kompakt && "flex items-center gap-2")}>
              <Toast.Title className={cx("m-0 text-etikett", p.kompakt && "min-w-0 flex-1 truncate")} title={p.kompakt ? p.title : undefined}>{p.title}</Toast.Title>
              {p.description ? (
                <Toast.Description className="m-0 mt-1 text-meta text-ink-secondary">{p.description}</Toast.Description>
              ) : null}
              {p.atgard ? (
                /*
                 * ⛔ RADIX `Toast.Action` MED `altText` (granskningen av PR 464): skärmläsaren läser upp beskrivningen i stället för knappens ord, så att den som inte når knappen vet hur.
                 * `asChild` på ramen och inte på knappen: `OpsButton` är ett stängt API utan `forwardRef`. `Toast.Action` är en `Toast.Close`, och ett klick stänger normalt
                 * toasten direkt; `preventDefault` hindrar det, eftersom toasten ska stå kvar medan åtgärden väntar och stängas av `kor`. `type` tas bort: ramen är ingen knapp.
                 */
                <Toast.Action
                  asChild
                  altText={p.atgard.beskrivning ?? ordet(ORD_OPSTOAST, "atgardBeskrivning", sprak).replace("{etikett}", p.atgard.etikett)}
                  type={undefined}
                  onClick={(e) => e.preventDefault()}
                >
                  <div className={p.kompakt ? "shrink-0" : "mt-2"} data-toast-atgard-ram="">
                    {/* ⛔ EN `OpsButton`, så att knappen är upptagen medan åtgärden väntar (`check-vantar`) och är 44 px hög under md. Toasten stängs när åtgärden är klar, se `kor`. */}
                    <OpsButton variant={p.atgard.utanRam ? "ghost" : "secondary"} size="sm" onClick={() => kor(/** @type {Toastatgard} */ (p.atgard), p.id)}>
                      {p.atgard.etikett}
                    </OpsButton>
                  </div>
                </Toast.Action>
              ) : null}
            </div>
            <Toast.Close
              aria-label={closeLabel}
              /* 44 px på telefon, 32 på skrivbord. Samma golv som banderollens
                 stängknapp, av samma skäl. */
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-accent-faint hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:min-h-8 md:min-w-8"
            >
              <KryssIkon />
            </Toast.Close>
          </Toast.Root>
        ))}
        {/* Botteninset räknar in säker yta OCH bottenradens höjd under md, annars
            hamnar toasten bakom/under bottennavigeringen på en telefon. På
            desktop finns ingen bottenrad, så då räcker den säkra ytan. */}
        {/* ⛔ OVANFÖR EN ÖPPEN PANEL (cllp/lifehub.app#1218): en modal gör resten av sidan otryckbar (`pointer-events: none` på kroppen), så en varning som lades medan dialogen var öppen
            gick inte att stänga, och ett tryck på dess kryss räknades som ett tryck utanför och stängde dialogen. Märket sitter på viewporten, `pointer-events-auto` på varje varning och INTE på viewporten: den är fixed och full bredd, och med auto hade en tom viewport svalt tryck på allt under den. */}
        <Toast.Viewport data-ops-toast-viewport="" {...{ [OVANFOR_PANEL]: "" }} className="[body:has([data-ops-talk])_&]:bottom-auto [body:has([data-ops-talk])_&]:top-(--safe-top) fixed bottom-[calc(var(--bottom-nav-h)+var(--safe-bottom)+var(--spelrad-h,0px)+var(--flytande-skapa-h,0px))] right-0 z-(--z-toast) flex w-full max-w-sm flex-col gap-2 p-4 md:bottom-[calc(var(--safe-bottom)+var(--spelrad-h,0px))]" />
      </Toast.Provider>
    </ToastContext.Provider>
  );
}

/**
 * @returns {{ show: (t: { title: string, description?: string, tone?: "success"|"danger"|"info", atgard?: Toastatgard, kvar?: boolean, kompakt?: boolean, nyckel?: string }) => void }}
 */
export function useOpsToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error(
      "useOpsToast: ingen OpsToastProvider hittades. Lägg den högst upp i appen. Att tyst returnera en tom funktion hade gjort att bekräftelser försvann utan att någon märkte det.",
    );
  }
  return { show: (t) => ctx.show({ tone: "success", ...t }) };
}

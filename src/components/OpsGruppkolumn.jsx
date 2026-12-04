import { useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { cx } from "../lib/cx.js";
import { gruppRutaKlass } from "../lib/radKlass.js";
import { gruppmarkeProps } from "../lib/gruppikoner.js";
import { text } from "../lib/sprak.js";
import { forvalda } from "../lib/ord.js";
import { OpsIdentity } from "./OpsIdentity.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { useSidsvep } from "./useSidsvep.js";

/**
 * Gruppkolumnen: en smal kolumn längs vänsterkanten med gruppernas ikoner, för tummen (cllp/ops-framework#685).
 *
 * ⛔ HÄNDELSEN: CP 2026-12-04 00.10: "Byta grupp är bra som idag. Men... vi skulle också kunna ha ett svep höger eller kunna fälla ut
 * grupplista från väster som en snabbmeny på väster sida som liksom sticker ut lika bred som bredden på gruppikoner. Och om man trycker
 * någon annan stans på skärmen så fälls den tillbaka. Det blir som en snabbmeny för tummen att växla grupper." Och sedan: "Den skall i så
 * fall gå hela vägen från top till botten." Förebilden är Discords kolumn med serverikoner.
 *
 * Vad det blev, punkt för punkt mot ärendet:
 *   - ⛔ FRÅN TOPP TILL BOTTEN, LIKA BRED SOM EN IKON. Kolumnen täcker fönstrets hela höjd (`inset-y-0`, med säker zon inuti) och är
 *     ikonens ruta (40 px, samma `gruppRutaKlass` som remsan i panelen och knappen i huvudet) plus 8 px på var sida: 56 px. Den ligger
 *     OVANPÅ sidan, och sidan flyttar sig inte.
 *   - ⛔ IKONERNA STÅR NERIFRÅN OCH UPP. CP 00.20 godtog förslaget: "de mest använda grupperna står längst ner, inom tummens räckvidd".
 *     Ordningen är samma som arket Byt grupp (`grupper.lista`), första gruppen längst ner. Ramverket har ingen ordning "senast använd": den
 *     ordningen är appens, och appen ger den genom att sortera listan. Ärendet lämnade valet åt prototypen. ⛔ `flex-col-reverse` vänder bara
 *     ritningen: i DOM:en och för skärmläsaren står första gruppen först, som i arket.
 *   - ⛔ ETT TRYCK PÅ EN IKON BYTER GRUPP OCH STÄNGER. Samma `onValj` som arket.
 *   - ⛔ STÄNGS AV ETT TRYCK UTANFÖR ELLER ETT SVEP ÅT VÄNSTER. Trycket utanför är Radix (slöjan), svepet `useSidsvep`.
 *   - ⛔ BARA MED TRE GRUPPER ELLER FLER (`GRUPPKOLUMN_MIN_GRUPPER`). Ärendet: "Med en eller två grupper ger kolumnen inget som arket inte
 *     redan ger." Under taket ritas ingenting, och ingen av vägarna in gör något.
 *   - ⛔ PANELEN ÄR HALVGENOMSKINLIG. CP 2026-12-04 08.40, när kolumnen skulle byggas klart: "om den är lite transparent bakgrund kanske,
 *     alltså själva panelen". Ytan är `bg-surface/80` med `backdrop-blur-md`, så sidan anas bakom ikonerna och kolumnen känns som en snabbmeny
 *     ovanpå, inte som en ny vy. Oskärpan håller ikonerna läsbara mot vad som helst under. ⛔ Den som valt mindre genomskinlighet i telefonen
 *     (`prefers-reduced-transparency`) får en täckande yta.
 *   - ⛔ EN MODAL YTA FÖR SKÄRMLÄSAREN. Radix Dialog: fokus flyttas in (till den aktiva gruppen), Escape stänger, fokus går tillbaka dit det
 *     var. Rubriken "Byt grupp" läses men syns inte: kolumnen har ingen plats för ord, samma skäl som bottenradens runda knapp.
 *
 * ⛔ ALLT DEN GÖR GÅR ATT GÖRA MED VANLIGA TRYCK (CP 00.30: "Långtrycket är en genväg. Allt det öppnar ska också gå att nå med vanliga
 * tryck."). Arket Byt grupp under gruppikonen uppe till vänster står kvar som förut.
 */

/** Så många grupper som krävs innan kolumnen finns. Med färre ger den inget som arket inte redan ger. */
export const GRUPPKOLUMN_MIN_GRUPPER = 3;

/** @type {import("../lib/ord.js").Ordbok} */
export const ORD_OPSGRUPPKOLUMN = {
  rubrik: { sv: "Byt grupp", en: "Switch group" },
  listEtikett: { sv: "Mina grupper", en: "My groups" },
  // Namnet på Menys långtryck, så som skärmläsaren säger det (se `OpsBottomNav`).
  langtryck: { sv: "Snabbval av grupp", en: "Quick group switch" },
};

/**
 * Finns kolumnen för den här listan?
 * @param {ReadonlyArray<unknown> | null | undefined} lista @returns {boolean}
 */
export function gruppkolumnMojlig(lista) {
  return Array.isArray(lista) && lista.length >= GRUPPKOLUMN_MIN_GRUPPER;
}

/**
 * @param {object} props
 * @param {boolean} props.oppen Styrd. Skalet äger läget, eftersom tre vägar öppnar den.
 * @param {(oppen: boolean) => void} props.onOppen
 * @param {ReadonlyArray<import("./OpsGruppanel.jsx").GruppanelGrupp>} props.grupper Samma lista och ordning som arket Byt grupp.
 * @param {string} props.aktiv
 * @param {(id: string) => void} props.onValj
 * @param {string} [props.sprak]
 */
export function OpsGruppkolumn({ oppen, onOppen, grupper, aktiv, onValj, sprak }) {
  const kontext = useOpsSprak();
  const ord = forvalda(ORD_OPSGRUPPKOLUMN, sprak ?? kontext);
  const aktivKnapp = useRef(/** @type {HTMLButtonElement | null} */ (null));
  const forstaKnapp = useRef(/** @type {HTMLButtonElement | null} */ (null));
  /** Det som hade fokus när kolumnen öppnades. Fokus går tillbaka dit när den stängs. */
  const retur = useRef(/** @type {HTMLElement | null} */ (null));
  // ⛔ Svepet åt vänster stänger. Kroken anropas före villkoret nedan (krokarnas regel).
  const svep = useSidsvep({ onNasta: () => onOppen(false) });
  if (!gruppkolumnMojlig(grupper)) return null;
  const lista = /** @type {ReadonlyArray<import("./OpsGruppanel.jsx").GruppanelGrupp>} */ (grupper);
  return (
    <Dialog.Root open={oppen} onOpenChange={onOppen}>
      <Dialog.Portal>
        {/* Slöjan tar trycket utanför: det stänger kolumnen och når inte sidan under. Ljusare än arkens slöja, för sidan ska synas. */}
        <Dialog.Overlay data-gruppkolumn-sloja="" className="fixed inset-0 z-(--z-overlay) bg-scrim/50" />
        <Dialog.Content
          data-gruppkolumn=""
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            // Fokus till gruppen man står i, inte till den första: det är därifrån man byter.
            e.preventDefault();
            retur.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            (aktivKnapp.current ?? forstaKnapp.current)?.focus();
          }}
          onCloseAutoFocus={(e) => {
            // ⛔ Radix lämnar fokus till sin `Dialog.Trigger`, och kolumnen har ingen: tre vägar öppnar den (Meny, svepet, gruppikonen).
            // Utan det här hamnade fokus på <body> efter Escape, mätt i gruppkolumn-685.test.jsx. Det går tillbaka dit det var.
            e.preventDefault();
            if (retur.current && retur.current.isConnected) retur.current.focus();
            retur.current = null;
          }}
          {...svep}
          className="fixed inset-y-0 left-0 z-(--z-modal) flex w-14 flex-col border-r border-line bg-surface/80 pt-(--safe-top) pb-(--safe-bottom) shadow-lg backdrop-blur-md [@media(prefers-reduced-transparency:reduce)]:bg-surface"
        >
          <Dialog.Title className="sr-only">{ord.rubrik}</Dialog.Title>
          <ul aria-label={ord.listEtikett} className="flex min-h-0 flex-1 flex-col-reverse gap-1.5 overflow-y-auto px-2 py-3">
            {lista.map((g, i) => {
              const namn = text(g.namn, sprak);
              const vald = g.id === aktiv;
              return (
                <li key={g.id}>
                  <button
                    type="button"
                    ref={(el) => {
                      if (vald) aktivKnapp.current = el;
                      if (i === 0) forstaKnapp.current = el;
                    }}
                    onClick={() => {
                      onValj(g.id);
                      onOppen(false);
                    }}
                    aria-current={vald ? "true" : undefined}
                    aria-label={namn}
                    title={namn}
                    data-gruppkolumn-ikon=""
                    className={cx(gruppRutaKlass({ vald }), "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent")}
                  >
                    <OpsIdentity name={namn} seed={g.id} imageUrl={g.bild || undefined} {...gruppmarkeProps(g)} size="rail" />
                  </button>
                </li>
              );
            })}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

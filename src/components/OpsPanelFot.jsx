import { cx } from "../lib/cx.js";
import { ordet } from "../lib/ord.js";
import { OpsButton } from "./OpsButton.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { KryssIkon } from "./icons.jsx";

/**
 * Panelens fot och panelens stängknapp: en gång, för `OpsModal`, `OpsSkapaPanel` och appens dialoger (0.329.0, cllp/lifehub.app#1348).
 *
 * ══ ⛔ HÄNDELSEN ═════════════════════════════════════════════════════════
 *
 * CP 2026-12-15: "Kolla igenom alla paneler och se om du kan få det enhetligt, rent och snyggt." Genomgången av 25 paneler: `OpsModal` ritade
 * appens fot som den kom, och appen skrev den på sex sätt (Avbryt som `secondary` i en, `ghost` i nästa, huvudknappen ibland `secondary`,
 * ibland till vänster). `OpsSkapaPanel` hade ett streck ovanför sin knapprad och en Tillbaka i stället för ett kryss. Mönstret (punkt 8 och 9):
 * samma fot, Avbryt och huvudknappen till höger i samma storlek, och samma huvud, titel och stäng.
 *
 * ⛔ AVBRYT RITAS HÄR, INTE AV APPEN. Foten tar `onAvbryt` och ritar knappen själv, tyst med en tunn kant (`kontur`, som i skissen CP godkände), direkt till vänster om
 * huvudknappen. Huvudknappen är appens (`children`, en `OpsButton` med `variant="primary"`, eller `danger` för det som tar bort), eftersom den
 * bär appens väntan och appens ord. En knapp som hör till en annan sak än att spara eller avbryta (Ta bort i en redigering) står i `vanster`,
 * längst till vänster, så att den inte står intill huvudknappen.
 *
 * ⛔ INGET STRECK OVANFÖR. Foten skiljs från innehållet av luften, som resten av panelen.
 *
 * @param {object} props
 * @param {() => void} [props.onAvbryt] Ritar Avbryt. Utelämnad: ingen Avbryt (en fot med bara en knapp, som Klar).
 * @param {string} [props.avbrytEtikett] Förval "Avbryt" eller "Cancel" efter appens språk.
 * @param {boolean} [props.avbrytDisabled]
 * @param {import("react").ReactNode} [props.vanster] En knapp längst till vänster, för en handling som inte är fotens huvudsak.
 * @param {string} [props.status] En rad till vänster om knapparna medan något väntar. Anges propen (också som tom sträng) finns ytan hela tiden
 *   med `role="status"`, så att den som lyssnar har den när texten kommer.
 * @param {import("react").ReactNode} [props.children] Huvudknappen, längst till höger.
 */
export function OpsPanelFot({ onAvbryt, avbrytEtikett, avbrytDisabled = false, vanster, status, children }) {
  const sprak = useOpsSprak();
  return (
    <div data-ops-panel-fot="" className="flex w-full min-w-0 flex-wrap items-center justify-end gap-2">
      {vanster ? <div className="me-auto flex items-center gap-2">{vanster}</div> : null}
      {status !== undefined ? (
        <span role="status" data-skapa-status="" className={cx("min-w-0 text-etikett text-ink-secondary", !vanster && "me-auto")}>
          {status}
        </span>
      ) : null}
      {onAvbryt ? (
        <OpsButton variant="kontur" onClick={onAvbryt} disabled={avbrytDisabled}>
          {avbrytEtikett ?? ordet(ORD, "avbryt", sprak)}
        </OpsButton>
      ) : null}
      {children}
    </div>
  );
}

const ORD = {
  avbryt: { sv: "Avbryt", en: "Cancel" },
  stang: { sv: "Stäng", en: "Close" },
};

/**
 * Stängknappens klasser i panelens huvud: ett kryss i en 44 px träffyta, dämpat tills det pekas på. `OpsModal` lägger dem på Radix `Dialog.Close`
 * och `PanelStang` på en vanlig knapp, så att krysset är samma kryss i båda (intern).
 */
export const STANG_KLASS = cx(
  "inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-muted",
  "transition-colors duration-(--duration-fast) ease-standard",
  "hover:bg-accent-faint hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
);

/** Panelens kryss (intern). @param {{ onClick: () => void, etikett?: string }} props */
export function PanelStang({ onClick, etikett }) {
  const sprak = useOpsSprak();
  return (
    <button type="button" onClick={onClick} aria-label={etikett ?? ordet(ORD, "stang", sprak)} data-panel-stang="" className={STANG_KLASS}>
      <KryssIkon size={20} />
    </button>
  );
}

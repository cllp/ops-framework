import { useId, useState } from "react";
import { cx } from "../lib/cx.js";
import { ChevronNedIkon } from "./icons.jsx";
import { OpsToggleRow } from "./OpsToggleRow.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { forvalda } from "../lib/ord.js";

/**
 * En summa uppdelad i grupper som går att fälla ut och tona ned.
 *
 * ── ⛔ VAD DEN SVARAR PÅ ──────────────────────────────────────────────────
 *
 * "Vad består den här summan av, och vad blir den om jag inte räknar med X?"
 * Det är den fråga varje ops-plattform ställer om kostnader, tid, lagerplats
 * eller vad den nu råkar mäta, och den har två halvor som brukar byggas som två
 * olika komponenter:
 *
 *   - Uppdelningen (vad ingår) blir en tabell eller en lista.
 *   - Urvalet (vad räknas) blir kryssrutor.
 *
 * Här är de samma sak, och det är hela poängen. En rad visar sitt belopp OCH
 * bär sitt urval, så totalen längst upp aldrig kan beskriva något annat än det
 * man ser.
 *
 * ── ⛔ TVÅ KNAPPAR PER RAD, OCH VARFÖR DE INTE ÄR EN ─────────────────────
 *
 * Raden har en chevron som fäller ut posterna och en knapp som tonar ned
 * gruppen. Det hade gått att slå ihop dem, men då betyder samma tryck olika
 * saker på olika sidor i samma app: på en summeringssida tonar ett tryck ned
 * raden, och här hade det öppnat den.
 *
 * ⛔ Gesten ska betyda samma sak överallt, och det vägde tyngre än att spara en
 * kontroll. Därför är radens stora yta samma nedtoningsknapp som i
 * `OpsToggleRow`, och utfällningen sitter i en egen liten knapp med eget namn.
 * De kan inte nästlas: en `<button>` i en `<button>` är ogiltig HTML och
 * webbläsaren river isär den, så de är syskon.
 *
 * ── ⛔ TOTALEN ÄR APPENS, INTE KOMPONENTENS ──────────────────────────────
 *
 * Komponenten summerar ingenting. Den tar emot `total` färdigräknad, eftersom
 * bara appen vet vad som får räknas ihop: okända belopp, intervall, poster i
 * annan valuta. Räknade den själv skulle den behöva gissa, och en gissning som
 * står bredvid mätta tal är det dyraste felet en sådan här lista kan göra.
 */

/**
 * @typedef {object} BreakdownPost
 * @property {string} id
 * @property {import("react").ReactNode} label
 * @property {import("react").ReactNode} [value]
 * @property {import("react").ReactNode} [hint] Andra raden: när, hur ofta, varifrån.
 */

/**
 * @typedef {object} BreakdownGrupp
 * @property {string} id
 * @property {import("react").ReactNode} label
 * @property {import("react").ReactNode} [value]
 * @property {number} [count] Antal poster, visas vid etiketten.
 * @property {boolean} on Räknas med i totalen.
 * @property {BreakdownPost[]} [entries]
 * @property {import("react").ReactNode} [note] Står under gruppen även när den är hopfälld.
 */

/** Förvalen på båda språken (cllp/lifehub.app#1769). Appens egen text vinner alltid. */
const ORD_OPSBREAKDOWN = {
  offLabel: { sv: "räknas inte", en: "not counted" },
  expandLabel: { sv: "Visa poster i", en: "Show entries in" },
};

/**
 * @param {object} props
 * @param {BreakdownGrupp[]} props.groups
 * @param {(id: string, on: boolean) => void} props.onToggle
 * @param {{ label: import("react").ReactNode, value: import("react").ReactNode, hint?: import("react").ReactNode }} props.total
 * @param {import("react").ReactNode} [props.empty] Visas när `groups` är tom.
 * @param {string} [props.offLabel] Vad nedtonat betyder, för skärmläsare.
 * @param {string} [props.expandLabel] Verb för utfällningsknappens namn, följt av gruppens etikett.
 */
export function OpsBreakdown({ groups, onToggle, total, empty, offLabel: offLabelVal, expandLabel: expandLabelVal }) {
  const o = forvalda(ORD_OPSBREAKDOWN, useOpsSprak());
  const offLabel = offLabelVal === undefined ? o.offLabel : offLabelVal;
  const expandLabel = expandLabelVal === undefined ? o.expandLabel : expandLabelVal;
  const [open, setOpen] = useState(/** @type {string[]} */ ([]));
  const idBas = useId();

  if (!groups || groups.length === 0) {
    return empty ?? null;
  }

  /** @param {string} id */
  const vaxlaOppen = (id) => setOpen((f) => (f.indexOf(id) >= 0 ? f.filter((x) => x !== id) : [...f, id]));

  return (
    <div className="flex flex-col">
      {/* ⛔ Totalen står ÖVER uppdelningen, inte under. Läser man uppifrån vill
          man veta svaret först och sedan varifrån det kommer. En summa i foten
          tvingar en att läsa hela listan för att få veta vad den blev. */}
      <div className="flex items-baseline justify-between gap-3 pb-3">
        <span className="text-etikett font-medium text-ink-secondary">{total.label}</span>
        <span className="text-titel tabular-nums text-ink">{total.value}</span>
      </div>
      {total.hint ? <p className="mt-1 mb-0 text-etikett text-ink-muted">{total.hint}</p> : null}

      <ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0">
        {groups.map((g) => {
          const oppen = open.indexOf(g.id) >= 0;
          const panelId = `${idBas}-${g.id}`;
          const harPoster = Boolean(g.entries && g.entries.length);

          return (
            <li key={g.id}>
              {/* ⛔ Chevron HÖGER — samma sida som OpsDisclosure/OpsEventList (CP). */}
              <div className="flex items-stretch gap-1">
                {/* Chevronen står UTANFÖR OpsToggleRow. En button-in-button är ogiltig HTML. */}
                <div className="min-w-0 flex-1">
                  <OpsToggleRow
                    label={
                      <>
                        {g.label}
                        {typeof g.count === "number" ? <span className="ml-2 text-etikett tabular-nums text-ink-muted">{g.count}</span> : null}
                      </>
                    }
                    value={g.value}
                    on={g.on}
                    onChange={(pa) => onToggle(g.id, pa)}
                    offLabel={offLabel}
                  />
                </div>
                {harPoster ? (
                  <button
                    type="button"
                    onClick={() => vaxlaOppen(g.id)}
                    aria-expanded={oppen}
                    aria-controls={panelId}
                    className={cx(
                      "flex min-h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-muted",
                      "transition-colors duration-(--duration-fast) ease-standard hover:bg-accent-faint hover:text-ink",
                      "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
                    )}
                  >
                    <span className="sr-only">
                      {expandLabel} {typeof g.label === "string" ? g.label : ""}
                    </span>
                    <span aria-hidden="true" className={cx("transition-transform duration-(--duration-fast)", oppen && "rotate-180")}>
                      <ChevronNedIkon size={16} />
                    </span>
                  </button>
                ) : (
                  <span aria-hidden="true" className="w-11 shrink-0" />
                )}
              </div>

              {g.note ? <p className="mt-1 mb-0 text-etikett text-ink-muted">{g.note}</p> : null}

              {harPoster ? (
                <div id={panelId} hidden={!oppen}>
                  <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0">
                    {(g.entries ?? []).map((p) => (
                      <li key={p.id} className="flex items-baseline justify-between gap-3">
                        <span className="min-w-0 text-etikett text-ink-secondary">
                          {p.label}
                          {p.hint ? <span className="block text-etikett text-ink-muted">{p.hint}</span> : null}
                        </span>
                        {p.value === undefined || p.value === null ? null : (
                          <span className="shrink-0 text-etikett tabular-nums text-ink-secondary">{p.value}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

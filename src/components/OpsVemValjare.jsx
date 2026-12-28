import { useState } from "react";
import { ORD_AGENTPAUS } from "../lib/agentutseende.js";
import { FASTA_ORD, forvalda } from "../lib/ord.js";
import { ORD_OPSGASTMOTTAGARE } from "./OpsGastMottagare.jsx";
import { IKON_FOR } from "./ikonlexikon.js";
import { OpsButton } from "./OpsButton.jsx";
import { OpsIdentity } from "./OpsIdentity.jsx";
import { OpsModal } from "./OpsModal.jsx";
import { VemLista } from "./OpsMottagare.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";

const ORD_VEMVALJARE = {
  vem: { sv: "Vem", en: "Who" },
  valj: { sv: "Välj vem", en: "Choose who" },
  tomText: { sv: "Det finns ingen att välja.", en: "There is nobody to choose." },
};

/**
 * @typedef {object} Valbar En som går att välja. Listan över valbara är appens: ramverket vet inte vem som får vad.
 * @property {string} id
 * @property {string} namn
 * @property {string} [under] Raden under namnet: varför hen inte kan, pausen, vad hen håller på med.
 * @property {string} [bild]
 * @property {boolean} [agent] Fyrkantigt märke med antenn. Annars en rund människa.
 * @property {import("../lib/agentutseende.js").Agentutseende | null} [utseende]
 * @property {boolean} [pausad]
 * @property {boolean} [gast] Märket Gäst.
 * @property {boolean} [disabled]
 */

/**
 * Väljaren för vem: människor och agenter med ansikten (cllp/lifehub.app#1840). Samma rader som `OpsMottagare`, i två storlekar:
 *
 *   - `form="rad"` (förval): en rad som ser ut som ett fält, med ansiktet, namnet och en nedåtpil. Ett tryck öppnar bladet.
 *   - `form="ark"`: bara bladet, styrt av `open` och `onOpenChange`. För den som har en egen knapp, till exempel ett ansikte på ett kort.
 *
 * ⛔ ETT VAL STÄNGER BLADET. Med `flera` ligger det kvar tills Klar, och ordningen man valde i syns som en siffra.
 * ⛔ Komponenten sparar ingenting. `onChange` får det nya värdet när det väljs; vad som händer sedan är appens.
 *
 * @param {object} props
 * @param {ReadonlyArray<Valbar>} props.val
 * @param {string | readonly string[]} props.value Vald `id` ("" för ingen), eller med `flera` de valda i ordning.
 * @param {(v: any) => void} props.onChange
 * @param {boolean} [props.flera]
 * @param {"rad" | "ark"} [props.form]
 * @param {boolean} [props.open] Bara `form="ark"`.
 * @param {(o: boolean) => void} [props.onOpenChange] Bara `form="ark"`.
 * @param {string} [props.title] Bladets rubrik och radens skärmläsarnamn. Förval "Välj vem".
 * @param {string} [props.description]
 * @param {string} [props.ingenNamn] Ger en sista rad utan någon, värdet "" (till exempel "Ingen ansvarig"). Inte med `flera`.
 * @param {string} [props.tomText]
 * @param {import("react").ReactNode} [props.children] Under listan i bladet.
 */
export function OpsVemValjare({ val, value, onChange, flera = false, form = "rad", open, onOpenChange, title, description, ingenNamn, tomText, children }) {
  const sprak = useOpsSprak();
  const o = forvalda(ORD_VEMVALJARE, sprak);
  const [egetOppen, setEgetOppen] = useState(false);
  const oppen = form === "ark" ? open === true : egetOppen;
  const satt = (/** @type {boolean} */ nytt) => (form === "ark" ? onOpenChange?.(nytt) : setEgetOppen(nytt));
  const rubrik = title ?? o.valj;
  const valda = /** @type {readonly string[]} */ (Array.isArray(value) ? value : value ? [value] : []);

  const ansikte = (/** @type {Valbar} */ v) => (
    <OpsIdentity name={v.namn} seed={v.id} imageUrl={v.bild || undefined} size="sm" rund={!v.agent} agent={v.agent === true} utseende={v.utseende} pausad={v.pausad === true} />
  );
  /** @type {import("./OpsMottagare.jsx").VemRad[]} */
  const rader = val.map((v) => ({ nyckel: v.id, namn: v.namn, undertext: v.under, pausad: v.pausad, gast: v.gast, disabled: v.disabled, ikon: ansikte(v) }));
  if (ingenNamn && !flera) rader.push({ nyckel: "", namn: ingenNamn, ikon: <span className="block size-6 rounded-full border border-dashed border-line-strong" /> });

  const valj = (/** @type {import("./OpsMottagare.jsx").VemRad} */ r) => {
    if (!flera) {
      onChange(r.nyckel);
      satt(false);
      return;
    }
    onChange(valda.includes(r.nyckel) ? valda.filter((x) => x !== r.nyckel) : [...valda, r.nyckel]);
  };

  const valdaRader = val.filter((v) => valda.includes(v.id)).sort((a, b) => valda.indexOf(a.id) - valda.indexOf(b.id));
  const radText = valdaRader.length > 0 ? valdaRader.map((v) => v.namn).join(", ") : (ingenNamn ?? o.valj);

  return (
    <>
      {form === "rad" ? (
        <button
          type="button"
          data-vem-rad=""
          aria-haspopup="dialog"
          aria-label={`${title ?? o.vem}: ${radText}`}
          onClick={() => satt(true)}
          className="flex min-h-11 w-full min-w-0 cursor-pointer items-center gap-2 rounded-base border border-line bg-surface px-3 py-1.5 text-left text-brod text-ink md:text-etikett hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {valdaRader[0] ? (
            <span aria-hidden="true" className="flex shrink-0">
              {ansikte(valdaRader[0])}
            </span>
          ) : null}
          <span className="min-w-0 flex-1 truncate">{radText}</span>
          <IKON_FOR.fallUt size={16} aria-hidden="true" className="shrink-0 text-ink-muted" />
        </button>
      ) : null}
      {oppen ? (
        <OpsModal
          open
          onOpenChange={satt}
          size="sm"
          title={rubrik}
          description={description}
          footer={
            flera ? (
              <OpsButton variant="primary" fullWidth onClick={() => satt(false)}>
                {forvalda(FASTA_ORD, sprak).klar}
              </OpsButton>
            ) : undefined
          }
        >
          <div className="flex flex-col gap-4">
            {rader.length > 0 ? (
              <VemLista rader={rader} vald={flera ? valda : Array.isArray(value) ? (value[0] ?? "") : value} onValj={valj} flera={flera} ariaLabel={rubrik} gastText={forvalda(ORD_OPSGASTMOTTAGARE, sprak).gast} pausOrd={forvalda(ORD_AGENTPAUS, sprak)} />
            ) : (
              <p className="m-0 text-etikett text-ink-secondary">{tomText ?? o.tomText}</p>
            )}
            {children}
          </div>
        </OpsModal>
      ) : null}
    </>
  );
}

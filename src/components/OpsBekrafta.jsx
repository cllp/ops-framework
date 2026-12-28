import { useEffect, useRef, useState } from "react";

import { FASTA_ORD, ordet } from "../lib/ord.js";
import { OpsBanner } from "./OpsBanner.jsx";
import { OpsButton } from "./OpsButton.jsx";
import { OpsModal } from "./OpsModal.jsx";
import { OpsPanelFot } from "./OpsPanelFot.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";

/**
 * Frågan före det som tar bort, arkiverar eller inte går att ångra: rubrik, vad som händer, en lista om något ska räknas upp, Avbryt och en knapp.
 *
 * ══ ⛔ HÄNDELSEN (cllp/lifehub.app#1840) ═══════════════════════════════════
 *
 * Samma fråga var byggd för hand på minst åtta ställen: felet som ruta i en och röd text i en annan, Avbryt i tre utseenden, och bara vissa
 * spärrade ett andra tryck. Den här bygger på `OpsModal`, `OpsPanelFot` och `OpsBanner`, så att den ser ut som de övriga.
 *
 * ⛔ VÄNTAN OCH FELET BOR HÄR. `onConfirm` får returnera ett löfte: knappen visar `busyLabel`, Avbryt, krysset och Escape gör ingenting
 * under tiden, och ett andra tryck gör ingenting. Ett kast eller ett avslag står i en `OpsBanner` och dialogen är kvar. Allt annat stänger den
 * (`onOpenChange(false)`), utom svaret `false`: då stänger appen själv, eller inte.
 *
 * ⛔ APPEN SKRIVER MENINGEN, OCH DEN SÄGER VAD SOM HÄNDER ("Det går inte att ångra", "Filerna ligger kvar i Biblioteket").
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {(open: boolean) => void} props.onOpenChange
 * @param {string} props.title Frågan: "Ta bort kartan?".
 * @param {string} [props.text] Vad som händer, i en mening. Läses upp med rubriken.
 * @param {ReadonlyArray<import("react").ReactNode>} [props.items] Det som påverkas, en rad var.
 * @param {string} [props.confirmLabel] Förval "Ta bort" (`FASTA_ORD`).
 * @param {boolean} [props.danger] Röd knapp. Förval ja; `false` för det som går att ta tillbaka.
 * @param {string} [props.busyLabel] "Tar bort…".
 * @param {() => unknown} props.onConfirm
 * @param {string} [props.error] Ett fel appen själv fångat. Visas som det egna.
 * @param {Record<string, string>} [props.errorProps] Attribut runt felet, för appens prov.
 * @param {string} [props.cancelLabel]
 * @param {string} [props.closeLabel]
 * @param {() => void} [props.aterFokus] Se `OpsModal`.
 * @param {import("react").ReactNode} [props.children] Mer innehåll, när en mening och en lista inte räcker.
 */
export function OpsBekrafta({ open, onOpenChange, title, text, items, confirmLabel, danger = true, busyLabel, onConfirm, error = "", errorProps, cancelLabel, closeLabel, aterFokus, children }) {
  const sprak = useOpsSprak();
  const [pagar, setPagar] = useState(false);
  const [egetFel, setEgetFel] = useState("");
  // ⛔ SPÄRREN SITTER I EN `ref`: två tryck i samma tick ser båda ett tillstånd som inte ritats om.
  const spar = useRef(false);
  const monterad = useRef(true);
  useEffect(() => {
    monterad.current = true;
    return () => {
      monterad.current = false;
    };
  }, []);
  useEffect(() => {
    if (!open) setEgetFel("");
  }, [open]);

  const stang = () => {
    if (!spar.current) onOpenChange(false);
  };

  /** @param {unknown} e */
  const visaFel = (e) => {
    if (monterad.current) setEgetFel(e instanceof Error && e.message ? e.message : String(e));
  };

  const bekrafta = () => {
    if (spar.current) return;
    setEgetFel("");
    let svar;
    try {
      svar = onConfirm();
    } catch (e) {
      visaFel(e);
      return;
    }
    if (!svar || typeof (/** @type {any} */ (svar).then) !== "function") {
      if (svar !== false) onOpenChange(false);
      return;
    }
    spar.current = true;
    setPagar(true);
    const klart = () => {
      spar.current = false;
      if (monterad.current) setPagar(false);
    };
    /** @type {Promise<unknown>} */ (svar).then(
      (v) => {
        klart();
        if (v !== false && monterad.current) onOpenChange(false);
      },
      (e) => {
        klart();
        visaFel(e);
      },
    );
  };

  const fel = error || egetFel;
  return (
    <OpsModal
      open={open}
      onOpenChange={(oppen) => {
        if (!oppen) stang();
      }}
      title={title}
      description={text}
      size="sm"
      closeLabel={closeLabel}
      aterFokus={aterFokus}
      footer={
        <OpsPanelFot onAvbryt={stang} avbrytEtikett={cancelLabel} avbrytDisabled={pagar}>
          <OpsButton variant={danger ? "danger" : "primary"} busy={pagar} busyLabel={busyLabel} onClick={bekrafta}>
            {confirmLabel ?? ordet(FASTA_ORD, "taBort", sprak)}
          </OpsButton>
        </OpsPanelFot>
      }
    >
      {items?.length || children || fel ? (
        <div className="flex min-w-0 flex-col gap-3">
          {items?.length ? (
            <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-etikett text-ink-secondary wrap-anywhere">
              {items.map((rad, i) => (
                <li key={i}>{rad}</li>
              ))}
            </ul>
          ) : null}
          {children}
          {fel ? (
            <div {...errorProps}>
              <OpsBanner tone="danger" title={fel} />
            </div>
          ) : null}
        </div>
      ) : null}
    </OpsModal>
  );
}

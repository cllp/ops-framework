import { useRef } from "react";

import { OpsButton } from "./OpsButton.jsx";

/**
 * En `OpsButton` som öppnar filväljaren (cllp/lifehub.app#1840). Intern: `OpsBildfalt`, profilbilden och bilden i en anteckning ritar den.
 *
 * ⛔ Det råa fältet är dolt, för webbläsarens "Välj fil, ingen fil vald" går inte att forma. Värdet nollas efter varje val, så att samma fil går att välja igen efter ett fel.
 *
 * @param {object} props
 * @param {string} props.etikett Fältets namn, samma ord som på knappen.
 * @param {string} props.accept
 * @param {(filer: File[]) => void} props.onFiler Anropas aldrig med en tom lista.
 * @param {boolean} [props.flera]
 * @param {boolean} [props.busy]
 * @param {string} [props.busyLabel]
 * @param {boolean} [props.disabled]
 * @param {"sm" | "md"} [props.size]
 * @param {import("react").ReactNode} [props.children] Knappens innehåll när det är mer än etiketten.
 */
export function Filknapp({ etikett, accept, onFiler, flera = false, busy = false, busyLabel, disabled = false, size = "md", children }) {
  const falt = useRef(/** @type {HTMLInputElement | null} */ (null));
  return (
    <>
      <OpsButton size={size} busy={busy} busyLabel={busyLabel} disabled={disabled} onClick={() => falt.current?.click()}>
        {children ?? etikett}
      </OpsButton>
      <input
        ref={falt}
        type="file"
        accept={accept}
        multiple={flera}
        aria-label={etikett}
        className="hidden"
        onChange={(e) => {
          const filer = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (filer.length > 0) onFiler(filer);
        }}
      />
    </>
  );
}

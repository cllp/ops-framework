import { useLayoutEffect } from "react";
import { cx } from "../lib/cx.js";
import { KryssIkon, PlusIkon } from "./icons.jsx";
import { flytandeSkapaSyns, useDialogOppen } from "../lib/flytandeSkapa.js";
import { useTangentbordUppe } from "../lib/tangentbord.js";

/**
 * Den flytande Skapa-knappen (0.176.0, cllp/lifehub.app#582). Internt för `OpsAppShell`, inte i det publika API:et: appen slår på den
 * med skalets `flytandeSkapa`. Beslutet om den ritas bor i `src/lib/flytandeSkapa.js` (läs filhuvudet där för händelsen).
 *
 * ⛔ DEN TAR SIN PLATS (regel 3 i CP:s beslut). Medan knappen syns står `--flytande-skapa-h` på <html> och `OpsAppShell`s `main` lägger
 * den ovanpå sin `padding-bottom`, så sista raden går att rulla fram ovanför knappen. Går knappen undan tas måttet bort med den.
 * Samma mönster som `--spelrad-h` (`OpsSpelare`). Måttet är storlek plus luft ur `tokens.css`, inte en mätning: knappen har fast storlek.
 *
 * ⛔ INGEN GÖM-VID-RULLNING. Den försvinner inte när man rullar och kommer inte tillbaka när man slutar: en knapp som rör sig är en
 * knapp man missar med tummen, och den som hade den i handen för en sekund sedan hittar den inte (CP:s beslut 2026-11-02).
 *
 * ⛔ Knappen ligger ovanför spelraden (`--spelrad-h`) och bottenraden (`--bottom-nav-h`, 0 medan tangentbordet är uppe), under dialoger
 * (`--z-chrome` mot `--z-overlay`). Från 768 px finns den inte (`md:hidden`): där har huvudet ett plus.
 *
 * ⛔ ALDRIG PÅ DATOR, OCKSÅ I FLYTANDE LÄGE (cllp/lifehub.app#1343, CP 2026-12-15: "Ibland är +:et i huvudmenyn, och ibland längst ner"). Propen
 * `dator` (#1313) ritade knappen nere till höger från 768 px på de vyer som har den, och skalet gömde då huvudets plus. Plusset bytte alltså plats
 * mellan sidorna. Från 768 px står plusset alltid i toppkapseln, och den här knappen är telefonens.
 *
 * @param {{ mojlig: boolean, panelOppen: boolean, talkLage: string, onOppna: () => void, label: string, oppen?: boolean, stangEtikett?: string }} props
 *   `mojlig`: appen har slagit på knappen för vyn och skalet har en lista att öppna. `onOppna` är SAMMA funktion som mikrofonens långtryck.
 *   `oppen`: snabbmenyn är uppe. Knappen blir ett kryss och ligger över dimningen, så ett nytt tryck stänger. `stangEtikett` är då knappens namn, på användarens språk
 *   ur skalet (`closeLabel`). Inget svenskt förval här (`check-sprak`): utan den heter knappen `label` som förut.
 */
export function OpsFlytandeSkapa({ mojlig, panelOppen, talkLage, onOppna, label, oppen = false, stangEtikett }) {
  const tangentbordUppe = useTangentbordUppe();
  const dialogOppen = useDialogOppen(mojlig);
  const syns = flytandeSkapaSyns({ pa: mojlig, tangentbordUppe, panelOppen, dialogOppen, talkLage });

  useLayoutEffect(() => {
    if (!syns || typeof document === "undefined") return undefined;
    const rot = document.documentElement;
    rot.style.setProperty("--flytande-skapa-h", "var(--flytande-skapa-reserv)");
    return () => {
      rot.style.removeProperty("--flytande-skapa-h");
    };
  }, [syns]);

  if (!syns) return null;
  return (
    <button
      type="button"
      data-ops-flytande-skapa=""
      data-ops-skapa-knapp=""
      aria-label={oppen && stangEtikett ? stangEtikett : label}
      aria-expanded={oppen}
      aria-haspopup="dialog"
      onClick={onOppna}
      className={cx(
        "fixed inline-flex size-(--flytande-skapa-storlek) cursor-pointer items-center justify-center rounded-full",
        !dator && "md:hidden",
        dator && "md:bottom-[calc(var(--safe-bottom)+var(--spelrad-h,0px)+var(--flytande-skapa-dator-lyft))]",
        oppen ? "z-(--z-dropdown)" : "z-(--z-chrome)",
        "right-[calc(var(--flytande-skapa-luft)+var(--safe-right))]",
        dator && "md:right-[calc(var(--flytande-skapa-luft)+var(--safe-right)+var(--flytande-skapa-dator-sidled))]",
        "bottom-[calc(var(--bottom-nav-h)+var(--safe-bottom)+var(--spelrad-h,0px)+var(--flytande-skapa-luft))]",
        // ⛔ GLAS I ACCENTENS FÄRG (cllp/lifehub.app#1351), samma uttryck som bottenradens kapslar och mikrofonen: `.ops-glas-accent` bär färgen,
        // oskärpan, den ljusa kanten, skuggan och hover. Ingen `bg-accent` eller `shadow-lg` bredvid, de hade vunnit över klassen.
        "ops-glas-accent text-accent-contrast",
        "transition-colors duration-(--duration-fast) ease-standard",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
      )}
    >
      {oppen ? <KryssIkon size={26} /> : <PlusIkon size={26} />}
    </button>
  );
}

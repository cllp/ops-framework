import { useCallback, useState } from "react";
import { rapporteraFel } from "../lib/felrapport.js";
import { webblasarlagring } from "../lib/useKalenderSynlighet.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { forvalda } from "../lib/ord.js";
import { OpsSwitch } from "./OpsToggle.jsx";

/** Nyckeln veckonumrens val sparas under, per enhet. */
export const VECKONUMMER_NYCKEL = "ops-kalender-veckonummer";

/**
 * Valet Veckonummer, på eller av, sparat per enhet. EN läsning och EN skrivning, för knappen i kalenderns verktygsrad och för reglaget i appens inställningar.
 *
 * @param {{ getItem: (n: string) => string | null, setItem: (n: string, v: string) => void } | undefined} lagringen
 * @returns {[boolean, () => void]}
 */
export function useVeckonummer(lagringen) {
  const [veckonummer, setVeckonummer] = useState(() => {
    try {
      return lagringen ? lagringen.getItem(VECKONUMMER_NYCKEL) === "1" : false;
    } catch (fel) {
      // ⛔ INTE TYST (punkt 5): privat läge kastar, och valet fungerar då bara i den här visningen. Det loggas.
      rapporteraFel(fel, { yta: "OpsCalendar", steg: "läsa veckonummer" });
      return false;
    }
  });
  const vaxla = useCallback(() => {
    setVeckonummer((f) => {
      const n = !f;
      try {
        lagringen?.setItem(VECKONUMMER_NYCKEL, n ? "1" : "0");
      } catch (fel) {
        rapporteraFel(fel, { yta: "OpsCalendar", steg: "spara veckonummer" });
      }
      return n;
    });
  }, [lagringen]);
  return [veckonummer, vaxla];
}

/** @satisfies {import("../lib/ord.js").Ordbok} */
export const ORD_VECKONUMMERVAL = {
  etikett: { sv: "Veckonummer", en: "Week numbers" },
  hjalp: { sv: "Gäller den här enheten.", en: "Applies to this device." },
};

/**
 * Reglaget Veckonummer för sidan bakom kalenderns kugghjul (cllp/lifehub.app#1856). Med `kompaktRad` har kalenderns rad på telefon ingen sådan knapp, och valet ställs in här en gång.
 * Samma val som knappen i raden: kalendern läser det när den visas.
 *
 * @param {object} props
 * @param {string} [props.sprak]
 * @param {{ getItem: (n: string) => string | null, setItem: (n: string, v: string) => void }} [props.lagring] Som `OpsCalendar` `lagring`. Förval: webbläsarens.
 */
export function OpsVeckonummerVal({ sprak: sprakProp, lagring }) {
  const kontext = useOpsSprak();
  const o = forvalda(ORD_VECKONUMMERVAL, sprakProp ?? kontext);
  const [pa, vaxla] = useVeckonummer(lagring || webblasarlagring());
  return <OpsSwitch placering="rad" label={o.etikett} hint={o.hjalp} checked={pa} onChange={vaxla} />;
}

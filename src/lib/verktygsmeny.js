/**
 * Vad en verktygsruta erbjuder vid ett långtryck (lifehub.app#1340): Öppna, Inställningar, Visa i huvudmenyn och Flytta, bara de val appen kan
 * utföra. Samma poster i verktygsarket och på sidan Verktyg, beslutade här en gång.
 */
import { HUVUDMENY_MAX, ORD_HUVUDMENY_FULL, sattHuvudmeny } from "./modulinstallningar.js";
import { ordet } from "./ord.js";

/** @type {import("./ord.js").Ordbok} */
export const ORD_VERKTYGSMENY = {
  oppna: { sv: "Öppna", en: "Open" },
  installningar: { sv: "Inställningar", en: "Settings" },
  visa: { sv: "Visa i huvudmenyn", en: "Show in the main menu" },
  taBort: { sv: "Ta bort från huvudmenyn", en: "Remove from the main menu" },
  flytta: { sv: "Flytta", en: "Move" },
};

/**
 * @param {object} val
 * @param {() => void} val.oppna
 * @param {(() => void) | null} [val.installningar] Bara ett verktyg i gruppens modullista har inställningar.
 * @param {{ lista: ReadonlyArray<string> | null | undefined, modulId: string, onSpara: (huvudmeny: string[]) => void | Promise<unknown>, max?: number } | null} [val.huvudmeny] Bara för den som får ändra huvudmenyn. `max`: raden rymmer ett annat antal än gruppens (personens egna verktyg).
 * @param {(() => void) | null} [val.flytta] Öppnar det ställe där ordningen ändras.
 * @param {string} val.sprak
 * @returns {import("../components/OpsAtgardsblad.jsx").Atgard[]}
 */
export function verktygsmenyPoster({ oppna, installningar, huvudmeny, flytta, sprak }) {
  const t = (/** @type {keyof typeof ORD_VERKTYGSMENY} */ k) => ordet(ORD_VERKTYGSMENY, k, sprak);
  /** @type {import("../components/OpsAtgardsblad.jsx").Atgard[]} */
  const p = [{ id: "oppna", etikett: t("oppna"), onValj: oppna }];
  if (installningar) p.push({ id: "installningar", etikett: t("installningar"), onValj: installningar });
  if (huvudmeny) {
    const lista = Array.isArray(huvudmeny.lista) ? huvudmeny.lista : [];
    const finns = lista.includes(huvudmeny.modulId);
    const max = huvudmeny.max ?? HUVUDMENY_MAX;
    const full = !finns && lista.length >= max;
    p.push({
      id: "huvudmeny",
      etikett: finns ? t("taBort") : t("visa"),
      ...(full ? { avstangd: true, forklaring: ordet(ORD_HUVUDMENY_FULL, "full", sprak).replace("{antal}", String(max)) } : {}),
      // `avstangd` gör att posten inte väljs, så `sattHuvudmeny` anropas aldrig när raden är full.
      onValj: () => void huvudmeny.onSpara(sattHuvudmeny(lista, huvudmeny.modulId, !finns, max)),
    });
  }
  if (flytta) p.push({ id: "flytta", etikett: t("flytta"), onValj: flytta });
  return p;
}

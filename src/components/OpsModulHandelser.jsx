import { useKallor } from "../data/useKallor.jsx";
import { OpsEventList } from "./OpsEventList.jsx";
import { OpsBanner } from "./OpsBanner.jsx";
import { OpsVantar } from "./OpsVantar.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { forvalda } from "../lib/ord.js";

/**
 * Händelseytan, fylld ur modulernas källor.
 *
 * ⛔ DEN HÄR KOMPONENTEN FINNS FÖR ATT `OpsEventList` INTE SKA HÄMTA. Listan är
 * presentation och tar emot `events`, och det ska den fortsätta göra: en
 * primitiv som hämtar går inte att använda med data appen redan har.
 * Kopplingen till registret bor här i stället, i en komponent vars enda jobb är
 * just den kopplingen.
 *
 * ⛔ TRE TOMHETER, TRE TEXTER. "Ingen modul fyller ytan" är ett annat besked än
 * "modulerna hade inget", och båda är andra besked än "vi hämtar". Slås de ihop
 * står det "allt är gjort" medan sanningen är att ingenting frågades.
 */

/** Förvalen på båda språken (cllp/lifehub.app#1769). Appens egen text vinner alltid. */
const ORD_OPSMODULHANDELSER = {
  felRubrik: { sv: "Händelserna kunde inte hämtas", en: "The events could not be loaded" },
  tomText: { sv: "Inget inplanerat.", en: "Nothing scheduled." },
  utanModulText: { sv: "Inget verktyg lämnar händelser till den här gruppen.", en: "No tool provides events for this group." },
  ariaLabel: { sv: "Händelser", en: "Events" },
  laddarText: { sv: "Hämtar händelser", en: "Loading events" },
};

/**
 * @param {object} props
 * @param {ReturnType<typeof import("../lib/kallor.js").skapaKallregister> | null} props.register
 * @param {{ groupId: string }} props.fraga ⛔ Bär gruppen. En yta frågar alltid för EN grupp.
 * @param {import("react").ReactNode} [props.tomText] När modulerna svarade utan rader.
 * @param {import("react").ReactNode} [props.utanModulText] När ingen modul alls fyller ytan.
 * @param {string} [props.ariaLabel]
 * @param {string} [props.laddarText]
 */
export function OpsModulHandelser({
  register,
  fraga,
  tomText: tomTextVal,
  utanModulText: utanModulTextVal,
  ariaLabel: ariaLabelVal,
  laddarText: laddarTextVal,
}) {
  const o = forvalda(ORD_OPSMODULHANDELSER, useOpsSprak());
  const tomText = tomTextVal === undefined ? o.tomText : tomTextVal;
  const utanModulText = utanModulTextVal === undefined ? o.utanModulText : utanModulTextVal;
  const ariaLabel = ariaLabelVal === undefined ? o.ariaLabel : ariaLabelVal;
  const laddarText = laddarTextVal === undefined ? o.laddarText : laddarTextVal;
  const { rader, laddar, fel, tomt, fyller } = useKallor(register, "handelser", fraga);

  if (fel) {
    /*
     * ⛔ FELET RITAS, DET GÖMS INTE BAKOM EN TOM LISTA. En modul med ett trasigt
     * kontrakt ska synas som trasig, annars letar man i datan efter rader som
     * aldrig lämnade koden. Samma skäl som KatalogLarm i appen.
     */
    return <OpsBanner tone="danger" title={o.felRubrik}>{fel.message}</OpsBanner>;
  }
  if (laddar) return <OpsVantar text={laddarText} />;

  return <OpsEventList events={/** @type {any} */ (rader)} ariaLabel={ariaLabel} empty={tomt && fyller.length === 0 ? utanModulText : tomText} />;
}

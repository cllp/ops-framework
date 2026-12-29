import { useEffect, useState } from "react";
import { AGENTSTATUS_MAX_ALDER } from "../lib/samtal.js";
import { agentVakenLage } from "../lib/agentvaken.js";
import { cx } from "../lib/cx.js";
import { forvalda } from "../lib/ord.js";
import { useOpsSprak } from "./OpsSprak.jsx";

/**
 * Orden för vakenpunkten, på båda språken. Appens `texter` vinner.
 * @type {import("../lib/ord.js").Ordbok}
 */
export const ORD_OPSAGENTVAKEN = {
  arbetar: { sv: "arbetar", en: "working" },
  vackt: { sv: "väckt", en: "waking" },
  tanker: { sv: "Agenten tänker", en: "The agent is thinking" },
  skriver: { sv: "Agenten skriver", en: "The agent is writing" },
  vaknar: { sv: "Agenten vaknar", en: "The agent is waking up" },
  framme: { sv: "Agenten har fått meddelandet", en: "The agent has received the message" },
  vantar: { sv: "har fått meddelandet", en: "has received the message" },
};

/**
 * Agentens vakenpunkt och live statusrad (cllp/lifehub.app#1543 skiva a).
 *
 * Samma lilla komponent i @listan, medlemslistan och samtalets rubrik. Punkten är mätt ur statusdokumentet, samma källa som
 * raden i chatten. Grön punkt när agenten arbetar. Svagare punkt när den är väckt men ännu inte satt status. Ingen punkt i vila.
 *
 * ⛔ IDENTITET BÄRS INTE AV PRICKEN. Namnet står kvar. Pricken är läget, och skärmläsaren får ordet.
 *
 * @param {object} props
 * @param {string} [props.namn] Agentens namn. Ritas när `visaNamn` är sant.
 * @param {unknown} [props.dok] Statusdokumentet, samma form som `agentstatus` läser.
 * @param {boolean} [props.vackt] Sant bara när väckningen är känd. Utelämnad: ingen svag punkt.
 * @param {boolean} [props.vantar] (cllp/lifehub.app#1863) Med `vackt`: väckningen är framme men agenten har inte hörts. Orden säger då att den har fått meddelandet, inte att den vaknar.
 * @param {number} [props.nu] Bara för prov. Utelämnad: väggklockan, med timer när statusen blir två minuter gammal.
 * @param {boolean} [props.visaNamn] Förval sant. Falskt: bara punkten och statusraden, när namnet redan står bredvid.
 * @param {boolean} [props.visaRad] Förval sant. Statusraden under namnet.
 * @param {string} [props.sprak]
 * @param {{ arbetar?: string, vackt?: string, tanker?: string, skriver?: string, vaknar?: string, framme?: string, vantar?: string }} [props.texter]
 */
export function OpsAgentVaken({ namn = "", dok = null, vackt = false, vantar = false, nu: nuProp, visaNamn = true, visaRad = true, sprak, texter }) {
  const sprakKontext = useOpsSprak();
  const t = { ...forvalda(ORD_OPSAGENTVAKEN, sprak ?? sprakKontext), ...(texter ?? {}) };
  const [nu, setNu] = useState(() => (typeof nuProp === "number" ? nuProp : Date.now()));
  useEffect(() => {
    if (typeof nuProp === "number") {
      setNu(nuProp);
      return undefined;
    }
    setNu(Date.now());
    return undefined;
  }, [dok, nuProp]);
  const lage = agentVakenLage({ dok, vackt, nu });
  useEffect(() => {
    if (typeof nuProp === "number") return undefined;
    if (lage.lage !== "arbetar" || lage.sedan === null) return undefined;
    const kvar = lage.sedan + AGENTSTATUS_MAX_ALDER - Date.now() + 1;
    const h = setTimeout(() => setNu((f) => Math.max(Date.now(), f + 1)), Math.max(0, kvar));
    return () => clearTimeout(h);
  }, [lage.lage, lage.sedan, nu, nuProp]);

  if (lage.lage === "vila") {
    return visaNamn && namn ? <span className="min-w-0 truncate">{namn}</span> : null;
  }

  const arbetar = lage.lage === "arbetar";
  const lagen = dok && typeof dok === "object" ? /** @type {{ lage?: unknown }} */ (dok).lage : null;
  const rad = arbetar ? lage.text || (lagen === "skriver" ? t.skriver : t.tanker) : vantar ? t.framme : t.vaknar;
  const ord = arbetar ? t.arbetar : vantar ? t.vantar : t.vackt;

  return (
    <span className={cx("flex min-w-0 flex-col", visaNamn ? "flex-1" : "")} data-agent-vaken={lage.lage}>
      <span className="flex min-w-0 items-center gap-1.5">
        {visaNamn && namn ? <span className="min-w-0 truncate">{namn}</span> : null}
        <span
          role="img"
          aria-label={namn ? `${namn} ${ord}` : ord}
          data-agent-vaken-punkt={lage.lage}
          className={cx("size-2 shrink-0 rounded-full", arbetar ? "bg-success" : "bg-success/40")}
        />
      </span>
      {visaRad ? (
        <span data-agent-vaken-rad="" className="min-w-0 truncate text-liten text-ink-muted">
          {rad}
        </span>
      ) : null}
    </span>
  );
}

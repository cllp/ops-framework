import { cx } from "../lib/cx.js";
import { forvalda } from "../lib/ord.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { AgentIkon } from "./icons.jsx";

/**
 * Proveniens: producerades det här av en människa, en agent, eller automatik?
 *
 * ⛔ Begreppet är inte påhittat. bolag-ops hade `--human`, `--agent` och
 * `--auto` innan ramverket fanns, och TAM kommer att behöva exakt samma
 * skillnad. När två plattformar oberoende av varandra uppfinner samma sak hör
 * det hemma i kontraktet.
 *
 * ⛔ Ordet skrivs alltid ut. bolag-ops har i dag en `.role-dot`, alltså en
 * färgad prick som ensam bär betydelsen. Det är samma fel som ramverket
 * förbjuder för identitet: pricken går inte att läsa upp, den säger ingenting
 * till den som inte redan lärt sig koden, och var tjugonde man ser inte
 * skillnad på två av färgerna.
 */

const SLAG = {
  human: { klass: "bg-human-bg text-human" },
  agent: { klass: "bg-agent-bg text-agent" },
  auto: { klass: "bg-auto-bg text-auto" },
};

/**
 * Märkets ord (0.304.0, lifehub.app#1090). Förut stod de på svenska i `SLAG`, så en händelselista på engelska läste upp
 * "Människa: Created by …".
 * @type {import("../lib/ord.js").Ordbok}
 */
const ORD_OPSPROVENANCE = {
  human: { sv: "Människa", en: "Human" },
  agent: { sv: "Agent", en: "Agent" },
  auto: { sv: "Automatik", en: "Automation" },
};

/**
 * @param {object} props
 * @param {"human"|"agent"|"auto"} props.kind
 * @param {string} [props.label] Egen text, till exempel ett agentnamn. Ersätter standardordet.
 * @param {string} [props.sprak] (0.304.0) Språket för ordet. Förval språket ur `OpsSprakProvider`.
 */
export function OpsProvenance({ kind, label, sprak }) {
  const kontext = useOpsSprak();
  const slag = SLAG[kind];
  if (!slag) {
    throw new Error(`OpsProvenance: okänt kind "${kind}". Giltiga: ${Object.keys(SLAG).join(", ")}.`);
  }
  const ord = forvalda(ORD_OPSPROVENANCE, sprak ?? kontext)[kind];
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-meta font-medium leading-tight", slag.klass)}>
      {/* ⛔ AGENTEN BÄR SIN ROBOT (0.43.0, #224, CP 2026-10-01). Före 0.43.0 skiljde sig en agents rad "Skapad av ops-agent" från en
          människas BARA i färgen, eftersom `label` ersatte ordet "Agent": precis felet filhuvudet förbjuder. Ikonen syns utan
          att man lärt sig färgerna, och ordet läses upp för skärmläsaren även när `label` ersätter det synliga ordet. */}
      {kind === "agent" ? <AgentIkon size={12} /> : null}
      {label !== undefined ? <span className="sr-only">{`${ord}: `}</span> : null}
      {label ?? ord}
    </span>
  );
}

import { useId } from "react";
import { cx } from "../lib/cx.js";
import { forvalda, definierade } from "../lib/ord.js";
import { AGENT_FARGER, AGENT_IKONER, agentutseende } from "../lib/agentutseende.js";
import { AGENT_FARGNAMN, AGENT_IKONNAMN } from "../lib/agentnamn.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { OpsAgentMarke } from "./OpsAgentMarke.jsx";
import { AgentIkon } from "./icons.jsx";
import { useAgentikonkatalog } from "./agentikonerLat.js";

/** @type {import("../lib/ord.js").Ordbok} */
export const ORD_OPSAGENTUTSEENDEVALJARE = {
  forklaring: { sv: "Så ser alla i teamet din agent", en: "This is how everyone in the team sees your agent" },
  ikon: { sv: "Ikon", en: "Icon" },
  farg: { sv: "Färg", en: "Colour" },
  ...AGENT_IKONNAMN,
  ...AGENT_FARGNAMN,
};

/** ⛔ Klassnamnen står utskrivna, se `OpsAgentMarke`. */
const PRICKAR = { gron: "bg-agent-1", bla: "bg-agent-2", rosa: "bg-agent-3", orange: "bg-agent-4", sand: "bg-agent-5", turkos: "bg-agent-6", lila: "bg-agent-7", gra: "bg-agent-8" };

const VAL = "relative flex min-h-11 min-w-11 cursor-pointer items-center justify-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent has-[:focus-visible]:-outline-offset-2";

/**
 * Väljaren för en agents ikon och färg: förhandsvisning överst, ikonerna i ett rutnät och färgerna på en rad (cllp/lifehub.app#1633).
 *
 * ⛔ ÄKTA RADIOKNAPPAR, TVÅ GRUPPER. Piltangenterna byter val och Tab går mellan grupperna utan en egen tangentbordsmodell att hålla i takt.
 *
 * ⛔ STYRD OCH UTAN SPARNING. `onChange` säger vad som valdes, appen sparar det.
 *
 * ⛔ INGEN IKON ÄR VALD för en agent utan utseende: förvalet (agentikonen) är inte en av de 24. Ett färgval ensamt ger `ikon: ""`, som ritas som
 * förvalet, så att ett tryck på en färg inte väljer en ikon åt någon.
 *
 * @param {object} props
 * @param {string} props.namn Agentens namn, under förhandsvisningen.
 * @param {import("../lib/agentutseende.js").Agentutseende | null} [props.value]
 * @param {(utseende: { ikon: string, farg: string }) => void} props.onChange
 * @param {string} [props.imageUrl] Agentens egen bild, om den har en. Förhandsvisningen visar då den, som alla andra ser den.
 * @param {string} [props.sprak] `sv` eller `en`. Utelämnat: `OpsSprakProvider`.
 * @param {{ forklaring?: string, ikon?: string, farg?: string }} [props.etiketter]
 */
export function OpsAgentUtseendeValjare({ namn, value, onChange, imageUrl, sprak, etiketter }) {
  const kontext = useOpsSprak();
  const t = /** @type {Record<string, string>} */ ({ ...forvalda(ORD_OPSAGENTUTSEENDEVALJARE, sprak ?? kontext), ...definierade(etiketter ?? {}) });
  const id = useId();
  const { ikon, farg } = agentutseende(value);
  // Väljaren behöver alla 24 direkt, också för en agent som bara har förvalet.
  const katalog = useAgentikonkatalog(true);

  return (
    <div data-agentutseende="" className="mx-auto flex w-full max-w-md flex-col gap-4">
      <div className="flex flex-col items-center gap-1 pt-5 text-center" data-agentutseende-visning="">
        <OpsAgentMarke name={namn} utseende={{ ikon: ikon ?? "", farg }} imageUrl={imageUrl} size="visning" />
        <span className="mt-2 text-rubrik text-ink">{namn}</span>
        <span className="text-meta text-ink-muted">{t.forklaring}</span>
      </div>
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 p-0 text-meta font-medium text-ink-muted">{t.ikon}</legend>
        <div className="grid grid-cols-6 gap-1">
          {AGENT_IKONER.map((n) => {
            const Ikon = katalog?.[n];
            const vald = ikon === n;
            return (
              <label key={n} data-agentikonval={n} data-vald={vald ? "" : undefined} className={cx(VAL, "rounded-base", vald ? "bg-hover text-ink" : "text-ink-secondary hover:bg-hover")}>
                <input type="radio" name={`${id}-ikon`} value={n} checked={vald} onChange={() => onChange({ ikon: n, farg })} aria-label={t[n]} className="absolute inset-0 m-0 cursor-pointer appearance-none" />
                <span aria-hidden="true" className="pointer-events-none flex">
                  {Ikon ? <Ikon size={24} aria-hidden="true" /> : <AgentIkon size={24} />}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 p-0 text-meta font-medium text-ink-muted">{t.farg}</legend>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-y-1">
          {AGENT_FARGER.map((n) => (
            <label key={n} data-agentfargval={n} data-vald={farg === n ? "" : undefined} className={cx(VAL, "rounded-base")}>
              <input type="radio" name={`${id}-farg`} value={n} checked={farg === n} onChange={() => onChange({ ikon: ikon ?? "", farg: n })} aria-label={t[n]} className="absolute inset-0 m-0 cursor-pointer appearance-none" />
              <span aria-hidden="true" className={cx("pointer-events-none size-8 rounded-full", PRICKAR[n], farg === n && "outline-2 outline-offset-2 outline-ink")} />
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

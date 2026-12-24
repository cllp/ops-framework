import { cx } from "../lib/cx.js";
import { arNyckelmedlem, medlemsraknare, NYCKELMEDLEM_PREFIX } from "../lib/gruppmedlemmar.js";
import { definierade, forvalda } from "../lib/ord.js";
import { OpsAtgardsblad } from "./OpsAtgardsblad.jsx";
import { OpsButton } from "./OpsButton.jsx";
import { OpsMedlemsrad } from "./OpsMedlemsrad.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";

/**
 * Orden i den kompakta medlemslistan (cllp/lifehub.app#1552). Appens `etiketter` vinner.
 * @type {import("../lib/ord.js").Ordbok}
 */
export const ORD_OPSMEDLEMSLISTA = {
  agenter: { sv: "Agenter", en: "Agents" },
  taMed: { sv: "Ta med en agent", en: "Bring an agent" },
  medlemmar: { sv: "Medlemmar", en: "Members" },
};

/**
 * @typedef {object} MedlemslistPerson
 * @property {string} id
 * @property {string} namn
 * @property {string} [bild]
 * @property {"agare"|"admin"|"medlem"|"gast"} [roll]
 * @property {import("react").ReactNode} [avatarTillagg] Läggs över bildens hörn, till exempel online-pricken (som `OpsMedlemsrad`).
 * @property {true} [ritasSomAgent]
 * @property {import("../lib/agentutseende.js").Agentutseende} [utseende]
 * @property {import("react").ReactNode} [undertext]
 * @property {boolean} [laddar]
 * @property {boolean} [saknas]
 * @property {ReadonlyArray<import("./OpsAtgardsblad.jsx").Atgard>} [atgarder]
 */

/**
 * @typedef {object} MedlemslistAgent
 * @property {string} id
 * @property {string} namn
 * @property {string} [bild]
 * @property {import("../lib/agentutseende.js").Agentutseende} [utseende]
 * @property {boolean} [konto]
 * @property {import("react").ReactNode} [avatarTillagg] Läggs över bildens hörn (som `OpsMedlemsrad`).
 * @property {import("react").ReactNode} [undertext] Statusraden, till exempel "Kims AI · svarade nyss" eller "vilande".
 * @property {unknown} [agentDok]
 * @property {boolean} [agentVackt]
 * @property {boolean} [avstangd]
 * @property {"agare"|"admin"|"medlem"|"gast"} [roll]
 * @property {ReadonlyArray<import("./OpsAtgardsblad.jsx").Atgard>} [atgarder]
 * @property {string} [typ]
 * @property {string} [userId]
 */

/**
 * Kompakt medlemslista för gruppens inställningar (cllp/lifehub.app#1552 skiva 1).
 *
 * En rad per medlem. Personerna först, agenterna under rubriken Agenter. Ingen växel och ingen utfälld hjälptext:
 * det som i dag ligger utfällt flyttar in i detaljvyn. Ett tryck på raden öppnar detaljen. ⋮ och långtryck behåller
 * de åtgärder appen ger.
 *
 * ⛔ RAMVERKET LÄSER INGEN APPDATA. Namn, roll, statusrad, vakenläge och åtgärder kommer utifrån.
 * ⛔ EN API-NYCKEL RITAS ALDRIG HÄR. En rad vars id börjar med `api_` och är av typen agent hoppas över.
 *
 * @param {object} props
 * @param {ReadonlyArray<MedlemslistPerson>} [props.personer]
 * @param {ReadonlyArray<MedlemslistAgent>} [props.agenter]
 * @param {(id: string) => void} [props.onOppnaPerson]
 * @param {(id: string) => void} [props.onOppnaAgent]
 * @param {() => void} [props.onTaMedAgent] Knappen under listan. Utelämnad: ingen knapp.
 * @param {boolean} [props.visaRaknare] Ritar räknartexten över listan. Förval falskt: appen sätter den där rubriken redan står.
 * @param {string} [props.sprak]
 * @param {{ agenter?: string, taMed?: string, medlemmar?: string }} [props.etiketter]
 */
export function OpsMedlemslista({ personer = [], agenter = [], onOppnaPerson, onOppnaAgent, onTaMedAgent, visaRaknare = false, sprak, etiketter }) {
  const sprakKontext = useOpsSprak();
  const t = { ...forvalda(ORD_OPSMEDLEMSLISTA, sprak ?? sprakKontext), ...definierade(etiketter ?? {}) };
  const personRader = personer.filter((p) => p && typeof p.id === "string" && p.id !== "" && !p.id.startsWith(NYCKELMEDLEM_PREFIX));
  const agentRader = agenter.filter((a) => a && typeof a.id === "string" && a.id !== "" && !arNyckelmedlem({ typ: a.typ ?? "agent", userId: a.userId ?? a.id }));
  const raknare = medlemsraknare(personRader.length, agentRader.length, sprak ?? sprakKontext);

  return (
    <div className="flex min-w-0 flex-col gap-4" data-medlemslista="">
      {visaRaknare ? (
        <p className="m-0 text-liten text-ink-muted" data-medlemsraknare="">
          {raknare}
        </p>
      ) : null}
      {personRader.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-1 p-0" aria-label={t.medlemmar}>
          {personRader.map((p) => (
            <MedlemslistRad
              key={p.id}
              id={p.id}
              namn={p.namn}
              onOppna={onOppnaPerson}
              atgarder={p.atgarder}
              rad={
                <OpsMedlemsrad
                  name={p.namn}
                  seed={p.id}
                  imageUrl={p.bild || undefined}
                  ritasSomAgent={p.ritasSomAgent}
                  utseende={p.utseende}
                  roll={p.roll}
                  undertext={p.undertext}
                  laddar={p.laddar}
                  saknas={p.saknas}
                  avatarTillagg={p.avatarTillagg}
                  kompakt
                  sprak={sprak}
                />
              }
            />
          ))}
        </ul>
      ) : null}
      {agentRader.length > 0 ? (
        <section className="flex min-w-0 flex-col gap-2" data-medlemslista-agenter="">
          <h2 className="m-0 text-liten text-ink-muted">{t.agenter}</h2>
          <ul className="m-0 flex list-none flex-col gap-1 p-0" aria-label={t.agenter}>
            {agentRader.map((a) => (
              <MedlemslistRad
                key={a.id}
                id={a.id}
                namn={a.namn}
                agent
                onOppna={onOppnaAgent}
                atgarder={a.atgarder}
                rad={
                  <OpsMedlemsrad
                    name={a.namn}
                    seed={a.id}
                    agent
                    imageUrl={a.bild || undefined}
                    utseende={a.utseende}
                    konto={Boolean(a.konto)}
                    roll={a.roll}
                    avstangd={Boolean(a.avstangd)}
                    undertext={a.undertext}
                    avatarTillagg={a.avatarTillagg}
                    agentDok={a.agentDok ?? null}
                    agentVackt={a.agentVackt === true}
                    kompakt
                    sprak={sprak}
                  />
                }
              />
            ))}
          </ul>
        </section>
      ) : null}
      {onTaMedAgent ? (
        <div>
          <OpsButton variant="secondary" onClick={onTaMedAgent}>
            {t.taMed}
          </OpsButton>
        </div>
      ) : null}
    </div>
  );
}

/**
 * @param {{ id: string, namn: string, agent?: boolean, onOppna?: (id: string) => void, atgarder?: ReadonlyArray<import("./OpsAtgardsblad.jsx").Atgard>, rad: import("react").ReactNode }} p
 */
function MedlemslistRad({ id, namn, agent = false, onOppna, atgarder, rad }) {
  const poster = Array.isArray(atgarder) ? atgarder : [];
  const innehall = onOppna ? (
    <button
      type="button"
      onClick={() => onOppna(id)}
      className={cx(
        "flex min-h-11 w-full min-w-0 flex-1 cursor-pointer items-center rounded-base text-left",
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
      )}
    >
      {rad}
    </button>
  ) : (
    <div className="flex min-h-11 w-full min-w-0 flex-1 items-center">{rad}</div>
  );
  return (
    <li className="min-w-0" data-medlemslist-rad={id} data-medlemslist-agent={agent ? "" : undefined}>
      {poster.length > 0 ? (
        <OpsAtgardsblad namn={namn} poster={poster}>
          {innehall}
        </OpsAtgardsblad>
      ) : (
        // ⛔ SAMMA KANT SOM EN RAD MED ⋮ (cllp/lifehub.app#1508, #1552). `OpsAtgardsblad` ger `px-4` och en 44 px knapp.
        // Utan den här reserven stod en rad utan åtgärder längre till vänster, och innehållet gick längre åt höger.
        <div className="flex w-full items-center gap-1 px-4 py-3" data-medlemslist-utan-atgard="">
          <div className="flex min-w-0 flex-1 items-center">{innehall}</div>
          <span className="inline-flex min-h-11 min-w-11 shrink-0" aria-hidden="true" data-medlemslist-atgard-plats="" />
        </div>
      )}
    </li>
  );
}

import { useId } from "react";
import { cx } from "../lib/cx.js";
import { GASTNAMNLOS, arGastId } from "../lib/gast.js";
import { arInbjudenAgent, farSkrivaPrivatTillAgent } from "../lib/grupp.js";
import { forvalda } from "../lib/ord.js";
import { BockIkon, GruppIkon } from "./icons.jsx";
import { ORD_OPSGASTMOTTAGARE } from "./OpsGastMottagare.jsx";
import { ORD_AGENTPAUS, ritasRadenSomAgent } from "../lib/agentutseende.js";
import { OpsIdentity } from "./OpsIdentity.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { usePersonnamn } from "./usePersonnamn.js";

/** Förvalen på båda språken (cllp/lifehub.app#1769). Appens egen text vinner alltid. */
const ORD_OPSMOTTAGAREFORVAL = {
  gruppNamn: { sv: "Gruppen", en: "The group" },
  agentNamn: { sv: "Agenten", en: "The agent" },
  duEtikett: { sv: "du", en: "you" },
  ariaLabel: { sv: "Till", en: "To" },
  tomText: { sv: "Det finns ingen annan i gruppen att skriva till.", en: "There is nobody else in the group to write to." },
};

/**
 * Mottagarväljaren: Till gruppen, en person i gruppen eller agenten (0.34.0, #182 F1).
 *
 * ══ ⛔ EN VÄLJARE FÖR ÄRENDEN OCH MEDDELANDEN ═══════════════════════════════════════════════════════
 *
 * CP 2026-09-30 08:12: "Skall kunna välja i grupp och vem i gruppen (optional) den är adresserad till." Samma val finns
 * på två ställen: ett ärende (mottagaren valfri, förval gruppen, personen syns för hela gruppen) och ett meddelande
 * (mottagaren krävs och är en person, och meddelandet är privat). Två väljare hade varit två listor av samma medlemmar,
 * med två uppfattningar om vilka som går att välja. Här är det EN, med `lage`:
 *
 *   - `lage="arende"`: Gruppen (förval), varje aktiv person, och Agenten när gruppen har en medlem av typen `agent`.
 *   - `lage="person"`: aktiva personer utom en själv, och gruppens agent när den är aktiv (lifehub.app#47). Det är
 *     meddelandets läge: ett privat samtal med sig själv finns inte, ett med agenten är ett samtal av slaget `agent`.
 *     En avstängd agent står inte med, den svarar inte.
 *
 * ⛔ PERSONERNA KOMMER UR GRUPPENS MEDLEMSKAP, med namn och bild denormaliserade där (#138). Profilerna (`users`) läses
 * bara av personen själv, så en lista som byggde på dem hade varit tom för alla andra.
 *
 * ⛔ EN RADIOGRUPP, INTE EN RULLGARDIN. SS väljer mottagare i en lista med avatarer (`DMPanel.jsx:238`, "Nytt
 * meddelande"), och en grupp har sällan fler än ett tjugotal. En rullgardin döljer vem man väljer mellan.
 *
 * Värdet har formen `byggMottagare` prövar: `{ slag: "grupp" } | { slag: "person", uid } | { slag: "agent", uid? }`.
 *
 * ══ ⛔ GÄSTER SOM ANSVARIGA (0.132.0, cllp/lifehub.app#389, skiva 3) ═══════════════════════════════════════════════════
 *
 * Med `gaster` (tjänstens `levandeGaster().gaster`) står gruppens gäster med levande inbjudan sist i listan, med märket Gäst, och värdet blir `{ slag: "gast", gastId, namn }` (`byggArendemottagare`).
 * ⛔ APPEN SKICKAR `gaster` BARA TILL DEN SOM FÅR DELA UT ETT ÄRENDE I DAG. Komponenten gissar inte vem det är: utan `gaster` finns inga gästrader, och en medlem som inte får dela ut ser därför inga. Bara i `lage="arende"`: en
 * gäst kan inte ta emot ett privat meddelande (hen når bara servern, inte en samtalsrad), så personläget ritar aldrig gäster även om de skickas.
 *
 * @param {object} props
 * @param {"arende" | "person"} [props.lage] Förval `"arende"`.
 * @param {ReadonlyArray<{ userId: string, namn?: string, bild?: string, epost?: string, typ?: string, status?: string, agentAv?: string, ritasSomAgent?: true, utseende?: import("../lib/agentutseende.js").Agentutseende, pausad?: boolean, undertext?: string }>} props.medlemmar Gruppens medlemskap. `epost` (0.234.0) visas när namnet saknas.
 *   (cllp/lifehub.app#1739) `undertext` står under namnet. `pausad` tonar ned agentens märke och säger "Pausad" när ingen undertext finns; raden går fortfarande att välja.
 * @param {string} [props.uid] Den inloggade. I personläget visas hen inte, i ärendeläget märks hen med `duEtikett`.
 * @param {import("../lib/samtal.js").Arendemottagare | null} props.value
 * @param {(m: import("../lib/samtal.js").Arendemottagare) => void} props.onChange
 * @param {ReadonlyArray<{ gastId: string, namn?: string }>} [props.gaster] (0.132.0) Gäster med levande gruppinbjudan att välja bland, i `lage="arende"`. Se ovan.
 * @param {string} [props.gastEtikett] Märket på en gästrad. Förval ur ordboken (`ORD_OPSGASTMOTTAGARE`): Gäst på svenska, Guest på engelska.
 * @param {string} [props.gruppNamn] Namnet på raden Gruppen. Förval "Gruppen".
 * @param {string} [props.agentNamn] Förval "Agenten".
 * @param {string} [props.duEtikett] Förval "du".
 * @param {string} [props.ariaLabel] Förval "Till".
 * @param {string} [props.helaGruppen] (0.68.0) I `lage="person"`: en rad överst med den här etiketten, värdet `{ slag: "grupp" }`.
 *   Meddelandets läge använder den för gruppchatten. Utan den har läget ingen grupprad, som förut.
 * @param {import("react").ReactNode} [props.gruppMarke] (0.68.0) Gruppradens märke. Meddelanden skickar samma märke som
 *   gruppchattens rad i listan, så att "Hela gruppen" har gruppens färg och ikon och inte en egen (omgranskningen av PR 268, A6).
 *   Utan den ritas ett märke ur etiketten.
 * @param {string} [props.tomText] När det inte finns någon att välja. Förval "Det finns ingen annan i gruppen att skriva till."
 */
export function OpsMottagare({
  lage = "arende",
  medlemmar,
  uid,
  value,
  onChange,
  gruppNamn: gruppNamnVal,
  agentNamn: agentNamnVal,
  duEtikett: duEtikettVal,
  ariaLabel: ariaLabelVal,
  tomText: tomTextVal,
  helaGruppen,
  gruppMarke,
  gaster,
  gastEtikett,
}) {
  const o = forvalda(ORD_OPSMOTTAGAREFORVAL, useOpsSprak());
  const gruppNamn = gruppNamnVal === undefined ? o.gruppNamn : gruppNamnVal;
  const agentNamn = agentNamnVal === undefined ? o.agentNamn : agentNamnVal;
  const duEtikett = duEtikettVal === undefined ? o.duEtikett : duEtikettVal;
  const ariaLabel = ariaLabelVal === undefined ? o.ariaLabel : ariaLabelVal;
  const tomText = tomTextVal === undefined ? o.tomText : tomTextVal;
  const namnId = useId();
  const personnamn = usePersonnamn();
  // Märket Gäst kommer ur ordboken (`ORD_OPSGASTMOTTAGARE`), på appens språk, och ett eget ord vinner (`gastEtikett`).
  const sprak = useOpsSprak();
  const gastText = gastEtikett ?? forvalda(ORD_OPSGASTMOTTAGARE, sprak).gast;
  const paus = forvalda(ORD_AGENTPAUS, sprak);
  const aktiva = (medlemmar ?? []).filter((m) => m && m.userId && (m.status ?? "aktiv") === "aktiv");
  const personer = aktiva
    .filter((m) => (m.typ ?? "person") === "person" && (lage === "arende" || m.userId !== uid))
    .sort((a, b) => personnamn(a.namn, a.userId, a.epost).text.localeCompare(personnamn(b.namn, b.userId, b.epost).text, "sv"));
  /*
   * ⛔ GRUPPENS EGEN AGENT, OCH I ETT PRIVAT SAMTAL EN INBJUDEN AGENT BARA FÖR DEN SOM FÅR SKRIVA PRIVAT TILL DEN (`agentAv`, ADR 0002 skiva 4, #1430). Ett ärende tilldelas bara gruppens egen agent: en inbjuden
   * agent är en persons, och att ge den ett ärende är ett annat beslut än att skriva till den. I ett privat samtal är ägaren alltid med, och andra när växeln `andraFarSkrivaPrivat` på agentens medlemskap är på.
   */
  const agenter = aktiva.filter((m) => m.typ === "agent" && (lage === "person" ? farSkrivaPrivatTillAgent(m, uid) : !arInbjudenAgent(m)));

  /** @type {Array<{ nyckel: string, varde: import("../lib/samtal.js").Arendemottagare, namn: string, saknas?: boolean, gast?: boolean, pausad?: boolean, undertext?: string, ikon: import("react").ReactNode }>} */
  const rader = [];
  if (lage === "person" && helaGruppen) {
    rader.push({ nyckel: "grupp", varde: { slag: "grupp" }, namn: helaGruppen, ikon: gruppMarke ?? <OpsIdentity name={helaGruppen} seed="grupp" size="sm" icon={GruppIkon} /> });
  }
  if (lage === "arende") {
    rader.push({ nyckel: "grupp", varde: { slag: "grupp" }, namn: gruppNamn, ikon: <OpsIdentity name={gruppNamn} seed="grupp" size="sm" icon={GruppIkon} /> });
  }
  for (const p of personer) {
    /*
     * ⛔ ALDRIG ETT ID SOM NAMN (#218). CP 2026-10-01: raden stod som `eA2ILzNei5TQ2rcHy68aBZPpR1B3 (du)`. Medlemskapets namn
     * först, den inloggades eget namn ur inloggningen om raden är hens, annars radens adress (0.234.0, lifehub.app#861), annars "Namn saknas" (märkt med `data-namn-saknas`).
     */
    const { text: namn, saknas } = personnamn(p.namn, p.userId, p.epost);
    rader.push({
      nyckel: `person:${p.userId}`,
      varde: { slag: "person", uid: p.userId },
      namn: p.userId === uid ? `${namn} (${duEtikett})` : namn,
      saknas,
      pausad: p.pausad === true,
      undertext: p.undertext,
      ikon: <OpsIdentity name={namn} seed={p.userId} imageUrl={p.bild || undefined} size="sm" rund agent={ritasRadenSomAgent(p)} utseende={p.utseende} pausad={p.pausad === true} />,
    });
  }
  for (const agent of lage === "arende" ? agenter.slice(0, 1) : agenter) {
    rader.push({ nyckel: `agent:${agent.userId}`, varde: { slag: "agent", uid: agent.userId }, namn: agent.namn || agentNamn, pausad: agent.pausad === true, undertext: agent.undertext, ikon: <OpsIdentity name={agentNamn} seed={agent.userId} imageUrl={agent.bild || undefined} size="sm" agent utseende={agent.utseende} pausad={agent.pausad === true} /> });
  }

  if (lage === "arende") {
    for (const g of (gaster ?? []).filter((x) => x && arGastId(x.gastId))) {
      const gNamn = (typeof g.namn === "string" && g.namn.trim()) || (sprak === "en" ? "Guest" : GASTNAMNLOS);
      rader.push({
        nyckel: `gast:${g.gastId}`,
        varde: { slag: "gast", gastId: g.gastId, namn: gNamn },
        namn: gNamn,
        gast: true,
        ikon: <OpsIdentity name={gNamn} seed={g.gastId} size="sm" rund />,
      });
    }
  }

  const vald = value
    ? value.slag === "person"
      ? `person:${value.uid}`
      : value.slag === "gast"
        ? `gast:${value.gastId}`
        : value.slag === "agent"
          ? `agent:${value.uid ?? agenter[0]?.userId ?? ""}`
          : value.slag
    : null;

  if (rader.length === 0) {
    return <p className="m-0 text-etikett text-ink-secondary">{tomText}</p>;
  }

  return <VemLista rader={rader} vald={vald} onValj={(r) => onChange(/** @type {any} */ (r).varde)} ariaLabel={ariaLabel} id={namnId} gastText={gastText} pausOrd={paus} />;
}

/**
 * @typedef {object} VemRad En rad i väljaren för vem.
 * @property {string} nyckel
 * @property {string} namn
 * @property {import("react").ReactNode} [ikon] Ansiktet eller märket. Ritas som dekor, namnet står bredvid.
 * @property {boolean} [saknas] Namnet saknas (märks med `data-namn-saknas`).
 * @property {boolean} [gast] Märket Gäst.
 * @property {boolean} [pausad]
 * @property {string} [undertext] Raden under namnet.
 * @property {boolean} [disabled] Går inte att välja.
 */

/**
 * Raderna i väljaren för vem (cllp/lifehub.app#1840). EN lista för `OpsMottagare` och `OpsVemValjare`, så att vem man kan välja ser likadant ut överallt.
 * Intern: inte exporterad ur paketets rot.
 *
 * @param {object} props
 * @param {VemRad[]} props.rader
 * @param {string | readonly string[] | null} props.vald Vald nyckel, eller med `flera` de valda i ordning.
 * @param {(r: VemRad) => void} props.onValj
 * @param {boolean} [props.flera] Kryssrutor i stället för ett val. Med två eller fler valda står siffran i ordningen.
 * @param {string} props.ariaLabel
 * @param {string} [props.id]
 * @param {string} props.gastText
 * @param {Record<string, string>} props.pausOrd
 */
export function VemLista({ rader, vald, onValj, flera = false, ariaLabel, id, gastText, pausOrd }) {
  const valda = Array.isArray(vald) ? vald : vald === null || vald === undefined ? [] : [vald];
  return (
    <div role={flera ? "group" : "radiogroup"} aria-label={ariaLabel} id={id} className="flex flex-col gap-0.5">
      {rader.map((r) => {
        const plats = valda.indexOf(r.nyckel);
        const ar = plats >= 0;
        return (
          <button
            key={r.nyckel}
            type="button"
            role={flera ? "checkbox" : "radio"}
            aria-checked={ar}
            disabled={r.disabled}
            onClick={() => onValj(r)}
            className={cx(
              "flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-base px-2 py-1.5 text-left text-etikett transition-colors duration-(--duration-fast) ease-standard focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent disabled:cursor-default disabled:opacity-50 disabled:hover:bg-transparent",
              ar ? "bg-accent-faint font-medium text-ink" : "text-ink hover:bg-raised",
            )}
          >
            {/* ⛔ Märket är dekor här: namnet står bredvid, och ett märke med eget namn hade läst upp det två gånger. */}
            <span aria-hidden="true" className="inline-flex shrink-0">
              {r.ikon}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate" data-namn-saknas={r.saknas ? "" : undefined}>
                {r.namn}
              </span>
              {r.undertext || r.pausad ? (
                <span data-undertext="" className="text-meta wrap-anywhere text-ink-muted">
                  {r.undertext || pausOrd.pausadRad}
                  {r.pausad && r.undertext && !r.undertext.toLocaleLowerCase("sv").includes(pausOrd.pausad) ? <span className="sr-only">{`, ${pausOrd.pausad}`}</span> : null}
                </span>
              ) : null}
            </span>
            {r.gast ? <span data-gast-markning="" className="shrink-0 rounded-full bg-sunken px-1.5 py-px text-mikro font-medium text-ink-secondary">{gastText}</span> : null}
            {ar && valda.length > 1 ? (
              <span aria-hidden="true" data-ordning="" className="flex size-5 shrink-0 items-center justify-center rounded-full border border-accent bg-accent text-liten text-accent-contrast">
                {plats + 1}
              </span>
            ) : ar ? (
              <span className="shrink-0 text-accent">
                <BockIkon size={16} />
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

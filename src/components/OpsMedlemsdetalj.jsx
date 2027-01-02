import { medlemsTidText } from "../lib/gruppmedlemmar.js";
import { definierade, forvalda } from "../lib/ord.js";
import { TillbakaKnapp } from "./TillbakaKnapp.jsx";
import { useOpsDetaljlage } from "./detaljlage.js";
import { OpsButton } from "./OpsButton.jsx";
import { OpsHelp } from "./OpsHelp.jsx";
import { OpsIdentity } from "./OpsIdentity.jsx";
import { OpsPill } from "./OpsPill.jsx";
import { OpsSwitch } from "./OpsToggle.jsx";
import { OpsAgentVaken } from "./OpsAgentVaken.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";

/**
 * Orden i personens och agentens detaljvy (cllp/lifehub.app#1552). Appens `etiketter` vinner.
 * @type {import("../lib/ord.js").Ordbok}
 */
export const ORD_OPSMEDLEMSDETALJ = {
  medlemmar: { sv: "Medlemmar", en: "Members" },
  epost: { sv: "E-post", en: "Email" },
  roll: { sv: "Roll", en: "Role" },
  gickMed: { sv: "Gick med", en: "Joined" },
  senastAktiv: { sv: "Senast aktiv", en: "Last active" },
  ingenAktivitet: { sv: "Ingen aktivitet sparad", en: "No activity saved" },
  ingenEpost: { sv: "Ingen e-postadress sparad", en: "No email address saved" },
  skrivTill: { sv: "Skriv till {namn}", en: "Write to {namn}" },
  taBort: { sv: "Ta bort ur gruppen", en: "Remove from the group" },
  typ: { sv: "Typ", en: "Type" },
  agare: { sv: "Ägare", en: "Owner" },
  iGruppen: { sv: "I gruppen", en: "In the group" },
  andraPrivat: { sv: "Andra i gruppen får skriva privat till agenten", en: "Others in the group may write privately to the agent" },
  andraPrivatHjalp: { sv: "Av som förval. På får andra i gruppen skriva privat till agenten.", en: "Off by default. On lets others in the group write privately to the agent." },
  hanteraIdentity: { sv: "Hantera i Identity", en: "Manage in Identity" },
  aldrigSvarat: { sv: "Har inte svarat i gruppen än", en: "Has not replied in the group yet" },
  agareRoll: { sv: "Ägare", en: "Owner" },
  admin: { sv: "Admin", en: "Admin" },
  medlem: { sv: "Medlem", en: "Member" },
  gast: { sv: "Gäst", en: "Guest" },
  ai: { sv: "AI", en: "AI" },
};

/** @param {string | undefined} roll @param {Record<string, string>} t */
function rollord(roll, t) {
  if (roll === "agare") return t.agareRoll;
  if (roll === "admin") return t.admin;
  if (roll === "gast") return t.gast;
  return t.medlem;
}

/**
 * @param {{ etikett: string, varde: import("react").ReactNode, data?: string }} p
 */
function Falt({ etikett, varde, data }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5" data-medlemsdetalj-falt={data ?? ""}>
      <span className="text-liten text-ink-muted">{etikett}</span>
      <span className="text-etikett text-ink wrap-anywhere">{varde}</span>
    </div>
  );
}

/**
 * Gemensam ram: detaljläget på telefon, tillbaka till Medlemmar på dator.
 * @param {{ namn: string, onTillbaka: () => void, tillbakaEtikett: string, children: import("react").ReactNode, data: string }} p
 */
function DetaljRam({ namn, onTillbaka, tillbakaEtikett, children, data }) {
  const iDetalj = useOpsDetaljlage({ titel: namn, onTillbaka, tillbakaEtikett });
  return (
    <div className="flex min-w-0 flex-col gap-5" data-medlemsdetalj={data}>
      {iDetalj ? null : <TillbakaKnapp onClick={onTillbaka} etikett={tillbakaEtikett} />}
      {children}
    </div>
  );
}

/**
 * Skriv till, direkt under namnet (cllp/lifehub.app#1856). Kortet visade vem någon är men gick inte att skriva från, så vägen till ett samtal gick
 * genom listans meny med tre punkter.
 * @param {{ namn: string, onSkrivTill?: () => void | Promise<unknown>, text: string }} p
 */
function SkrivTill({ namn, onSkrivTill, text }) {
  if (typeof onSkrivTill !== "function") return null;
  return (
    <div className="flex min-w-0" data-medlemsdetalj-skriv="">
      <OpsButton onClick={onSkrivTill}>{text.replace("{namn}", namn)}</OpsButton>
    </div>
  );
}

/**
 * Personens detaljvy i gruppens medlemmar (cllp/lifehub.app#1552).
 *
 * Alla i gruppen ser e-post och senast aktiv. "Gick med" ritas bara när tiden finns. Saknad aktivitet: "Ingen aktivitet sparad".
 * Antal svar och token ritas inte.
 *
 * @param {object} props
 * @param {string} props.namn
 * @param {string} props.id Avatarens frö.
 * @param {string} [props.bild]
 * @param {string} [props.epost]
 * @param {"agare"|"admin"|"medlem"|"gast"} [props.roll]
 * @param {unknown} [props.gickMed] Tiden medlemskapet bär. Utelämnad: raden står inte.
 * @param {unknown} [props.senastAktiv] Tiden ur närvaron. Utelämnad: tomhetstexten.
 * @param {string} [props.undertext] Till exempel vems AI ett konto är.
 * @param {true} [props.ritasSomAgent]
 * @param {import("../lib/agentutseende.js").Agentutseende} [props.utseende]
 * @param {() => void} props.onTillbaka
 * @param {() => void | Promise<unknown>} [props.onSkrivTill] (cllp/lifehub.app#1856) Öppnar samtalet med personen. Utelämnad: ingen knapp, till exempel på en själv.
 * @param {() => void} [props.onTaBort] Bara för den som får. Utelämnad: ingen knapp.
 * @param {number} [props.nu] Bara för prov.
 * @param {string} [props.sprak]
 * @param {Partial<Record<keyof typeof ORD_OPSMEDLEMSDETALJ, string>>} [props.etiketter]
 */
export function OpsPersonDetalj({ namn, id, bild, epost, roll, gickMed, senastAktiv, undertext, ritasSomAgent, utseende, onTillbaka, onSkrivTill, onTaBort, nu, sprak, etiketter }) {
  if (typeof onTillbaka !== "function") throw new Error("OpsPersonDetalj: onTillbaka krävs.");
  const sprakKontext = useOpsSprak();
  const t = /** @type {Record<string, string>} */ ({ ...forvalda(ORD_OPSMEDLEMSDETALJ, sprak ?? sprakKontext), ...definierade(etiketter ?? {}) });
  const gick = medlemsTidText(gickMed, { nu, sprak: sprak ?? sprakKontext });
  const aktiv = medlemsTidText(senastAktiv, { nu, sprak: sprak ?? sprakKontext });
  const adress = typeof epost === "string" ? epost.trim() : "";
  return (
    <DetaljRam namn={namn} onTillbaka={onTillbaka} tillbakaEtikett={t.medlemmar} data="person">
      <div className="flex min-w-0 items-center gap-3">
        <OpsIdentity name={namn} seed={id} imageUrl={bild || undefined} size="md" rund={ritasSomAgent !== true} agent={ritasSomAgent === true} utseende={utseende} />
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-rubrik text-ink">{namn}</span>
          <span className="text-liten text-ink-muted">{undertext || rollord(roll, t)}</span>
        </div>
      </div>
      <SkrivTill namn={namn} onSkrivTill={onSkrivTill} text={t.skrivTill} />
      <div className="flex min-w-0 flex-col gap-4">
        <Falt etikett={t.epost} varde={adress || t.ingenEpost} data="epost" />
        <Falt etikett={t.roll} varde={rollord(roll, t)} data="roll" />
        {gick ? <Falt etikett={t.gickMed} varde={gick} data="gick-med" /> : null}
        <Falt etikett={t.senastAktiv} varde={aktiv || t.ingenAktivitet} data="senast-aktiv" />
      </div>
      {onTaBort ? (
        <button
          type="button"
          data-medlemsdetalj-tabort=""
          onClick={onTaBort}
          className="flex min-h-12 w-full cursor-pointer items-center justify-center rounded-xl bg-raised px-4 text-etikett text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {t.taBort}
        </button>
      ) : null}
    </DetaljRam>
  );
}

/**
 * Agentens detaljvy i gruppens medlemmar (cllp/lifehub.app#1552).
 *
 * Växeln för privat skrift syns bara för den som får styra. "Hantera i Identity" bara för ägaren.
 * Ingen nyckelrotation, inget nyckelprefix, ingen webhook. Har agenten aldrig svarat: "Har inte svarat i gruppen än".
 *
 * @param {object} props
 * @param {string} props.namn
 * @param {string} props.id
 * @param {string} [props.bild]
 * @param {import("../lib/agentutseende.js").Agentutseende} [props.utseende]
 * @param {string} [props.statusrad] Kort status under namnet, till exempel "Svarade nyss".
 * @param {unknown} [props.agentDok]
 * @param {boolean} [props.agentVackt]
 * @param {string} [props.typ] Utelämnad: raden ritas inte (cllp/lifehub.app#1954). "Typ: Inbjuden agent" stod på varje agent och sade inget som inte redan stod.
 * @param {string} [props.agareNamn]
 * @param {"agare"|"admin"|"medlem"|"gast"} [props.roll]
 * @param {unknown} [props.senastAktiv] Tiden ur närvaron. Utelämnad: tomhetstexten. `null`: raden ritas inte, för en agent utan konto kan aldrig få en tid (cllp/lifehub.app#1712).
 * @param {boolean} [props.farStyraPrivat] Växeln ritas bara då.
 * @param {boolean} [props.andraFarSkrivaPrivat]
 * @param {(pa: boolean) => void | Promise<unknown>} [props.onAndraPrivat]
 * @param {boolean} [props.arAgare] Ägaren ser "Hantera i Identity".
 * @param {() => void} [props.onHanteraIIdentity]
 * @param {() => void} props.onTillbaka
 * @param {() => void | Promise<unknown>} [props.onSkrivTill] (cllp/lifehub.app#1856) Öppnar samtalet med agenten. Utelämnad: ingen knapp, till exempel för en pausad.
 * @param {() => void} [props.onTaBort]
 * @param {number} [props.nu]
 * @param {string} [props.sprak]
 * @param {Partial<Record<keyof typeof ORD_OPSMEDLEMSDETALJ, string>>} [props.etiketter]
 */
export function OpsAgentDetalj({
  namn,
  id,
  bild,
  utseende,
  statusrad,
  agentDok = null,
  agentVackt = false,
  typ,
  agareNamn,
  roll,
  senastAktiv,
  farStyraPrivat = false,
  andraFarSkrivaPrivat = false,
  onAndraPrivat,
  arAgare = false,
  onHanteraIIdentity,
  onTillbaka,
  onSkrivTill,
  onTaBort,
  nu,
  sprak,
  etiketter,
}) {
  if (typeof onTillbaka !== "function") throw new Error("OpsAgentDetalj: onTillbaka krävs.");
  const sprakKontext = useOpsSprak();
  const t = /** @type {Record<string, string>} */ ({ ...forvalda(ORD_OPSMEDLEMSDETALJ, sprak ?? sprakKontext), ...definierade(etiketter ?? {}) });
  const aktiv = medlemsTidText(senastAktiv, { nu, sprak: sprak ?? sprakKontext });
  const visaVaxel = farStyraPrivat === true && typeof onAndraPrivat === "function";
  const visaIdentity = arAgare === true && typeof onHanteraIIdentity === "function";
  return (
    <DetaljRam namn={namn} onTillbaka={onTillbaka} tillbakaEtikett={t.medlemmar} data="agent">
      <div className="flex min-w-0 items-center gap-3">
        <OpsIdentity name={namn} seed={id} imageUrl={bild || undefined} size="md" rund={false} agent utseende={utseende} />
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate text-rubrik text-ink">{namn}</span>
            <OpsPill tone="accent" size="liten">{t.ai}</OpsPill>
          </span>
          <span className="flex min-w-0 items-center gap-1.5 text-liten text-ink-muted">
            <OpsAgentVaken namn={namn} dok={agentDok} vackt={agentVackt} visaNamn={false} visaRad={false} sprak={sprak} />
            <span className="truncate">{statusrad || ""}</span>
          </span>
        </div>
      </div>
      <SkrivTill namn={namn} onSkrivTill={onSkrivTill} text={t.skrivTill} />
      <div className="flex min-w-0 flex-col gap-4">
        {typ ? <Falt etikett={t.typ} varde={typ} data="typ" /> : null}
        {agareNamn ? <Falt etikett={t.agare} varde={agareNamn} data="agare" /> : null}
        <Falt etikett={t.iGruppen} varde={rollord(roll, t)} data="i-gruppen" />
        {senastAktiv === null ? null : <Falt etikett={t.senastAktiv} varde={aktiv || t.aldrigSvarat} data="senast-aktiv" />}
      </div>
      {visaVaxel ? (
        <div className="flex min-w-0 items-center gap-1" data-andra-privat="">
          <div className="min-w-0 flex-1">
            <OpsSwitch placering="rad" label={t.andraPrivat} checked={andraFarSkrivaPrivat === true} onChange={onAndraPrivat} />
          </div>
          <OpsHelp title={null}>{t.andraPrivatHjalp}</OpsHelp>
        </div>
      ) : null}
      {visaIdentity ? (
        <button
          type="button"
          data-hantera-identity=""
          onClick={onHanteraIIdentity}
          className="self-start cursor-pointer text-etikett text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {t.hanteraIdentity}
        </button>
      ) : null}
      {onTaBort ? (
        <button
          type="button"
          data-medlemsdetalj-tabort=""
          onClick={onTaBort}
          className="flex min-h-12 w-full cursor-pointer items-center justify-center rounded-xl bg-raised px-4 text-etikett text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {t.taBort}
        </button>
      ) : null}
    </DetaljRam>
  );
}

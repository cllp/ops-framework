import { cx } from "../lib/cx.js";
import { useState } from "react";
import { normaliseraGastepost } from "../lib/gast.js";
import { ROLLER, agentensAgare, arInbjudenAgent } from "../lib/grupp.js";
import { forvalda } from "../lib/ord.js";
import { OpsButton } from "./OpsButton.jsx";
import { OpsEmpty } from "./OpsEmpty.jsx";
import { OpsField, OpsInput } from "./OpsField.jsx";
import { GastBekraftelse, gastFelText, OpsGastLista, ORD_OPSGASTLISTA } from "./OpsGastLista.jsx";
import { ritasRadenSomAgent } from "../lib/agentutseende.js";
import { OpsIdentity } from "./OpsIdentity.jsx";
import { OpsList, OpsListRow } from "./OpsList.jsx";
import { OpsPill } from "./OpsPill.jsx";
import { OpsSelect } from "./OpsSelect.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { usePersonnamn } from "./usePersonnamn.js";
import { OpsAgentVaken } from "./OpsAgentVaken.jsx";

/** (ADR 0002 skiva 4) Raden under en inbjuden agents namn. `{namn}` byts mot ägarens namn. */
const ORD_OPSMEDLEMMAR = {
  agentFor: { sv: "agent för {namn}", en: "agent for {namn}" },
};

/** Förvalen på båda språken (cllp/lifehub.app#1769). Appens egen text vinner alltid. */
const ROLLNAMN = { sv: { agare: "Ägare", admin: "Admin", medlem: "Medlem" }, en: { agare: "Owner", admin: "Admin", medlem: "Member" } };
const ORD_OPSMEDLEMMARFORVAL = {
  rubrik: { sv: "Medlemmar", en: "Members" },
  epostEtikett: { sv: "E-post", en: "Email" },
  rollEtikett: { sv: "Roll", en: "Role" },
  bjudInEtikett: { sv: "Bjud in", en: "Invite" },
  taBortEtikett: { sv: "Ta bort", en: "Remove" },
  aterkallaEtikett: { sv: "Återkalla", en: "Revoke" },
  vantarEtikett: { sv: "Väntar", en: "Pending" },
  duEtikett: { sv: "Du", en: "You" },
  ingaText: { sv: "Gruppen har inga medlemmar än.", en: "The group has no members yet." },
  mejlNot: { sv: "Inget mejl skickas. Be personen logga in, så blir inbjudan ett medlemskap.", en: "No email is sent. Ask the person to sign in and the invitation becomes a membership." },
};

/**
 * Medlemmarna i en grupp: lista, bjud in, ändra roll, ta bort.
 *
 * ══ ⛔ BARA ÄGAREN SER DEN, OCH DET ÄR EN ARTIGHET ════════════════════
 *
 * `kanAndra` kommer utifrån. ⛔ **Den här kontrollen är inte ett skydd**, samma
 * not som i `OpsKatalogInstallning`: den som vill skriva ändå öppnar konsolen.
 * Det riktiga låset är att `memberships` inte går att skriva från en klient
 * alls, och att callablen kontrollerar ägarskapet själv (#137).
 *
 * ══ ⛔ ALDRIG SIG SJÄLV ═══════════════════════════════════════════════
 *
 * Den som tar bort sitt eget ägarskap låser ut sig ur sin egen grupp, och det
 * finns ingen väg tillbaka utan en annan ägare. Raden för en själv har därför
 * ingen knapp, och `migUid` är obligatorisk just därför: utan den vet vyn inte
 * vilken rad som är ens egen, och då hade skyddet varit en gissning.
 *
 * ══ ⛔ INGET MEJL SKICKAS ═════════════════════════════════════════════
 *
 * Mailmodulen (#101) tar det när den finns. Tills dess står det i vyn att
 * personen behöver logga in, eftersom ett tyst utskick som inte sker är värre
 * än en mening som säger vad som gäller.
 *
 * @param {object} props
 * @param {{ medlemskap: import("../lib/grupp.js").Medlemskap, namn?: string, epost?: string }[]} props.medlemmar
 * @param {boolean} [props.namnLaddas] (0.240.0) Sant medan appen hämtar namn eller adresser: en rad utan båda säger då "Hämtar namn …".
 *   ⛔ `namn` och `epost` är VALFRIA och behövs inte längre: medlemskapet bär
 *   själv `namn` och `bild` sedan #138, och `epost` sedan 0.234.0
 *   (cllp/lifehub.app#861). Fälten står kvar för den som redan har uppgifterna
 *   i handen. Se noten om e-posten nedan.
 * @param {{ id: string, epost: string, roll: string }[]} [props.inbjudningar] Väntande, för att den som bjöd in ska se att det hänt.
 * @param {string} props.migUid
 * @param {boolean} [props.kanAndra]
 * @param {(b: { epost: string, roll: string }) => void | Promise<void>} [props.onBjudIn]
 * @param {(b: { userId: string, roll: string }) => void} [props.onAndraRoll]
 * @param {(b: { userId: string }) => void | Promise<unknown>} [props.onTaBort] Ger den ett löfte är knappen upptagen tills det är klart (0.129.0, `OpsButton`).
 * @param {(b: { id: string }) => void | Promise<unknown>} [props.onAterkalla] Samma: ett löfte gör knappen upptagen.
 * @param {(b: { userId: string }) => void | Promise<unknown>} [props.onTaBortAgent] (ADR 0002 skiva 4, cllp/lifehub.app#1415) Tar bort en
 *   inbjuden agent (`typ: "agent"` med `agentAv`) ur gruppen. Knappen står för agentens ägare och för gruppens ägare och admin, avgjort ur
 *   deras egna rader i `medlemmar`. Gruppens egen agent får den aldrig. Utelämnad: ingen knapp. ⛔ Samma not som för `kanAndra`: det
 *   riktiga låset är tjänsten som tar bort raden. Ett löfte gör knappen upptagen.
 * @param {string} [props.agentForEtikett] Raden under en inbjuden agents namn. `{namn}` byts mot ägarens namn. Förval ur ordboken på `sprak`: "agent för {namn}".
 * @param {string} [props.rubrik]
 * @param {string} [props.epostEtikett]
 * @param {string} [props.rollEtikett]
 * @param {string} [props.bjudInEtikett]
 * @param {string} [props.taBortEtikett]
 * @param {string} [props.aterkallaEtikett]
 * @param {string} [props.vantarEtikett]
 * @param {string} [props.duEtikett]
 * @param {string} [props.aiEtikett] Märket på en agents rad. Förval "AI", samma på båda språken.
 * @param {string} [props.ingaText]
 * @param {string} [props.mejlNot]
 * @param {Record<string, string>} [props.rollNamn]
 * @param {object} [props.gaster] (0.132.0, lifehub.app#389) **Gäster i hela gruppen, bjudna in härifrån.** Med den finns "Gäst (utan konto)" som ett val i Roll. Med Gäst valt visar rutan "X av 5 gratis platser"
 *   och ingressen om vad en gäst får se, knappen heter "Bjud in utan konto" och ett tryck öppnar bekräftelsen (gästen ser chattens hela historik, och det går inte att ta tillbaka) innan `onBjud` anropas.
 *   Väntande gäster står under de väntande inbjudningarna, med Skicka igen och Dra tillbaka (`OpsGastLista` utan rubrik). Raden under E-post säger att en adress utan Google-konto kan bjudas in som gäst
 *   (`mejlNotMedGast` eller ordboken; ersätter `mejlNot`). Ägare och admin bjuder in: `kanAndra` styr, och tjänsten prövar rollen igen.
 * @param {ReadonlyArray<import("./OpsGastLista.jsx").Person>} props.gaster.personer Tjänstens `lista({ groupId }).personer`.
 * @param {{ anvanda: number, totalt: number }} props.gaster.platser Tjänstens `lista({ groupId }).platser`.
 * @param {(inmatning: { epost: string, namn: string }) => void | Promise<unknown>} props.gaster.onBjud Efter bekräftelsen. Tjänstens `bjud({ slag: "grupp", groupId, epost })`.
 * @param {(arg: { id: string }) => void | Promise<unknown>} [props.gaster.onSkickaOm]
 * @param {(arg: { id: string }) => void | Promise<unknown>} [props.gaster.onAterkalla]
 * @param {(arg: { gastId: string }) => void | Promise<unknown>} [props.gaster.onAterkallaAlla]
 * @param {(arg: { gastId: string, epost: string }) => void | Promise<unknown>} [props.gaster.onRadera]
 * @param {number} [props.gaster.nu] Bara för prov.
 * @param {string} [props.mejlNotMedGast] Raden under E-post när `gaster` finns. Förval ur ordboken (`ORD_OPSGASTLISTA.medlemsNotMedGast`).
 * @param {string} [props.sprak] Språket för gästdelens ord. Utelämnat: ur `OpsSprakProvider`.
 * @param {Readonly<Record<string, { dok?: unknown, vackt?: boolean }>>} [props.agentLage] (cllp/lifehub.app#1543 skiva a) Status och väckning per
 *   agent uid. Utelämnad: ingen punkt. `vackt` gissas aldrig.
 */
export function OpsMedlemmar({
  medlemmar,
  inbjudningar = [],
  migUid,
  namnLaddas = false,
  kanAndra = false,
  onBjudIn,
  onAndraRoll,
  onTaBort,
  onAterkalla,
  onTaBortAgent,
  agentForEtikett,
  rubrik: rubrikVal,
  epostEtikett: epostEtikettVal,
  rollEtikett: rollEtikettVal,
  bjudInEtikett: bjudInEtikettVal,
  taBortEtikett: taBortEtikettVal,
  aterkallaEtikett: aterkallaEtikettVal,
  vantarEtikett: vantarEtikettVal,
  duEtikett: duEtikettVal,
  aiEtikett,
  ingaText: ingaTextVal,
  mejlNot: mejlNotVal,
  rollNamn: rollNamnVal,
  gaster,
  mejlNotMedGast,
  sprak: sprakProp,
  agentLage,
}) {
  const sprakKontext = useOpsSprak();
  const o = forvalda(ORD_OPSMEDLEMMARFORVAL, sprakProp ?? sprakKontext);
  const rollNamn = /** @type {Record<string, string>} */ (rollNamnVal === undefined ? ROLLNAMN[(sprakProp ?? sprakKontext) === "en" ? "en" : "sv"] : rollNamnVal);
  const rubrik = rubrikVal === undefined ? o.rubrik : rubrikVal;
  const epostEtikett = epostEtikettVal === undefined ? o.epostEtikett : epostEtikettVal;
  const rollEtikett = rollEtikettVal === undefined ? o.rollEtikett : rollEtikettVal;
  const bjudInEtikett = bjudInEtikettVal === undefined ? o.bjudInEtikett : bjudInEtikettVal;
  const taBortEtikett = taBortEtikettVal === undefined ? o.taBortEtikett : taBortEtikettVal;
  const aterkallaEtikett = aterkallaEtikettVal === undefined ? o.aterkallaEtikett : aterkallaEtikettVal;
  const vantarEtikett = vantarEtikettVal === undefined ? o.vantarEtikett : vantarEtikettVal;
  const duEtikett = duEtikettVal === undefined ? o.duEtikett : duEtikettVal;
  const ingaText = ingaTextVal === undefined ? o.ingaText : ingaTextVal;
  const mejlNot = mejlNotVal === undefined ? o.mejlNot : mejlNotVal;
  if (typeof migUid !== "string" || !migUid) {
    throw new Error("OpsMedlemmar: migUid krävs. Utan den vet vyn inte vilken rad som är ens egen, och skyddet mot att ta bort sig själv blir en gissning.");
  }

  const personnamn = usePersonnamn();
  const [epost, setEpost] = useState("");
  const [roll, setRoll] = useState("medlem");
  const t = /** @type {Record<string, string>} */ (forvalda(ORD_OPSGASTLISTA, sprakProp ?? sprakKontext));
  const agentFor = agentForEtikett ?? forvalda(ORD_OPSMEDLEMMAR, sprakProp ?? sprakKontext).agentFor;
  const [gastFel, setGastFel] = useState("");
  const [bekrafta, setBekrafta] = useState(/** @type {{ slag: "grupp", epost: string, namn: string } | null} */ (null));
  const gastLage = Boolean(gaster) && roll === "gast";
  const gastFulla = Boolean(gaster) && gaster !== undefined && gaster.platser.anvanda >= gaster.platser.totalt;

  /*
   * ⛔ INGEN EGEN `trim`, OCH DET ÄR ETT MUTATIONSFYND SOM GJORDE PROVET
   * STARKARE.
   *
   * Här stod `epost.trim()` på båda ställena. Svepet tog bort den och
   * ingenting blev rött: fältet är `type="email"`, och webbläsarens egen
   * värdesanering strippar inledande och avslutande blanksteg innan värdet ens
   * når `onChange`. Ingen inmatning kunde alltså skilja versionerna åt.
   *
   * ⛔ ATT TA BORT DEN GÖR PROVET TILL EN RIKTIG VAKT. Med en egen `trim` hade
   * ett byte av `type` till `text` passerat obemärkt, eftersom trimmen då tagit
   * över tyst. Utan den fäller provet "adressen kommer fram utan blanksteg"
   * exakt det bytet.
   */
  const bjudIn = async () => {
    if (!epost || !onBjudIn) return;
    if (gastLage) {
      // ⛔ En gäst bjuds inte in med ett tryck: bekräftelsen säger vad gästen ser (chattens hela historik) och att det inte går att ta tillbaka.
      setGastFel("");
      if (normaliseraGastepost(epost) === null) {
        setGastFel(t.felEpost);
        return;
      }
      setBekrafta({ slag: "grupp", epost: epost.trim(), namn: "" });
      return;
    }
    await onBjudIn({ epost, roll });
    setEpost("");
  };

  /** Dialogens knapp väntar på det här, och dialogen stängs först när servern svarat (`GastBekraftelse`): ett andra tryck under väntan bjuder inte in igen. */
  async function bjudGast() {
    const b = bekrafta;
    if (!b || !gaster) {
      setBekrafta(null);
      return;
    }
    try {
      await gaster.onBjud({ epost: b.epost, namn: b.namn });
      setEpost("");
    } catch (e) {
      setGastFel(gastFelText(e, t, gaster.platser.totalt));
    } finally {
      setBekrafta(null);
    }
  }

  const rollval = ROLLER.map((r) => ({ value: r, label: rollNamn[r] || r }));
  // Raderna själva, för att läsa en inbjuden agents ägare och den inloggades roll ur samma lista som ritas.
  const rader = medlemmar.map((r) => r.medlemskap);
  const minRoll = rader.find((m) => m.userId === migUid && (m.status ?? "aktiv") === "aktiv")?.roll;
  const leder = minRoll === "agare" || minRoll === "admin";
  // Gäst är ett val bara i inbjudningsrutan, aldrig i en befintlig medlems rad: en gäst är ingen medlem och har ingen roll att byta till.
  const inbjudanRollval = gaster ? [...rollval, { value: "gast", label: t.rollGast }] : rollval;

  return (
    <>
      <p className="text-etikett font-semibold uppercase tracking-wide text-ink-secondary">{rubrik}</p>

      {medlemmar.length === 0 ? (
        <OpsEmpty title={ingaText} />
      ) : (
        <OpsList ariaLabel={rubrik}>
          {medlemmar.map(({ medlemskap, namn, epost: medlemsEpost }) => {
            const jag = medlemskap.userId === migUid;
            /*
             * ⛔ NAMNET KOMMER UR MEDLEMSKAPET FÖRST (#138, beslut A).
             * `users` läses bara av sig själv, så en lista som byggde på
             * profiler hade visat en rad och sedan tomma rutor för alla
             * andra. Medlemskapet bär namnet denormaliserat, och det är den
             * enda källan som är läsbar för hela gruppen.
             *
             * ⛔ E-POSTEN RITAS NÄR NAMNET SAKNAS (0.234.0, cllp/lifehub.app#861).
             * Här stod förut att e-posten aldrig ritas, eftersom den aldrig
             * lämnade `users`. CP 2026-11-16, efter att en ny medlem stått som
             * "Namn saknas" för alla i gruppen: "Det får ALDRIG stå namn saknas.
             * Det måste alltid finnas en fallback på eposten." Medlemskapet bär
             * nu adressen, och den visas i stället för "Namn saknas", aldrig
             * bredvid ett namn som finns.
             *
             * ⛔ UID:T VISAS ALDRIG (#218, CP 2026-10-01: "Bra om användarnamnet
             * inte är Guid"). Medan appen hämtar namnen (`namnLaddas`) står
             * "Hämtar namn …". Sista utvägen, när varken namn eller adress finns,
             * är "Ny medlem" (0.324.0, förut "Okänd person" och "Namn saknas"), märkt med `data-namn-saknas`.
             */
            const { text: visningsnamn, saknas, laddar } = personnamn(medlemskap.namn || namn, medlemskap.userId, medlemskap.epost || medlemsEpost, namnLaddas);
            /*
             * ⛔ EN AGENT HAR INGEN ROLL ATT ÄNDRA OCH INGEN TA BORT (lifehub.app#47). Den stängs av av ägaren
             * (`createAgentService`), och ett borttaget medlemskap hade kommit tillbaka med nästa engångssteg.
             *
             * ⛔ UTOM EN INBJUDEN AGENT (ADR 0002 skiva 4, cllp/lifehub.app#1415). En person som bjudit in sin egen agent
             * (`agentAv`) kan ta bort den igen, och gruppens ägare och admin kan ta bort den ur sin grupp. Den kommer inte
             * tillbaka med något engångssteg. Rollen ändras fortfarande inte: hubben ger den den lägsta av agentens och ägarens.
             * Raden under namnet säger vems agent det är, med namnet ur ägarens eget medlemskap, aldrig ur agentens rad.
             */
            const agent = medlemskap.typ === "agent";
            // Ett konto som är en AI får märket och pillret AI, och behåller personens roll och knappar.
            const marke = ritasRadenSomAgent(medlemskap);
            const inbjuden = arInbjudenAgent(medlemskap);
            const agare = inbjuden ? agentensAgare(rader, medlemskap) : null;
            const agarePost = agare ? medlemmar.find((r) => r.medlemskap.userId === agare.userId) : undefined;
            const agareNamn = agare ? personnamn(agare.namn || agarePost?.namn, agare.userId, agare.epost || agarePost?.epost, namnLaddas).text : "";
            const kanTaBortAgent = inbjuden && !jag && Boolean(onTaBortAgent) && (medlemskap.agentAv === migUid || leder);
            return (
              <OpsListRow key={medlemskap.id}>
                <OpsIdentity name={visningsnamn} seed={medlemskap.userId} imageUrl={medlemskap.bild || undefined} size="sm" rund agent={marke} utseende={medlemskap.utseende} />
                {agare ? (
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className={cx("min-w-0", laddar ? "text-ink-muted" : "text-ink")} data-namn-saknas={saknas && !laddar ? "" : undefined} data-namn-laddas={laddar ? "" : undefined}>
                      <OpsAgentVaken namn={visningsnamn} dok={agentLage?.[medlemskap.userId]?.dok ?? null} vackt={agentLage?.[medlemskap.userId]?.vackt === true} sprak={sprakProp} />
                    </span>
                    <span data-agent-for={agare.userId} className="truncate text-meta text-ink-muted">
                      {agentFor.replace("{namn}", agareNamn)}
                    </span>
                  </span>
                ) : agent ? (
                  <span className={cx("min-w-0 flex-1", laddar ? "text-ink-muted" : "text-ink")} data-namn-saknas={saknas && !laddar ? "" : undefined} data-namn-laddas={laddar ? "" : undefined}>
                    <OpsAgentVaken namn={visningsnamn} dok={agentLage?.[medlemskap.userId]?.dok ?? null} vackt={agentLage?.[medlemskap.userId]?.vackt === true} sprak={sprakProp} />
                  </span>
                ) : (
                  <span className={cx("min-w-0 flex-1 truncate", laddar ? "text-ink-muted" : "text-ink")} data-namn-saknas={saknas && !laddar ? "" : undefined} data-namn-laddas={laddar ? "" : undefined}>
                    {visningsnamn}
                  </span>
                )}
                {jag ? <OpsPill tone="neutral">{duEtikett}</OpsPill> : null}
                {marke ? <OpsPill tone="info">{aiEtikett ?? "AI"}</OpsPill> : null}
                {agent ? null : kanAndra && !jag && onAndraRoll ? (
                  <OpsSelect
                    options={rollval}
                    value={medlemskap.roll}
                    onChange={(v) => onAndraRoll({ userId: medlemskap.userId, roll: v })}
                    ariaLabel={`${rollEtikett}, ${visningsnamn}`}
                  />
                ) : (
                  <OpsPill tone={medlemskap.roll === "agare" ? "info" : "neutral"}>{rollNamn[medlemskap.roll] || medlemskap.roll}</OpsPill>
                )}
                {/* ⛔ Ingen knapp på sin egen rad. Se noten i filhuvudet. */}
                {kanAndra && !jag && !agent && onTaBort ? (
                  <OpsButton variant="ghost" size="sm" onClick={() => onTaBort({ userId: medlemskap.userId })}>
                    {taBortEtikett}
                  </OpsButton>
                ) : null}
                {kanTaBortAgent && onTaBortAgent ? (
                  <OpsButton variant="ghost" size="sm" ariaLabel={`${taBortEtikett} ${visningsnamn}`} onClick={() => onTaBortAgent({ userId: medlemskap.userId })}>
                    {taBortEtikett}
                  </OpsButton>
                ) : null}
              </OpsListRow>
            );
          })}
        </OpsList>
      )}

      {/* ⛔ Väntande inbjudningar syns, annars ser det ut som att ingenting
          hände när man bjöd in någon som inte loggat in än. */}
      {inbjudningar.length > 0 ? (
        <OpsList ariaLabel={vantarEtikett}>
          {inbjudningar.map((i) => (
            <OpsListRow key={i.id}>
              <span className="min-w-0 flex-1 truncate text-ink-secondary">{i.epost}</span>
              <OpsPill tone="warning">{vantarEtikett}</OpsPill>
              <OpsPill tone="neutral">{rollNamn[i.roll] || i.roll}</OpsPill>
              {kanAndra && onAterkalla ? (
                <OpsButton variant="ghost" size="sm" onClick={() => onAterkalla({ id: i.id })}>
                  {aterkallaEtikett}
                </OpsButton>
              ) : null}
            </OpsListRow>
          ))}
        </OpsList>
      ) : null}

      {/* Väntande gäster bland de väntande inbjudningarna (0.132.0), med samma Skicka igen och Dra tillbaka som i `OpsGastLista`. Listan har ingen egen rubrik: raden står under Väntar. */}
      {gaster && gaster.personer.length > 0 ? (
        <OpsGastLista
          utanRubrik
          personer={gaster.personer}
          platser={gaster.platser}
          {...(kanAndra && gaster.onSkickaOm ? { onSkickaOm: gaster.onSkickaOm } : {})}
          {...(kanAndra && gaster.onAterkalla ? { onAterkalla: gaster.onAterkalla } : {})}
          {...(kanAndra && gaster.onAterkallaAlla ? { onAterkallaAlla: gaster.onAterkallaAlla } : {})}
          {...(kanAndra && gaster.onRadera ? { onRadera: gaster.onRadera } : {})}
          {...(gaster.nu !== undefined ? { nu: gaster.nu } : {})}
          sprak={sprakProp ?? sprakKontext}
        />
      ) : null}

      {kanAndra && onBjudIn ? (
        <>
          <OpsField label={epostEtikett} hint={gaster ? mejlNotMedGast ?? t.medlemsNotMedGast : mejlNot}>
            <OpsInput value={epost} onChange={setEpost} type="email" placeholder={(sprakProp ?? sprakKontext) === "en" ? "name@example.com" : "namn@exempel.se"} />
          </OpsField>
          <OpsField label={rollEtikett}>
            <OpsSelect options={inbjudanRollval} value={gaster ? roll : roll === "gast" ? "medlem" : roll} onChange={setRoll} />
          </OpsField>
          {gastLage && gaster ? (
            <div data-medlemmar-gast="" className="flex min-w-0 flex-col gap-2">
              <p className="m-0 text-etikett text-ink-secondary">{t.ingressGrupp}</p>
              <p data-gastlista-platser="" className="m-0 text-etikett text-ink-secondary">
                {t.platser.replace("{anvanda}", String(gaster.platser.anvanda)).replace("{totalt}", String(gaster.platser.totalt))}
              </p>
              {gastFulla ? <p data-gastlista-fulla="" role="status" className="m-0 text-etikett text-ink">{t.platserFulla.replace("{totalt}", String(gaster.platser.totalt))}</p> : null}
              {gastFel ? <p role="alert" data-gastlista-bjudfel="" className="m-0 text-etikett text-danger wrap-anywhere">{gastFel}</p> : null}
            </div>
          ) : null}
          <div>
            <OpsButton variant="primary" onClick={bjudIn} disabled={!epost || (gastLage && gastFulla)}>
              {gastLage ? t.bjud : bjudInEtikett}
            </OpsButton>
          </div>
          {bekrafta ? <GastBekraftelse bekrafta={bekrafta} t={t} onBekrafta={bjudGast} onAvbryt={() => setBekrafta(null)} /> : null}
        </>
      ) : null}
    </>
  );
}

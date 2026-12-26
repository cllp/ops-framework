import { cx } from "../lib/cx.js";
import { gruppmarkeProps } from "../lib/gruppikoner.js";
import { text } from "../lib/sprak.js";
import { ordet, forvalda } from "../lib/ord.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { OpsIdentity } from "./OpsIdentity.jsx";
import { OpsMedlemsrad } from "./OpsMedlemsrad.jsx";
import { OpsSwitch } from "./OpsToggle.jsx";
import { usePersonnamn } from "./usePersonnamn.js";
import { TillbakaKnapp } from "./TillbakaKnapp.jsx";
import { useOpsDetaljlage } from "./detaljlage.js";
import { OpsAtgardsblad } from "./OpsAtgardsblad.jsx";
import { AndraIkon, KugghjulIkon, PersonIkon, PlatsIkon } from "./icons.jsx";

/** (0.286.0, cllp/ops-framework#676) Kugghjulets namn, förvalet när appen inte ger `installningarEtikett`. */
const ORD_OPSGRUPPSIDA = {
  medlemmarMedAi: { sv: "Medlemmar inklusive AI", en: "Members including AI" },
  installningar: { sv: "Gruppens inställningar", en: "Group settings" },
  tillbaka: { sv: "Tillbaka", en: "Back" },
  redigera: { sv: "Redigera", en: "Edit" },
  redigeraGrupp: { sv: "Redigera grupp", en: "Edit group" },
  medlemmar: { sv: "Medlemmar", en: "Members" },
  inga: { sv: "Inga medlemmar", en: "No members" },
  ort: { sv: "Ort", en: "Town" },
  agentPa: { sv: "Agenten är på", en: "The agent is on" },
  agentPaHjalp: { sv: "Avstängd svarar den inte, varken i gruppchatten eller privat.", en: "When off it does not answer, neither in the group chat nor privately." },
  skrivTill: { sv: "Skriv till", en: "Write to" },
  agenter: { sv: "Agenter", en: "Agents" },
  online: { sv: "online", en: "online" },
};

/**
 * Gruppens detaljsida: SessionStudios `GroupDetailView` (0.32.0, #180 G2).
 *
 * ══ ⛔ MÄTT UR KÄLLAN, INTE GISSAD ═════════════════════════════════════════════════════════════════════════════
 *
 * SS `views/GroupDetailView.jsx` (webbens motsvarighet till mobilens `(tabs)/group.js`), öppnad av (i) på gruppkortet:
 * kolumnen `max-w-3xl` (768 px) med `px-4 sm:px-5`; "‹ Tillbaka" är `TillbakaKnapp` (samma chevron och klasser som panelerna, 0.88.0); rubrikraden (`:96`) med märket 56 px, namnet
 * (`text-xl font-semibold`), beskrivningen (`text-sm`), orten med kartnål (`text-xs`) och en Redigera-knapp till höger; tre snabbval i
 * `grid grid-cols-3 gap-2` (`:141`, `p-3`, ikon 20 i accent, `text-xs font-medium`); Medlemmar (`text-xs font-semibold uppercase`,
 * avatar 32, namn `text-sm`, en Ägare- eller Admin-etikett `text-[10px] uppercase`).
 *
 * ⛔ SS-SIDAN HAR ÄVEN discipliner, publik sida, arrangörspanel, affilieringar OCH kommande sessioner. Ingen av dem finns i ramverket: de är
 * SS domän eller appens (en app lägger sina egna sektioner under sidan via `children`). Det som är här är det som varje grupp har.
 *
 * ⛔ SNABBVALEN ÄR APPENS. Ramverket vet inte vad en app har att öppna (Kalender, Bibliotek, Chatt); appen skickar `{ icon, label, onClick }`, precis som
 * `GruppanelGrupp.atgarder`. Utan snabbval ritas ingen rad.
 *
 * ⛔ REDIGERA RITAS BARA FÖR ÄGARE OCH ADMIN, ur gruppens `roll` (`agare` eller `admin`), och bara när appen gav `onRedigera`. Ett `roll` som saknas ger ingen knapp: SS
 * `isGroupAdmin` (#2705) tog bort pennan från den som inte får, eftersom "redigera" till någon som inte får är ett falskt löfte. Ramverket gissar aldrig "får nog".
 *
 * ⛔ MEDLEMMARNA LÄSES UR `memberships`, som en medlem får läsa sedan 0.32.0, via `medlemsinfo(rader).medlemmar`. Namn och bild är de denormaliserade (#138), aldrig e-post.
 * En etikett Ägare eller Admin står vid dem som förvaltar, inte vid vanliga medlemmar (SS `:263-267`).
 *
 * ⛔ AGENTEN STÅR SIST, MED MÄRKET AI (lifehub.app#47). Ur `medlemsinfo(rader).agenter`. Den räknas i rubrikens antal, för den är en
 * medlem, men den har ingen roll att ändra och ingen knapp som tar bort den: ägaren stänger av den med en strömbrytare
 * (`onVaxlaAgent`), och bara ägaren ser strömbrytaren. Servern prövar ägarskapet igen (`createAgentService`). En aktiv
 * agent har knappen "Skriv till" (`onSkrivTillAgent`) för vem som helst i gruppen. En avstängd säger det, och går inte att skriva till.
 *
 * ══ ⛔ KUGGHJULET STÅR BREDVID PENNAN (0.286.0, cllp/ops-framework#676) ══════════════════════════════════════════════════════════════
 *
 * lifehub.app PR 1061 (cllp/lifehub.app#1053, skiva 1) gav gruppens sida ett kugghjul till gruppens inställningar (CP 2026-12-01). Sidan hade ingen
 * plats för det, så appen ritade sidans övre rad själv och kopierade ramverkets kolumnmått (`max-w-3xl`, `px-4 sm:px-5`, `pt-6`): två sanningar om
 * samma mått (regel 2). Med `installningarHref` ritar sidan kugghjulet i rubrikraden, efter pennan, med verktygens mönster (`ModulLageKnapp` i
 * `OpsModulRam`): en länk med `KugghjulIkon` 22 px, `aria-label` och ingen synlig text, och klicket går genom `onNavigate` som agentlänken.
 * ⛔ ALLA MEDLEMMAR SER DET när appen ger adressen: vad en medlem ser i inställningarna är appens beslut, och en medlem utan penna har annars
 * ingen väg dit. ⛔ Utan propen är raden som förut: märket, namnet och pennan direkt i raden, ingen behållare.
 *
 * @param {object} props
 * @param {{ id: string, namn: import("../lib/sprak.js").Namn, beskrivning?: string, ort?: string, bild?: string, farg?: string, ikon?: string, roll?: "agare"|"admin"|"medlem" }} props.grupp
 * @param {ReadonlyArray<import("../lib/gruppmedlemmar.js").Gruppmedlem>} [props.medlemmar] Ur `medlemsinfo`.
 * @param {ReadonlyArray<import("../lib/gruppmedlemmar.js").Gruppagent>} [props.agenter] Ur `medlemsinfo` (lifehub.app#47).
 * @param {(b: { userId: string, status: "aktiv" | "avstangd" }) => void} [props.onVaxlaAgent] Ägarens strömbrytare. Ritas bara för `roll` agare.
 * @param {(a: import("../lib/gruppmedlemmar.js").Gruppagent) => ReadonlyArray<import("./OpsAtgardsblad.jsx").Atgard>} [props.agentAtgarder] Appens åtgärder per agent, till exempel Ta bort ur gruppen. Samma meny som Skriv till, aldrig en separat rad.
 * @param {(id: string) => void} [props.onSkrivTillAgent] Menyvalet Skriv till öppnar ett privat samtal med agenten. Utelämnad: inget sådant menyval.
 * @param {ReadonlyArray<{ icon: import("react").ReactNode, label: string, onClick: () => void }>} [props.snabbval] Appens egna genvägar, max tre per rad.
 * @param {() => void} [props.onTillbaka] Utelämnad: ingen tillbaka-rad. ⛔ Given är sidan en undersida på telefon: skalets smala rad med pil, ingen bottenrad.
 *   Utelämna den på gruppens startsida, dit fliken Hem leder (`fasta.hem`, cllp/lifehub.app#1743): där ligger huvudmenyn kvar, och det finns inget att gå tillbaka till.
 * @param {() => void} [props.onRedigera] Ritar Redigera-knappen, men bara för `roll` agare eller admin.
 * @param {(id: string) => void} [props.onVisaMedlem] Gör medlemsraden till en knapp. Utelämnad: raden är text.
 * @param {string} [props.agenterHref] (0.90.0) Länk till modulen Agenter. Med den ritas ingen strömbrytare: inställningarna bor i modulen.
 * @param {(href: string, event: any) => void} [props.onNavigate] Tar klicket på länkarna (agenterna och kugghjulet). Utan den följer webbläsaren adressen.
 * @param {string} [props.installningarHref] (0.286.0, #676) Adressen till gruppens inställningar. Ritar kugghjulet i rubrikraden efter pennan, för
 *   alla roller. Utelämnad: inget kugghjul och raden som förut. En tom sträng kastar.
 * @param {string} [props.installningarEtikett] (0.286.0, #676) Kugghjulets namn för skärmläsaren. Förval "Gruppens inställningar" / "Group settings".
 * @param {string} [props.sprak]
 * @param {{ tillbaka?: string, redigera?: string, redigeraGrupp?: string, medlemmar?: string, medlemmarMedAi?: string, inga?: string, agare?: string, admin?: string, ort?: string, ai?: string, gast?: string, konto?: string, avstangd?: string, agentPa?: string, agentPaHjalp?: string, skrivTill?: string, agenter?: string, online?: string }} [props.etiketter]
 * @param {import("react").ReactNode} [props.fore] (0.114.0) Ritas efter snabbvalen och FÖRE medlemslistan, så att appen kan visa gruppens läge överst.
 *   `children` ligger kvar under medlemmarna som förut. Utelämnad: ingenting ritas, och sidan är som förut.
 * @param {boolean} [props.visaAdress] (0.324.0) UTGÅTT (0.333.0, lifehub.app#1456): alla ser varandras adresser (CP 2026-12-15, #1357), och en rad utan namn har adressen som namn.
 *   Propen tas emot men gör ingenting. Raden under namnet är `medlemmar[].undertext`.
 * @param {boolean} [props.namnLaddas] (0.240.0) Sant medan appen hämtar namn eller adresser till medlemmarna. En rad som ännu saknar båda säger då
 *   "Hämtar namn …" i stället för reserven. CP 2026-11-18: "Namn Saknas skall aldrig finnas inte ens under progress."
 * @param {Readonly<Record<string, { dok?: unknown, vackt?: boolean }>>} [props.agentLage] (cllp/lifehub.app#1543 skiva a) Status och väckning per
 *   agent uid. Utelämnad: agentraderna är som förut, ingen punkt. `vackt` gissas aldrig.
 * @param {ReadonlySet<string>} [props.online] (0.114.0) Vilka medlemmar (userId) som är online. Med den får varje online-medlem en grön
 *   prick på avataren med `aria-label` "<namn> online", och listan sorteras online först, sedan ägare, admin, medlem, och inom varje
 *   grupp på namn. ⛔ Utan propen är ordningen och utseendet som förut: ordningen ur `medlemmar`, ingen prick. En tom mängd är ett svar
 *   ("ingen är online"): sorteringen gäller då ändå, och ingen prick ritas. Agenter har ingen närvaro här och står sist som förut.
 * @param {(m: import("../lib/gruppmedlemmar.js").Gruppmedlem) => ReadonlyArray<import("./OpsAtgardsblad.jsx").Atgard>} [props.medlemsAtgarder]
 *   (cllp/lifehub.app#870 punkt 13) Åtgärderna för en medlem, till exempel Ta bort. Med en icke-tom lista får raden ⋯ (`OpsAtgardsblad`, bara knappen:
 *   inget långtryck, för raden är redan en knapp som öppnar medlemmen). En tom lista ger ingen knapp, så appen avgör per rad vem som får göra vad.
 * @param {import("react").ReactNode} [props.medlemsknapp] (#870 punkt 13) En knapp i medlemmarnas rubrikrad, till exempel Bjud in.
 * @param {import("react").ReactNode} [props.underMedlemmar] (#870 punkt 13) Det som hör till medlemmarna och ska stå direkt under dem, inne i samma
 *   sektion: väntande inbjudningar och gäster. ⛔ Rob 2026-11-17: "Inbjudningarna och medlemmar hamnar för långt ifrån varandra." `children`
 *   står kvar efter sektionen, för det som inte är medlemmar. Riktiga medlems- och agentrader lämnas i medlemmar och agenter så att rubrikens antal och formen följer listan.
 * @param {import("react").ReactNode} [props.medlemslista] (cllp/lifehub.app#1552) Appens egen medlemslista, till exempel `OpsMedlemslista` med rubrik och knapp.
 *   Med den ritar sidan INTE sin egen medlemssektion, på samma plats i ordningen: `medlemmar`, `agenter`, `online`, `medlemsAtgarder`, `agentAtgarder`,
 *   `medlemsknapp`, `underMedlemmar` och `agentLage` gäller bara sidans egen lista och läses då inte. `null` ritar ingen lista alls (till exempel medan appen
 *   laddar). Utelämnad: sidan är som förut.
 * @param {import("react").ReactNode} [props.children] Appens egna sektioner under medlemmarna.
 */
export function OpsGruppSida({ grupp, medlemmar = [], agenter = [], snabbval = [], onTillbaka, onRedigera, onVisaMedlem, onVaxlaAgent, onSkrivTillAgent, agenterHref, installningarHref, installningarEtikett, onNavigate, sprak, etiketter, fore, online, namnLaddas = false, visaAdress: _utgangen = false, medlemsAtgarder, agentAtgarder, medlemsknapp, underMedlemmar, agentLage, medlemslista, children }) {
  const personnamn = usePersonnamn();
  const sprakKontext = useOpsSprak();
  if (!grupp || typeof grupp.id !== "string" || !grupp.id) {
    throw new Error("OpsGruppSida: grupp krävs, med id och namn. En detaljsida utan grupp är en tom sida.");
  }
  if (agenterHref !== undefined && (typeof agenterHref !== "string" || !agenterHref)) {
    throw new Error("OpsGruppSida: agenterHref ska vara modulens adress. En tom länk ser ut som att inställningarna finns kvar på sidan.");
  }
  if (installningarHref !== undefined && (typeof installningarHref !== "string" || !installningarHref.trim())) {
    throw new Error("OpsGruppSida: installningarHref ska vara adressen till gruppens inställningar, eller utelämnas. Ett kugghjul med en tom länk leder ingenstans.");
  }
  if (installningarEtikett !== undefined && (typeof installningarEtikett !== "string" || !installningarEtikett.trim())) {
    throw new Error("OpsGruppSida: installningarEtikett ska vara kugghjulets namn, eller utelämnas för förvalet. Ett kugghjul utan namn är en knapp skärmläsaren inte kan säga något om.");
  }
  if (online !== undefined && (!online || typeof online.has !== "function")) {
    throw new Error("OpsGruppSida: online ska vara en mängd av userId (Set), eller utelämnas. Utan has() går det inte att veta vem som är online, och en lista som låtsades sortera hade sett rätt ut.");
  }
  const t = { .../** @type {Record<keyof typeof ORD_OPSGRUPPSIDA, string>} */ (forvalda(ORD_OPSGRUPPSIDA, sprak ?? sprakKontext)), ...(etiketter ?? {}) };
  const medlemsrubrik = agenter.length > 0 ? (etiketter?.medlemmarMedAi ?? ordet(ORD_OPSGRUPPSIDA, "medlemmarMedAi", sprak ?? sprakKontext)) : t.medlemmar;
  const namn = text(grupp.namn, sprak ?? sprakKontext);
  const kanRedigera = typeof onRedigera === "function" && (grupp.roll === "agare" || grupp.roll === "admin");
  const installningarNamn = installningarEtikett ?? ordet(ORD_OPSGRUPPSIDA, "installningar", sprak ?? sprakKontext);
  const kanVaxlaAgent = !agenterHref && typeof onVaxlaAgent === "function" && grupp.roll === "agare";
  /**
   * ⛔ ORDNINGEN ÄNDRAS BARA MED `online` (0.114.0): online först, sedan ägare, admin, medlem, sedan namn. Utan propen är det `medlemmar` som den är.
   * Namnet som sorteras på är det som visas (`personnamn`), inte uid:t, och sorteringen är svensk (å, ä, ö sist).
   */
  const ROLLORDNING = /** @type {Record<string, number>} */ ({ agare: 0, admin: 1, medlem: 2 });
  const medlemsrader = online
    ? medlemmar
        .map((m) => ({ m, visat: personnamn(m.namn, m.id, m.epost, namnLaddas).text, ar: online.has(m.id) }))
        .sort((a, b) => Number(b.ar) - Number(a.ar) || (ROLLORDNING[a.m.roll] ?? 2) - (ROLLORDNING[b.m.roll] ?? 2) || a.visat.localeCompare(b.visat, "sv"))
        .map((x) => x.m)
    : medlemmar;

  const penna = kanRedigera ? (
    <button
      type="button"
      onClick={onRedigera}
      aria-label={t.redigeraGrupp}
      className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-base border border-line px-3 py-1.5 text-etikett text-ink-secondary transition-colors hover:bg-raised hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <AndraIkon size={16} />
      <span className="max-sm:hidden">{t.redigera}</span>
    </button>
  ) : null;

  // ⛔ (cllp/lifehub.app#1473) GRUPPENS SIDA PÅ TELEFON ÄR EN DETALJ (med `onTillbaka`): skalets smala rad bär tillbaka och gruppens namn, och sidans egen
  // "Tillbaka" ritas inte. Märket och namnet under står kvar, det är sidans innehåll.
  const iDetalj = useOpsDetaljlage(typeof onTillbaka === "function" ? { titel: namn.trim() ? namn : t.tillbaka, onTillbaka, tillbakaEtikett: t.tillbaka } : null);

  return (
    <div className={cx("mx-auto flex w-full max-w-3xl min-w-0 flex-col px-4 pb-6 sm:px-5", iDetalj ? "pt-3" : "pt-6")} data-gruppsida="">
      {onTillbaka && !iDetalj ? (
        <TillbakaKnapp onClick={onTillbaka} etikett={t.tillbaka} className="mb-3 shrink-0 self-start" />
      ) : null}

      <div className="mb-6 flex items-start gap-4" data-gruppsida-rubrik="">
        <OpsIdentity name={namn} seed={grupp.id} imageUrl={grupp.bild || undefined} {...gruppmarkeProps(grupp)} size="xl" />
        <div className="min-w-0 flex-1">
          <h1 className="m-0 text-sida text-ink">{namn}</h1>
          {grupp.beskrivning ? <p className="mt-1 mb-0 text-etikett text-ink-secondary">{grupp.beskrivning}</p> : null}
          {grupp.ort ? (
            <p className="mt-2 mb-0 inline-flex items-center gap-1 text-meta text-ink-muted">
              <PlatsIkon size={14} />
              <span className="sr-only">{t.ort}: </span>
              {grupp.ort}
            </p>
          ) : null}
        </div>
        {installningarHref ? (
          // ⛔ #676: pennan och kugghjulet i en behållare, som verktygens huvud (`inline-flex items-center gap-1`). Bara med propen, så att raden utan den är som förut.
          <span className="inline-flex shrink-0 items-center gap-1" data-gruppsida-knappar="">
            {penna}
            <a
              href={installningarHref}
              onClick={(e) => onNavigate?.(installningarHref, e)}
              aria-label={installningarNamn}
              data-gruppsida-installningar=""
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-base px-2 text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <KugghjulIkon size={22} />
            </a>
          </span>
        ) : (
          penna
        )}
      </div>

      {snabbval.length > 0 ? (
        // ⛔ (cllp/lifehub.app#1232) Kolumnerna följer bredden: en grupp kan ha många verktyg, och de ska inte trängas på en rad. 8.5rem ger två i bredd
        // på telefon och fem i sidans bredaste läge. `auto-fill` och inte `auto-fit`, så att en ensam ruta inte sträcks över hela raden.
        <div className="mb-6 grid grid-cols-[repeat(auto-fill,minmax(min(8.5rem,100%),1fr))] gap-2" data-gruppsida-snabbval="">
          {snabbval.map((s, i) => (
            <button
              // eslint-disable-next-line react/no-array-index-key -- ⛔ snabbval har inget eget id, och listan sorteras inte om under sidans liv.
              key={i}
              type="button"
              onClick={s.onClick}
              aria-label={s.label}
              className="flex min-h-11 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-base bg-raised p-3 text-ink transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span className="flex text-accent [&_svg]:size-5">{s.icon}</span>
              <span className="max-w-full text-center text-meta font-medium break-words hyphens-auto">{s.label}</span>
            </button>
          ))}
        </div>
      ) : null}

      {fore ? <div className="mb-6 min-w-0" data-gruppsida-fore="">{fore}</div> : null}

      {medlemslista !== undefined ? medlemslista : (
        <section className="mb-6" aria-labelledby="gruppsida-medlemmar" data-gruppsida-medlemmar="">
          <div className={cx("mb-2 flex items-center justify-between gap-3", medlemsknapp ? "min-h-11" : null)}>
            <h2 id="gruppsida-medlemmar" className="m-0 flex items-center gap-1.5 text-sektion uppercase text-ink-muted">
              <PersonIkon size={14} />
              {`${medlemsrubrik} (${medlemmar.length + agenter.length})`}
            </h2>
            {medlemsknapp ? <div data-gruppsida-medlemsknapp="" className="shrink-0">{medlemsknapp}</div> : null}
          </div>
          {medlemmar.length + agenter.length === 0 ? (
            <p className="m-0 text-etikett text-ink-muted">{t.inga}</p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {medlemsrader.map((m) => {
                // ⛔ ALDRIG ETT ID SOM NAMN (#218): medlemskapets namn, den inloggades eget, annars adressen (0.234.0, lifehub.app#861), "Hämtar namn …" medan
                // appen hämtar (`namnLaddas`, 0.240.0), annars "Ny medlem". Aldrig "Namn saknas" (CP 2026-11-18).
                const { text: visat, saknas, laddar } = personnamn(m.namn, m.id, m.epost, namnLaddas);
                const rad = (
                  <OpsMedlemsrad
                    name={visat}
                    seed={m.id}
                    imageUrl={m.bild || undefined}
                    ritasSomAgent={m.ritasSomAgent}
                    utseende={m.utseende}
                    roll={m.roll}
                    laddar={laddar}
                    saknas={saknas}
                    undertext={m.undertext || undefined}
                    sprak={sprak}
                    etiketter={{ agare: etiketter?.agare, admin: etiketter?.admin, gast: etiketter?.gast, konto: etiketter?.konto, ai: etiketter?.ai, avstangd: etiketter?.avstangd }}
                    avatarTillagg={
                      online && online.has(m.id) ? (
                        <span role="img" aria-label={`${visat} ${t.online}`} data-online="" className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full bg-success ring-2 ring-canvas" />
                      ) : undefined
                    }
                  />
                );
                const atgarder = medlemsAtgarder ? medlemsAtgarder(m) : [];
                return (
                  <li key={m.id} className={atgarder.length > 0 ? "flex items-center gap-1" : undefined} data-medlemsrad={m.id}>
                    {onVisaMedlem ? (
                      <button
                        type="button"
                        onClick={() => onVisaMedlem(m.id)}
                        className={cx("flex min-h-11 w-full min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-base p-2 text-left transition-colors hover:bg-raised", "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent")}
                      >
                        {rad}
                      </button>
                    ) : (
                      <div className="flex min-h-11 w-full min-w-0 flex-1 items-center gap-3 rounded-base p-2">{rad}</div>
                    )}
                    {atgarder.length > 0 ? <OpsAtgardsblad baraKnapp namn={visat} poster={atgarder} /> : null}
                  </li>
                );
              })}
              {agenter.map((a) => {
                const namnet = a.namn || "Agent";
                const aktiv = a.status === "aktiv";
                const atgarder = [
                  ...(aktiv && onSkrivTillAgent ? [{ id: "skriv-till-agent", etikett: `${t.skrivTill} ${namnet}`, onValj: () => onSkrivTillAgent(a.id) }] : []),
                  ...(agentAtgarder ? agentAtgarder(a) : []),
                ];
                return (
                  <li key={a.id} data-agentrad={a.status} className="flex flex-col gap-1">
                    <div className="flex items-center gap-1">
                      <div className="flex min-h-11 w-full min-w-0 flex-1 items-center gap-3 rounded-base p-2">
                      <OpsMedlemsrad
                        name={namnet}
                        seed={a.id}
                        agent
                        imageUrl={a.bild}
                        utseende={a.utseende}
                        konto={Boolean(a.konto)}
                        roll={a.roll}
                        avstangd={!aktiv}
                        undertext={a.undertext || undefined}
                        agentDok={agentLage?.[a.id]?.dok ?? null}
                        agentVackt={agentLage?.[a.id]?.vackt === true}
                        sprak={sprak}
                    etiketter={{ agare: etiketter?.agare, admin: etiketter?.admin, gast: etiketter?.gast, konto: etiketter?.konto, ai: etiketter?.ai, avstangd: etiketter?.avstangd }}
                      />
                      </div>
                      {atgarder.length > 0 ? <OpsAtgardsblad baraKnapp namn={namnet} poster={atgarder} /> : null}
                    </div>
                    {kanVaxlaAgent ? (
                      <div className="pl-2">
                        <OpsSwitch label={t.agentPa} hint={t.agentPaHjalp} checked={aktiv} onChange={(pa) => onVaxlaAgent({ userId: a.id, status: pa ? "aktiv" : "avstangd" })} />
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
          {underMedlemmar ? <div data-gruppsida-under-medlemmar="" className="mt-3 flex min-w-0 flex-col gap-3">{underMedlemmar}</div> : null}
        </section>
      )}
      {agenterHref ? (
        <a
          href={agenterHref}
          data-agenter-lank=""
          onClick={(e) => onNavigate?.(agenterHref, e)}
          className="mb-6 inline-flex min-h-11 items-center self-start rounded-base text-etikett font-semibold text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {t.agenter}
        </a>
      ) : null}
      {children}
    </div>
  );
}

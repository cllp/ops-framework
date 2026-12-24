import { useId, useState } from "react";
import { useOpsSprak } from "./OpsSprak.jsx";
import { cx } from "../lib/cx.js";
import { text } from "../lib/sprak.js";
import {
  KALENDERIKONER,
  MAX_KALENDERNAMN,
  arkiveraKalender,
  byggGruppkalender,
  byggMinKalender,
  flyttaKalender,
  forvaldKalender,
  kalenderIdUrNamn,
  nastaOrdning,
  utanAvvecklade,
  valjForvald,
} from "../lib/kalendrar.js";
import { valjbara } from "../lib/katalog.js";
import { kalenderIkonKomponent, kalenderikonINamn } from "../lib/kalenderikoner.js";
import { OpsIkonValjare } from "./OpsIkonValjare.jsx";
import { AndraIkon, ArkiveraIkon, ChevronNedIkon, GruppIkon, PlusIkon, TaFramIkon } from "./icons.jsx";
import { KalenderDelning } from "./KalenderDelning.jsx";
import { forvalda } from "../lib/ord.js";
import { OpsButton } from "./OpsButton.jsx";
import { OpsField, OpsInput } from "./OpsField.jsx";
import { OpsIdentity } from "./OpsIdentity.jsx";
import { ORD_OPSFARGVAL, OpsFargval } from "./OpsFargval.jsx";
import { GRUPPKULORFORSLAG, kulorTillFarg } from "../lib/gruppfarg.js";
import { kalenderKulor } from "../lib/kalenderfarg.js";
import { OpsCheckbox } from "./OpsToggle.jsx";

/**
 * Hantera kalendrar: gruppens kalendrar och mina kalendrar (0.37.0, #179 F2).
 *
 * ══ ⛔ SESSIONSTUDIOS "MINA KALENDRAR", GÅNGER TVÅ ═════════════════════════════
 *
 * Förebilden är SS `components/PersonalCalendarsInlineSection.jsx` i kalenderhubben (`views/CalendarHubView.jsx`): ett
 * kort per sektion (`bg-surface rounded border p-5`), rubrik och en rad hjälptext, en rad per kalender med märket
 * (`CalendarMark`, 24 px), namnet och "Förvald" under det, en penna, och "+ Ny kalender" under listan. Redigeraren fälls ut
 * under listan med namn, färg, ikon och "Förvald", och Avbryt / Spara i två lika breda knappar.
 *
 * Tre skillnader mot SS, alla med skäl:
 *   - TVÅ SEKTIONER, INTE EN. SS har bara personliga kalendrar; CP beslutade 2026-09-29 att gruppen också har flera.
 *     Gruppens sektion kommer först, eftersom det är den de flesta poster ligger i.
 *   - ARKIVERA I STÄLLET FÖR RADERA. SS raderar kalendern (`onDelete`, soptunna). Här arkiveras den: posterna i den finns
 *     kvar, och "varför försvann den" har ett svar. Arkiverade ligger under en egen rubrik med "Ta fram".
 *   - ORDNING. SS har `ordning` i modellen men ingen väg att ändra den. Här flyttas en kalender upp eller ned, och den
 *     ordningen är filtrets och "Skapa i".
 *
 * ⛔ "TAS MED I FLÖDET" VISAS INTE ÄN. SS har rutan, men prenumerationsflödet är fas F4 och finns inte. En ruta som
 * sparar något ingenting läser är ett val som inte gör något (arbetsreglernas punkt 5). Fältet `iFlodet` bevaras orört
 * när en kalender sparas.
 *
 * ⛔ INGEN GITHUB-ETIKETT (borttagen 0.129.0, cllp/lifehub.app#303 och #307). Rutan fanns under 0.108.0 till 0.128.0 och kopplade ärenden till en
 * kalender via en etikett på GitHub. Beslutet 2026-10-15 var att kalendern väljs på ärendet: "Vi kan inte binda oss till GitHub så." En
 * kalender som sparades med en etikett bär fältet kvar i databasen, men vyn visar det inte, och nästa sparning tar bort det.
 *
 * ⛔ BARA ÄGARE OCH ADMIN ÄNDRAR GRUPPENS KALENDRAR, OCH DET STÅR UTSKRIVET. Utan rätten ritas gruppens lista utan knappar
 * och med en rad som säger varför, i stället för knappar som regeln sedan nekar. Mina kalendrar ändrar bara ägaren, och
 * det är alltid den som tittar.
 *
 * ⛔ VARJE ÄNDRING SKICKAR BARA DE RADER SOM ÄNDRATS (`onSparaGruppens(rader)`, `onSparaMina(rader)`), ur de rena
 * funktionerna i `lib/kalendrar.js`. Att byta förvald ger två rader, som källan skriver i en batch.
 *
 * @param {object} props
 * @param {ReadonlyArray<import("../lib/kalendrar.js").Gruppkalender>} props.gruppens Den aktiva gruppens kalendrar, också arkiverade.
 * @param {ReadonlyArray<import("../lib/kalendrar.js").MinKalender>} props.mina Mina kalendrar, också arkiverade.
 * @param {string} props.groupId
 * @param {boolean} props.kanAndraGruppens Ägare eller admin i gruppen.
 * @param {(rader: import("../lib/kalendrar.js").Gruppkalender[], sprak: string) => Promise<unknown> | void} props.onSparaGruppens
 * @param {(rader: import("../lib/kalendrar.js").MinKalender[], sprak: string) => Promise<unknown> | void} props.onSparaMina
 * @param {string} [props.gruppNamn] Står i gruppsektionens rubrik ("Alfa AB:s kalendrar"). Utan den "Gruppens kalendrar".
 * @param {string} [props.sprak]
 * @param {Delning} [props.delning] (0.154.0, cllp/lifehub.app#485) Dela en av mina kalendrar med gruppen eller en person, bara för läsning. Med den får varje egen kalender
 *   knappen Dela (dialogen `KalenderDelning`) och raden "Delas med 2" under namnet. Utan den är vyn som förut. Reglerna är `kalenderregelfragment({ kalenderdelningar })`.
 */
export function OpsKalendrar({ gruppens, mina, groupId, kanAndraGruppens, onSparaGruppens, onSparaMina, gruppNamn, sprak: sprakProp, delning }) {
  // ⛔ Språket ur appens `OpsSprakProvider` när appen inte gav ett (0.46.0, cllp/bolag-ops#528).
  const sprakKontext = useOpsSprak();
  const sprak = sprakProp ?? sprakKontext;
  const o = forvalda(ORD_OPSKALENDRARVY, sprak);
  return (
    <div data-ops-kalendrar="" className="flex flex-col gap-5">
      <Sektion
        slag="grupp"
        rubrik={gruppNamn ? o.namnKalendrar.replace("{namn}", gruppNamn) : o.gruppensKalendrar}
        hjalp={o.gruppensHjalp}
        lista={gruppens}
        kanAndra={kanAndraGruppens}
        lasText={o.lasText}
        sprak={sprak}
        // ⛔ En rad som bär ett avvecklat fält (en kalender sparad före 0.129.0, skickad hit ovaliderad) ska gå att spara: fältet släpps här, inte först av skrivvägen som vägrar det.
        bygg={(r) => byggGruppkalender({ ...utanAvvecklade(r), groupId }, sprak)}
        onSpara={onSparaGruppens}
      />
      <Sektion
        slag="mina"
        rubrik={o.minaKalendrar}
        hjalp={forvalda(ORD_OPSKALENDRAR_DELNING, sprak)[delning ? "minaHjalpDelning" : "minaHjalp"]}
        tomText={o.minaTom}
        lista={mina}
        kanAndra
        lasText=""
        sprak={sprak}
        bygg={(r) => byggMinKalender(r, sprak)}
        onSpara={onSparaMina}
        delning={delning}
      />
    </div>
  );
}

/**
 * Orden för delningen i Hantera kalendrar, på båda språken (0.154.0, granskningen av PR 468). `{namn}` är kalenderns namn och `{antal}` hur många den delas med.
 * Resten av vyns ord står i `ORD_OPSKALENDRARVY`.
 */
export const ORD_OPSKALENDRAR_DELNING = {
  dela: { sv: "Dela {namn}", en: "Share {namn}" },
  delasMed: { sv: "Delas med {antal}", en: "Shared with {antal}" },
  forvald: { sv: "Förvald", en: "Default" },
  minaHjalp: { sv: "Dina egna kalendrar syns bara för dig. Poster i dem kan blockera din tillgänglighet.", en: "Your own calendars are visible only to you. Entries in them can block your availability." },
  minaHjalpDelning: {
    sv: "Dina egna kalendrar syns för dig och för dem du delar dem med. Poster i dem kan blockera din tillgänglighet.",
    en: "Your own calendars are visible to you and to those you share them with. Entries in them can block your availability.",
  },
};

/**
 * Vyns ord på båda språken (cllp/lifehub.app#1457). Kalendrarnas och gruppens namn är data och översätts inte.
 */
export const ORD_OPSKALENDRARVY = {
  namnKalendrar: { sv: "{namn}: kalendrar", en: "{namn}: calendars" },
  gruppensKalendrar: { sv: "Gruppens kalendrar", en: "Group calendars" },
  gruppensHjalp: {
    sv: "Gruppens kalendrar syns för alla i gruppen. En händelse hamnar i den förvalda om inget annat väljs.",
    en: "Group calendars are visible to everyone in the group. An event goes into the default one unless you choose another.",
  },
  lasText: { sv: "Bara gruppens ägare och admin ändrar gruppens kalendrar.", en: "Only the group's owners and admins change the group calendars." },
  minaKalendrar: { sv: "Mina kalendrar", en: "My calendars" },
  minaTom: { sv: "Du har inga egna kalendrar ännu.", en: "You have no calendars of your own yet." },
  behoverNamn: { sv: "Kalendern behöver ett namn.", en: "The calendar needs a name." },
  flyttaUpp: { sv: "Flytta upp {namn}", en: "Move {namn} up" },
  flyttaNed: { sv: "Flytta ned {namn}", en: "Move {namn} down" },
  redigera: { sv: "Redigera {namn}", en: "Edit {namn}" },
  arkivera: { sv: "Arkivera {namn}", en: "Archive {namn}" },
  taFram: { sv: "Ta fram {namn}", en: "Restore {namn}" },
  arkiverade: { sv: "Arkiverade ({antal})", en: "Archived ({antal})" },
  nyKalender: { sv: "Ny kalender", en: "New calendar" },
  redigeraKalender: { sv: "Redigera kalender", en: "Edit calendar" },
  kalender: { sv: "Kalender", en: "Calendar" },
  namn: { sv: "Namn", en: "Name" },
  namnExempel: { sv: "Till exempel Styrelsen", en: "For example Board" },
  farg: { sv: "Färg", en: "Colour" },
  forvald: { sv: "Förvald", en: "Default" },
  forvaldHjalp: { sv: "Nya poster hamnar här när inget annat väljs.", en: "New entries go here unless you choose another." },
  avbryt: { sv: "Avbryt", en: "Cancel" },
  skapaKalender: { sv: "Skapa kalender", en: "Create calendar" },
  spara: { sv: "Spara ändringar", en: "Save changes" },
};

/**
 * Delningen av mina kalendrar, som appen ger `OpsKalendrar` (0.154.0). Se `KalenderDelning`.
 * @typedef {object} Delning
 * @property {ReadonlyArray<import("../lib/kalenderdelning.js").Kalenderdelning>} delningar Ägarens delningar (`createKalenderkalla().delningar(uid)`), tom när det inte finns några.
 * @property {{ id: string, namn: string } | null} [grupp] Den aktiva gruppen, för Dela med gruppen.
 * @property {ReadonlyArray<{ uid: string, namn: string }>} [personer] De man kan dela med, vanligen gruppens medlemmar utom en själv.
 * @property {(m: import("../lib/kalenderdelning.js").Kalendermottagare) => string | undefined} [namnFor] Namnet på en mottagare som inte står bland `personer` eller är `grupp`.
 * @property {(kalenderId: string, mottagare: import("../lib/kalenderdelning.js").Kalendermottagare) => Promise<unknown>} onDela
 * @property {(delning: import("../lib/kalenderdelning.js").Kalenderdelning) => Promise<unknown>} onSlutaDela
 */

/**
 * @typedef {{ id: string, namn: any, farg: number | string, ikon: string, ordning: number, forvald: boolean, arkiverad: boolean, iFlodet: boolean }} Kal
 */

/**
 * En sektion: listan, arkiverade och redigeraren.
 * @param {{ slag: "grupp" | "mina", rubrik: string, hjalp: string, tomText?: string, lista: ReadonlyArray<any>, kanAndra: boolean, lasText: string, sprak: string, bygg: (r: Record<string, any>) => any, onSpara: (rader: any[], sprak: string) => Promise<unknown> | void, delning?: Delning }} props
 */
function Sektion({ slag, rubrik, hjalp, tomText, lista, kanAndra, lasText, sprak, bygg, onSpara, delning }) {
  const rubrikId = useId();
  // Kalendern vars Dela-dialog är öppen, eller null. `arkiverad`: dialogen visar bara vem den delas med och Sluta dela.
  const [delar, setDelar] = useState(/** @type {{ id: string, namn: string, arkiverad: boolean } | null} */ (null));
  const od = forvalda(ORD_OPSKALENDRAR_DELNING, sprak);
  const o = forvalda(ORD_OPSKALENDRARVY, sprak);
  /** @param {string} id */
  const antalDelningar = (id) => (delning ? delning.delningar.filter((d) => d.kalenderId === id).length : 0);
  const [utkast, setUtkast] = useState(/** @type {null | { id: string | null, namn: string, farg: number | string, ikon: string, forvald: boolean, forvaldFran: boolean }} */ (null));
  const [upptagen, setUpptagen] = useState(false);
  const [fel, setFel] = useState(/** @type {string | null} */ (null));
  const valbara = /** @type {Kal[]} */ (/** @type {unknown} */ (valjbara(/** @type {any} */ (lista), sprak)));
  const arkiverade = lista.filter((k) => k.arkiverad);
  const forvald = forvaldKalender(/** @type {any} */ (lista));

  /** @param {any[]} rader */
  const spara = async (rader) => {
    if (rader.length === 0) return true;
    setFel(null);
    setUpptagen(true);
    try {
      const byggda = rader.map(bygg);
      // Vyns språk följer med som andra argument, som förut. Sedan 0.129.0 beror ingen mening på det, men signaturen är oförändrad så att appens `(rader, sprak) => ...` inte behöver ändras.
      await onSpara(byggda, sprak);
      return true;
    } catch (e) {
      // ⛔ FELET VISAS, DET SVÄLJS INTE. En kalender som inte sparades och inte säger det ser ut som att knappen inte fungerar.
      setFel(e instanceof Error ? e.message : String(e));
      return false;
    } finally {
      setUpptagen(false);
    }
  };

  const oppnaNy = () => {
    setFel(null);
    // ⛔ En ny kalender får nästa snabbval som kulör (0.238.0), som den förut fick nästa av de sex tonerna: två kalendrar i rad får inte samma färg.
    setUtkast({ id: null, namn: "", farg: kulorTillFarg(GRUPPKULORFORSLAG[lista.length % GRUPPKULORFORSLAG.length].kulor), ikon: KALENDERIKONER[0], forvald: false, forvaldFran: false });
  };
  /** @param {Kal} k */
  const oppnaRedigera = (k) => {
    setFel(null);
    const ar = !!forvald && forvald.id === k.id;
    setUtkast({ id: k.id, namn: text(k.namn, sprak), farg: k.farg, ikon: k.ikon, forvald: ar, forvaldFran: ar });
  };

  const sparaUtkast = async () => {
    if (!utkast) return;
    const namn = utkast.namn.trim();
    if (!namn) {
      setFel(o.behoverNamn);
      return;
    }
    const gammal = utkast.id ? lista.find((k) => k.id === utkast.id) : null;
    // ⛔ SVENSKAN ÄR RESERVEN och krävs av byggaren: en ny gruppkalender som döps på engelska får namnet även på svenska, annars kastar
    // `byggNamn` och kalendern går inte att skapa (cllp/lifehub.app#1457). Ett svenskt namn som redan finns rörs inte.
    const tidigare = gammal && typeof gammal.namn === "object" ? gammal.namn : {};
    const namnFalt = slag !== "grupp" ? namn : sprak !== "sv" && !tidigare.sv ? { sv: namn } : { ...tidigare, [sprak]: namn };
    /** @type {Record<string, any>} */
    const rad = gammal
      ? { ...utanAvvecklade(gammal), namn: namnFalt, farg: utkast.farg, ikon: utkast.ikon }
      : { id: kalenderIdUrNamn(namn, lista), namn: namnFalt, farg: utkast.farg, ikon: utkast.ikon, ordning: nastaOrdning(lista), forvald: false, iFlodet: false, arkiverad: false };
    const med = gammal ? lista.map((k) => (k.id === rad.id ? rad : k)) : [...lista, rad];
    /*
     * ⛔ FÖRVALET RÖRS BARA OM RUTAN ÄNDRATS. En kalender som är förvald för att den står först (härledd, inte lagrad)
     * visar rutan ikryssad, och att spara ett nytt namn på den ska inte skriva `forvald: true` som ingen valde.
     * `valjForvald` svarar med raden själv (med nya namn, färg och ikon ur `med`) och den som var förvald.
     */
    /** @type {any[]} */
    const rader =
      utkast.forvald === utkast.forvaldFran ? [rad] : utkast.forvald ? valjForvald(med, rad.id) : [{ ...rad, forvald: false }];
    if (await spara(rader)) setUtkast(null);
  };

  return (
    <section aria-labelledby={rubrikId} data-kalendersektion={slag} className="rounded-base border border-line bg-surface p-5">
      <h3 id={rubrikId} className="m-0 mb-2 text-rubrik text-ink">
        {rubrik}
      </h3>
      <p className="m-0 mb-4 text-etikett text-ink-secondary">{hjalp}</p>
      {!kanAndra ? <p className="m-0 mb-3 text-meta text-ink-muted" data-las-text="">{lasText}</p> : null}

      {/* ⛔ GRUPPEN ÄR KALENDERN (lane 6 steg F) VAR BESLUTET FRAM TILL 0.119.0, och är ersatt (0.120.0, cllp/lifehub.app#367): varje
          grupp får en standardkalender vid skapandet (`createGroupService({ standardkalender: true })`), och en befintlig får den med
          `createStandardkalenderService`. Skälet: utan en namngiven kalender föll förvalet för en ny händelse på personens egen. Gruppsektionen
          har fortfarande ingen tomrad, för en grupp där en admin arkiverat allt har gjort ett val, och det ska inte se ut som ett fel.
          Egna kalendrar skickar fortfarande tomText, och den ritas. */}
      {valbara.length === 0 && tomText ? <p className="m-0 mb-3 py-2 text-center text-etikett text-ink-muted">{tomText}</p> : null}

      <ul className="m-0 mb-3 flex list-none flex-col gap-2 p-0">
        {valbara.map((k, i) => {
          const namn = text(k.namn, sprak);
          const arForvald = !!forvald && forvald.id === k.id;
          const Ikon = kalenderIkonKomponent(k.ikon);
          const delasMed = antalDelningar(k.id);
          // ⛔ UNDER 768 px STÅR KNAPPARNA PÅ EN EGEN RAD, HÖGERSTÄLLDA (cllp/lifehub.app#1712). Raden bröts förut bara när namnet fått under 64 px
          // (0.154.0), och med fyra knappar kortades namnet till "Styrels…" på en telefon. Som katalogen på samma sida, som staplar sina knappar.
          return (
            <li
              key={k.id}
              data-kalenderrad={k.id}
              className={cx("flex min-w-0 flex-wrap items-center gap-2 rounded-base border bg-canvas p-2", utkast && utkast.id === k.id ? "border-accent" : "border-line")}
            >
              <OpsIdentity name={namn} seed={k.id} kulor={kalenderKulor(k)} icon={Ikon} size="sm" />
              <span className="min-w-0 grow basis-16">
                <span className="block truncate text-etikett text-ink">{namn}</span>
                {arForvald || delasMed > 0 ? (
                  <span className="block text-meta text-ink-muted" data-kalenderrad-marke="">
                    {[arForvald ? od.forvald : "", delasMed > 0 ? od.delasMed.replace("{antal}", String(delasMed)) : ""].filter(Boolean).join(" · ")}
                  </span>
                ) : null}
              </span>
              {kanAndra ? (
                <span className="ml-auto flex shrink-0 basis-full items-center justify-end gap-0.5 md:basis-auto">
                  <IkonKnapp etikett={o.flyttaUpp.replace("{namn}", namn)} disabled={upptagen || i === 0} onClick={() => spara(flyttaKalender(/** @type {any} */ (lista), k.id, -1, sprak))}>
                    <span className="flex rotate-180">
                      <ChevronNedIkon size={16} />
                    </span>
                  </IkonKnapp>
                  <IkonKnapp etikett={o.flyttaNed.replace("{namn}", namn)} disabled={upptagen || i === valbara.length - 1} onClick={() => spara(flyttaKalender(/** @type {any} */ (lista), k.id, 1, sprak))}>
                    <ChevronNedIkon size={16} />
                  </IkonKnapp>
                  {delning ? (
                    <IkonKnapp etikett={od.dela.replace("{namn}", namn)} disabled={upptagen} onClick={() => setDelar({ id: k.id, namn, arkiverad: false })}>
                      <GruppIkon size={16} />
                    </IkonKnapp>
                  ) : null}
                  <IkonKnapp etikett={o.redigera.replace("{namn}", namn)} disabled={upptagen} onClick={() => oppnaRedigera(k)}>
                    <AndraIkon size={16} />
                  </IkonKnapp>
                  <IkonKnapp etikett={o.arkivera.replace("{namn}", namn)} disabled={upptagen} onClick={() => spara([arkiveraKalender(/** @type {any} */ (lista), k.id)])}>
                    <ArkiveraIkon size={16} />
                  </IkonKnapp>
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>

      {arkiverade.length > 0 ? (
        <details className="mb-3" data-arkiverade="">
          <summary className="cursor-pointer text-meta font-medium text-ink-muted">{o.arkiverade.replace("{antal}", String(arkiverade.length))}</summary>
          <ul className="m-0 mt-2 flex list-none flex-col gap-2 p-0">
            {arkiverade.map((k) => {
              const namn = text(k.namn, sprak);
              // ⛔ EN ARKIVERAD KALENDER SOM FORTFARANDE HAR DELNINGAR SÄGER DET (granskningen av PR 468). Den delas inte längre (reglerna släpper inte in posterna),
              // men raderna står kvar tills ägaren slutar dela, och de ska gå att se och stänga härifrån.
              const delasMed = antalDelningar(k.id);
              return (
                <li key={k.id} data-arkiverad-rad={k.id} className="flex min-w-0 items-center gap-2 rounded-base border border-line p-2 opacity-70">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-etikett text-ink-secondary">{namn}</span>
                    {delasMed > 0 ? (
                      <span className="block text-meta text-ink-muted" data-kalenderrad-marke="">
                        {od.delasMed.replace("{antal}", String(delasMed))}
                      </span>
                    ) : null}
                  </span>
                  {delning && delasMed > 0 ? (
                    <IkonKnapp etikett={od.dela.replace("{namn}", namn)} disabled={upptagen} onClick={() => setDelar({ id: k.id, namn, arkiverad: true })}>
                      <GruppIkon size={16} />
                    </IkonKnapp>
                  ) : null}
                  {kanAndra ? (
                    <IkonKnapp etikett={o.taFram.replace("{namn}", namn)} disabled={upptagen} onClick={() => spara([arkiveraKalender(/** @type {any} */ (lista), k.id, false)])}>
                      <TaFramIkon size={16} />
                    </IkonKnapp>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </details>
      ) : null}

      {fel && !utkast ? (
        <p role="alert" className="m-0 mb-3 text-meta text-danger">
          {fel}
        </p>
      ) : null}

      {kanAndra && !utkast ? (
        <button
          type="button"
          onClick={oppnaNy}
          disabled={upptagen}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-base border border-line px-3 text-meta font-medium text-ink-secondary hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50 md:min-h-9"
        >
          <PlusIkon size={14} />
          {o.nyKalender}
        </button>
      ) : null}

      {kanAndra && utkast ? (
        <Redigerare
          utkast={utkast}
          setUtkast={setUtkast}
          upptagen={upptagen}
          fel={fel}
          ny={!utkast.id}
          sprak={sprak}
          onAvbryt={() => {
            setUtkast(null);
            setFel(null);
          }}
          onSpara={sparaUtkast}
        />
      ) : null}

      {delning && delar ? (
        <KalenderDelning
          open
          onOpenChange={(v) => {
            if (!v) setDelar(null);
          }}
          kalender={{ id: delar.id, namn: delar.namn }}
          arkiverad={delar.arkiverad}
          delningar={delning.delningar}
          grupp={delning.grupp ?? null}
          personer={delning.personer ?? []}
          namnFor={delning.namnFor}
          onDela={delning.onDela}
          onSlutaDela={delning.onSlutaDela}
          sprak={sprak}
        />
      ) : null}
    </section>
  );
}

/** @param {{ etikett: string, disabled?: boolean, onClick: () => void, children: import("react").ReactNode }} props */
function IkonKnapp({ etikett, disabled, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={etikett}
      title={etikett}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex size-11 cursor-pointer items-center justify-center rounded-base text-ink-muted transition-colors duration-(--duration-fast) ease-standard hover:bg-raised hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent disabled:cursor-default disabled:opacity-40 md:size-8"
    >
      {children}
    </button>
  );
}

/** Färgrutornas klass, utskriven (Tailwind läser källan som text). @type {Record<number, string>} */
/**
 * Redigeraren: namn, färg, ikon och förvald. SS `PersonalCalendarsInlineSection.jsx:181-288`.
 * @param {{ sprak: string, utkast: { id: string | null, namn: string, farg: number | string, ikon: string, forvald: boolean, forvaldFran: boolean }, setUtkast: (f: (u: any) => any) => void, upptagen: boolean, fel: string | null, ny: boolean, onAvbryt: () => void, onSpara: () => void }} props
 */
function Redigerare({ utkast, setUtkast, upptagen, fel, ny, sprak, onAvbryt, onSpara }) {
  const o = forvalda(ORD_OPSKALENDRARVY, sprak);
  const Ikon = kalenderIkonKomponent(utkast.ikon);
  return (
    <div data-kalenderredigerare="" className="mt-2 flex flex-col gap-3 pt-4">
      <p className="m-0 text-etikett font-medium text-ink-secondary">{ny ? o.nyKalender : o.redigeraKalender}</p>
      {fel ? (
        <p role="alert" className="m-0 text-meta text-danger">
          {fel}
        </p>
      ) : null}
      <div className="flex min-w-0 items-end gap-3">
        <OpsIdentity name={utkast.namn || o.kalender} seed={utkast.id || "ny"} kulor={kalenderKulor({ id: utkast.id || "ny", farg: utkast.farg })} icon={Ikon} size="md" />
        <div className="min-w-0 flex-1">
          <OpsField label={o.namn}>
            <OpsInput value={utkast.namn} onChange={(v) => setUtkast((u) => ({ ...u, namn: v }))} maxLength={MAX_KALENDERNAMN} placeholder={o.namnExempel} />
          </OpsField>
        </div>
      </div>
      {/* ⛔ RAMVERKETS ENDA FÄRGVÄLJARE, I KULÖRLÄGE (0.238.0, cllp/lifehub.app#882). Före 0.238.0 sex rutor med identitetstonerna; en kalender
          som har en av dem visas med tonens kulör och behåller den tills någon väljer en ny (`kalenderfarg.js`). */}
      <div data-kalenderfarg="">
        <OpsField label={o.farg} hint={forvalda(ORD_OPSFARGVAL, sprak).kulorHint}>
          <OpsFargval slag="kulor" value={utkast.farg} onChange={(v) => setUtkast((u) => ({ ...u, farg: v }))} disabled={upptagen} />
        </OpsField>
      </div>
      {/* ⛔ RAMVERKETS ENDA IKONVÄLJARE (0.265.0, CP 2026-11-26: "Skall det inte vara samma som mitt konto?"): sök, förslag ur namnet, senast använda och de vanliga,
          ur samma katalog som grupper och personer. Före 0.265.0 åtta knappar. Ett äldre id visas som sin motsvarighet i katalogen (`kalenderikonINamn`). */}
      <div data-kalenderikon="">
        <OpsIkonValjare vald={kalenderikonINamn(utkast.ikon)} onIkon={(n) => setUtkast((u) => ({ ...u, ikon: n }))} namn={utkast.namn} sprak={sprak === "en" ? "en" : "sv"} disabled={upptagen} />
      </div>
      <OpsCheckbox label={o.forvald} hint={o.forvaldHjalp} checked={utkast.forvald} disabled={upptagen} onChange={(v) => setUtkast((u) => ({ ...u, forvald: v }))} />
      <div className="flex gap-2 pt-1">
        <div className="flex-1">
          <OpsButton variant="secondary" fullWidth disabled={upptagen} onClick={onAvbryt}>
            {o.avbryt}
          </OpsButton>
        </div>
        <div className="flex-1">
          <OpsButton variant="primary" fullWidth busy={upptagen} disabled={!utkast.namn.trim()} onClick={onSpara}>
            {ny ? o.skapaKalender : o.spara}
          </OpsButton>
        </div>
      </div>
    </div>
  );
}

import { useId, useMemo, useRef, useState } from "react";
import { cx } from "../lib/cx.js";
import { forvalDeltagande, giltigTidpunkt, harSlutat, langdText, minuterMellan, planeradTid, sammanstallDeltagande } from "../lib/deltagande.js";
import { forvalda } from "../lib/ord.js";
import { BockIkon } from "./icons.jsx";
import { OpsButton } from "./OpsButton.jsx";
import { ritasRadenSomAgent } from "../lib/agentutseende.js";
import { OpsIdentity } from "./OpsIdentity.jsx";
import { OpsModal } from "./OpsModal.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { OpsTimePicker } from "./OpsTimePicker.jsx";
import { OpsVantar } from "./OpsVantar.jsx";
import { usePersonnamn } from "./usePersonnamn.js";

/**
 * Orden i "Vilka var med?" (0.285.0, cllp/lifehub.app#1067). Sammanställningens ord ("Genomförd", "av", "tim") står i `ORD_DELTAGANDE`, så att ytan och
 * agentens mening säger samma sak.
 * @type {import("../lib/ord.js").Ordbok}
 */
export const ORD_OPSDELTAGANDE = {
  rubrik: { sv: "Vilka var med?", en: "Who took part?" },
  beskrivning: { sv: "Tryck på den som inte stämmer.", en: "Tap anyone who doesn't match." },
  andra: { sv: "Ändra", en: "Change" },
  andraTid: { sv: "Ändra tid", en: "Change time" },
  fran: { sv: "Från", en: "From" },
  till: { sv: "Till", en: "To" },
  timme: { sv: "Timme", en: "Hour" },
  minut: { sv: "Minut", en: "Minute" },
  varMed: { sv: "Var med", en: "Took part" },
  varInteMed: { sv: "Var inte med", en: "Did not take part" },
  raknare: { sv: "{var} av {av} var med", en: "{var} of {av} took part" },
  spara: { sv: "Spara", en: "Save" },
  sparar: { sv: "Sparar…", en: "Saving…" },
  avbryt: { sv: "Avbryt", en: "Cancel" },
  stang: { sv: "Stäng", en: "Close" },
  hamtar: { sv: "Hämtar vilka som var med", en: "Loading who took part" },
  sparadesInte: { sv: "Det sparades inte", en: "It was not saved" },
  tidSaknas: { sv: "Välj när det började och slutade.", en: "Choose when it started and ended." },
  slutForeStart: { sv: "Slutet måste vara efter början.", en: "The end must be after the start." },
  ingaPersoner: { sv: "Ingen att pricka av.", en: "No one to mark." },
  gast: { sv: "Gäst", en: "Guest" },
};

/** Nu som väggklocka `YYYY-MM-DDTHH:MM`, i webbläsarens zon. */
function nuLokalt() {
  const d = new Date();
  const t = (/** @type {number} */ n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${t(d.getMonth() + 1)}-${t(d.getDate())}T${t(d.getHours())}:${t(d.getMinutes())}`;
}

/**
 * Vilka som var med på en händelse, och hur länge (0.285.0, cllp/lifehub.app#1067 skiva 1). Modellen står i `lib/deltagande.js`.
 *
 * ══ ⛔ VAD SOM SYNS, OCH NÄR ═══════════════════════════════════════════════════════════════════════════════════
 *
 *   - FÖRE SLUTET: ingenting. Det finns inget att säga om en träff som inte har varit (`harSlutat`).
 *   - EFTER SLUTET, INGET UTFALL: för den som får rapportera en knapp "Vilka var med?". För alla andra raden "Ingen har fyllt i vilka som var med än"
 *     (regel 5: tomt är ett svar, inte en tom yta).
 *   - MED UTFALL: "Genomförd, 7 av 9, 2 tim" (`sammanstallDeltagande`), och Ändra för den som får rapportera.
 *
 * ══ ⛔ INGET ÖPPET FORMULÄR PÅ SIDAN (skillen interaktionsdesign, avsnitt 3) ═══════════════════════════════════════
 *
 * Listan och tiden står i en dialog bakom knappen. Sidan visar vad som hände, dialogen visar det som sparas. I dialogen är de som svarat Kommer
 * förvalda (eller det som redan sparats), och varje rad är ETT tryck som byter mellan Var med och Var inte med. Tiden är den planerade, som en rad
 * med Ändra tid bakom sig; först då syns väljarna. Har händelsen ingen planerad längd (heldag, ingen Till) står väljarna öppna, eftersom det inte
 * finns något förval att visa. Ett vanligt tillfälle är ett tryck på Spara.
 *
 * ⛔ SPARA VÄNTAR MED VERB ("Sparar…"), låst mot dubbeltryck, och ett fel står vid knappen med dialogen kvar öppen (avsnitt 7).
 *
 * ⛔ KNAPPEN SYNS BARA FÖR DEN SOM FÅR (`kanRapportera`), men det är regeln som skyddar (`handelseregelfragment({ deltagande })`). Appen avgör
 * `kanRapportera` på samma sätt som regeln: gruppens admin eller den som skapade händelsen.
 *
 * @param {object} props
 * @param {import("../lib/handelsemodell.js").Handelsetid & { utfall?: { start: string, slut: string } | null }} props.handelse Händelsens tid och utfall.
 * @param {ReadonlyArray<{ id: string, namn?: string, epost?: string, gast?: boolean, typ?: string, ritasSomAgent?: true, bild?: string, utseende?: import("../lib/agentutseende.js").Agentutseende }>} props.personer De som kunde vara med: gruppens medlemmar som
 *   händelsen gäller och gästerna, `id` är uid eller gästens `g_`-id. En person som redan har en rad men inte står här följer ändå med (`forvalDeltagande`).
 * @param {ReadonlyArray<{ id: string, deltog: boolean }> | null} props.rader Raderna ur `createDeltagandekalla().lista`. `null`: de läses ännu.
 * @param {ReadonlyArray<{ id: string, svar: string }>} [props.svar] Svaren ur `createSvarskalla().lista`, för förvalet.
 * @param {boolean} [props.kanRapportera] Den som tittar är gruppens admin eller skapade händelsen.
 * @param {(val: { deltog: Map<string, boolean>, start: string, slut: string }) => Promise<unknown>} [props.onSpara] Normalt
 *   `createDeltagandekalla().spara(hid, { ...val, skapare })`. Krävs med `kanRapportera`.
 * @param {string} [props.nu] Väggklocka `YYYY-MM-DDTHH:MM`. Förval nu, i webbläsarens zon.
 * @param {string} [props.sprak] `sv` eller `en`. Utelämnat: språket ur `OpsSprakProvider`.
 */
export function OpsDeltagande({ handelse, personer, rader, svar = [], kanRapportera = false, onSpara, nu, sprak: sprakProp }) {
  const sprakKontext = useOpsSprak();
  const sprak = sprakProp ?? sprakKontext;
  const ord = forvalda(ORD_OPSDELTAGANDE, sprak);
  if (kanRapportera && typeof onSpara !== "function") throw new Error("OpsDeltagande: kanRapportera kräver onSpara. En knapp som inte kan spara är en död knapp.");
  const [oppen, setOppen] = useState(false);
  const rubrikId = useId();
  const klocka = nu ?? nuLokalt();
  const utfall = handelse?.utfall ?? null;
  const arSlut = harSlutat(handelse, klocka);
  if (!utfall && !arSlut) return null;

  /** @type {import("react").ReactNode} */
  let innehall;
  if (rader === null) {
    innehall = <OpsVantar text={ord.hamtar} storlek="sm" />;
  } else if (utfall) {
    const s = sammanstallDeltagande({ rader, utfall, sprak });
    innehall = (
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-etikett font-medium text-ink" data-deltagande-sammanstallning="">
          <BockIkon size={16} />
          {s.text}
        </span>
        {kanRapportera ? (
          <OpsButton size="sm" variant="ghost" onClick={() => setOppen(true)}>
            {ord.andra}
          </OpsButton>
        ) : null}
      </div>
    );
  } else if (kanRapportera) {
    innehall = (
      <OpsButton size="sm" variant="secondary" onClick={() => setOppen(true)}>
        {ord.rubrik}
      </OpsButton>
    );
  } else {
    innehall = (
      <p className="m-0 text-etikett text-ink-muted" data-deltagande-tomt="">
        {sammanstallDeltagande({ rader, utfall: null, sprak }).text}
      </p>
    );
  }

  // ⛔ KNAPPEN ÄR RUBRIKEN NÄR DEN STÅR ENSAM. En rubrik "Vilka var med?" över en knapp med samma ord säger samma sak två gånger (skillen, avsnitt 2).
  const baraKnapp = rader !== null && !utfall && kanRapportera;
  return (
    <section aria-labelledby={baraKnapp ? undefined : rubrikId} aria-label={baraKnapp ? ord.rubrik : undefined} data-ops-deltagande="" className="flex flex-col items-start gap-2">
      {baraKnapp ? null : (
        <span id={rubrikId} className="text-rubrik text-ink">
          {ord.rubrik}
        </span>
      )}
      {innehall}
      {kanRapportera && oppen && rader !== null && onSpara ? (
        <DeltagandeDialog handelse={handelse} personer={personer} rader={rader} svar={svar} onSpara={onSpara} onStang={() => setOppen(false)} ord={ord} sprak={sprak} />
      ) : null}
    </section>
  );
}

/**
 * Dialogen: listan med ett tryck per person, tiden och Spara. Monteras när den öppnas, så att förvalet räknas om ur det som står nu.
 * @param {{ handelse: any, personer: ReadonlyArray<{ id: string, namn?: string, epost?: string, gast?: boolean, typ?: string, ritasSomAgent?: true, bild?: string, utseende?: import("../lib/agentutseende.js").Agentutseende }>, rader: ReadonlyArray<{ id: string, deltog: boolean }>, svar: ReadonlyArray<{ id: string, svar: string }>,
 *   onSpara: (val: { deltog: Map<string, boolean>, start: string, slut: string }) => Promise<unknown>, onStang: () => void, ord: Record<string, string>, sprak: string }} props
 */
function DeltagandeDialog({ handelse, personer, rader, svar, onSpara, onStang, ord, sprak }) {
  const personnamn = usePersonnamn();
  const felId = useId();
  const plan = planeradTid(handelse);
  const fore = handelse.utfall ?? plan;
  const startdag = String(handelse.datum ?? "");
  const slutdag = typeof handelse.slutDatum === "string" && handelse.slutDatum > startdag ? handelse.slutDatum : startdag;
  const [deltog, setDeltog] = useState(() => forvalDeltagande({ personer, svar, rader }));
  const [start, setStart] = useState(/** @type {string | undefined} */ (fore ? fore.start : undefined));
  const [slut, setSlut] = useState(/** @type {string | undefined} */ (fore ? fore.slut : undefined));
  const [visaTid, setVisaTid] = useState(!fore);
  const [fel, setFel] = useState(/** @type {string | null} */ (null));
  const [sparar, setSparar] = useState(false);
  const pagar = useRef(false);

  // ⛔ PERSONERNA I LISTANS ORDNING, OCH DE SOM BARA HAR EN RAD SIST. Namnet på den som inte längre står i listan kommer ur `personnamn`.
  const lista = useMemo(() => {
    const kanda = new Map(personer.map((p) => [p.id, p]));
    return [...deltog.keys()].map((id) => kanda.get(id) ?? { id });
  }, [personer, deltog]);
  const antalMed = [...deltog.values()].filter(Boolean).length;

  const tidFel = !start || !slut ? ord.tidSaknas : slut <= start ? ord.slutForeStart : null;
  /** @param {string} dag @param {string | undefined} hhmm */
  const tidpunkt = (dag, hhmm) => (hhmm ? `${dag}T${hhmm}` : undefined);
  /** @param {string | undefined} t */
  const klockslag = (t) => (t ? t.slice(11, 16) : undefined);

  async function spara() {
    if (pagar.current) return;
    if (tidFel || !start || !slut) {
      setVisaTid(true);
      setFel(tidFel);
      return;
    }
    pagar.current = true;
    setFel(null);
    setSparar(true);
    try {
      await onSpara({ deltog: new Map(deltog), start, slut });
      onStang();
    } catch (e) {
      setFel(`${ord.sparadesInte}: ${e instanceof Error && e.message ? e.message : String(e)}`);
    } finally {
      pagar.current = false;
      setSparar(false);
    }
  }

  const tidrad =
    start && slut && giltigTidpunkt(start) && giltigTidpunkt(slut) && slut > start
      ? `${start.slice(0, 10) === slut.slice(0, 10) ? klockslag(start) : start.replace("T", " ")} ${ord.till.toLowerCase()} ${start.slice(0, 10) === slut.slice(0, 10) ? klockslag(slut) : slut.replace("T", " ")}, ${langdText(minuterMellan(start, slut), sprak)}`
      : null;

  return (
    <OpsModal
      open
      onOpenChange={(o) => {
        if (!o && !sparar) onStang();
      }}
      title={ord.rubrik}
      description={ord.beskrivning}
      closeLabel={ord.stang}
      size="sm"
      footer={
        <>
          <OpsButton variant="ghost" disabled={sparar} onClick={onStang}>
            {ord.avbryt}
          </OpsButton>
          <OpsButton variant="primary" busyLabel={ord.sparar} onClick={() => spara()}>
            {ord.spara}
          </OpsButton>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2" data-deltagande-tid="">
          {tidrad ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-etikett text-ink" data-deltagande-tidrad="">
                {tidrad}
              </span>
              {!visaTid ? (
                <OpsButton size="sm" variant="ghost" onClick={() => setVisaTid(true)}>
                  {ord.andraTid}
                </OpsButton>
              ) : null}
            </div>
          ) : null}
          {visaTid ? (
            <div className="flex flex-wrap gap-4" data-deltagande-tidval="">
              <span className="flex flex-col gap-1">
                <span className="text-etikett font-medium text-ink">{ord.fran}</span>
                <OpsTimePicker value={klockslag(start)} onChange={(t) => setStart(tidpunkt(startdag, t))} timAriaLabel={`${ord.fran}, ${ord.timme}`} minutAriaLabel={`${ord.fran}, ${ord.minut}`} />
              </span>
              <span className="flex flex-col gap-1">
                <span className="text-etikett font-medium text-ink">{ord.till}</span>
                <OpsTimePicker value={klockslag(slut)} onChange={(t) => setSlut(tidpunkt(slutdag, t))} timAriaLabel={`${ord.till}, ${ord.timme}`} minutAriaLabel={`${ord.till}, ${ord.minut}`} />
              </span>
            </div>
          ) : null}
        </div>

        {lista.length === 0 ? (
          <p className="m-0 text-etikett text-ink-muted">{ord.ingaPersoner}</p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-1 p-0" data-deltagande-lista="">
            {lista.map((p) => {
              const med = deltog.get(p.id) === true;
              const { text: visat, saknas } = p.gast ? { text: p.namn || ord.gast, saknas: false } : personnamn(p.namn, p.id, p.epost);
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    aria-pressed={med}
                    data-deltagande-rad={p.id}
                    onClick={() => setDeltog((f) => new Map(f).set(p.id, !med))}
                    className={cx(
                      "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-base border p-2 text-left transition-colors duration-(--duration-fast) ease-standard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                      med ? "border-accent/30 bg-accent-subtle" : "border-line bg-surface",
                    )}
                  >
                    <OpsIdentity name={visat} seed={p.id} size="avatar" imageUrl={ritasRadenSomAgent(p) ? p.bild || undefined : undefined} agent={ritasRadenSomAgent(p)} utseende={p.utseende} />
                    <span className="min-w-0 flex-1 truncate text-etikett font-medium text-ink" data-namn-saknas={saknas ? "" : undefined}>
                      {visat}
                      {p.gast && p.namn ? <span data-gast-markning="" className="ml-2 rounded-full bg-sunken px-2 py-0.5 text-meta font-medium text-ink-secondary">{ord.gast}</span> : null}
                    </span>
                    <span className={cx("inline-flex shrink-0 items-center gap-1 text-meta", med ? "text-ink" : "text-ink-muted")}>
                      {med ? <BockIkon size={14} /> : null}
                      {med ? ord.varMed : ord.varInteMed}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <p className="m-0 text-meta text-ink-secondary" data-deltagande-raknare="" aria-live="polite">
          {ord.raknare.replace("{var}", String(antalMed)).replace("{av}", String(deltog.size))}
        </p>
        {fel ? (
          <p id={felId} role="alert" className="m-0 text-etikett text-danger wrap-anywhere" data-deltagande-fel="">
            {fel}
          </p>
        ) : null}
      </div>
    </OpsModal>
  );
}

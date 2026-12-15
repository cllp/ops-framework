import { useId, useRef, useState } from "react";
import { cx } from "../lib/cx.js";
import { KULORKLASS, kalenderKulor } from "../lib/kalenderfarg.js";
import { kulorStil } from "../lib/gruppfarg.js";
import { forvalda } from "../lib/ord.js";
import { BockIkon } from "./icons.jsx";
import { OpsSprakProvider, useOpsSprak } from "./OpsSprak.jsx";
import { OpsAtgardsblad } from "./OpsAtgardsblad.jsx";
import { OpsSegmented } from "./OpsSegmented.jsx";
import { KORTKOMMANDO, LANGTRYCK_KLASS, useLangtryck } from "./useLangtryck.js";

/**
 * Listans egna ord på båda språken (0.151.0). Före 0.151.0 stod de som svenska litteraler i JSX; nu bor de här, och appens egna ord (sektionernas namn, kalendrarnas namn och märken)
 * är fortfarande appens och passerar orörda. `{namn}` byts mot kalenderns namn.
 *
 * ⛔ 0.323.0 (cllp/lifehub.app#1342): "Alla kalendrar" är länken Visa alla på rubrikens rad, och sektionerna heter Gruppens och Mina i liten metatext, utan versaler.
 * De gamla långa namnen ("Gruppens kalendrar", "Mina kalendrar") är fortfarande det appen deklarerar, och de binds till samma sektion (`SEKTIONSNYCKEL`).
 */
export const ORD_OPSKALENDERLISTA = {
  rubrik: { sv: "Kalendrar", en: "Calendars" },
  visaAlla: { sv: "Visa alla", en: "Show all" },
  gruppens: { sv: "Gruppens", en: "Group" },
  mina: { sv: "Mina", en: "Mine" },
  minaTom: { sv: "Du har inga egna kalendrar ännu.", en: "You have no calendars of your own yet." },
  visasSom: { sv: "Visas som", en: "Shown as" },
  visningFor: { sv: "Visning för {namn}", en: "Display for {namn}" },
  handelser: { sv: "Händelser", en: "Events" },
  ram: { sv: "Ram", en: "Frame" },
  bada: { sv: "Båda", en: "Both" },
  visaBara: { sv: "Visa bara den här", en: "Show only this" },
  visaSomForut: { sv: "Visa som förut", en: "Show as before" },
  tips: { sv: "Tryck för att visa eller dölja. Håll in en kalender för Visa bara den här och hur den visas.", en: "Tap to show or hide. Press and hold a calendar for Show only this and how it is shown." },
  tipsEn: { sv: "Tryck för att visa eller dölja. Håll in kalendern för hur den visas.", en: "Tap to show or hide. Press and hold the calendar for how it is shown." },
  tipsMus: { sv: "Klicka för att visa eller dölja. Högerklicka eller välj ⋮ för Visa bara den här och hur kalendern visas.", en: "Click to show or hide. Right-click or choose ⋮ for Show only this and how the calendar is shown." },
  tipsMusEn: { sv: "Klicka för att visa eller dölja. Högerklicka eller välj ⋮ för hur kalendern visas.", en: "Click to show or hide. Right-click or choose ⋮ for how the calendar is shown." },
  kontoFelLas: { sv: "Valen gick inte att hämta från kontot. Det som visas är från den här enheten.", en: "Your choices could not be fetched from your account. What you see is from this device." },
  kontoFelSkriv: { sv: "Valet sparades inte på kontot. Det gäller på den här enheten tills det lyckas.", en: "Your choice was not saved to your account. It applies on this device until it succeeds." },
  kontoFelForManga: { sv: "För många val sparade. De får inte plats på kontot och gäller bara på den här enheten. Välj Visa alla för att börja om.", en: "Too many choices saved. They do not fit on your account and apply only on this device. Choose Show all to start over." },
  forsokIgen: { sv: "Försök igen", en: "Try again" },
};

/**
 * De uttryckliga namnen på standardsektionerna, som appen deklarerar (lifehub.app `kalendersektioner`). De binds till standardsektionerna (`SEKTIONSNYCKEL`), och rubriken
 * som ritas är det korta namnet på listans språk (Gruppens, Mina).
 */
const GAMLA_SEKTIONSNAMN = { gruppens: ["Gruppens kalendrar", "Group calendars"], mina: ["Mina kalendrar", "My calendars"] };

/**
 * Listan Kalendrar (0.134.0, cllp/lifehub.app#402): EN rad per kalender med färgprick, namn och en bock när den syns. Rubriken Kalendrar och länken Visa alla står överst.
 *
 * ══ ⛔ 0.323.0: UTAN INRE RUTA, UTAN VERSALER, OCH EN RAD PER KALENDER (CP 2026-12-15, cllp/lifehub.app#1342: "Bygg båda") ═══════
 *
 * CP:s skärmbild av filterbladet: listan låg i en egen ruta med ram, sektionerna stod i versaler (GRUPPENS KALENDRAR), raden "Alla kalendrar" stod överst, och under varje kalender
 * stod en egen rad "Visa bara den här", som gjorde listan dubbelt så hög. Under den valda stod "Visas som Händelser ⌄". CP: "när man skall välja kalendrar behöver designas om."
 * Skissen han godkände (`docs/skiss/kalendervalet/kalendrar.png`):
 *   - Rubriken Kalendrar som bladets andra rubriker, och länken **Visa alla** till höger på samma rad. Den gör det raden Alla kalendrar gjorde (`syn.aterstall`).
 *   - Sektionerna i liten metatext: Gruppens, Mina, och appens egna namn ("Från Mitt konto") som de är.
 *   - En rad per kalender: prick, namn, en undertext (appens märke och, när kalendern syns, hur den visas) och en ruta till höger. Ett tryck visar eller döljer.
 *   - **Visa bara den här** och **hur kalendern visas** ligger i radens meny (`OpsAtgardsblad`), som öppnas med ramverkets långtryck (`useLangtryck`), högerklick, Shift+F10
 *     och ⋮. ⋮ syns från 768 px. Under 768 px är den dold för ögat men finns för skärmläsaren och för tangentbordet, och syns när den får fokus från tangentbordet.
 *   - En rad längst ned som säger hur det går till.
 *
 * ══ ⛔ DEN ERSÄTTER "VISA BARA" OCH KALENDERLAGREN, INTE BARA KOMPLETTERAR DEM ═══════════════════════════════════════
 *
 * Till 0.133.0 betydde ett tryck på en kalender i väljaren "visa bara den", och valet sparades inte alls. Samtidigt matade appen in samma
 * Apple-kalender en andra gång som ett LAGER, med ett eget val som sparades någon annanstans. CP 2026-10-20: "Kaka på kaka. Det är allvarliga
 * saker som skall fixas." Nu är varje kalender en rad, raden har en ruta, och rutan är det enda som avgör om kalendern syns. Ett tryck
 * på en rad slår AV den (och på igen), aldrig "visa bara denna".
 *
 * ⛔ INGEN RÅ KRYSSRUTA. Raden är en knapp med `role="checkbox"` och `aria-checked`: hela raden är träffytan (minst 44 px), och rutan till höger är ritad.
 * En `<input type="checkbox">` hade betytt något som sparas senare (`OpsCheckbox`); här slår trycket om direkt, som förut.
 *
 * ⛔ RAMVERKET KÄNNER INGA SEKTIONER. Appen skickar `sektion` per kalender ("Gruppens kalendrar", "Mina kalendrar", "Från Mitt konto", "Ärenden"), och
 * ordningen är raderna första uppträdande, utom att gruppens kommer före mina när appen inte skickat `sektioner`. En sektion utan rader ritas bara
 * om appen gett den en `tomText` (arbetsreglernas punkt 5: tomt är ett svar), och aldrig som en rubrik utan något under.
 *
 * @param {object} props
 * @param {ReadonlyArray<import("./OpsCalendar.jsx").KalenderVal>} props.kalendrar
 * @param {ReturnType<typeof import("../lib/useKalenderSynlighet.js").useKalenderSynlighet>} props.syn
 * @param {ReadonlyArray<{ namn: string, tomText?: string }>} [props.sektioner] Ordningen och tomtexterna. Utan den: gruppens, mina, resten.
 * @param {import("react").ReactNode} [props.efter] Raden Hantera kalendrar.
 * @param {string} [props.sprak] Förval språket ur `OpsSprakProvider`.
 * @param {string} [props.rubrik] (0.323.0) Rubriken på raden med Visa alla. Förval "Kalendrar".
 *
 * ══ ⛔ VISA BARA DEN HÄR: I RADENS MENY, OCH MENYN NÅS UTAN GEST (0.151.0, 0.323.0) ══════════════════════════════════
 *
 * "Visa bara den här" gör raden ensam synlig och döljer de andra; samma val på en rad som redan är ensam heter "Visa som förut" och tar tillbaka valen som gällde före
 * (`useKalenderSynlighet().visaBara`). Till 0.322.0 gjorde långtrycket det direkt, och en knapp stod under raden. Nu öppnar långtrycket menyn med båda valen, så att gesten
 * gör samma sak på varje rad i ramverket (`RadGester`, Biblioteket, chatten).
 * ⛔ LÅNGTRYCK FINNS INTE MED MUS OCH INTE MED TANGENTBORD, och en funktion som bara nås med en gest är inte nåbar. Därför: Shift+F10 och högerklick på raden öppnar samma meny
 * (kroken har båda), och ⋮ öppnar den med ett klick och med skärmläsaren.
 * ⛔ MED EN ENDA KALENDER FINNS INGET "VISA BARA": det betyder ingenting när det inte finns någon annan. Menyn har då bara hur kalendern visas.
 */
export function OpsKalenderLista({ kalendrar, syn, sektioner, efter, sprak: sprakProp, rubrik }) {
  const kontext = useOpsSprak();
  const sprak = sprakProp ?? kontext;
  const o = /** @type {Record<keyof typeof ORD_OPSKALENDERLISTA, string>} */ (forvalda(ORD_OPSKALENDERLISTA, sprak));
  const id = useId();
  const grupper = sektionerFor(kalendrar, sektioner, o);
  // ⛔ RADENS MENY TALAR LISTANS SPRÅK. `OpsAtgardsblad` läser språket ur providern, och Kalender skickar sitt eget (`locale`) till listan: utan en provider här hade ⋮ hetat
  // "Åtgärder för ..." i en engelsk kalender.
  return (
    <OpsSprakProvider sprak={sprak}>
    <section data-kalenderlista="" aria-labelledby={`${id}-rubrik`} className="flex flex-col">
      <div data-kalenderlista-rubrik="" className="flex items-center justify-between gap-3 px-2">
        <h3 id={`${id}-rubrik`} className="m-0 text-meta font-medium text-ink-muted">
          {rubrik || o.rubrik}
        </h3>
        {/* ⛔ VISA ALLA GÖR DET DEN SÄGER (granskningen av PR 743): varje kalender syns, också de som är av från start (Ärenden). Raden "Alla kalendrar" gick tillbaka till
            förvalen (`aterstall`), och då syntes inte en kalender som var av från start. Den är alltid tryckbar: ett tryck när allt redan syns ändrar ingenting. */}
        <button
          type="button"
          data-visa-alla=""
          onClick={syn.visaAlla}
          className="-mr-2 inline-flex min-h-11 cursor-pointer items-center rounded-base px-2 text-etikett font-medium text-accent transition-colors duration-(--duration-fast) ease-standard hover:bg-accent-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:min-h-8"
        >
          {o.visaAlla}
        </button>
      </div>
      {/* ⛔ FELET SYNS (punkt 5): ett val som inte sparades på kontot ser annars ut som ett som gjorde det, och personen ser det först på en annan enhet. */}
      {syn.kontoFel ? (
        <div role="alert" data-kalender-kontofel={syn.kontoFel} className="mx-2 my-1 flex flex-col items-start gap-1 rounded-base border border-danger/40 px-3 py-2 text-etikett text-ink">
          <p className="m-0">{syn.kontoFel === "las" ? o.kontoFelLas : syn.kontoFel === "formanga" ? o.kontoFelForManga : o.kontoFelSkriv}</p>
          {/* Försök igen hjälper inte när valen inte ryms: det som hjälper är färre val. */}
          {syn.kontoFel === "formanga" ? null : (
            <button
              type="button"
              data-kontofel-igen=""
              onClick={syn.sparaIgen}
              className="inline-flex min-h-11 cursor-pointer items-center rounded-base px-2 text-etikett font-medium text-accent underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:min-h-8"
            >
              {o.forsokIgen}
            </button>
          )}
        </div>
      ) : null}
      {grupper.map((g, i) => (
        <div key={g.namn} role="group" aria-labelledby={`${id}-sektion-${i}`} data-kalendersektion={g.namn} className="mt-3 flex flex-col">
          {/* ⛔ SEKTIONEN ÄR LITEN METATEXT (0.323.0): inga versaler och ingen fetstil. Fyra versala rubriker i ett blad gör att ingen av dem syns (interaktionsdesign, avsnitt 2). */}
          <p id={`${id}-sektion-${i}`} className="m-0 px-2 pb-1 text-meta text-ink-muted">
            {g.namn}
          </p>
          {g.rader.length > 0 ? (
            g.rader.map((k) => <Kalenderrad key={k.id} k={k} syn={syn} o={o} />)
          ) : (
            <p data-kalendersektion-tom="" className="m-0 px-2 py-1.5 text-meta text-ink-muted">
              {g.tomText}
            </p>
          )}
        </div>
      ))}
      {kalendrar.length > 0 ? (
        // ⛔ TVÅ FORMER AV RADEN (granskningen av PR 743): under 768 px är fingret vägen och långtrycket finns, från 768 px håller musen inte in (`utanMus`) och vägen är högerklick eller ⋮.
        // Samma brytpunkt som ⋮ syns vid. Den form som inte gäller är `display: none` och läses inte upp.
        <p data-kalenderlista-tips="" className="m-0 mt-3 px-2 text-meta text-ink-muted">
          <span className="md:hidden">{syn.kanVisaBara ? o.tips : o.tipsEn}</span>
          <span className="max-md:hidden">{syn.kanVisaBara ? o.tipsMus : o.tipsMusEn}</span>
        </p>
      ) : null}
      {efter}
    </section>
    </OpsSprakProvider>
  );
}

/**
 * En kalender: prick, namn, undertext och en ruta till höger. Långtryck, högerklick, Shift+F10 och ⋮ öppnar radens meny.
 *
 * @param {object} props
 * @param {import("./OpsCalendar.jsx").KalenderVal} props.k
 * @param {ReturnType<typeof import("../lib/useKalenderSynlighet.js").useKalenderSynlighet>} props.syn
 * @param {Record<keyof typeof ORD_OPSKALENDERLISTA, string>} props.o
 */
function Kalenderrad({ k, syn, o }) {
  const id = useId();
  const syns = syn.arSynlig(k.id);
  const visning = syn.visning(k.id);
  const ensam = syn.arEnsam(k.id);
  const radRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  // Rutan, dit fokus går när menyn stängs efter Shift+F10 eller ett långtryck (`aterFokus`), i stället för till ⋮.
  const rutaRef = useRef(/** @type {HTMLButtonElement | null} */ (null));
  // Punkten där fingret eller musen gick ner, så att menyn öppnas där och inte i ett hörn (samma som `RadGester`).
  const senaste = useRef(/** @type {{ x: number, y: number } | null} */ (null));
  const [punkt, setPunkt] = useState(/** @type {{ x: number, y: number } | null} */ (null));
  /**
   * ⛔ SHIFT+F10 HAR INGEN PUNKT. Utan pekare öppnas menyn vid radens högra kant, under raden, och inte i fönstrets hörn.
   * @returns {{ x: number, y: number }}
   */
  const punktFor = () => {
    if (senaste.current) return senaste.current;
    const r = radRef.current?.getBoundingClientRect();
    return r ? { x: r.right - 8, y: r.bottom } : { x: 0, y: 0 };
  };
  // ⛔ ETT LÅNGTRYCK, EN MENY-TANGENT OCH ETT HÖGERKLICK ÖPPNAR MENYN (`useLangtryck`). Musen håller inte in (`utanMus`): den har högerklick och ⋮, och ett långsamt klick ska vara ett klick.
  const lang = useLangtryck({
    onLangtryck: () => {
      setPunkt(punktFor());
      senaste.current = null;
    },
    hogerklick: true,
    haptik: true,
    utanMus: true,
  });
  /** @param {any} e */
  const minnsPunkt = (e) => {
    if (typeof e.clientX === "number" && (e.clientX !== 0 || e.clientY !== 0)) senaste.current = { x: e.clientX, y: e.clientY };
  };
  const ord = { handelser: o.handelser, ram: o.ram, bada: o.bada };
  // ⛔ UNDERTEXTEN: appens märke ("Apple, skrivskyddad", "Delad av Anna. Bara läsning") och, när kalendern syns, hur den visas. Hur en dold kalender skulle visas är ingen fråga någon ställer.
  const under = [k.marke || "", syns ? `${o.visasSom} ${ord[visning]}` : ""].filter(Boolean).join(" · ");
  /** @type {import("./OpsAtgardsblad.jsx").Atgard[]} */
  const poster = syn.kanVisaBara ? [{ id: "visa-bara", etikett: ensam ? o.visaSomForut : o.visaBara, onValj: () => syn.visaBara(k.id) }] : [];
  return (
    <div ref={radRef} data-kalenderrad={k.id} data-syns={syns ? "ja" : "nej"} data-visning={visning} className="flex items-center">
      <div {...lang.handelser} onPointerDownCapture={minnsPunkt} onContextMenuCapture={minnsPunkt} onKeyDownCapture={() => { senaste.current = null; }} data-kalenderrad-yta="" className={cx("flex min-w-0 flex-1", LANGTRYCK_KLASS)}>
        <button
          ref={rutaRef}
          type="button"
          role="checkbox"
          aria-checked={syns}
          aria-labelledby={`${id}-namn`}
          aria-describedby={under ? `${id}-under` : undefined}
          aria-keyshortcuts={KORTKOMMANDO}
          onClick={() => syn.vaxla(k.id)}
          className="flex min-h-12 w-full min-w-0 cursor-pointer items-center gap-3 rounded-base px-2 py-1.5 text-left transition-colors duration-(--duration-fast) ease-standard hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
        >
          <span aria-hidden="true" data-kalenderprick={kalenderKulor(k)} className={cx("block size-2.5 shrink-0 rounded-full", KULORKLASS.prick)} style={kulorStil(kalenderKulor(k))} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span id={`${id}-namn`} className="truncate text-etikett text-ink">
              {k.namn}
            </span>
            {under ? (
              <span id={`${id}-under`} data-kalenderrad-under="" className="truncate text-meta text-ink-muted">
                {under}
              </span>
            ) : null}
          </span>
          {/* Rutan är ritad: tillståndet läses ur `aria-checked` på raden. */}
          <span
            aria-hidden="true"
            data-kalenderrad-ruta=""
            className={cx(
              // ⛔ RUTAN SKA SYNAS NÄR DEN ÄR TOM: `border-line-strong` var nästan osynlig på mörkt (mätt i montaget 2026-12-15). Hörnet är 8 px, som skissen, och inte 10: på 22 px blev rutan en cirkel.
              "inline-flex size-5.5 shrink-0 items-center justify-center rounded-sm border-[1.5px] transition-colors duration-(--duration-fast) ease-standard",
              syns ? "border-accent bg-accent text-accent-contrast" : "border-ink-muted",
            )}
          >
            {syns ? <BockIkon size={14} /> : null}
          </span>
        </button>
      </div>
      {/* ⛔ ⋮ FÖR MUS, TANGENTBORD OCH SKÄRMLÄSARE. Från 768 px syns den. Under 768 px är långtrycket vägen, och knappen är dold för ögat men inte för skärmläsaren,
          och den syns när tangentbordet ger den fokus. `focus-visible` och inte `focus-within`: när menyn stängs efter ett långtryck lämnar Radix fokus på knappen, och den ska
          då inte dyka upp under fingret. */}
      {/* ⛔ ANKARET KRYMPER INTE MEDAN MENYN ÄR ÖPPEN (granskningen av PR 743): öppnas menyn med ⋮ från tangentbordet flyttar fokus in i menyn, och utan `data-state=open` hade ⋮ blivit 1 px
          och menyn hoppat dit. */}
      <span data-kalenderrad-meny="" className="flex shrink-0 max-md:sr-only max-md:has-[:focus-visible]:not-sr-only max-md:has-[[data-state=open]]:not-sr-only">
        <OpsAtgardsblad
          namn={k.namn}
          poster={poster}
          baraKnapp
          oppnadVid={punkt}
          onOppnadVid={(oppen) => {
            if (!oppen) setPunkt(null);
          }}
          // ⛔ SLÄPPSKYDDET ÄR RADENS (granskningen av PR 743): klicket när fingret lyfts efter långtrycket ska inte välja något i menyn som öppnades under det.
          slapp={lang}
          aterFokus={rutaRef}
          overst={() => (
            <div data-kalendervisning="" className="flex flex-col gap-1.5 px-3 pt-1 pb-2">
              <p className="m-0 text-meta text-ink-muted">{o.visasSom}</p>
              <OpsSegmented
                ariaLabel={o.visningFor.replace("{namn}", k.namn)}
                value={visning}
                onChange={(v) => syn.valjVisning(k.id, /** @type {any} */ (v))}
                options={[
                  { value: "handelser", label: o.handelser },
                  { value: "ram", label: o.ram },
                  { value: "bada", label: o.bada },
                ]}
              />
            </div>
          )}
        />
      </span>
    </div>
  );
}

/**
 * Sektionerna i den ordning de ritas.
 *
 * ══ ⛔ RADERNA KNYTS TILL SEKTIONERNA MED EN STABIL NYCKEL, OCH BARA RUBRIKEN ÖVERSÄTTS (granskningen av PR 458, fynd 4) ═══════
 *
 * Appen deklarerar `{ namn: "Gruppens kalendrar" }` och `{ namn: "Mina kalendrar", tomText }` (lifehub.app `kalenderlista.js`). Rader utan `sektion` hör till "grupp" eller "mina", och före
 * 0.151.0 var nyckeln bokstaven i namnet. När listans förval blev tvåspråkiga hamnade raderna på `sprak="en"` i nya sektioner ("Group calendars", "My calendars") medan appens deklarerade
 * (svenska) stod tomma. Nu är nyckeln `STANDARD_GRUPP` respektive `STANDARD_MINA` (interna, de kan inte krocka med ett namn), och ett deklarerat eller radens eget `sektion` som är något av de två standardnamnen på NÅGOT språk (`SEKTIONSNYCKEL`)
 * binds till den nyckeln. Rubriken som ritas är då standardnamnet på listans språk. Alla andra namn är appens och ritas som de är, med sin egen nyckel. ⛔ Det gamla sättet att deklarera
 * fungerar oförändrat: appen behöver inte ändras. En deklarerad `tomText` är appens ord och översätts inte; saknas den får "mina" sin standardtext på listans språk.
 *
 * @param {ReadonlyArray<import("./OpsCalendar.jsx").KalenderVal>} kalendrar
 * @param {ReadonlyArray<{ namn: string, tomText?: string }> | undefined} deklarerade
 * @param {Record<keyof typeof ORD_OPSKALENDERLISTA, string>} o
 * @returns {{ namn: string, tomText?: string, rader: import("./OpsCalendar.jsx").KalenderVal[] }[]}
 */
function sektionerFor(kalendrar, deklarerade, o) {
  /** Nyckeln för ett namn: standardnyckeln om det är ett standardnamn på något språk, annars namnet med prefixet `EGEN_SEKTION`. @param {string} namn */
  const nyckelFor = (namn) => SEKTIONSNYCKEL.get(namn) ?? `${EGEN_SEKTION}${namn}`;
  /** Rubriken som ritas för en nyckel. @param {string} nyckel @param {string} namn */
  const rubrikFor = (nyckel, namn) => (nyckel === STANDARD_GRUPP ? o.gruppens : nyckel === STANDARD_MINA ? o.mina : namn);
  /** @param {import("./OpsCalendar.jsx").KalenderVal} k */
  const nyckelPa = (k) => (typeof k.sektion === "string" && k.sektion.trim() ? nyckelFor(k.sektion.trim()) : k.grupp ? STANDARD_GRUPP : STANDARD_MINA);
  /** @type {Map<string, { namn: string, tomText?: string, rader: import("./OpsCalendar.jsx").KalenderVal[] }>} */
  const karta = new Map();
  // Utan deklarerade sektioner är det de två gamla som gäller: gruppens (bara med rader) och mina (alltid, med sin tomrad). De sätts med sina nycklar, inte sina namn: de korta namnen
  // ("Gruppens", "Mina") binds inte (`SEKTIONSNYCKEL`).
  /** @type {{ nyckel: string, namn: string, tomText?: string }[]} */
  const start = deklarerade
    ? deklarerade.filter((s) => s && typeof s.namn === "string" && s.namn).map((s) => ({ nyckel: nyckelFor(s.namn), namn: s.namn, tomText: s.tomText }))
    : [
        { nyckel: STANDARD_GRUPP, namn: "" },
        { nyckel: STANDARD_MINA, namn: "", tomText: o.minaTom },
      ];
  for (const s of start) {
    if (!karta.has(s.nyckel)) karta.set(s.nyckel, { namn: rubrikFor(s.nyckel, s.namn), tomText: s.tomText, rader: [] });
  }
  for (const k of kalendrar) {
    const nyckel = nyckelPa(k);
    if (!karta.has(nyckel)) karta.set(nyckel, { namn: rubrikFor(nyckel, typeof k.sektion === "string" ? k.sektion.trim() : ""), rader: [] });
    karta.get(nyckel)?.rader.push(k);
  }
  return [...karta.values()].filter((s) => s.rader.length > 0 || Boolean(s.tomText));
}

/**
 * ⛔ Sektionernas INTERNA nycklar (kontrollgranskningen av PR 458, fynd 4): standardsektionerna har egna nycklar och en sektion appen döpt själv har sitt namn efter `EGEN_SEKTION`.
 * Förut var nyckeln för en egen sektion bara namnet, så en sektion som hette "mina" eller "grupp" slogs ihop med standardsektionen. Med prefixen kan ett namn aldrig bli en standardnyckel.
 */
const STANDARD_GRUPP = "standard:grupp";
const STANDARD_MINA = "standard:mina";
const EGEN_SEKTION = "eget:";

/**
 * Namnen som binds till standardsektionerna, på båda språken: de uttryckliga ("Gruppens kalendrar", "My calendars"), som appen deklarerar.
 * ⛔ INTE DE KORTA RUBRIKERNA (0.323.0, granskningen av PR 743). "Gruppens", "Mina", "Group" och "Mine" är vanliga ord, och en sektion appen döpt så hade slagits ihop med
 * standardsektionen. De korta namnen är bara det som ritas; en sektion appen kallar "Mine" är appens egen (`EGEN_SEKTION`).
 */
const SEKTIONSNYCKEL = new Map(
  /** @type {Array<[string, string]>} */ ([
    ...GAMLA_SEKTIONSNAMN.gruppens.map((text) => /** @type {[string, string]} */ ([text, STANDARD_GRUPP])),
    ...GAMLA_SEKTIONSNAMN.mina.map((text) => /** @type {[string, string]} */ ([text, STANDARD_MINA])),
  ]),
);

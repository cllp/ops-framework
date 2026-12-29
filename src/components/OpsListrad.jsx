import { useId, useState } from "react";
import { cx } from "../lib/cx.js";
import { kantFyllning, kantKlass } from "../lib/kant.js";
import { postklasser } from "../lib/kalenderfarg.js";
import { definierade, forvalda } from "../lib/ord.js";
import { ChevronNedIkon } from "./icons.jsx";
import { IKON_FOR } from "./ikonlexikon.js";
import { OpsButton } from "./OpsButton.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";

/**
 * Meta-raden. ⛔ EN DEL MED `fast` KORTAS ALDRIG (cllp/lifehub.app#1640). Raden var en enda textrad som klipptes i slutet, och en länk sist i den
 * (ärendenumret) hamnade då utanför det synliga, under pilen: den syntes inte, och dess tryckyta gick in i pilens. Med en fast del står texten före i
 * en egen ruta som kortas, delen efter den, och resten sist. Utan en fast del är raden precis den textrad den var.
 *
 * @param {{ delar: Metadel[] }} props
 */
function Metarad({ delar }) {
  const rita = (/** @type {Metadel[]} */ lista, /** @type {number} */ fran) =>
    lista.map((m, i) => (
      <span key={m.id}>
        {fran + i > 0 ? (
          <span aria-hidden="true" className="mx-1.5 opacity-60">
            ·
          </span>
        ) : null}
        <span data-meta={m.id} className={cx(m.fara && "text-danger")}>
          {m.innehall}
        </span>
      </span>
    ));
  const i = delar.findIndex((m) => m.fast);
  const klass = "text-meta text-ink-muted tabular-nums";
  if (i < 0) {
    return (
      <span data-listrad-meta="" className={cx("block min-w-0 truncate", klass)}>
        {rita(delar, 0)}
      </span>
    );
  }
  return (
    <span data-listrad-meta="" className={cx("flex min-w-0 items-baseline whitespace-nowrap", klass)}>
      {i > 0 ? <span className="min-w-0 truncate">{rita(delar.slice(0, i), 0)}</span> : null}
      <span className="shrink-0">{rita(delar.slice(i, i + 1), i)}</span>
      {i < delar.length - 1 ? <span className="min-w-0 shrink-[1000] truncate">{rita(delar.slice(i + 1), i + 1)}</span> : null}
    </span>
  );
}

/**
 * Listraden: EN rad för allt som listas och kan fällas ut (0.327.0, cllp/lifehub.app#1346).
 *
 * ══ ⛔ VARFÖR DEN FINNS (CP 2026-12-15) ════════════════════════════════════════════════════════════════════════════
 *
 * "Gillar din idé på listningar", och om var den gäller: "För allt som listas och vidare kan expanderas". Idag, Kommande, Inkorgen, Ärenden och kalenderns
 * dagpanel ritade var sin rad: en fylld stapel till vänster, en rad färgade etiketter ovanför titeln (Akut, Agent, Försenat, typen), ett kort runt varje post
 * i Inkorgen och en rad om att ärendet inte stod i listan. Fem former för samma sak läses som fem olika saker. Den här raden är den enda.
 *
 * ══ ⛔ VAD RADEN BÄR, I DEN ORDNING ÖGAT LÄSER DEN ════════════════════════════════════════════════════════════════════
 *
 *   1. KANTEN: typens färg som en smal list (3 px, rundade hörn, luft upptill och nedtill), inte en fylld stapel. Färgen kräver ett ord (`slagLabel` eller
 *      `edgeLabel`), som läses upp först, precis som `OpsCard`s kant: en färg ensam går inte att läsa upp.
 *   2. IKONEN för vad posten är, i dämpad färg. Kanten bär färgen, ikonen formen: två färger för samma sak hade tävlat.
 *   3. TITELN PÅ EN RAD. Det som inte får plats kortas med en ellips, och hela titeln står i panelen. En röd prick före titeln när posten är akut, med ordet för
 *      skärmläsaren (`akut`).
 *   4. META-RADEN i grått under titeln: "27 dagar sen · Uppgift · Agent · #635". Hur sent något är står i rött I raden (`fara`), aldrig som en etikett.
 *   5. TILL HÖGER: en tid, högst EN etikett (Ny, Klar, Stängd) och pilen som visar att raden fälls ut. Två etiketter är ett klistermärkesalbum igen.
 *      Ett kort värde (`varde`, ett belopp) och en liten knapp eller ⋮ (`hoger`) står före pilen (cllp/lifehub.app#1840). Formen är den ramverkets rader med
 *      belopp redan har (`OpsBreakdown`, `OpsToggleRow`: `value` och `trailing`). ⛔ Namnet kortas före värdet: ett kapat belopp är ett annat belopp.
 *
 * ══ ⛔ UTFÄLLD PÅ PLATS ═══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * Pilen fäller ut raden där den står, i radens egen ton: en kort text, bilagorna och knapparna för nästa steg. Den första knappen är den viktigaste och är
 * ifylld, de andra är tysta. Pilen finns BARA när det finns något att fälla ut: en pil som öppnar en tom ruta är ett löfte som inte infrias.
 *
 * ⛔ TITELN ÄR RADENS TRYCKYTA, PILEN ÄR UTFÄLLNINGENS. Appen skickar titeln som en länk eller en knapp (`HandelseLank`, `RadLank`) med en `::after` som
 * täcker raden, och raden är dess positionerade förälder. Pilen, etiketten, utfällningen och `under` ligger ovanpå (`z-10`) och tar sina egna tryck.
 *
 * ⛔ INGA AVDELANDE STRECK (lifehub.app#1312) OCH INGEN RUTA RUNT LISTAN (CP 2026-12-15). Raderna står direkt på sidan och skiljs åt av luft, aldrig av en
 * linje. Den mjuka tonen bär bara raden under pekaren, den man trycker på och den utfällda.
 *
 * @typedef {{ id: string, innehall: import("react").ReactNode, fara?: boolean, fast?: boolean }} Metadel
 *   `fast`: delen kortas aldrig (en länk som måste gå att se och trycka på), texten före kortas i stället. En fast del per rad, den första.
 *   En del av meta-raden. `fara`: delen står i rött (hur sent något är). ⛔ Färgen bär inte betydelsen ensam: skicka ordet för skärmläsaren i `innehall`.
 * @typedef {{ id: string, etikett: string, ariaLabel?: string, onClick?: (event: any) => void | Promise<unknown>, href?: string, nyFlik?: boolean, pagarEtikett?: string }} Listradsknapp
 *   En knapp för nästa steg. Ger `onClick` ett löfte väntar knappen synligt (`OpsButton`). `ariaLabel` (cllp/lifehub.app#1840) säger vilken rad knappen
 *   gäller för den som lyssnar ("Bekräfta Netflix"). Börja med ordet som syns, så att den som styr med rösten kan säga det.
 *
 * @param {object} props
 * @param {import("react").ReactNode} props.titel Titeln, ofta en länk eller knapp vars `::after` täcker raden.
 * @param {string} props.namn Titeln som text: pilens namn för skärmläsaren ("Visa detaljer för <namn>").
 * @param {1|2|3} [props.slag] Typens färg, ur slagpaletten (`lib/slag.js`). ⛔ Kräver `slagLabel`. Vinner över `edge`.
 * @param {string} [props.slagLabel]
 * @param {1|2|3|4|5|6} [props.edge] Gruppens färg, ur identitetspaletten. ⛔ Kräver `edgeLabel`.
 * @param {string} [props.edgeLabel]
 * @param {{ id?: string, namn: string, farg: 1|2|3|4|5|6|string }} [props.kalender] (kalenderns dagpanel) Kalenderns kulör som kant, med namnet som ord. Efter `slag`, före `edge`.
 * @param {boolean} [props.preliminar] Posten väntar på en dag (0.127.0): kanten är streckad.
 * @param {Record<string, string>} [props.markor] Ytans egna `data-`-märken på `<li>`, för prov och mätning.
 * @param {import("react").ReactNode} [props.ikon] Typens ikon, 18 px. Dekor: ordet står i meta-raden eller i kantens ord.
 * @param {string} [props.akut] Ordet för akut ("Akut"). Med det ritas en röd prick före titeln och ordet läses upp.
 * @param {ReadonlyArray<Metadel>} [props.meta]
 * @param {string} [props.tid] Klockslaget till höger ("09.00").
 * @param {string} [props.etikett] Högst en etikett till höger ("Ny", "Klar", "Stängd").
 * @param {import("react").ReactNode} [props.varde] (cllp/lifehub.app#1840) Ett kort värde till höger ("249 kr"), med siffror i samma bredd. Kortas och bryts aldrig: namnet
 *   och meta-raden kortas i stället. Värdet tar inget eget tryck, ett tryck på det är ett tryck på raden. Med ett värde hör tiden hemma i `meta`: tid, etikett
 *   och belopp på samma rad lämnar två bokstäver av namnet på en liten telefon.
 * @param {import("react").ReactNode} [props.hoger] (cllp/lifehub.app#1840) En liten knapp (`OpsButton size="sm"`) eller `OpsAtgardsblad baraKnapp`, efter värdet och före pilen.
 *   Ett tryck på den, eller i menyn den öppnar, fäller inte ut raden och startar inget långtryck (`RadGester`). Knappen säger själv vilken rad den gäller (`ariaLabel`, `namn`).
 * @param {boolean} [props.sedd] Redan sedd: titeln står i normal vikt.
 * @param {import("react").ReactNode} [props.utfallning] Den korta texten i den utfällda raden.
 * @param {import("react").ReactNode} [props.bilagor] Bilagorna i den utfällda raden.
 * @param {ReadonlyArray<Listradsknapp>} [props.knappar] Knapparna för nästa steg i den utfällda raden. Den första är ifylld.
 * @param {import("react").ReactNode} [props.under] Det som alltid syns under meta-raden, utan att raden fälls ut (appens åtgärd, svar på en inbjudan).
 * @param {import("react").ReactNode} [props.efterUtfallning] Det ramverket själv lägger sist i utfällningen (en postens ursprung).
 * @param {{ etikett: string, onOppna: () => void }} [props.oppna] (cllp/lifehub.app#1489) Detaljen: en knapp med pilen snett uppåt (`IKON_FOR.oppna`) bredvid fällknappen, bara när raden är utfälld.
 *   Samma träffyta (44 px) och fokusring som fällknappen. Ett tryck på den fäller inte ihop raden och startar inget långtryck (`RadGester`). `etikett` är knappens namn för skärmläsare ("Öppna").
 * @param {boolean} [props.forvaltOppen] Raden börjar utfälld.
 * @param {(oppen: boolean) => void} [props.onVaxla] Anropas när raden fälls ut eller ihop. För en app som monterar det tunga i utfällningen först när
 *   raden öppnats (en fillista som annars hade prenumererat per rad).
 * @param {"li" | "div"} [props.som] `div` när anroparen redan ritar listans `<li>` (en rad i ett svep- eller markeringsomslag som själv är listposten). Förval `li`.
 * @param {(inre: import("react").ReactNode) => import("react").ReactNode} [props.omslag] Lägger radens innehåll i ett omslag inuti `<li>`, för gester
 *   (svep och långtryck, `RadGester`). Raden själv förblir listans `<li>`, så listan är en giltig lista.
 * @param {string} [props.expandLabel] Förval "Visa detaljer för".
 * @param {string} [props.knapparEtikett] Knappgruppens namn för skärmläsaren. Förval "Nästa steg".
 */
function OpsListradRitad({
  titel,
  namn,
  slag,
  slagLabel,
  edge,
  edgeLabel,
  kalender,
  preliminar = false,
  markor,
  ikon,
  akut,
  meta = [],
  tid,
  etikett,
  varde,
  hoger,
  sedd = false,
  utfallning,
  bilagor,
  knappar = [],
  under,
  efterUtfallning,
  oppna,
  forvaltOppen = false,
  onVaxla,
  omslag,
  som = "li",
  expandLabel = ORD_OPSLISTRAD.expandLabel.sv,
  knapparEtikett = ORD_OPSLISTRAD.knapparEtikett.sv,
}) {
  if (typeof namn !== "string" || namn.trim() === "") {
    throw new Error("OpsListrad: namn krävs, titeln som text. Pilen och knapparna behöver ett namn som säger vilken rad de hör till.");
  }
  for (const k of Object.keys(markor ?? {})) {
    if (!k.startsWith("data-")) throw new Error(`OpsListrad: markor får bara bära data-märken, inte "${k}". Utseendet är radens, och ett märke som ändrar det är ett kryphål.`);
  }
  for (const k of knappar) {
    if (!k || typeof k.id !== "string" || typeof k.etikett !== "string" || !k.etikett || (!k.onClick && !k.href)) {
      throw new Error(`OpsListrad: en knapp på raden "${namn}" har formen { id, etikett, onClick | href }. En knapp utan åtgärd är en död knapp.`);
    }
  }
  // ⛔ SLAGET VINNER ÖVER KALENDERN OCH `edge`, som i `OpsCard` och kalenderns prick: `slag` säger VAD raden är, och prickarna i rutnätet bär samma
  // svar. Kalenderns kulör (0.238.0) och gruppens `edge` kommer efter. Färgen kommer ur samma källa som prickarna (`postklasser`), så de inte glider isär.
  const pk = slag !== undefined || kalender ? postklasser({ slag, slagLabel, kalender: kalender ? { id: kalender.id ?? "", namn: kalender.namn, farg: kalender.farg } : undefined, id: "", title: namn, date: "" }) : null;
  const kantord = slag !== undefined ? slagLabel : kalender ? kalender.namn : edgeLabel;
  const kantlinje = preliminar ? (pk ? pk.kant : kantKlass(edge, edgeLabel, "OpsListrad")) : null;
  const kant = preliminar ? (kantlinje ? cx("w-0 border-l-3 border-dashed bg-transparent", kantlinje) : null) : pk ? pk.prick : kantFyllning(edge, edgeLabel, "OpsListrad"); // streck-ok: Preliminärt datum som streckad typfärg, med ordet i raden.
  const kantstil = pk ? pk.stil : undefined;
  const [oppen, setOppen] = useState(forvaltOppen);
  const idBas = useId();
  const panelId = `${idBas}-utfallning`;
  const harUtfallning = Boolean(utfallning || bilagor || knappar.length > 0 || efterUtfallning);
  const harVarde = varde !== undefined && varde !== null && varde !== "" && typeof varde !== "boolean";
  const synligMeta = meta.filter((m) => m && m.innehall !== null && m.innehall !== undefined && m.innehall !== "");
  const vaxla = () => {
    const nasta = !oppen;
    setOppen(nasta);
    onVaxla?.(nasta);
  };
  /**
   * ⛔ ETT TRYCK PÅ RADEN FÄLLER UT DEN, inte bara ett tryck på pilen (cllp/lifehub.app#1346). Inkorgens och Ärendens kort fälldes ut av ett tryck
   * var som helst på huvudet (`<summary>`), och en rad där bara en pil på 44 px tar trycket är en sämre rad på en telefon. Ett tryck på en kontroll i
   * raden (en länk i meta-raden, titelns länk, pilen själv) gör sin egen sak och fäller inte ut något. Pilen är fortfarande kontrollen för tangentbord
   * och skärmläsare: den bär `aria-expanded`, och huvudet är ingen knapp.
   * @param {import("react").MouseEvent<HTMLDivElement>} e
   */
  const tryckPaRaden = (e) => {
    const mal = /** @type {Element | null} */ (e.target instanceof Element ? e.target : null);
    // ⛔ MENYN BAKOM ⋮ LIGGER I EN PORTAL, men React bubblar dess tryck hit genom trädet: ett tryck utanför radens egna element är inget tryck på raden.
    if (mal && (!e.currentTarget.contains(mal) || mal.closest("[data-listrad-hoger]"))) return;
    if (mal && mal.closest("a, button, input, select, textarea, label, summary, [role='button'], [role='link']")) return;
    vaxla();
  };

  const inre = (
    <div className="relative flex flex-col">
      <div className={cx("flex min-h-14 items-center gap-3 px-3 py-2.5", harUtfallning && "cursor-pointer")} onClick={harUtfallning ? tryckPaRaden : undefined}>
        {/* ⛔ ORDET FÖRST, före titeln: den som lyssnar ska höra vad färgen betyder innan raden, inte efter. */}
        {kant ? (
          <>
            <span className="sr-only">{kantord}</span>
            <span aria-hidden="true" data-listrad-kant="" style={kantstil} className={cx("my-1 shrink-0 self-stretch rounded-full", !preliminar && "w-0.75", kant)} />
          </>
        ) : null}
        {ikon ? (
          <span aria-hidden="true" data-listrad-ikon="" className="flex size-4.5 shrink-0 items-center justify-center text-ink-muted">
            {ikon}
          </span>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span data-titel="" className={cx("flex min-w-0 items-center gap-1.5 text-etikett text-ink", sedd ? "font-normal" : "font-medium")}>
            {akut ? (
              <>
                <span aria-hidden="true" data-listrad-akut="" className="size-1.75 shrink-0 rounded-full bg-danger" />
                <span className="sr-only">{akut}:</span>
              </>
            ) : null}
            <span className="min-w-0 truncate">{titel}</span>
          </span>
          {/* ⛔ META-RADEN ÄR EN TEXTRAD OCH INTE EN FLEXRAD: det som inte får plats kortas med en ellips i slutet, aldrig mitt i en del (en flexrad
              klippte "Till gruppen" till "Till grup" utan ellips när en del efter den fanns). */}
          {synligMeta.length > 0 ? <Metarad delar={synligMeta} /> : null}
        </div>
        {tid || etikett || harVarde || hoger || harUtfallning ? (
          // ⛔ Tiden och etiketten tar inga tryck (`pointer-events-none`): ett tryck på dem är ett tryck på raden och öppnar den. Bara pilen är en egen kontroll.
          <div className="pointer-events-none relative z-10 flex shrink-0 items-center gap-2.5 text-ink-muted">
            {tid ? <span data-listrad-tid="" className="text-meta tabular-nums">{tid}</span> : null}
            {etikett ? (
              // ⛔ EN TYST ETIKETT: en tunn ring och dämpad text, som skissen. En fylld etikett tävlar med titeln, och i ljust läge syntes den knappt.
              <span data-listrad-etikett="" className="rounded-full px-2 py-0.5 text-liten whitespace-nowrap text-ink-secondary ring-1 ring-line ring-inset">
                {etikett}
              </span>
            ) : null}
            {harVarde ? (
              <span data-listrad-varde="" className="text-right text-etikett whitespace-nowrap text-ink-secondary tabular-nums">
                {varde}
              </span>
            ) : null}
            {harUtfallning && oppen && oppna ? (
              <button
                type="button"
                data-listrad-oppna=""
                onClick={oppna.onOppna}
                aria-label={oppna.etikett}
                className={cx(
                  "pointer-events-auto -my-2.5 flex size-11 cursor-pointer items-center justify-center rounded-md text-ink-muted",
                  "transition-colors duration-(--duration-fast) ease-standard hover:text-ink",
                  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
                )}
              >
                <IKON_FOR.oppna size={16} aria-hidden="true" />
              </button>
            ) : null}
            {hoger ? (
              // Kant i kant med pilen, eller vid radens kant när ⋮ står sist: båda har sin luft inuti sin tryckyta på 44 px.
              <span data-listrad-hoger="" className={cx("pointer-events-auto -my-2.5 flex shrink-0 items-center", "has-data-ops-atgard-knapp:-ml-2.5", harUtfallning ? "-mr-2.5" : "has-data-ops-atgard-knapp:-mr-2.5")}>
                {hoger}
              </span>
            ) : null}
            {harUtfallning ? (
              <button
                type="button"
                data-listrad-pil=""
                onClick={vaxla}
                aria-expanded={oppen}
                aria-controls={panelId}
                className={cx(
                  "pointer-events-auto -my-2.5 -mr-2.5 flex size-11 cursor-pointer items-center justify-center rounded-md text-ink-muted",
                  "transition-colors duration-(--duration-fast) ease-standard hover:text-ink",
                  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
                )}
              >
                <span className="sr-only">
                  {expandLabel} {namn}
                </span>
                <span aria-hidden="true" className={cx("flex transition-transform duration-(--duration-fast)", oppen && "rotate-180")}>
                  <ChevronNedIkon size={16} />
                </span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {under ? (
        <div data-listrad-under="" className={cx("relative z-10 -mt-1 flex flex-wrap items-center gap-2 pr-3 pb-2.5", kant && ikon ? "pl-14.25" : kant || ikon ? "pl-7.5" : "pl-3")}>
          {under}
        </div>
      ) : null}

      {harUtfallning ? (
        <div
          id={panelId}
          hidden={!oppen}
          data-listrad-utfallning=""
          className={cx("relative z-10 flex flex-col gap-3 pr-3.5 pb-3.5 text-etikett text-ink-secondary", kant && ikon ? "pl-14.25" : kant || ikon ? "pl-7.5" : "pl-3")}
        >
          {utfallning ? <div className="max-w-prose wrap-anywhere">{utfallning}</div> : null}
          {bilagor ? <div className="flex flex-wrap gap-2">{bilagor}</div> : null}
          {knappar.length > 0 ? (
            <div role="group" aria-label={knapparEtikett} data-listrad-knappar="" className="flex flex-wrap gap-2">
              {knappar.map((k, i) => (
                <OpsButton key={k.id} variant={i === 0 ? "primary" : "secondary"} size="sm" href={k.href} newTab={k.nyFlik === true} busyLabel={k.pagarEtikett} ariaLabel={k.ariaLabel} onClick={k.onClick}>
                  {k.etikett}
                </OpsButton>
              ))}
            </div>
          ) : null}
          {efterUtfallning}
        </div>
      ) : null}
    </div>
  );

  if (som !== "li" && som !== "div") throw new Error(`OpsListrad: okänt som "${som}". Giltiga: li, div.`);
  const Rad = som;
  return (
    <Rad
      {...markor}
      data-listrad=""
      data-oppen={harUtfallning && oppen ? "" : undefined}
      className={cx(
        "rounded-md transition-colors duration-(--duration-fast) ease-standard",
        harUtfallning && oppen ? "bg-hover" : "hover:bg-hover active:bg-hover",
      )}
    >
      {omslag ? omslag(inre) : inre}
    </Rad>
  );
}

/**
 * Listan som raderna står i: raderna direkt på sidans bakgrund, med luft mellan dem och inga streck.
 *
 * ⛔ INGEN EGEN RUTA (CP 2026-12-15, rättelse till skissen: "Listningen skulle ju inte vara i en egen ruta"). Skissen lade raderna på en gemensam rundad
 * yta. Den är borta: ingen bakgrund, ingen rundning och ingen kant runt listan, i Idag, Kommande, Inkorgen, Ärenden och kalenderns dagpanel. Den mjuka tonen
 * finns bara på raden man håller över eller trycker på, och på en utfälld rad.
 * ⛔ ETT `<ul>` MED ETT NAMN. En lista utan namn läses upp som "lista, 12 objekt" och den som lyssnar vet inte vilken.
 *
 * @param {{ ariaLabel?: string, children: import("react").ReactNode }} props
 */
export function OpsListradLista({ ariaLabel, children }) {
  return (
    <ul data-listradlista="" aria-label={ariaLabel} className="m-0 flex list-none flex-col gap-0.5 p-0">
      {children}
    </ul>
  );
}

/**
 * Listradens förvalda texter. Den enda källan till dem.
 * @type {import("../lib/ord.js").Ordbok}
 */
export const ORD_OPSLISTRAD = {
  expandLabel: { sv: "Visa detaljer för", en: "Show details for" },
  knapparEtikett: { sv: "Nästa steg", en: "Next steps" },
  utanRubrik: { sv: "Utan rubrik", en: "Untitled" },
};

/**
 * Radens namn ur en post vars rubrik kan saknas. ⛔ En post utan rubrik i datan får inte fälla hela listan: `OpsListrad` kräver ett namn (pilen och
 * knapparna säger vilken rad de hör till), så en tom rubrik blir ordet "Utan rubrik" i stället för ett undantag mitt i Idag.
 * @param {unknown} rubrik @param {string} [sprak]
 * @returns {string}
 */
export function listradnamn(rubrik, sprak = "sv") {
  if (typeof rubrik === "string" && rubrik.trim()) return rubrik;
  return String(sprak).toLowerCase().startsWith("en") ? ORD_OPSLISTRAD.utanRubrik.en : ORD_OPSLISTRAD.utanRubrik.sv;
}

/**
 * OpsListrad på det språk appen ritas på (`OpsSprakProvider`), med ordbokens texter där appen inte skickat egna.
 * @param {Parameters<typeof OpsListradRitad>[0]} props
 */
export function OpsListrad(props) {
  const sprak = useOpsSprak();
  return <OpsListradRitad {...forvalda(ORD_OPSLISTRAD, sprak)} {...definierade(props)} />;
}

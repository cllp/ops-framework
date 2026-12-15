import { useEffect, useId, useState } from "react";
import { definierade, forvalda } from "../lib/ord.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { cx } from "../lib/cx.js";
import { slagText } from "../lib/slag.js";
import { tidsgrupper, urgency } from "../lib/events.js";
import { useHandelseOppnare } from "../lib/handelsekontext.js";
import { HandelseLank } from "./HandelseLank.jsx";
import { ChevronNedIkon } from "./icons.jsx";
import { OpsCard } from "./OpsCard.jsx";
import { ROLLMARKE_MATT } from "./OpsRollmarke.jsx";
import { OpsStatusDot } from "./OpsStatusDot.jsx";
import { Ursprungsrad } from "./Ursprungsrad.jsx";
import { OpsHandelsePanel } from "./OpsHandelsePanel.jsx";
import { PanelDialog } from "./PanelDialog.jsx";
import { OpsRadPanel, idagradTillHandelse } from "./OpsRadPanel.jsx";
import { RadLank } from "./RadLank.jsx";
import { useRadkallor } from "../lib/radkallorkontext.js";
import { kallaForRad, losKnapprad } from "../lib/radkallor.js";
import { RadGester } from "./RadGester.jsx";
import { OpsButton } from "./OpsButton.jsx";

/**
 * Lista över händelser: vem, vad, och hur bråttom.
 *
 * ── ⛔ VARFÖR EN EGEN PRIMITIV OCH INTE BARA `OpsList` ────────────────────
 *
 * `OpsList` är en tom form: den vet ingenting om sina rader och låter appen
 * bestämma allt. Det är rätt för en lista över vad som helst, och fel här, för
 * en händelselista har EN sak som inte får vara appens beslut: hur brådska
 * visas.
 *
 * Varje app som ritar sina egna försenat-rader kommer välja sin egen röda, sin
 * egen ordning och sin egen formulering, och två plattformar kommer visa samma
 * läge på två sätt. Det är precis den drift ramverket finns för att stoppa.
 *
 * ⛔ Appen äger VAD som står i raden. Ramverket äger hur brådskan ser ut.
 *
 * ── ⛔ EN ÅTGÄRD PÅ RADEN KRÄVER ETT SVAR PÅ RADERNA UTAN ────────────────
 *
 * `atgard` är appens egen kontroll, till exempel en knapp som bockar av raden.
 * Ramverket ritar den och tolkar den aldrig.
 *
 * ⛔ SÅ SNART EN RAD HAR EN MÅSTE LISTAN FÖRKLARA DE SOM INTE HAR DET, i
 * `actionHint`. Det är inte artighet utan komponentens enda svar på ett
 * fel vi redan haft: en lista där vissa rader går att göra något åt och andra
 * ser likadana ut lär användaren att trycka på måfå. Den som tryckt förgäves en
 * gång slutar lita på hela listan, också de rader där knappen fanns.
 *
 * Orden är appens, för bara appen vet varför: "Bara påminnelser går att bocka
 * av" är sant i en app och nonsens i nästa. Att förklaringen FINNS är vårt, och
 * därför kastar komponenten.
 *
 * ⛔ EN GÅNG FÖR LISTAN OCH INTE EN GÅNG PER RAD, OCH DET ÄR MÄTT.
 *
 * Första versionen krävde en mening på varje rad utan knapp. Provkört mot Idag i
 * Chromium: tre av fyra rader var uppgifter, alltså stod "Försvinner när den är
 * gjord." tre gånger under varandra. Skälet är att det som saknar knapp saknar
 * den av SAMMA skäl, varje gång. Raderna växte från 64 till omkring 90 px och
 * listan blev en tredjedel längre för att upprepa en sanning.
 *
 * En rad som säger samma sak som raden ovanför slutar läsas, och då är
 * förklaringen borta i praktiken fast den står där.
 *
 * ⛔ PLATSEN PÅ RADEN RESERVERAS BARA NÄR RADEN HAR EN ÅTGÄRD. En lista utan
 * åtgärder ser ut precis som förut och betalar ingen höjd för en gest som inte
 * finns.
 *
 * ── ⛔ CHEVRONEN TAR INGEN KOLUMN (0.32.1) ───────────────────────────────
 *
 * Fram till 0.32.0 låg chevronen i en egen kolumn på 44 px, 11 procent av en
 * 390 px bred telefon, tagen från titeln: 251 px mot SessionStudios 301 och en
 * rad extra i titeln (CP 2026-09-30 08:04, "Matchar inte det vi har i
 * SessionStudio"). Nu ligger knappen absolut i kortets övre högra hörn, med
 * samma 44 px träffyta, och bara kortets första rad ger plats åt den.
 *
 * ── ⛔ FÄRGEN BÄR INTE BETYDELSEN ────────────────────────────────────────
 *
 * En försenad rad är röd OCH säger "Försenat". Samma regel som `OpsCard`s
 * kantfärger och `OpsProvenance`: en färg går inte att läsa upp och är osynlig
 * för var tjugonde man. Ordet kommer ur `labels`, så appen kan skriva sitt eget
 * språk, men det går inte att få bort det.
 */

const TONER = {
  // ⛔ `danger`, och det är den ENDA brådskan som får låna larmfärgen. Är två
  // av tre lägen röda lär sig ögat att rött betyder "en rad", inte "något är
  // fel", och då tappar det verkliga larmet sin kraft.
  forsenat: "bg-danger-bg text-danger",
  pagar: "bg-accent-subtle text-ink",
  framat: "bg-sunken text-ink-secondary",
  odaterat: "bg-sunken text-ink-muted",
};

/**
 * @param {object} props
 * @param {import("../lib/events.js").OpsEvent[]} props.events
 * @param {(href: string, event: any) => void} [props.onNavigate] Anropas i stället för webbläsarens navigering.
 * @param {string} [props.ariaLabel]
 * @param {{ forsenat?: string, pagar?: string, framat?: string, odaterat?: string }} [props.labels] Orden för de fyra lägena.
 * @param {import("react").ReactNode} [props.empty] Vad som visas när listan är tom. ⛔ Skicka alltid något: tom lista och "allt är gjort" betyder motsatta saker.
 * @param {string} [props.expandLabel] Verb för utfällningsknappens namn, följt av radens titel.
 * @param {import("react").ReactNode} [props.actionHint] En mening om VILKA rader som går
 *   att göra något åt. ⛔ KRÄVS så snart någon rad har en `atgard` och någon annan inte har det.
 * @param {string} [props.skapadAvEtikett] (0.30.0, #173) Orden före namnet i "Skapad av Namn, 29 sep 09:12". Förval "Skapad av".
 * @param {string} [props.iModulEtikett] (0.43.0, #224) Ordet före modulen i "Skapad av Namn, 29 sep 09:12, i Ekonomi". Förval "i".
 * @param {string} [props.franModulEtikett] (0.43.0, #224) Ordet före modulen när raden saknar skapare: "Från Ekonomi". Förval "Från".
 * @param {string} [props.sprak] Språket för månadsnamnet i den raden ("sv" eller "en"). Förval "sv".
 * @param {(id: string) => void} [props.onOppnaHandelse] (0.40.0, #214) Vad ett tryck på en rad med `handelseId` gör. Utelämnad: skalets
 *   händelsepanel (`OpsAppShell` `handelsepanel`) öppnas. ⛔ Finns varken propen eller ett skal med panel kastar listan för en rad med `handelseId`:
 *   en rad som ser tryckbar ut och inte gör något är värre än ett fel.
 * @param {import("../lib/radkallor.js").Radkallor} [props.radkallor] (0.145.0, cllp/ops-framework#446) Appens källor, en karta `{ [källa]: { etikett, atgarder?, dela? } }` (se `lib/radkallor.js`). En rad vars `id` har formen
 *   `<källa>:<id>` med en källa i kartan blir tryckbar och öppnar `OpsRadPanel`: rubrik, när och "Från <etikett>" överst, källans knappar och Dela längst ned. Utelämnad: skalets `radkallor`, och finns inte heller de beter sig
 *   varje rad som förut. ⛔ En rad med `handelseId` går aldrig hit (händelsen har sin panel), och en rad med `details` behåller sin utfällning: panelen visar samma innehåll, men ingen rad tappar sitt sätt att läsas.
 * @param {boolean} [props.rader] Listposter utan rundad kortyta, för Idag och Kommande i #1313. Kalenderns bubblor ändras inte.
 * @param {boolean} [props.tidsrubriker] (0.321.0, lifehub.app#1240, Idag 2.4) Delar listan under rubrikerna Försenat, Idag, I morgon, Denna vecka,
 *   Senare och Utan datum, ur `daysLeft`. Ordningen inom varje rubrik är listans egen. Appen sätter den bara när listan är sorterad närmast först:
 *   med en annan sortering hade rubrikerna brutit sorteringen. Utan propen ritas listan precis som förut.
 * @param {{ oppet?: string, pagar?: string, vantar?: string, klart?: string, akut?: string }} [props.statusWords]
 *   Orden för de fem statuslägena. ⛔ KRÄVS för varje status som faktiskt förekommer: en prick
 *   utan ord är en färg som bär betydelsen ensam, och det är osynligt för skärmläsaren och för
 *   ungefär var tjugonde man. Orden är appens, eftersom bara den vet vad `waiting` betyder hos
 *   just den: "väntar på motpart" i ett ops-flöde och "väntar på granskning" i nästa.
 */
function OpsEventListRitad({
  events,
  rader = false,
  tidsrubriker = false,
  onNavigate,
  ariaLabel,
  labels = {},
  empty = null,
  expandLabel = ORD_OPSEVENTLIST.expandLabel.sv,
  actionHint = null,
  skapadAvEtikett = ORD_OPSEVENTLIST.skapadAvEtikett.sv,
  iModulEtikett = ORD_OPSEVENTLIST.iModulEtikett.sv,
  franModulEtikett = ORD_OPSEVENTLIST.franModulEtikett.sv,
  sprak = "sv",
  statusWords = {},
  onOppnaHandelse,
  radkallor,
}) {
  // ⛔ BARA FÖRSENAT FÅR ETT ORD SOM STANDARD, och det följer direkt av
  // TONER ovan: försenat är det enda läget som lånar larmfärgen, alltså det
  // enda där färgen skulle bära betydelse ensam.
  //
  // De andra tre får sitt sammanhang ur `when` ("Pågår (15-20)", "Om 3 dagar").
  // Första versionen satte `pagar: "Nu"`, och raden sade då både "Nu" och
  // "Pågår (15-20)" bredvid varandra: samma faktum två gånger, vilket får
  // läsaren att leta efter skillnaden.
  //
  // En app som VILL ha ett ord på de andra skickar det själv.
  const word = {
    forsenat: labels.forsenat ?? "Försenat",
    pagar: labels.pagar ?? "",
    framat: labels.framat ?? "",
    odaterat: labels.odaterat ?? "",
  };

  const [open, setOpen] = useState(/** @type {string[]} */ ([]));
  const idBas = useId();
  const oppnaHandelse = useHandelseOppnare(onOppnaHandelse);
  // ⛔ 0.145.0 (#446): EN RAD MED EN KÄLLA I MANIFESTET ÖPPNAS I `OpsRadPanel`. Id:t, inte raden, hålls i tillståndet och raden slås upp i `events` varje gång,
  // så att en rad som kvitterats bort medan panelen är öppen stänger den i stället för att visa en rad som inte finns längre.
  const radkallorK = useRadkallor(radkallor, "OpsEventList");
  const [detaljId, setDetaljId] = useState(/** @type {string | null} */ (null));
  const detaljRad = events?.find((e) => e?.id === detaljId) ?? null;
  useEffect(() => { if (detaljId && !detaljRad) setDetaljId(null); }, [detaljId, detaljRad]);
  const [radId, setRadId] = useState(/** @type {string | null} */ (null));
  const radRad = radId && events ? (events.find((e) => e && e.id === radId && !e.handelseId && kallaForRad(radkallorK, e.id)) ?? null) : null;
  // ⛔ 0.147.0 (#451): EN PANEL ÖPPNAS AV ETT TRYCK OCH AV INGET ANNAT. Ett id som försvinner ur listan stänger panelen OCH GLÖMS: annars låg det kvar i `radId`, och
  // när raden kom tillbaka (en avbockad rad under Avklarat) öppnades panelen av sig själv, med Ångra, utan att någon rört raden.
  useEffect(() => {
    if (radId !== null && radRad === null) setRadId(null);
  }, [radId, radRad]);

  // ⛔ FÖRE `events`-vakten, för hookar får inte hoppas över. Låg `useState`
  // efter den tidiga returen skulle React se olika många hookar beroende på om
  // listan är tom, och kasta första gången en lista fylls på.
  if (!events || events.length === 0) return empty;

  // Frågar raderna själva i stället för att ta en prop.
  const nagonHarAtgard = events.some((e) => Boolean(e && e.atgard));

  /*
   * ⛔ KASTAR HELLRE ÄN RITAR EN LISTA SOM INTE FÖRKLARAR SIG.
   *
   * En tyst nedsläppsväg hade varit sämre än felet: raderna ritas utan knapp,
   * ser ut som de med, och den som trycker förgäves slutar lita på listan. Det
   * är hela skälet till att propen finns, så den provas i stället för att hoppas
   * på.
   *
   * ⛔ VILLKORET ÄR "NÅGON HAR OCH NÅGON SAKNAR". En lista där ALLA rader har en
   * åtgärd behöver ingen förklaring: då finns ingen tyst rad att undra över.
   */
  /*
   * ⛔ EN STATUS UTAN ORD KASTAR, PRECIS SOM EN ÅTGÄRD UTAN FÖRKLARING.
   *
   * Pricken är en färg, och en färg går inte att läsa upp och är osynlig för
   * ungefär var tjugonde man. Utan ordet är raden alltså tom för dem, och det
   * syns inte på skärmen hos den som byggde den: felet är osynligt just för den
   * som inte drabbas.
   *
   * Orden kan inte ha ett standardvärde här. `waiting` betyder "hos en motpart"
   * i ett ops-flöde och "hos en granskare" i nästa, och ett ramverksord hade
   * blivit fel i den ena appen utan att någon märkte det.
   */
  /** @type {("oppet"|"pagar"|"vantar"|"klart"|"akut")[]} */
  const statusar = [];
  for (const e of events) if (e && e.status) statusar.push(e.status);
  const withoutWords = [...new Set(statusar)].filter((st) => !statusWords[st]);
  if (withoutWords.length > 0) {
    throw new Error(
      `OpsEventList: rader har status ${withoutWords.join(", ")} men statusWords saknar ordet. En färgad prick utan ord bär betydelsen ensam, och då är statusen osynlig för skärmläsaren.`,
    );
  }

  if (nagonHarAtgard && events.some((e) => e && !e.atgard) && !actionHint) {
    throw new Error(
      "OpsEventList: några rader har en action och andra inte, men listan saknar actionHint. En lista där vissa rader går att göra något åt och andra ser likadana ut lär den som läser att trycka på måfå.",
    );
  }

  const utanOppnare = events.filter((e) => e && e.handelseId && !oppnaHandelse);
  if (utanOppnare.length > 0) {
    throw new Error(
      `OpsEventList: ${utanOppnare.length} rad(er) har handelseId men det finns ingenting som öppnar en händelse. Skicka \`handelsepanel\` till OpsAppShell, eller \`onOppnaHandelse\` till listan. Raden ser tryckbar ut, och en rad som inte gör något lär den som tryckt att inget i listan gör något.`,
    );
  }

  /** @param {string} id */
  const vaxlaOppen = (id) => setOpen((f) => (f.indexOf(id) >= 0 ? f.filter((x) => x !== id) : [...f, id]));

  // ⛔ VARJE HÄNDELSE ÄR ETT EGET OpsCard, inte en divider-rad i ett delat
  // kort. CP (bolag-ops Idag): två kundfakturor i "kräver dig nu" låg i ETT
  // mörkt kort med streck emellan; Inkorg har redan ett kort per post med
  // gap-3. Samma mönster här så Idag/Kommande och Inkorg läses likadant.
  const ordRad = ORD_IDAGRAD;
  const ordSprak = sprak === "en" ? "en" : "sv";
  /** @param {string} href @param {boolean | undefined} nyFlik */
  const ga = (href, nyFlik) => {
    if (nyFlik) window.open(href, "_blank", "noopener");
    else if (onNavigate) onNavigate(href, { preventDefault() {} });
    else window.location.assign(href);
  };
  /**
   * Långtryckets poster för en rad (0.322.0, Idag 2.4 del 2): Öppna, källans egna åtgärder och Dela. Samma som radens panel, inga nya.
   * @param {import("../lib/events.js").OpsEvent} h @param {boolean} arRadlank
   * @returns {import("./OpsAtgardsblad.jsx").Atgard[]}
   */
  const langtryckPoster = (h, arRadlank) => {
    /** @type {import("./OpsAtgardsblad.jsx").Atgard[]} */
    const p = [];
    const handelseId = h.handelseId;
    const oppna = handelseId && oppnaHandelse ? () => oppnaHandelse(handelseId) : arRadlank ? () => setRadId(h.id) : h.details || h.skapadAv || h.ursprung ? () => setDetaljId(h.id) : null;
    const k = arRadlank ? kallaForRad(radkallorK, h.id) : null;
    const losta = k ? losKnapprad(k.manifest, h, "OpsEventList") : null;
    /** @param {{ id: string, etikett: string, onClick?: (e: any) => unknown, href?: string, nyFlik?: boolean }} a */
    const kallansPost = (a) => {
      const klick = a.onClick;
      const href = a.href;
      return { id: `kalla-${a.id}`, etikett: a.etikett, onValj: () => (klick ? void klick(undefined) : href ? ga(href, a.nyFlik) : undefined) };
    };
    // ⛔ ETT ÖPPNA, INTE TVÅ (lifehub.app#1337, CP:s inspelning 2026-12-15). Radens eget Öppna (panelen med detaljerna och alla åtgärder)
    // står kvar först, för samma tryck på raden gör samma sak. En källåtgärd som HETER Öppna, på något av språken, tas bort: två poster med
    // samma namn och olika mål går inte att skilja åt. Källan som vill ha en egen väg ger den ett namn som säger vart den går ("Öppna i
    // Inkorgen"), och då står den kvar. Bara id `oppna` räcker inte: "Öppna i GitHub" med det id:t är en annan sak och ska synas.
    const somOppna = (/** @type {string} */ etikett) => {
      const e = etikett.trim().toLocaleLowerCase(ordSprak);
      return e === ordRad.oppna.sv.toLocaleLowerCase("sv") || e === ordRad.oppna.en.toLocaleLowerCase("en");
    };
    const kallansOppna = oppna ? losta?.atgarder.filter((a) => somOppna(a.etikett)) ?? [] : [];
    if (oppna) p.push({ id: "oppna", etikett: ordRad.oppna[ordSprak], onValj: oppna });
    if (losta) {
      const { atgarder, dela } = losta;
      for (const a of atgarder) if (!kallansOppna.includes(a)) p.push(kallansPost(a));
      const delaKlick = dela?.onClick;
      const delaHref = dela?.href;
      if (delaKlick || delaHref) p.push({ id: "dela", etikett: ordRad.dela[ordSprak], onValj: () => (delaKlick ? void delaKlick(undefined) : delaHref ? ga(delaHref, dela?.nyFlik) : undefined) });
    }
    return p;
  };

  /**
   * En lista med rader. ⛔ SAMMA RADER MED OCH UTAN TIDSRUBRIKER: rubrikerna delar bara listan i flera, de ritar inte raderna på något annat sätt.
   * @param {import("../lib/events.js").OpsEvent[]} poster @param {string | undefined} etikett
   */
  const ritaLista = (poster, etikett) => (
    <ul className="m-0 flex list-none flex-col gap-3 p-0" aria-label={etikett}>
      {poster.map((h) => {
        const state = urgency(h);
        const marke = word[state];
        // ⛔ Bunden till en const och inte läst som `h.url` i klickhanteraren:
        // TypeScript smalnar inte av ett fält inuti en closure, så `h.url` är
        // `string | undefined` där även om raden bara renderas när den finns.
        const url = h.url;
        const oppen = open.indexOf(h.id) >= 0;
        const panelId = `${idBas}-${h.id}`;
        const harDetaljer = Boolean(h.details);
        // 0.32.1: chevronen tar ingen kolumn längre, så en rad utan detaljer behöver ingen tom plats.
        const harChevron = harDetaljer && !rader;
        const harPillrad = Boolean(h.status || h.role || marke || h.kind);
        const arRadlank = !h.handelseId && Boolean(kallaForRad(radkallorK, h.id));
        const harDatumrad = Boolean(h.when || h.deadline || h.updatedAt || url);
        // ⛔ Samma ton som kortets kant och kalenderns prick, ur en källa.
        const slagfarg = slagText(h.slag, h.slagLabel, "OpsEventList");

        const datumrad = (h.when || h.deadline || h.updatedAt || url ? (
                <div className={cx("flex flex-wrap items-baseline gap-x-2 gap-y-1 text-meta tabular-nums text-ink-muted", harChevron && "pr-9")} data-datumrad="">
                  {h.when ? <span>{h.when}</span> : null}
                  {h.deadline ? <span>{h.deadline}</span> : null}
                  {h.updatedAt ? <span>{h.updatedAt}</span> : null}
                    {/* ⛔ LÄNKEN ÄR EN LÄNK I LÖPTEXT (0.153.0, cllp/ops-framework#460 punkt 2): ärendenumret står i en rad av små märken, och i en `<span>` är `<a>` inline i texten i stället för ett eget
                        flexobjekt. Mätt i lifehub.app (`check:layout`, #246): som flexobjekt var den en kontroll på 15x16 px, och en yta på 44 px hade gjort varje rad med ett ärendenummer 28 px högre. Att göra den till en
                        yta på 44 px är ett eget beslut om radernas höjd. Chevronen ligger inte över den: raden reserverar chevronens plats (`pr-9`). */}
                    {url ? (
                    <span>
                      <a
                        href={url}
                        onClick={(e) => onNavigate?.(url, e)}
                        target={onNavigate ? undefined : "_blank"}
                        rel={onNavigate ? undefined : "noopener noreferrer"}
                        className={cx(
                          "relative z-10 shrink-0 rounded-sm text-meta text-accent underline underline-offset-2 hover:no-underline",
                          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                        )}
                      >
                        {/* ⛔ Synlig text är `urlLabel` (#183) eller "Öppna".
                            Skärmläsarnamnet tar alltid med titeln så tio länkar
                            inte uppläses som samma ord. */}
                        <span aria-hidden="true">{h.urlLabel || "Öppna"}</span>
                        <span className="sr-only">
                          {h.urlLabel ? `${h.urlLabel} ${h.title}` : `Öppna ${h.title}`}
                        </span>
                      </a>
                    </span>
                    ) : null}
                </div>
              ) : null);

        return (
          <li key={h.id} data-rak-post={rader ? "" : undefined}>
            <RadOmslag aktiv={rader} namn={h.title} poster={rader ? langtryckPoster(h, arRadlank) : []} bockaAv={h.bockaAv} bockaAvEtikett={ordRad.bockaAv[ordSprak]}>
            {/*
              ⛔ EN BUBBLA OCH INTE EN RUTA. CP 2026-09-22: "Samma mjuka
              SS-rundning på alla händelsebubblor." En händelse är ett objekt i
              en ström, inte en panel på en sida, och 24 px mot 8 säger det utan
              ett ord.

              ⛔ CP 2026-09-30 valde 24 px som SS. `bubbla` hade hunnit bli 28 px
              (`rounded-3xl`) medan SS kort är `--radius-card`, 24 px (`.rounded-app
              .rounded-2xl`, SS `index.css:228`), och kortets förval `kort` bär just
              `--radius-card`. Därför inget `rounding` här längre. Radien mäts i
              check-skalyta avsnitt 25 (24 +- 0,5).

              ⛔ KANTEN SLÄPPS IGENOM, DEN BYGGS INTE HÄR. `OpsCard` har haft en
              färgad vänsterkant hela tiden, med kravet på ett ord inbyggt.
              Listan gjorde den bara inte nåbar, så varje yta som ville visa
              slaget som en kant hade fått rita sin egen. Att lägga till två
              rader här är hela skillnaden.
            */}
            <OpsCard rad={rader} edge={h.edge} edgeLabel={h.edgeLabel} slag={h.slag} slagLabel={h.slagLabel}>
            {/*
              ⛔ 0.32.1: INGEN CHEVRONKOLUMN. CP 2026-09-30 08:04: "Kolla storleken och fint på texten i händelserna.
              Matchar inte det vi har i SessionStudio." Titeln var redan 18/700 som SS, felet låg i kompositionen: en
              44 px bred chevronkolumn till höger tog bredden från hela kortet, så titeln fick 251 px mot SS 301 vid
              390 px och en rad extra. Nu ligger knappen absolut i kortets övre högra hörn (samma 44 px träffyta, men
              ingen layoutbredd), och bara den första raden ger plats åt den (`pr-9`). Titeln har kortets hela innerbredd.
            */}
            <div className="relative flex min-w-0 flex-col gap-y-0.5">
              {/* Pillraden: status, roll, brådska och slag. Korta märken som tål att trängas. SS har ingen sådan rad
                  (ramverkets tillägg, se docs/jamforelser/0.32.1). */}
              {harPillrad ? (
              <div className={cx("flex flex-wrap items-center gap-x-2 gap-y-1", harChevron && "pr-9")}>
                {/* ⛔ FÖRST I RADEN, OCH DEN SYNS ÄVEN NÄR KORTET ÄR IHOPFÄLLT.
                    CP (bolag-ops #249): status ska vara en färgprick i kortets
                    header. Ligger den i utfällningen svarar den bara den som
                    redan öppnat kortet, och frågan "vad väntar på någon annan"
                    ställs när man SKUMMAR listan, inte när man läser en rad.

                    Före rollen, eftersom ögat läser vänsterifrån och pricken är
                    det grövsta beskedet: vad som händer med raden alls, före vem
                    som ska göra något åt den. */}
                {/* ⛔ `|| ""` är inte en nedsläppsväg: vakten ovanför har redan
                    kastat om ordet saknas. Den står här för att `statusWords` är
                    en valfri karta i typen, och en tom sträng får `OpsStatusDot`
                    att kasta i stället för att rita en stum prick, om någon
                    skulle ta bort vakten. */}
                {h.status ? <OpsStatusDot status={h.status} label={statusWords[h.status] || ""} /> : null}

                {h.role ? <span className="shrink-0 text-meta">{h.role}</span> : null}

                {/* ⛔ BRÅDSKAN HAR SAMMA MÅTT SOM ROLLMÄRKET (`ROLLMARKE_MATT`, 0.32.1): de står bredvid varandra. */}
                {marke ? <span className={cx(ROLLMARKE_MATT, TONER[state])}>{marke}</span> : null}

                {/* ⛔ SLAGET ÄR TEXT, INTE ETT TREDJE FÄRGAT MÄRKE.
                    Raden bär redan en rollbadge och ibland ett brådskemärke. Ett
                    tredje piller hade gjort den till ett klistermärkesalbum där
                    ögat inte vet vilket märke som betyder mest, och brådskan är det
                    enda som ska kunna ta uppmärksamhet.
                    Dämpad färg av samma skäl: slaget är sammanhang, inte larm. */}
                {/* ⛔ IKONEN FÖRE ORDET, OCH BARA NÄR APPEN SKICKAT EN.
                    CP 2026-09-24: "Bra om ikonen syns i listan också, både på
                    ärenden och i inkorg på samma sätt."

                    Ikonen är samma som står i filtrets meny för samma slag, och
                    det är hela poängen: man ska känna igen det man filtrerade
                    fram utan att läsa. Ordet står kvar bredvid, eftersom en
                    ensam ikon är en gåta för den som inte lärt sig den.

                    ⛔ FÄRGEN KOMMER UR SLAGET, inte ur en klass appen hittar på.
                    Samma ton som kortets kant och kalenderns prick, ur
                    `lib/slag.js`. Skiljer de sig säger vyn emot sig själv. */}
                {h.kind ? (
                  <span className="flex min-w-0 shrink-0 items-center gap-1 text-meta text-ink-muted">
                    {h.kindIcon ? (
                      <span aria-hidden="true" className={cx("flex shrink-0 items-center", slagfarg)}>
                        {h.kindIcon}
                      </span>
                    ) : null}
                    <span className="min-w-0 truncate">{h.kind}</span>
                  </span>
                ) : null}

              </div>
              ) : null}

              {/* ⛔ DATUMRADEN FÖRE TITELN OCH VÄNSTERSTÄLLD, SOM SS (0.32.1, `TodayView.jsx:527`: `text-xs sm:text-sm`,
                  dämpad, direkt ovanför titeln). Före 0.32.1 var den en `ml-auto`-grupp i pillraden, och när den bröt till
                  en egen rad vid 390 px hamnade den högerställd och såg indragen ut. Den får aldrig vara högerställd.

                  ⛔ NÄR OCH DEADLINE HÅLLS IHOP I ETT ELEMENT: de svarar på samma fråga ur två håll ("hur långt bort"
                  och "vilken dag"). `tabular-nums` så att siffrorna inte hoppar i sidled mellan rader.

                  ⛔ Lös aldrig trängsel med `flex-nowrap` och trunkering: text får plats eller får en rad till. */}
              {!rader ? datumrad : null}

              {/* ⛔ TITELN PÅ EGEN RAD, MED HELA BREDDEN. LÄS DET HÄR INNAN DU
                  LÄGGER TILLBAKA DEN I RADEN OVAN.

                  Den låg förut i samma flexrad som allt annat, med `flex-1`. Det
                  låter rimligt tills man mäter: `flex-1` betyder "ta det som blir
                  över", och det som blev över efter en rollbadge, ett brådskemärke
                  och en datumkolumn var 178 till 196 px av en 390 px bred telefon.
                  Alltså under halva skärmen, för radens enda innehåll som faktiskt
                  är en mening.

                  Följden var att "Attest större leverantörsfakturor" bröts i tre
                  rader à två ord medan halva raden stod tom, och en lista med tio
                  sådana går inte att läsa.

                  ⛔ Detaljerna är korta och tål att trängas. Löptext gör det inte.
                  Därför äger den sin egen rad på ALLA bredder, inte bara under en
                  brytpunkt: en titel som får halva bredden på en smal skärm och
                  hela på en bred är samma komponent med två utseenden, och det är
                  den sortens skillnad som gör att bara den ena blir provad. */}
              {/* ⛔ 0.33.1: BESLUTET ÄNDRAT, OCH VARFÖR. CP 2026-09-30 i #187: "Textstorlek och typsnitt på händelserna ska matcha det inkorgen
                  har nu, inte ett eget större/tyngre utseende." Titeln var 18/700 (SS `TodayView.jsx:89`, 0.31.2 och 0.32.1) och är nu 14/500
                  (`text-etikett font-medium`), datumraden 12 (`text-meta`) i alla bredder, pillren 10/500 (`OpsPill size="liten"`, `ROLLMARKE_MATT`).
                  Det är inkorgsradens skala (bolag-ops `InboxView.jsx`, SS `ChatInboxPanel.jsx:735-745`). CP:s önskan går före SS-förebilden
                  i den här punkten; raderna nedanför står kvar som historik (metaregeln), men gäller inte längre. Titelns fulla bredd,
                  datumraden först och radien 24 är oförändrade. */}
              {/* ⛔ 0.31.2: SS `text-lg sm:text-xl font-bold` (`TodayView.jsx:89`): 18 px under sm, 20 px från sm (`titel` och `sida`). Metaraden ovanför är SS `text-xs sm:text-sm` (`:83/86`): 12 px under sm, 14 px från sm. */}
              {/* ⛔ 0.31.2: SS `text-lg sm:text-xl font-bold` (`TodayView.jsx:89`): 18 px under sm, 20 px från sm (`titel` och `sida`). */}
              {/* ⛔ 0.40.0 (#214): EN RAD SOM ÄR EN HÄNDELSE ÄR HELA KORTET SOM EN LÄNK, och länken är TITELN. Det är SS beteende (`TodayView.jsx`: kortet är
                  tryckbart och öppnar händelsen) utan att kortet blir en knapp med knappar inuti: en länk i titeln har ett riktigt namn (titeln), en
                  riktig adress (`?handelse=<id>`, går att öppna i en ny flik) och sin egen fokusring. Dess `::after` täcker hela kortet (`-inset` lika med
                  kortets padding), så ett tryck var som helst på kortet öppnar. Kontrollerna på kortet (åtgärden, utfällningen, länken) har `z-10` och tar
                  sina egna tryck. Utan `handelseId` är titeln text som förut. */}
              <span className={cx(rader ? cx("text-radrubrik text-ink", h.ny === false && "font-normal") : "text-etikett font-medium text-ink", harChevron && !(harPillrad && harDatumrad) && "pr-9")} data-titel="">
                {h.handelseId && oppnaHandelse ? (
                  <HandelseLank id={h.handelseId} oppna={oppnaHandelse} tacker={rader ? RADENS_TACKER : "after:-inset-(--card-padding) after:rounded-[var(--radius-card)]"}>
                    {h.title}
                  </HandelseLank>
                ) : arRadlank ? (
                  <RadLank onOppna={() => setRadId(h.id)} tacker={rader ? RADENS_TACKER : "after:-inset-(--card-padding) after:rounded-[var(--radius-card)]"}>
                    {h.title}
                  </RadLank>
                ) : rader && (h.details || h.skapadAv || h.ursprung) ? (
                  <RadLank onOppna={() => setDetaljId(h.id)} tacker={rader ? RADENS_TACKER : "after:-inset-x-3 after:-inset-y-4 after:rounded-none"}>{h.title}</RadLank>
                ) : (
                  h.title
                )}
              </span>
              {rader ? datumrad : null}

              {/* ⛔ VEM OCH NÄR, OM BÅDA FINNS (0.30.0, #173, CP 2026-09-29: "vem
                  som skapade"). Under titeln och inte i detaljraden ovanför: det
                  är inte ett tillstånd (brådska, status) utan ett faktum om
                  posten, och det ska stå kvar även när kortet är hoppfällt.
                  ⛔ EN MÄNNISKA OCH EN AGENT SER OLIKA UT, med orden (`OpsProvenance`
                  skriver ut dem): "Skapad av" följt av ett namn läses annars som
                  en människa, och en agent som skapat 40 poster i natt är just det
                  man vill kunna se på en gång. En okänd sorts skapare (`okand`,
                  äldre rader) är vanlig text, inte en påhittad roll. */}
              {!rader ? <Ursprungsrad
                skapadAv={h.skapadAv}
                skapad={h.skapad}
                ursprung={h.ursprung}
                skapadAvEtikett={skapadAvEtikett}
                iModulEtikett={iModulEtikett}
                franModulEtikett={franModulEtikett}
                sprak={sprak}
                onNavigate={onNavigate}
                komponent="OpsEventList"
              /> : null}

              {/* ⛔ EGEN RAD UNDER TITELN, INTE BREDVID DEN: en knapp på 90 px bredvid titeln tar bredden titeln en
                  gång flyttades ut för att få.

                  ⛔ HÖGERSTÄLLD, så att ögat hittar samma kolumn på varje rad som har en knapp.

                  ⛔ VILLKORET ÄR RADENS EGEN `atgard` OCH INTE `nagonHarAtgard`. Frågade platsen listan skulle varje rad
                  utan knapp rita en tom `div`, alltså betala marginal för något som aldrig syns. */}
              {h.atgard ? <div className="relative z-10 mt-1 flex justify-end">{h.atgard}</div> : null}
              {/* ⛔ SVARET I RADEN (0.322.0, Idag 2.4 del 2): en inbjudan som inte är besvarad går att besvara utan att öppnas. Appen skickar `svar`
                  bara så länge personen inte svarat, och detaljvyn är som förut. */}
              {h.svar ? (
                <div role="group" aria-label={h.svar.etikett} className="relative z-10 mt-2 flex flex-wrap gap-2" data-svar-i-raden="">
                  {h.svar.alternativ.map((a) => (
                    <OpsButton key={a.varde} variant="secondary" size="sm" onClick={() => h.svar?.onSvara(a.varde)}>
                      {a.etikett}
                    </OpsButton>
                  ))}
                </div>
              ) : null}

              {harChevron ? (
                <button
                  type="button"
                  onClick={() => vaxlaOppen(h.id)}
                  aria-expanded={oppen}
                  aria-controls={panelId}
                  className={cx(
                    // ⛔ 44 px träffyta som förut, men absolut: den tar ingen bredd från titeln. Negativ förskjutning så
                    // att ikonen (16 px) linjerar med pillradens högerkant och inte hamnar 14 px in i kortet.
                    "absolute -top-3 -right-3 z-10 flex size-11 cursor-pointer items-center justify-center rounded-md text-ink-muted",
                    "transition-colors duration-(--duration-fast) ease-standard hover:bg-accent-faint hover:text-ink",
                    "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
                  )}
                >
                  <span className="sr-only">
                    {expandLabel} {h.title}
                  </span>
                  <span aria-hidden="true" className={cx("transition-transform duration-(--duration-fast)", oppen && "rotate-180")}>
                    <ChevronNedIkon size={16} />
                  </span>
                </button>
              ) : null}
            </div>

            {/* ⛔ PANELEN under raden, full bredd. */}
            {harDetaljer && !rader ? (
              <div id={panelId} hidden={!oppen} className="mt-2 text-etikett text-ink-secondary">
                {h.details}
              </div>
            ) : null}
            </OpsCard>
            </RadOmslag>
          </li>
        );
      })}
    </ul>
  );
  /*
   * ⛔ TIDSRUBRIKERNA (0.321.0, lifehub.app#1240). CP valde Idag 2.4: en lång lista blir lättare att skumma med rubriker efter tid, som i Outlook.
   * Rubriken är liten och dämpad, och luften mellan grupperna är större än mellan raderna (CP 2026-12-10 om Heldag och Under dagen). En grupp utan
   * rader får ingen rubrik. Varje del är en egen lista med rubriken som namn, så skärmläsaren hör var den är.
   */
  const ordTid = ORD_TIDSRUBRIKER;
  const list = tidsrubriker ? (
    <div className="flex flex-col gap-6" aria-label={ariaLabel} role="group" data-tidsrubriker="">
      {tidsgrupper(events).map((g) => {
        const rubrik = ordTid[g.nyckel][sprak === "en" ? "en" : "sv"];
        return (
          <section key={g.nyckel} className="flex flex-col gap-2" data-tidsgrupp={g.nyckel}>
            <h2 className="m-0 text-meta font-medium text-ink-muted">{rubrik}</h2>
            {ritaLista(g.poster, rubrik)}
          </section>
        );
      })}
    </div>
  ) : ritaLista(events, ariaLabel);

  // ⛔ PANELEN LIGGER I EN PORTAL när den är öppen och ritar ingenting när den är stängd: utan `radkallor` är utdata exakt som förut.
  const radpanel = radkallorK ? <OpsRadPanel rad={radRad} form="idag" radkallor={radkallorK} onStang={() => setRadId(null)} statusWords={statusWords} sprak={sprak} /> : null;

  const detaljpanel = rader && detaljRad ? <PanelDialog oppen onStang={() => setDetaljId(null)} titel={detaljRad.title}>
    <OpsHandelsePanel handelse={idagradTillHandelse(detaljRad, detaljRad.ursprung?.modul ?? "", franModulEtikett, statusWords)} onTillbaka={() => setDetaljId(null)} atgarder={detaljRad.atgard} statusWords={statusWords} sprak={sprak} />
  </PanelDialog> : null;
  if (!actionHint) return radpanel || detaljpanel ? <>{list}{radpanel}{detaljpanel}</> : list;

  /*
   * ⛔ ÖVER LISTAN OCH INTE UNDER DEN. Förklaringen är något man behöver INNAN
   * man börjar leta efter knappar, och under en lista med tjugo rader hade den
   * lästs av den som redan gett upp.
   */
  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-etikett text-ink-muted">{actionHint}</p>
      {list}
      {radpanel}
      {detaljpanel}
    </div>
  );
}



/**
 * OpsEventLists förvalda texter (0.46.0, cllp/bolag-ops#528). Den enda källan till dem: den inre komponentens förval pekar hit.
 * @type {import("../lib/ord.js").Ordbok}
 */
export const ORD_OPSEVENTLIST = {
  expandLabel: { sv: "Visa detaljer för", en: "Show details for" },
  skapadAvEtikett: { sv: "Skapad av", en: "Created by" },
  iModulEtikett: { sv: "i", en: "in" },
  franModulEtikett: { sv: "Från", en: "From" },
};

/**
 * Radens ord i Idag 2.4 del 2 (0.322.0): långtryckets Öppna och Dela, och svepets Bocka av.
 * @type {{ oppna: { sv: string, en: string }, dela: { sv: string, en: string }, bockaAv: { sv: string, en: string } }}
 */
export const ORD_IDAGRAD = {
  oppna: { sv: "Öppna", en: "Open" },
  dela: { sv: "Dela", en: "Share" },
  bockaAv: { sv: "Bocka av", en: "Check off" },
};

/**
 * Svepet och långtrycket bara i radlistan (`rader`). Kalenderns och de andra listornas kort ritas utan omslag, som förut.
 * @param {{ aktiv: boolean, namn: string, poster: import("./OpsAtgardsblad.jsx").Atgard[], bockaAv?: () => void | Promise<unknown>, bockaAvEtikett: string, children: import("react").ReactNode }} props
 */
function RadOmslag({ aktiv, namn, poster, bockaAv, bockaAvEtikett, children }) {
  if (!aktiv) return children;
  return (
    <RadGester namn={namn} poster={poster} bockaAv={bockaAv} bockaAvEtikett={bockaAvEtikett}>
      {children}
    </RadGester>
  );
}

/**
 * Tidsrubrikernas ord (0.321.0, lifehub.app#1240). En egen ordbok och inte props: rubrikerna är ramverkets indelning, och samma ord i varje app.
 * @type {Record<import("../lib/events.js").Tidsgrupp, { sv: string, en: string }>}
 */
export const ORD_TIDSRUBRIKER = {
  forsenat: { sv: "Försenat", en: "Overdue" },
  idag: { sv: "Idag", en: "Today" },
  imorgon: { sv: "I morgon", en: "Tomorrow" },
  veckan: { sv: "Denna vecka", en: "This week" },
  senare: { sv: "Senare", en: "Later" },
  odaterat: { sv: "Utan datum", en: "No date" },
};

/**
 * Radens klickyta i radlistan (`rader`). ⛔ HÖGER KANT I RADENS KANT, INTE 12 PX FÖRBI (lifehub.app#1337 och #1338, mac2023:s mätning
 * 2026-12-15). Ytan nådde `-inset-x-3`, 12 px utanför raden åt båda hållen. Raden i listan har ingen egen sidmarginal, så de 12 px åt
 * höger hamnade utanför listan: rullytan mätte 370 px innehåll i 358 px och gick att dra åt sidan. `overflow-x-hidden` (0.322.1) stoppade
 * draget men inte bredden. Åt vänster står 12 px kvar: där ligger slagets kant (`pl-3`), och ett överflöd åt vänster går inte att rulla till.
 */
const RADENS_TACKER = "after:-left-3 after:right-0 after:-inset-y-4 after:rounded-none";

/**
 * OpsEventList på det språk appen ritas på (`OpsSprakProvider`), med ordbokens texter där appen inte skickat egna.
 * @param {Parameters<typeof OpsEventListRitad>[0]} props
 */
export function OpsEventList(props) {
  const kontext = useOpsSprak();
  const sprak = props.sprak ?? kontext;
  return <OpsEventListRitad {...forvalda(ORD_OPSEVENTLIST, sprak)} {...definierade(props)} sprak={sprak} />;
}

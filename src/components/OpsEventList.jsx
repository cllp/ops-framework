import { useEffect, useState } from "react";
import { definierade, forvalda } from "../lib/ord.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { cx } from "../lib/cx.js";
import { tidsgrupper, urgency } from "../lib/events.js";
import { useHandelseOppnare } from "../lib/handelsekontext.js";
import { HandelseLank } from "./HandelseLank.jsx";
import { OpsListrad, OpsListradLista, listradnamn } from "./OpsListrad.jsx";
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
 * ⛔ 0.327.0 (lifehub.app#1346): RADEN ÄR `OpsListrad`, och pilen står till höger i raden igen, i en rad som är en rad och inte ett kort. Titeln
 * står på en egen rad och kortas med en ellips; hela titeln står i panelen. Stycket ovan är historik.
 *
 * ── ⛔ FÄRGEN BÄR INTE BETYDELSEN ────────────────────────────────────────
 *
 * En försenad rad är röd OCH säger "Försenat" (sedan 0.327.0 för skärmläsaren i meta-raden, och synligt i rubriken Försenat). Samma regel som `OpsCard`s
 * kantfärger och `OpsProvenance`: en färg går inte att läsa upp och är osynlig
 * för var tjugonde man. Ordet kommer ur `labels`, så appen kan skriva sitt eget
 * språk, men det går inte att få bort det.
 */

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
 * @param {boolean} [props.rader] Radlistan i Idag och Kommande (#1313): titeln öppnar panelen, raden har svep och långtryck, och den utfällda raden bär
 *   knapparna för nästa steg (källans första ifylld, Öppna, källans övriga). Utan propen är raden samma `OpsListrad`, utan panel och gester.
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
  // försenat är det enda läget som står i larmfärgen, alltså det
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
   *
   * ⛔ RADEN ÄR `OpsListrad` (0.327.0, lifehub.app#1346), DEN ENDA LISTRADEN. Här stod till 0.322 ett eget kort per händelse med en rad färgade märken
   * ovanför titeln (status, roll, brådska, slag) och en datumrad. CP 2026-12-15 valde en rad för allt som listas: kanten, ikonen, titeln på en rad och en
   * meta-rad i grått. Brådskan står i meta-raden i rött med ordet för skärmläsaren, rollen och slaget som text, och statusen som högst en etikett till
   * höger (akut som en röd prick före titeln). Märkena finns inte längre som märken.
   * @param {import("../lib/events.js").OpsEvent[]} poster @param {string | undefined} etikett
   */
  const ritaLista = (poster, etikett) => (
    <OpsListradLista ariaLabel={etikett}>
      {poster.map((h) => {
        const state = urgency(h);
        const marke = word[state];
        const url = h.url;
        const arRadlank = !h.handelseId && Boolean(kallaForRad(radkallorK, h.id));
        const harDetaljpanel = rader && !h.handelseId && !arRadlank && Boolean(h.details || h.skapadAv || h.ursprung);
        // ⛔ Raden fylls av titelns tryckyta (`::after`), och raden själv är dess positionerade förälder. Under md är knappens egen ruta 44 px (#460),
        // men den negativa marginalen gör att raden inte växer av den: hela raden är ändå tryckytan.
        // ⛔ KNAPPENS RUTA VÄXER UPPÅT, INTE NED (cllp/lifehub.app#1640): med lika stor marginal åt båda håll gick den 9 px in i meta-radens länk, så att
        // ett tryck nära titelns underkant kunde öppna ärendet på GitHub. Marginalerna är tillsammans lika stora som förut, och `pt-3` håller texten kvar på sin rad.
        const tacker = "after:inset-0 after:rounded-md block max-w-full truncate pt-3 -mt-4.5 -mb-1.5 md:my-0 md:pt-0";
        const rubrik = listradnamn(h.title, ordSprak);
        const titel = h.handelseId && oppnaHandelse ? (
          <HandelseLank id={h.handelseId} oppna={oppnaHandelse} tacker="after:inset-0 after:rounded-md">
            {rubrik}
          </HandelseLank>
        ) : arRadlank ? (
          <RadLank onOppna={() => setRadId(h.id)} tacker={tacker}>
            {rubrik}
          </RadLank>
        ) : harDetaljpanel ? (
          <RadLank onOppna={() => setDetaljId(h.id)} tacker={tacker}>{rubrik}</RadLank>
        ) : (
          rubrik
        );

        /*
         * ⛔ META-RADEN: hur långt bort (i rött när det är försenat, med ordet för skärmläsaren), deadlinen, slaget, rollen, numret och var posten hör
         * hemma. ⛔ DEADLINEN STÅR PÅ RADEN också i radlistan (CP i lifehub.app: "Om det finns en deadline på aktiviteten så skriv det."): "Om 3 dagar"
         * och "Senast 12 okt" säger olika saker, och appen tar redan bort dagnumret ur `when` när raden har en deadline. Saknar raden `when` står
         * deadlinen först, där tiden annars står.
         */
        /** @type {import("./OpsListrad.jsx").Metadel[]} */
        const meta = [];
        const nar = h.when || h.deadline;
        if (nar || (state === "forsenat" && marke)) {
          meta.push({
            id: "nar",
            fara: state === "forsenat",
            innehall: marke ? (
              state === "forsenat" ? (
                nar ? (
                  <>
                    <span className="sr-only">{marke}: </span>
                    {nar}
                  </>
                ) : (
                  marke
                )
              ) : nar ? `${marke}, ${nar}` : marke
            ) : (
              nar
            ),
          });
        } else if (marke) meta.push({ id: "nar", innehall: marke });
        if (h.when && h.deadline) meta.push({ id: "deadline", innehall: h.deadline });
        if (h.kind) meta.push({ id: "slag", innehall: h.kind });
        if (h.role) meta.push({ id: "roll", innehall: h.role });
        if (url) {
          meta.push({
            id: "lank",
            // ⛔ Numret kortas aldrig bort (cllp/lifehub.app#1640): en länk som inte syns går inte att trycka på, och dess yta hamnade under pilen.
            fast: true,
            innehall: (
              <a
                href={url}
                onClick={(e) => onNavigate?.(url, e)}
                target={onNavigate ? undefined : "_blank"}
                rel={onNavigate ? undefined : "noopener noreferrer"}
                className="relative z-10 rounded-sm text-ink-secondary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {/* ⛔ Synlig text är `urlLabel` (#183) eller "Öppna". Skärmläsarnamnet tar alltid med titeln så tio länkar inte uppläses som samma ord. */}
                <span aria-hidden="true">{h.urlLabel || "Öppna"}</span>
                <span className="sr-only">{h.urlLabel ? `${h.urlLabel} ${rubrik}` : `Öppna ${rubrik}`}</span>
              </a>
            ),
          });
        }
        if (h.ursprung && rader) meta.push({ id: "ursprung", innehall: h.ursprung.modul });
        if (h.updatedAt) meta.push({ id: "andrad", innehall: h.updatedAt });

        /*
         * ⛔ NÄSTA STEG I DEN UTFÄLLDA RADEN (CP 2026-12-15, skissen: "Godkänn", "Öppna", "Senare"). Källans första knapp är den viktigaste och står
         * ifylld först, Öppna (panelen med allt) efter den, och källans övriga knappar tysta efter det. Dela står i panelen, inte här: raden är för att
         * göra nästa sak, panelen för att se och dela allt.
         */
        /** @type {import("./OpsListrad.jsx").Listradsknapp[]} */
        const knappar = [];
        let kallanHarKnappar = false;
        if (rader) {
          const kalla = arRadlank ? kallaForRad(radkallorK, h.id) : null;
          const losta = kalla ? losKnapprad(kalla.manifest, h, "OpsEventList") : null;
          const kallans = (losta?.atgarder ?? []).map((a) => ({ id: `kalla-${a.id}`, etikett: a.etikett, onClick: a.onClick, href: a.href, nyFlik: a.nyFlik, pagarEtikett: a.pagarEtikett }));
          const handelseId = h.handelseId;
          const oppnaRad = handelseId && oppnaHandelse ? () => oppnaHandelse(handelseId) : arRadlank ? () => setRadId(h.id) : harDetaljpanel ? () => setDetaljId(h.id) : null;
          const oppnaKnapp = oppnaRad ? [{ id: "oppna", etikett: ordRad.oppna[ordSprak], onClick: oppnaRad }] : [];
          const somOppna = (/** @type {string} */ e) => {
            const t = e.trim().toLocaleLowerCase(ordSprak);
            return t === ordRad.oppna.sv.toLocaleLowerCase("sv") || t === ordRad.oppna.en.toLocaleLowerCase("en");
          };
          const egna = oppnaRad ? kallans.filter((a) => !somOppna(a.etikett)) : kallans;
          kallanHarKnappar = egna.length > 0;
          knappar.push(...egna.slice(0, 1), ...oppnaKnapp, ...egna.slice(1));
        }
        // ⛔ PILEN BARA NÄR DET FINNS NÅGOT ATT FÄLLA UT: text, bilagor, ursprunget (listan utan panel) eller källans egna knappar. Öppna ensamt är
        // ingen utfällning: titeln öppnar redan panelen.
        // ⛔ ANTECKNINGEN ÄR RADENS KORTA TEXT NÄR RADEN INTE HAR `details` (0.327.0): i panelen står den i sin mjuka ruta, i den utfällda raden som texten.
        const utfallning = h.details ?? (typeof h.anteckning === "string" && h.anteckning ? <p className="m-0 whitespace-pre-line">{h.anteckning}</p> : undefined);
        const harInnehall = Boolean(utfallning || h.bilagor || (!rader && (h.skapadAv || h.ursprung)));

        const under = h.atgard || h.svar ? (
          <>
            {h.atgard ? <div className="flex">{h.atgard}</div> : null}
            {/* ⛔ SVARET I RADEN (0.322.0, Idag 2.4 del 2): en inbjudan som inte är besvarad går att besvara utan att öppnas. */}
            {h.svar ? (
              <div role="group" aria-label={h.svar.etikett} className="flex flex-wrap gap-2" data-svar-i-raden="">
                {h.svar.alternativ.map((a) => (
                  <OpsButton key={a.varde} variant="secondary" size="sm" onClick={() => h.svar?.onSvara(a.varde)}>
                    {a.etikett}
                  </OpsButton>
                ))}
              </div>
            ) : null}
          </>
        ) : null;

        return (
          <OpsListrad
            key={h.id}
            namn={rubrik}
            titel={titel}
            slag={h.slag}
            slagLabel={h.slagLabel}
            edge={h.slag === undefined ? h.edge : undefined}
            edgeLabel={h.slag === undefined ? h.edgeLabel : undefined}
            ikon={h.kindIcon}
            akut={h.status === "akut" ? statusWords.akut || "" : undefined}
            meta={meta}
            tid={h.tid}
            etikett={h.status && h.status !== "akut" ? statusWords[h.status] : undefined}
            sedd={h.ny === false}
            utfallning={utfallning}
            bilagor={h.bilagor}
            knappar={harInnehall || kallanHarKnappar ? knappar : []}
            under={under}
            efterUtfallning={
              !rader && (h.skapadAv || h.ursprung) ? (
                <Ursprungsrad
                  skapadAv={h.skapadAv}
                  skapad={h.skapad}
                  ursprung={h.ursprung}
                  skapadAvEtikett={skapadAvEtikett}
                  iModulEtikett={iModulEtikett}
                  franModulEtikett={franModulEtikett}
                  sprak={sprak}
                  onNavigate={onNavigate}
                  komponent="OpsEventList"
                />
              ) : undefined
            }
            expandLabel={expandLabel}
            omslag={rader ? (inre) => (
              <div data-rak-post="">
                <RadGester namn={rubrik} poster={langtryckPoster(h, arRadlank)} bockaAv={h.bockaAv} bockaAvEtikett={ordRad.bockaAv[ordSprak]}>
                  {inre}
                </RadGester>
              </div>
            ) : undefined}
          />
        );
      })}
    </OpsListradLista>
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
            {/* ⛔ FÖRSENAT I RÖTT (lifehub.app#1346, skissen), de andra rubrikerna dämpade. Ordet står där, så färgen bär inte betydelsen ensam. */}
            <h2 className={cx("m-0 ml-3 text-meta font-medium", g.nyckel === "forsenat" ? "text-danger" : "text-ink-muted")}>{rubrik}</h2>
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
 * OpsEventList på det språk appen ritas på (`OpsSprakProvider`), med ordbokens texter där appen inte skickat egna.
 * @param {Parameters<typeof OpsEventListRitad>[0]} props
 */
export function OpsEventList(props) {
  const kontext = useOpsSprak();
  const sprak = props.sprak ?? kontext;
  return <OpsEventListRitad {...forvalda(ORD_OPSEVENTLIST, sprak)} {...definierade(props)} sprak={sprak} />;
}

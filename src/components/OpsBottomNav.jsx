import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { definierade, forvalda } from "../lib/ord.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import * as Dialog from "@radix-ui/react-dialog";
import { cx } from "../lib/cx.js";
import { KryssIkon, MenuIcon, PlusIkon } from "./icons.jsx";
import { TALK_ORD } from "../lib/talk.js";
import { avdelningsBreddklass, entryActive, validateNav } from "../lib/nav.js";
import { OpsCountBadge } from "./counter.jsx";
import { ARKRAD_IKON, radBehallare, radKlass } from "../lib/radKlass.js";
import { validateLangtryck } from "../lib/nav.js";
import { kordarePafunktion, MenyAvdelningar, menyAppAvdelning, menyFot, menySektioner, MenyTillbakaKnapp, undervyansHojd, validateMeny } from "./OpsMeny.jsx";
import { useSkapaGenvag } from "./OpsSkapaGenvag.jsx";
import { LANGTRYCK_KLASS, LANGTRYCK_SYNS, useLangtryck } from "./useLangtryck.js";
import { useTangentbordUppe } from "../lib/tangentbord.js";
import { OVANFOR_PANEL, usePanelOppen, useRotmarke } from "../lib/panellager.js";

/**
 * Bottennavigering för smal skärm (under `md`). Renderas av `OpsAppShell` men
 * exporteras också fristående.
 *
 * ⛔ Varför den ligger fast i botten och inte i dokumentflödet: en meny som
 * knuffar innehållet när den öppnas gör att sidan hoppar, och det är just den
 * ryckigheten som gjorde det gamla skalet knöligt i mobilen. Fast position plus
 * `padding-bottom` på `main` (som `OpsAppShell` sätter) löser båda.
 *
 * ⛔ Beteendet i överflödes-sheeten (fokusfälla, Escape, klick utanför,
 * scroll-lås, ur DOM när stängd, fokus tillbaka till knappen) är Radix, inte
 * handskrivet. Se skälen i OpsModal.
 *
 * Kontraktet: högst fyra toppdestinationer i raden, `Meny` alltid sist och
 * öppnar resten i en sheet. Ordningen i `nav` är appens beslut, ingen "smart"
 * prioritering.
 *
 * ── ⛔ HUVUDÅTGÄRDEN, OCH VARFÖR DEN TAR EN PLATS I RADEN ────────────────
 *
 * `primaryAction` är den enda saken man GÖR i stället för går till. Den ritas
 * som en rund knapp mitt i raden, större än flikarna och i accentfärg, eftersom
 * den inte är en destination bland andra.
 *
 * ⛔ NÄR DEN FINNS RYMS EN DESTINATION MINDRE, och det är ingen besparing att
 * göra på. Raden är 390 px på en telefon. Fyra flikar plus Meny plus en knapp på
 * 56 px ger 6 platser, alltså 56 px var med noll luft, och etiketterna blir
 * avhuggna. Med tre flikar plus Meny blir det 4 textplatser runt knappen, vilket
 * är exakt vad mönstret på telefoner ser ut som.
 *
 * ── ⛔ RADEN GÖMS MEDAN TANGENTBORDET ÄR UPPE (0.152.0, cllp/ops-framework#461) ───
 *
 * CP 2026-10-28, en skärmbild från iPhone: raden stod kvar mellan skrivfältet och tangentbordet och tog ungefär 110 px av en skärm där
 * meddelandena fick en sjättedel. Medan ett textfält har fokus OCH `visualViewport` har krympt tydligt (`useTangentbordUppe`) göms hela
 * raden, mikrofonknappen med. Den kommer tillbaka när fokus lämnar fältet eller viewporten växer igen. En extern tangentbordsenhet ger fokus
 * utan någon krympning, och där syns raden som vanligt. Platsen raden reserverar (`main`:s padding, toasten, chattens höjd) försvinner med den:
 * `tokens.css` nollar `--bottom-nav-h` och `--bottom-nav-overhang` medan `data-ops-tangentbord` står på <html>. Safaris egen formulärrad
 * (upp, ned, klar) är webbläsarens och går inte att ta bort från en webbsida.
 *
 * ⛔ Knappen är INTE en länk och hamnar inte i menyn. Den öppnar något i appen,
 * och en åtgärd som ligger i en destinationslista läses som en sida man kan
 * navigera tillbaka från.
 */

const MAX_IN_ROW = 4;

/**
 * Utan Meny är raden bara flikarna (gästens telefon). Fem ryms: Översikt, Chatt, Kalender, Bibliotek och Ärenden.
 * Med Meny är den femte platsen Menyn, och taket förblir fyra.
 */
const MAX_UTAN_MENY = 5;

/** Med en huvudåtgärd i mitten ryms färre flikar. Mätt, se filhuvudet. */
const MAX_IN_ROW_WITH_ACTION = 3;

/**
 * Så många flikar kan skalet be om bredvid mittknappen (`antalFlikar`, cllp/lifehub.app#1743): Hem, Idag, Kalender och Verktyg.
 *
 * ⛔ MÄTT, INTE ANTAGET (`check-skalyta --bara-hem`). Med lika breda platser fick "Kalender" 51 px av 320 bredvid mikrofonen och Meny, och med texten i
 * Stor behöver ordet 64. Med fyra flikar får varje plats därför bredd efter sitt ord, aldrig under 44 px (`tat` i `platsKlass`): Hem och Idag är
 * korta, och det de inte behöver går till Kalender och Verktyg. Med tre flikar är platserna lika breda som förut.
 * ⛔ Under 360 px räckte inte det heller med texten i Stor: Kalender klipptes 8 px och Verktyg 7. Där är luften runt orden 2 px i stället för 4, och
 * den flytande raden har 12 px till skärmkanten och 8 px till mikrofonen i stället för 16 och 12. Ordet går före luften: ingen etikett tas bort.
 */
const MAX_ANTAL_FLIKAR = 4;

/**
 * @param {object} props
 * @param {import("../lib/nav.js").NavPost[]} props.nav
 * @param {import("../lib/nav.js").NavPost[]} [props.moreNav] Överlopp till Mer-sheeten. ⛔ När skalet skickar den här är det SAMMA lista som header-hamburgaren (`nav.slice(smaltTak)`). Utan den (fristående användning) beräknas överlopp från `tak`.
 * @param {number} [props.antalFlikar] (cllp/lifehub.app#1743) Hur många av `nav` som står i raden, 1 till 4, när det inte är förvalet (tre med
 *   `primaryAction`, fem med `utanMeny`, annars fyra). Skalet ger 4 när appen har `fasta.hem`. ⛔ Utan den hade den fjärde fliken bredvid mikrofonen
 *   försvunnit utan ett ord, eftersom skalet säger att inget ligger i Meny.
 * @param {string} props.activeHref
 * @param {(href: string, event: any) => void} [props.onNavigate]
 * @param {string} [props.menuLabel] Text på Meny-platsen.
 * @param {string} [props.navLabel] Skärmläsarnamn på bottenraden. ⛔ MÅSTE skilja
 *   sig från toppradens. Båda raderna ligger i DOM:en samtidigt och döljs med
 *   CSS, så i en riktig webbläsare är bara en i tillgänglighetsträdet, men i ett
 *   test finns ingen CSS. Delar de namn går de inte att skilja åt, och varje
 *   `getByRole` i en app som bygger på ramverket får dubbletter.
 * @param {string} [props.sheetLabel] Rubrik i överflödes-sheeten (annonseras av skärmläsaren).
 * @param {string} [props.closeLabel] Skärmläsarnamn på stängknappen i sheeten.
 * @param {string} [props.badgeText] Skärmläsarord efter siffran i en badge, t.ex. "olästa" eller "att göra". Appen bestämmer vad den räknar.
 * @param {Huvudatgarden} [props.primaryAction] Det man GÖR här, inte går till. Ritas som en rund knapp mitt i raden. `label` är knappens namn för skärmläsare och står aldrig som text: en rund knapp har ingen plats för ord.
 * @param {import("react").ReactNode} [props.menuExtras] Extra kontroller i Mer-sheeten (samma som header-hamburgaren), t.ex. tema och helskärm.
 * @param {import("./OpsMeny.jsx").MenyKonfiguration} [props.meny] Skalets meny (#164, andra granskningen), SAMMA `meny`-prop som
 *   `OpsAppShell` (`meny.sektioner`, `meny.onLoggaUt`, `meny.appVersion`, `meny.rubrik`,
 *   `meny.loggaUtEtikett`). Sheeten visar samma innehåll och i samma ordning som header-
 *   hamburgaren: appens sektioner, navigeringens överflödsrader, `menuExtras`, Logga ut, versionerna.
 *   `meny.rubrik` styr då även sheetens rubrikrad (annars `sheetLabel`).
 * @param {string} [props.langtryckText] (0.103.0, #382) Andra halvan av mittknappens namn när den är en mikrofon med skapa bakom: "Håll inne för att skapa". Namnet blir "TALK, prata in. Håll inne för att skapa", så att den som inte ser plusset hör att det finns en väg till.
 * @param {boolean} [props.flytande] (#1313) Tre destinationer i egen kapsel och huvudåtgärden som separat cirkel. Kräver utanMeny: skalets profil bär menyn. Förval false bevarar befintlig rad.
 * @param {boolean} [props.utanMeny] (0.190.0, cllp/lifehub.app#658 del B) Ingen Meny-plats och inget ark: raden är bara flikarna. För gästens telefonvy, där Chatt, Kalender och
 *   Bibliotek är allt som finns och en Meny hade öppnat ett tomt ark. ⛔ KASTAR OM NÅGOT HADE HAMNAT I ARKET (fler poster än raden rymmer, `moreNav`, `meny`, `menuExtras`): en post utan
 *   plats hade varit en sida ingen kan nå.
 * @param {import("../lib/nav.js").Langtrycket} [props.menyLangtryck] (cllp/ops-framework#685) Vad ett långtryck på Meny gör. Skalet ger gruppanelen här
 *   (CP 2026-12-04 00.30: "långpress på meny kan öppna också"; sedan #727 gruppanelen och inte gruppkolumnen), när appen ger `grupper`. Ett vanligt tryck öppnar arket som förut.
 *   Utelämnad: Meny går inte att hålla in.
 * @param {{ href: string, oppen: boolean, onOppen: (oppen: boolean) => void, snabbmeny?: boolean, onTillSidan?: () => void }} [props.ark] (0.89.0) Fliken med det här href öppnar app-arket i stället för att navigera. Medan arket är öppet är den fliken den aktiva. `snabbmeny` (0.184.0): ett tryck öppnar snabbmenyn (`onOppen`), ett långtryck går till sidan (`onTillSidan`) i stället för Skapa app.
 */
function OpsBottomNavRitad({
  nav,
  moreNav,
  antalFlikar,
  activeHref,
  onNavigate,
  primaryAction,
  menuLabel = ORD_OPSBOTTOMNAV.menuLabel.sv,
  navLabel = ORD_OPSBOTTOMNAV.navLabel.sv,
  sheetLabel = ORD_OPSBOTTOMNAV.sheetLabel.sv,
  closeLabel = ORD_OPSBOTTOMNAV.closeLabel.sv,
  badgeText = ORD_OPSBOTTOMNAV.badgeText.sv,
  langtryckText = ORD_OPSBOTTOMNAV.langtryckText.sv,
  menuExtras,
  meny,
  ark,
  utanMeny = false,
  flytande = false,
  menyLangtryck,
}) {
  validateNav(nav, "OpsBottomNav");
  if (antalFlikar !== undefined && !(Number.isInteger(antalFlikar) && antalFlikar >= 1 && antalFlikar <= MAX_ANTAL_FLIKAR)) {
    throw new Error(`OpsBottomNav: antalFlikar ska vara ett heltal från 1 till ${MAX_ANTAL_FLIKAR}, eller utelämnas. Fick ${JSON.stringify(antalFlikar)}. Fler flikar ryms inte på en telefon.`);
  }
  if (typeof flytande !== "boolean") throw new Error("OpsBottomNav: flytande ska vara boolean.");
  if (flytande && !utanMeny) throw new Error("OpsBottomNav: flytande kräver utanMeny, menyn ska nås via skalets profil.");
  if (menyLangtryck !== undefined) validateLangtryck({ label: menuLabel, langtryck: menyLangtryck }, "OpsBottomNav: menyLangtryck");
  // ⛔ #685: MENYS LÅNGTRYCK GÅR GENOM SAMMA KROK SOM ALLA ANDRA I RADEN, med samma hålltid (`LANGTRYCK_MS`). CP 00.30: "Samma tid överallt."
  const menyLang = useLangtryck({ onLangtryck: menyLangtryck && !utanMeny ? menyLangtryck.onLangtryck : null, haptik: true });
  if (meny) validateMeny(meny, "OpsBottomNav");
  const tangentbordUppe = useTangentbordUppe();
  // ⛔ 0.231.0 (cllp/ops-framework#602): MEDAN EN PANEL ÄR ÖPPEN ÄR FLIKARNA DÄMPADE OCH `inert`, OCH BARA TALK GÅR ATT TRYCKA PÅ. Se `Dampad`.
  const panelOppen = usePanelOppen();
  // Panelerna slutar ovanför raden (`--panel-botten` i tokens.css), och det talet finns bara medan raden finns.
  useRotmarke("data-ops-med-bottenrad");
  const [oppen, setOppen] = useState(false);
  // ⛔ #166: SAMMA UNDERVY-VÄXLING SOM `OpsAppShell`s header-popover, se dess
  // filhuvud. Sheeten är den SMALA skärmens yta för samma meny, och den ska
  // byta innehåll på plats precis som popovern, inte öppna en egen dialog.
  const [aktivUndervy, setAktivUndervyRad] = useState(/** @type {import("./OpsMeny.jsx").MenyRad | null} */ (null));
  const menyYta = useRef(/** @type {HTMLDivElement | null} */ (null));
  const [menyHojd, setMenyHojd] = useState(/** @type {number | undefined} */ (undefined));
  const setAktivUndervy = (/** @type {import("./OpsMeny.jsx").MenyRad | null} */ rad) => {
    setMenyHojd(undervyansHojd(rad, menyYta.current));
    setAktivUndervyRad(rad);
  };
  const stangArket = (/** @type {boolean} */ nasta) => {
    setOppen(nasta);
    if (!nasta) setAktivUndervy(null);
  };
  const kor = kordarePafunktion(() => stangArket(false));

  if (primaryAction && (typeof primaryAction.label !== "string" || typeof primaryAction.onClick !== "function")) {
    throw new Error(
      "OpsBottomNav: primaryAction måste ha label (sträng) och onClick (funktion). " +
        "Etiketten är knappens enda namn för den som inte ser den, och en rund knapp utan namn är en knapp ingen kan använda.",
    );
  }
  if (primaryAction && primaryAction.langtryck !== undefined && typeof primaryAction.langtryck !== "function") {
    throw new Error("OpsBottomNav: primaryAction.langtryck måste vara en funktion eller utelämnas. En knapp som ser ut att gå att hålla in och inte gör något är värre än ingen genväg.");
  }

  const tak = antalFlikar ?? (primaryAction ? MAX_IN_ROW_WITH_ACTION : utanMeny ? MAX_UTAN_MENY : MAX_IN_ROW);
  const inRow = nav.slice(0, tak);
  // Skalets fyra flikar: bredd efter ordet, se `MAX_ANTAL_FLIKAR`. Den som inte ger `antalFlikar` har lika breda platser som förut.
  const tat = antalFlikar !== undefined && inRow.length > MAX_IN_ROW_WITH_ACTION;

  // Knappen delar raden på mitten. Udda antal flikar ger en extra till vänster,
  // vilket är rätt håll: den första fliken är den man trycker oftast.
  const brytpunkt = Math.ceil(inRow.length / 2);

  // ⛔ SHEETEN = HEADERNS MER-LISTA, INTE EN ANDRA SANNING.
  //
  // Skalet skickar `moreNav` (= `nav.slice(smaltTak)`), samma poster som
  // desktop-hamburgaren. Då är det EN meny med två ytor: popover på md+,
  // sheet under md. Utan `moreNav` (fristående) är fallback överlopp från `tak`.
  //
  // ⛔ Ingen barn-lyft av bar-poster. Ekonomi syns i bottenraden; dess
  // undersidor nås via Ekonomisidan, inte som dubblett i Mer.
  /** @type {import("../lib/nav.js").NavPost[]} */
  const inMenu = Array.isArray(moreNav) ? moreNav : nav.slice(tak);
  if (utanMeny && (inMenu.length > 0 || meny || menuExtras)) {
    throw new Error(`OpsBottomNav: utanMeny ritar ingen Meny, men ${inMenu.length > 0 ? `${inMenu.length} poster får inte plats i raden (högst ${tak})` : meny ? "meny är given" : "menuExtras är given"}. Det som inte står i raden hade inte gått att nå.`);
  }

  /** @param {string} href @param {any} e */
  const klick = (href, e) => {
    setOppen(false);
    if (onNavigate) onNavigate(href, e);
  };

  // ⛔ SAMMA ORDNING SOM HEADER-HAMBURGAREN (`OpsAppShell`), och SAMMA
  // avgränsarlogik (0.30.0, se `MenyAvdelningar`): ramverkets sektioner,
  // appens egna länkar, navigeringens överflödsrader, `menuExtras`, Logga ut,
  // sist versionerna. Bara med `meny`; utan den är sheeten det gamla
  // överflödet och `menuExtras`.
  /** @type {import("./OpsMeny.jsx").MenyAvdelning[]} */
  const avdelningar = [];
  if (meny) avdelningar.push(...menySektioner({ sektioner: meny.sektioner ?? [], kor, visaUndervy: setAktivUndervy, ark: true }));
  if (meny) {
    const app = menyAppAvdelning({ meny, activeHref, onNavigate, stang: () => stangArket(false), badgeText, ark: true });
    if (app) avdelningar.push(app);
  }
  if (inMenu.length > 0) {
    avdelningar.push({
      key: "nav",
      klass: avdelningsBreddklass(inMenu),
      innehall: inMenu.map((entry) => <SheetPost key={entry.href} entry={entry} activeHref={activeHref} onNavigate={klick} badgeText={badgeText} />),
    });
  }
  if (menuExtras) avdelningar.push({ key: "extras", innehall: <div className="flex items-center gap-0.5 px-1 py-0.5">{menuExtras}</div> });
  if (meny) avdelningar.push(...menyFot({ onLoggaUt: meny.onLoggaUt, loggaUtEtikett: meny.loggaUtEtikett, loggarUtEtikett: meny.loggarUtEtikett, appVersion: meny.appVersion, utanRamverksversion: meny.utanRamverksversion, kor, ark: true }));

  // ⛔ #685: LÅNGTRYCKEN SOM EGNA KNAPPAR FÖR SKÄRMLÄSAREN. Se `LangtryckKnappar`.
  /** @type {import("../lib/nav.js").Langtrycket[]} */
  const langtryckForSkarmlasare = [
    ...inRow.flatMap((p) => (p.langtryck ? [p.langtryck] : [])),
    ...(menyLangtryck && !utanMeny ? [menyLangtryck] : []),
  ];

  // CP:s #1313: destinationerna delar kapsel, mikrofonen är en egen bubbla.
  // Samma knappar och mottagare behåller TALK, långtryck och panelernas inert-läge.
  if (flytande) return (
    <>
      <nav
        aria-label={navLabel}
        data-ops-bottenrad=""
        data-flytande-navigering=""
        {...{ [OVANFOR_PANEL]: "" }}
        data-panel-oppen={panelOppen ? "" : undefined}
        data-tangentbord={tangentbordUppe ? "uppe" : undefined}
        className={cx("pointer-events-none fixed inset-x-0 bottom-0 px-4 pb-(--safe-bottom) md:hidden", tat && "max-[359px]:px-3", panelOppen ? "z-[calc(var(--z-modal)+1)]" : "z-(--z-chrome)", tangentbordUppe && "hidden")}
      >
        {/* ⛔ INGEN KANT I DEN FLYTANDE RADEN (cllp/lifehub.app#1351). 0.322.1 ritade här `data-panelkant`, en solid remsa i panelens färg
            bakom kapseln medan en panel var öppen, för att dölja 16 px mellan panelen och kapseln. CP 2026-12-15: "Se hur panelen huggs av vid
            bubblorna ... Man skall alltså scrolla hela vägen ner bakom." Panelen går nu till skärmens kant (`--panel-botten` 0 i `tokens.css`)
            och får luft i botten (`--panel-lyft`), och raden ligger ovanpå den: lagret lyfts över panelens medan en panel är öppen. */}
        {/* ⛔ TONINGEN NEDTILL (cllp/lifehub.app#1351, CP:s beslut och skissens `.tona.ned`): innehållet som rullar bakom raden är helt täckt från
            skärmens kant upp till radens överkant och tonar sedan ut på `--toning-langd`. Kapslarna ligger ovanpå. Ingen solid remsa: ytan har sidans
            färg (bladets under ett blad) och slutar i en toning, inte i en kant. */}
        {/* Medan Verktyg-kortet är öppet tonas sidan ned under raden (slöjan), och då hade toningen stått som en ljus remsa över slöjan. */}
        {ark?.oppen ? null : <div data-ops-bottenton="" aria-hidden="true" className="ops-bottenton pointer-events-none absolute inset-x-0 bottom-0 -z-10" />}
        <div className={cx("mx-auto flex h-(--bottom-nav-h) max-w-md items-center gap-3", tat && "max-[359px]:gap-2")}>
          <div data-flytande-kapsel="" className={cx("ops-glas pointer-events-auto relative flex min-w-0 flex-1 items-stretch rounded-full", tat ? "px-1" : "px-2")}>
            <FlikMarkering nyckel={`${activeHref}|${ark?.oppen ? "ark" : ""}`} />
            <Dampad pa={panelOppen}>
              {inRow.map((entry) => <BottomPost key={entry.href} entry={entry} activeHref={activeHref} ark={ark} onClick={(e) => klick(entry.href, e)} badgeText={badgeText} tat={tat} flytande />)}
            </Dampad>
          </div>
          {primaryAction ? (
            <div className="pointer-events-auto shrink-0" data-flytande-huvudatgard="">
              {primaryAction.talk ? <Huvudatgard atgard={primaryAction} langtryckText={langtryckText} flytande /> : <Dampad pa={panelOppen}><Huvudatgard atgard={primaryAction} langtryckText={langtryckText} flytande /></Dampad>}
            </div>
          ) : null}
        </div>
      </nav>
      <LangtryckKnappar langtryck={langtryckForSkarmlasare} dold={tangentbordUppe} dampad={panelOppen} />
    </>
  );

  return (
    <>
    {/* `pb-(--safe-bottom)`: utan säker yta hamnar knapparna under hemindikatorn
        på en iPhone, och det syns bara på riktig hårdvara.
        `data-ops-bottenrad`: `useFullHeight` mäter radens övre kant här (0.32.1), och ett attribut är stabilare än ett aria-namn appen kan byta.
        ⛔ 0.231.0: `OVANFOR_PANEL` OCH `pointer-events-auto` (cllp/ops-framework#602). Raden står kvar ovanför en öppen panel, och en modal
        Radix-panel sätter `pointer-events: none` på <body> och stänger sig på ett tryck utanför sig. Attributet säger till panelen att ett tryck här
        inte är ett tryck utanför (`skyddaOvanforPanel`), och `auto` gör att trycket når raden alls. Det dämpade i raden är `inert` (se `Dampad`). */}
    <nav
      aria-label={navLabel}
      data-ops-bottenrad=""
      {...{ [OVANFOR_PANEL]: "" }}
      data-panel-oppen={panelOppen ? "" : undefined}
      data-tangentbord={tangentbordUppe ? "uppe" : undefined}
      className={cx(
        "pointer-events-auto fixed inset-x-0 bottom-0 bg-surface pb-(--safe-bottom) md:hidden",
        ark?.snabbmeny && ark.oppen ? "z-(--z-modal)" : "z-(--z-chrome)",
        tangentbordUppe && "hidden",
      )}
    >
      {/* ⛔ 0.231.0: KANTEN MELLAN PANELEN OCH RADEN. Panelen slutar `--bottom-nav-overhang` ovanför raden så att mikrofonen sticker upp över
          något som ligger under den, och inte under panelen (en panel ligger på `--z-modal`, raden på `--z-chrome`). Kanten fyller den remsan i
          panelens färg, i radens lager, så att panelen och raden möts utan glipa. Ett tryck på den hör till raden och stänger ingen panel.
          ⛔ EN PIXEL HÖGRE ÄN LYFTET (granskningen av 0.235.0): kanten mäts från radens innerkant, under kantlinjen, men panelen slutar `--panel-botten` upp, som räknar med
          kantlinjen. Mätt med Playwright vid 390 px: panelen slutade på 759 och kanten började på 760, och raden mellan visade det som låg bakom. Under en panel på `canvas`
          syntes den inte (samma färg bakom), under ett blad på `raised` i mörkt tema var den ett mörkt streck. Färgen följer bladet (`tokens.css`, `data-ops-blad-oppet`). */}
      {panelOppen ? <div data-panelkant="" aria-hidden="true" className="absolute inset-x-0 bottom-full h-[calc(var(--bottom-nav-overhang)+1px)] bg-canvas" /> : null}
      <div className="mx-auto flex h-(--bottom-nav-h) max-w-md items-stretch">
        <Dampad pa={panelOppen}>
          {inRow.slice(0, brytpunkt).map((entry) => (
            <BottomPost
              key={entry.href}
              entry={entry}
              activeHref={activeHref}
              ark={ark}
              onClick={(/** @type {any} */ e) => klick(entry.href, e)}
              badgeText={badgeText}
              tat={tat}
            />
          ))}
        </Dampad>

        {primaryAction ? (
          // ⛔ BARA MIKROFONEN STÅR KVAR (0.231.0). Utan `talk` är mittknappen plusset, och den är en väg ut ur panelen som de andra.
          primaryAction.talk ? <Huvudatgard atgard={primaryAction} langtryckText={langtryckText} /> : <Dampad pa={panelOppen}><Huvudatgard atgard={primaryAction} langtryckText={langtryckText} /></Dampad>
        ) : null}

        <Dampad pa={panelOppen}>
          {inRow.slice(brytpunkt).map((entry) => (
            <BottomPost
              key={entry.href}
              entry={entry}
              activeHref={activeHref}
              ark={ark}
              onClick={(/** @type {any} */ e) => klick(entry.href, e)}
              badgeText={badgeText}
              tat={tat}
            />
          ))}
        </Dampad>

        {utanMeny ? null : (
        <Dampad pa={panelOppen}>
        <Dialog.Root open={oppen} onOpenChange={stangArket}>
          <Dialog.Trigger asChild>
            <button
              type="button"
              {...menyLang.handelser}
              data-langtryck={menyLang.aktiv ? "" : undefined}
              aria-keyshortcuts={menyLang.kortkommando}
              className={cx(platsKlass(false, false, tat), menyLang.aktiv && cx(LANGTRYCK_KLASS, LANGTRYCK_SYNS))}
            >
              <span className="inline-flex [&_svg]:size-6">
                <MenuIcon size={24} />
              </span>
              <span className="max-w-full truncate text-liten">{menuLabel}</span>
            </button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-(--z-overlay) bg-scrim md:hidden" />
            {/* `max-h` i `dvh` och inte `vh`: Safaris verktygsrad ändrar höjd, och
                100vh räknar med den största så innehållet hamnar under kanten. */}
            <Dialog.Content
              ref={menyYta}
              style={aktivUndervy ? { height: menyHojd } : undefined}
              className={cx(
                "fixed inset-x-0 bottom-0 z-(--z-modal) flex flex-col pb-(--safe-bottom) md:hidden",
                // ⛔ HÖJDEN FÖLJER RADERNA (cllp/lifehub.app#1856), och undervyn får den höjd menyn just hade: samma val som i huvudets meny.
                meny ? "max-h-[min(85dvh,36rem)]" : "max-h-[85dvh]",
                radBehallare({ ark: true }),
              )}
              aria-describedby={undefined}
            >
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                {/* ⛔ #164, andra granskningen: MED `meny` styr `meny.rubrik`
                    rubriken (samma form som header-hamburgarens h2), annars
                    oförändrat `sheetLabel`. Samma rad, samma prioritet.
                    ⛔ #166: I EN UNDERVY BÄR `Dialog.Title` SJÄLV radens etikett
                    och en tillbakapil framför sig, i stället för `sheetLabel`.
                    Det är fortfarande EN `Dialog.Title` (Radix kräver exakt en),
                    bara omrenderad, inte en ny dialog. Stäng-krysset ligger kvar
                    till höger: det stänger HELA arket, tillbakapilen bara ett
                    steg. */}
                <div className="flex min-w-0 flex-1 items-center gap-1">
                  <MenyTillbakaKnapp onBack={aktivUndervy ? () => setAktivUndervy(null) : undefined} />
                  {/* ⛔ EN `Dialog.Title`, ALLTID (Radix kräver exakt en per
                      dialog): INNEHÅLLET byts, elementet gör det inte. */}
                  <Dialog.Title className="m-0 min-w-0 flex-1 truncate text-rubrik text-ink">
                    {aktivUndervy ? aktivUndervy.etikett : (meny?.rubrik ?? sheetLabel)}
                  </Dialog.Title>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  {aktivUndervy?.undervyAction ?? null}
                  <Dialog.Close
                    aria-label={closeLabel}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-ink-muted transition-colors duration-(--duration-fast) ease-standard hover:bg-raised hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <KryssIkon size={20} />
                  </Dialog.Close>
                </div>
              </div>
              <div className="min-h-0 flex-1 overflow-auto px-2 py-2">
                {/* ⛔ #166: EN UNDERVY ERSÄTTER RESTEN AV ARKET, precis som i
                    header-popovern, se `OpsAppShell.jsx`. */}
                {aktivUndervy ? (
                  <div>{aktivUndervy.undervy}</div>
                ) : (
                  <MenyAvdelningar avdelningar={avdelningar} />
                )}
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        </Dampad>
        )}
      </div>
    </nav>
    <LangtryckKnappar langtryck={langtryckForSkarmlasare} dold={tangentbordUppe} dampad={panelOppen} />
    </>
  );
}

/* ⛔ #685: `LANGTRYCK_SYNS` (ikonen dämpas medan den hålls) bor i `useLangtryck.js` sedan 0.329.0, så att alla verktygsytor visar samma sak. */

/**
 * Långtrycken i bottenraden som egna knappar, för den som inte kan hålla in (cllp/ops-framework#685).
 *
 * ⛔ CP 2026-12-04 00.30, kravet på långtrycket: "En skärmläsare får samma val som en egen åtgärd." Webben har inga egna åtgärder på ett
 * element (iOS `accessibilityCustomActions` finns inte i ARIA), och VoiceOvers dubbeltryck-och-håll når bara den som redan vet att gesten
 * finns. Därför ritar raden en knapp per långtryck, med långtryckets namn: skärmläsaren hittar den efter raden, och Tab når den.
 *
 * ⛔ UTANFÖR `<nav>` OCH OSYNLIG TILLS DEN HAR FOKUS. I raden hade en knapp på 1 px fällt tryckytevakten (44 px per kontroll i bottenraden)
 * och fått flikarna att flytta sig. Med fokus från tangentbordet står den som en tydlig knapp ovanför raden, så att den som tabbar ser var
 * fokus är (en osynlig fokuserad knapp är en fälla). Medan en panel är öppen är den `inert`, som raden (`Dampad`).
 *
 * @param {{ langtryck: import("../lib/nav.js").Langtrycket[], dold: boolean, dampad: boolean }} props
 */
function LangtryckKnappar({ langtryck, dold, dampad }) {
  if (langtryck.length === 0 || dold) return null;
  return (
    <Dampad pa={dampad}>
      <div data-ops-langtryck-knappar="" className="md:hidden">
        {langtryck.map((l) => (
          <button
            key={l.etikett}
            type="button"
            onClick={() => l.onLangtryck()}
            className={cx(
              "sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:inset-x-4 focus-visible:z-(--z-chrome) focus-visible:mx-auto focus-visible:max-w-md",
              "focus-visible:bottom-[calc(var(--bottom-nav-h)+var(--safe-bottom)+var(--bottom-nav-overhang)+0.5rem)]",
              "focus-visible:min-h-11 focus-visible:rounded-base focus-visible:bg-surface focus-visible:px-4 focus-visible:text-etikett focus-visible:font-medium focus-visible:text-ink focus-visible:shadow-lg",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            )}
          >
            {l.etikett}
          </button>
        ))}
      </div>
    </Dampad>
  );
}

/**
 * Den runda knappen mitt i raden.
 *
 * ⛔ Den STICKER UPP ur raden (`-translate-y-4`) och har en ring i ytans färg.
 *
 * ⛔ 0.59.1 (bolag-ops#563): raden blev 8 px högre, och knappen är centrerad i den. Lyftet gick därför från 12 till 16
 * px, så att knappen sticker upp exakt lika långt över radens överkant som förut och `--bottom-nav-overhang` (16 px)
 * fortfarande stämmer. Med kvar `-translate-y-3` hade knappen sjunkit 4 px ned i raden.
 *
 * ⛔ 0.62.0 (bolag-ops#565): KNAPPEN STÅR I RADENS ÖVERKANT (`items-start`) OCH LYFTS `--bottom-nav-overhang` MINUS RINGEN.
 * Det som hände i 0.59.1 är skälet: så länge knappen var centrerad flyttade varje ändring av radens höjd den, och lyftet
 * fick räknas om för hand. Nu är talet i tokens.css den enda sanningen om hur långt knappen sticker upp, och radens
 * höjd (`--bottom-nav-lyft`) kan ändras utan att knappen rör sig.
 * Utan det blir den en cirkel bland fyra ikoner, alltså en femte flik som råkar
 * vara rund, och hela poängen med att skilja "gör" från "gå till" försvinner.
 *
 * ⛔ Namnet ligger i `aria-label` och som `sr-only`-text, aldrig som synlig
 * etikett. En knapp på 56 px rymmer inget ord, och ett avhugget ord under den
 * ser ut som ett fel.
 *
 * ⛔ MED `talk.knapp` (0.57.0, cllp/lifehub.app#2) är ett långtryck TALK och ett vanligt tryck `onClick` som förut. `talk.knapp`
 * är vad `useTalk` lämnar, för den som bygger en egen rad med `OpsBottomNav` fristående.
 *
 * ⛔ I SKALET ÄR KNAPPEN EN MIKROFON (0.103.0). CP 2026-10-14, "kör": "TALK med Microfon-ikon direkt ... Då skulle vi kunna göra
 * +:et till en Mikrofon". Skalet skickar då `talk: { lage }` utan `knapp`, `icon` en mikrofon och `onClick` som startar TALK:
 * ett vanligt tryck spelar in, utan att hålla. `langtryck` är vad ett långtryck öppnar (skalets skapa-lista, se `OpsAppShell`),
 * med samma `useLangtryck` som ikonerna i raden. Utan `langtryck` går knappen inte att hålla in.
 *
 * @typedef {object} Huvudatgarden
 * @property {string} label
 * @property {() => void} onClick
 * @property {import("react").ReactNode} [icon]
 * @property {{ lage: string, laddar?: boolean, knapp?: Record<string, any> }} [talk] Läget syns på knappen (`data-talk-knapp`). Med `knapp` styr kroken trycket.
 *   `laddar` (cllp/ops-framework#677): röstdelen hämtas efter trycket, och knappen bär `aria-busy` så länge. Snurran är `icon`, som skalet byter.
 * @property {() => void} [langtryck] (0.103.0) Vad ett långtryck öppnar. Gäller inte med `talk.knapp`, där långtrycket är TALK.
 *
 * ⛔ MIKROFONEN BÄR ETT PLUS NÄR SKAPA FINNS BAKOM DEN (0.103.0, #382). CP 2026-10-14: "Undra om man i den ikonen kan ha en stor
 * mikrofon och liksom lite bakomliggande ett plus som indikerar det." Ett långtryck som ingenting på knappen avslöjar är en väg
 * bara den hittar som redan vet om den.
 *
 * ⛔ PLUSSET LIGGER BAKOM MIKROFONEN, INTE FRAMFÖR (granskningen av PR 383, BÖR 5). Första versionen ritade mikrofonen i 24 px,
 * ungefär 43 % av cirkeln, och plusset som ett eget märke med ring i hörnet, alltså framför och som en notisbricka. Det var inte
 * vad CP beskrev. Nu är mikrofonen stor (31 px i 56 px-cirkeln) och plusset större (20 px) men dämpat (`opacity-60` på
 * `accent-contrast`), förskjutet upp till höger och ritat FÖRE mikrofonen. Mikrofonens kapsel är fylld i knappens färg
 * (`[&_path:first-child]:fill-accent`, med hover: lucides kapsel är ritningens första `path`), så där de möts täcker mikrofonen plusset och det läses som att det ligger bakom.
 * Mätt i `check-skalyta.mjs` avsnitt 39 och i `mikrofon-montage.mjs`: storlekarna, att plusset står inom cirkeln, att de överlappar
 * och att plusset ligger före i ordningen.
 *
 * ⛔ ÄNDRAT 0.104.0: PLUSSET ÄR BORTA. CP 2026-10-14: "Sak bara vi måste ta bort plusset till plus-knappen. Den ser bara skräpig
 * ut." De två styckena ovan beskriver 0.103.0 och står kvar som historik. Mikrofonen ensam är knappen, lika stor som förut (31 px)
 * och mitt i cirkeln. Långtrycket finns kvar, och det är namnet som säger det: "TALK, prata in. Håll inne för att skapa", bara när
 * långtrycket öppnar skapa (en mikrofon, `talk` utan `knapp`, och `langtryck`). Utan `talk` är knappen själv plusset, och med
 * `talk.knapp` är långtrycket TALK. Mätt i `scripts/lib/mittknappMatt.mjs`.
 *
 * ⛔ BARA I VILA (granskningen av PR 383, KAN 8). Medan TALK lyssnar, sparar eller visar ett kvitto går knappen inte att hålla in,
 * plusset ritas inte och namnet saknar andra halvan: fältet står öppet, och en lista ovanpå det hade varit ett andra ärende mitt i
 * det första.
 *
 * ⛔ TANGENTBORDET (granskningen av PR 383, MÅSTE 1). Enter startar TALK, så skapa-listan nås med Shift+F10 eller ContextMenu
 * (`useLangtryck`), och knappen säger det med `aria-haspopup="dialog"` (listan är ett Radix-ark, `role="dialog"`) och
 * `aria-keyshortcuts`. Före 0.103.0 öppnade Enter listan, och utan den här vägen hade listan inte gått att nå utan pekare under 768 px.
 *
 * @param {{ atgard: Huvudatgarden, langtryckText: string, flytande?: boolean }} props
 */
export function Huvudatgard({ atgard, langtryckText, flytande = false }) {
  const talk = atgard.talk;
  const knapp = talk?.knapp;
  const vilar = !talk || talk.lage === "vila";
  const harLangtryck = !knapp && vilar && typeof atgard.langtryck === "function";
  const skapaGenomLangtryck = Boolean(talk) && harLangtryck;
  const lang = useLangtryck({ onLangtryck: harLangtryck ? atgard.langtryck ?? null : null, haptik: true });
  // ⛔ MED `talk.knapp` STYR KROKEN KLICKET (`useTalk`): ett långtryck följs av ett klick, och det får inte öppna Skapa.
  const handelser = knapp ? knapp : { ...lang.handelser, onClick: atgard.onClick };
  const haller = talk?.lage === "haller";
  return (
    <div className={cx("flex shrink-0 justify-center", flytande ? "items-center" : "items-start px-1")}>
      <button
        type="button"
        {...handelser}
        data-talk-knapp={talk ? talk.lage : undefined}
        // ⛔ 0.231.0: `aria-live="off"` HÅLLER MIKROFONEN SYNLIG FÖR SKÄRMLÄSAREN OVANPÅ EN MODAL PANEL. Radix döljer allt utanför en modal dialog med
        // `aria-hidden` (paketet `aria-hidden`, `hideOthers`), utom element med `aria-live`, som det lämnar orörda. `off` är förvalet för en knapp och
        // ändrar ingenting för den som lyssnar; det enda det gör är att mikrofonen inte göms medan den går att trycka på. Mätt i check-skalyta avsnitt 67.
        aria-live={talk ? "off" : undefined}
        aria-label={haller ? TALK_ORD : skapaGenomLangtryck ? `${atgard.label}. ${langtryckText}` : atgard.label}
        aria-busy={talk?.laddar || undefined}
        aria-haspopup={lang.aktiv ? "dialog" : undefined}
        aria-keyshortcuts={knapp ? knapp["aria-keyshortcuts"] : lang.kortkommando}
        className={cx(
          "group relative inline-flex cursor-pointer items-center justify-center rounded-full",
          flytande ? "size-(--flytande-kapsel-hojd) md:size-(--flytande-talk-storlek)" : "size-14",
          !flytande && "translate-y-[calc(0.25rem-var(--bottom-nav-overhang))]",
          // `touch-none` och utan förhandsvisning bara när knappen går att hålla in: en vanlig knapp ska bete sig som en.
          (knapp || lang.aktiv) && cx("touch-none", LANGTRYCK_KLASS, LANGTRYCK_SYNS),
          // ⛔ 0.167.0 (cllp/lifehub.app#522): PÅ LÅGA SKÄRMAR KRYMPER KNAPPEN OCH STICKER INTE UPP. Vid 267 px höjd täckte cirkeln
          // raderna ovanför bottenraden, och ett tryck på en rad i Biblioteket eller Inställningar startade TALK i stället.
          !flytande && "[@media(max-height:31.25rem)]:size-11 [@media(max-height:31.25rem)]:translate-y-1",
          // ⛔ FLYTANDE ÄR KNAPPEN GLAS I ACCENTENS FÄRG (cllp/lifehub.app#1351), samma uttryck som kapseln bredvid (`.ops-glas-accent` bär färgen,
          // oskärpan, den ljusa kanten, skuggan och hover). En `bg-accent` här hade vunnit över klassen och gjort den täckande igen.
          flytande ? "ops-glas-accent text-accent-contrast" : "bg-accent text-accent-contrast ring-4 ring-surface hover:bg-accent-hover",
          "transition-colors duration-(--duration-fast) ease-standard",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        )}
      >
        {/* ⛔ CP 2026-10-04: "Den skall bara heta en sak. TALK medans man håller inne knappen." */}
        {haller ? (
          <span className="text-etikett font-semibold tracking-wide">{TALK_ORD}</span>
        ) : skapaGenomLangtryck ? (
          // ⛔ 0.104.0: bara mikrofonen, 31 px och mitt i cirkeln. Plusset bakom den är borta (se filhuvudet ovanför).
          <span data-skapa-ikon="" className="inline-flex [&_svg]:size-[31px]">
            {atgard.icon ?? <PlusIkon size={31} />}
          </span>
        ) : (
          (atgard.icon ?? <PlusIkon size={26} />)
        )}
      </button>
    </div>
  );
}

/**
 * En del av raden som är dämpad och `inert` medan en panel är öppen (0.231.0, cllp/ops-framework#602).
 *
 * CP 2026-11-15, skissen han godkände ("Snyggt kör på skissen"): panelen slutar ovanför bottenraden så att TALK syns, och "övriga flikar är
 * dämpade så att ingen lämnar ett halvskrivet ärende av misstag". `inert` gör tre saker på en gång: ett tryck når inte fliken, Tab hoppar över
 * den och skärmläsaren ser den inte. En dämpad flik som ändå gick att trycka på hade varit en fälla, och en som bara var ofokuserbar hade
 * fortfarande lett ut ur panelen på ett tryck.
 *
 * ⛔ `display: contents`: omslaget ger ingen egen ruta, så flikarna är fortfarande radens flexposter. `inert` följer DOM:en och inte rutorna, och
 * dämpningen sitter därför på barnen (`[&>*]`). React 18 känner inte `inert` som ett booleskt attribut, så det sätts på elementet (som `OpsSvepRad`).
 * @param {{ pa: boolean, children: import("react").ReactNode }} props
 */
function Dampad({ pa, children }) {
  const ref = useRef(/** @type {HTMLDivElement | null} */ (null));
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (pa) el.setAttribute("inert", "");
    else el.removeAttribute("inert");
  }, [pa]);
  return (
    <div ref={ref} data-dampad={pa ? "" : undefined} className={cx("contents", pa && "[&>*]:opacity-40")}>
      {children}
    </div>
  );
}

/**
 * En plats i bottenraden. Mätt ur SessionStudios `MobileTabBar.jsx:73-87`:
 * ikon 20 px (`w-5 h-5`), etikett 10 px med `leading-tight` (rollen `liten`),
 * aktiv accent, inaktiv dämpad (`text-muted`), `gap-0.5`, raden `h-14`.
 *
 * ⛔ 0.59.1: IKONEN ÄR 24 PX OCH RADEN 64, INTE FÖREBILDENS 20 OCH 56. CP 2026-10-05
 * (cllp/bolag-ops#563): "Ikonerna i huvudmenyerna botten och toppen är lite väl
 * små. Svårt att träffa dom med fingret." Etikett och färger står kvar som mätt.
 *
 * ⛔ 0.30.0 (#173): FÖRE VAR IKONEN 22 PX, ETIKETTEN 12 PX OCH INAKTIV FÄRG
 * `ink-secondary`. Tre tal som alla var lite för stora och en färg som var lite
 * för mörk, och tillsammans gjorde de att raden lät högre än förebilden.
 * @param {boolean} active @param {boolean} [flytande] @param {boolean} [tat] Skalets fyra flikar (`antalFlikar`). @returns {string}
 */
function platsKlass(active, flytande = false, tat = false) {
  return cx(
    // ⛔ 0.62.0 (bolag-ops#565): `justify-start pt-2`, INTE `justify-center`. Ikonens läge bestäms uppifrån (SS paddingTop 8)
    // och lyftet är luft under etiketten (`--bottom-nav-lyft`). Centrerat steg ikonen bara halva höjdökningen i 0.59.1.
    // Platsen fyller hela radens höjd (`items-stretch` i raden), så hela kolumnen är träffyta, inte bara ikonen.
    "relative flex min-h-11 flex-col items-center justify-start px-1",
    // ⛔ cllp/lifehub.app#1743: med fyra flikar bredd efter ordet och aldrig under 44 px, annars lika breda. Se `MAX_ANTAL_FLIKAR`.
    tat ? "min-w-11 flex-auto max-[359px]:px-0.5" : "flex-1",
    flytande ? "gap-(--flytande-flik-mellanrum) py-(--flytande-flik-luft)" : "gap-0.5 pt-2",
    "text-center transition-colors duration-(--duration-fast) ease-standard",
    "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
    // ⛔ PÅ GLASET ÄR EN FLIK SOM INTE ÄR VALD `ink-secondary`, INTE `ink-muted` (cllp/lifehub.app#1351). `ink-muted` ger 3,65:1 mot en täckande
    // `raised` och föll under 3:1 på glaset när tät text låg bakom (mätt i `check-glas.mjs` avsnitt 5: "Kalender" 2,74:1 i ljust tema). Glaset
    // ska släppa igenom innehållet, och då är det texten som får bära kontrasten.
    active ? "text-accent" : flytande ? "text-ink-secondary hover:text-ink" : "text-ink-muted hover:text-ink-secondary",
  );
}

/**
 * Plattan bakom ikonen och etikettens vikt, som bär det valda läget utan att lita på färgen.
 *
 * ⛔ CP 2026-11-13, skärmbild av bottenraden i appen: "Det är nästan ingen skillnad på ikon färgen på valt område. Om jag valt idag är det oklart vad jag
 * valt." Mätt: `--color-accent` (#8E7A4E) och `--color-ink-muted` (#8a8078) är nästan lika ljusa, kontrast cirka 1,05:1 mellan dem, så bara nyansen skilde.
 * Nu har den valda platsen en ljus platta bakom ikonen (`bg-accent-subtle`, samma språk som toppradens valda ikon) och etiketten i `text-ink` och `font-medium` (flikens vikt, typografivakten).
 * CP 2026-12-14, #1313: flytande läge bär i stället valt med accent, kraftigare streck och svag ikonfyllning, utan platta.
 * @param {boolean} active
 * @param {boolean} [flytande]
 * @param {boolean} [tat]
 */
function ikonPlatta(active, flytande = false, tat = false) {
  // ⛔ `-my-0.5` TAR TILLBAKA PLATTANS `py-0.5`: plattan ritas 2 px utanför ikonen, men ikonen står kvar där `check-skalyta` mäter den
  // (8 px under radens överkant, bolag-ops#565). Utan den flyttade plattan ikonen 2 px nedåt, och `scaffold` blev röd på 30 kontroller (PR 591, 56793fc).
  return cx("relative inline-flex items-center justify-center rounded-full", tat ? "px-1.5" : "px-3", flytande ? "[&_svg]:size-(--flytande-flik-ikon)" : "[&_svg]:size-6", !flytande && "-my-0.5 py-0.5", !flytande && active ? "bg-accent-subtle" : "", flytande && (active ? "[&_svg]:stroke-[2.1] [&_svg]:fill-accent/14" : "[&_svg]:stroke-[1.6]"));
}

/** @param {boolean} active @param {boolean} [flytande] */
function etikettKlass(active, flytande = false) {
  return cx("max-w-full truncate text-liten", flytande ? (active ? "font-semibold text-accent" : "font-medium") : (active ? "font-medium text-ink" : ""));
}

/**
 * Den valda flikens yta i den flytande raden (cllp/lifehub.app#1351, CP:s beslut 2026-12-15 och skiss 9 till 11, "som i Teams"): en rundad
 * yta bakom ikon och text, i sidans färg i mörkt tema och cirka 8 procent mörkare i ljust (`.ops-flik-markering`). EN yta som glider mellan
 * flikarna (`--flik-glid`) och inte en per flik, så att markeringen rör sig i stället för att blinka. Med reducerad rörelse tonar den in på
 * sin nya plats. Läget mäts ur fliken som bär `aria-current="page"` (också Verktyg medan kortet är öppet); utan vald flik syns ingen yta.
 *
 * ⛔ LAGRET MÄTER SIN FÖRÄLDER, INTE EN REF FRÅN RADEN: kapselns ref sätts efter barnens layouteffekter, och vid första ritningen var den tom.
 *
 * @param {{ nyckel: string }} props `nyckel` ändras när den valda fliken kan ha bytts.
 */
function FlikMarkering({ nyckel }) {
  const [rut, setRut] = useState(/** @type {null | { x: number, y: number, b: number, h: number }} */ (null));
  const forsta = useRef(true);
  const lager = useRef(/** @type {HTMLSpanElement | null} */ (null));
  useLayoutEffect(() => {
    const el = lager.current?.parentElement;
    if (!el) return undefined;
    const mat = () => {
      const vald = el.querySelector('[aria-current="page"] [data-bottenplatta]')?.parentElement;
      if (!vald) return setRut(null);
      const k = el.getBoundingClientRect();
      const r = vald.getBoundingClientRect();
      if (r.width === 0) return setRut(null);
      // Ytan ligger runt ikonen och texten, med lite luft inom fliken och kapselns höjd.
      const luft = 4;
      setRut({ x: r.left - k.left + luft, y: luft, b: r.width - 2 * luft, h: k.height - 2 * luft });
    };
    mat();
    if (typeof ResizeObserver !== "function") return undefined;
    const obs = new ResizeObserver(mat);
    obs.observe(el);
    // ⛔ cllp/lifehub.app#1743: MED BREDD EFTER ORDET FLYTTAR FLIKARNA NÄR TEXTEN GÖR DET (typsnittet laddas, textstorleken ändras), utan att kapseln byter
    // storlek. Därför iakttas flikarna också, annars hade ytan legat kvar bredvid sin flik.
    for (const flik of el.querySelectorAll("a, button")) obs.observe(flik);
    return () => obs.disconnect();
  }, [nyckel]);
  useEffect(() => {
    if (rut) forsta.current = false;
  }, [rut]);
  // Med reducerad rörelse ritas ytan om på sin nya plats (ny nyckel), och då körs toningen in igen i stället för en glidning.
  const reducerad = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (
    <span ref={lager} aria-hidden="true" className="pointer-events-none absolute inset-0">
    {rut ? <span
      key={reducerad ? Math.round(rut.x) : "glid"}
      data-flik-markering=""
      aria-hidden="true"
      style={{ transform: `translateX(${rut.x}px)`, width: rut.b, height: rut.h, top: rut.y }}
      className={cx(
        "ops-flik-markering pointer-events-none absolute left-0 rounded-full",
        !forsta.current && "motion-safe:transition-[transform,width] motion-safe:duration-(--flik-glid) motion-safe:ease-standard",
        "motion-reduce:animate-[ops-tona-in_var(--flik-glid)_linear]",
      )}
    /> : null}
    </span>
  );
}

/**
 * En flik, eller knappen som öppnar app-arket när href är arkets.
 * Medan arket är öppet är den knappen den enda aktiva fliken. Adressen rörs inte,
 * så när arket stängs är den tidigare fliken vald igen.
 *
 * @param {{ entry: import("../lib/nav.js").NavPost, activeHref: string, ark?: { href: string, oppen: boolean, onOppen: (oppen: boolean) => void, snabbmeny?: boolean, onTillSidan?: () => void }, onClick: (e: any) => void, badgeText: string, flytande?: boolean, tat?: boolean }} props
 */
function BottomPost({ entry, activeHref, ark, onClick, badgeText, flytande = false, tat = false }) {
  const arArk = Boolean(ark && entry.href === ark.href);
  const active = ark?.oppen ? arArk : entryActive(entry, activeHref);
  // ⛔ 0.103.0: ETT LÅNGTRYCK PÅ IKONEN SKAPAR I MODULEN (`entry.skapa`), se `OpsSkapaGenvag.jsx`. Ett vanligt tryck gör det det
  // alltid gjort. Kroken anropas före grenarna, så att både arkets knapp och länken får den (krokarnas regel).
  // ⛔ 0.184.0: MED SNABBMENY ÄR LÅNGTRYCKET SIDAN, INTE SKAPA APP. Nyckeln skickas inte till genvägen, så inget tips om Skapa app.
  // ⛔ #685: APPENS EGET LÅNGTRYCK (`entry.langtryck`) GÅR FÖRE BÅDE `skapa` OCH SNABBMENYNS "TILL SIDAN". CP 00.30: "alla ikoner får
  // långpress actions", och för Verktyg föreslog ärendet de tre senast använda verktygen. Sidan nås ändå med ett tryck i snabbmenyn (Alla verktyg).
  const egen = entry.langtryck ?? null;
  const genvag = useSkapaGenvag(egen || (arArk && ark?.snabbmeny) ? undefined : entry.skapa, entry.label);
  const tillSidan = useLangtryck({
    onLangtryck: egen ? egen.onLangtryck : arArk && ark?.snabbmeny && typeof ark.onTillSidan === "function" ? () => ark.onTillSidan?.() : null,
    haptik: true,
  });
  const lang = egen || (arArk && ark?.snabbmeny) ? tillSidan : genvag;
  /** Samma form som `useSkapaGenvag` ger, så att länken nedan inte behöver veta vilket långtryck den bär. */
  const langLank = egen ? { aktiv: tillSidan.aktiv, namn: egen.etikett, handelser: tillSidan.handelser, kortkommando: tillSidan.kortkommando, klass: cx(LANGTRYCK_KLASS, LANGTRYCK_SYNS), tryckt: () => {} } : genvag;
  if (arArk && ark) {
    return (
      <button
        type="button"
        data-ops-appar-knapp=""
        aria-expanded={ark.oppen}
        aria-haspopup={ark.snabbmeny ? "dialog" : undefined}
        aria-controls={ark.snabbmeny ? "ops-snabbmeny-appar" : "ops-appar-ark"}
        aria-current={active ? "page" : undefined}
        {...lang.handelser}
        data-skapa-genvag={!ark.snabbmeny && !egen && genvag.aktiv ? entry.skapa : undefined}
        data-langtryck={egen ? "" : undefined}
        aria-keyshortcuts={lang.kortkommando}
        onClick={() => {
          if (!ark.snabbmeny && !egen) genvag.tryckt();
          ark.onOppen(!ark.oppen);
        }}
        className={cx(platsKlass(active, flytande, tat), lang.aktiv ? LANGTRYCK_KLASS : "", egen && LANGTRYCK_SYNS)}
      >
        <span data-bottenplatta={active ? "" : undefined} className={ikonPlatta(active, flytande, tat)}>
          {entry.icon ?? <span className="inline-block size-6 rounded-full border-2 border-current" aria-hidden="true" />}
          {typeof entry.badge === "number" ? <OpsCountBadge count={entry.badge} text={badgeText} placement="flik" /> : null}
        </span>
        <span className={etikettKlass(active, flytande)}>{entry.label}</span>
      </button>
    );
  }
  return <BottomLank entry={entry} active={active} onClick={onClick} badgeText={badgeText} genvag={langLank} flytande={flytande} tat={tat} />;
}

/**
 * @param {{ entry: import("../lib/nav.js").NavPost, active: boolean, onClick: (e: any) => void, badgeText: string, genvag: ReturnType<typeof useSkapaGenvag>, flytande?: boolean, tat?: boolean }} props
 */
function BottomLank({ entry, active, onClick, badgeText, genvag, flytande = false, tat = false }) {
  return (
    <a
      href={entry.href}
      {...genvag.handelser}
      data-skapa-genvag={genvag.aktiv && entry.skapa ? entry.skapa : undefined}
      data-langtryck={entry.langtryck ? "" : undefined}
      aria-keyshortcuts={genvag.kortkommando}
      onClick={(e) => {
        genvag.tryckt();
        // ⛔ #727: ETT TRYCK PÅ FLIKEN MAN STÅR I RULLAR FÖRST UPP, OCH NÄSTA GÅR TILL FLIKENS START (CP 2026-12-10, "Kör på 2"). Står
        // sidan redan överst är trycket en vanlig navigering till flikens adress. Se `rullaUppForst`.
        if (rullaUppForst(active)) {
          e.preventDefault();
          return;
        }
        onClick(e);
      }}
      aria-current={active ? "page" : undefined}
      className={cx(platsKlass(active, flytande, tat), genvag.klass)}
    >
      <span data-bottenplatta={active ? "" : undefined} className={ikonPlatta(active, flytande, tat)}>
        {entry.icon ?? <span className="inline-block size-6 rounded-full border-2 border-current" aria-hidden="true" />}
        {typeof entry.badge === "number" ? <OpsCountBadge count={entry.badge} text={badgeText} placement="flik" /> : null}
      </span>
      <span className={etikettKlass(active, flytande)}>{entry.label}</span>
    </a>
  );
}

/**
 * Ett tryck på bottenfliken man står i (cllp/ops-framework#727). CP 2026-12-10, "Kör på 2": "första trycket rullar upp till toppen, nästa
 * till flikens start". Har sidan rullats rullar trycket upp och navigerar inte (svaret är `true`). Står den överst navigerar trycket som
 * vanligt, till flikens adress, och det är flikens start också när man står på en av dess undersidor (`children`).
 *
 * Rörelsen följer `prefers-reduced-motion`: ett hopp i stället för en glidning för den som valt mindre rörelse.
 *
 * @param {boolean} active @returns {boolean}
 */
export function rullaUppForst(active) {
  if (!active || typeof window === "undefined") return false;
  if (window.scrollY <= 0) return false;
  const lugn = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: lugn ? "auto" : "smooth" });
  return true;
}

/**
 * @param {{ entry: import("../lib/nav.js").NavPost, activeHref: string, onNavigate: (href: string, e: any) => void, badgeText: string }} props
 */
function SheetPost({ entry, activeHref, onNavigate, badgeText }) {
  const hasChildren = Array.isArray(entry.children) && entry.children.length > 0;
  return (
    <div className={cx("flex flex-col gap-0.5", entry.breddklass)}>
      <a
        href={entry.href}
        onClick={(e) => onNavigate(entry.href, e)}
        aria-current={entry.href === activeHref ? "page" : undefined}
        className={cx(radKlass({ active: entry.href === activeHref, ark: true }), "justify-between", hasChildren && "font-semibold")}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {entry.icon ? <span className={cx("shrink-0", ARKRAD_IKON)}>{entry.icon}</span> : null}
          <span className="truncate">{entry.label}</span>
        </span>
        {typeof entry.badge === "number" ? <OpsCountBadge count={entry.badge} text={badgeText} placement="inline" /> : null}
      </a>
      {hasChildren ? (
        <div className="flex flex-col gap-0.5 pl-4">
          {(entry.children ?? []).map((childEntries) => (
            <a
              key={childEntries.href}
              href={childEntries.href}
              onClick={(e) => onNavigate(childEntries.href, e)}
              aria-current={childEntries.href === activeHref ? "page" : undefined}
              className={radKlass({ active: childEntries.href === activeHref, ark: true })}
            >
              <span className="truncate">{childEntries.label}</span>
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/**
 * OpsBottomNavs förvalda texter (0.46.0, cllp/bolag-ops#528). Den enda källan till dem: den inre komponentens förval pekar hit.
 * @type {import("../lib/ord.js").Ordbok}
 */
export const ORD_OPSBOTTOMNAV = {
  menuLabel: { sv: "Meny", en: "Menu" },
  navLabel: { sv: "Snabbnavigering", en: "Quick navigation" },
  sheetLabel: { sv: "Meny", en: "Menu" },
  closeLabel: { sv: "Stäng", en: "Close" },
  badgeText: { sv: "nya", en: "new" },
  langtryckText: { sv: "Håll inne för att skapa", en: "Hold to create" },
};

/**
 * OpsBottomNav på det språk appen ritas på (`OpsSprakProvider`), med ordbokens texter där appen inte skickat egna.
 * @param {Parameters<typeof OpsBottomNavRitad>[0]} props
 */
export function OpsBottomNav(props) {
  const kontext = useOpsSprak();
  return <OpsBottomNavRitad {...forvalda(ORD_OPSBOTTOMNAV, kontext)} {...definierade(props)} />;
}

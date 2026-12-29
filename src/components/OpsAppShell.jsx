import { meddelaFullhojdsLayout } from "../lib/fullHeight.js";
import { usePanelOppen } from "../lib/panellager.js";
import { OpsSkrollNavigeringKontext, useSkrollNavigering } from "./navigeringVidSkroll.js";
import { DoljNarKlar } from "./skapaPanelStatus.js";
import { OpsDetaljlageKontext, useSmalSkarm } from "./detaljlage.js";
import { OpsDetaljRad } from "./OpsDetaljRad.jsx";
import { useLangtryck, LANGTRYCK_KLASS, LANGTRYCK_SYNS } from "./useLangtryck.js";
import { Children, cloneElement, Component, createContext, Fragment, isValidElement, useCallback, useContext, useEffect, useLayoutEffect, useId, useMemo, useRef, useState } from "react";
import { definierade, forvalda, ordet } from "../lib/ord.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import * as Popover from "@radix-ui/react-popover";
import * as Dialog from "@radix-ui/react-dialog";
import { cx } from "../lib/cx.js";
import { OpsSpelareProvider } from "./OpsSpelare.jsx";
import { OpsBrand } from "./OpsBrand.jsx";
import { OpsBottomNav, Huvudatgard, ORD_OPSBOTTOMNAV } from "./OpsBottomNav.jsx";
import { OpsApparArk, ORD_OPSAPPARARK } from "./OpsApparArk.jsx";
import { OpsGruppanel, OpsGruppvaxlare, ORD_OPSOVERSIKT } from "./OpsGruppanel.jsx";
import { OpsGruppanelGlasLat } from "./OpsGruppanelGlasLat.jsx";
import { ORD_OPSGRUPPANELGLAS } from "./gruppanelGlasOrd.js";
import { entryActive, validateNav } from "../lib/nav.js";
import { Counter } from "./counter.jsx";
import { ArendePlusIkon, ChevronNedIkon, HandelsePlusIkon, HusIkon, KryssIkon, MeddelandeIkon, MenuIcon, MikrofonIkon, PlusIkon, GruppIkon } from "./icons.jsx";
import { OpsTalk, useTalk } from "./OpsTalk.jsx";
import { OpsSpinner } from "./OpsSpinner.jsx";
import { AppNavigeringKontext } from "./appNavigering.js";
import { TalkfaltDiktering, TalkfaltKontext } from "./useTalkfalt.js";
import { OpsTooltip } from "./OpsTooltip.jsx";
import { kontrolleraAgenter, kontrolleraSamtalet, kontrolleraSkickarText, talkForifyllt, talkKnappNamn, talkOrd } from "../lib/talk.js";
import { byggFasta, djupAktiv, validateFasta } from "./fasta.jsx";
import { huvudknappKlass, huvudPlusKlass, huvudTalkKlass, radBehallare, radKlass } from "../lib/radKlass.js";
import { rapporteraFel, registreraFelmottagare } from "../lib/felrapport.js";
import { OpsButton } from "./OpsButton.jsx";
import { PERSONLIGA_VERKTYG_TAK, validatePersonligaVerktyg } from "./PersonligaVerktyg.jsx";
import { OpsIconLink } from "./OpsIconLink.jsx";
import { OpsHuvudmenyIkonVal } from "./OpsHuvudmenyIkonVal.jsx";
import { huvudmenyFordelning, sattHuvudmeny } from "../lib/modulinstallningar.js";
import { OpsHuvudmenyFler } from "./OpsHuvudmenyFler.jsx";
import { useToppradRyms } from "./useToppradRyms.js";
import { OpsPanelRow } from "./OpsPanel.jsx";
import { HubbarKontext, aktivHubbNamn, provaHubbar } from "./OpsHubbar.jsx";
import { OpsSkapaI } from "./OpsSkapaI.jsx";
import { OpsSkapaPanel, SkapasIRad } from "./OpsSkapaPanel.jsx";
import { OpsSkapa } from "./OpsSkapa.jsx";
import { OpsEmpty } from "./OpsEmpty.jsx";
import { OpsField } from "./OpsField.jsx";
import { OpsSelect } from "./OpsSelect.jsx";
import { OpsSwitch } from "./OpsToggle.jsx";
import { giltigtDatum, idagI, kalenderval, postIdUrHandelseId } from "../lib/kalendrar.js";
import { OppnaHandelseKontext } from "../lib/handelsekontext.js";
import { RadkallorKontext } from "../lib/radkallorkontext.js";
import { validateRadkallor } from "../lib/radkallor.js";
import { HANDELSEPARAM, handelseIdUrAdress, medHandelse } from "../lib/handelsepanel.js";
import { kalenderIkonKomponent } from "../lib/kalenderikoner.js";
import { text } from "../lib/sprak.js";
import { skapalaget, typerAttValja } from "../lib/skapa.js";
import { malForInspelning, tillaggFor } from "../lib/tillagg.js";
import { kordarePafunktion, MenyAvdelningar, menyAppAvdelning, menyFot, MenyRubrikRad, menySektioner, undervyansHojd, validateMeny } from "./OpsMeny.jsx";
import { OpsSkapaGenvagar, useSkapaGenvag } from "./OpsSkapaGenvag.jsx";
import { OpsFlytandeSkapa } from "./OpsFlytandeSkapa.jsx";
import { flytandeSkapaPa } from "../lib/flytandeSkapa.js";
import { OpsSnabbmenyLat } from "./OpsSnabbmenyLat.jsx";
import { apparSnabbPoster, skapaSnabbPoster } from "../lib/snabbmeny.js";
import { arkRader } from "../lib/apparark.js";
import { valideraExtraRader, valideraSkapaRader } from "../lib/appensRader.js";
import { OVANFOR_PANEL, useRotmarke } from "../lib/panellager.js";
import { MIKROFON_HANDELSE } from "../lib/undanMikrofonen.js";
import { useStillaVidFokus } from "../lib/stillaFokus.js";

/**
 * ⛔ EN VÄG IN I INSPELNINGEN UTAN ATT HÅLLA (#276): raden i Skapa och huvudets mikrofonknapp lämnar SAMMA form till
 * `oppnaSkapa`, som går till `talkStyr.direkt()`. Två vägar hade kunnat glida isär i vad de startar. På modulnivå, fryst:
 * den är samma objekt i varje rendering och kan inte ändras av den som får den.
 */
const TALK_FORM = Object.freeze({ kind: "talk" });
/** Målet "gruppen själv" i `OpsSkapaI` när gruppen saknar kalender. Har inte id-formen (`*`), så det kan aldrig krocka med en kalender. */
const GRUPPEN_SOM_MAL = "*gruppen";

/** (0.252.0, cllp/lifehub.app#915) Lägena där en omgång som ett fält bett om visas i fältet. I alla andra står TALK:s yta, som förut. */
const DIKTERING_LAGEN = new Set(["lyssnar", "skickar"]);

/**
 * En rad i en rullgardin: en modul (Hubs barn) med egna undersidor som fälls ut och in (0.30.1).
 *
 * ⛔ SAMMA REGEL SOM `OpsHub`s KORT (CP 2026-09-29 13:44: "ekonomi skall vara expanderbar"). Före 0.30.1 stod
 * Ekonomis sex undersidor uppradade under namnet varje gång rullgardinen öppnades, och Hub-listan blev tretton
 * rader lång. Namnet är en länk, chevronen en knapp med `aria-expanded`. En rad utan barn har ingen chevron.
 *
 * @param {object} props
 * @param {any} props.b
 * @param {string} props.activeHref
 * @param {(href: string, e: any) => void} props.onActivate
 * @param {() => void} props.stang Stänger rullgardinen innan navigeringen körs.
 * @param {string} props.submenuLabel
 */
function HubModulRad({ b, activeHref, onActivate, stang, submenuLabel }) {
  const barn = /** @type {any[]} */ (b.children ?? []);
  const [ut, setUt] = useState(barn.some((c) => c.href === activeHref));
  const listId = useId();
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center">
        <a
          href={b.href}
          onClick={(e) => {
            stang();
            onActivate(b.href, e);
          }}
          aria-current={b.href === activeHref ? "page" : undefined}
          className={cx(radKlass({ active: b.href === activeHref }), "min-w-0 flex-1 w-auto")}
        >
          {b.icon ? (
            <span aria-hidden="true" className="flex shrink-0 items-center [&_svg]:size-4">
              {b.icon}
            </span>
          ) : null}
          <span className="min-w-0 flex-1 truncate">{b.label}</span>
        </a>
        {barn.length > 0 ? (
          <button
            type="button"
            onClick={() => setUt((v) => !v)}
            aria-expanded={ut}
            aria-controls={listId}
            aria-label={`${submenuLabel} ${b.label}`}
            className="inline-flex min-h-11 min-w-9 shrink-0 cursor-pointer items-center justify-center rounded-base text-ink-secondary transition-colors duration-(--duration-fast) ease-standard hover:bg-raised hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
          >
            <span aria-hidden="true" className={cx("inline-flex transition-transform duration-(--duration-fast) ease-standard", ut && "rotate-180")}>
              <ChevronNedIkon size={14} />
            </span>
          </button>
        ) : null}
      </div>
      {barn.length > 0 ? (
        <div id={listId} hidden={!ut} className="flex flex-col gap-0.5">
          {barn.map((c) => (
            <a
              key={c.href}
              href={c.href}
              onClick={(e) => {
                stang();
                onActivate(c.href, e);
              }}
              aria-current={c.href === activeHref ? "page" : undefined}
              className={cx(radKlass({ active: c.href === activeHref }), "ml-6 w-auto")}
            >
              <span className="min-w-0 flex-1 truncate">{c.label}</span>
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Hur många åtgärder huvudet bär under `md` (0.30.1).
 *
 * ══ ⛔ HUVUDET FLÖDAR ALDRIG ÖVER (CP 2026-09-29 13:44, med bild från telefonen) ══
 *
 * Märket, temaväljaren, gruppväxlarens namn, inkorg, sök, fråga och avataren låg
 * ovanpå varandra i 390 px. Ramverket lät appen lägga så många ikoner den ville i
 * `actions`, och en topprad har en bredd. SessionStudios mobilhuvud
 * (`AppHeaderMobileToolbar.jsx:34-90`, monterad i `AppHeader.jsx:301`) är ikonen
 * (`AppHeader.jsx:173`, `w-10`), en flexibel lucka (`AppHeader.jsx:299`) och en
 * klunga om FYRA saker: temaknapp, sök, plus, avatar. Ingen gruppväxlare med namn,
 * ingen inkorg (den är en flik i bottenraden), inget fråga.
 *
 * Ramverkets motsvarighet: de TRE första åtgärderna stannar, resten flyttar till
 * menyn (bottenradens Meny) under `md`. Tre plus skalets plus (som bottenraden
 * tagit över i mobil) plus avataren är fyra: SS:s antal. Siffran bor här och inte
 * i appen, så en app som lägger en åttonde ikon inte kan ge ett överlappande huvud.
 */
const ATGARDER_SMAL = 3;

/**
 * Hur många ikonåtgärder huvudet bär under `md` när hemikonen står i det (0.138.0).
 *
 * ══ ⛔ MÄTT, INTE GISSAT (2026-10-22, byggd dist, `scripts/hemikon-montage.mjs`) ════════════════════════════════════════
 * CP: "headermenyn i telefonen kan bli ganska full av ikoner." Hemikonen tar en plats till vänster, före gruppväxlaren (44 px och
 * ett mellanrum om 8). Scenen är det fullaste huvudet som går att bygga: hemikon, gruppväxlare med ett långt namn, SEX åtgärder
 * och avatar. Luften är det som blir över mellan gruppväxlaren och högerklungan efter mellanrummet om 12 px (negativ = klungan
 * tränger in i radens högerpadding). Raden är 10 px smalare än fönstret i Chromium (`scrollbar-gutter: stable`), en telefon utan
 * klassisk rullist har de pixlarna kvar, så siffrorna är den hårdare mätningen:
 *
 *   bredd   tre åtgärder, utan hemikon   tre åtgärder, MED hemikon   två åtgärder, MED hemikon
 *   320     +40 px                       -12 px (ryms inte)          +34 px
 *   360     +80 px                       +28 px                      +74 px
 *   390     +110 px                      +58 px                      +104 px
 *   768     inga överlapp, raden rullar inte, för varje läge i mätningen (budgeten för surfplatta är `ATGARDER_SURF`)
 *
 * Med hemikon och TRE åtgärder tränger klungan 12 px in i högerpaddingen vid 320 px: avataren hamnar 4 px från skärmkanten och
 * innehållet är bredare än raden. Det är "ryms inte". Åtgärden är den uppdraget pekade på: en åtgärd färre när hemikonen visas, så
 * att överskottet flyttar till bottenradens Meny som i dag (`flyttbara`). Ingen åtgärd försvinner: den är en rad i Menyn, och
 * provet kräver det. Utan hemikon (ingen `grupper.oversikt`) gäller `ATGARDER_SMAL` som förut. I översikten (0.144.0 ritar hemikonen
 * också där) har huvudet inga åtgärder alls, så budgeten rör inte det läget.
 *
 * Budgeten är en siffra för alla telefonbredder, eftersom den bor i klasser (`hidden lg:contents`) och inte i en mätning vid
 * körning. Den kostar alltså den tredje åtgärden även vid 360 och 390 px, där den hade rymts. Det är priset för att inte ha två
 * vägar till samma åtgärd, och för ett huvud som aldrig är fullare än CP:s skärmbild från 2026-09-29.
 */
const ATGARDER_SMAL_HEM = 2;

/**
 * Hur många ikonåtgärder som ryms i huvudet mellan `md` och `lg` (0.87.0, #262).
 *
 * Mätt 2026-10-08 mot byggd dist, scenen `full`, 768 px: ordmärket är 180 px, gruppväxlaren
 * med namn 160 px, och flikarna (Idag börjar vid x 301) ligger ovanpå växlare och plus.
 * Med 44 px knappar ryms inte ordmärke, namn, tre flikar och hela högerklustret i 768 px.
 * Ordmärket hör ihop med panelen och väntar därför till `lg`. De första två ikonlänkarna
 * (inkorg, och det appen lagt före sök) stannar. Resten flyttar till huvudets meny tills `lg`,
 * där det finns plats igen. Under `md` gäller `ATGARDER_SMAL` som förut.
 */
const ATGARDER_SURF = 2;

/**
 * ⛔ 0.312.0 (#727): MED HUSET I HÖGERKLUNGAN TAR SURFPLATTAN EN ÅTGÄRD MINDRE. Huset står alltid i huvudet när appen ger `grupper`,
 * och förut ritades det inte där appen saknade `oversikt` och `hem`. Mätt 2026-12-10 mot byggd dist, scenen `talk`, 768 px
 * (`check-skalyta --bara-surfplatta`): med två åtgärder och huset låg gruppnamnet 1,4 px över Idag och Verktygs pil 1,4 px över plusset.
 * Med en åtgärd mellan `md` och `lg` ryms det, och den andra är en rad i menyn där, som de andra som flyttar.
 */
const ATGARDER_SURF_HEM = 1;

/**
 * `actions` som en platt lista, fragment uppvikta. En app skickar ofta
 * `<>...</>`, och skalet måste se varje ikon för sig för att kunna flytta den.
 * @param {import("react").ReactNode} nod
 * @returns {import("react").ReactElement[]}
 */
function plattaAtgarder(nod) {
  /** @type {import("react").ReactElement[]} */
  const ut = [];
  for (const c of Children.toArray(nod)) {
    if (isValidElement(c) && c.type === Fragment) ut.push(...plattaAtgarder(/** @type {any} */ (c.props).children));
    else if (isValidElement(c)) ut.push(c);
  }
  return ut;
}

/**
 * Felgränsen: alltid på, och en app kan inte stänga av den (#159).
 *
 * ══ ⛔ "ALLTID PÅ" ÄR DET SOM SKILJER DEN HÄR FRÅN VARJE ANNAN PRIMITIV ═══
 *
 * Varje annan komponent i ramverket är något en app VÄLJER att lägga in.
 * Felgränsen är motsatsen: den finns i `OpsAppShell` utan en prop som slår av
 * den, av samma skäl som arbetsreglernas punkt 5 säger att tomhet är ett svar
 * och inte en utelämnad rubrik. Ett fält i en vy som kastar ska ge en felyta
 * med ett id och en knapp för att ladda om, ALDRIG en vit sida: en vit sida
 * ser ut som att ingenting hände, och den som möter den vet inte om appen
 * laddar, hängt sig, eller är trasig.
 *
 * ⛔ EN KLASS, INTE EN HOOK. React har (ännu) inget hook-API för
 * `componentDidCatch`/`getDerivedStateFromError`, en gräns MÅSTE vara en
 * klasskomponent. Det är inte en stilfråga, det är den enda mekanism React
 * ger.
 *
 * ⛔ FELET RAPPORTERAS I `componentDidCatch`, INTE I `render`. `render` kan
 * anropas flera gånger av React (t.ex. i StrictMode, dubbelt i utveckling)
 * utan att felet faktiskt hänt flera gånger, och en loggpunkt som körs i
 * render hade räknat samma fel två gånger på en rad som aldrig var trasig.
 *
 * ⛔ ID:T ÄR FÖR PERSONEN, INTE FÖR SPÅRNING. Ett kastat fel ser likadant ut
 * som "appen laddar för evigt" för den som möter det. Ett kort id (skrivet
 * med versaler och siffror, sex tecken) ger personen något att säga eller
 * skriva ned när hen hör av sig, utan att kräva att hen läser en hel
 * stackspårning högt i telefon.
 */
class OpsFelgrans extends Component {
  /** @param {{ felmottagare?: import("../lib/felrapport.js").Felmottagare | null, children: import("react").ReactNode, laddaOmEtikett: string, rubrik: string, beskrivning: string }} props */
  constructor(props) {
    super(props);
    this.state = /** @type {{ fel: unknown, id: string } | { fel: null }} */ ({ fel: null });
  }

  /** @param {unknown} fel */
  static getDerivedStateFromError(fel) {
    // ⛔ ID:T SÄTTS HÄR OCH INTE I componentDidCatch: getDerivedStateFromError
    // körs FÖRE render, så felytan har sitt id från första målningen.
    return { fel, id: Math.random().toString(36).slice(2, 8).toUpperCase() };
  }

  /** @param {unknown} fel @param {{ componentStack?: string }} info */
  componentDidCatch(fel, info) {
    rapporteraFel(fel, { komponentstack: info?.componentStack, id: /** @type {any} */ (this.state).id }, this.props.felmottagare);
  }

  render() {
    if (this.state.fel) {
      const id = /** @type {any} */ (this.state).id;
      return (
        <div role="alert" className="flex min-h-svh flex-col items-center justify-center gap-3 bg-canvas p-6 text-center">
          <p className="m-0 text-titel text-ink">{this.props.rubrik}</p>
          <p className="m-0 max-w-prose text-ink-secondary">{this.props.beskrivning}</p>
          <p className="m-0 font-mono text-etikett text-ink-muted">{id}</p>
          <OpsButton variant="primary" onClick={() => globalThis.location?.reload()}>
            {this.props.laddaOmEtikett}
          </OpsButton>
        </div>
      );
    }
    return this.props.children;
  }
}

/** Flikens sidoluft. Ligger för sig (0.31.0) så att en flik med chevron kan fördela den: vänster på länken, höger på chevronen. */
const FLIK_LUFT = "px-3 lg:px-4";

/**
 * Luften när raden har fyra flikar (Hem, cllp/lifehub.app#1743). ⛔ MÄTT vid 768 px (`check-skalyta --bara-hem`), den klassiska raden med gruppens namn: med
 * 12 px på var sida låg Hem över gruppnamnet och Verktygs pil över plusset. Mellan `md` och `lg` är luften därför 8 px,
 * vid `lg` 12 (den fjärde fliken tar annars det gruppnamnet och ikonerna behöver vid 1024 px), och från `xl` 16 som med tre.
 */
const FLIK_LUFT_FYRA = "px-2 lg:px-3 xl:px-4";

/**
 * En post i toppraden. Med `children` en riktig meny, utan dem en länk.
 *
 * ══ ⛔ CHEVRONEN VAR ETT LÖFTE SOM INTE INFRIADES ══════════════════════
 *
 * CP 2026-09-22: "Ekonomi är ingen dropdown. Sublänkar saknas."
 *
 * Han hade rätt, och felet var ramverkets. Toppraden ritade en chevron så fort
 * en post hade `children`, men posten var en naken `<a href>`: ett tryck gick
 * till föräldersidan och menyn fanns inte. Barnen ritades bara i MOBILENS
 * Mer-ark. På en dator gick de fem ekonomisidorna alltså att nå enbart genom
 * att först besöka `/ekonomi` och trycka på ett kort, medan raden ovanför
 * visade en pil nedåt som lovade något annat.
 *
 * ⛔ DET ÄR SAMMA REGEL SOM KALENDERKORTETS CHEVRON FICK, tillämpad på navet:
 * en pil som öppnar ingenting är värre än ingen pil, för den lär den som ser
 * den att pilar i den här appen inte betyder något.
 *
 * ⛔ FÖRÄLDERN LIGGER FÖRST I MENYN, inte bara som en rubrik. `/ekonomi` är en
 * riktig sida med siffrorna bredvid varandra, och en meny som listar fem barn
 * men inte vägen till föräldern gör den sidan onåbar från raden.
 *
 * ⛔ EN KNAPP OCH INTE EN LÄNK NÄR DET FINNS BARN. En länk som också öppnar en
 * meny gör ett tryck tvetydigt: navigerade jag eller öppnade jag? Knappen gör
 * en sak, och sidan nås på första raden i det som öppnas.
 *
 * @param {object} props
 * @param {import("../lib/nav.js").NavPost} props.entry
 * @param {boolean} props.active
 * @param {string} props.activeHref
 * @param {(href: string, e: any) => void} props.onActivate
 * @param {string} props.badgeText
 * @param {string} props.classes
 * @param {string} props.submenuLabel Verb för chevronens namn, följt av postens etikett.
 * @param {boolean} [props.fyra] Raden har fyra flikar (Hem, cllp/lifehub.app#1743): mindre luft mellan `md` och `lg`, se `FLIK_LUFT_FYRA`.
 * @param {{ oppen: boolean, onOppen: (oppen: boolean) => void } | null} [props.arkKnapp] (0.89.0) Fliken öppnar app-arket i stället för att navigera.
 * @param {{ etikett: string, href: string } | null} [props.alla] (0.241.0) Raden "Alla verktyg" överst i Verktygs meny, med samma streckade ring och plus som
 *   i telefonens snabbmeny (0.234.0). CP 2026-11-18: "Alla vet inte hur man kommer till verktygspanelen annars. Vidare behöver vi lägga till samma i web vy,
 *   så att användare fattar att man kommer till verktygspanelen och kan lägga till." Menyn listade bara de installerade, och att ordet Verktyg också är en
 *   länk till sidan syns inte.
 */
function RowEntry({ entry, active, activeHref, onActivate, badgeText, classes, submenuLabel, arkKnapp = null, alla = null, fyra = false }) {
  const flikLuft = fyra ? FLIK_LUFT_FYRA : FLIK_LUFT;
  const [oppen, setOppen] = useState(false);
  const childEntries = /** @type {any[]} */ (Array.isArray(entry.children) ? entry.children : []);

  const counter = typeof entry.badge === "number" && entry.badge > 0 ? <Counter count={entry.badge} text={badgeText} /> : null;

                {/*
        ⛔ INGEN IKON HÄR, OCH DET ÄR MÄTT, INTE TYCKT.

        Toppraden ritade `s.icon` en kort period, efter rapporten
        "finns inga ikoner?". Den rapporten gällde att ikonfältet
        slängdes överallt, och jag drog slutsatsen till toppraden utan
        att titta på förlagan.

        SessionStudios header (`apps/web/src/components/AppHeader.jsx`)
        renderar `{n.label}` och inget annat. Chevron bara på posten
        med undermeny, badge som en liten cirkel. Ikonerna sitter i
        hamburgermenyn (16 px) och i mobilens bottenrad (20 px), aldrig
        i flikraden.

        Utfallet av min variant beskrevs som "fruktansvärda, ser
        80-tal ut". Med tolv ikoner i rad blir raden en verktygslåda i
        stället för fyra ord, och ett kontosammanhang har inga
        självklara bilder: en spargris för pension är den sortens
        gissning som ser billig ut i just det sammanhang där den ska
        inge förtroende.

        `icon` är kvar i kontraktet. Bottenraden och menyn ritar den.
        Den här raden gör det inte.
      */}

  /*
   * ⛔ 0.89.0: APPAR ÖPPNAR ARKET, OCKSÅ I TOPPRADEN. På telefon är bottenraden
   * vägen. Från `md` finns ingen bottenrad, och samma tryck öppnar panelen
   * under huvudet. Chevronen med modulerna ritas inte då: panelen är den listan.
   */
  if (arkKnapp) {
    return (
      <button
        type="button"
        aria-expanded={arkKnapp.oppen}
        aria-controls="ops-appar-ark"
        aria-current={active ? "page" : undefined}
        onClick={() => arkKnapp.onOppen(!arkKnapp.oppen)}
        className={cx(classes, flikLuft, "relative cursor-pointer after:pointer-events-auto after:absolute after:inset-x-0 after:top-1/2 after:h-11 after:-translate-y-1/2 after:content-['']")}
      >
        {entry.label}
        {counter}
      </button>
    );
  }

  if (!childEntries.length) {
    return (
      <a href={entry.href} onClick={(e) => onActivate(entry.href, e)} aria-current={active ? "page" : undefined} className={cx(classes, flikLuft, "relative after:pointer-events-auto after:absolute after:inset-x-0 after:top-1/2 after:h-11 after:-translate-y-1/2 after:content-['']")}>
        {entry.label}
        {counter}
      </a>
    );
  }


  /*
   * ⛔ CHEVRONEN LIGGER INNE I FLIKEN, DIREKT EFTER ORDET (0.31.0, CP 2026-09-29: "Hub ⌄ står längre bort än Idag och
   * Kalender"). Före 0.31.0 hade länken `px-3` på BÅDA sidor och chevronen `pr-2`, så ordet och chevronen låg 12 px isär
   * och flikens högra luft var 8 px, mot 12 (lg: 16) hos en vanlig flik. SessionStudios Bibliotek ⌄ är en enda flik med
   * chevronen `ml-0.5` efter ordet (`AppHeader.jsx:217-230`). Här är länken och chevronen fortfarande två kontroller
   * (etiketten navigerar, chevronen öppnar), men flikens luft är den vanliga: vänster på länken, höger på chevronen,
   * och 2 px mellan ordet och chevronen. Mäts i check-skalyta, avsnitt 11.
   *
   * ⛔ ORDET EN GÅNG, INTE TVÅ. Första versionen lade föräldern som första rad i
   * menyn, så att sidan skulle gå att nå från raden. CP 2026-09-22, med bild:
   * "Men varför står Ekonomi två gånger?" Knappen sa Ekonomi och menyns första
   * rad sa Ekonomi, tjugo pixlar isär, alltså exakt den dubblett som Fråga och
   * Översikt-kortet fick stryka på foten för samma kväll.
   *
   * ⛔ ETIKETTEN ÄR LÄNKEN, CHEVRONEN ÄR KNAPPEN. Två kontroller som gör var sin
   * sak, inte en kontroll som gör två. Skälet att posten inte fick vara EN länk
   * som också öppnar står kvar och är ett annat: då är ett tryck tvetydigt,
   * navigerade jag eller öppnade jag. Här är svaret givet av var man trycker.
   *
   * ⛔ RADEN FINNS BARA FRÅN 768 px, alltså där det finns en pekare eller en
   * surfplatta. Chevronens träffyta är ändå 44 px hög, för en surfplatta är en
   * tumme. På telefon finns ingen topprad: där ligger barnen indragna under
   * föräldern i Mer-arket, som förut.
   */
  /*
   * ⛔ UNDERSTRECKET LÅG LÄGRE PÅ DEN HÄR FLIKEN ÄN PÅ DE ANDRA (#90), och
   * orsaken var min egen konstruktion. Ytterlådan fick `p-0` medan båda barnen
   * fick `min-h-11` för träffytans skull. Då blev lådan 44 px hög medan en
   * vanlig flik är `py-2` runt en 20 px rad, alltså 36. `border-b-2` sitter på
   * lådan, så strecket följde med ned de åtta pixlarna.
   *
   * ⛔ LÖSNINGEN ÄR INTE ATT TA BORT TRÄFFYTAN. 44 px är ett tumkrav och står
   * kvar; den flyttar bara ut ur flödet. Chevronen får samma `py-2` som en
   * vanlig flik och en osynlig `::after` som sträcker målet till 44 px utan att
   * röra lådans höjd.
   *
   * ⛔ OCH LÅDAN BEHÅLLER SIN EGEN `py-2`. Tas den bort krymper lådan till
   * barnens höjd igen, och då sitter strecket för HÖGT i stället. Felet byter
   * bara tecken.
   */
  return (
    <span className={cx(classes, "gap-0")}>
      <a
        href={entry.href}
        onClick={(e) => onActivate(entry.href, e)}
        aria-current={active ? "page" : undefined}
        className={cx("relative inline-flex items-center self-stretch rounded-l-md after:absolute after:inset-x-0 after:top-1/2 after:h-11 after:-translate-y-1/2 after:content-[''] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent", fyra ? "pl-2 lg:pl-3 xl:pl-4" : "pl-3 lg:pl-4")}
      >
        {entry.label}
        {counter}
      </a>
      <Popover.Root open={oppen} onOpenChange={setOppen}>
        <Popover.Trigger
          aria-label={`${submenuLabel} ${entry.label}`}
          className={cx(
            "relative inline-flex cursor-pointer items-center self-stretch rounded-r-md pl-0.5",
            fyra ? "pr-2 lg:pr-3 xl:pr-4" : "pr-3 lg:pr-4",
            // ⛔ Träffytan, 44 px, utanför flödet. `inset-x-0` täcker chevronens
            // bredd och `-translate-y-1/2` centrerar den kring raden.
            // ⛔ Träffytan är 44 px hög och 44 px bred, utan att flytta ordet (0.87.0, #262).
            // Bredden växer åt höger (`left-0`, `w-11`), inte åt vänster in i ordet: avsnitt 11
            // kräver att chevronen står högst 6 px efter ordet.
            "after:absolute after:left-0 after:top-1/2 after:h-11 after:w-11 after:-translate-y-1/2 after:content-['']",
            "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
          )}
        >
          <span aria-hidden="true" className="inline-block shrink-0">
            <ChevronNedIkon size={12} />
          </span>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={6}
            className={cx("z-(--z-dropdown) flex max-h-[min(70vh,32rem)] w-56 flex-col gap-0.5 overflow-y-auto p-1", radBehallare())}
          >
            {/* ⛔ 0.30.0 (#173): RADEN ÄR `radKlass`, som menyn och plussets rader.
                Barn i barnen (Hubs moduler har egna undersidor) ritas indragna
                under sin förälder: en nivå djupare än `nav`, och exakt så djupt
                som Hub behöver. */}
            {alla ? (
              <a
                href={alla.href}
                data-ops-alla-verktyg=""
                onClick={(e) => {
                  setOppen(false);
                  onActivate(alla.href, e);
                }}
                aria-current={alla.href === activeHref ? "page" : undefined}
                className={cx(radKlass({ active: alla.href === activeHref }), "w-auto")}
              >
                <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full border border-dashed border-ink-muted [&_svg]:size-3.5">
                  <PlusIkon size={14} />
                </span>
                <span className="min-w-0 flex-1 truncate">{alla.etikett}</span>
              </a>
            ) : null}
            {childEntries.map((b) => (
              <HubModulRad key={b.href} b={b} activeHref={activeHref} onActivate={onActivate} stang={() => setOppen(false)} submenuLabel={submenuLabel} />
            ))}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </span>
  );
}

/**
 * Appskalet: varumärke, navigering och ett utrymme för konto och tema.
 *
 * ⛔ Skalet är ROUTER-AGNOSTISKT, och det är ett medvetet val.
 *
 * Ramverket får inte bero på react-router, för då tvingar det varje plattform
 * till samma routerval för all framtid. Lösningen är att skalet renderar riktiga
 * `<a href>` och tar emot ett valfritt `onNavigate`. Appen skickar in en
 * hanterare som anropar sin router och stoppar webbläsarens omladdning.
 *
 * ⛔ Skalet vet aldrig vilka destinationer en plattform har. Listan kommer in
 * som `nav`-data. Dyker ett plattformsspecifikt ord upp här är något fel.
 *
 * Navigering i två lägen, en sanning:
 *   - Bred skärm (md+): länkarna i toppraden.
 *   - Smal skärm (under md): `OpsBottomNav`, en fast bottenrad med en Meny-sheet
 *     för överflödet. Den gamla push-menyn i headern finns inte längre — två
 *     mobila menyer parallellt är två sanningar.
 */

/**
 * Ny händelse med typ (0.30.0, #173). ⛔ DATUMFÄLTEN ÄR FORMULÄRETS, INTE RAMVERKETS:
 * ramverket äger raden, typvalet ur katalogen och vem-skapade-det, appen äger vad
 * som fylls i.
 *
 * Händelse har varit ett färdigt `ReactNode` sedan #168, och ett färdigt
 * `ReactNode` kan varken få en `groupId` eller en vald typ: formuläret är redan
 * skapat när skalet frågar. CP 2026-09-29 (#173): "skapa händelse med typ och vem
 * som skapade". Registreringarna (#150) hade redan formen, en komponent som tar
 * `{ groupId, typ, onKlar }`, och händelsen får nu samma.
 * @typedef {object} HandelseSkapare
 * @property {import("react").ComponentType<HandelseFormProps>} form
 * @property {string | null} [katalog] Katalogens id, förval `"handelsetyper"`. `null` = ingen typ att välja.
 * @property {{ gruppens: ReadonlyArray<import("../lib/kalendrar.js").Gruppkalender>, mina: ReadonlyArray<import("../lib/kalendrar.js").MinKalender> }} [kalendrar]
 *   (0.37.0, #179 F2 och F3) Den aktiva gruppens kalendrar och mina. Med dem står "Kalender" överst i formuläret (raden som
 *   öppnar "Skapa i", med gruppens kalendrar och "Mina kalendrar", den aktiva gruppens förvalda förvald), och formuläret får
 *   `kalender`. I en gruppkalender visar skalet "Kräv svar" (av från början), i en av mina "Blockerar tillgänglighet".
 *   ⛔ "Skicka mejl" visas inte: avsändarbeslutet (#180 G3) saknas, och ett val som inte gör något är värre än inget.
 *   ⛔ För händelsen ersätter kalendrarna `skapaISektioner`: två listor i samma väljare hade varit två svar på "var hamnar den".
 * @property {boolean} [egetFalt] (cllp/lifehub.app#1763) Appen har ett eget fält i formuläret, efter Rubrik och före raden "Kalender" och Typ. Rubrik är
 *   appens fält, så skalet ritar då inte de två raderna överst, utan ger formuläret `kalenderOchTyp` att placera efter sitt fält, och `valjKalender`.
 * @property {boolean} [egnaBrytare] (cllp/lifehub.app#1856) Formuläret placerar "Kräv svar" och "Blockerar tillgänglighet" självt, till exempel före det som ligger under
 *   Mer inställningar. Skalet ger det då `brytare` och ritar dem inte efter fälten.
 * @property {(id: string) => HandelseRedigering} [redigera] (0.40.0, #214) En HOOK som läser händelsen som ska ändras, ur appens egen
 *   källa. Med den går panelen att öppna i REDIGERINGSLÄGE: `useOppnaSkapa()("handelse", { id })`, adressen `?skapa=handelse&redigera=<id>`.
 *   ⛔ (0.123.0, cllp/lifehub.app#371) `id` KAN VARA EN POSTS: `post~<id>` (`postHandelseId`, samma id som raden bär och panelens adress). Skalet tolkar prefixet med
 *   `postIdUrHandelseId` och öppnar då formuläret för en post i en av MINA kalendrar: väljaren visar bara mina kalendrar (att byta till en grupp är "Flytta
 *   till kalender" i panelen, med bekräftelse), `kalenderId` är en av mina, typen ritas inte och "Blockerar tillgänglighet" fylls i ur `blockerar`.
 *   Skalet anropar den i en egen komponent (så appens hooks får en stabil plats), väntar tills händelsen är läst, fyller i sina egna val
 *   (typ, kalender, "Kräv svar") ur svaret och först DÄRETTER ritar formuläret, som får `redigera: <id>` och själv läser resten ur samma källa.
 *   Rubriken är `redigeraHandelseEtikett`. Utan den kastar `oppna("handelse", { id })`, och ett `?skapa=handelse&redigera=` i adressen ignoreras.
 *   ⛔ SKALET KÄNNER ALDRIG HÄNDELSENS DATA: det vet bara de tre val det ritar själv. Formulär och sparande är appens.
 * @property {(typ: string) => boolean} [kravSvarFor] (0.47.0, bolag-ops#538) Appens policy för vilka typer som ber om svar från början.
 *   Så länge ingen rört "Kräv svar" står brytaren som `kravSvarFor(valdTyp) === true` och följer typvalet; när någon slagit om den
 *   gäller deras val, även om typen sedan byts. I redigeringsläge gäller händelsens eget värde, aldrig policyn.
 *   ⛔ Typerna är appens katalog: skalet vet inte vad en Sammankomst är, bara att appen säger att den kräver svar.
 */

/**
 * Det hooken `HandelseSkapare.redigera` svarar med (0.40.0). Läsningen har tre lägen, och de ser inte likadana ut (punkt 5):
 * `laddar` (väntan), `finns: false` ("Händelsen finns inte", med Tillbaka) och `finns: true` med de val skalet ska fylla i.
 * @typedef {object} HandelseRedigering
 * @property {boolean} laddar
 * @property {boolean} finns
 * @property {Error | null} [fel] Läsningen föll. Skrivs ut (med `message`), och är inte detsamma som `finns: false`: ett fel som ritades som "finns inte" hade sagt att en händelse är borta för att databasen nekade läsningen.
 * @property {string | null} [typ] Händelsens typ, i skalets typval.
 * @property {string | null} [kalenderId] Kalendern händelsen ligger i, i raden "Kalender". Det EFFEKTIVA värdet: en händelse utan `kalenderId` ligger i gruppens förvalda, och appen svarar med dess id.
 * @property {boolean} [kravSvar] "Kräv svar" är på.
 * @property {boolean} [blockerar] (0.123.0, cllp/lifehub.app#371) "Blockerar tillgänglighet" är på. Bara för en post i en egen kalender (id `post~<id>`).
 */

/**
 * Det formuläret för en ny händelse får (0.37.0). Appen skriver händelsen (gruppkalender) eller posten (min kalender).
 * @typedef {object} HandelseFormProps
 * @property {string | null} groupId Den aktiva gruppen.
 * @property {string | null} typ Vald typ. `null` i en av mina kalendrar: en egen post har ingen typ.
 * @property {() => void} onKlar
 * @property {string} [formId]
 * @property {{ sektion: string, id: string } | null} [mal]
 * @property {string | null} [datum] (0.37.0, #206) Dagen formuläret öppnades för (`useOppnaSkapa()("handelse", { datum })`, adressens
 *   `&datum=`), `YYYY-MM-DD`, eller `null`. Formuläret fyller i den; utan den väljer man själv.
 * @property {{ id: string, slag: "grupp" | "mina" } | null} [kalender] (0.37.0) Vald kalender. `null` utan `kalendrar`.
 * @property {boolean} [kravSvar] (0.37.0) "Kräv svar" är på. Alltid `false` i en av mina kalendrar.
 * @property {string} [redigera] (0.40.0, #214) Händelsens id när formuläret öppnats för att ÄNDRA den (`HandelseSkapare.redigera`). Formuläret läser
 *   händelsen ur appens källa, fyller i fälten och sparar en ändring i stället för en ny rad. `typ`, `kalender` och `kravSvar` är redan ifyllda ur den.
 * @property {boolean} [blockerar] (0.37.0) "Blockerar tillgänglighet" är på. Alltid `false` i en gruppkalender.
 * @property {{ datumEjSatt: boolean, fel: string[], efterSkapa: (handelseId: string) => Promise<void> }} [tillagg] (0.127.0, cllp/lifehub.app#383) Det tilläggen på platsen
 *   `handelse.skapa` vill, räknat av skalet. ⛔ Finns BARA när minst ett tillägg ritas (en ny händelse i en gruppkalender i en grupp där en påslagen modul har ett
 *   tillägg där): utan det får formuläret exakt de props det fick före 0.127.0. Formuläret känner inget tilläggs namn, bara de tre svaren:
 *   `datumEjSatt` sant = visa inte datumfälten (slutdatum, från, till, heldag) och skriv händelsen UTAN `datum` (`handelsefel(h, { datumEjSatt: true })` prövar den);
 *   `fel` = meningar som stoppar sparandet, skrivna ut bredvid formulärets egna; `efterSkapa(id)` anropas EN gång efter att händelsen är skriven, och faller den ligger
 *   händelsen kvar och formuläret skriver ut felet (ingen bakåtrullning). Utan `datumEjSatt` är formuläret som förut.
 * @property {import("react").ReactNode} [kalenderOchTyp] (cllp/lifehub.app#1763) Raden "Kalender" och Typ, att rita där de ska stå. Finns BARA med
 *   `HandelseSkapare.egetFalt`, och formuläret MÅSTE då rita den: annars går varken kalendern eller typen att se eller välja.
 * @property {import("react").ReactNode} [brytare] (cllp/lifehub.app#1856) "Kräv svar" i en gruppkalender, "Blockerar tillgänglighet" i en av mina. Finns BARA med
 *   `HandelseSkapare.egnaBrytare`, och formuläret MÅSTE då rita den: annars går valet inte att se eller ändra.
 * @property {(id: string) => boolean} [valjKalender] (cllp/lifehub.app#1763) Byter vald kalender, också när personen redan har valt en. Svarar `false` och
 *   ändrar inget för en kalender som väljaren inte erbjuder (okänd, arkiverad, eller en egen när en händelse ändras). Samma funktion mellan ritningarna.
 *   Finns bara med `HandelseSkapare.egetFalt` och `.kalendrar`.
 * @property {TalkForifyllt | null} [forifyllt] (0.103.0) Startvärden ur ett samtal med TALK, när formuläret öppnats av fältets ikon
 *   Händelse, annars `null`. Formuläret fyller i rubriken och beskrivningen; personen ändrar och sparar själv. Se `TalkForifyllt`.
 */

/**
 * Startvärdena ett formulär får när det öppnats ur TALK-fältets rubrikrad (0.103.0). Härledda ur det personen sade med
 * `talkForifyllt` i `lib/talk.js`: rubriken är första meningen (högst `TALK_RUBRIK_MAX` tecken), beskrivningen resten.
 * ⛔ STARTVÄRDEN, INTE ETT BESLUT. Formuläret visar dem i sina vanliga fält, och ingenting sparas förrän personen sparar.
 * ⛔ DE STÅR INTE I ADRESSEN. `?skapa=handelse` och `?skapa=arende` skrivs som vanligt, så att Tillbaka fungerar, men det som
 * sades skrivs inte i `&`-parametrar: det hade hamnat i webbläsarens historik och i varje server som loggar adresser, och ett
 * samtal är längre än en adress bör vara. En omladdning öppnar därför samma formulär tomt.
 * `taggar` (0.166.0, cllp/lifehub.app#552) finns bara när appen öppnat formuläret med `useOppnaSkapa()("handelse", { forifyllt })`.
 * @typedef {{ rubrik: string, beskrivning: string, taggar?: string[] }} TalkForifyllt
 */

/**
 * Startvärden appen skickar med `useOppnaSkapa()("handelse", { forifyllt })` (0.166.0). Alla fält är frivilliga.
 * @typedef {{ rubrik?: string, beskrivning?: string, taggar?: string[] }} AppForifyllt
 */

/**
 * Skalets `handelsepanel`-prop (0.40.0, #214): händelsen på en egen sida, med Tillbaka.
 *
 * ══ ⛔ SKALET ÄGER ADRESSEN OCH TILLBAKA, APPEN ÄGER HÄNDELSEN ═══════════════════════════════════════════════════════
 *
 * CP 2026-10-01: "Vi behöver en händelsepanel. Så man navigerar dit från kalender och från idag. Händelsepanelen skall ha en tillbaka
 * knapp." Panelen är en SIDA i innehållskolumnen och öppnas som skapa-panelen: `?handelse=<id>` skrivs i adressen med `pushState`, appens
 * vy ligger kvar monterad men dold, och Tillbaka återställer den (kalenderns månad och valda dagar, Idags flik, filter och rullning).
 * Webbläsarens bakåt och framåt gör samma sak, och en omladdning på adressen öppnar samma panel.
 *
 * ⛔ DE TVÅ INGÅNGARNA ÄR RADERNA SJÄLVA. En post med `handelseId` i `OpsEventList` (Idag) och `OpsCalendar` (dagpanel och snabbtitt)
 * öppnar panelen utan att appen kopplar något: raderna frågar skalet. Appen skickar bara `handelseId` på de poster som ÄR händelser
 * (en uppgift eller ett ärende i samma lista har ingen panel), och `rita` nedan.
 *
 * @typedef {object} HandelsepanelKonfiguration
 * @property {(arg: { id: string, onTillbaka: () => void }) => import("react").ReactNode} rita Ritar panelen för ett id, normalt
 *   `({ id, onTillbaka }) => <OpsHandelsePanel handelse={...} laddar={...} svar={<HandelseSvar handelseId={id} />} onTillbaka={onTillbaka} statusWords={...} />`.
 *   En FUNKTION och inte en färdig nod: id:t kommer ur adressen, och appen slår upp händelsen ur sin egen källa med sina egna hooks.
 *   Händelsen kan saknas (`handelse={null}`), eller läsas ännu (`laddar`): panelen har en väg tillbaka i båda.
 * @property {boolean} [adress] Skalet lägger `?handelse=<id>` i adressen, så att Tillbaka i webbläsaren fungerar och panelen går att länka
 *   till. Förval sant; `false` för en app vars router inte tål att någon annan skriver i historiken.
 */

/**
 * Skalets `skapa`-prop (#168), plusset i toppraden.
 * @typedef {object} SkapaKonfiguration
 * @property {import("react").ReactNode | HandelseSkapare} [handelse] Ramverkets egen rad "Ny händelse". `null`/utelämnad döljer raden.
 *   Ett färdigt `ReactNode` (som förut) eller, från 0.30.0 (#173), ett `HandelseSkapare`: ett formulär OCH en katalog
 *   med händelsetyper, så typvalet och `{ groupId, typ, onKlar }` fungerar precis som för en moduls registrering.
 * @property {import("react").ReactNode | ((arg: { formId: string, mal: { sektion: string, id: string } | null, onKlar: () => void, forifyllt: TalkForifyllt | null }) => import("react").ReactNode)} [arende] Ramverkets egen rad "Nytt ärende".
 *   Ett färdigt `ReactNode` (som förut) eller, från 0.31.1, en FUNKTION `({ formId, mal, onKlar }) => nod`: appen sätter `id={formId}` på sitt
 *   `<form>` och panelens `sparaEtikett` ritar då den gemensamma Spara-knappen. En färdig nod har ingen `formId` att ta emot, och för
 *   den ritas ingen Spara (annars en död knapp).
 *   ⛔ `onKlar` (0.44.0, bolag-ops#508) stänger panelen efter en lyckad skrivning, som för "Ny grupp" och "Nytt meddelande". Utan den
 *   kunde formuläret visa sitt kvitto men inte stänga panelen, och skalets Spara stod kvar under kvittot och pekade på ett formulär som
 *   inte fanns längre. CP: "Spara knappen kvar när man sparat ett ärende ... vet inte om det är sparat."
 *   `forifyllt` (0.103.0) är startvärden ur ett samtal med TALK när panelen öppnats av fältets ikon Ärende, annars `null`
 *   (`TalkForifyllt`). Bara funktionsformen får dem, och bara med den ritar fältet ikonen: en färdig nod kan inte fyllas i.
 * @property {(arg: { formId: string, onKlar: () => void }) => import("react").ReactNode} [grupp] (0.32.0, #180) Ramverkets egen rad "Ny grupp".
 *   En FUNKTION som ritar formuläret, normalt `({ formId, onKlar }) => <OpsGruppFormular formId={formId} onKlar={onKlar} onSkapa={...} onSkapad={...} />`.
 *   Med den ritar skalet raden i plusset OCH gör "Skapa grupp" i gruppanelen till samma panel (växlarens ark på telefon har ingen sedan 0.37.0): `grupper.onSkapa` behövs då inte,
 *   och om båda finns vinner `skapa.grupp` (en väg att skapa en grupp är en sanning, två är två). `onKlar` stänger panelen UTAN att gå bakåt i
 *   historiken, så att appens egen navigering efter `onSkapad` (till gruppens sida) inte ångras av ett sent `history.back()`.
 * @property {() => void} [nyttMeddelande] (0.63.0, #263) Ramverkets rad "Nytt meddelande" i plusset. Raden öppnar INGEN panel: den anropar
 *   funktionen, och appen leder till Meddelanden i läget "nytt" (normalt `() => navigera("/meddelanden?nytt=1")`, och vyn ger
 *   `OpsMeddelanden` `nytt`). `useOppnaSkapa()("meddelande")` och adressens `?skapa=meddelande` gör samma sak.
 *   ⛔ `skapa.meddelande` (0.34.0 till 0.62.0, en panel med `OpsNyttMeddelande`) är borttagen, och skalet KASTAR om den skickas: en
 *   rad som tyst försvann hade varit det fel CP såg, en väg som inte gör något. CP 2026-10-06: "steget med att öppna en liten
 *   chattfönster till är lite konstigt". Det finns EN väg att starta ett samtal, och den lämnar aldrig Meddelanden.
 * @property {(arg: { formId: string, groupId: string, onKlar: () => void }) => import("react").ReactNode} [redigeraGrupp] (0.32.0, #180 G2) Formuläret i REDIGERINGSLÄGE
 *   (`OpsGruppFormular grupp={...}`), öppnat av pennan på gruppkortet i gruppanelen. Med den ritar skalet pennan och öppnar samma panel-form som "Ny grupp"
 *   (`?skapa=redigera-grupp&grupp=<id>`, smal kolumn). Utan den anropas `grupper.onRedigera` i stället, om appen gav en.
 * @property {ReadonlyArray<import("../lib/appensRader.js").SkapaAppRad>} [rader] (0.304.0, cllp/lifehub.app#1232) Appens egna rader i pluset
 *   och snabbmenyn, som inte kräver en modul: `{ id, etikett, ikon, onSkapa }`. De står efter "Ny grupp" och före modulernas `skapa.rad`.
 *   Listan stängs först och `onSkapa({ grupp })` anropas i nästa varv, med `aktivGrupp` eller `null`. Utelämnad eller tom: inga rader.
 * @property {ReadonlyArray<import("../lib/modul.js").Skaparregistrering & { modulId: string }>} [registreringar] Ur `skaparFor` (#150).
 * @property {string | null} [lage] Den aktiva gruppens id, se `skapalaget`. `null` bara när personen inte är med i någon grupp.
 * @property {ReadonlyArray<import("../lib/modul.js").Modul>} [moduler] (0.60.0, #251) Appens moduler, ur `validateModuler`. Deras tillägg på platsen
 *   `handelse.atgard` ritas i plussets händelsedel, direkt efter "Ny händelse", med `{ handelse: null, grupp: aktivGrupp }`: plusset öppnas utan en
 *   händelse. Komponenten ÄR raden (normalt en `OpsPanelRow`), och listan stängs när man trycker i den.
 *   `handelse.skapa` (0.127.0) ritas i formuläret för en NY händelse, efter "Kräv svar", med `{ grupp: aktivGrupp, varde, onVarde }`, bara i en gruppkalender.
 * @property {{ id: string, moduler: ReadonlyArray<string> } & Record<string, unknown>} [aktivGrupp] (0.60.0, #251) Den aktiva gruppen, med `moduler`.
 *   ⛔ Bara moduler i dess `moduler` bidrar med tillägg. `aktivGrupp.id` måste vara `lage`; annars kastar skalet, eftersom plusset då hade fått två svar
 *   på vilken grupp det gäller. (Inte `grupp`: det namnet är redan formuläret "Ny grupp".)
 * @property {ReadonlyArray<{ id: string, kategorier?: ReadonlyArray<any> }>} [kataloger]
 * @property {(namn: string) => import("react").ReactNode} [ikonRitare]
 * @property {string} [sprak]
 * @property {(arg: { registrering: string, typ: string | null }) => void} [onKlar] Anropas när en MODULENS formulär är klart.
 * @property {string} [sparaEtikett] (0.31.0) Ritar en fast `Spara`-knapp längst ned i panelen, kopplad till formuläret med `formId`
 *   (appens `<form id={formId}>`). Utelämnad: formuläret har en egen knapp, och bara `Avbryt` är skalets.
 * @property {string} [avbrytEtikett] Förval "Avbryt".
 * @property {string} [tillbakaEtikett] Förval "Tillbaka".
 * @property {string} [skapasIEtikett] Etiketten före målet i panelens översta rad. Förval "Skapas i".
 * @property {string} [skapaIRubrik] Väljarens rubrik. Förval "Skapa i".
 * @property {ReadonlyArray<{ id: string, rubrik: string, poster: ReadonlyArray<{ id: string, namn: string, ikon?: import("react").ReactNode }> }>} [skapaISektioner]
 *   Appens egna mål i väljaren, t.ex. "Mina kalendrar". Formuläret får det valda som `mal: { sektion, id }`. ⛔ 0.35.0: väljaren har
 *   inga grupper längre; posten skapas i den aktiva gruppen, och målet är ett fält i den.
 * @property {boolean} [adress] Skalet lägger `?skapa=<vad>` i adressen när panelen öppnas, så att Tillbaka i webbläsaren fungerar och
 *   panelen går att länka till. Förval sant; `false` för en app vars router inte tål att någon annan skriver i historiken.
 *
 * `props.grupper`s form (#161). Samma fältnamn som `OpsGruppanel`/
 * `OpsGruppvaxlare` tar direkt, plus `lista` (skickas som `grupper` till båda)
 * och `infalld`/`onInfalld` (styr panelen OCH brandets ikon/ordmärke-val, se
 * `varumarke` i själva komponenten).
 *
 * @typedef {object} OpsAppShellGrupper
 * @property {ReadonlyArray<import("./OpsGruppanel.jsx").GruppanelGrupp>} lista
 * @property {string} aktiv
 * @property {(id: string) => void} onValj
 * @property {() => void} [onSkapa]
 * @property {ReadonlyArray<import("../lib/appensRader.js").GruppanelExtraRad>} [extraRader] (0.304.0, cllp/lifehub.app#1232) Appens egna rader
 *   i gruppanelen efter "Skapa grupp", i samma streckade form, också infälld: `{ id, etikett, hjalp?, busyLabel?, onValj }`. Se `OpsGruppanel`.
 * @property {(id: string) => void} [onInfo] (0.32.0, G2) Info-knappen på gruppkortet: appen öppnar gruppens detaljsida (`OpsGruppSida`). Utelämnad: ingen knapp.
 * @property {(id: string) => void} [onRedigera] (0.32.0, G2) Pennan på gruppkortet, bara för `roll` `agare` eller `admin`. `skapa.redigeraGrupp` går före den. Samma penna finns i växlarens ark (0.58.0).
 * @property {boolean} [infalld]
 * @property {(infalld: boolean) => void} [onInfalld]
 * @property {string} [sprak]
 * @property {string} [listEtikett] (0.35.0) Skärmläsarnamnet på grupplistan. Förval "Mina grupper". Ersätter `allaEtikett`, som var namnet
 *   på raden "Alla mina grupper" (borttagen, #190).
 * @property {string} [ingenGruppEtikett] (0.35.0) Växlarens namn när personen inte är med i någon grupp. Förval "Ingen grupp".
 * @property {string} [skapaEtikett]
 * @property {string} [tomText]
 * @property {string} [kollapsaEtikett]
 * @property {string} [fallUtEtikett]
 * @property {Record<string, string>} [rollNamn]
 * @property {string} [medlemmarEtikett]
 * @property {string} [flerAvatarerEtikett]
 * @property {string} [etikett] Skärmläsarnamn på `OpsGruppvaxlare`s ark (smal skärm).
 * @property {string} [nuEtikett] (0.31.1) Ordet före det aktiva namnet i växlarknappens skärmläsarnamn ("Byt grupp, nu: Alfa AB"). Förval "nu".
 * @property {{ aktiv: boolean, onValj: () => void, etikett?: string, hemgrupp?: string }} [oversikt] (0.112.0, cllp/lifehub.app#319) Översikten, läget
 *   `ingenGrupp` som ett VALT läge. Given: hemikonen i huvudet är vägen dit, och att välja den anropar `onValj` (appen går ur
 *   gruppen). I översiktsläget har växlaren dessutom raden Översikt överst; i en grupp ritas den raden inte (0.139.0, hemikonen är den enda vägen). Med `aktiv` står skalet i översiktsläget: hemikonen till vänster på alla bredder, profilen (`anvandare`) till höger, och
 *   ingen bottenrad, inga flikar, inget plus, ingen mikrofon, inga `actions` och ingen gruppanel. `etikett` förval ur `ORD_OPSOVERSIKT`.
 *   ⛔ (0.113.0) `hemgrupp`: id på en grupp i `lista`. Given: översikten har gruppens bottenrad, och ett tryck i den väljer
 *   hemgruppen (`onValj(hemgrupp)`) innan `onNavigate`. Ett id som inte finns i listan räknas som utelämnat.
 * @property {{ onValj: () => void, etikett?: string }} [hem] (0.227.0) Gruppens start. Given: hemikonen i huvudet går dit (`hem.onValj`) och
 *   inte till Översikten, och raden Översikt står i växlaren när `oversikt` finns. `etikett` förval "Gruppens start" / "Group home".
 *   ⛔ APPEN UTELÄMNAR DEN NÄR PERSONEN REDAN STÅR PÅ GRUPPENS START. Ramverket vet inte var starten är, bara appen gör det.
 *   Utelämnad är allt som förut: hemikonen är vägen till Översikten. Se `HemKnapp`.
 *   ⛔ Med `fasta.hem` (cllp/lifehub.app#1743) ritas ingen hemikon, och `hem` behövs inte: fliken Hem är vägen till gruppens start.
 */

/**
 * Hemikonen i huvudet (0.138.0, markerad i översikten 0.144.0): ett tryck gör exakt det raden Översikt i gruppväxlaren gör (`oversikt.onValj`).
 *
 * ⛔ HÄNDELSEN 0.138.0: CP 2026-10-22, "det är lite svårt att navigera sig tillbaka till hemgrupp / översikt." Hemikonen ritades bara i
 * översiktsläget (där växlarens knapp ÄR hemikonen). Inne i en grupp nådde man Översikten bara genom att öppna växlaren och leta
 * upp raden, och på dator (från `lg`) har växlaren ingen knapp alls, eftersom gruppanelen tar över: där fanns ingen väg.
 *
 * ⛔ HÄNDELSEN 0.144.0: CP 2026-10-25, "huset ska stå kvar och lysa när man är hemma." Före det var hemknappen en grupp-sak och
 * växlarens knapp bar huset i översikten, utan att synas som aktuell (bara `aria-current`, ingen färg). En knapp som byter plats eller
 * försvinner när man kommer fram får en att undra vart den tog vägen; en som lyser visar var man är. Nu ritas hemknappen i BÅDA
 * lägena, på samma plats, och `markerad` (översiktsläget) gör den till den aktuella platsen: `aria-current="page"` och accentfärg på
 * en sänkt yta (`text-accent`, `bg-sunken`, ramverkets egna tokens). Växlaren bär inte längre huset (se `OpsGruppvaxlare`), så det
 * finns ett hus i huvudet och aldrig två.
 *
 * Ett tryck i markerat läge anropar `onValj` som i en grupp, och ingenting annat: det är minst kod, och det är rätt för en hem-knapp
 * (ett tryck på hem när man redan är hemma tar en appvy som ligger under Översikten tillbaka till dess början; i vanliga fall är det
 * en no-op, eftersom `oversikt.onValj` är idempotent: appen går ur gruppen, och där är den redan).
 *
 * Ingen ny prop: knappen läser `grupper.oversikt`, och namnet kommer ur `oversikt.etikett` eller `ORD_OPSOVERSIKT`, samma ord som
 * raden i växlaren. Utan `grupper.oversikt` ritas den inte, och skalet är exakt som förut. 44 px träffyta på alla bredder.
 *
 * ⛔ HÄNDELSEN 0.227.0: CP 2026-11-14, "Kör på hemknappen. Jag tänker att gruppens Hem är viktig att ha också, det är där översikten för
 * gruppen är. Så hemikonen makes sense där." Med `grupper.hem` går huset till den aktuella gruppens start (`hem.onValj`, namnet
 * `hem.etikett` eller "Gruppens start"), och vägen till Översikten och den egna gruppen går genom växlaren: raden Översikt ritas då
 * alltid där, eftersom huset inte längre leder dit. Appen utelämnar `hem` när personen redan står på gruppens start, och då ritas
 * huset som förut. Utan `hem` ändras ingenting.
 *
 * ⛔ #727: KNAPPEN STÅR FÖRST BLAND IKONERNA TILL HÖGER, ALLTID NÄR APPEN GER `grupper`. Utan `onValj` står personen redan på
 * hemgruppens start: knappen är markerad och ett tryck gör ingenting. Se `hemKnapp` i skalet.
 *
 * ⛔ cllp/lifehub.app#1743: MED `fasta.hem` RITAS KNAPPEN INTE ALLS. Hem är då den första fliken i huvudmenyn, i bottenraden på telefon och i
 * toppraden från 768 px, och ett hus till i huvudet hade varit samma plats på två ställen. En app utan `fasta.hem` har knappen som förut.
 *
 * @param {{ etikett: string, onValj?: () => void, markerad?: boolean }} props
 */
function HemKnapp({ etikett, onValj, markerad = false }) {
  return (
    <button
      type="button"
      data-hemikon=""
      aria-label={etikett}
      aria-current={markerad ? "page" : undefined}
      onClick={onValj}
      className={cx(
        "flex size-11 shrink-0 items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        markerad ? "bg-sunken text-accent" : "text-ink-secondary hover:bg-sunken",
      )}
    >
      <HusIkon size={20} />
    </button>
  );
}

/**
 * Ritar `skapa.arende` när det är en funktion (0.31.1). Som en EGEN komponent och inte ett direktanrop i skalets render: en app
 * som använder hooks i sin funktion får då dem på en stabil plats, i stället för i skalets villkorliga gren.
 * @param {{ rita: (arg: { formId: string, mal: any, onKlar: () => void, forifyllt: TalkForifyllt | null }) => import("react").ReactNode, formId: string, mal: any, onKlar: () => void, forifyllt: TalkForifyllt | null }} props
 */
function ArendeRitare({ rita, formId, mal, onKlar, forifyllt }) {
  return <>{rita({ formId, mal, onKlar, forifyllt })}</>;
}

/**
 * Ritar `skapa.grupp` (0.32.0). Samma skäl som `ArendeRitare`: en egen komponent, så att appens hooks får en stabil plats.
 * @param {{ rita: (arg: { formId: string, onKlar: () => void }) => import("react").ReactNode, formId: string, onKlar: () => void }} props
 */
function GruppRitare({ rita, formId, onKlar }) {
  return <>{rita({ formId, onKlar })}</>;
}

/**
 * Grinden i redigeringsläget (0.40.0, #214): läser händelsen med appens hook, fyller i skalets val och släpper först då fram formuläret.
 *
 * ⛔ VARFÖR EN GRIND OCH INTE EN EFFEKT I SKALET. Skalets val (typ, kalender, "Kräv svar") är skalets state, men VÄRDENA finns i appens
 * källa, och en hook kan bara anropas i en komponent. Formuläret börjar dessutom om från sina `useState`-förvärden vid varje montering,
 * så det får inte monteras förrän valen finns: ett formulär som monterats med en tom typ och sedan fått den hade sparat fel typ.
 * ⛔ TRE LÄGEN, OCH DE SER INTE LIKADANA UT (punkt 5): läses, finns inte, och klart. En händelse som inte finns får ett svar med
 * panelens Tillbaka som utgång, aldrig ett tomt formulär som skulle spara en ny rad.
 *
 * @param {{ hook: (id: string) => HandelseRedigering, id: string, klar: boolean, onForifyllt: (f: HandelseRedigering) => void, sprak?: string, children: import("react").ReactNode }} props
 */
function HandelseRedigeringsgrind({ hook, id, klar, onForifyllt, sprak = "sv", children }) {
  const r = hook(id);
  const redan = useRef(false);
  useEffect(() => {
    if (r.finns && !r.laddar && !redan.current) {
      redan.current = true;
      onForifyllt(r);
    }
    // Bara första gången händelsen finns: ett senare svar från en levande källa får inte skriva över valen man hunnit ändra.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r.finns, r.laddar]);
  // ⛔ NÄR FORMULÄRET VÄL RITATS BYTS DET ALDRIG UT (0.40.0). En händelse som försvinner ur en levande läsning medan man skriver ska inte ta bort det
  // man skrivit: formuläret (appen) säger själv att den inte längre finns när man sparar, och fälten står kvar.
  if (klar) return <>{children}</>;
  if (r.fel) return <OpsEmpty title={ordet(TEXT_SKAL, "handelseFel", sprak)} description={r.fel.message} />;
  if (r.laddar) return <OpsEmpty title={ordet(TEXT_SKAL, "handelseLaddar", sprak)} busy busyLabel={ordet(TEXT_SKAL, "handelseLaddar", sprak)} />;
  if (!r.finns) return <OpsEmpty title={ordet(TEXT_SKAL, "handelseSaknas", sprak)} description={ordet(TEXT_SKAL, "handelseSaknasText", sprak)} />;
  return null;
}

/**
 * Ritar `handelsepanel.rita` (0.40.0, #214). Samma skäl som `ArendeRitare`: en egen komponent, så att appens hooks (händelsen ur appens
 * källa, svaren) får en stabil plats i stället för skalets villkorliga gren. Nyckeln är händelsens id, så en annan händelse börjar om.
 * @param {{ rita: (arg: { id: string, onTillbaka: () => void }) => import("react").ReactNode, id: string, onTillbaka: () => void }} props
 */
function HandelsepanelRitare({ rita, id, onTillbaka }) {
  return <>{rita({ id, onTillbaka })}</>;
}

/**
 * ⛔ EN SANNING FÖR NYCKEL TILL FORMULÄR (0.34.1). Adressens `?skapa=` och `useOppnaSkapa()` gör samma sak: en nyckel blir
 * en beskrivning av vilket formulär panelen ska visa, eller `null` när skalets `skapa` inte har den posten (ännu).
 * Nycklarna är adressens: "handelse", "arende", "grupp", "meddelande", "redigera-grupp" (med `groupId`) eller en
 * modulregistrerings id.
 *
 * @param {any} skapa Skalets `skapa`-prop.
 * @param {string} nyckel
 * @param {{ groupId?: string | null, nyHandelseEtikett?: string, datum?: string | null, redigera?: string | null }} [extra]
 * @returns {any} Formulärbeskrivningen, eller `null`.
 */
function skapaFormFranNyckel(skapa, nyckel, extra = {}) {
  if (!skapa || !nyckel) return null;
  if (nyckel === "handelse" && skapa.handelse) {
    // ⛔ 0.40.0 (#214): REDIGERINGSLÄGE. `redigera` är händelsens id. Utan en hook som läser den (`HandelseSkapare.redigera`) finns inget läge
    // att öppna, och beskrivningen blir `null` (adressen ignoreras, `oppna` kastar) i stället för ett formulär som skulle spara en ny rad.
    if (extra.redigera) {
      if (!handelseSkapareFinns(skapa) || typeof skapa.handelse.redigera !== "function") return null;
      return { kind: "modul", registrering: { id: "handelse", namn: extra.nyHandelseEtikett ?? ORD_OPSAPPSHELL.nyHandelseEtikett.sv, katalog: skapa.handelse.katalog === undefined ? "handelsetyper" : skapa.handelse.katalog, form: skapa.handelse.form }, datum: null, redigera: extra.redigera };
    }
    // ⛔ 0.37.0 (#206): DAGEN FÖLJER MED I BESKRIVNINGEN, INTE I EN GLOBAL. Formuläret får den som prop (`datum`), och
    // adressen bär den som `&datum=`, så att en omladdning ger samma dag. Appens brygga `forifylldDag.js` (en modulvariabel
    // som gällde i två sekunder) behövs då inte.
    return typeof skapa.handelse === "object" && !isValidElement(skapa.handelse) && typeof (/** @type {any} */ (skapa.handelse)).form === "function"
      ? { kind: "modul", registrering: { id: "handelse", namn: extra.nyHandelseEtikett ?? ORD_OPSAPPSHELL.nyHandelseEtikett.sv, katalog: /** @type {any} */ (skapa.handelse).katalog === undefined ? "handelsetyper" : /** @type {any} */ (skapa.handelse).katalog, form: /** @type {any} */ (skapa.handelse).form }, datum: extra.datum ?? null }
      : { kind: "handelse" };
  }
  if (nyckel === "arende" && skapa.arende) return { kind: "arende" };
  if (nyckel === "grupp" && skapa.grupp) return { kind: "grupp" };
  // ⛔ 0.63.0 (#263): "meddelande" är ingen panel. Beskrivningen leder till `skapa.nyttMeddelande`, se `oppnaSkapa`.
  if (nyckel === "meddelande" && typeof skapa.nyttMeddelande === "function") return { kind: "meddelande" };
  if (nyckel === "redigera-grupp" && typeof skapa.redigeraGrupp === "function" && extra.groupId) return { kind: "redigeragrupp", groupId: extra.groupId };
  const reg = (skapa.registreringar ?? []).find((/** @type {any} */ r) => r.id === nyckel);
  return reg ? { kind: "modul", registrering: reg } : null;
}

/** Tilläggets nyckel i skalets värden: `modulId:id`, samma form som inspelningsmålens id. @param {{ modulId: string, id: string }} t */
const tillaggNyckel = (t) => `${t.modulId}:${t.id}`;

/**
 * Det formuläret för en ny händelse får som `tillagg` (0.127.0, `HandelseFormProps.tillagg`), ur tilläggen på platsen `handelse.skapa`.
 *
 * ⛔ FORMULÄRET FÅR TRE SVAR OCH VET INGET NAMN: att något vill att datum inte sätts nu, skälen att inte spara än, och en funktion att anropa
 * med händelsens id när den är skriven. Hur de tre räknas fram ur tilläggens värden är skalets sak.
 *
 * ⛔ EN FUNKTION SOM SVARAR FEL KASTAR, MED TILLÄGGETS NAMN (punkt 5). En `fel` som gav något annat än en lista hade tolkats som "inga fel", och en
 * `datumEjSatt` som gav `undefined` som "datum ska sättas": båda ser ut som att allt gick bra.
 *
 * ⛔ `efterSkapa` ANROPAS FÖR VARJE TILLÄGG OCH SVÄLJER INGET. Faller ett tillägg körs de andra ändå (de är oberoende av varandra), och felet kastas efteråt:
 * ett fel kastas som det är, flera som ett fel med alla orden. Appen skriver ut det och lämnar händelsen kvar.
 *
 * @param {ReadonlyArray<import("../lib/modul.js").Tillagg & { modulId: string }>} lista
 * @param {Record<string, unknown>} varden Värdena i den här renderingen (för `datumEjSatt` och `fel`, som visas).
 * @param {{ current: Record<string, unknown> }} senaste Värdena som gäller NU (för `efterSkapa`, som anropas ur appens sparafunktion).
 * @param {unknown} grupp
 */
function skapaTillaggProp(lista, varden, senaste, grupp) {
  let datumEjSatt = false;
  /** @type {string[]} */
  const fel = [];
  for (const t of lista) {
    const namn = tillaggNyckel(t);
    const skapa = t.skapa;
    if (skapa?.datumEjSatt) {
      const svar = skapa.datumEjSatt(varden[namn]);
      if (typeof svar !== "boolean") throw new Error(`OpsAppShell: tillägget "${namn}" (handelse.skapa) gav ${JSON.stringify(svar) ?? "undefined"} från datumEjSatt. Den ska svara true eller false.`);
      if (svar) datumEjSatt = true;
    }
    if (skapa?.fel) {
      const svar = skapa.fel(varden[namn]);
      if (!Array.isArray(svar) || svar.some((x) => typeof x !== "string")) {
        throw new Error(`OpsAppShell: tillägget "${namn}" (handelse.skapa) gav ${JSON.stringify(svar) ?? "undefined"} från fel. Den ska svara en lista med meningar, tom när det inte finns något fel.`);
      }
      fel.push(...svar);
    }
  }
  return {
    datumEjSatt,
    fel,
    /** @param {string} handelseId */
    efterSkapa: async (handelseId) => {
      /** @type {unknown[]} */
      const kast = [];
      for (const t of lista) {
        if (!t.skapa?.efterSkapa) continue;
        try {
          await t.skapa.efterSkapa({ handelseId, varde: senaste.current[tillaggNyckel(t)], grupp });
        } catch (e) {
          kast.push(e);
        }
      }
      if (kast.length === 1) throw kast[0];
      if (kast.length > 1) throw new Error(kast.map((e) => (e instanceof Error ? e.message : String(e))).join(" "));
    },
  };
}

/**
 * Om `skapa.handelse` är ett formulär (`HandelseSkapare`) och inte en färdig nod.
 * @param {any} skapa @returns {boolean}
 */
function handelseSkapareFinns(skapa) {
  return Boolean(skapa && skapa.handelse && typeof skapa.handelse === "object" && !isValidElement(skapa.handelse) && typeof skapa.handelse.form === "function");
}

/** Skalets `oppnaSkapa`, åtkomlig för appens komponenter under skalet. `null` utanför skalet. */
const OppnaSkapaKontext = createContext(/** @type {((nyckel: string, extra?: { groupId?: string, datum?: string, id?: string }) => void) | null} */ (null));

/**
 * Skalets inspelare, samma fält som plusset. `null` utanför skalet.
 * @type {import("react").Context<((modulId: string) => void) | null>}
 */
const OppnaInspelningKontext = createContext(/** @type {((modulId: string) => void) | null} */ (null));

/**
 * Skalets svar på om en modul har en mottagare för en röstinspelning i den aktiva gruppen (cllp/ops-framework#391). `null` utanför skalet.
 * @type {import("react").Context<((modulId: string) => boolean) | null>}
 */
const KanSpelaInKontext = createContext(/** @type {((modulId: string) => boolean) | null} */ (null));

/**
 * ⛔ Öppnar skalets skapa-panel från appen (0.34.1). Ersätter `window.location.assign(pathname + "?skapa=meddelande")`,
 * som laddade om hela sidan och bara fungerade om posten fanns vid monteringen.
 *
 * `oppna("meddelande")`, `oppna("redigera-grupp", { groupId })`, `oppna(<en modulregistrerings id>)`. Samma nycklar som adressen.
 * `oppna("handelse", { datum: "2026-10-12" })` (0.37.0, #206) öppnar "Ny händelse" på den dagen: formuläret får `datum`, och adressen
 * bär `&datum=`. Ett datum som inte finns (31 februari, fel form) kastar, och ett datum till något annat än händelsen kastar också.
 * `oppna("handelse", { id: "h1" })` (0.40.0, #214) öppnar samma panel i REDIGERINGSLÄGE för händelsen h1 ("Redigera händelse", `?skapa=handelse&redigera=h1`).
 * Tillbaka, och webbläsarens bakåt, går tillbaka till det man kom från (normalt händelsepanelen, som då visar den ändrade händelsen). Kräver att
 * `skapa.handelse` är ett formulär med `redigera` (`HandelseSkapare`); annars kastas ett fel. `id` gäller bara händelsen.
 * Använder skalets egen `oppnaSkapa`, så adressen (`?skapa=`) och webbläsarens Tillbaka fungerar som när panelen öppnas ur plusset.
 * `oppna("meddelande")` (0.63.0, #263) öppnar ingen panel: den anropar `skapa.nyttMeddelande`, som leder till Meddelanden i läget "nytt".
 * Är posten inte tillgänglig (`skapa.nyttMeddelande` saknas, okänd nyckel) kastas ett fel: ingenting sker aldrig tyst.
 * Utanför `OpsAppShell` kastas ett fel direkt när hooken anropas.
 *
 * `oppna("handelse", { forifyllt: { rubrik, beskrivning, taggar } })` (0.166.0, cllp/lifehub.app#552) öppnar "Ny händelse" med startvärden från appen,
 * till exempel ett projekts tagg. Samma väg som TALK-fältets förifyllning: formuläret får `forifyllt`, och värdena står inte i adressen.
 * Alla fält är frivilliga. `forifyllt` gäller bara en ny händelse: med `id`, eller till en annan nyckel, kastas ett fel.
 *
 * @returns {(nyckel: string, extra?: { groupId?: string, datum?: string, id?: string, forifyllt?: AppForifyllt, typ?: string }) => void}
 */
export function useOppnaSkapa() {
  const oppna = useContext(OppnaSkapaKontext);
  if (!oppna) throw new Error("useOppnaSkapa() används utanför OpsAppShell: hooken behöver skalet som förälder.");
  return oppna;
}

/**
 * Öppnar skalets inspelare med modulens mål förvalt (0.90.8). Samma fält som plusset, inte en andra inspelare.
 * `null` utanför skalet: `OpsBibliotek` ritas i prov utan skal, och ett kast vid ritning hade gömt listan.
 * @returns {((modulId: string) => void) | null}
 */
export function useInspelningOppnare() {
  return useContext(OppnaInspelningKontext);
}

/**
 * Har modulen en mottagare för en röstinspelning i den aktiva gruppen? (cllp/ops-framework#391)
 *
 * ⛔ EN RAD SOM LOVAR EN INSPELNING FÅR BARA RITAS DÄR DEN GÅR ATT GENOMFÖRA. Skalet svarar ur samma lista som `oppnaInspelning`
 * öppnar ur (`modulensInspelningsmal`), så frågan och åtgärden inte kan säga olika (regel 2): mottagaren finns bara när modulen är
 * påslagen i gruppen och har registrerat sitt mål på `inspelning.mal`. En grupp där appen är avinstallerad eller dold har ingen
 * mottagare, och en rad som ändå ritades gav användaren en utvecklartext hen inte kunde följa.
 *
 * `null` utanför skalet: där finns ingen inspelare alls, och en komponent som ritas utan skal ska fortsätta kasta tydligt vid
 * tryck (en felkoppling som utvecklaren ska se, inte en användare).
 * @returns {((modulId: string) => boolean) | null}
 */
export function useKanSpelaIn() {
  return useContext(KanSpelaInKontext);
}

/**
 * Samma öppnare, och ett kast utanför skalet. En app som anropar den där har ingen inspelare, och tystnad hade sett ut som att ljudet sparades.
 * @returns {(modulId: string) => void}
 */
export function useOppnaInspelning() {
  const oppna = useInspelningOppnare();
  if (!oppna) throw new Error("useOppnaInspelning() används utanför OpsAppShell: hooken behöver skalet som förälder.");
  return oppna;
}

/**
 * ⛔ Öppnar händelsepanelen från appen (0.40.0, #214): `oppna("<händelsens id>")`. Samma väg som en rad i Idag och en post i kalenderns
 * dagpanel tar när de har ett `handelseId`: adressen (`?handelse=<id>`) skrivs med `pushState`, appens vy ligger kvar dold, och
 * Tillbaka (knappen och webbläsarens) för tillbaka till exakt det man lämnade. Behövs bara för en egen yta (en länk i inkorgen, ett
 * sökresultat): raderna i `OpsEventList` och `OpsCalendar` gör det själva.
 *
 * Kastar utanför `OpsAppShell` och när skalet saknar `handelsepanel`: en knapp som inte öppnar något är värre än ett fel.
 *
 * @returns {(id: string) => void}
 */
export function useOppnaHandelse() {
  const oppna = useContext(OppnaHandelseKontext);
  if (!oppna) throw new Error("useOppnaHandelse() används utanför OpsAppShell, eller i ett skal utan `handelsepanel`: hooken behöver skalet och dess panel.");
  return oppna;
}

/**
 * ⛔ FYRA FLIKAR OCH ETT LÅNGT GRUPPNAMN FRÅN 768 TILL 1024 PX (cllp/lifehub.app#1743). I den klassiska raden, med Hem, TALK, tema, profil och verktyg, gick
 * flikarna in över gruppnamnet: 6,5 px i Mellan och 17 i Stor vid 768 px, när varje verktyg redan stod bakom «. Namnet kortas därför av vid 120 px där, i
 * stället för 160. Den flytande raden har färre ikoner och behåller sitt.
 */
const SMALARE_GRUPPNAMN = "md:max-lg:[&_[data-gruppvaxlare]]:max-w-30";

/**
 * En yta i huvudet som går att hålla in (0.103.0): gruppväxlaren, där långtrycket är "Ny grupp". Samma `useSkapaGenvag` som
 * bottenradens ikoner. Utan mottagare är det en vanlig `div` utan händelser.
 * ⛔ `tips={false}` för gruppväxlaren: ett tryck på den öppnar ett ark över skärmen, och en tipsrad under arket hade setts av
 * ingen och ändå räknats som visad.
 * @param {{ nyckel: string, ikon: string, tips?: boolean, hogerklick?: boolean, className?: string, children: import("react").ReactNode }} props
 */
function GenvagRam({ nyckel, ikon, tips = true, hogerklick = false, className, children }) {
  const g = useSkapaGenvag(nyckel, ikon, { hogerklick });
  return (
    <div className={cx(className, g.klass)} {...g.handelser} data-skapa-genvag={g.aktiv ? nyckel : undefined} aria-keyshortcuts={g.kortkommando} onClick={g.aktiv && tips ? () => g.tryckt() : undefined}>
      {children}
    </div>
  );
}

/**
 * @param {object} props
 * @param {import("./PersonligaVerktyg.jsx").PersonligaVerktyg} [props.personligaVerktyg] Personens tillåtna verktyg och val, med appens lagring.
 * @param {boolean} [props.flytandeNavigering] (#1313) Väljer kapslar med separat huvudåtgärd och en Meny-knapp sist i toppkapseln. Kräver fasta, meny, profilInnehall,
 *   profilNamn och onProfil. Förval false bevarar befintligt skal.
 *   ⛔ (cllp/lifehub.app#1343, CP 2026-12-15) KNAPPEN ÄR MENY-IKONEN, INTE PROFILBILDEN. Profilbilden lästes som "min profil", så den som letade efter
 *   Inställningar eller Logga ut hittade inte dit. Profilen står i stället ÖVERST I MENYN: bilden och namnet på en rad som öppnar profilen (`onProfil`).
 *   Appen ska därför inte ha en egen rad "Min profil" i `meny.sektioner`: det vore två vägar till samma sida i samma lista.
 * @param {import("react").ReactNode} [props.profilInnehall] Profilens icke-interaktiva märke i flytande läge, exempelvis `<OpsIdentity size="md" .../>`. Står
 *   överst i menyn bredvid `profilNamn`; raden är knappen. Skicka inte en länk eller en egen knapp här.
 * @param {string} [props.profilNamn] (cllp/lifehub.app#1343) Personens namn på profilraden överst i menyn. Krävs med flytandeNavigering.
 * @param {() => void} [props.onProfil] (cllp/lifehub.app#1343) Öppnar profilen, samma sak som raden "Min profil" gjorde. Menyn stängs först. Krävs med flytandeNavigering.
 * @param {import("react").ReactNode} [props.brand] Märket (0.31.0: TEXT, inga bilder). En sträng blir märkets `namn` (rad 1, förval "OPS HUB", första ordet ljusgrått och resten gråorange); en egen `<OpsBrand namn undertext monogram />` används som den är, med panelläget inklonat. Rad 2 är den aktiva gruppens namn när `grupper` finns och en grupp är vald, annars `undertext` på appens egen `OpsBrand`. Länkar till startsidan. ⛔ Före 0.31.0 var `brand` appens namn och ritades under en bild; nu är den märket självt, så en app som vill ha "OPS HUB" utelämnar propen. ⛔ 0.306.0 (cllp/lifehub.app#1239): en hubb med bilder skickar `<OpsBrand namn bild={{ logga: { ljus, mork }, ikon: { ljus, mork } }} />`; loggan står i den utfällda formen och ikonen i den infällda, och med `bild.ikon` och en vald grupp visas ikonen, strecket och gruppens namn också under `md`. Utan `bild` är märket text som förut.
 * @param {import("../lib/nav.js").NavPost[]} [props.nav] Toppdestinationer, den GAMLA modellen. `{ href, label }` räcker; `icon`, `badge` och `children` (en nivå) är valfria tillägg. ⛔ Krävs när `fasta` saknas, och FÅR INTE skickas tillsammans med `fasta` (två modeller för samma rad är två sanningar, skalet kastar).
 * @param {import("./fasta.jsx").FastaKonfiguration} [props.fasta] (0.30.0, #173) NYA modellen: de tre fasta posterna
 *   `{ idag: { href }, kalender: { href }, hub: { href } }`. Ramverket äger ordning (Idag, Kalender, Hub), namn
 *   (sv och en) och ikoner; appen säger bara vart var och en leder. Toppraden visar de tre (Hub som en post med
 *   chevron-dropdown över modulerna), bottenraden visar Idag, Kalender, ETT STORT PLUS, Hub, Meny.
 *   ⛔ `hem: { href, badge?, langtryck? }` är frivillig (cllp/lifehub.app#1743) och ger en fjärde flik FÖRST: Hem, Idag, Kalender, Verktyg, i båda raderna.
 *   `href` är startsidan för gruppen personen står i; appen räknar ut den och byter den när gruppen byts. Hem är vald när `activeHref` är samma
 *   adress. Då ritas inget hus i huvudet, märket på dator leder till samma adress, och `grupper.oversikt.aktiv` kastar. ⛔ Startsidan är ingen
 *   undersida: ge inte `onTillbaka` till `OpsGruppSida` (eller en detalj till `useOpsDetaljlage`) där, så ligger huvudmenyn kvar på telefon.
 * @param {import("../lib/nav.js").NavPost[]} [props.moduler] (0.30.0) Appens moduler, samma form som `nav` (en nivå
 *   barn). ⛔ De visas i Hub och ALDRIG i menyn, och kräver `fasta`. Se `OpsHub` för kortrutnätet.
 * @param {string} [props.sprak] Språket för de fasta namnen och menyns appsektion ("sv" eller "en"). Förval "sv".
 * @param {string} props.activeHref Vilken sida som visas nu.
 * @param {(href: string, event: any) => void} [props.onNavigate] Anropas i stället för webbläsarens navigering.
 * @param {import("react").ReactNode} [props.actions] Temaväxlare, konto, sök. Ligger till höger.
 * @param {import("react").ReactNode} [props.anvandare] Identiteten, ENSAM: `<OpsIconLink icon={<OpsIdentity .../>} label="Min profil" href={profilHref} />`,
 *   direktlänken till profilen. ⛔ EGET FACK OCH INTE EN `action` (#138): klarkriteriet säger "samma plats i varje app", och en fri slot hamnar till
 *   vänster i en app och i en hamburgare i nästa. Ligger sist i klustret, efter `actions` och före hamburgaren, alltid.
 *   ⛔ #164, ANDRA GRANSKNINGEN: MENYN LIGGER INTE HÄR LÄNGRE. SessionStudios
 *   avatar har ingen meny, den är en direktlänk till profilen, och menyn är
 *   skalets EGEN hamburgare (se `meny`-propen nedan), inte en andra Popover
 *   bredvid avataren i det här facket. Se README §Skalet för exemplet.
 * @param {{ label: string, onClick: () => void, icon?: import("react").ReactNode }} [props.primaryAction] Det man GÖR i appen, inte går till. Blir en rund knapp mitt i bottenraden på telefon. ⛔ På bred skärm finns ingen bottenrad, så appen sätter samma åtgärd i `actions` själv: skalet gissar inte var en knapp hör hemma i en toppradslayout det inte äger. ⛔ (0.103.0) Med `talk` är knappen en mikrofon: ett tryck spelar in, och `onClick` nås med ett långtryck.
 * @param {string} [props.menuLabel] Text på Meny-platsen i bottenraden.
 * @param {string} [props.navLabel] Skärmläsarnamn på toppradens navigering.
 * @param {string} [props.submenuLabel] Verb för chevronens namn på en post med undermeny,
 *   följt av postens etikett: "Visa sidorna under Ekonomi".
 * @param {number} [props.maxTopNav] Hur många destinationer som får plats i toppraden på bred skärm (1024 och uppåt). Resten hamnar i hamburgarmenyn.
 * @param {number} [props.maxTopNavSmal] Hur många som får plats mellan 768 och 1024. Mätt: fler än tre ger horisontell scroll på en iPad i stående läge.
 * @param {string} [props.moreLabel] Namn på överflödesmenyn (aria/nav). Knappen visar en hamburgare, inte text.
 * @param {string} [props.badgeText] Skärmläsarord efter siffran i en räknare, t.ex. "olästa". Appen bestämmer vad den räknar.
 * @param {string} [props.bottomNavLabel] Skärmläsarnamn på bottenraden. ⛔ Eget
 *   namn med flit, INTE samma som `navLabel`: se OpsBottomNav för varför två
 *   navigeringar med samma namn gör app-tester tvetydiga.
 * @param {import("react").ReactNode} [props.menuExtras] Extra rader/kontroller i
 *   Mer-menyn (header-hamburgare och botten-Meny). Typiskt tema och helskärm, så
 *   åtgärdsklustret i headern kan hållas till primära ikoner.
 * @param {OpsAppShellGrupper} [props.grupper] Grupp-panelen (#161), SessionStudios arbetsytor. Utelämnad: ingen kolumn, ingen
 *   växlare, skalet oförändrat. `lista` ([`GruppanelGrupp`](./OpsGruppanel.jsx), samma form `OpsGruppanel` tar),
 *   `aktiv` (den aktiva gruppens id, ur `aktivGrupp`), `onValj` (krävs), `onSkapa` (utelämnad: ingen "Skapa grupp"-knapp),
 *   `infalld`/`onInfalld` (styr BÅDE panelens läge och brandets ikon/ordmärke-val, se noten vid `varumarke`
 *   nedan; utelämnade: panelen sköter läget själv och brandet följer bara skärmbredden som förut), `sprak`, samt
 *   `listEtikett`/`ingenGruppEtikett`/`skapaEtikett`/`tomText`/`rollNamn`/`medlemmarEtikett`/`flerAvatarerEtikett`/`etikett`
 *   (samma namn och förval som på `OpsGruppanel`/`OpsGruppvaxlare` direkt). Från 1024 px (`lg`) ritas
 *   `OpsGruppanel` som en vänsterkolumn. Under 1024 px ritas ingen kolumn: i stället en `OpsGruppvaxlare`-knapp i
 *   headern, som öppnar samma lista i `OpsPanel`s ark/rullgardin (se den komponentens filhuvud för brytpunkten).
 * @param {import("./OpsMeny.jsx").MenyKonfiguration} [props.meny] Appens EGEN meny (#164, andra granskningen):
 *   notiser, aktivitet, appens egna destinationer, utloggning, versionen (`sektioner`, `onLoggaUt` krävt,
 *   `appVersion`, `rubrik` förval "Meny", `loggaUtEtikett` förval "Logga ut"). Ritas i SKALETS EGEN
 *   hamburgare, samma knapp som navigeringens överflöd, inte en andra hamburgare bredvid avataren.
 *   Given: hamburgaren ritas ALLTID (inte bara vid överflöd), och innehållet kommer i den här
 *   ordningen: `meny.sektioner` (appens rader, typiskt [Notiser, Aktivitet] först), sedan
 *   navigeringens överflödsrader i en egen sektion, sedan `menuExtras`, sedan Logga ut, sist två
 *   versionsrader (appens, ramverkets). Utan `meny` fungerar skalet som förut: bara överflöd och
 *   `menuExtras`, ingen hamburgare om inget av dem finns. Botten-Mer-arket ritar samma innehåll,
 *   se `OpsBottomNav`.
 * @param {import("../lib/felrapport.js").Felmottagare} [props.felmottagare] (#159) Kallas från felgränsen när en vy
 *   kastar. Utan den skrivs felet ändå till konsolen, se `rapporteraFel`: felgränsen går inte att stänga av.
 *   (0.107.0) Registreras också som förvald mottagare (`registreraFelmottagare`) så länge skalet är monterat, så att
 *   komponenternas egna rapporter (TALK:s diagnos) når den.
 * @param {string} [props.felRubrik] Rubriken på felytan.
 * @param {string} [props.felBeskrivning]
 * @param {string} [props.laddaOmEtikett]
 * @param {HandelsepanelKonfiguration} [props.handelsepanel] (0.40.0, #214) Händelsen på en egen sida med Tillbaka, öppnad av en rad i Idag eller en post i kalendern (`handelseId`) eller av `useOppnaHandelse()`. Se `HandelsepanelKonfiguration`.
 * @param {import("../lib/radkallor.js").Radkallor} [props.radkallor] (0.145.0, cllp/ops-framework#446) Appens källor för rader som inte är händelser, en karta `{ [källa]: { etikett, atgarder?, dela? } }` (se `lib/radkallor.js`).
 *   Rader i Idag (`OpsEventList`) och kalendern (`OpsCalendar`) vars `id` har formen `<källa>:<id>` med en källa i kartan blir tryckbara och öppnar samma panel (`OpsRadPanel`): rubrik, när och "Från <etikett>" överst, källans knappar och
 *   Dela längst ned. Skickas EN gång hit i stället för till varje yta; en yta kan ändå ta egen `radkallor`, som går före. Utelämnad beter sig varje rad som förut. Kontrolleras när skalet ritas: en källa utan etikett kastar.
 * @param {SkapaKonfiguration} [props.skapa] (#168) Plusset i toppraden. Från 0.60.0 först i högerklustret, före `actions`, `anvandare` och hamburgaren, och en fylld accentcirkel från `md`.
 *   Tryck öppnar en POPOVER med en platt lista (`ss-skapa-meny.png`), aldrig en yta i sidan: `handelse`
 *   och `arende` är ramverkets EGNA rader (Idag/kalendern och Inkorgen är ramverkets vyer, inte moduler),
 *   `registreringar`/`lage`/`kataloger`/`ikonRitare`/`sprak` är samma kontrakt som `OpsSkapa` redan hade
 *   (#150/#153). En rad öppnar en RIKTIG `OpsModal` (stängbar med X, Escape, klick utanför), aldrig en andra
 *   vy inuti popovern: 0.27.0:s inbyggda typval+formulär+"Tillbaka" i `OpsSkapa` själv är borttaget (#168),
 *   det flyttade hit. ⛔ `handelse`/`arende` ÄR FÄRDIGA `ReactNode`: skalet vet inget om deras fält och kan
 *   därför inte stänga modalen åt dem när de sparat, bara via X/Escape/klick-utanför (modalens egna vägar).
 *   En modul-registrerings formulär får `{ groupId, typ, onKlar }` som förut, och `onKlar` stänger modalen.
 *   Utan `skapa`, eller utan NÅGOT den kan visa (inga `handelse`/`arende` OCH modulerna i `ingenGrupp`/`tomt`-
 *   läge), ritas inget plus alls (tomhet är ett svar, arbetsreglernas punkt 5).
 * @param {string} [props.skapaLabel] Skärmläsarnamn på plusknappen.
 * @param {ReadonlyArray<string> | ((activeHref: string) => boolean)} [props.flytandeSkapa] (0.176.0, cllp/lifehub.app#582) Slår på den flytande Skapa-knappen på telefon
 *   (under 768 px): en egen rund plusknapp nere till höger ovanför bottenraden som öppnar SAMMA skapa-lista som ett långtryck på mikrofonen.
 *   Appen säger för vilka vyer: en LISTA med adresser (`['/kalender', '/inkorg']`; en adress gäller också sina undersidor, `/` bara startsidan) eller en FUNKTION av
 *   aktiv adress (`(href) => href.startsWith('/kalender')`) som svarar true eller false. Förval: utelämnad, och då ritas ingen knapp och inget ändras.
 *   ⛔ Fel form kastar (ett enkelt `true` finns inte: knappen hör till vissa vyer). ⛔ Kräver `fasta` och `talk` samt något i skapa-listan utöver TALK
 *   (`skapaListaUtomTalk`): utan `talk` är bottenradens mittknapp redan plusset (ett plus per yta), och utan lista finns inget att öppna.
 *   Knappen göms medan en panel, ett ark eller en dialog är öppen, medan TALK inte vilar och medan tangentbordet är uppe, och ritas aldrig i översikten
 *   utan bottenrad. Medan den syns lägger `main` knappens höjd på sin `padding-bottom` (`--flytande-skapa-h`). Namnet är `skapaLabel` ("Skapa" / "Create").
 *   Slå inte på den för en vy som är exakt fönstrets höjd med eget skrivfält i botten (Meddelanden): där finns redan ett eget sätt att skapa.
 * @param {boolean} [props.snabbmenyer] (0.184.0) Plus öppnar en snabbmeny (kolumn uppåt, plus blir kryss) i stället för popover och ark.
 *   Appar i bottenraden öppnar en snabbmeny rakt ovanför fliken, och ett långtryck på Appar går till Appar-sidan. Valen i Skapa är
 *   Ny händelse, Nytt ärende, Nytt meddelande och Ny grupp, bara de appen gett, och efter dem modulernas `skapa.rad` (0.234.0) i modulordning. Registreringar (Skapa app) ritas inte där.
 *   Apparna är `arkRader` ur `apparArk`: gruppens installerade kort, samma urval som Appar-vyn. Utan propen är skalet som förut.
 * @param {Omit<import("./OpsTalk.jsx").TalkVal, "onTalk"> & { mal?: ReadonlyArray<{ id: string, etikett: string }>, agenter?: ReadonlyArray<{ id: string, namn: string, ikon?: import("react").ReactNode }>, agentForval?: string, onMeddelande?: (underlag: import("../lib/talk.js").Talkunderlag) => void, onPaminnelse?: (underlag: import("../lib/talk.js").Talkunderlag) => void, onAgent?: (text: string, agentId?: string) => void | import("../lib/talkrost.js").Talkrost | Promise<void | import("../lib/talkrost.js").Talkrost>, onAnteckning?: (text: string) => void | import("../lib/talk.js").Talkanteckningslank | Promise<void | import("../lib/talk.js").Talkanteckningslank>, tillText?: (blob: Blob, meta: { mimeType: string, sekunder: number }) => Promise<string>, onTalk: (blob: Blob, meta: { mimeType: string, sekunder: number, rapportera: (andel: number) => void, mal?: { id: string }, text?: string }) => Promise<void | import("../lib/talk.js").Talkkvitto> | void | import("../lib/talk.js").Talkkvitto }} [props.talk] TALK (0.57.0, cllp/lifehub.app#2). ⛔ (0.103.0) Bottenradens mittknapp
 *   är då en mikrofon: ett vanligt tryck spelar in, och ett långtryck öppnar skapa-listan (utan TALK-raden) när den har något.
 *   Före 0.103.0 spelade ett långtryck på plusset in och ett tryck öppnade Skapa. Huvudets plus (bred skärm, och den gamla
 *   modellen på telefon) får raden "TALK, prata in" först där ingen mikrofon står bredvid. Ljudet lämnas till `talk.onTalk`. När ett mål är valt
 *   bär `meta.mal` dess id. `mal` är appens egna mål (händelse, meddelande). Modulernas mål på platsen
 *   `inspelning.mal` sparas av modulens `spara`, inte av `onTalk`. ⛔ (0.99.0) Mikrofonen (huvudets knapp, bottenradens mikrofon, raden
 *   TALK, prata in) erbjuder BARA appens mål, och med ett enda mål ritas inget val alls. Ett moduls mål nås bara genom modulens egen rad
 *   (Ny-menyn: Röstinspelning, `useOppnaInspelning`), som öppnar fältet låst till målet, utan val. ⛔ Utan `talk` finns varken
 *   långtrycket eller raden, om ingen modul erbjuder ett mål: en knapp som spelar in men inte har någon mottagare hade tappat det man sade. (#276) På dator
 *   får huvudet också en mikrofonknapp bredvid plusset, som gör det raden gör.
 *   (0.97.0, lifehub.app#219) `onTalk` får lösa till `{ kvitto, angra? }`: fältet visar då kvittot med Ångra och Stäng i stället
 *   för Sparat. `talk.skickarText` är statusraden medan `onTalk` arbetar (förval "Sparar…"). ⛔ Den gäller bara appens mål:
 *   när ett moduls mål är valt (Biblioteket) är det modulens `spara` som arbetar, och där står förvalet.
 *   (cllp/lifehub.app#1445) `talk.agenter` ger valen för Agent, `{ id, namn }` i ordning, och `talk.agentForval` id för förvalet (saknas det: första valet). Med dem heter knappen förvalets namn och `talk.onAgent(text, agentId)` får id:t; med fler än ett val får knappen en chevron som öppnar listan, och ett val där gäller bara den gången. Utan `talk.agenter` är det som förut: knappen heter Agent och `onAgent` får bara texten.
 *   (0.105.0) Med `talk.onAgent` lämnar Klar inte det sagda till `onTalk`. Fältet visar texten och valen Meddelande, Händelse, Ärende och
 *   Agent, med ord. Agent lämnar texten till `talk.onAgent(text)` och stänger fältet när löftet löser sig: appen tar över (lifehub.app
 *   skickar texten till chatten med agenten och öppnar den). Avvisas löftet står det sagda och valen kvar med felet, och ett nytt
 *   tryck på Agent försöker igen. Händelse öppnar skalets "Ny händelse" och Ärende skalets "Nytt ärende"
 *   med `forifyllt` (`talkForifyllt`), och ritas bara när `skapa.handelse` är ett formulär (`HandelseSkapare`) respektive `skapa.arende`
 *   är en funktion. Meddelande lämnar underlaget (`Talkunderlag`, `{ text }`) till `talk.onMeddelande` och ritas bara med den.
 *   (0.114.0, cllp/ops-framework#402) Hördes inget (igenkänningen av, nekad eller saknas, som i Safari på iOS) står valen ÄNDÅ, direkt, och ljudet
 *   går inte till `onTalk` (förut valde appen då åt personen). `talk.tillText(blob, { mimeType, sekunder })` skriver ut ljudet: fältet säger
 *   "Skriver ut…", fyller i texten när den svarar, och ett val som tryckts före texten väntar på den. Ett fel i utskriften står i fältet med
 *   valen kvar. Utan `tillText` säger fältet att ingen text kom fram. `talk.onAnteckning(text)` ger ett femte val, Anteckning (ritas bara med den):
 *   fältet säger "Sparar…", och ett fel står i fältet med valen kvar. (0.115.0, cllp/lifehub.app#345) När löftet löser sig stängs fältet inte: det visar
 *   kvittot "Anteckningen är sparad" med Stäng. Löser löftet till `{ href?, etikett? }` får kvittot en länk dit (till exempel biblioteket), som går
 *   via skalets `onNavigate` och stänger fältet; löser det till `undefined` visas kvittot utan länk. Under texten finns också en ikonknapp Kopiera,
 *   som skriver texten till urklipp ("Kopierat") utan att stänga fältet. Utan `talk.onAgent` är beteendet som förut:
 *   ljudet går till `onTalk`. Ljud utan text går dessutom till felrapporten (`rapporteraFel`, steg `ingen-text`) med det som skiljer orsakerna åt.
 *   När ett moduls mål är valt (Biblioteket) gäller modulens
 *   `spara` och inga val. ⛔ 0.105.0 tog bort `svaraText`, `onFortsatt` och `fortsattEtikett`, och skalet kastar om de skickas.
 *   (0.226.0, cllp/ops-framework#592) `talk.samtalet` (`{ namn, direkt, etikett?, onText }`, se `TalkVal.samtalet`) är samtalet som står
 *   öppet eller som personen nyss lämnade. Med `direkt` går det sagda dit vid Klar utan meny, med raden "Till {namn}" och Något annat medan
 *   man pratar. Utan `direkt` står "Fortsätt med {namn}" först i menyn. Gäller bara med `talk.onAgent` och appens mål.
 * @param {string} [props.closeLabel] Skärmläsarnamn på stängknappen i bottenradens skapa-ark (bara med `fasta`).
 * @param {string} [props.nyHandelseEtikett] Ramverkets rad för `skapa.handelse`.
 * @param {string} [props.nyttArendeEtikett] Ramverkets rad för `skapa.arende`.
 * @param {string} [props.redigeraGruppEtikett] Panelens rubrik för `skapa.redigeraGrupp`. Förval "Redigera grupp".
 * @param {string} [props.redigeraHandelseEtikett] (0.40.0, #214) Panelens rubrik när en händelse ändras (`useOppnaSkapa()("handelse", { id })`). Förval "Redigera händelse".
 * @param {string} [props.nyGruppEtikett] Ramverkets rad för `skapa.grupp`, och panelens rubrik. Förval "Ny grupp".
 * @param {import("./OpsHubbar.jsx").OpsHubbarna} [props.hubbar] (0.52.0, cllp/lifehub.app#27) Hubbarna (instanserna) personen får öppna.
 *   Given: märket heter den aktiva hubbens namn (om `brand` inte är satt), och `OpsProfil` i skalet visar "Dina hubbar" när listan har
 *   två hubbar eller fler. ⛔ 0.289.0: ingen chevron vid märket och inga hubbar i Byt grupp längre (CP 2026-12-04, cllp/lifehub.native#30:
 *   "Byta grupp gör man ofta. Byta hubb sällan"). Samma form som förut. Utelämnad: skalet som förut. Se `OpsHubbar.jsx`.
 * @param {string} [props.hubbEtikett] (0.52.0) Utan verkan sedan 0.289.0: chevronen den namngav finns inte. Tas emot så att en app som skickar den inte går sönder.
 * @param {{ moduler: ReadonlyArray<import("../lib/modul.js").Modul>, grupp: { moduler: ReadonlyArray<string>, huvudmeny?: ReadonlyArray<string> | null } | null, farAndra: boolean, onOrdning?: (moduler: string[]) => void | Promise<void>, onSparaHuvudmeny?: (huvudmeny: string[]) => void | Promise<void>, rutmeny?: boolean, utanInstallningar?: ReadonlyArray<string>, utanLankar?: ReadonlyArray<string>, href?: string }} [props.apparArk] (0.89.0) Gör fliken Appar till ett ark i stället för en navigering. `href` är flikens adress, förval `fasta.hub.href`. Utelämnad: Appar navigerar som förut.
 *   `rutmeny` (lifehub.app#1340): långtrycket på en ruta i arket öppnar Öppna, Inställningar, Visa i huvudmenyn och Flytta. Förval false. En ruta med eget långtryck behåller det.
 *   `utanLankar` (lifehub.app#1856): adresser som inte ritas i arket men står kvar i Anpassa, se `OpsApparArk`.
 *   `onSparaHuvudmeny` (0.177.0) är SAMMA callback som `ModulRam.onSparaHuvudmeny` (reglaget "Visa i huvudmenyn"). Med den, och när `farAndra` är sant, går en appikon i toppraden att hålla in: "Ta bort från huvudmenyn" skriver `groups.huvudmeny` utan appen. Utan den ritas inget långtryck på ikonerna. Ikonen hör ihop med appen genom adressen: `hubb.rutt` i `moduler`.
 * @param {string} [props.nyttMeddelandeEtikett] (0.34.0) Ramverkets rad för `skapa.nyttMeddelande`. Förval "Nytt meddelande".
 * @param {string} [props.skapaTypEtikett] Etikett på typväljaren i en modul-registrerings modal.
 * @param {import("react").ReactNode} props.children
 */
function OpsAppShellRitad({
  flytandeNavigering = false,
  personligaVerktyg,
  profilInnehall,
  profilNamn,
  onProfil,
  brand,
  nav,
  fasta,
  moduler,
  sprak = "sv",
  activeHref,
  onNavigate,
  actions,
  anvandare,
  primaryAction,
  talk,
  menuLabel = ORD_OPSAPPSHELL.menuLabel.sv,
  navLabel = ORD_OPSAPPSHELL.navLabel.sv,
  submenuLabel = ORD_OPSAPPSHELL.submenuLabel.sv,
  // ⛔ Fem, inte "så många som får plats". En mätning av tillgänglig bredd vid
  // varje rendering ger hopp när typsnittet laddar och gör ordningen beroende av
  // fönstret. Ett fast tak är förutsägbart, och appen styr vilka fem genom sin
  // ordning.
  maxTopNav = 5,
  maxTopNavSmal,
  moreLabel = ORD_OPSAPPSHELL.moreLabel.sv,
  badgeText = ORD_OPSAPPSHELL.badgeText.sv,
  bottomNavLabel = ORD_OPSAPPSHELL.bottomNavLabel.sv,
  menuExtras,
  grupper,
  hubbar,
  apparArk,
  meny,
  skapa,
  handelsepanel,
  radkallor,
  skapaLabel = ORD_OPSAPPSHELL.skapaLabel.sv,
  flytandeSkapa,
  snabbmenyer = false,
  nyHandelseEtikett = ORD_OPSAPPSHELL.nyHandelseEtikett.sv,
  nyttArendeEtikett = ORD_OPSAPPSHELL.nyttArendeEtikett.sv,
  nyGruppEtikett = ORD_OPSAPPSHELL.nyGruppEtikett.sv,
  nyttMeddelandeEtikett = ORD_OPSAPPSHELL.nyttMeddelandeEtikett.sv,
  redigeraGruppEtikett = ORD_OPSAPPSHELL.redigeraGruppEtikett.sv,
  redigeraHandelseEtikett = ORD_OPSAPPSHELL.redigeraHandelseEtikett.sv,
  skapaTypEtikett = ORD_OPSAPPSHELL.skapaTypEtikett.sv,
  closeLabel = ORD_OPSAPPSHELL.closeLabel.sv,
  felmottagare,
  felRubrik = ORD_OPSAPPSHELL.felRubrik.sv,
  felBeskrivning = ORD_OPSAPPSHELL.felBeskrivning.sv,
  laddaOmEtikett = ORD_OPSAPPSHELL.laddaOmEtikett.sv,
  children,
}) {
  // ══ ⛔ TVÅ MODELLER, ALDRIG BÅDA (0.30.0, #173) ══════════════════════════
  //
  // `fasta` är den nya modellen (Idag, Kalender, Hub plus moduler i Hub), `nav`
  // den gamla (en fri lista). En app som skickar BÅDA har inte bestämt sig, och
  // skalet skulle behöva gissa vilken som gäller: den ena skulle tyst tystas.
  // Samma skäl som `maxTopNavSmal`s kast nedan, och som punkt 5 i arbetsreglerna:
  // en tyst nedsläppsväg är värre än ett fel.
  const harFasta = fasta !== undefined;
  validatePersonligaVerktyg(personligaVerktyg);
  if (typeof flytandeNavigering !== "boolean") throw new Error("OpsAppShell: flytandeNavigering ska vara boolean.");
  if (flytandeNavigering && (!harFasta || !meny || profilInnehall == null)) throw new Error("OpsAppShell: flytandeNavigering kräver fasta, meny och profilInnehall så att ingen destination eller meny försvinner.");
  if (flytandeNavigering && (typeof profilNamn !== "string" || profilNamn.trim() === "" || typeof onProfil !== "function")) {
    throw new Error("OpsAppShell: flytandeNavigering kräver profilNamn (personens namn) och onProfil (öppnar profilen). Profilen står överst i menyn sedan cllp/lifehub.app#1343, och Meny-knappen är en ikon. Ta bort appens egen rad \"Min profil\" ur meny.sektioner.");
  }
  if (flytandeNavigering && anvandare != null) throw new Error("OpsAppShell: välj endast profilInnehall med flytandeNavigering, inte även anvandare som en andra profil.");
  // ⛔ (0.227.0) `grupper.hem` prövas alltid när den ges: en hemikon utan funktion hade varit en knapp som inte gör något.
  if (grupper?.hem !== undefined) {
    const h = /** @type {any} */ (grupper.hem);
    if (!h || typeof h !== "object" || Array.isArray(h) || typeof h.onValj !== "function") {
      throw new Error("OpsAppShell: grupper.hem ska vara { onValj, etikett? }, där onValj öppnar gruppens start. Utelämna den när personen redan står där.");
    }
    if (h.etikett !== undefined && (typeof h.etikett !== "string" || h.etikett.trim() === "")) {
      throw new Error("OpsAppShell: grupper.hem.etikett ska vara en sträng med text, eller utelämnas. Förvalet är \"Gruppens start\".");
    }
    const okanda = Object.keys(h).filter((k) => k !== "onValj" && k !== "etikett");
    if (okanda.length > 0) throw new Error(`OpsAppShell: grupper.hem har okända nycklar: ${okanda.join(", ")}. Tillåtna: onValj, etikett.`);
  }
  // ⛔ (0.304.0, cllp/lifehub.app#1232) Appens egna rader prövas när de ges, också när panelen inte ritas på den här bredden.
  valideraExtraRader(grupper?.extraRader, "OpsAppShell: grupper.extraRader");
  const skapaAppRader = valideraSkapaRader(skapa?.rader);
  if (typeof snabbmenyer !== "boolean") {
    throw new Error("OpsAppShell: snabbmenyer måste vara true eller false. Utelämnad är false, och då är pluset och Appar som förut.");
  }
  if (talk !== undefined && (!talk || typeof talk.onTalk !== "function")) {
    throw new Error("OpsAppShell: \"talk\" måste ha onTalk (funktion). Utan mottagare hade det man sade försvunnit tyst.");
  }
  if (talk) kontrolleraSkickarText(talk.skickarText, "OpsAppShell talk");
  /*
   * ⛔ 0.105.0: SVARA OCH FORTSÄTT I CHATTEN ÄR BORTA, OCH EN APP SOM FORTFARANDE SKICKAR DEM FÅR ETT FEL. CP 2026-10-14: "Kör chatten".
   * Dialogen med agenten står i chatten (Agent), inte i fältet, så Svara (`svaraText`) och "Fortsätt i chatten" (`onFortsatt`,
   * `fortsattEtikett`) hade gjort samma sak som Agent. En nyckel som tyst ignorerades hade varit en knapp som försvann utan förklaring.
   */
  if (talk) {
    const borta = /** @type {const} */ ([
      ["svaraText", "Svara är borta: dialogen med agenten står i chatten, och Agent tar dit det sagda (talk.onAgent)."],
      ["onFortsatt", "Meddelande heter talk.onMeddelande, och Fortsätt i chatten är Agent (talk.onAgent)."],
      ["fortsattEtikett", "Fortsätt i chatten är Agent (talk.onAgent), och Meddelande har ett fast ord."],
    ]).filter(([k]) => /** @type {any} */ (talk)[k] !== undefined);
    if (borta.length) throw new Error(`OpsAppShell: talk.${borta.map(([k]) => k).join(" och talk.")} finns inte sedan 0.105.0. ${borta.map(([, v]) => v).join(" ")}`);
  }
  // ⛔ (0.226.0, cllp/ops-framework#592) Samtalet prövas också vid uppstart: kroken får det bara för appens mål.
  if (talk) kontrolleraSamtalet(talk.samtalet, "OpsAppShell (talk.samtalet)");
  // ⛔ (cllp/lifehub.app#1445) Valen för Agent prövas vid uppstart av samma skäl som mottagarna: de ritas först när någon pratat klart.
  if (talk) kontrolleraAgenter(talk.agenter, talk.agentForval, "OpsAppShell (talk.agenter)");
  // ⛔ MOTTAGARNA PRÖVAS VID UPPSTART. Valen ritas först när någon pratat klart, och ett fel som syns först då är för sent.
  for (const k of /** @type {const} */ (["onMeddelande", "onPaminnelse", "onAgent", "onAnteckning", "tillText"])) {
    if (talk && talk[k] !== undefined && typeof talk[k] !== "function") {
      throw new Error(`OpsAppShell: talk.${k} ska vara en funktion, fick ${talk[k] === null ? "null" : typeof talk[k]}. Valet lämnar det sagda dit, och utan en funktion att anropa hade det inte gjort något.`);
    }
  }
  if (skapa) {
    const gammalInspelning = /** @type {{ spelaIn?: unknown, ideInspelare?: unknown }} */ (skapa);
    if (typeof gammalInspelning.spelaIn === "function" || gammalInspelning.ideInspelare !== undefined) {
      throw new Error("OpsAppShell: skapa.spelaIn är borta. Ett inspelningsmål registreras på modulen, platsen inspelning.mal. Ramverket hårdkodar inte Biblioteket.");
    }
  }
  // ⛔ (0.107.0, lifehub.app#253) Mottagaren gäller hela sidan, inte bara felgränsen: TALK:s diagnos och varje annan
  // `rapporteraFel` utan eget tredje argument når den. Se `registreraFelmottagare` i lib/felrapport.js.
  useEffect(() => (felmottagare ? registreraFelmottagare(felmottagare) : undefined), [felmottagare]);
  if (harFasta) {
    validateFasta(fasta, "OpsAppShell");
    // ⛔ cllp/lifehub.app#1743: ÖVERSIKTSLÄGET GÖMMER FLIKARNA. Med Hem som flik hade huvudet då varken haft fliken eller huset, alltså en sida utan
    // väg tillbaka. Översikten är den egna gruppens start, och dit leder Hem när den gruppen är aktiv.
    if (fasta.hem && grupper?.oversikt?.aktiv) {
      throw new Error("OpsAppShell: grupper.oversikt.aktiv tillsammans med fasta.hem. Översiktsläget gömmer flikarna, och Hem är en flik. Låt den egna gruppen vara aktiv, med fasta.hem.href till dess startsida.");
    }
    if (Array.isArray(nav) && nav.length > 0) {
      throw new Error(
        "OpsAppShell: både \"fasta\" och \"nav\" är skickade. De är två modeller för samma rad: med fasta är toppraden Idag, Kalender, Hub och appens övriga sidor är MODULER (\"moduler\"), som bor i Hub. Skicka moduler i stället för nav.",
      );
    }
    if (primaryAction) {
      throw new Error(
        "OpsAppShell: \"primaryAction\" tillsammans med \"fasta\". Med fasta äger skalet plusset i mitten av bottenraden och det öppnar samma skapa-meny som plusset i huvudet (\"skapa\"). Ta bort primaryAction.",
      );
    }
  } else {
    validateNav(nav, "OpsAppShell");
    if (moduler !== undefined) {
      throw new Error("OpsAppShell: \"moduler\" utan \"fasta\". Moduler visas i Hub, och Hub finns bara i den nya modellen. Skicka fasta, eller behåll nav.");
    }
  }
  const harHemflik = harFasta && Boolean(fasta.hem);
  const fastaPoster = harFasta ? byggFasta(fasta, moduler ?? [], sprak) : [];
  const navLista = harFasta ? fastaPoster : /** @type {import("../lib/nav.js").NavPost[]} */ (nav);
  // ⛔ Kastar hellre än att rendera en rad som tyst tappar destinationer:
  // vore taket på smal skärm högre skulle poster mellan talen ligga i raden på
  // smal skärm och ingenstans alls på bred.
  if (maxTopNavSmal !== undefined && maxTopNavSmal > maxTopNav) {
    throw new Error(
      `OpsAppShell: maxTopNavSmal (${maxTopNavSmal}) kan inte vara större än maxTopNav (${maxTopNav}). Den smala skärmen visar aldrig fler än den breda.`,
    );
  }
  // ⛔ SAMMA VALIDERING SOM DEN GAMLA `OpsMeny` HADE, FLYTTAD HIT (#164, andra
  // granskningen). Menyn är nu en av skalets egna ytor, så dess krav på
  // `onLoggaUt` och på att varje rad har `key`+`etikett` hör hemma här, inte
  // i en separat komponent en app kunde glömma att validera mot.
  if (meny) validateMeny(meny, "OpsAppShell");
  // Standardvärdet HÄRLEDS och står inte i signaturen. En app som säger
  // `maxTopNav={2}` har sagt allt som behövs, och ska inte behöva känna till
  // ett andra tal för att slippa ett undantag.
  // ⛔ MED `fasta` FINNS INGET TAK: tre poster, fyra med Hem, får alltid plats (Hub bär resten).
  const smaltTak = harFasta ? fastaPoster.length : (maxTopNavSmal ?? Math.min(3, maxTopNav));
  const apparHref = apparArk ? (apparArk.href ?? (harFasta ? fasta.hub.href : "")) : "";
  if (apparArk !== undefined) {
    if (!apparArk || typeof apparArk !== "object" || Array.isArray(apparArk)) {
      throw new Error("OpsAppShell: apparArk måste vara ett objekt { moduler, grupp, farAndra }, eller utelämnas. Utan farAndra syns Byt ordning för den som inte får ordna.");
    }
    if (typeof apparArk.farAndra !== "boolean") {
      throw new Error("OpsAppShell: apparArk.farAndra krävs som true eller false. Utan propen syns Byt ordning för den som inte får ordna, eller tvärtom.");
    }
    if (!Array.isArray(apparArk.moduler)) {
      throw new Error("OpsAppShell: apparArk.moduler krävs, appens registrerade moduler. Utan listan kan arket inte visa gruppens appar.");
    }
    if (apparArk.rutmeny !== undefined && typeof apparArk.rutmeny !== "boolean") {
      throw new Error("OpsAppShell: apparArk.rutmeny måste vara true eller false, eller utelämnas.");
    }
    if (apparArk.utanInstallningar !== undefined && !Array.isArray(apparArk.utanInstallningar)) {
      throw new Error("OpsAppShell: apparArk.utanInstallningar måste vara en lista med appars id, eller utelämnas. De apparna får inget Inställningar vid ett långtryck.");
    }
    if (apparArk.utanLankar !== undefined && !Array.isArray(apparArk.utanLankar)) {
      throw new Error("OpsAppShell: apparArk.utanLankar måste vara en lista med adresser, eller utelämnas. De ritas inte i bladet Verktyg, men står kvar i Anpassa.");
    }
    if (apparArk.onSparaHuvudmeny !== undefined && typeof apparArk.onSparaHuvudmeny !== "function") {
      throw new Error("OpsAppShell: apparArk.onSparaHuvudmeny måste vara en funktion (huvudmeny: string[]) => void | Promise<void>, eller utelämnas. Det är den som tar en app ur toppraden vid ett långtryck.");
    }
    if (typeof apparHref !== "string" || apparHref === "") {
      throw new Error("OpsAppShell: apparArk behöver en adress. Sätt href, eller skicka fasta så att hubbens adress används. Sista rutan öppnar Appar-sidan.");
    }
  }
  const [merOppen, setMerOppen] = useState(false);
  const [arkOppen, setArkOppen] = useState(false);
  // ⛔ #166: VILKEN RADS `undervy` SOM VISAS I STÄLLET FÖR ROTEN, ELLER `null`
  // (roten). En chevron-rad med `undervy` (t.ex. Aktivitet) byter INTE till en
  // egen Popover: den byter INNEHÅLLET i den här, redan öppna, popovern. Se
  // filhuvudets ärende och `MenySektioner`/`visaUndervy` i OpsMeny.jsx.
  //
  // ⛔ NYCKELN LAGRAS, ALDRIG RADEN (0.29.0, mätt i bolag-ops ompinning till
  // 0.28.0). Första versionen sparade hela `MenyRad`-objektet i state, alltså
  // även `undervy`-noden som den såg ut vid klicket. Appens efterföljande
  // renders skickade nya `undervy`-noder (en OpsSwitch bunden till appens
  // state), men panelen ritade den frysta kopian: knappen såg ut att inte
  // reagera förrän menyn stängdes och öppnades igen. Appen valde att ta bort
  // filtret hellre än att visa en knapp som ljuger. Nu lagras radens `key`,
  // och raden slås upp ur `meny.sektioner` VID VARJE RENDER, så undervyn är
  // alltid den appen just skickade in.
  const [aktivUndervyKey, setAktivUndervyKey] = useState(/** @type {string | null} */ (null));
  const aktivUndervy = aktivUndervyKey
    ? ((meny?.sektioner ?? []).flat().find((rad) => rad.key === aktivUndervyKey && rad.undervy) ?? null)
    : null;
  const menyYta = useRef(/** @type {HTMLDivElement | null} */ (null));
  const [menyHojd, setMenyHojd] = useState(/** @type {number | undefined} */ (undefined));
  const setAktivUndervy = (/** @type {import("./OpsMeny.jsx").MenyRad | null} */ rad) => {
    setMenyHojd(undervyansHojd(rad, menyYta.current));
    setAktivUndervyKey(rad ? rad.key : null);
  };
  // ⛔ MENYN STÄNGS: UNDERVYN NOLLSTÄLLS MED (#166). Annars visar nästa
  // öppning listan man råkade lämna i stället för menyns rot, se filhuvudets
  // "stängs menyn nollställs undervyn".
  const stangMenyn = (/** @type {boolean} */ nasta) => {
    // Profilmenyn ersätter Verktyg-bladet, aldrig ett andra blad ovanpå det.
    if (nasta && flytandeNavigering) {
      setArkOppen(false);
      setApparMeny(false);
      setSkapaMeny(false);
    }
    setMerOppen(nasta);
    if (!nasta) setAktivUndervyKey(null);
  };
  // ⛔ Samma "stäng innan appens onClick körs"-mekanik som gamla `OpsMeny` hade,
  // nu delad med `OpsBottomNav` via `kordarePafunktion`. Se dess filhuvud.
  const kor = kordarePafunktion(() => stangMenyn(false));

  // ══ ⛔ #168: PLUSSET. POPOVERN ÄR SKALETS, MODALEN ÄR SKALETS. ═══════════
  //
  // `skapaOppen` styr popovern under plusknappen (listan). `skapaForm` styr
  // den RIKTIGA modalen som öppnas när en rad väljs: `null` (stängd), eller
  // en liten BESKRIVNING av vad modalen ska visa (aldrig ett färdigrenderat
  // ReactNode i state, se `skapaTyp` nedan för skälet).
  const [skapaOppen, setSkapaOppen] = useState(false);
  const [skapaForm, setSkapaFormRaw] = useState(
    /** @type {{ kind: "handelse" | "grupp" | "meddelande" } | { kind: "arende", forifyllt?: TalkForifyllt, oppning?: number } | { kind: "redigeragrupp", groupId: string } | { kind: "modul", registrering: any, datum?: string | null, redigera?: string, forifyllt?: TalkForifyllt, oppning?: number } | null} */ (null),
  );
  // ⛔ VALD TYP PER REGISTRERING, INTE INUTI `skapaForm`. Ett värde sparat i
  // `skapaForm` vid öppningstillfället är fruset: `OpsSelect`s `onChange`
  // hade behövt skriva om ett redan monterat ReactNode i state, vilket inte
  // går. Typen läses i stället ur `skapaTyp` VARJE RENDERING, se nedan.
  const [skapaTyp, setSkapaTyp] = useState(/** @type {Record<string, string>} */ ({}));
  // ══ ⛔ SKAPA ÄR EN PANEL, INTE EN MODAL (0.31.0, CP 2026-09-29) ═══════════════════
  //
  // "Låt det vara paneler istället för modaler precis som i sessionstudio." Se `OpsSkapaPanel`. `skapaMal` är det valda
  // MÅLET (en grupp eller en app-sektions post) ur `OpsSkapaI`; `skapaVaxlare` öppnar väljaren igen från raden "Skapas i".
  const [skapaMal, setSkapaMal] = useState(/** @type {{ id: string, sektion: string } | null} */ (null));
  const [skapaVaxlare, setSkapaVaxlare] = useState(false);
  // ⛔ cllp/lifehub.app#1763: formuläret byter kalender genom `valjKalender`. Funktionen är densamma mellan ritningarna (den får stå i en effekts beroenden) och
  // läser väljarens rader ur refen: bara det personen själv kan välja går att välja den vägen.
  const skapaSektionerRef = useRef(/** @type {ReadonlyArray<any>} */ ([]));
  const valjKalender = useCallback((/** @type {string} */ id) => {
    const sektion = skapaSektionerRef.current.find((x) => x.poster.some((/** @type {any} */ k) => k.id === id))?.id;
    if (!sektion) return false;
    setSkapaMal((mal) => (mal?.id === id && mal.sektion === sektion ? mal : { id, sektion }));
    return true;
  }, []);
  // ⛔ 0.37.0 (#179 F3): "Kräv svar" och "Blockerar tillgänglighet" är AV från början, varje gång panelen öppnas.
  // ⛔ 0.47.0 (bolag-ops#538): "Kräv svar" är `null` tills någon RÖR brytaren. Så länge den är orörd följer den typen
  // (`HandelseSkapare.kravSvarFor`), så att en Sammankomst ber om svar utan att någon måste minnas det. Ett eget val
  // (eller värdet ur en händelse som ändras) vinner därefter över typen: en brytare som slog om bakom ryggen på den som
  // just stängt av den hade varit en brytare som ljuger.
  const [skapaKravSvar, setSkapaKravSvar] = useState(/** @type {boolean | null} */ (null));
  const [skapaBlockerar, setSkapaBlockerar] = useState(false);
  // ⛔ 0.127.0 (cllp/lifehub.app#383): tilläggens värden på platsen `handelse.skapa`, ett per tillägg (`modulId:id`). Skalet håller dem som det håller
  // "Kräv svar", och tolkar dem aldrig: `undefined` tills tillägget anropat `onVarde`, nollställda varje gång formuläret öppnas. Refen finns för att
  // `efterSkapa` anropas ur appens egen sparafunktion, som kan ha fångats i en tidigare rendering: den ska läsa värdet som gällde när man tryckte Spara.
  const [skapaTillagg, setSkapaTillagg] = useState(/** @type {Record<string, unknown>} */ ({}));
  const skapaTillaggRef = useRef(skapaTillagg);
  skapaTillaggRef.current = skapaTillagg;
  // ⛔ 0.40.0: REDIGERINGSLÄGET ÄR KLART först när skalets val är ifyllda ur händelsen (se `HandelseRedigeringsgrind`). Förr det ritas inget formulär
  // och inte raden "Kalender": en rad som visar gruppens förvalda kalender i en halv sekund och sedan byter är en rad som ljuger.
  const [redigeraKlar, setRedigeraKlar] = useState(false);
  const skapaAdress = skapa?.adress !== false;
  const skapaPushad = useRef(false);
  const skapaRullning = useRef(0);
  // Räknaren för förifyllda öppningar (TALK-fältet och, sedan 0.166.0, appens `forifyllt`): varje öppning är ett nytt formulär (`key`).
  const talkOppningar = useRef(0);
  /** @param {any} form @returns {string} */
  const skapaNyckel = (form) => (form.kind === "modul" ? String(form.registrering.id) : form.kind === "redigeragrupp" ? "redigera-grupp" : form.kind);
  /** Återskapar ett formulär ur adressens `?skapa=`, eller `null`. */
  const skapaUrAdress = () => {
    if (!skapaAdress || typeof window === "undefined" || !skapa) return null;
    const u = new URL(window.location.href);
    const v = u.searchParams.get("skapa");
    if (!v) return null;
    // ⛔ Redigera grupp bär gruppens id i adressen (`&grupp=`), annars går panelen inte att länka till eller ladda om.
    // ⛔ 0.37.0 (#206): "Ny händelse" bär dagen (`&datum=`) på samma sätt. Ett datum som inte finns i adressen (handskrivet,
    // eller trasigt) öppnar formuläret utan dag, och det rapporteras: panelen ska inte vägra öppna för en adress, men felet
    // ska inte heller försvinna tyst.
    const dag = u.searchParams.get("datum");
    const datum = dag && giltigtDatum(dag) ? dag : null;
    if (dag && !datum) rapporteraFel(new Error(`skapa: datum "${dag}" i adressen finns inte, formuläret öppnas utan dag.`), { yta: "OpsAppShell", steg: "läsa datum ur adressen" });
    return skapaFormFranNyckel(skapa, v, { groupId: u.searchParams.get("grupp"), nyHandelseEtikett, datum, redigera: u.searchParams.get("redigera") });
  };
  const skapaFormId = useId();
  /**
   * ⛔ `?skapa=meddelande` (0.63.0, #263): adressen öppnar ingen panel längre. Parametern tas bort ur posten (annars kom den
   * tillbaka vid nästa omladdning) och appen får leda till Meddelanden i läget "nytt", som raden i plusset.
   */
  const nyttMeddelandeUrAdress = () => {
    try {
      const u = new URL(window.location.href);
      u.searchParams.delete("skapa");
      window.history.replaceState(window.history.state, "", u);
    } catch {
      // En adress som inte går att skriva (en sandlåda) hindrar inte att Meddelanden öppnas.
    }
    /** @type {() => void} */ (skapa?.nyttMeddelande)();
  };
  /** @param {any} form */
  const oppnaSkapa = (form) => {
    // ⛔ TALK-raden öppnar inget formulär, den öppnar fältet. Samma väg från båda plusen.
    if (form?.kind === "talk") {
      talkStyr.direkt();
      return;
    }
    // ⛔ 0.63.0 (#263): "Nytt meddelande" öppnar ingen panel. Appen leder till Meddelanden i läget "nytt".
    if (form?.kind === "meddelande") {
      /** @type {() => void} */ (skapa?.nyttMeddelande)();
      return;
    }
    if (typeof window !== "undefined") skapaRullning.current = window.scrollY;
    setSkapaMal(null);
    setSkapaVaxlare(false);
    setSkapaKravSvar(null);
    setSkapaBlockerar(false);
    setSkapaTillagg({});
    setRedigeraKlar(false);
    setSkapaFormRaw(form);
    if (skapaAdress && typeof window !== "undefined") {
      try {
        const u = new URL(window.location.href);
        u.searchParams.set("skapa", skapaNyckel(form));
        if (form.kind === "redigeragrupp") u.searchParams.set("grupp", form.groupId);
        if (form.datum) u.searchParams.set("datum", form.datum);
        else u.searchParams.delete("datum");
        if (form.redigera) u.searchParams.set("redigera", form.redigera);
        else u.searchParams.delete("redigera");
        window.history.pushState(window.history.state, "", u);
        skapaPushad.current = true;
      } catch {
        // En adress som inte går att skriva (t.ex. en sandlåda) gör inte panelen sämre: den är ändå ett tillstånd.
      }
    }
  };
  /**
   * @param {boolean} [klar] Sant när formuläret är KLART (en grupp skapades): stäng utan att gå bakåt. `history.back()` är asynkron,
   *   och appen navigerar (pushState) direkt efter `onSkapad`. Ett sent back skulle då landa på panelens egen post (`?skapa=grupp`) och
   *   ångra appens navigering. Posten skrivs i stället om utan parametern.
   * @param {boolean} [aterstallRullning] Förval sant: Tillbaka återställer rullpositionen man kom från. Falskt när panelen stängs
   *   av att man navigerar till en ANNAN vy (0.38.0, #194): den vyn ska börja överst, inte där den förra stod.
   */
  const stangSkapa = (klar = false, aterstallRullning = true) => {
    setSkapaFormRaw(null);
    setSkapaMal(null);
    setSkapaVaxlare(false);
    if (skapaAdress && typeof window !== "undefined") {
      const u = new URL(window.location.href);
      if (u.searchParams.has("skapa")) {
        if (skapaPushad.current && klar !== true) {
          skapaPushad.current = false;
          window.history.back();
        } else {
          skapaPushad.current = false;
          u.searchParams.delete("skapa");
          u.searchParams.delete("grupp");
          u.searchParams.delete("datum");
          u.searchParams.delete("redigera");
          window.history.replaceState(window.history.state, "", u);
        }
      }
    }
    // Tillbaka återställer vyn man kom från, också rullpositionen.
    if (aterstallRullning && typeof window !== "undefined" && skapaRullning.current > 0) {
      const y = skapaRullning.current;
      requestAnimationFrame(() => window.scrollTo(0, y));
    }
  };
  // ══ ⛔ HÄNDELSEPANELEN: `?handelse=<id>`, SAMMA MEKANIK SOM SKAPA-PANELEN (0.40.0, #214) ═════════════════════════════════════
  //
  // CP 2026-10-01: "Vi behöver en händelsepanel. Så man navigerar dit från kalender och från idag. Händelsepanelen skall ha en tillbaka
  // knapp." Se `HandelsepanelKonfiguration`. Tre beslut, alla mätta mot hur skapa-panelen redan beter sig:
  //
  //   1. ADRESSEN BÄR ID:T (`?handelse=`), på sidan man står på, och `pushState` ger Tillbaka i webbläsaren ett steg att gå. Tillbaka-knappen
  //      går samma väg (`history.back()`) när skalet själv pushade posten, så knappen och webbläsarens bakåt är SAMMA gest. Kom man in
  //      på en adress (omladdning, en länk) finns inget steg att gå tillbaka till: då skrivs posten om utan parametern (`replaceState`)
  //      och man står kvar på sidan under.
  //   2. APPENS VY ÄR KVAR, DOLD. Det är därför kalenderns månad och valda dagar, Idags flik och filter finns kvar när man kommer
  //      tillbaka. Rullningen är fönstrets, och den sparas vid öppning och återställs vid Tillbaka (som skapa).
  //   3. WEBBLÄSARENS BAKÅT OCH FRAMÅT STYR PANELEN åt båda hållen (`popstate`): att gå bakåt stänger den, att gå framåt öppnar den igen.
  //      Skapa-panelen lyssnar bara på stängningen, eftersom den inte går att öppna utan ett val; här räcker adressen.
  // ⛔ 0.145.0 (#446): RADKÄLLORNA, kontrollerade en gång och delade med ytorna under skalet (`RadkallorKontext`). Samma plats som händelsepanelen: raderna frågar skalet.
  const radkallorKontrollerade = useMemo(() => validateRadkallor(radkallor, "OpsAppShell"), [radkallor]);
  const handelseAdress = handelsepanel?.adress !== false;
  const [handelseId, setHandelseId] = useState(() => /** @type {string | null} */ (handelseAdress && typeof window !== "undefined" ? handelseIdUrAdress(window.location.href) : null));
  const handelsePushad = useRef(false);
  const handelseRullning = useRef(0);
  // ⛔ Elementet som hade fokus när panelen öppnades (länken man tryckte på): Tillbaka ger fokus tillbaka dit, så att tangentbordet och skärmläsaren
  // fortsätter där de var i stället för från sidans topp.
  const handelseFokus = useRef(/** @type {HTMLElement | null} */ (null));
  /** @param {string} id */
  const oppnaHandelse = (id) => {
    if (typeof id !== "string" || id === "") throw new Error("useOppnaHandelse: id krävs, en sträng som inte är tom.");
    if (!handelsepanel) throw new Error("useOppnaHandelse: skalet saknar `handelsepanel`, så det finns ingen panel att öppna.");
    // Ett öppet skapa-formulär hör till vyn man lämnar: det stängs utan att röra historiken, som när man navigerar bort från det.
    if (skapaForm) setSkapaFormRaw(null);
    if (handelseId === null && typeof window !== "undefined") {
      handelseRullning.current = window.scrollY;
      handelseFokus.current = /** @type {HTMLElement | null} */ (document.activeElement);
    }
    const redanOppen = handelseId !== null;
    setHandelseId(id);
    if (handelseAdress && typeof window !== "undefined") {
      try {
        const till = medHandelse(window.location.href, id);
        // Byter man händelse medan panelen är öppen ersätts posten: två paneler i historiken hade krävt två Tillbaka för att nå sidan.
        if (redanOppen) window.history.replaceState(window.history.state, "", till);
        else {
          window.history.pushState(window.history.state, "", till);
          handelsePushad.current = true;
        }
      } catch {
        // En adress som inte går att skriva (t.ex. en sandlåda) gör inte panelen sämre: den är ändå ett tillstånd.
      }
    }
  };
  /**
   * @param {boolean} [klar] Sant när panelen stängs för att man LÄMNAR vyn (en länk i skalet, en ny `activeHref`): posten skrivs om utan
   *   parametern, ingen `history.back()` (appen pushar sin egen post direkt efter, och ett sent back skulle ångra den).
   * @param {boolean} [aterstallRullning] Förval sant: Tillbaka återställer rullpositionen man kom från. Falskt när man navigerar till en
   *   ANNAN vy: den ska börja överst.
   */
  const stangHandelse = (klar = false, aterstallRullning = true) => {
    setHandelseId(null);
    if (handelseAdress && typeof window !== "undefined") {
      const u = new URL(window.location.href);
      if (u.searchParams.has(HANDELSEPARAM)) {
        if (handelsePushad.current && klar !== true) {
          handelsePushad.current = false;
          window.history.back();
        } else {
          handelsePushad.current = false;
          window.history.replaceState(window.history.state, "", medHandelse(window.location.href, null));
        }
      }
    }
    if (aterstallRullning && typeof window !== "undefined" && handelseRullning.current > 0) {
      const y = handelseRullning.current;
      requestAnimationFrame(() => window.scrollTo(0, y));
    }
  };
  // Webbläsarens bakåt och framåt: adressen är sanningen, panelen följer den.
  useEffect(() => {
    if (!handelseAdress || typeof window === "undefined") return undefined;
    const lyssna = () => {
      const id = handelseIdUrAdress(window.location.href);
      if (id === null) handelsePushad.current = false;
      setHandelseId(id);
    };
    window.addEventListener("popstate", lyssna);
    return () => window.removeEventListener("popstate", lyssna);
  }, [handelseAdress]);
  // En ny panel börjar överst: appens vy var dold och dess rullning är inte panelens.
  useEffect(() => {
    if (handelseId !== null && typeof window !== "undefined" && window.scrollY > 0) window.scrollTo(0, 0);
    // Panelen stängdes: fokus tillbaka till det som hade det. Ett element som inte längre finns (vyn ritades om) eller som är dolt tar inte emot det.
    if (handelseId === null && handelseFokus.current) {
      const el = handelseFokus.current;
      handelseFokus.current = null;
      if (el.isConnected) el.focus({ preventScroll: true });
    }
  }, [handelseId]);

  // ══ ⛔ ATT NAVIGERA STÄNGER PANELEN (0.38.0, #194) ═════════════════════════════════════════════════════════════════════
  //
  // CP 2026-09-30: "Nytt ärende-panelen låser all annan navigering i appen. Samma sak med Ny händelse. Topnav (Idag/Kalender/Hub)
  // och övrigt går inte att använda medan panelen är uppe." Panelen är ingen dialog och ingenting är `inert`: länkarna gick att
  // klicka och appen navigerade. Men skalet höll `skapaForm` kvar, och appens vy ligger DOLD medan panelen visas, så adressen
  // bytte sida och skärmen stod still. Panelen hör till sidan man öppnade den på. Två vägar stänger den, och båda behövs:
  //   1. Ett klick på en länk skalet själv äger (flikarna, märket, menyns rader, hubbens moduler): `onActivate`. Det är den enda
  //      vägen när man klickar på sidan man redan står på, där `activeHref` inte ändras.
  //   2. Att appens `activeHref` byts medan panelen är öppen: täcker länkarna skalet inte hör (en ikon i `actions`, avataren)
  //      och webbläsarens egen navigering.
  // Stängningen är `stangSkapa(true, false)`: posten i adressen skrivs om UTAN `skapa` (ingen `history.back()`, appen pushar sin
  // egen post direkt efter) och rullpositionen återställs inte, eftersom den nya vyn ska börja överst.
  const foregaendeAktivHref = useRef(activeHref);
  useEffect(() => {
    if (foregaendeAktivHref.current === activeHref) return;
    foregaendeAktivHref.current = activeHref;
    if (skapaForm) stangSkapa(true, false);
    // ⛔ 0.40.0 (#214): händelsepanelen hör också till sidan man öppnade den på.
    if (handelseId !== null) stangHandelse(true, false);
    // `skapaForm` läses vid själva bytet; det är bytet av `activeHref` som är utlösaren, inte formuläret.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeHref]);

  // Adressen öppnar panelen vid inläsning, och webbläsarens Tillbaka stänger den.
  useEffect(() => {
    const fran = skapaUrAdress();
    if (fran?.kind === "meddelande") nyttMeddelandeUrAdress();
    else if (fran) setSkapaFormRaw(/** @type {any} */ (fran));
    if (typeof window === "undefined") return undefined;
    const lyssna = () => {
      const finns = new URL(window.location.href).searchParams.has("skapa");
      if (!finns) {
        skapaPushad.current = false;
        setSkapaFormRaw(null);
        setSkapaMal(null);
        setSkapaVaxlare(false);
      }
    };
    window.addEventListener("popstate", lyssna);
    return () => window.removeEventListener("popstate", lyssna);
    // Bara vid montering: adressen är en ingång, inte något som ska skriva över ett pågående val.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // ⛔ 0.34.1: EN POST SOM KOMMER SENT. Appen skickar in t.ex. `skapa.meddelande` först när samtalskällan finns (efter inloggning och
  // gruppval), alltså efter monteringen. Effekten ovan hann då inte se den och `?skapa=` ignorerades för alltid. Här härleds en sträng
  // av vilka nycklar som finns; när den ändras öppnas panelen om adressen bär en `?skapa=` ingen panel är öppen för. Öppnar bara om
  // inget formulär redan är öppet, och en stängd panel tar bort parametern ur adressen, så den kommer inte tillbaka. Ingen polling.
  const skapaNycklar = skapa
    ? [skapa.handelse ? "handelse" : "", skapa.arende ? "arende" : "", skapa.grupp ? "grupp" : "", typeof skapa.nyttMeddelande === "function" ? "meddelande" : "", typeof skapa.redigeraGrupp === "function" ? "redigera-grupp" : "", ...(skapa.registreringar ?? []).map((/** @type {any} */ r) => r.id)].join("|")
    : "";
  useEffect(() => {
    const fran = skapaUrAdress();
    if (fran?.kind === "meddelande") return void nyttMeddelandeUrAdress();
    if (fran) setSkapaFormRaw((/** @type {any} */ nu) => nu ?? fran);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skapaNycklar]);

  /** @type {(nyckel: string, extra?: { groupId?: string, datum?: string, id?: string, forifyllt?: AppForifyllt, typ?: string }) => void} */
  const oppnaFranApp = (nyckel, extra) => {
    const appForifyllt = extra?.forifyllt;
    if (appForifyllt !== undefined && appForifyllt !== null) {
      // ⛔ 0.166.0 (cllp/lifehub.app#552): STARTVÄRDEN GÄLLER BARA EN NY HÄNDELSE. Förut släpptes `forifyllt` tyst, och projektets
      // "Ny händelse" öppnade ett tomt formulär. Ett värde som inte kan nå formuläret är ett fel i appen.
      // 0.166.1: "arende" tar också emot startvärden, som från TALK-fältet. 0.166.0 kastade, och appens "Nytt ärende" ur en händelse föll.
      if (nyckel !== "handelse" && nyckel !== "arende") throw new Error(`useOppnaSkapa: forifyllt gäller bara "handelse" och "arende", inte "${nyckel}".`);
      if (extra?.id !== undefined && extra?.id !== null) throw new Error("useOppnaSkapa: forifyllt och id hör inte ihop. En ändring bär händelsens egna värden.");
      if (typeof appForifyllt !== "object" || Array.isArray(appForifyllt)) throw new Error("useOppnaSkapa: forifyllt ska vara ett objekt { rubrik?, beskrivning?, taggar? }.");
      if (appForifyllt.taggar !== undefined && (!Array.isArray(appForifyllt.taggar) || appForifyllt.taggar.some((t) => typeof t !== "string"))) throw new Error("useOppnaSkapa: forifyllt.taggar ska vara en lista med texter.");
      if (nyckel === "arende" && typeof skapa?.arende !== "function") throw new Error("useOppnaSkapa: forifyllt kräver att skapa.arende är en funktion ({ formId, onKlar, forifyllt }), inte en färdig nod som inte kan ta emot startvärden.");
      if (nyckel === "handelse" && !handelseSkapareFinns(skapa)) throw new Error("useOppnaSkapa: forifyllt kräver att skapa.handelse är ett formulär ({ form }), inte en färdig nod som inte kan ta emot startvärden.");
    }
    const redigeraId = extra?.id;
    if (redigeraId !== undefined && redigeraId !== null) {
      // ⛔ KASTAR HELLRE ÄN ÖPPNAR ETT TOMT "NY" (0.40.0). Ett id som inte är en text, eller till något annat än händelsen, är ett fel i appen.
      if (nyckel !== "handelse") throw new Error(`useOppnaSkapa: id gäller bara "handelse", inte "${nyckel}".`);
      if (typeof redigeraId !== "string" || redigeraId === "") throw new Error("useOppnaSkapa: id måste vara händelsens id (eller postens, `post~<id>`), en text som inte är tom.");
      if (extra?.datum !== undefined) throw new Error("useOppnaSkapa: id och datum hör inte ihop. Datumet gäller en ny händelse, och en ändring bär sitt eget.");
    }
    const datum = extra?.datum;
    if (datum !== undefined && datum !== null) {
      // ⛔ KASTAR I STÄLLET FÖR ATT TYST ÖPPNA UTAN DAG. Ett datum från appen är ett programvärde, och ett som inte finns är
      // ett fel i appen, inte något användaren kan rätta.
      if (nyckel !== "handelse") throw new Error(`useOppnaSkapa: datum gäller bara "handelse", inte "${nyckel}".`);
      if (typeof datum !== "string" || !giltigtDatum(datum)) throw new Error(`useOppnaSkapa: datum "${String(datum)}" finns inte. Formen är YYYY-MM-DD.`);
      if (!handelseSkapareFinns(skapa)) throw new Error("useOppnaSkapa: datum kräver att skapa.handelse är ett formulär ({ form }), inte en färdig nod som inte kan ta emot dagen.");
    }
    // ⛔ 0.170.0 (cllp/lifehub.app#537): APPEN KAN FÖRVÄLJA TYPEN, till exempel Sammankomst när Ny händelse öppnas från kalendern.
    // Bara ett förval: personen byter i Typ som vanligt. En typ som inte finns i katalogen ger katalogens första, som utan förval.
    const begardTyp = extra?.typ;
    if (begardTyp !== undefined && begardTyp !== null) {
      if (nyckel !== "handelse") throw new Error(`useOppnaSkapa: typ gäller bara "handelse", inte "${nyckel}".`);
      if (typeof begardTyp !== "string" || begardTyp === "") throw new Error("useOppnaSkapa: typ ska vara typens id, en text som inte är tom.");
      if (redigeraId !== undefined && redigeraId !== null) throw new Error("useOppnaSkapa: typ och id hör inte ihop. En ändring bär händelsens egen typ.");
    }
    const form = skapaFormFranNyckel(skapa, nyckel, { groupId: extra?.groupId, nyHandelseEtikett, datum: datum ?? null, redigera: redigeraId ?? null });
    if (!form && redigeraId) throw new Error("useOppnaSkapa: att ändra en händelse kräver `skapa.handelse` som ett formulär med `redigera` (en hook som läser händelsen). Utan den finns inget redigeringsläge.");
    if (!form) throw new Error(`useOppnaSkapa: skalets \`skapa\` har ingen post för "${nyckel}"${nyckel === "redigera-grupp" ? " med groupId" : ""}.`);
    if (typeof begardTyp === "string" && begardTyp !== "") setSkapaTyp((x) => ({ ...x, handelse: begardTyp }));
    if (appForifyllt) {
      // Samma räknare som TALK-fältet: en ny förifyllning är ett nytt formulär (`key`), också när panelen redan var öppen.
      talkOppningar.current += 1;
      oppnaSkapa({
        ...form,
        forifyllt: {
          rubrik: typeof appForifyllt.rubrik === "string" ? appForifyllt.rubrik : "",
          beskrivning: typeof appForifyllt.beskrivning === "string" ? appForifyllt.beskrivning : "",
          ...(appForifyllt.taggar ? { taggar: [...appForifyllt.taggar] } : {}),
        },
        oppning: talkOppningar.current,
      });
      return;
    }
    oppnaSkapa(form);
  };

  // ⛔ 0.63.0 (#263): `skapa.meddelande` ÄR BORTTAGEN, OCH SKALET KASTAR I STÄLLET FÖR ATT TYST HOPPA ÖVER RADEN. En app som pinnar om
  // utan att byta till `skapa.nyttMeddelande` hade annars förlorat raden "Nytt meddelande" utan att någon märkte det (regel 5).
  if (skapa && "meddelande" in skapa && /** @type {any} */ (skapa).meddelande !== undefined) {
    throw new Error(
      'OpsAppShell: skapa.meddelande är borttagen i 0.63.0 (#263). "Nytt meddelande" öppnar ingen panel längre: skicka skapa.nyttMeddelande, en funktion som leder till Meddelanden och öppnar "Nytt meddelande" där (OpsMeddelanden nytt).',
    );
  }
  const skapaLaget = skapa ? skapalaget({ lage: skapa.lage ?? null, registreringar: skapa.registreringar ?? [] }) : null;
  const skapaModulerRedo = skapaLaget?.tillstand === "redo";
  if (skapa?.aktivGrupp && skapa.aktivGrupp.id !== (skapa.lage ?? null)) {
    throw new Error(
      `OpsAppShell: skapa.aktivGrupp är "${String(skapa.aktivGrupp.id)}" men skapa.lage är "${String(skapa.lage ?? null)}". Plusset skapar i lage och ritar tillägg ur aktivGrupp, och två olika svar på vilken grupp det gäller ger rader från en grupp i en annans plus.`,
    );
  }
  // ⛔ PLATSEN `handelse.atgard` (0.60.0, #251, beslut 0003): bara moduler som är påslagna i gruppen, och en avslagen moduls komponent anropas inte.
  const handelseAtgarder = skapa?.moduler ? tillaggFor({ moduler: skapa.moduler, grupp: skapa.aktivGrupp, plats: "handelse.atgard" }) : [];
  // ⛔ PLATSEN `skapa.rad` (0.155.0, cllp/lifehub.app#491): modulernas egna rader i plusmenyn och i långtrycket, med SAMMA grind som `handelse.atgard` (gruppens påslagna moduler). Ramverket har inga fasta rader för en enskild modul.
  const skapaRader = skapa?.moduler ? tillaggFor({ moduler: skapa.moduler, grupp: skapa.aktivGrupp, plats: "skapa.rad" }) : [];
  const inspelningsMal = malForInspelning({ appMal: talk?.mal, moduler: skapa?.moduler, grupp: skapa?.aktivGrupp, sprak: skapa?.sprak ?? sprak });
  // ⛔ TVÅ SORTERS MÅL, TVÅ VÄGAR IN (0.99.0). CP 2026-10-13 kväll: "Ja vi kör på bara text för att få en bra användarupplevelse."
  // `malForInspelning` ger båda sorterna i en lista, och det är den som var felet i hur skalet använde den: mikrofonen (huvudets
  // knapp, långtrycket på plus, raden TALK, prata in) erbjöd modulernas mål bredvid appens, så en röst som ställde en fråga till
  // agenten kunde hamna i Biblioteket med ett knapptryck fel. Appens mål (`spara` saknas) är det mikrofonen erbjuder. Modulens mål
  // (`spara` är en funktion) nås bara genom modulens egen rad, Röstinspelning i Ny-menyn (`useOppnaInspelning`), som öppnar fältet
  // låst till målet och utan val. Listan och dess kontrakt är oförändrade: det är skalet som delar den.
  const appInspelningsMal = inspelningsMal.filter((m) => typeof m.spara !== "function");
  const harRamverksrader = Boolean(talk) || inspelningsMal.length > 0 || Boolean(skapa?.handelse) || handelseAtgarder.length > 0 || skapaRader.length > 0 || skapaAppRader.length > 0 || Boolean(skapa?.arende) || typeof skapa?.grupp === "function" || typeof skapa?.nyttMeddelande === "function";
  // ⛔ TOMHET ÄR ETT SVAR: INGET PLUS ALLS NÄR DET INTE FINNS NÅGOT ATT VISA.
  // En knapp som öppnar en tom popover är sämre än ingen knapp, den lär den
  // som trycker att plusset i den här appen inte gör något.
  const visaSkapaKnapp = (Boolean(skapa) || Boolean(talk)) && (harRamverksrader || skapaModulerRedo);
  // ⛔ EN VÄG ATT SKAPA EN GRUPP (0.32.0, #180): finns `skapa.grupp` öppnar "Skapa grupp" i panelen och plusset SAMMA
  // formulär, och appens `grupper.onSkapa` används inte. Utan `skapa.grupp` är `grupper.onSkapa` som förut.
  const grupperOnRedigera = typeof skapa?.redigeraGrupp === "function" ? (/** @type {string} */ id) => oppnaSkapa({ kind: "redigeragrupp", groupId: id }) : grupper?.onRedigera;
  const grupperOnSkapa = typeof skapa?.grupp === "function" ? () => oppnaSkapa({ kind: "grupp" }) : grupper?.onSkapa;

  // ⛔ ETT FORMULÄR MED TYP (0.30.0), INTE ETT FÄRDIGT NOD: se `HandelseSkapare`.
  // En React-nod har `$$typeof`; ett `{ form }` har det inte. Skiljer man inte
  // dem åt renderas objektet som barn och React kastar ett kryptiskt fel.
  const handelseSkapare = /** @type {import("react").ComponentProps<any> | null} */ (
    skapa?.handelse && typeof skapa.handelse === "object" && !isValidElement(skapa.handelse) && typeof (/** @type {any} */ (skapa.handelse)).form === "function"
      ? skapa.handelse
      : null
  );

  // ⛔ MÅLET ÄR ALLTID DEN AKTIVA GRUPPEN (0.35.0, #190). CP 2026-09-30: "Ta bort det", om läget "Alla mina grupper". Allt som
  // skapas hamnar i den aktiva gruppen, utan gruppväljare, och väljaren "Skapa i" visar bara appens EGNA mål (`skapaISektioner`,
  // t.ex. "Mina kalendrar"). Den öppnas bara från raden "Skapas i" och bara för en moduls formulär, eftersom bara det tar emot `mal`.
  const skapaGrupperLista = grupper?.lista ?? [];
  const skapaEffektivGrupp = skapaLaget?.grupp ?? null;
  // ══ ⛔ 0.37.0 (#179 F2, F3): "SKAPA I" FÖR EN HÄNDELSE ÄR KALENDRARNA ════════════════════════════════════════════
  //
  // CP 2026-09-30: "man skall kunna välja att skapa en händelse i olika kalendrar". Med `skapa.handelse.kalendrar` är väljarens
  // sektioner den aktiva gruppens kalendrar och "Mina kalendrar", ur `kalenderval` (samma lista som kalenderns filter), och målet
  // från början är gruppens förvalda. Raden överst i formuläret heter då "Kalender".
  const handelseMedKalendrar = skapaForm?.kind === "modul" && skapaForm.registrering?.id === "handelse" && handelseSkapareFinns(skapa) && Boolean(/** @type {any} */ (skapa)?.handelse?.kalendrar);
  // ⛔ (0.123.0) EN POST I REDIGERINGSLÄGE: id:t är `post~<id>`. Prefixet tolkas på ETT ställe (`postIdUrHandelseId`), inte med en egen jämförelse här.
  const redigeraId = skapaForm?.kind === "modul" ? skapaForm.redigera : undefined;
  const redigerarPost = redigeraId !== undefined && postIdUrHandelseId(redigeraId) !== null;
  const skapaKalenderval = handelseMedKalendrar
    ? kalenderval({ gruppens: /** @type {any} */ (skapa)?.handelse?.kalendrar?.gruppens ?? [], mina: /** @type {any} */ (skapa)?.handelse?.kalendrar?.mina ?? [], sprak: skapa?.sprak ?? sprak })
    : [];
  const skapaSektioner = handelseMedKalendrar
    ? (() => {
        const g = skapaGrupperLista.find((x) => x.id === skapaEffektivGrupp);
        const ikon = (/** @type {string} */ id) => {
          // ⛔ En ikon som den här versionen inte känner ritas med reserven (`kalenderIkonKomponent`, granskningen av PR 464).
          if (!id) return undefined;
          const I = kalenderIkonKomponent(id);
          return <I size={18} />;
        };
        return /** @type {Array<any>} */ ([
          // ⛔ GRUPPEN SJÄLV SOM RAD NÄR DEN SAKNAR KALENDER OCH PERSONEN HAR EGNA (0.120.0, cllp/lifehub.app#367). Utan den raden gick det
          // inte att välja tillbaka till gruppen efter att ha valt en egen kalender. Med en riktig gruppkalender behövs den inte, och
          // utan egna kalendrar finns inget att välja mellan, så raden är text (en växlare utan val är en död knapp).
          { id: "gruppkalendrar", rubrik: g ? ordet(TEXT_SKAL, "namnKalendrar", skapa?.sprak ?? sprak).replace("{namn}", text(g.namn, skapa?.sprak ?? sprak)) : ordet(TEXT_SKAL, "gruppensKalendrar", skapa?.sprak ?? sprak), poster: (() => {
            const riktiga = skapaKalenderval.filter((k) => k.grupp).map((k) => ({ id: k.id, namn: k.namn, ikon: ikon(k.ikon) }));
            const harEgna = !skapaForm?.redigera && skapaKalenderval.some((k) => !k.grupp);
            return riktiga.length === 0 && harEgna && g ? [{ id: GRUPPEN_SOM_MAL, namn: text(g.namn, skapa?.sprak ?? sprak), ikon: undefined }] : riktiga;
          })() },
          // ⛔ (0.123.0, cllp/lifehub.app#371) MOTSATSEN FÖR EN POST: den som ändrar en post i en egen kalender ser bara mina kalendrar. Att byta till en
          // gruppens kalender gör posten till en händelse som gruppen ser, och det är "Flytta till kalender" i panelen, med en bekräftelse. Väljaren erbjuder det inte.
          // ⛔ I REDIGERINGSLÄGE FINNS INGA "MINA KALENDRAR" FÖR EN HÄNDELSE (0.40.0). Att flytta en händelse till en egen kalender gör den till en post utan typ och utan
          // svar, alltså en annan sorts rad i en annan samling: det är att skapa en ny och ta bort den gamla, inte att ändra den. Väljaren erbjuder det inte.
          { id: "minaKalendrar", rubrik: ordet(TEXT_SKAL, "minaKalendrar", skapa?.sprak ?? sprak), poster: skapaKalenderval.filter((k) => !k.grupp).map((k) => ({ id: k.id, namn: k.namn, ikon: ikon(k.ikon) })) },
        ]).filter((x) => !(skapaForm?.redigera && x.id === (redigerarPost ? "gruppkalendrar" : "minaKalendrar")));
      })()
    : (skapa?.skapaISektioner ?? []);
  skapaSektionerRef.current = handelseMedKalendrar ? skapaSektioner : [];
  // ⛔ MÅLET FRÅN BÖRJAN ÄR GRUPPENS FÖRVALDA KALENDER, ALDRIG EN AV MINA (0.120.0, cllp/lifehub.app#367). Här stod "annars min
  // förvalda", och den grenen träffade nästan alltid: min förvalda är HÄRLEDD till den första egna kalendern även om personen aldrig valt
  // någon (`forvaldKalender`). CP:s händelse hamnade i Barnveckor, blev en post i stället för en händelse, och gick inte att öppna.
  // En händelse ligger i gruppen och aldrig i någons egen kalender av sig själv: en egen kalender väljs bara med ett aktivt val.
  // Inget mål alls när gruppen saknar kalender (efter 0.120.0 bara om en admin arkiverat allt): då hamnar händelsen i gruppen, och raden säger gruppens namn.
  const skapaStandardMal = (() => {
    if (!handelseMedKalendrar) return null;
    const k = skapaKalenderval.find((x) => x.grupp && x.forvald) || null;
    return k ? { id: k.id, sektion: "gruppkalendrar" } : null;
  })();
  const skapaEffektivtMal = skapaMal ?? skapaStandardMal;
  const skapaKalender = handelseMedKalendrar && skapaEffektivtMal && skapaEffektivtMal.id !== GRUPPEN_SOM_MAL ? { id: skapaEffektivtMal.id, slag: /** @type {"grupp" | "mina"} */ (skapaEffektivtMal.sektion === "minaKalendrar" ? "mina" : "grupp") } : null;
  const skapaHarVaxlare = skapaForm?.kind === "modul" && skapaSektioner.some((x) => x.poster.length > 0);
  const skapaPanelSyns = Boolean(skapaForm);
  // ⛔ 0.40.0 (#214): ett öppet skapa-formulär vinner. Händelsepanelen visas bara när inget formulär är uppe, och saknas `handelsepanel`
  // ritas ingenting för ett id i adressen: appens vy står kvar synlig, hellre än en tom sida.
  const handelsePanelSyns = Boolean(handelseId !== null && handelsepanel) && !skapaPanelSyns;
  const skapaMalNamn = (() => {
    const sprakSkapa = skapa?.sprak ?? sprak;
    if (skapaEffektivtMal) {
      return skapaSektioner.find((/** @type {any} */ x) => x.id === skapaEffektivtMal.sektion)?.poster.find((/** @type {any} */ x) => x.id === skapaEffektivtMal.id)?.namn ?? null;
    }
    // ⛔ GRUPPEN ÄR KALENDERN (0.84.0, #309) VAR BESLUTET OCH ÄR ERSATT AV STANDARDKALENDERN (0.120.0, #367): varje grupp har nu en. Läget
    // nedan, utan kalendermål, uppstår bara när en admin arkiverat allt. Utan kalendermål skickas inget `kalender`, och händelsen hamnar i gruppen, så
    // raden säger gruppens namn. Här stod "Ingen kalender ännu", samma falska sak som 0.78.2 tog bort ur `OpsCalendar` och
    // `OpsKalendrar`. Ett fall utan grupp finns inte: en moduls formulär öppnas bara när `skapalaget` är "redo", och det
    // kräver en grupp. Tomhet är fortfarande ett svar (punkt 5), den beskrivs bara sant.
    const g = skapaGrupperLista.find((x) => x.id === skapaEffektivGrupp);
    return g ? text(g.namn, sprakSkapa) : null;
  })();

  /** Ordet före målet på raden. Utan kalendrar appens eget, annars panelens förval. */
  const skapaRadEtikett = handelseMedKalendrar ? ordet(TEXT_SKAL, "kalender", skapa?.sprak ?? sprak) : skapa?.skapasIEtikett;
  /** @type {string} */
  let skapaModalTitel = "";
  /** Sant när formuläret placerar raden Kalender och Typ självt (`egetFalt`): panelen ritar då ingen rad överst. */
  let skapaRadIFormularet = false;
  /** @type {import("react").ReactNode} */
  let skapaModalInnehall = null;
  /** Får det som ritas i panelen `formId`? Bara då är panelens Spara en knapp med något att skicka, annars är den död. */
  let skapaHarFormKonsument = false;
  if (skapaForm?.kind === "handelse") {
    skapaModalTitel = nyHandelseEtikett;
    skapaModalInnehall = /** @type {import("react").ReactNode} */ (skapa?.handelse);
  } else if (skapaForm?.kind === "arende") {
    skapaModalTitel = nyttArendeEtikett;
    // ⛔ 0.31.1: `arende` FÅR VARA EN FUNKTION `({ formId, mal }) => nod`, så appen kan ge sitt `<form id={formId}>` och använda
    // panelens gemensamma Spara (`sparaEtikett`). En färdig nod fungerar som förut. En nod har ingen `formId` att ta emot, och
    // därför ritas Spara inte för den (se `skapaHarFormKonsument`): en knapp som pekar på ett id ingen känner är en död knapp.
    // ⛔ 0.103.0: EN NY FÖRIFYLLNING ÄR ETT NYTT FORMULÄR (`key`). Appens formulär läser `forifyllt` i sina `useState`-förvärden,
    // och stod "Nytt ärende" redan öppet när ikonen trycktes hade samma formulär annars behållit sina gamla fält.
    const arendeForm = /** @type {{ forifyllt?: TalkForifyllt, oppning?: number }} */ (skapaForm);
    skapaModalInnehall = typeof skapa?.arende === "function" ? <ArendeRitare key={arendeForm.oppning ? `talk-${arendeForm.oppning}` : undefined} rita={skapa.arende} formId={skapaFormId} mal={skapaMal} onKlar={() => stangSkapa(true)} forifyllt={arendeForm.forifyllt ?? null} /> : skapa?.arende;
    skapaHarFormKonsument = typeof skapa?.arende === "function";
  } else if (skapaForm?.kind === "grupp" && typeof skapa?.grupp === "function") {
    skapaModalTitel = nyGruppEtikett;
    skapaModalInnehall = <GruppRitare rita={skapa.grupp} formId={skapaFormId} onKlar={() => stangSkapa(true)} />;
    skapaHarFormKonsument = true;
  } else if (skapaForm?.kind === "redigeragrupp" && typeof skapa?.redigeraGrupp === "function") {
    skapaModalTitel = redigeraGruppEtikett;
    skapaModalInnehall = <GruppRitare rita={(a) => /** @type {NonNullable<typeof skapa.redigeraGrupp>} */ (skapa.redigeraGrupp)({ ...a, groupId: /** @type {any} */ (skapaForm).groupId })} formId={skapaFormId} onKlar={() => stangSkapa(true)} />;
    skapaHarFormKonsument = true;
  } else if (skapaForm?.kind === "modul") {
    const r = skapaForm.registrering;
    const typer = typerAttValja(r.katalog, skapa?.kataloger ?? []);
    const skapaSprak = skapa?.sprak ?? sprak;
    // ⛔ 0.37.0: EN POST I EN AV MINA KALENDRAR HAR INGEN TYP (`KALENDERPOSTFALT`), så typvalet ritas inte och `typ` är `null`.
    const egenPost = skapaKalender?.slag === "mina";
    const begard = skapaTyp[r.id];
    // ⛔ 0.170.0 (#537): ett förval som inte finns bland typerna ger den första, så att Typ aldrig står tom vid ett nytt formulär.
    const vald = egenPost ? null : (begard !== undefined && (skapaForm.redigera || typer.some((k) => k.id === begard)) ? begard : typer[0]?.id ?? null);
    const kravSvarFor = r.id === "handelse" ? /** @type {any} */ (skapa?.handelse)?.kravSvarFor : undefined;
    const kravSvarPa = skapaKravSvar ?? (typeof kravSvarFor === "function" && vald !== null && kravSvarFor(vald) === true);
    const Form = /** @type {any} */ (r.form);
    // ⛔ PLATSEN `handelse.skapa` (0.127.0, cllp/lifehub.app#383, beslut 0003): bara vid SKAPANDE, bara i en gruppkalender (som "Kräv svar"), och bara
    // moduler som är påslagna i gruppen. Formuläret får `tillagg` bara när minst ett tillägg ritas: en app utan tillägg får exakt de props den
    // fick före 0.127.0.
    const tillaggLista = r.id === "handelse" && !skapaForm.redigera && skapaKalender?.slag === "grupp" && skapa?.moduler
      ? tillaggFor({ moduler: skapa.moduler, grupp: skapa.aktivGrupp, plats: "handelse.skapa" })
      : [];
    const tillaggProp = tillaggLista.length > 0 ? skapaTillaggProp(tillaggLista, skapaTillagg, skapaTillaggRef, skapa?.aktivGrupp) : undefined;
    skapaHarFormKonsument = true;
    // ⛔ cllp/lifehub.app#1712: RUBRIKEN FÖR EN NY HÄNDELSE LÄSES VID VARJE RENDERING. `r.namn` är fruset när formuläret öppnades, och ett
    // `?skapa=handelse` i adressen öppnas innan profilens språk hunnit läsas: rubriken stod då kvar på "Ny händelse" i en engelsk app.
    skapaModalTitel = skapaForm.redigera ? redigeraHandelseEtikett : r.id === "handelse" && skapa?.handelse ? nyHandelseEtikett : text(r.namn, skapaSprak);
    // ⛔ 0.103.0: EN NY HÄNDELSE HAR ALLTID EN DAG. CP 2026-10-14: "default datum är idag (det skall alltid ställas in om det inte
    // finns nåt datum)". Förut fick formuläret `datum: null` när panelen öppnades utan dag (plusset, TALK-fältets ikon, långtrycket
    // på Kalender), och då var dagen tom tills personen valde. Dagen är idag i `STANDARD_TIDSZON`, samma "idag" som kalendern ramar
    // in (`idagI`, se `OpsCalendar`), och den skrivs inte i adressen: en omladdning i morgon ska ge morgondagen, inte gårdagen.
    // I redigeringsläge är den `null` som förut: där bär händelsen sin egen dag.
    const kalenderProps = r.id === "handelse" ? { datum: skapaForm.datum ?? (skapaForm.redigera ? null : idagI()), ...(skapaForm.redigera ? { redigera: skapaForm.redigera } : { forifyllt: skapaForm.forifyllt ?? null }), kalender: skapaKalender, kravSvar: skapaKalender?.slag === "grupp" && kravSvarPa, blockerar: skapaKalender?.slag === "mina" && skapaBlockerar } : {};
    const typFalt = r.katalog !== null && !egenPost ? (
      <OpsField label={skapaTypEtikett}>
        <OpsSelect
          ariaLabel={`${skapaTypEtikett}, ${skapaModalTitel}`}
          value={vald ?? ""}
          onChange={(/** @type {string} */ v) => setSkapaTyp((s) => ({ ...s, [r.id]: v }))}
          options={typer.map((k) => ({ value: k.id, label: text(/** @type {any} */ (k).namn, skapaSprak) || k.id }))}
        />
      </OpsField>
    ) : null;
    // ⛔ cllp/lifehub.app#1763: Rubrik är appens fält. För att ett eget fält ska stå efter Rubrik och före Kalender och Typ får formuläret de två raderna och placerar dem.
    skapaRadIFormularet = r.id === "handelse" && /** @type {any} */ (skapa?.handelse)?.egetFalt === true;
    const radNamn = skapaRadIFormularet && !(skapaForm.redigera && !redigeraKlar) ? skapaMalNamn : null;
    const kalenderOchTyp = skapaRadIFormularet ? (
      <DoljNarKlar>
        <div data-kalender-och-typ="" className="flex flex-col gap-3">
          {radNamn ? <SkapasIRad etikett={skapaRadEtikett} namn={radNamn} onByt={skapaHarVaxlare ? () => setSkapaVaxlare(true) : undefined} /> : null}
          {typFalt}
        </div>
      </DoljNarKlar>
    ) : null;
    // ⛔ cllp/lifehub.app#1856: samma två brytare, på ETT ställe. Formuläret kan få dem att placera, annars står de efter fälten.
    const egnaBrytare = r.id === "handelse" && /** @type {any} */ (skapa?.handelse)?.egnaBrytare === true;
    const kravSvarRad = skapaKalender?.slag === "grupp" ? (
      <div data-krav-svar="">
        <OpsSwitch label={ordet(TEXT_SKAL, "kravSvar", sprak)} hint={ordet(TEXT_SKAL, "kravSvarHint", sprak)} checked={kravSvarPa} onChange={setSkapaKravSvar} />
      </div>
    ) : null;
    const blockerarRad = skapaKalender?.slag === "mina" ? (
      <div data-blockerar="">
        <OpsSwitch label={ordet(TEXT_SKAL, "blockerar", sprak)} hint={ordet(TEXT_SKAL, "blockerarHint", sprak)} checked={skapaBlockerar} onChange={setSkapaBlockerar} />
      </div>
    ) : null;
    const egetFaltProps = skapaRadIFormularet ? { kalenderOchTyp, ...(handelseMedKalendrar ? { valjKalender } : {}) } : {};
    skapaModalInnehall = (
      <div className="flex flex-col gap-3">
        {/* ⛔ 0.167.0 (cllp/lifehub.app#538): SKALETS VAL RUNT FORMULÄRET GÖMS UNDER KVITTOT (`DoljNarKlar`), som knappraden. */}
        <DoljNarKlar>
        {skapaRadIFormularet ? null : typFalt}
        </DoljNarKlar>
        {/* ⛔ `groupId` KOMMER UR `skapaLaget`, INTE UR `skapa.lage` DIREKT
            (samma skäl som gamla `OpsSkapa`): i "redo"-läget är de samma
            värde, men beslutet om vad "aktiv grupp" betyder ligger på ETT
            ställe. */}
        <Form key={skapaForm.oppning ? `talk-${skapaForm.oppning}` : undefined} groupId={skapaEffektivGrupp} typ={vald} mal={skapaEffektivtMal} formId={skapaFormId} {...kalenderProps} {...(tillaggProp ? { tillagg: tillaggProp } : {})} {...egetFaltProps} {...(egnaBrytare ? { brytare: <DoljNarKlar>{kravSvarRad}{blockerarRad}</DoljNarKlar> } : {})} onKlar={() => { skapa?.onKlar?.({ registrering: r.id, typ: vald }); stangSkapa(); }} />
        {/* ⛔ 0.37.0 (#179 F3): VALEN SOM HÖR TILL KALENDERN, EFTER APPENS FÄLT. "Kräv svar" bara i en gruppkalender, "Blockerar
            tillgänglighet" bara i en av mina: i en egen kalender finns inga svar, och gruppens händelser blockerar inte någons
            tillgänglighet. "Skicka mejl" visas inte, se `HandelseSkapare.kalendrar`. */}
        <DoljNarKlar>
        {egnaBrytare ? null : kravSvarRad}
        {/* ⛔ PLATSEN `handelse.skapa` (0.127.0): efter "Kräv svar", en ruta per tillägg. Komponenten får `{ grupp, varde, onVarde }`. */}
        {tillaggLista.map((t) => {
          const Komponent = /** @type {any} */ (t.komponent);
          const nyckel = tillaggNyckel(t);
          return (
            <div key={nyckel} data-skapa-tillagg={nyckel}>
              <Komponent grupp={skapa?.aktivGrupp} varde={skapaTillagg[nyckel]} onVarde={(/** @type {unknown} */ v) => setSkapaTillagg((x) => ({ ...x, [nyckel]: v }))} />
            </div>
          );
        })}
        {egnaBrytare ? null : blockerarRad}
        </DoljNarKlar>
      </div>
    );
    // ⛔ 0.40.0 (#214): I REDIGERINGSLÄGE RITAS INNEHÅLLET FÖRST NÄR SKALETS VAL ÄR IFYLLDA ur händelsen. Se `HandelseRedigeringsgrind`.
    const redigeraHook = /** @type {any} */ (skapa?.handelse)?.redigera;
    if (skapaForm.redigera && typeof redigeraHook === "function") {
      skapaModalInnehall = (
        <HandelseRedigeringsgrind
          sprak={sprak}
          key={skapaForm.redigera}
          hook={redigeraHook}
          id={skapaForm.redigera}
          klar={redigeraKlar}
          onForifyllt={(f) => {
            if (f.typ) setSkapaTyp((x) => ({ ...x, handelse: /** @type {string} */ (f.typ) }));
            setSkapaMal(f.kalenderId ? { id: f.kalenderId, sektion: redigerarPost ? "minaKalendrar" : "gruppkalendrar" } : null);
            setSkapaKravSvar(f.kravSvar === true);
            setSkapaBlockerar(f.blockerar === true);
            setRedigeraKlar(true);
          }}
        >
          {skapaModalInnehall}
        </HandelseRedigeringsgrind>
      );
    }
  }

  // ══ ⛔ ETT PLUS PER YTA (0.30.0, #173) ═══════════════════════════════════
  //
  // Med `fasta` har bottenraden ett stort plus i mitten, och det öppnar SAMMA
  // lista som huvudets plus (`renderSkapaLista`, en funktion, inte en kopia).
  // Huvudets plus göms då under `md`: två plus på samma skärm är två ställen
  // att fråga "vad skapar den här", och de skulle glida isär.
  // ⛔ 0.103.0: med `talk` är mittknappen en mikrofon, och samma lista nås med ett långtryck på den (`bottenAtgard`).
  const bottenPlus = harFasta && visaSkapaKnapp;

  // ══ ⛔ ÅTGÄRDER SOM INTE RYMS UNDER `md` FLYTTAR TILL MENYN (0.30.1) ═══════
  //
  // Se `ATGARDER_SMAL`. Bara `OpsIconLink` kan flyttas (href, etikett, ikon och
  // räknare är data ramverket kan rita som en menyrad).
  //
  // ⛔ 0.62.0 (granskningen av #261): FLYTTEN GÄLLER ÄVEN UTAN `meny`. Här stod att en
  // flyttad åtgärd utan `meny` inte har något hem, och därför flyttades ingenting:
  // fem åtgärder plus avataren gav ett huvud som svämmade över vid 320 px
  // (scrollWidth 346) och klipptes vid 360, alltså bröt huvudet det `ATGARDER_SMAL`
  // lovar. Hemmet finns ändå: bottenradens Meny ritas alltid under `md`, och dess
  // ark visar `moreNav` som rader. Med `meny` går raderna in i appens avdelning som
  // förut, utan `meny` i arkets navigeringsrader. Ingen åtgärd försvinner tyst.
  // ══ ⛔ TAKET FÖR APPIKONERNA I TOPPRADEN (0.177.0, `HUVUDMENY_MAX` = 4), OCH DET SOM INTE RYMS LIGGER BAKOM « (0.247.0, `huvudmenyFordelning`) ════════════════
  //
  // CP 2026-11-02 20:58, med en skärmbild från telefonen (390 px): toppraden klippte den sista appikonen. `ATGARDER_SMAL` flyttar åtgärder till menyn, men en
  // appikon bär `kvarIHuvudet` och stannar alltid, så sju fästa appar ritades alla. CP:s beslut ("4, kör"): man får välja fyra.
  //
  // ⛔ VAD SOM SYNS FÖLJER BREDDEN, MÄTT (`scripts/huvudmeny-matt.mjs`, se `HUVUDMENY_BAND`): vid 320 px ryms 1 appikon, vid 360 px 2, vid 390 px 3 (och 768 px
  // också 3, flikarna delar raden) och vid 1024 px 6. Det är CSS och inte en mätning i JS: en mätning vid körning ger en rad som hoppar när fliken ritats.
  //
  // ⛔ #909 (CP 2026-11-19: "fälla ut med en << som visar fler i sidled"): till och med 0.246 låg en dold ikon som en rad i Meny. Nu står « sist bland appikonerna på
  // de bredder där någon inte ryms, och ett tryck visar de dolda i sidled (`OpsHuvudmenyFler`). « tar en plats, så när någon är dold syns en ikon mindre. Varje app står
  // på exakt ETT ställe på varje bredd: i toppraden eller bakom «, och aldrig i Meny. En grupp som redan hade fler än taket (CP:s hade sju) har resten bakom « på alla
  // bredder. Ingen data ändras.
  // ⛔ BARA `kvarIHuvudet`-IKONER RÄKNAS. Inkorg, sök och de andra åtgärderna har sitt eget tak (`ATGARDER_SMAL`).
  const atgardsLista = flytandeNavigering && personligaVerktyg
    ? [...new Set(personligaVerktyg.valda)].slice(0, PERSONLIGA_VERKTYG_TAK.dator).map((href) => personligaVerktyg.poster.find((p) => p.href === href)).filter((post) => post != null).map((post) => plattaAtgarder(actions).find((a) => a.type === OpsIconLink && a.props.href === post.href) ?? <OpsIconLink key={post.href} href={post.href} label={post.label} icon={post.icon} badge={post.badge} skapa={post.skapa} langtryck={post.langtryck} active={activeHref === post.href || activeHref.startsWith(`${post.href}/`)} onNavigate={(href, e) => onActivate(href, e)} />)
    : plattaAtgarder(actions);
  /** Ordningsnumret (0-räknat) bland appikonerna, per element. */
  const appPlats = new Map();
  for (const a of atgardsLista) if (a.type === OpsIconLink && /** @type {any} */ (a.props).kvarIHuvudet === true) appPlats.set(a, appPlats.size);
  // ⛔ BANDEN ÄR EN GISSNING, RADEN ÄR SVARET (0.260.0, cllp/lifehub.app#909, CP 2026-11-24 i iPhone-appen). `huvudmenyFordelning` räknar bara appikonerna,
  // och banden mättes med EN åtgärd utöver dem. LifeHub har två (tema och Inkorg), och vid 390 px rullade raden 8 px. `useToppradRyms` mäter raden efter
  // varje rendering och flyttar ikoner bakom « tills den ryms. Med ett tak ersätter taket banden på den bredden: ikon k syns om k < tak, annars bakom «.
  const toppradRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const toppradTak = useToppradRyms(toppradRef, appPlats.size);
  const bandFordelning = huvudmenyFordelning(appPlats.size);
  const fordelning =
    toppradTak === null
      ? bandFordelning
      : {
          synliga: bandFordelning.synliga.map(() => toppradTak),
          ikon: bandFordelning.ikon.map((_k, k) => (k >= toppradTak ? "hidden" : "")),
          fler: bandFordelning.fler.map((_k, k) => (k < toppradTak ? "hidden" : "")),
          knapp: "",
        };
  // ⛔ EN FÄST MODUL STANNAR (0.88.2). CP 2026-10-09, telefon, grupp "my": huvudet visade tema, inkorg, Bibliotek
  // och avatar. Meddelanden saknades. `huvudmenyPoster` hade inte tappat den (den har kort och stod i `huvudmeny`,
  // utan märket `meddelanden-av`). Ordningen är `moduler`, så Bibliotek kom före Meddelanden och tog den enda
  // extra platsen under `md` (index 2, efter tema och inkorg). Meddelanden blev index 3 och `hidden lg:contents`.
  // `kvarIHuvudet` på ikonen säger att den hör hemma i huvudet ändå, och då ritas den inte också i menyn.
  const stannarIHuvudet = (/** @type {import("react").ReactElement} */ a) =>
    a.type === OpsIconLink && /** @type {any} */ (a.props).kvarIHuvudet === true;
  // ⛔ 0.138.0: MED HEMIKON I HUVUDET TAR TELEFONEN EN ÅTGÄRD MINDRE, se `ATGARDER_SMAL_HEM`.
  // 0.144.0: hemikonen ritas nu också i översikten, men budgeten gäller åtgärderna och de ritas inte där (`iOversikt ? null : atgarderIHuvud`),
  // så villkoret är oförändrat med flit: översiktsläget får samma fördelning mellan huvud och Meny som förut.
  // (0.227.0) Också med `grupper.hem` ensam: då står huset där och går till gruppens start.
  // ⛔ #727: huset står alltid i huvudet när appen ger `grupper`, och tar då alltid en plats.
  // ⛔ cllp/lifehub.app#1743: med Hem som flik finns inget hus, och platsen är åtgärdernas igen.
  const harHemikon = !harHemflik && Boolean(grupper) && !grupper?.oversikt?.aktiv;
  const atgSmal = harHemikon ? ATGARDER_SMAL_HEM : ATGARDER_SMAL;
  // ⛔ cllp/lifehub.app#1743: på surfplatta tar fliken Hem den plats huset tog, så budgeten är densamma som med huset.
  const atgSurf = harHemikon || (harHemflik && grupper) ? ATGARDER_SURF_HEM : ATGARDER_SURF;
  const flyttbara = (flytandeNavigering ? [] : atgardsLista).filter((a, i) => i >= atgSmal && a.type === OpsIconLink && !stannarIHuvudet(a));
  /** @type {import("../lib/nav.js").NavPost[]} */
  const flyttadeRader = flyttbara.map((a) => {
    const p = /** @type {any} */ (a.props);
    return { href: p.href, label: p.label, icon: p.icon, ...(typeof p.badge === "number" ? { badge: p.badge } : {}) };
  });
  // ⛔ ÅTGÄRDER SOM BARA SAKNAR ETT HEM PÅ SURFPLATTAN (0.87.0, #262). Index från `ATGARDER_SURF` till
  // `ATGARDER_SMAL` syns i huvudet på telefon och från `lg`, och måste därför ha en rad i menyn däremellan.
  // De som redan flyttats ur telefonhuvudet (`flyttadeRader`) bor i `meny.app` när `meny` finns, och i
  // bottenradens ark annars. Arkets är `md:hidden`, så utan `meny` följer de med hit, bara på surfplatta.
  /** @type {import("../lib/nav.js").NavPost[]} */
  const surfMellan = (flytandeNavigering ? [] : atgardsLista).filter((a, i) => i >= atgSurf && i < atgSmal && a.type === OpsIconLink && !stannarIHuvudet(a)).map((a) => {
    const p = /** @type {any} */ (a.props);
    return { href: p.href, label: p.label, icon: p.icon, ...(typeof p.badge === "number" ? { badge: p.badge } : {}) };
  });
  const surfRader = [...surfMellan, ...(meny ? [] : flyttadeRader)];
  // ══ ⛔ LÅNGTRYCK PÅ EN APPIKON TAR BORT DEN UR HUVUDMENYN (0.177.0) ═══════════════════════════════════════════════════════════
  //
  // Taket (`HUVUDMENY_MAX`) säger nej till en tredje app; det här är vägen att göra plats där raden syns. Ikonen hör ihop med appen genom adressen: `hubb.rutt` i
  // `apparArk.moduler`, och bara en app som står i gruppens `huvudmeny` räknas. Valet skriver SAMMA fält genom SAMMA callback som reglaget (`apparArk.onSparaHuvudmeny`,
  // `sattHuvudmeny`). ⛔ Utan callback, utan behörighet (`farAndra`), utan träff mot en app eller på en ikon som redan har ett eget långtryck (`skapa`) ritas inget omslag:
  // ikonen är då exakt som förut, och inget ser ut att gå att hålla in.
  const huvudmenyIGruppen = Array.isArray(apparArk?.grupp?.huvudmeny) ? apparArk.grupp.huvudmeny : [];
  const appikonMedVal = (/** @type {import("react").ReactElement} */ a, /** @type {number} */ i) => {
    const sparaHuvudmeny = apparArk?.onSparaHuvudmeny;
    if (typeof sparaHuvudmeny !== "function" || apparArk?.farAndra !== true) return a;
    const p = /** @type {any} */ (a.props);
    if (p.skapa || p.langtryck) return a;
    const modul = apparArk.moduler.find((m) => m.hubb?.rutt === p.href);
    if (!modul || !huvudmenyIGruppen.includes(modul.id)) return a;
    return (
      <OpsHuvudmenyIkonVal key={a.key ?? `appikon-${i}`} namn={p.label} onTaBort={() => sparaHuvudmeny(sattHuvudmeny(huvudmenyIGruppen, modul.id, false))}>
        {a}
      </OpsHuvudmenyIkonVal>
    );
  };
  const atgarderIHuvud = atgardsLista.map((a, i) => {
    if (flytandeNavigering && personligaVerktyg) return <span key={a.key ?? i} className={i >= PERSONLIGA_VERKTYG_TAK.mobil ? "hidden lg:contents" : "contents"}>{a}</span>;
    // Bara `OpsIconLink` kan flyttas. `flyttbara` är en delmängd (index >= `atgSmal`) och
    // får inte avgöra surfplattsomsaget: index ATGARDER_SURF ligger inte i den listan.
    if (a.type === OpsIconLink && stannarIHuvudet(a)) {
      const ikon = appikonMedVal(a, i);
      const k = appPlats.get(a) ?? -1;
      const dold = fordelning.ikon[k] ?? "";
      // `contents` så omslaget inte blir en ruta i klungan; breddklasserna är varianter och vinner över `contents` i CSS-ordningen.
      // ⛔ Omslaget står alltid, också när inget döljs: `useToppradRyms` räknar de synliga appikonerna genom `data-huvudmeny-plats`.
      const iRaden = (
        <span key={a.key ?? `appikon-${i}`} data-huvudmeny-plats={k} className={cx("contents", dold)}>
          {ikon}
        </span>
      );
      // ⛔ « STÅR DIREKT EFTER DEN SISTA APPIKONEN (#909), med samma ikoner i en rad som döljer var och en där den redan syns i toppraden.
      if (k !== appPlats.size - 1 || fordelning.synliga.every((n) => n >= appPlats.size)) return iRaden;
      return (
        <Fragment key={a.key ?? `appikon-${i}`}>
          {iRaden}
          <OpsHuvudmenyFler klass={fordelning.knapp}>
            {[...appPlats.entries()].map(([app, plats]) => (
              <span key={app.key ?? `fler-${plats}`} data-huvudmeny-fler-plats={plats} className={cx("contents", fordelning.fler[plats])}>
                {appikonMedVal(app, plats)}
              </span>
            ))}
          </OpsHuvudmenyFler>
        </Fragment>
      );
    }
    if (a.type !== OpsIconLink) return a;
    // ⛔ `contents`, inte `inline-flex`: omslaget får inte bli en egen ruta i klungan.
    if (i >= atgSmal) {
      return (
        <span key={a.key ?? i} className="hidden lg:contents">
          {a}
        </span>
      );
    }
    if (i >= atgSurf) {
      // Syns på telefon (under md) och från lg. Mellan dem ligger den i menyn.
      return (
        <span key={a.key ?? i} className="max-md:contents md:hidden lg:contents">
          {a}
        </span>
      );
    }
    return a;
  });
  const [skapaBottenOppen, setSkapaBottenOppen] = useState(false);
  const [skapaMeny, setSkapaMeny] = useState(false);
  const [apparMeny, setApparMeny] = useState(false);
  // ⛔ GRUPPANELEN PÅ TELEFONEN (cllp/ops-framework#727, ersätter gruppkolumnen från #685). CP 2026-12-10, "Kör på 2": ett tryck på
  // gruppikonen och ett långtryck på Meny öppnar samma panel, och därför ett läge här i skalet och inte ett per väg. Svepet åt höger är
  // borta (CP: "VI kan skita i svepet"). Panelen finns med alla antal grupper, eftersom den ersätter arket. Se `OpsGruppanelGlas.jsx`.
  const [gruppanelOppen, setGruppanelOppen] = useState(false);
  // ⛔ cllp/lifehub.app#1351: toppradens toning finns bara när sidan har rullats (CP: "I startläget står första raden fritt").
  const [sidanRullad, setSidanRullad] = useState(false);
  useEffect(() => {
    if (!flytandeNavigering || typeof window === "undefined") return undefined;
    const las = () => setSidanRullad(window.scrollY > 0);
    las();
    window.addEventListener("scroll", las, { passive: true });
    return () => window.removeEventListener("scroll", las);
  }, [flytandeNavigering]);
  // ⛔ DETALJLÄGET PÅ TELEFON (cllp/lifehub.app#1468). En vy som visar en detalj registrerar den via `useOpsDetaljlage` (se `detaljlage.js`). På en telefon
  // ersätter den smala raden toppraden, och bottenraden och den flytande TALK-knappen ritas inte. På dator är allt som förut.
  const [detalj, setDetalj] = useState(/** @type {import("./detaljlage.js").DetaljPost | null} */ (null));
  const smalSkarm = useSmalSkarm();
  const detaljAktiv = detalj !== null && smalSkarm;
  const skrollPanelOppen = usePanelOppen();
  const skrollNavigering = useSkrollNavigering(smalSkarm, skrollPanelOppen || detaljAktiv || merOppen || arkOppen || gruppanelOppen || skapaMeny || apparMeny || skapaBottenOppen);
  // ⛔ LAYOUTEFFEKT (#1472): vyns rullyta får sin nya höjd innan webbläsaren målar, annars syns en bildruta med en tom remsa längst ned.
  useLayoutEffect(() => meddelaFullhojdsLayout(), [skrollNavigering.dold]);
  const detaljStod = useMemo(
    () => ({
      smal: smalSkarm,
      registrera: (/** @type {import("./detaljlage.js").DetaljPost} */ post) => {
        setDetalj(post);
        // Tar bara bort sin egen post: en senare detalj ska inte raderas av att en tidigare lämnar.
        return () => setDetalj((nu) => (nu === post ? null : nu));
      },
    }),
    [smalSkarm],
  );
  const oppnaGruppanel = grupper ? () => setGruppanelOppen(true) : undefined;
  // ⛔ SAMMA LÅNGTRYCK SOM BOTTENRADENS MENY (lifehub.app#1340): i flytande läge står Meny i toppen, och den ska bära gruppanelen. Panelen finns bara
  // under `md`, så knappen har inget långtryck på en bred skärm.
  const toppMenyLang = useLangtryck({ onLangtryck: flytandeNavigering && smalSkarm ? oppnaGruppanel ?? null : null, hogerklick: true, utanMus: true, haptik: true });
  // ⛔ EN FUNKTION FÖR ATT ÖPPNA SKAPA-LISTAN PÅ TELEFON (0.176.0, cllp/lifehub.app#582). Mikrofonens långtryck, bottenradens plus utan `talk`
  // och den flytande Skapa-knappen går alla hit. Tre kopior hade kunnat glida isär i vad de öppnar.
  // ⛔ 0.184.0: MED `snabbmenyer` ÖPPNAR SAMMA FUNKTION SNABBMENYN, INTE ARKET.
  const oppnaSkapaLista = () => {
    if (snabbmenyer) {
      setApparMeny(false);
      setSkapaMeny(true);
      return;
    }
    setSkapaBottenOppen(true);
  };
  // ⛔ 0.231.0 (cllp/ops-framework#602): SKALETS HUVUD FINNS, så en modal panel börjar under det på datorn och TALK-knappen i huvudet syns
  // (`--sloja-topp` i tokens.css). Ett märke på <html>: panelen ritas i en portal i <body> och ärver inget ur skalets element.
  useRotmarke("data-ops-med-huvud");
  // ⛔ Kroken körs alltid (krokarnas regel), men utan `talk` når ingen den: plusset får ingen `talk` och raden ritas inte.
  const [valtInspelning, setValtInspelning] = useState(/** @type {string | null} */ (null));
  // Ett valt id gäller appens mål (valet i fältet) eller ett modulmål (modulens rad). Utan val är det appens första mål, aldrig en modul.
  // ⛔ MÅLET FÅNGAS NÄR INSPELNINGEN STARTAR OCH LÄSES INTE OM UR LISTAN (0.133.0). Låset var härlett ur `inspelningsMal`, som räknas om vid VARJE rendering ur gruppens påslagna
  // moduler, och `onAgent` och `onTalk` ovanför valdes ur det vid Klar. Försvann modulen ur listan en stund under inspelningen (appen läser om gruppen, ett nät som hakar upp sig, en
  // ny gruppdokument-leverans) föll fältet tillbaka till appens första mål: vid Klar ritades valen "Vad ska hända med det du sa?" och ljudet gick till appen eller ingenstans,
  // aldrig till Biblioteket. Härledningen kom med 0.105.0 (e100252), när `onAgent` blev beroende av den. Nu bär `laastMal` målet som det var vid starten, tills inspelningen är över.
  const [laastMal, setLaastMal] = useState(/** @type {ReturnType<typeof malForInspelning>[number] | null} */ (null));
  const valtMal = laastMal ?? inspelningsMal.find((m) => m.id === valtInspelning) ?? appInspelningsMal[0] ?? null;
  /** Fältet är låst till en moduls mål: inget val ritas, och ingen annan mottagare finns. */
  const laastTillModul = typeof valtMal?.spara === "function";
  const talkStyr = useTalk({
    onTalk: (blob, meta) => {
      if (valtMal?.spara) {
        return valtMal.spara({ blob, mimeType: meta.mimeType, sekunder: meta.sekunder, rapportera: meta.rapportera, grupp: skapa?.aktivGrupp ?? null });
      }
      if (typeof talk?.onTalk !== "function") {
        throw new Error(ordet(TEXT_SKAL, "inspelningEjKopplad", sprak));
      }
      return talk.onTalk(blob, valtMal ? { ...meta, mal: { id: valtMal.id } } : meta);
    },
    onKlick: () => (harFasta ? oppnaSkapaLista() : primaryAction?.onClick()),
    // ⛔ AGENT BARA FÖR APPENS MÅL (0.105.0). Ett fält låst till Biblioteket sparar ljudet där, och ett val hade lämnat det någon annanstans.
    onAgent: !laastTillModul && typeof talk?.onAgent === "function" ? talk.onAgent : undefined,
    // ⛔ (cllp/lifehub.app#1445) Valen för Agent hör till valen, som Agent: ett fält låst till en moduls mål lämnar aldrig dit.
    agenter: !laastTillModul && typeof talk?.onAgent === "function" ? talk.agenter : undefined,
    agentForval: !laastTillModul && typeof talk?.onAgent === "function" ? talk.agentForval : undefined,
    // ⛔ (0.114.0, cllp/ops-framework#402) Anteckning och utskriften hör till valen och gäller därför bara appens mål, som Agent.
    onAnteckning: !laastTillModul && typeof talk?.onAnteckning === "function" ? talk.onAnteckning : undefined,
    tillText: !laastTillModul && typeof talk?.tillText === "function" ? talk.tillText : undefined,
    // ⛔ (0.226.0, cllp/ops-framework#592) Samtalet hör till valen, som Agent: ett fält låst till en moduls mål lämnar aldrig dit.
    samtalet: laastTillModul ? undefined : talk?.samtalet,
    inspelare: talk?.inspelare,
    igenkanning: talk?.igenkanning,
    // (lifehub.app#870 skiva 4) Uppläsningen av agentens svar. Utan den webbläsarens `speechSynthesis`, som `igenkanning` är dess taligenkänning.
    upplasning: talk?.upplasning,
    // ⛔ "Agenten arbetar…" när inspelningen går till Biblioteket hade varit osant: där är det modulens `spara` som arbetar.
    skickarText: valtMal?.spara ? undefined : talk?.skickarText,
    // ⛔ TAKET ÄR MÅLETS (0.93.0). Ett mål ur en modul kan bära `maxSekunder` (Bibliotekets idé: `IDE_MAX_SEKUNDER`, 10 minuter).
    // Utan det, och för appens egna mål, gäller TALK:s 120 sekunder. Förut anropades kroken utan tak alls, så ingen modul kunde få mer.
    maxSekunder: valtMal?.maxSekunder,
  });
  /*
   * ⛔ MIKROFONEN I FÄLTEN (0.232.0, cllp/ops-framework#602). CP 2026-11-16 från iPhone: "TALK KOmmer inte upp alls" med markören i ett fält,
   * eftersom bottenraden göms medan tangentbordet är uppe. Fälten (`useTalkfalt`) ritar en mikrofon medan de har fokus, och den startar DEN HÄR
   * omgången med fältet som mål: en yta, på en plats. Bara när kroken har valen (`talk.onAgent`), för utan dem går det sagda inte till ett fält.
   * Värdet byts bara när det svaret byts, så att fälten inte ritas om vid varje rendering av skalet; funktionen läses ur en ref.
   */
  const tillFaltRef = useRef(talkStyr.tillFalt);
  tillFaltRef.current = talkStyr.tillFalt;
  // (cllp/lifehub.app#1218) Skälet när fältets mikrofon inte startade någon omgång, för felrapporten (`useTalkfalt`).
  const varforInteFaltRef = useRef(talkStyr.varforInteFalt);
  varforInteFaltRef.current = talkStyr.varforInteFalt;
  const rostSamtalRef = useRef(talkStyr.rostSamtal);
  rostSamtalRef.current = talkStyr.rostSamtal;
  // `upptagen` (granskningen av PR 605): mikrofonen bär `aria-disabled` medan en omgång pågår, så att den inte lovar något den inte gör.
  /*
   * ⛔ DET SAGDA I FÄLTET (0.252.0, cllp/lifehub.app#915). CP 2026-11-20: "Via Fråga agenten gick det inte att prata in, ingen ljudvåg syntes i
   * textfältet." Mikrofonen i chattens fält startade den här omgången, men ytan lade sig över fältet. Ett fält som ber om det (`iFaltet`) får nu
   * omgången visad i sig: `iFaltetEl` är det fältet, satt i samma tryck som omgången startar och glömt när omgången är över. Ytan ritas inte
   * medan omgången lyssnar eller skriver in i just det fältet (`DIKTERING_LAGEN`), men i alla andra lägen ritas den som förut: ett fel, menyn
   * efter ett avvisat Klar, och Något annat (fältet är då inte längre målet, `faltMal`) står på ytan och aldrig tyst.
   * ⛔ BARA MED TEXT MEDAN MAN PRATAR (`medText`). Utan igenkänning finns ingen text att visa i fältet förrän servern skrivit ut ljudet, och den
   * vägen (Skriver ut…, valen) är ytans. Då öppnas ytan som förut.
   */
  const [iFaltetEl, setIFaltetEl] = useState(/** @type {Element | null} */ (null));
  const medTextRef = useRef(talkStyr.medText);
  medTextRef.current = talkStyr.medText;
  const talkfaltVarde = useMemo(
    // (CP 2026-11-18) `rostSamtal`: vågikonen i agentens chatt börjar ett röstsamtal i skalets TALK, med chattens `vidare`.
    () =>
      talkStyr.medAgent
        ? {
            tala: (/** @type {Element} */ el, /** @type {{ iFaltet?: boolean } | undefined} */ val) => {
              const startad = tillFaltRef.current(el);
              if (startad && val?.iFaltet === true && medTextRef.current) setIFaltetEl(el);
              return startad;
            },
            varforInte: (/** @type {Element} */ el) => varforInteFaltRef.current(el),
            slapp: (/** @type {Element} */ el) => setIFaltetEl((nu) => (nu === el ? null : nu)),
            upptagen: talkStyr.upptagen,
            rostSamtal: (/** @type {import("../lib/talkrost.js").Talkrost["vidare"]} */ v) => rostSamtalRef.current(v),
            // (cllp/ops-framework#677) Chatten ber om röstdelen när vågikonen ritas: uppläsningen låses upp i trycket och behöver den då.
            forberedRost: talkStyr.forberedRost,
          }
        : null,
    [talkStyr.medAgent, talkStyr.upptagen],
  );
  const dikteringLage = iFaltetEl && talkStyr.faltMal === iFaltetEl && DIKTERING_LAGEN.has(talkStyr.lage) ? /** @type {"lyssnar" | "skickar"} */ (talkStyr.lage) : null;
  // `skickaIn` och `avbryt` byggs om i varje rendering av kroken: de läses ur en ref, så att fältet bara ritas om när det som syns ändras.
  const klarRef = useRef(talkStyr.skickaIn);
  klarRef.current = talkStyr.skickaIn;
  const avbrytRef = useRef(talkStyr.avbryt);
  avbrytRef.current = talkStyr.avbryt;
  const dikteringVarde = useMemo(
    () =>
      dikteringLage && iFaltetEl
        ? { el: iFaltetEl, lage: dikteringLage, text: talkStyr.text, textFel: talkStyr.textFel, ansluterIgen: talkStyr.ansluterIgen, niva: talkStyr.niva, klar: () => klarRef.current(), avbryt: () => avbrytRef.current() }
        : null,
    [dikteringLage, iFaltetEl, talkStyr.text, talkStyr.textFel, talkStyr.ansluterIgen, talkStyr.niva],
  );
  /**
   * ⛔ VALET GÄLLER EN INSPELNING, INTE SESSIONEN (0.94.3, lifehub.app#187). `valtInspelning` sattes av
   * Röstinspelning i en moduls Ny-meny, och av ett val i fältet, men återställdes aldrig. Efter en röstinspelning i
   * Biblioteket, även en avbruten, stod Bibliotek kvar som valt nästa gång någon långtryckte på plus eller tryckte på
   * TALK. TALK:s förval, appens första mål, hade flyttat utan att någon valt det. Därför nollas valet när inspelningen
   * är över, alltså när läget går TILLBAKA till vila: efter Sparat, efter Avbryt och efter att ett fel stängts.
   *
   * ⛔ BARA PÅ ÖVERGÅNGEN, ALDRIG MEDAN LÄGET REDAN ÄR VILA. `oppnaInspelning` sätter målet och anropar `direkt()` i
   * samma händelse, och `talkNasta` går vila → lyssnar synkront i den. React lägger ihop båda i en rendering, så
   * effekten ser läget lyssnar och målet satt. En återställning på "läget är vila" hade ändå varit fel så fort
   * övergången blev asynkron: den hade nollat det nyss valda målet innan inspelningen startat.
   */
  const foregaendeLage = useRef(talkStyr.lage);
  useEffect(() => {
    const forut = foregaendeLage.current;
    foregaendeLage.current = talkStyr.lage;
    if (talkStyr.lage === "vila" && forut !== "vila") {
      setValtInspelning(null);
      setLaastMal(null);
      // (0.252.0, #915) Omgången i fältet är över: nästa omgång visas på ytan om inte fältet ber om det igen.
      setIFaltetEl(null);
    }
  }, [talkStyr.lage]);
  // ⛔ EN LISTA FÖR FRÅGAN OCH ÅTGÄRDEN (cllp/ops-framework#391): `kanSpelaIn` och `oppnaInspelning` läser båda modulens mål härifrån.
  const modulensInspelningsmal = (/** @type {string} */ id) => inspelningsMal.filter((m) => m.id.startsWith(`${id}:`) && typeof m.spara === "function");
  /** @param {string} modulId @returns {boolean} */
  const kanSpelaIn = (modulId) => typeof modulId === "string" && modulId.trim() !== "" && modulensInspelningsmal(modulId.trim()).length > 0;
  /**
   * Röstinspelning ur en moduls Ny-meny (0.90.8). Samma `useTalk` som plusset. Målet är modulens första
   * `inspelning.mal` i gruppen, förvalt innan fältet öppnas. Utan det målet kastas: en inspelning utan mottagare
   * hade försvunnit när personen tryckte Klar.
   * @param {string} modulId
   */
  const oppnaInspelning = (modulId) => {
    const id = typeof modulId === "string" ? modulId.trim() : "";
    if (!id) throw new Error("useOppnaInspelning: modulId krävs. Målet väljs ur modulens inspelning.mal, och utan id går det inte att veta vilken modul.");
    const traffar = modulensInspelningsmal(id);
    if (traffar.length === 0) {
      throw new Error(`OpsAppShell: modulen "${id}" har inget mål på platsen inspelning.mal i den här gruppen. Röstinspelningen sparas dit. Registrera tillägget och slå på modulen.`);
    }
    setValtInspelning(traffar[0].id);
    setLaastMal(traffar[0]);
    // ⛔ (0.114.0) Låst till modulens mål: bara inspelning, för där behövs ljudet. `onAgent` är inte uppdaterad än (samma händelse), så det sägs rakt ut.
    talkStyr.direkt({ laast: true });
  };

  // ══ ⛔ VALENS TRE MOTTAGARE (0.103.0, 0.105.0) ═════════════════════════════════════════════════════════════════════════
  //
  // CP 2026-10-14: "Sen så finns de tre knapparna där direkt. Meddelande, ärende, kalender." Händelse och Ärende är skalets egna
  // formulär, och skalet öppnar dem med det sagda ifyllt (`talkForifyllt`). Meddelande är appens: skalet vet inte vart ett meddelande
  // ska, så det går till `talk.onMeddelande`. Agent är den fjärde, och går till `talk.onAgent` genom kroken.
  // ⛔ EN NYCKEL BARA NÄR MOTTAGAREN FINNS. "Ny händelse" som färdig nod och "Nytt ärende" som färdig nod kan inte ta emot
  // startvärden, och en ikon som lovade samtalet men öppnade ett tomt formulär hade varit fel. Skalet låter dem vara.
  /** @type {import("./OpsTalk.jsx").TalkVidare} */
  const talkVidare = {
    ...(typeof talk?.onMeddelande === "function" ? { meddelande: /** @type {NonNullable<typeof talk.onMeddelande>} */ (talk.onMeddelande) } : {}),
    ...(typeof talk?.onPaminnelse === "function" ? { paminnelse: talk.onPaminnelse } : {}),
    ...(handelseSkapareFinns(skapa)
      ? {
          handelse: (/** @type {import("../lib/talk.js").Talkunderlag} */ u) => {
            talkOppningar.current += 1;
            oppnaSkapa({ ...skapaFormFranNyckel(skapa, "handelse", { nyHandelseEtikett }), forifyllt: talkForifyllt(u.text), oppning: talkOppningar.current });
          },
        }
      : {}),
    ...(typeof skapa?.arende === "function"
      ? {
          arende: (/** @type {import("../lib/talk.js").Talkunderlag} */ u) => {
            talkOppningar.current += 1;
            oppnaSkapa({ kind: "arende", forifyllt: talkForifyllt(u.text), oppning: talkOppningar.current });
          },
        }
      : {}),
  };

  /**
   * Plussets lista: ramverkets rader, en avdelare, modulernas rader. EN
   * definition för header-popovern och bottenradens ark, se ovan.
   * @param {(form: any) => void} oppna Stänger den yta listan ritas i och öppnar modalen. ⛔ Yta och modal i SAMMA tick gick bra för en popover men inte för ett ark: därför äger anropsstället ordningen.
   * @param {() => void} stang Stänger den yta listan ritas i, utan att öppna något. Ett tillägg i `handelse.atgard` gör sitt eget i sin `onClick`.
   * @param {{ talkRad: boolean }} yta Raden finns när den här ytan är vägen till TALK. Med bottenplus är huvudets meny utan rad (0.78.0). Utan bottenplus måste raden vara kvar, annars når en smal skärm den inte (0.78.1, #302).
   */
  const renderSkapaLista = (oppna, stang, { talkRad }) => (
    <>
      {/* ⛔ RAMVERKETS EGNA RADER FÖRST (#168, CP:s rättelse 23:35): Idag/kalendern
          och Inkorgen är ramverkets vyer, inte moduler, och deras "Ny …"-rader
          hör därför hit, inte till `OpsSkapa`s modul-lista. */}
      {harRamverksrader ? (
        <div className="flex flex-col gap-0.5 px-1">
          {/* ⛔ TALK I TELEFONENS PLUS (CP 2026-10-04). På bred skärm är raden borta (0.78.0, lane 19):
              mikrofonen i huvudet gör samma sak, och två vägar till samma inspelning i samma plus är en för mycket.
              ⛔ 0.103.0: inte heller i bottenradens ark, som mikrofonens långtryck öppnar. Kvar är den gamla modellens
              huvudplus på telefon, där ingen mikrofon står bredvid. */}
          {talk && talkRad ? <OpsPanelRow icon={<MikrofonIkon size={18} />} label={talkKnappNamn("vila", sprak)} accent onClick={() => oppna(TALK_FORM)} /> : null}
          {/* ⛔ UTAN `talk` FINNS INGET APPMÅL, och mikrofonen har då bara modulens mål att gå till. Raden öppnar fältet låst till
              det första, som modulens egen rad gör (0.99.0). Förut valde `valtMal` det av sig självt, vilket är det som inte längre gäller. */}
          {!talk && inspelningsMal.length > 0 ? (
            <OpsPanelRow icon={<MikrofonIkon size={18} />} label={talkOrd("spelaIn", sprak)} onClick={() => { stang(); const forsta = inspelningsMal.find((m) => typeof m.spara === "function"); if (forsta) { setValtInspelning(forsta.id); setLaastMal(forsta); } talkStyr.direkt(); }} />
          ) : null}
          {skapa?.handelse ? (
            <OpsPanelRow
              icon={<HandelsePlusIkon size={18} />}
              label={nyHandelseEtikett}
              accent
              onClick={() =>
                oppna(
                  handelseSkapare
                    ? { kind: "modul", registrering: { id: "handelse", namn: nyHandelseEtikett, katalog: handelseSkapare.katalog === undefined ? "handelsetyper" : handelseSkapare.katalog, form: handelseSkapare.form } }
                    : { kind: "handelse" },
                )
              }
            />
          ) : null}
          {/* ⛔ PLATSEN `handelse.atgard` (0.60.0, #251): appens rader i händelsedelen, efter "Ny händelse". Klicket bubblar hit efter
              komponentens eget, och stänger listan som en ramverksrad gör. */}
          {handelseAtgarder.map((t) => {
            const Komponent = /** @type {import("react").ComponentType<{ handelse: null, grupp: any }>} */ (t.komponent);
            return (
              <div key={`${t.modulId}:${t.id}`} role="group" aria-label={text(t.etikett, skapa?.sprak ?? sprak)} data-tillagg={`${t.modulId}:${t.id}`} onClick={stang}>
                <Komponent handelse={null} grupp={skapa?.aktivGrupp} />
              </div>
            );
          })}
          {skapa?.arende ? (
            <OpsPanelRow
              icon={<ArendePlusIkon size={18} />}
              label={nyttArendeEtikett}
              accent
              onClick={() => oppna({ kind: "arende" })}
            />
          ) : null}
          {/* ⛔ 0.34.0, #182: "Nytt meddelande" efter ärendet och före gruppen. Ett meddelande är en post som ärendet, gruppen är en plats.
              0.63.0, #263: raden leder till Meddelanden i läget "nytt" (`skapa.nyttMeddelande`), den öppnar ingen panel. */}
          {typeof skapa?.nyttMeddelande === "function" ? (
            <OpsPanelRow icon={<MeddelandeIkon size={18} />} label={nyttMeddelandeEtikett} accent onClick={() => oppna({ kind: "meddelande" })} />
          ) : null}
          {/* ⛔ 0.32.0, #180: "Ny grupp" EFTER händelse och ärende, som SS plusmeny (`AppHeader.jsx:398-425`: kalender, session, grupp). */}
          {typeof skapa?.grupp === "function" ? (
            <OpsPanelRow icon={<GruppIkon size={18} />} label={nyGruppEtikett} accent onClick={() => oppna({ kind: "grupp" })} />
          ) : null}
          {/* ⛔ 0.304.0 (cllp/lifehub.app#1232): APPENS EGNA RADER (`skapa.rader`), efter "Ny grupp" och före modulernas. De kräver ingen modul.
              Listan stängs och `onSkapa` anropas i nästa tick, som modulernas rader. */}
          {skapaAppRader.map((r) => (
            <OpsPanelRow
              key={`app:${r.id}`}
              icon={r.ikon}
              label={text(r.etikett, skapa?.sprak ?? sprak)}
              accent
              onClick={() => {
                stang();
                const grupp = skapa?.aktivGrupp ?? null;
                setTimeout(() => r.onSkapa({ grupp }), 0);
              }}
            />
          ))}
          {/* ⛔ PLATSEN `skapa.rad` (0.155.0, lifehub.app#491): modulernas egna rader, efter ramverkets. Listan stängs först och modulens `onSkapa` anropas i nästa tick, som ramverkets rader gör för arket
              (en yta som stängs och en modal som öppnas i samma tick gick bra för en popover men inte för ett ark). En avslagen moduls rad ritas inte och dess funktion anropas inte. */}
          {skapaRader.map((t) => (
            <OpsPanelRow
              key={`${t.modulId}:${t.id}`}
              icon={/** @type {import("react").ReactNode} */ (t.ikon)}
              label={text(t.etikett, skapa?.sprak ?? sprak)}
              accent
              onClick={() => {
                stang();
                const grupp = skapa?.aktivGrupp;
                setTimeout(() => /** @type {Function} */ (t.onSkapa)({ grupp }), 0);
              }}
            />
          ))}
        </div>
      ) : null}
      {/* Luft skiljer ramverkets rader från modulernas, utan ett avdelande streck (#1312). */}
      {skapaModulerRedo ? (
        <div className={cx("px-1", harRamverksrader && "mt-2")}>
          <OpsSkapa
            registreringar={skapa?.registreringar ?? []}
            lage={skapa?.lage ?? null}
            sprak={skapa?.sprak ?? sprak}
            ikonRitare={skapa?.ikonRitare}
            ariaLabel={skapaLabel}
            onValj={(r) => oppna({ kind: "modul", registrering: r })}
          />
        </div>
      ) : null}
    </>
  );

  // ══ ⛔ LÅNGTRYCK PÅ IKONERNA SKAPAR I MODULEN (0.103.0) ══════════════════════════════════════════════════════════════════
  //
  // CP 2026-10-14, "kör": Kalender ger Ny händelse, Inkorgen Nytt ärende, gruppikonen Ny grupp, och plusset blir en mikrofon.
  // En nav-post eller en `OpsIconLink` bär en NYCKEL (`skapa`), och här avgörs om den har en mottagare: samma
  // `skapaFormFranNyckel` som adressen och `useOppnaSkapa`, och samma krav som plussets rader (en moduls registrering bara när
  // `skapalaget` är redo, "Ny grupp" bara som formulär). ⛔ Ingen mottagare ger `null`, och då går ikonen inte att hålla in.
  /**
   * @param {string} nyckel
   * @returns {{ namn: string, oppna: () => void } | null}
   */
  const genvagMal = (nyckel) => {
    // ⛔ "Ny grupp" har två vägar, som gruppanelens knapp: skalets formulär (`skapa.grupp`) går före appens `grupper.onSkapa`.
    if (nyckel === "grupp") return typeof grupperOnSkapa === "function" ? { namn: nyGruppEtikett, oppna: grupperOnSkapa } : null;
    const form = skapaFormFranNyckel(skapa, nyckel, { nyHandelseEtikett });
    if (!form) return null;
    if (form.kind === "modul" && form.registrering.id !== "handelse" && !skapaModulerRedo) return null;
    const namn =
      form.kind === "arende" ? nyttArendeEtikett
        : form.kind === "meddelande" ? nyttMeddelandeEtikett
          : form.kind === "handelse" ? nyHandelseEtikett
            : form.kind === "modul" ? text(form.registrering.namn, skapa?.sprak ?? sprak)
              : null;
    return namn ? { namn, oppna: () => oppnaSkapa(form) } : null;
  };
  /**
   * Finns det något i plussets lista UTÖVER TALK? Bara då har mikrofonen ett långtryck (0.103.0). Raderna för händelsen, ärendet,
   * meddelandet och gruppen har en annan väg på telefon (långtrycket på Kalender, på Inkorgen, gruppikonen och Meddelandens
   * eget Nytt), men modulernas registreringar och platsen `handelse.atgard` har ingen: utan listan hade de inte gått att nå där.
   */
  const skapaListaUtomTalk =
    (!talk && inspelningsMal.length > 0) ||
    Boolean(skapa?.handelse) ||
    handelseAtgarder.length > 0 ||
    skapaRader.length > 0 ||
    skapaAppRader.length > 0 ||
    Boolean(skapa?.arende) ||
    typeof skapa?.grupp === "function" ||
    typeof skapa?.nyttMeddelande === "function" ||
    skapaModulerRedo;
  /**
   * Mittknappen i bottenraden. ⛔ MED `talk` ÄR DEN EN MIKROFON (0.103.0): ett vanligt tryck startar TALK (`talkStyr.direkt()`, samma
   * form som huvudets knapp och raden), och ett långtryck öppnar skapa-listan när den har något (`skapaListaUtomTalk`), i den gamla
   * modellen appens `primaryAction`. Utan `talk` är den plusset som förut, och dess tryck öppnar listan.
   * ⛔ Långtrycket som spelade in (0.57.0) är borta: ett tryck räcker, och fältet låg ändå kvar när man släppte.
   */
  const bottenAtgard = (() => {
    const bas = harFasta ? (visaSkapaKnapp ? { label: skapaLabel, onClick: oppnaSkapaLista } : undefined) : primaryAction;
    if (!bas || !talk) return bas;
    const langtryck = harFasta ? (skapaListaUtomTalk ? oppnaSkapaLista : undefined) : bas.onClick;
    // ⛔ (cllp/ops-framework#677) Medan röstdelen hämtas efter trycket visar mikrofonen väntan: snurran, `aria-busy` (`talk.laddar`) och namnet.
    return {
      label: talkKnappNamn(talkStyr.laddar ? "startar" : talkStyr.lage, sprak),
      onClick: () => oppnaSkapa(TALK_FORM),
      icon: talkStyr.laddar ? <OpsSpinner size="lg" decorative /> : <MikrofonIkon size={31} />,
      talk: { lage: talkStyr.lage, laddar: talkStyr.laddar },
      ...(langtryck ? { langtryck } : {}),
    };
  })();

  // ⛔ En sträng blir ett riktigt märke, inte fet text. Skälet är att det
  // vanliga fallet ska vara det rätta fallet: skriver man `brand="OPS HUB"`
  // får man märket med rätt typsnitt och färger, utan att behöva veta att
  // `OpsBrand` finns.
  //
  // ⛔ #161: BRANDET FÖLJER PANELENS LÄGE, INTE BARA SKÄRMBREDDEN. CP 2026-
  // 09-28: "Skalet äger alltså både panelens läge och brandens form; koppla
  // dem i OpsAppShell." Är `grupper` given SKICKAS `panelInfalld` med, satt
  // till `grupper.infalld`: `OpsBrand` crossfadar då monogram/ordmärke i en fast
  // ruta ur `--logo-bredd`/`--logo-bredd-infalld` (se `OpsBrand`s filhuvud
  // och `tokens.css`), i stället för sitt vanliga smal/bred-beteende. En
  // sträng blir ett nytt `OpsBrand` med propen på raka rör; ett FÄRDIGT
  // `OpsBrand`-element (appens egen `<OpsBrand .../>`) KLONAS med
  // `cloneElement`, eftersom skalet inte kan känna till appens övriga props.
  // ⛔ BARA OM ELEMENTET FAKTISKT ÄR `OpsBrand`. Ett godtyckligt `brand`-nod
  // (en egen logga, ren text) har ingen `panelInfalld`-prop att klona in, och
  // en blind `cloneElement` hade skickat en prop till en komponent som inte
  // frågat efter den.
  //
  // ⛔ 0.31.0: MÄRKET ÄR TEXT, OCH UNDERTEXTEN ÄR DEN AKTIVA GRUPPEN. `brand` som sträng är
  // märkets `namn` (rad 1, "OPS HUB" när den utelämnas). Rad 2 är den aktiva gruppens namn
  // när `grupper` finns och en grupp är aktiv; utan grupp (personen är inte med i någon, eller
  // appen skickar inga `grupper`) används `undertext` på appens egen `OpsBrand`, annars ritas bara rad 1.
  /*
   * ⛔ 0.112.0: ÖVERSIKTEN ÄR LÄGET `ingenGrupp`, VALT (cllp/lifehub.app#319). Förut fanns läget bara när personen saknade grupp.
   * Nu kan appen välja det: då står man utanför grupperna, och allt som hör till en grupp (flikar, plus, mikrofon, actions,
   * bottenrad, gruppanel) ritas inte. Kvar är hemikonen till vänster och profilen till höger, och på dator hamburgaren.
   */
  const iOversikt = Boolean(grupper?.oversikt?.aktiv);
  // ⛔ cllp/lifehub.app#1712: UTAN `grupper.sprak` GÄLLER SKALETS SPRÅK. Här stod `?? ""`, som ordboken läser som svenska, så en engelsk app fick svenska.
  const grupperSprak = grupper?.sprak ?? sprak;
  // Samma ord som raden i växlaren (`OpsGruppvaxlare` får `grupperSprak`), så att knappen och raden aldrig heter olika.
  const oversiktEtikett = grupper?.oversikt ? grupper.oversikt.etikett || forvalda(ORD_OPSOVERSIKT, grupperSprak).etikett : "";
  /*
   * ⛔ 0.227.0: HUSET GÅR TILL GRUPPENS START NÄR APPEN GER `grupper.hem` (CP 2026-11-14, se `HemKnapp`). Bara inne i en grupp: i
   * översikten är huset platsen man står på, som förut. Raden Översikt i växlaren ritas då alltid, eftersom huset inte leder dit.
   */
  const gruppHem = grupper?.hem && !iOversikt ? grupper.hem : null;
  const gruppHemEtikett = gruppHem ? gruppHem.etikett || ordet(TEXT_SKAL, "gruppensStart", grupperSprak) : "";
  /*
   * ⛔ #727: HUSET ÄR ALLTID SYNLIGT NÄR APPEN GER `grupper` (CP 2026-12-10, "Kör på 2"). Vart ett tryck går, i den ordningen:
   *   1. I översiktsläget (`oversikt.aktiv`): huset är platsen man står på, markerat, och ett tryck anropar `oversikt.onValj` som förut.
   *   2. Med `grupper.hem`: gruppens start.
   *   3. Med `grupper.oversikt`: hemgruppens start (i LifeHub översikten, "/").
   *   4. Med ingen av dem: appen säger att personen redan står på hemgruppens start (LifeHub ger varken `hem` eller `oversikt` på "/").
   *      Huset står kvar, markerat som platsen man är på, och ett tryck gör ingenting. Förut ritades det inte alls där, och ett hus som
   *      försvinner när man kommer hem får en att undra vart det tog vägen (0.144.0, CP 2026-10-25: "huset ska stå kvar och lysa").
   */
  // ⛔ cllp/lifehub.app#1743: MED `fasta.hem` INGET HUS. Hem är en flik, på ett enda ställe per skärm.
  const hemKnapp = !grupper || harHemflik ? null : iOversikt && grupper.oversikt ? (
    <HemKnapp etikett={oversiktEtikett} onValj={grupper.oversikt.onValj} markerad />
  ) : gruppHem ? (
    <HemKnapp etikett={gruppHemEtikett} onValj={gruppHem.onValj} />
  ) : grupper.oversikt ? (
    <HemKnapp etikett={oversiktEtikett} onValj={grupper.oversikt.onValj} />
  ) : (
    <HemKnapp etikett={forvalda(ORD_OPSOVERSIKT, grupperSprak).etikett} markerad />
  );
  /*
   * ⛔ 0.113.0: ÖVERSIKTEN HAR GRUPPENS BOTTENRAD, OCH DEN ÄR HEMGRUPPENS (CP 2026-10-16, cllp/lifehub.app#319). Appen anger
   * `oversikt.hemgrupp` (i LifeHub Mitt projekt, första gruppen i växlaren). Då ritas bottenraden som i en grupp, och ett tryck
   * i den väljer hemgruppen (`grupper.onValj`) innan den navigerar. Utan `hemgrupp` är översikten som i 0.112.0, utan bottenrad.
   */
  const hemgrupp = iOversikt && grupper?.oversikt?.hemgrupp && grupper.lista.some((g) => g.id === grupper.oversikt?.hemgrupp) ? grupper.oversikt.hemgrupp : null;
  const utanBottenrad = iOversikt && !hemgrupp;
  // ⛔ cllp/lifehub.app#1468: i detaljläget finns ingen bottenrad att reservera plats för. `--bottom-nav-h` nollas på skalets rot, så att ytor som räknar
  // sin höjd ur den (chatten, gästens yta) får hela höjden.
  const bottenradBorta = utanBottenrad || detaljAktiv;
  // ⛔ Ej utgivet (cllp/lifehub.app#582): DEN FLYTANDE SKAPA-KNAPPEN. Propen prövas alltid (fel form kastar även när knappen inte kan ritas),
  // men knappen finns bara när det finns en bottenrad, ett plus att öppna och en lista utöver TALK: se `flytandeSkapa` i JSDoc.
  const flytandePa = flytandeSkapaPa(flytandeSkapa, activeHref);
  const flytandeMojlig = flytandePa && !utanBottenrad && !detaljAktiv && bottenPlus && Boolean(talk) && skapaListaUtomTalk;
  /** @type {((href: string, event: any) => void) | undefined} */
  const bottenNavigera = hemgrupp && grupper
    ? (href, event) => {
        // Bara om hemgruppen inte redan är aktiv: en app som väljer den själv på översikten ska inte få ett andra val (och en andra navigering).
        if (grupper.aktiv !== hemgrupp) grupper.onValj(hemgrupp);
        onNavigate?.(href, event);
      }
    : onNavigate;
  const aktivGrupp = grupper && !iOversikt ? grupper.lista.find((g) => g.id === grupper.aktiv) : undefined;
  const gruppUndertext = aktivGrupp ? text(aktivGrupp.namn, grupperSprak).toLocaleUpperCase(grupperSprak) : undefined;
  const markesHref = harFasta && fasta.hem ? fasta.hem.href : "/";
  const panelProp = grupper ? { panelInfalld: Boolean(grupper.infalld) } : {};
  // ⛔ 0.52.0: MED `hubbar` HETER MÄRKET DEN AKTIVA HUBBEN ("MY HUB"), om appen inte satt `brand`. Märket och listan säger då
  // samma sak om var man är, ur en och samma uppgift.
  if (hubbar) provaHubbar(hubbar);
  const markesnamn = brand === undefined && hubbar ? aktivHubbNamn(hubbar) : brand;
  const varumarke =
    markesnamn === undefined || typeof markesnamn === "string"
      ? <OpsBrand {...(markesnamn === undefined ? {} : { namn: markesnamn })} {...(gruppUndertext ? { undertext: gruppUndertext } : {})} {...panelProp} />
      : isValidElement(brand) && brand.type === OpsBrand
        ? cloneElement(/** @type {any} */ (brand), { ...(gruppUndertext ? { undertext: gruppUndertext } : {}), ...panelProp })
        : brand;
  // ⛔ 0.306.1 (cllp/lifehub.app#1239): TELEFONENS HUVUD ÄR SOM I 0.31.1, ÄVEN MED EN IKON I APPENS `OpsBrand`. 0.306.0 lät ikonen, strecket
  // och gruppens namn stå kvar uppe till vänster på telefon, och då fick knapparna till höger inte plats på 390 px. CP 2026-12-09: "Ja,
  // telefonen blir exakt som idag." Ikonen och gruppens namn hör till dator och iPad med grupplistan infälld, där panelen finns (`lg`).

  /** @param {string} href @param {any} e */
  const onActivate = (href, e) => {
    // ⛔ 0.38.0 (#194): en öppen skapa-panel hör till sidan den öppnades på, se `foregaendeAktivHref` ovan.
    if (skapaForm) stangSkapa(true, false);
    if (handelseId !== null) stangHandelse(true, false);
    // ⛔ 0.89.0: arket stängs när man går någonstans. Fliken man stod på blir vald igen, för adressen byttes inte av att arket öppnades.
    if (arkOppen) setArkOppen(false);
    if (snabbmenyer) {
      setSkapaMeny(false);
      setApparMeny(false);
    }
    if (onNavigate) onNavigate(href, e);
  };
  const flikPa = (/** @type {any} */ s) => {
    if ((snabbmenyer ? apparMeny : arkOppen) && apparHref) return s.href === apparHref;
    return harFasta ? djupAktiv(s, activeHref) : entryActive(s, activeHref);
  };

  /**
   * ⛔ AKTIV FLIK ÄR EN UNDERSTRYKNING, INTE EN FYLLD PILL.
   *
   * Den första versionen gav aktiv post `bg-accent-subtle`, alltså en ifylld
   * chip. Den läses som en KNAPP man kan trycka på, inte som "du är här", och
   * med tio poster i rad blir resultatet att man inte ser var man står. Det var
   * ordagrant vad som rapporterades: "menyn är enorm, man vet inte var man är".
   *
   * En understruken flik säger position. Det är också vad SessionStudio gör, och
   * den likheten är hela poängen med paritet: samma sak ska se likadan ut.
   *
   * ⛔ TRE LÄGEN, INTE TVÅ, och det tredje finns av ett mätt skäl.
   *
   * När antalet i raden ändras vid `lg` kan samma destination ligga i raden på
   * bred skärm och i menyn på smal. Då måste "du är här" sitta på olika ställen
   * vid olika bredder, och det går inte att uttrycka med en boolean.
   *
   * Klasserna står utskrivna i stället för att byggas, av samma skäl som
   * `OpsCard`s kantfärger: Tailwind läser källkoden som text.
   */
  /**
   * ⛔ `inline-flex` STÅR INTE HÄR, och det är inte en stilfråga.
   *
   * Först gjorde den det, och posterna utanför det smala taket fick
   * `hidden lg:inline-flex` ovanpå. De doldes aldrig. Tailwind skriver
   * `.hidden` före `.inline-flex` i utdatan, så när ett element bär båda vinner
   * den senare, och raden var lika bred som förut. Mätningen i Chromium gav
   * exakt samma 892 px efter "fixen" som före, vilket är skälet till att den
   * finns: enhetstestet såg grönt ut eftersom jsdom inte kör någon CSS alls.
   *
   * Därför äger anropsstället display-klassen, och de två kan inte krocka.
   */
  /**
   * ⛔ KLASSERNA ÄR AVLÄSTA UR SESSIONSTUDIO, INTE VALDA AV MIG.
   *
   * `apps/web/src/components/AppHeader.jsx`, flikknappen:
   *
   *   relative shrink-0 px-3 lg:px-4 py-2 text-sm font-medium whitespace-nowrap
   *   transition-all border-b-2
   *   aktiv:    border-[--color-text-primary] text-[--color-text-primary]
   *   inaktiv:  border-transparent text-[--color-text-muted]
   *             hover:text-[--color-text-secondary]
   *             hover:border-[--color-border-hover]
   *
   * Översatt till tokenkontraktet: `text-primary` är `ink`, `text-muted` är
   * `ink-muted`, `text-secondary` är `ink-secondary`, `border-hover` är
   * `line-strong`.
   *
   * ⛔ Två glidningar rättas här, och båda var mina egna:
   *   - `text-base font-semibold` skulle varit `text-sm font-medium`. Raden såg
   *     tyngre ut än förlagan.
   *   - Inaktiv flik var `text-ink-secondary` med hover till `ink`. Förlagan
   *     går från `muted` till `secondary`, alltså en svagare vila och ett
   *     svagare lyft. Min variant gjorde hela raden mörkare och lät varje flik
   *     se halvaktiv ut, vilket är precis det som gör att man inte ser var man
   *     står.
   */
  const lankKlass = (/** @type {"av"|"pa"|"pa-under-lg"} */ state) =>
    cx(
      "relative shrink-0 items-center gap-1 whitespace-nowrap border-b-2 py-2 text-etikett font-medium", // streck-ok: Understrykningen visar vald sida (information), inte en gräns mellan ytor.
      "transition-all duration-(--duration-fast) ease-standard",
      "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
      state === "pa" && "border-ink text-ink",
      state === "av" && "border-transparent text-ink-muted hover:border-line-strong hover:text-ink-secondary",
      state === "pa-under-lg" &&
        "border-ink text-ink lg:border-transparent lg:text-ink-muted lg:hover:border-line-strong lg:hover:text-ink-secondary",
    );

  // ⛔ Bara de första får plats i raden, resten hamnar i hamburgarmenyn.
  //
  // Skälet är mätt: bolag-ops har tretton destinationer, och tretton platta
  // textlänkar får inte plats på någon skärm. De klämdes ihop tills de sista
  // hamnade under temaväxlaren och två försvann helt. Ingen "smart" prioritering
  // och ingen mätning av tillgänglig bredd: appen listar sina destinationer i
  // den ordning den vill ha dem, och de första syns. Samma regel som
  // bottenraden, av samma skäl.
  //
  // ⛔ TVÅ TAL, INTE ETT, OCH DET ANDRA KOMMER UR EN MÄTNING.
  //
  // Ett enda `maxTopNav` fick raden att fungera på 1280 och spricka på 768.
  // Mätt i Chromium mot en riktig app: vid 768 px blev sidan 892 px bred,
  // alltså horisontell scroll på VARJE rutt, med länkarna och överflödesknappen
  // utanför kanten. Länkarna vägde 110 till 129 px styck, knappen ~44, varumärket och
  // temaväxlaren omkring 184 tillsammans. Tre länkar plus "Mer" får plats vid
  // 768, fyra gör det inte.
  //
  // Bytet sker i CSS vid `lg`, inte genom att mäta bredd i JavaScript. En
  // ResizeObserver hade gett samma utseende och tre nya problem: ett hopp
  // första renderingen, en rad som inte finns i markup förrän JS kört, och ett
  // test som måste låtsas ha en layout. CSS vet redan hur bred skärmen är.
  // ⛔ MED `fasta` ÄR ALLA I RADEN OCH INGET LIGGER I MENYN. Hub bär det som
  // annars hade blivit överflöd. Utan `fasta` är raden och överflödet som förut.
  const inRow = harFasta ? navLista : navLista.slice(0, maxTopNav);
  const inMenu = harFasta ? [] : navLista.slice(smaltTak);
  const aktivIndex = harFasta ? -1 : navLista.findIndex((s) => entryActive(s, activeHref));

  // Ligger den aktiva posten i menyn på BÅDA bredderna, eller bara på den
  // smala? Utan den skillnaden är ingenting markerat mellan 768 och 1024, och
  // det är exakt felet raden skulle rätta: man ser inte var man är.
  const merLage =
    aktivIndex >= maxTopNav ? "pa" : aktivIndex >= smaltTak ? "pa-under-lg" : "av";

  // ⛔ MED `meny` RITAS HAMBURGAREN ALLTID (#164, andra granskningen), inte
  // bara vid överflöd: menyn (notiser, aktivitet, Logga ut, versionen) finns
  // oavsett om navigeringen råkar rymmas. Utan `meny` är villkoret oförändrat:
  // bara nav-överflöd eller menuExtras tvingar fram knappen.
  const visaHamburgare = Boolean(meny) || inMenu.length > 0 || Boolean(menuExtras) || surfRader.length > 0;

  // ⛔ MENYNS ORDNING, en lista och inte en JSX-trädgren per yta: ramverkets
  // sektioner (Aktivitet, Inställningar, Hjälp, Notiser), appens egna länkar
  // (`meny.app`, egen rubrik), navigeringens överflödsrader (bara den gamla
  // `nav`-modellen: med `fasta` ligger modulerna i Hub och ALDRIG här),
  // `menuExtras`, Logga ut, sist versionerna. Bottenraden bygger SAMMA lista i
  // `OpsBottomNav`, så de två ytorna inte kan glida isär.
  // ⛔ PROFILRADEN ÖVERST I MENYN (cllp/lifehub.app#1343, CP 2026-12-15). I flytande läge är toppkapselns knapp Meny-ikonen, och personen står
  // som första rad: bilden och namnet, och ett tryck öppnar profilen. Den ersätter rubriken "Meny" i menyns rot (knappen heter redan Meny, och en
  // rubrik över namnet vore ett ord till utan ny information). I en undervy står rubrikraden med tillbakapilen som förut.
  // Skärmläsarnamnet är namnet plus "Min profil", så att raden säger vart den går och inte bara vem man är.
  const profilRad = flytandeNavigering ? (
    <div className="px-1 pt-1">
      <button
        type="button"
        data-ops-profilrad=""
        onClick={kor(onProfil)}
        aria-label={`${profilNamn}, ${ordet(TEXT_SKAL, "minProfil", sprak)}`}
        className={radKlass({ stor: true, py: 2 })}
      >
        <span aria-hidden="true" className="flex shrink-0 items-center">{profilInnehall}</span>
        <span aria-hidden="true" className="min-w-0 flex-1 truncate text-rubrik text-ink">{profilNamn}</span>
      </button>
    </div>
  ) : null;

  /** @type {import("./OpsMeny.jsx").MenyAvdelning[]} */
  const rotAvdelningar = [];
  if (meny) rotAvdelningar.push(...menySektioner({ sektioner: meny.sektioner ?? [], kor, visaUndervy: setAktivUndervy }));
  if (meny) {
    const app = menyAppAvdelning({ meny: { sprak, ...meny }, activeHref, onNavigate: onActivate, stang: () => stangMenyn(false), badgeText });
    if (app) rotAvdelningar.push(app);
  }
  if (inMenu.length > 0) {
    rotAvdelningar.push({
      key: "nav",
      innehall: (
        // ⛔ Egen nav med eget namn. Menyn är en lista destinationer, alltså
        // navigering, och utan namn blir den en tredje anonym `<nav>`.
        <nav aria-label={moreLabel} className="flex flex-col gap-0.5">
          {inMenu.map((s, i) => (
            <a
              key={s.href}
              href={s.href}
              onClick={(e) => {
                stangMenyn(false);
                onActivate(s.href, e);
              }}
              aria-current={entryActive(s, activeHref) ? "page" : undefined}
              // Ligger i raden vid `lg`, alltså inte också här.
              className={cx(radKlass({ active: entryActive(s, activeHref) }), smaltTak + i < maxTopNav && "lg:hidden")}
            >
              {s.icon ? (
                <span aria-hidden="true" className="flex shrink-0 items-center [&_svg]:size-4">
                  {s.icon}
                </span>
              ) : null}
              {s.label}
            </a>
          ))}
        </nav>
      ),
    });
  }
  if (menuExtras) rotAvdelningar.push({ key: "extras", innehall: <div className="flex items-center gap-0.5 px-1 py-0.5">{menuExtras}</div> });
  if (meny) rotAvdelningar.push(...menyFot({ onLoggaUt: meny.onLoggaUt, loggaUtEtikett: meny.loggaUtEtikett, loggarUtEtikett: meny.loggarUtEtikett, appVersion: meny.appVersion, utanRamverksversion: meny.utanRamverksversion, kor }));

  // ⛔ BOTTENRADENS FASTA POSTER, med Hubs barn PLATTA. `OpsBottomNav` validerar
  // `nav` med EN nivå barn, och Hub bär moduler som själva har barn. Raden ritar
  // aldrig barnen (de finns i Hub), men `entryActive` läser dem: därför platta
  // ut dem hit, så Hub lyser även när man står på en moduls undersida.
  const bottenNav = harFasta
    ? navLista.map((p, i) => (i === navLista.length - 1 ? { ...p, children: (moduler ?? []).flatMap((m) => [{ href: m.href, label: m.label }, ...(m.children ?? [])]) } : p))
    : navLista;

  // ⛔ 0.184.0: SNABBMENYNS VAL UR SAMMA FRÅGOR SOM ARKET. Fyra rader, och bara när mottagaren finns.
  // Ny grupp är med (CP 2026-11-04): utan den saknar telefonen en väg att skapa grupp.
  /** @type {Array<{ id: string, etikett: string, ikon?: string | null, ikonNod?: import("react").ReactNode, onValj: () => void }>} */
  const skapaSnabb = snabbmenyer
    ? skapaSnabbPoster({
        handelse: Boolean(skapa?.handelse),
        arende: Boolean(skapa?.arende),
        meddelande: typeof skapa?.nyttMeddelande === "function",
        grupp: typeof skapa?.grupp === "function",
        etiketter: { handelse: nyHandelseEtikett, arende: nyttArendeEtikett, meddelande: nyttMeddelandeEtikett, grupp: nyGruppEtikett },
      }).map((p) => ({
        ...p,
        onValj: () => {
          if (p.id === "handelse") {
            oppnaSkapa(
              handelseSkapare
                ? { kind: "modul", registrering: { id: "handelse", namn: nyHandelseEtikett, katalog: handelseSkapare.katalog === undefined ? "handelsetyper" : handelseSkapare.katalog, form: handelseSkapare.form } }
                : { kind: "handelse" },
            );
          } else if (p.id === "arende") oppnaSkapa({ kind: "arende" });
          else if (p.id === "grupp") oppnaSkapa({ kind: "grupp" });
          else oppnaSkapa({ kind: "meddelande" });
        },
      }))
    : [];
  // ⛔ MODULERNAS `skapa.rad` OCKSÅ I SNABBMENYN (0.234.0). CP ville ha Ny anteckning i pluset, men med `snabbmenyer` ritade skalet bara de fyra
  // fasta raderna, i pluset, långtrycket och den flytande knappen: en modul som registrerat en rad syntes i arket och aldrig här. Raderna står
  // efter de fasta, i modulordning, med samma grind (`tillaggFor`, gruppens påslagna moduler) och samma anrop som arket: `onSkapa({ grupp })`.
  // Menyn stänger först och anropar i nästa tick (`OpsSnabbmeny`, `stang("val", ...)`).
  // ⛔ 0.304.0 (cllp/lifehub.app#1232): appens egna rader (`skapa.rader`) efter de fasta och före modulernas, som i arket.
  if (snabbmenyer) {
    for (const r of skapaAppRader) {
      skapaSnabb.push({
        id: `app:${r.id}`,
        etikett: text(r.etikett, skapa?.sprak ?? sprak),
        ikon: null,
        ikonNod: r.ikon,
        onValj: () => r.onSkapa({ grupp: skapa?.aktivGrupp ?? null }),
      });
    }
    for (const t of skapaRader) {
      skapaSnabb.push({
        id: `modul:${t.modulId}:${t.id}`,
        etikett: text(t.etikett, skapa?.sprak ?? sprak),
        ikon: null,
        ikonNod: /** @type {import("react").ReactNode} */ (t.ikon),
        onValj: () => /** @type {Function} */ (t.onSkapa)({ grupp: skapa?.aktivGrupp }),
      });
    }
  }
  const apparKort = snabbmenyer && apparArk ? arkRader(apparArk.grupp ?? null, apparArk.moduler ?? []) : [];
  const apparSnabb = apparSnabbPoster(apparKort.map((r) => ({ id: r.id, href: r.href, etikett: text(r.namn, sprak) }))).map((p) => {
    const rad = apparKort.find((r) => r.id === p.id);
    return {
      ...p,
      ikonNod: /** @type {import("react").ReactNode} */ (rad?.ikon),
      onValj: () => onActivate(p.href, { preventDefault() {} }),
    };
  });

  // ⛔ MIKROFONEN NERE TILL HÖGER PÅ DATORN (cllp/lifehub.app#1351, #1360): medan den finns bär <html> `data-ops-dator-talk`, och rullytorna lämnar
  // plats för den i botten (`--talk-reserv-botten` i `tokens.css`). Rader som skrivfältet och knapprader håller sig undan den med
  // `useUndanMikrofonen`, och får veta när den kommer eller går (`MIKROFON_HANDELSE`). Inte i `main`: där hade dokumentet rullat ovanpå ytorna.
  const datorTalk = Boolean(flytandeNavigering && bottenAtgard && "talk" in bottenAtgard && bottenAtgard.talk && !utanBottenrad);
  useRotmarke("data-ops-dator-talk", datorTalk);
  useEffect(() => {
    if (typeof window !== "undefined") window.dispatchEvent(new Event(MIKROFON_HANDELSE));
  }, [datorTalk]);
  // ⛔ Sidan ligger still när ett sökfält högst upp får fokus på iPhone (cllp/lifehub.app#1315).
  useStillaVidFokus();
  // ⛔ SKALET ÄGER SPELAREN (0.102.0): ett ljud som startas i en vy spelar vidare när man byter sida, med spelraden ovanför
  // bottenraden. Se OpsSpelare.jsx.
  return (
    <OpsSpelareProvider>
    <HubbarKontext.Provider value={hubbar ?? null}>
    <AppNavigeringKontext.Provider value={onNavigate ? onActivate : null}>
    <TalkfaltKontext.Provider value={talkfaltVarde}>
    <TalkfaltDiktering.Provider value={dikteringVarde}>
    <OppnaSkapaKontext.Provider value={oppnaFranApp}>
    <OppnaHandelseKontext.Provider value={handelsepanel ? oppnaHandelse : null}>
    <RadkallorKontext.Provider value={radkallorKontrollerade}>
    <OppnaInspelningKontext.Provider value={oppnaInspelning}>
    <KanSpelaInKontext.Provider value={kanSpelaIn}>
    <OpsDetaljlageKontext.Provider value={detaljStod}>
    <OpsSkrollNavigeringKontext.Provider value={skrollNavigering.stod}>
    <OpsSkapaGenvagar mal={genvagMal}>
    <div ref={skrollNavigering.rot} data-ops-skroll-vy={skrollNavigering.aktiv ? "" : undefined} data-ops-skroll-dold={skrollNavigering.dold ? "" : undefined} data-ops-detaljlage={detaljAktiv ? "" : undefined} style={detaljAktiv ? /** @type {any} */ ({ "--bottom-nav-h": "0px", "--bottom-nav-overhang": "0px", "--flytande-skapa-h": "0px" }) : undefined} className="min-h-dvh bg-canvas">
      {/* ⛔ 0.31.2 (CP 2026-09-29 22:33, appen på hemskärmen, iOS standalone med `viewport-fit=cover` och `black-translucent`): HEADERN
          BÖRJAR VID SKÄRMENS ÖVERKANT OCH BÄR SJÄLV DEN SÄKRA ZONEN SOM PADDING (`top-0`, `pt-(--safe-top)`). Före 0.31.2 var den
          `top-(--safe-top)` utan padding: den satt 47 px NED, och remsan ovanför, statusfältets höjd, var otäckt, så sidan
          rullade förbi bakom klockan och headern såg ut att flyta. `check-skalyta` avsnitt 21 emulerar zonerna (`--safe-top: 47px`)
          och mäter att headern börjar vid y = 0. Övriga fasta ytor räknar redan `safe-top + topbar-height`, det är headerns nya höjd. */}
      {/* ⛔ cllp/lifehub.app#1351 (CP 2026-12-15, beslutet ca 09.50): MED DEN FLYTANDE RADEN ÄR TOPPRADEN INGET BAND. Bara kapslarna (gruppknappen och
          klungan till höger) ligger som glas ovanpå sidan, och mellan dem ritas ingenting. Har sidan rullats täcks ytan bakom huvudet och tonar ut
          på `--toning-langd` under det (`data-ops-toppton`), så att det som rullat upp inte står under kapslarna. I startläget syns ingen toning. */}
      {detaljAktiv && detalj ? <OpsDetaljRad detalj={detalj} /> : (
      <header data-ops-topprad="" data-ops-rullad={flytandeNavigering && sidanRullad ? "" : undefined} className={cx("sticky top-0 pt-(--safe-top)", flytandeNavigering ? "bg-transparent" : "border-b border-transparent bg-surface", snabbmenyer && skapaMeny ? "z-(--z-dropdown)" : "z-(--z-chrome)")}>
        {flytandeNavigering ? <div data-ops-toppton="" aria-hidden="true" className="ops-toppton pointer-events-none absolute inset-x-0 top-0 -z-10" /> : null}
        {/*
          ⛔ TRE KOLUMNER PÅ md+, TVÅ UNDER.

          Brand vänster, primärflikar mitt i headern, åtgärder + hamburgare
          höger — samma upplägg som SessionStudio. En `flex-1`-nav vänsterjusterar
          flikarna mot varumärket. Grid med `1fr auto 1fr` håller mitten mitt
          utan att absolutpositionera över åtgärderna.

          ⛔ Under md är nav `display:none` och FÖRSVINNER UR GRIDEN. Med tre
          kolumner (`1fr auto 1fr`) landade då actions i mitten-`auto` och
          höger-`1fr` blev tom — ikonerna mitt i headern med lucka till höger
          (bolag-ops mobil). Därför: `1fr auto` under md (brand | actions),
          tre kolumner från md.

          ⛔ #167: `h-(--topbar-height)` I STÄLLET FÖR `py-2`. SessionStudios
          toppradshöjd är fast, 56 px (`AppHeader.jsx:169`, `h-14`), inte
          innehållsstyrd. Talet bor i tokens.css `--topbar-height`
          (`tokens/sessionstudio-profil.json` "topprad"), inte här.
        */}
        <div ref={toppradRef} data-topprad-tak={toppradTak ?? undefined} className="mx-auto flex h-(--topbar-height) max-w-7xl items-center gap-3 px-4">
          {/*
            ⛔ #161: INGEN BREDD HÄR. `OpsBrand` sätter SIN EGEN bredd ur
            `--logo-bredd`/`--logo-bredd-infalld` när `panelInfalld` är
            given (se `varumarke` ovan och `OpsBrand`s filhuvud), och en
            bredd på den här cellen OCKSÅ hade varit en TREDJE plats att
            synka mot `--panel-bredd`/`--panel-bredd-infalld`, den panelen
            själv redan äger (`OpsGruppanel`). Cellen är bara en flex-rad.
          */}
          <div className="flex min-w-0 shrink-0 items-center gap-2">
            {/* ⛔ 0.30.1: INGEN `px-1`. Märkesrutan ska stå på panelens vänsterkant
                (SS `AppHeader.jsx:173`, loggan i en ruta utan egen luft), och 4 px
                padding på länken flyttade den 4 px in. Fokusringen ritas ändå
                utanför med `outline-offset-2`. */}
            {/* ⛔ 0.31.1: UNDER `md` RITAS MÄRKET INTE ALLS när `grupper` finns. Gruppväxlaren (ikonen) står längst till vänster i
                stället (CP 2026-09-29 18:40: "Header i mobil skall vi ta bort texten helt"). Startsidan nås ur bottenraden.
                Utan `grupper` finns ingen växlare att ersätta märket med, och monogrammet står kvar som förut.
                ⛔ 0.62.0 (bolag-ops#565): då är länken minst 44x44 under `md` (monogrammet är 40), mätt med elementFromPoint i
                `check-skalyta` 6b. ⛔ 0.87.0 (#262): med `grupper` väntar ordmärket till `lg`, där panelen finns och
                180 px ryms. Mellan `md` och `lg` tog märket plus växlare med namn den plats flikarna behöver. */}
            <a
              // ⛔ cllp/lifehub.app#1743: med Hem som flik leder märket dit fliken gör, till gruppen man står i. "/" är den egna gruppens start,
              // och ett tryck på märket hade då bytt grupp utan att säga det.
              href={markesHref}
              onClick={(e) => onActivate(markesHref, e)}
              className={cx(
                "shrink-0 rounded-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                iOversikt
                  ? "hidden"
                  : grupper
                    ? "hidden lg:flex lg:items-center lg:gap-2"
                    : "flex min-h-11 min-w-11 items-center md:block md:min-h-0 md:min-w-0",
              )}
            >
              {varumarke}
            </a>
            {/* ⛔ #727: HÄR STOD HEMIKONEN (0.138.0 till 0.311.0). Den står nu först bland ikonerna till höger, se `hemKnapp` nedan. */}
            {/* ⛔ 0.289.0: HÄR STOD HUBBMENYN (0.52.0), en chevron vid märket. Den står i profilen nu, se `OpsHubbar.jsx`. */}
            {/*
              ⛔ #161: GRUPPVÄXLAREN, UNDER 1024 PX. Från `lg` tar panelen över
              (kolumnen ovan), så knappen här döljs där i stället för att ge
              TVÅ vägar att byta grupp på samma sida. Se `OpsGruppanel`s
              filhuvud för varför den delar sina rader men inte sin brytpunkt
              med `OpsPanel`.
            */}
            {grupper ? (
              <GenvagRam nyckel="grupp" hogerklick ikon={grupper.etikett ?? ordet(ORD_SKALORD, "bytGrupp", sprak)} tips={false} className={cx(iOversikt ? "min-w-0" : "min-w-0 lg:hidden", flytandeNavigering ? "ops-glas rounded-card p-0.5" : harHemflik && SMALARE_GRUPPNAMN)}>
                {/* ⛔ 0.139.0: RADEN ÖVERSIKT RITAS BARA NÄR HEMIKONEN INTE GÖR DET. I en grupp (`grupper.oversikt` given och inte `aktiv`) är hemikonen i
                    huvudet vägen till Översikten (0.138.0), och en rad i växlaren ovanför hemgruppens egen var en andra väg till samma plats. I översikten är
                    växlarens knapp hemikonen och `oversikt` behövs för dess namn, så där skickas den in som förut.
                    ⛔ 0.227.0: MED `grupper.hem` GÅR HUSET TILL GRUPPENS START, och då är raden vägen till Översikten: den ritas alltid.
                    ⛔ 0.229.4: RADEN STÅR NU ALLTID NÄR `grupper.oversikt` FINNS. CP 2026-11-15, med två skärmbilder av Byt grupp: "I vissa lägen kommer
                    ikonen Overview upp ... men inte alltid." Appen ger `hem` bara utanför gruppens start, så raden kom och gick med sidan man stod på.
                    En rad som syns ibland läses som slump. Två vägar till Översikten (huset och raden) kostar mindre än en växlare som byter form. */}
                {/* ⛔ 0.267.0: RADEN ÖVERSIKT ÄR BORTA UR VÄXLAREN (cllp/lifehub.app#941). CP 2026-11-22: "översikten visas över grupplistan dubbelt.
                    Den finnns både där och uppe i header raden. DEn skall ju bara finnas i headerraden tycker jag." Och 2026-11-27: "Översikten är ju redan på
                    hem ikonernas hem. Behövs ingen till ikon. Hem knappen går till gruppens hem." Översikten nås med huset i den egna gruppen, vars hem den är.
                    Det ersätter 0.229.4 (raden alltid). I översiktsläget (`aktiv`) skickas `oversikt` in som förut: där är växlarens knapp hemikonen och
                    behöver namnet, och raden står vald. */}
                <OpsGruppvaxlare
                  oversikt={iOversikt ? grupper.oversikt : undefined}
                  grupper={grupper.lista}
                  aktiv={grupper.aktiv}
                  onValj={grupper.onValj}
                  sprak={grupperSprak}
                  listEtikett={grupper.listEtikett}
                  ingenGruppEtikett={grupper.ingenGruppEtikett}
                  tomText={grupper.tomText}
                  rollNamn={grupper.rollNamn}
                  etikett={grupper.etikett}
                  nuEtikett={grupper.nuEtikett}
                  onRedigera={grupperOnRedigera}
                  panel={{ oppen: gruppanelOppen, onOppen: setGruppanelOppen }}
                />
              </GenvagRam>
            ) : null}
          </div>

          {/* Bred skärm: länkarna centrerade. Smal: bottenraden nedan. */}
          {/* ⛔ 0.30.1: FLEX OCH INTE GRID, SOM SS (`AppHeader.jsx:194`, `flex-1 justify-center`).
              Med `1fr auto 1fr` stod flikarna mitt på SIDAN och rörde sig aldrig; i SS ligger de mitt i
              det som är kvar EFTER loggan, så de följer med när loggan går från 180 till 40 px.
              Under `md` tar luckan (`flex-1`) den plats flikarna lämnar, så åtgärderna hamnar till höger. */}
          <nav aria-label={navLabel} className={cx("hidden min-w-0 flex-1 items-center justify-center gap-1", !iOversikt && "md:flex")}>
            {inRow.map((s, i) => (
              <RowEntry
                key={s.href}
                entry={s}
                active={flikPa(s)}
                activeHref={activeHref}
                onActivate={onActivate}
                badgeText={badgeText}
                submenuLabel={submenuLabel}
                fyra={harHemflik}
                arkKnapp={apparArk && (!snabbmenyer || flytandeNavigering) && s.href === apparHref ? { oppen: arkOppen, onOppen: setArkOppen } : null}
                alla={harFasta && s.href === fasta.hub.href ? { etikett: ordet(ORD_OPSAPPARARK, "allaAppar", sprak), href: fasta.hub.href } : null}
                classes={cx(
                  lankKlass(flikPa(s) ? "pa" : "av"),
                  // Utanför det som får plats vid 768: finns i menyn i stället,
                  // och `display:none` tar bort den ur uppläsningen också, så
                  // ingen möter samma destination två gånger.
                  i >= smaltTak ? "hidden lg:inline-flex" : "inline-flex",
                )}
              />
            ))}
          </nav>

          {/*
            ⛔ Hamburgaren LIGGER EFTER actions, längst till höger.
            Inte inne i den centrerade nav-klustret och inte före temaväxlaren.
            SessionStudio: sök/tema/… sedan hamburgare sist.

            ⛔ gap-0.5, inte gap-1/gap-2. Klustret är 44 px-ikonknappar;
            CP ville dem tätare än gap-1 på desktop (bolag-ops header polish).
          */}
          <div data-ops-toppkapsel={flytandeNavigering ? "" : undefined} className={cx("ml-auto flex shrink-0 items-center gap-0.5", flytandeNavigering && "ops-glas rounded-full px-1")}>
            {/* ⛔ 0.60.0: PLUSSET LIGGER FÖRST I KLUSTRET, FÖRE actions, avataren
                och hamburgaren. CP 2026-10-05: "Kan man göra +et sådär
                framträdande som det är på mobil. Samma position men större och
                framträdande. Kanske skall ligga längst till vänster av ikonerna
                i topraden till höger?"
                Historik: #168 la det EFTER actions OCH FÖRE avataren, som i
                SessionStudio (`ss-skapa-meny.png`: växlare, expandera, sök,
                PLUS, avatar, hamburgare). Platsen byttes för att plusset är
                huvudåtgärden och ska vara det första ögat möter i klustret.
                Ett tryck öppnar en popover med listan, aldrig en yta inuti
                sidan; en rad öppnar en RIKTIG `OpsModal`, se filhuvudets
                ärende (#168). */}
            {/* ⛔ FRÅN 768 PX ALLTID HÄR (cllp/lifehub.app#1343, CP 2026-12-15: "Ibland är +:et i huvudmenyn, och ibland längst ner"). I flytande
                läge gömdes plusset på alla bredder på de vyer som har den flytande knappen, och den ritades då nere till höger också på dator.
                Nu ritas plusset alltid, och bara under md göms det när den flytande knappen (som bara finns på telefonen) står i dess ställe. */}
            {visaSkapaKnapp && !iOversikt ? (
              snabbmenyer ? (
                <button
                  type="button"
                  data-ops-skapa-knapp=""
                  aria-label={skapaMeny ? closeLabel : skapaLabel}
                  aria-expanded={skapaMeny}
                  aria-haspopup="dialog"
                  onClick={() => {
                    setApparMeny(false);
                    setSkapaMeny((v) => !v);
                  }}
                  className={huvudPlusKlass({ synligMobil: !bottenPlus && !(flytandeNavigering && flytandeMojlig), aktiv: skapaMeny })}
                >
                  {skapaMeny ? <KryssIkon size={24} /> : <PlusIkon size={24} />}
                </button>
              ) : (
              <Popover.Root open={skapaOppen} onOpenChange={setSkapaOppen}>
                {/*
                  ⛔ FRÅN 0.60.0 EN FYLLD ACCENTCIRKEL PÅ DATOR (md och uppåt),
                  40 px med 24 px plus och 44 px träffyta (`huvudPlusKlass`).
                  CP 2026-10-05: "Kan man göra +et sådär framträdande som det
                  är på mobil. Samma position men större och framträdande."
                  HISTORIK, BEHÅLLEN FÖR SKÄLETS SKULL: 0.30.0 (#173) gjorde
                  plusset till en dämpad 36 px cirkel som SessionStudios
                  (`AppHeader.jsx:376`: `p-2 rounded-full`, dämpad ikon,
                  `hover:bg-card`, `bg-card text-accent` medan menyn är öppen).
                  Före det var det en 32 px accentfylld cirkel, och den
                  "skrek" bland likar och gav tre olika höjder i samma rad.
                  Det som ändrats är inte slutsatsen utan förutsättningen:
                  plusset är huvudåtgärden, inte en ikon bland ikoner, och
                  CP vill att det syns som bottenradens plus gör på mobil.
                  Under `md` är cirkeln den dämpade 36 px som förut, när ingen
                  bottenrad har ett eget plus.

                  ⛔ INTE `asChild` RUNT `OpsButton` (#168, andra granskningen).
                  `OpsButton` är en vanlig funktionskomponent utan `forwardRef`
                  (den är ett STÄNGT API med flit), och Radix `asChild` behöver
                  barnets `ref` för att POSITIONERA popovern. Trigger ritar sitt
                  EGET `<button>`.

                  ⛔ GÖMD I MOBIL NÄR BOTTENRADENS PLUS FINNS: ett plus per yta.
                  `hidden md:inline-flex`, aldrig `inline-flex` ovanpå `hidden`
                  (se `huvudknappKlass`).
                */}
                <Popover.Trigger
                  aria-label={skapaLabel}
                  className={huvudPlusKlass({ synligMobil: !bottenPlus && !(flytandeNavigering && flytandeMojlig), aktiv: skapaOppen })}
                >
                  <PlusIkon size={24} />
                </Popover.Trigger>
                <Popover.Portal>
                  {/*
                    ⛔ MÄTT UR SESSIONSTUDIO (#168, andra granskningen), inte
                    gissat: `apps/web/src/components/AppHeader.jsx`, create-
                    menyns rader ("Ny session" m.fl.):
                      - Popoverns bredd: `w-56` (14rem, 224 px)
                      - Popoverns padding: `py-1.5` (6 px topp/botten)
                      - Radens padding: `px-4 py-2.5` (16 px / 10 px)
                      - Avstånd ikon-ord: `gap-3` (12 px)
                      - Ikon: `w-4.5 h-4.5` (18 px), accent
                      - Ord: `text-sm font-medium`, accent
                      - Yta: `bg-surface`, `rounded-[var(--radius)]`, skugga,
                        `border` (0.30.0: `radBehallare`, se dess filhuvud)
                  */}
                  <Popover.Content
                    align="end"
                    sideOffset={4}
                    className={cx("z-(--z-dropdown) w-56 max-w-[calc(100vw-1.5rem)] overflow-hidden py-1.5", radBehallare())}
                  >
                    {renderSkapaLista(
                      (form) => {
                        setSkapaOppen(false);
                        oppnaSkapa(form);
                      },
                      () => setSkapaOppen(false),
                      // ⛔ UTAN BOTTENPLUS ÄR RADEN DEN ENDA VÄGEN UNDER md (0.78.1, #302).
                      // Mikrofonknappen i huvudet är gömd under md. Med fasta har bottenraden
                      // pluset, och då är raden borta här: mikrofonen på bred skärm gör samma sak.
                      { talkRad: !bottenPlus },
                    )}
                  </Popover.Content>
                </Popover.Portal>
              </Popover.Root>
              )
            ) : null}
            {/* ⛔ TALK FÅR EN EGEN KNAPP PÅ DATOR (#276). CP 2026-10-06 21:37, med en skärmbild av Skapa-menyn: "TALK
                förtjänar en egen knapp i web. Och i mobil vet vi ju hur den skall sitta." På dator tog TALK två klick
                (plusset, sedan raden). Knappen ligger direkt efter plusset, och den gör EXAKT det raden gör: samma form
                till `oppnaSkapa`, alltså `talkStyr.direkt()`. Raden i huvudets plus är borta sedan 0.78.0.
                ⛔ BARA FRÅN `md` (`hidden md:inline-flex`, en klass, se `huvudknappKlass`). Mobilen har redan sin väg:
                bottenradens mittknapp är en mikrofon (0.103.0). En andra mikrofon i mobilens huvud hade gett två vägar på samma skärm.
                ⛔ Inte `talkStyr.knapp`: de händelserna är plussets, där ett vanligt tryck är Skapa och bara ett
                långtryck spelar in. Här är ett vanligt tryck inspelningen.
                ⛔ LÄGET SYNS: tänd (`aktiv`) medan den lyssnar eller skickar, och namnet säger samma sak för den som
                lyssnar (`talkKnappNamn`). Utan `talk` ritas ingen knapp: en mikrofon utan mottagare hade tappat det man sade. */}
            {talk && !iOversikt && !flytandeNavigering ? (
              <OpsTooltip content={talkKnappNamn(talkStyr.laddar ? "startar" : talkStyr.lage, sprak)} side="bottom">
                {/* ⛔ 0.231.0: KNAPPEN STÅR OVANFÖR EN ÖPPEN PANEL (cllp/ops-framework#602, CP 2026-11-15 "Snyggt kör på skissen"). En modal panel
                    (`PanelDialog`) börjar under huvudet, och tre saker låter knappen fungera medan den är öppen: `OVANFOR_PANEL` (ett tryck här stänger
                    inte panelen), `pointer-events-auto` (Radix sätter `none` på <body> medan en modal är öppen) och `aria-live="off"` (Radix döljer allt
                    utanför en modal med `aria-hidden` UTOM element med `aria-live`; `off` är en knapps förval och ändrar inget annat). Fältet där
                    markören står i panelen fångas vid `pointerdown`, före fokusbytet, som förut. Mätt i check-skalyta avsnitt 67. */}
                <button
                  type="button"
                  data-talk-huvud={talkStyr.lage}
                  {...{ [OVANFOR_PANEL]: "" }}
                  aria-live="off"
                  aria-label={talkKnappNamn(talkStyr.laddar ? "startar" : talkStyr.lage, sprak)}
                  // ⛔ (cllp/ops-framework#677) Röstdelen hämtas efter trycket. Så länge den kommer väntar knappen: snurran, `aria-busy` och "TALK, startar".
                  aria-busy={talkStyr.laddar || undefined}
                  onClick={() => oppnaSkapa(TALK_FORM)}
                  className={cx(
                    huvudTalkKlass({
                      aktiv: talkStyr.lage === "haller" || talkStyr.lage === "lyssnar" || talkStyr.lage === "skickar" || talkStyr.lage === "hort" || talkStyr.lage === "rost" || talkStyr.lage === "sparat",
                    }),
                    "pointer-events-auto",
                  )}
                >
                  {talkStyr.laddar ? <OpsSpinner size="md" decorative /> : <MikrofonIkon size={24} />}
                </button>
              </OpsTooltip>
            ) : null}
            {/* ⛔ #727: HUSET STÅR FÖRST BLAND IKONERNA TILL HÖGER, ALLTID (CP 2026-12-10, "Kör på 2", skissen `hemknappen-v1.0.png` variant 2).
                Före åtgärderna, efter plusset och TALK, som på telefonen står i bottenraden. Det byter aldrig plats och döljs aldrig när
                appen ger `grupper`, och gruppikonen står ensam längst till vänster. Se `HemKnapp` om vart ett tryck går. */}
            {flytandeNavigering ? null : hemKnapp}
            {iOversikt ? null : atgarderIHuvud}
            {/* ⛔ Efter actions och FÖRE hamburgaren. Kontot är personens egen
                yta och hör ihop med appens åtgärder; hamburgaren är resten av
                navigeringen och ligger ytterst. Se noten vid propen. */}
            {flytandeNavigering ? null : anvandare}
            {/* ⛔ Hamburgaren syns också när nav ryms men menuExtras eller
                meny finns, annars blir tema/helskärm/menyn oåtkomliga på md+. */}
            {visaHamburgare || flytandeNavigering ? (
              <Popover.Root open={merOppen} onOpenChange={stangMenyn}>
                <Popover.Trigger
                  {...toppMenyLang.handelser}
                  aria-keyshortcuts={toppMenyLang.aktiv ? toppMenyLang.kortkommando : undefined}
                  data-langtryck={toppMenyLang.aktiv ? "" : undefined}
                  className={cx(
                    toppMenyLang.aktiv && LANGTRYCK_KLASS,
                    toppMenyLang.aktiv && LANGTRYCK_SYNS,
                    // ⛔ INGEN bar `inline-flex` här. Tailwind skriver `.hidden`
                    // före `.inline-flex` i CSS:et, så när båda sitter på
                    // knappen vinner den senare och hamburgaren syns PÅ MOBIL
                    // parallellt med bottenradens Meny (bolag-ops). Display
                    // ägs av `hidden md:inline-flex` ensam.
                    // ⛔ 0.30.0: EN CIRKEL, 36 px synlig och 44 px träffyta, som
                    // SessionStudio (`AppHeader.jsx:494`), se `huvudknappKlass`.
                    huvudknappKlass({ visning: flytandeNavigering ? "inline-flex" : "hidden md:inline-flex", aktiv: merOppen }),
                    // "Du är här" på en överflödespost: mörkare ikon, ingen platta.
                    !merOppen && merLage === "pa" && "text-ink",
                    !merOppen && merLage === "pa-under-lg" && "text-ink lg:text-ink-muted",
                    // Ryms allt i raden vid `lg` finns ingen meny att öppna där,
                    // utom när menuExtras eller meny tvingar fram den.
                    navLista.length <= maxTopNav && !menuExtras && !meny && "lg:hidden",
                  )}
                  // ⛔ Ingen siffra i namnet. Antalet bakom knappen beror på
                  // skärmbredden, och ett tal som bara stämmer ibland är värre
                  // än inget tal.
                  aria-label={
                    flytandeNavigering ? menuLabel : inMenu.length
                      ? `${moreLabel}, ${ordet(TEXT_SKAL, "flerDestinationer", sprak)}`
                      : `${moreLabel}, ${ordet(TEXT_SKAL, "flerAtgarder", sprak)}`
                  }
                >
                  {/* ⛔ cllp/lifehub.app#1343: MENY-IKONEN ÄVEN I FLYTANDE LÄGE. Profilbilden stod här (#1313) och lästes som "min profil".
                      Bilden och namnet står nu överst i menyn, se `profilRad`. */}
                  <MenuIcon size={24} />
                </Popover.Trigger>
                <Popover.Portal>
                  <Popover.Content
                    ref={menyYta}
                    style={aktivUndervy ? { height: menyHojd } : undefined}
                    align="end"
                    sideOffset={4}
                    // ⛔ cllp/lifehub.app#1343: i flytande läge står profilraden där rubriken "Meny" stod, så panelen får sitt namn här i stället.
                    aria-label={flytandeNavigering ? (meny?.rubrik ?? menuLabel) : undefined}
                    className={cx(
                      // ⛔ 0.31.0 (CP: "Aktivitet ... modalen blir superbred. Skall vara samma som i dropdown så det inte
                      // känns hackigt"): MENYN HAR EN BREDD, INTE EN INNEHÅLLSBREDD. Före 0.31.0 var den `min-w-52` och
                      // växte med det bredaste som ritades, så en undervy med en lång rad gjorde ytan till en bred ruta.
                      // SS `AppHeader.jsx:514` är `w-80` (320 px), och undervyn ritas i samma ruta. Utan `meny` är det
                      // fortfarande den rena överflödsmenyn, som är innehållsstyrd.
                      "z-(--z-dropdown) max-w-[calc(100vw-1.5rem)] overflow-hidden",
                      // ⛔ HÖJDEN FÖLJER RADERNA (cllp/lifehub.app#1856), med taket: fönstret minus toppraden, högst 32 rem. Menyn hade en fast höjd
                      // (0.31.2), så fem rader stod överst i en halvtom panel. Skälet till den fasta höjden står kvar (CP 2026-09-29: "Se till att
                      // aktivitetspanelen blir lika hög som menyn så den inte hoppar"): en undervy får den höjd menyn just hade (`menyHojd`).
                      // En undervy med `undervyHojd: "innehall"` får sin egen höjd (cllp/lifehub.app#1343).
                      meny ? "flex max-h-[min(32rem,calc(100dvh-var(--safe-top)-var(--topbar-height)-1.5rem))] w-80 flex-col" : "min-w-52",
                      radBehallare(),
                    )}
                  >
                    {/* ⛔ RUBRIKEN STÅR EN GÅNG, ÖVERST, SAMMA FORM SOM GAMLA
                        `OpsMeny` (mätt i SessionStudio: ett `<h2>` med "Meny",
                        inget namn eller e-post bredvid). Bara med `meny`: utan
                        den är detta fortfarande den rena överflödsmenyn, som
                        aldrig hade en rubrik.
                        ⛔ #166: I EN UNDERVY VISAR SAMMA RAD EN TILLBAKAPIL +
                        radens EGEN etikett i stället, se `MenyRubrikRad`. Det är
                        SAMMA `Popover.Content`, alltså SAMMA panel, som
                        `ss-jamfor-ss-meny.png` (mät: raden byts, den öppnas
                        inte i en ny yta). */}
                    {flytandeNavigering && !aktivUndervy ? profilRad : meny ? (
                      <MenyRubrikRad
                        className="px-3 pt-3 pb-1"
                        rubrik={aktivUndervy ? aktivUndervy.etikett : (meny.rubrik ?? ordet(ORD_SKALORD, "meny", sprak))}
                        onBack={aktivUndervy ? () => setAktivUndervy(null) : undefined}
                        action={aktivUndervy ? aktivUndervy.undervyAction : undefined}
                      />
                    ) : null}
                    {meny && aktivUndervy ? (
                      // ⛔ UNDERVYNS INNEHÅLL ERSÄTTER RESTEN AV MENYN (#166):
                      // sektioner, nav-överflöd, menuExtras och Logga ut hör
                      // till ROTEN, inte till en undervy man just öppnat.
                      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pt-1 pb-2">
                        {aktivUndervy.undervy}
                      </div>
                    ) : null}
                    {/* ⛔ 0.30.0: ALLT I ROTEN GÅR GENOM `MenyAvdelningar`, som
                        ritar EN avgränsare mellan varje par och ingen före den
                        första. Se dess filhuvud för felet (två linjer på varandra). */}
                    {!aktivUndervy ? (
                      <div className={cx(meny && "min-h-0 flex-1 overflow-y-auto overscroll-contain")}>
                        {/* ⛔ Bara mellan md och lg (0.87.0, #262). `hidden md:flex lg:hidden`, en display-klass per
                            läge: en ovillkorlig `flex` bredvid `hidden` vinner i Tailwind och raden syns överallt. */}
                        {surfRader.length > 0 ? (
                          <nav aria-label={moreLabel} className="hidden flex-col gap-0.5 p-1 md:flex lg:hidden">
                            {surfRader.map((s) => (
                              <a
                                key={s.href}
                                href={s.href}
                                onClick={(e) => {
                                  stangMenyn(false);
                                  onActivate(s.href, e);
                                }}
                                className={radKlass()}
                              >
                                {s.icon ? (
                                  <span aria-hidden="true" className="flex shrink-0 items-center [&_svg]:size-4">
                                    {s.icon}
                                  </span>
                                ) : null}
                                <span className="min-w-0 flex-1 truncate">{s.label}</span>
                              </a>
                            ))}
                          </nav>
                        ) : null}
                        <MenyAvdelningar avdelningar={rotAvdelningar} />
                      </div>
                    ) : null}
                  </Popover.Content>
                </Popover.Portal>
              </Popover.Root>
            ) : null}
          </div>
        </div>
      </header>
      )}

      {/*
        ⛔ #161, ANDRA GRANSKNINGEN: PANELEN BÖRJAR UNDER TOPPRADEN, INTE
        BREDVID DEN. SessionStudio (App.jsx:1364-1367): headern spänner hela
        bredden, och under den ligger `<AppSidebar>` och innehållet som två
        flex-barn i samma rad. Första utkastet lade panelen bredvid header
        och main (full höjd), så loggan hamnade till höger om panelen i
        stället för ovanför den. CP: "Var noga med utfälld och infällt läge
        och vad som händer med logotypen." Loggrutan i headern (180/40 px,
        `--logo-bredd*`) står nu rakt ovanför panelen (184/44 px,
        `--panel-bredd*`), samma 4 px-skillnad som i förebilden.
        Panelen är sticky under toppraden och tar viewportens resterande höjd.
      */}
      {/* ⛔ 0.30.1: SAMMA BEHÅLLARE SOM TOPPRADEN (`mx-auto max-w-7xl`) NÄR PANELEN FINNS. SS `App.jsx:1364`:
          headern och panelen ligger i samma `max-w-[1400px] mx-auto`. Utan den låg panelen vid fönstrets
          kant och märket i den centrerade toppraden: 157 px isär vid 1600. */}
      <div className={cx(grupper && "mx-auto max-w-7xl lg:flex")}>
        {/* ⛔ 0.34.0: PANELENS HÖJD ÄR FÖNSTRET MINUS HUVUDET, OCH HUVUDET ÄR SÄKER ZON PLUS 56 PLUS SIN KANT PÅ 1 PX. Före 0.34.0 drogs
            bara 56 ifrån, så varje sida med gruppanelen var 1 px (plus den säkra zonen) högre än fönstret och rullade. Det syntes inte
            på en lång sida, men på Meddelanden (som fyller fönstret) gav det en rullning och en rullningslist. Mätt i check-skalyta avsnitt 29. */}
        {grupper && !iOversikt ? (
          <div className="hidden shrink-0 lg:sticky lg:z-(--z-sticky-header) lg:top-[calc(var(--safe-top)+var(--topbar-height))] lg:block lg:h-[calc(100dvh-var(--safe-top)-var(--topbar-height)-1px)] lg:pl-4 lg:pt-5">
            <OpsGruppanel
              // ⛔ 0.267.0: ingen rad Översikt i panelen heller (cllp/lifehub.app#941), samma som växlaren. Panelen ritas bara utanför översiktsläget.
              grupper={grupper.lista}
              aktiv={grupper.aktiv}
              onValj={grupper.onValj}
              onSkapa={grupperOnSkapa}
              extraRader={grupper.extraRader}
              onInfo={grupper.onInfo}
              onRedigera={grupperOnRedigera}
              infalld={grupper.infalld}
              onInfalld={grupper.onInfalld}
              sprak={grupperSprak}
              listEtikett={grupper.listEtikett}
              skapaEtikett={grupper.skapaEtikett}
              tomText={grupper.tomText}
              kollapsaEtikett={grupper.kollapsaEtikett}
              fallUtEtikett={grupper.fallUtEtikett}
              rollNamn={grupper.rollNamn}
              medlemmarEtikett={grupper.medlemmarEtikett}
              flerAvatarerEtikett={grupper.flerAvatarerEtikett}
            />
          </div>
        ) : null}

        <div className="min-w-0 flex-1">

      {/* `padding-bottom` lika med bottenradens höjd plus säker yta, men bara
          under md där baren finns. Utan den ligger sista kortet under baren, och
          det upptäcks först när någon inte hittar sin sista rad. */}
      {/* ⛔ 0.176.0: `--flytande-skapa-h` är knappens höjd plus luft medan den syns (`OpsFlytandeSkapa`), annars 0. Under 768 px bara, där knappen finns. */}
      <main className={bottenradBorta ? "pb-[calc(var(--safe-bottom)+var(--spelrad-h,0px))] md:pb-(--spelrad-h,0px)" : "pb-[calc(var(--bottom-nav-h)+var(--safe-bottom)+var(--spelrad-h,0px)+var(--flytande-skapa-h,0px))] md:pb-(--spelrad-h,0px)"}>
        {/* ⛔ #159: ALLTID PÅ, se OpsFelgrans filhuvud. Ingen prop stänger av den. */}
        <OpsFelgrans felmottagare={felmottagare} rubrik={felRubrik} beskrivning={felBeskrivning} laddaOmEtikett={laddaOmEtikett}>
          {/* ⛔ 0.31.0: APPENS VY ÄR KVAR I DOM:EN, DOLD, medan skapa-panelen visas. Tillbaka återställer då exakt vyn man kom
              från (filter, rullning, ifyllda fält) i stället för att appen ritar om den från noll. */}
          <div hidden={skapaPanelSyns || handelsePanelSyns}>{children}</div>
        </OpsFelgrans>
        {handelsePanelSyns && handelsepanel ? <HandelsepanelRitare key={handelseId} rita={handelsepanel.rita} id={/** @type {string} */ (handelseId)} onTillbaka={() => stangHandelse()} /> : null}
        {skapaPanelSyns ? (
          <OpsSkapaPanel
            kolumn={skapaForm?.kind === "grupp" || skapaForm?.kind === "redigeragrupp" ? "smal" : "bred"}
            titel={skapaModalTitel || skapaLabel}
            onTillbaka={stangSkapa}
            tillbakaEtikett={skapa?.tillbakaEtikett}
            skapasIEtikett={skapaRadEtikett}
            skapasI={skapaForm?.kind === "modul" && !skapaRadIFormularet && !(skapaForm.redigera && !redigeraKlar) ? skapaMalNamn : null}
            onByt={skapaHarVaxlare ? () => setSkapaVaxlare(true) : undefined}
            avbrytEtikett={skapa?.avbrytEtikett}
            sparaEtikett={skapaHarFormKonsument ? skapa?.sparaEtikett : undefined}
            formId={skapaFormId}
          >
            {skapaModalInnehall}
          </OpsSkapaPanel>
        ) : null}
      </main>
        </div>
      </div>

      {/* ⛔ Botten-Mer speglar header-Mer, men får inte börja senare än barens
          tak. Med primaryAction rymmer baren 3 (OpsBottomNav); om smaltTak är 4
          skulle slice(smaltTak) hoppa över index 3 och göra den oåtkomlig under md. */}
      {/* ⛔ 0.112.0: INGEN BOTTENRAD I ÖVERSIKTEN (cllp/lifehub.app#319). Raden är gruppens, och översikten står utanför grupperna. */}
      {bottenradBorta ? null : (
      <OpsBottomNav
        flytande={flytandeNavigering}
        utanMeny={flytandeNavigering}
        nav={bottenNav}
        antalFlikar={harHemflik ? bottenNav.length : undefined}
        moreNav={flytandeNavigering ? [] : [...(harFasta ? [] : navLista.slice(Math.min(smaltTak, primaryAction ? 3 : 4))), ...(meny ? [] : flyttadeRader)]}
        activeHref={activeHref}
        // ⛔ cllp/lifehub.app#1351: ett tryck på Idag eller Kalender medan Verktyg-kortet är öppet går dit OCH stänger kortet.
        onNavigate={(/** @type {string} */ h, /** @type {any} */ e) => {
          if (arkOppen) setArkOppen(false);
          bottenNavigera?.(h, e);
        }}
        primaryAction={bottenAtgard}
        menuLabel={menuLabel}
        navLabel={bottomNavLabel}
        badgeText={badgeText}
        // ⛔ #382: skalets `sprak` når inte bottenradens ordbok via kontexten, så texten läses ur den här, ur samma tabell.
        langtryckText={forvalda(ORD_OPSBOTTOMNAV, sprak).langtryckText}
        menuExtras={flytandeNavigering ? undefined : menuExtras}
        // ⛔ #685, #727: långtrycket på Meny öppnar gruppanelen, med ett namn som skärmläsaren får som en egen knapp.
        menyLangtryck={oppnaGruppanel ? { etikett: ordet(ORD_OPSGRUPPANELGLAS, "langtryck", grupperSprak), onLangtryck: oppnaGruppanel } : undefined}
        meny={flytandeNavigering ? undefined : meny ? { sprak, ...meny, app: [...flyttadeRader, ...(meny.app ?? [])] } : meny}
        ark={apparArk && apparHref ? {
          href: apparHref,
          oppen: snabbmenyer && !flytandeNavigering ? apparMeny : arkOppen,
          onOppen: snabbmenyer && !flytandeNavigering ? (/** @type {boolean} */ v) => { setSkapaMeny(false); setApparMeny(v); } : setArkOppen,
          ...(snabbmenyer && !flytandeNavigering ? { snabbmeny: true, onTillSidan: () => onActivate(apparHref, { preventDefault() {} }) } : {}),
        } : undefined}
      />
      )}
      {/* ⛔ #727: GRUPPANELEN, samma lista, ordning och `onValj` som växlaren. Bara under `md` (panelen avgör det själv). Ett tryck på den
          grupp man står i går till gruppens hem (`grupper.hem`), och Ny grupp är samma väg som gruppanelens "Skapa grupp". */}
      {grupper ? (
        <OpsGruppanelGlasLat
          oppen={gruppanelOppen}
          onOppen={setGruppanelOppen}
          grupper={grupper.lista}
          aktiv={iOversikt ? "" : grupper.aktiv}
          onValj={grupper.onValj}
          onHem={gruppHem?.onValj}
          onSkapa={grupperOnSkapa}
          onRedigera={grupperOnRedigera}
          sprak={grupperSprak}
          rubrik={grupper.etikett}
          listEtikett={grupper.listEtikett}
          tomText={grupper.tomText}
        />
      ) : null}
      {flytandeNavigering && bottenAtgard && "talk" in bottenAtgard && bottenAtgard.talk && !bottenradBorta ? <div data-ops-flytande-talk="" {...{ [OVANFOR_PANEL]: "" }} className="pointer-events-auto fixed right-[calc(var(--safe-right)+1rem)] bottom-[calc(var(--safe-bottom)+var(--spelrad-h,0px)+1rem)] z-(--z-chrome) hidden md:block"><Huvudatgard atgard={bottenAtgard} langtryckText={forvalda(ORD_OPSBOTTOMNAV, sprak).langtryckText} flytande /></div> : null}
      {flytandeMojlig ? (
        <OpsFlytandeSkapa
          mojlig
          panelOppen={skapaPanelSyns || handelsePanelSyns || skapaBottenOppen || skapaVaxlare || arkOppen || apparMeny}
          talkLage={talkStyr.lage}
          onOppna={snabbmenyer ? () => { setApparMeny(false); setSkapaMeny((v) => !v); } : oppnaSkapaLista}
          label={skapaLabel}
          oppen={snabbmenyer && skapaMeny}
          stangEtikett={closeLabel}
        />
      ) : null}
      {snabbmenyer ? (
        <>
          <OpsSnabbmenyLat
            oppen={skapaMeny}
            onOppen={setSkapaMeny}
            variant="skapa"
            etikett={skapaLabel}
            poster={skapaSnabb}
            ankare={["[data-ops-flytande-skapa]", "[data-ops-skapa-knapp]", "[data-talk-knapp]"]}
          />
          <OpsSnabbmenyLat
            oppen={apparMeny}
            onOppen={setApparMeny}
            variant="appar"
            etikett={ordet(ORD_OPSAPPARARK, "titel", sprak)}
            poster={apparSnabb}
            tomText={ordet(ORD_OPSAPPARARK, "inga", sprak)}
            // (0.234.0) Alla verktyg överst, samma väg som långtrycket på fliken (`onTillSidan`).
            alla={apparHref ? { etikett: ordet(ORD_OPSAPPARARK, "allaAppar", sprak), onValj: () => onActivate(apparHref, { preventDefault() {} }) } : undefined}
            ankare="[data-ops-appar-knapp]"
          />
        </>
      ) : null}
      {/* Hyllan, inte en modal som täcker raden. Lagret är `--z-ark` inuti
          OpsApparArk (`arkHyllaZ`), under kromet, så pluset i bottenraden
          målar över hyllans kant. */}
      {apparArk && apparHref && (!snabbmenyer || flytandeNavigering) ? (
        <OpsApparArk
          oppen={arkOppen}
          onOppen={setArkOppen}
          moduler={apparArk.moduler}
          grupp={apparArk.grupp ?? null}
          farAndra={apparArk.farAndra}
          onOrdning={apparArk.onOrdning}
          rutmeny={apparArk.rutmeny}
          utanInstallningar={apparArk.utanInstallningar}
          utanLankar={apparArk.utanLankar}
          onSparaHuvudmeny={apparArk.onSparaHuvudmeny}
          personligaVerktyg={personligaVerktyg}
          allaHref={apparHref}
          onNavigate={onActivate}
          flytande={flytandeNavigering}
        />
      ) : null}

      {talk || inspelningsMal.length > 0 ? (
        <OpsTalk
          // ⛔ (0.252.0, #915) Medan omgången visas i fältet ritas ingen yta. Allt annat läge, också ett fel, går hit som förut.
          lage={dikteringVarde ? "vila" : talkStyr.lage}
          fel={talkStyr.fel}
          niva={talkStyr.niva}
          sekunder={talkStyr.sekunder}
          tak={talkStyr.tak}
          framsteg={talkStyr.framsteg}
          kanIgen={talkStyr.kanIgen}
          text={talkStyr.text}
          textFel={talkStyr.textFel}
          ansluterIgen={talkStyr.ansluterIgen}
          medText={talkStyr.medText}
          skickarText={talkStyr.skickarText}
          kvitto={talkStyr.kvitto}
          onAngra={talkStyr.angra}
          onSkicka={talkStyr.skickaIn}
          onAvbryt={talkStyr.avbryt}
          vy={activeHref}
          onIgen={talkStyr.igen}
          onTillatMikrofon={talkStyr.direkt}
          onInstallningar={talk?.onInstallningar}
          marke={talk?.marke}
          mal={laastTillModul ? [] : appInspelningsMal.map((m) => ({ id: m.id, etikett: m.etikett }))}
          valt={valtMal?.id ?? null}
          onValj={setValtInspelning}
          vidare={laastTillModul ? undefined : talkVidare}
          onAgent={talkStyr.medAgent ? talkStyr.agent : undefined}
          agenter={talkStyr.medAgent ? talkStyr.agenter : undefined}
          agentForval={talkStyr.medAgent ? talkStyr.agentForval : undefined}
          onAnteckning={talkStyr.medAnteckning ? talkStyr.anteckning : undefined}
          samtalet={talkStyr.samtalet}
          textVantar={talkStyr.textVantar}
          utskriftFel={talkStyr.utskriftFel}
          onSkrivUt={talkStyr.skrivUt}
          kanSpelaIStallet={talkStyr.kanSpelaIStallet}
          onSpelaIStallet={talkStyr.spelaIStallet}
          onLank={onActivate}
          rost={talkStyr.rost}
          onSamtal={talkStyr.samtalMedAgenten}
        />
      ) : null}

      {/* ⛔ BOTTENRADENS PLUS ÖPPNAR ETT ARK MED SAMMA LISTA SOM HUVUDETS PLUS
          (0.30.0, #173, `renderSkapaLista`). Ett ark och inte en popover: en
          popover kräver ett synligt ankare i dokumentflödet, och bottenradens
          plus är en `fixed` knapp i en annan komponent. Arket är också det som
          en tumme når, och det som Meny redan är. Ordningen (stäng arket, öppna
          modalen ett tick senare) är `kordarePafunktion`s lärdom (#158): två
          Radix-dialoger som byter plats i samma händelse låser sidan. */}
      {bottenPlus && !snabbmenyer ? (
        <Dialog.Root open={skapaBottenOppen} onOpenChange={setSkapaBottenOppen}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-(--z-overlay) bg-scrim md:hidden" />
            {/* Modal från skärmens underkant, `--z-modal`. Den täcker raden med
                flit. En hylla som ska lämna pluset synligt är `--z-ark`, se OpsApparArk. */}
            <Dialog.Content
              aria-describedby={undefined}
              className={cx("fixed inset-x-0 bottom-0 z-(--z-modal) flex max-h-[85dvh] flex-col pb-(--safe-bottom) md:hidden", radBehallare({ ark: true }))}
            >
              <div className="flex items-center justify-between gap-4 border-b border-transparent px-4 py-3">
                <Dialog.Title className="m-0 min-w-0 flex-1 truncate text-rubrik text-ink">{skapaLabel}</Dialog.Title>
                <Dialog.Close
                  aria-label={closeLabel}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-ink-muted transition-colors duration-(--duration-fast) ease-standard hover:bg-raised hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <KryssIkon size={20} />
                </Dialog.Close>
              </div>
              <div className="min-h-0 flex-1 overflow-auto py-1.5">
                {renderSkapaLista(
                  (form) => {
                    setSkapaBottenOppen(false);
                    setTimeout(() => oppnaSkapa(form), 0);
                  },
                  () => setSkapaBottenOppen(false),
                  // ⛔ 0.103.0: INGEN TALK-RAD I ARKET. Med `talk` öppnas arket av ett långtryck på mikrofonen, och ett vanligt tryck
                  // på samma knapp är TALK: en rad i arket hade varit en andra väg till samma inspelning. Utan `talk` finns ingen rad.
                  { talkRad: false },
                )}
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      ) : null}

      {/* ⛔ 0.31.0: "SKAPA I" ÄR EN DIALOG (SS bild b), PANELEN ÄR EN SIDA. 0.35.0 (#190): den öppnas bara från raden "Skapas i" och
          visar bara appens egna mål. Det finns ingen gruppväljare före formuläret, eftersom allt skapas i den aktiva gruppen. */}
      {skapaForm && skapaHarVaxlare ? (
        <OpsSkapaI
          open={skapaVaxlare}
          onOpenChange={(v) => {
            if (!v) setSkapaVaxlare(false);
          }}
          vald={skapaEffektivtMal?.id ?? null}
          valdSektion={skapaEffektivtMal?.sektion ?? null}
          onValj={(id, sektion) => {
            setSkapaMal({ id, sektion });
            setSkapaVaxlare(false);
          }}
          sektioner={skapaSektioner}
          rubrik={handelseMedKalendrar ? ordet(TEXT_SKAL, "kalender", skapa?.sprak ?? sprak) : skapa?.skapaIRubrik}
          avbrytEtikett={skapa?.avbrytEtikett}
          tomText={handelseMedKalendrar ? ordet(TEXT_SKAL, "ingaKalendrarAlls", skapa?.sprak ?? sprak) : undefined}
        />
      ) : null}
    </div>
    </OpsSkapaGenvagar>
    </OpsSkrollNavigeringKontext.Provider>
    </OpsDetaljlageKontext.Provider>
    </KanSpelaInKontext.Provider>
    </OppnaInspelningKontext.Provider>
    </RadkallorKontext.Provider>
    </OppnaHandelseKontext.Provider>
    </OppnaSkapaKontext.Provider>
    </TalkfaltDiktering.Provider>
    </TalkfaltKontext.Provider>
    </AppNavigeringKontext.Provider>
    </HubbarKontext.Provider>
    </OpsSpelareProvider>
  );
}

/**
 * OpsAppShells förvalda texter (0.46.0, cllp/bolag-ops#528). Den enda källan till dem: den inre komponentens förval pekar hit.
 * @type {import("../lib/ord.js").Ordbok}
 */
/**
 * Text skalet ritar själv och som inte är ett förval appen byter (0.46.0, cllp/bolag-ops#528).
 * @type {import("../lib/ord.js").Ordbok}
 */
export const TEXT_SKAL = {
  handelseFel: { sv: "Händelsen kunde inte läsas", en: "The event could not be read" },
  handelseLaddar: { sv: "Hämtar händelsen", en: "Loading the event" },
  handelseSaknas: { sv: "Händelsen finns inte", en: "The event does not exist" },
  handelseSaknasText: { sv: "Den kan ha tagits bort, eller så får du inte ändra den.", en: "It may have been removed, or you may not be allowed to change it." },
  kravSvar: { sv: "Kräv svar", en: "Ask for replies" },
  kravSvarHint: { sv: "Varje medlem svarar Kommer, Kanske eller Kommer inte, och frågan står i var och ens inkorg tills de svarat.", en: "Every member answers Coming, Maybe or Not coming, and the question stays in each inbox until they have answered." },
  blockerar: { sv: "Blockerar tillgänglighet", en: "Blocks availability" },
  blockerarHint: { sv: "Syns bara för dig. Gruppen ser att du är upptagen, inte vad du gör.", en: "Only visible to you. The group sees that you are busy, not what you are doing." },
  flerDestinationer: { sv: "fler destinationer", en: "more destinations" },
  flerAtgarder: { sv: "fler åtgärder", en: "more actions" },
  // (0.227.0) Hemikonens namn när den går till gruppens start (`grupper.hem`).
  gruppensStart: { sv: "Gruppens start", en: "Group home" },
  // (cllp/lifehub.app#1457) Kalenderraden och väljaren i skapa-formuläret, och de två meningarna vid inspelningen.
  kalender: { sv: "Kalender", en: "Calendar" },
  namnKalendrar: { sv: "{namn}: kalendrar", en: "{namn}: calendars" },
  gruppensKalendrar: { sv: "Gruppens kalendrar", en: "Group calendars" },
  minaKalendrar: { sv: "Mina kalendrar", en: "My calendars" },
  ingaKalendrarAlls: {
    sv: "Gruppen har inga kalendrar och du har inga egna. Skapa en under Hantera kalendrar.",
    en: "The group has no calendars and you have none of your own. Create one under Manage calendars.",
  },
  inspelningEjKopplad: { sv: "Inspelningen är inte kopplad. Ljudet sparades inte.", en: "Recording is not connected. The audio was not saved." },
  // (cllp/lifehub.app#1343) Profilradens skärmläsarnamn efter personens namn, överst i menyn i flytande läge.
  minProfil: { sv: "Min profil", en: "My profile" },
};

/** Skalets egna ord som appen inte byter med en prop (cllp/lifehub.app#1769). */
const ORD_SKALORD = {
  meny: { sv: "Meny", en: "Menu" },
  bytGrupp: { sv: "Byt grupp", en: "Switch group" },
};

export const ORD_OPSAPPSHELL = {
  menuLabel: { sv: "Meny", en: "Menu" },
  navLabel: { sv: "Huvudnavigering", en: "Main navigation" },
  submenuLabel: { sv: "Visa sidorna under", en: "Show the pages under" },
  moreLabel: { sv: "Meny", en: "Menu" },
  badgeText: { sv: "nya", en: "new" },
  hubbEtikett: { sv: "Byt hubb", en: "Switch hub" },
  bottomNavLabel: { sv: "Snabbnavigering", en: "Quick navigation" },
  skapaLabel: { sv: "Skapa", en: "Create" },
  nyHandelseEtikett: { sv: "Ny händelse", en: "New event" },
  nyttArendeEtikett: { sv: "Nytt ärende", en: "New case" },
  nyGruppEtikett: { sv: "Ny grupp", en: "New group" },
  nyttMeddelandeEtikett: { sv: "Nytt meddelande", en: "New message" },
  redigeraGruppEtikett: { sv: "Redigera grupp", en: "Edit group" },
  redigeraHandelseEtikett: { sv: "Redigera händelse", en: "Edit event" },
  skapaTypEtikett: { sv: "Typ", en: "Type" },
  closeLabel: { sv: "Stäng", en: "Close" },
  felRubrik: { sv: "Något gick fel", en: "Something went wrong" },
  felBeskrivning: { sv: "Sidan gick sönder. Ladda om för att försöka igen.", en: "The page broke. Reload to try again." },
  laddaOmEtikett: { sv: "Ladda om", en: "Reload" },
};

/**
 * OpsAppShell på det språk appen ritas på (`OpsSprakProvider`), med ordbokens texter där appen inte skickat egna.
 * @param {Parameters<typeof OpsAppShellRitad>[0]} props
 */
export function OpsAppShell(props) {
  const kontext = useOpsSprak();
  const sprak = props.sprak ?? kontext;
  return <OpsAppShellRitad {...forvalda(ORD_OPSAPPSHELL, sprak)} {...definierade(props)} sprak={sprak} />;
}

import * as Dialog from "@radix-ui/react-dialog";
import { MAX_SEKUNDER, TALK_SKICKAR_TEXT } from "../lib/talk.js";
import { useTangentbordTackt } from "../lib/tangentbord.js";
import { OVANFOR_PANEL } from "../lib/panellager.js";
import { OpsInspelning } from "./OpsInspelning.jsx";
import { TALK_YTANS_PLATS } from "./OpsTalk.jsx";

/**
 * TALK:s röstdel (cllp/ops-framework#677): det som används först när någon har tryckt på mikrofonen. `OpsTalk.jsx` hämtar den här modulen med
 * `import()` (`laddaRostdelen`), och appens bundler gör den till en egen bit. Skälet och hur väntan och felet visas står vid `laddaRostdelen`.
 *
 * ⛔ IMPORTERA DEN INTE STATISKT någon annanstans. En statisk import från en fil i skalets startfil tar tillbaka allt den bär, och
 * `check:delbarhet` blir röd.
 *
 * Två delar:
 *   1. YTAN (`OpsTalkYta`): Radix-lagret med `OpsInspelning`, som `OpsTalk` ritar när en omgång pågår.
 *   2. DET KROKEN BEHÖVER UR `talkrost.js`: slutorden, uppläsningen och tiderna i ett röstsamtal. `useTalk` läser dem härifrån, aldrig ur
 *      `talkrost.js` direkt.
 */
export { ROST_INGET_TAL_MS, ROST_MAX_VARV, ROST_SVAR_MAX_MS, ROST_TYSTNAD_MS, SLUTORD_VANTA_MS, arKlarfras, helaMeningar, lasIOrdning, lasUpplasningPa, slutordSist, sparaUpplasningPa, talkrostUr, upplasningensSprak, upplasningsdel, utanSlutord, webblasarensUpplasning } from "../lib/talkrost.js";

/**
 * Ytan, som `OpsTalk` ritar den när röstdelen finns. Propsen och vad de betyder står vid `OpsTalk`.
 *
 * Fältet som ligger över appen medan man pratar.
 *
 * ⛔ KLAR STANNAR SYNLIG. Den nedfällda pillen gömde den enda knappen som sparar, och då var krysset kvar som
 * avslutning. Fältet fälls inte längre ned.
 *
 * ══ ⛔ EN EGEN RADIX-DIALOG, INTE MODAL, I EN PORTAL (0.231.0, cllp/ops-framework#602) ═══════════════════════════════════════
 *
 * CP 2026-11-15: "TAlk finns ju inte när man skall skriva text i ärenden mm." Ytan ska synas och gå att använda ovanpå en öppen panel, också när
 * panelen är en modal Radix-dialog (`OpsRadPanel`). Förut var ytan en `div` i skalet med `role="dialog"`, och ovanpå en modal hade den tre fel
 * på en gång: Radix fokusfälla drog tillbaka fokus till panelen när Klar fick det (`.focus()` i `OpsInspelning` slog aldrig igenom, och Tab
 * nådde inte ytan), Radix döljer allt utanför en modal med `aria-hidden` (skalets element med ytan i), och ett tryck på ytan räknades som ett
 * tryck utanför panelen och stängde den.
 *
 * Den rena vägen är att ytan själv är ett Radix-lager, med samma `@radix-ui/react-dialog` som panelerna:
 *   - EN EGEN FOKUSRAM (`FocusScope`). Radix håller en stapel av dem, och den som öppnas sist gäller: panelens fokusfälla vilar medan ytan är
 *     öppen och vaknar när den stängs. Klar, Avbryt och Något annat tar fokus och tangentbord, och fokusflyttarna i `OpsInspelning` fungerar.
 *   - ETT EGET LAGER (`DismissableLayer`). Ett lager som öppnas efter en modal får `pointer-events: auto` av Radix, så ytan går att trycka på.
 *   - EN PORTAL I <body>, utanför skalets element. En portal som skapas efter panelen döljs inte av panelens `aria-hidden`, och `aria-live="off"`
 *     håller den synlig också när ytan öppnades före panelen (Radix lämnar element med `aria-live` orörda; `off` ändrar ingenting annat).
 *   - `OVANFOR_PANEL`: panelen stängs inte av ett tryck på ytan (`skyddaOvanforPanel` i panelens `onInteractOutside`).
 * Inte modal: under ytan går panelen och sidan att använda som förut, och inget tryck utanför stänger ytan (`stangsBaraAvSinaKnappar`).
 * ⛔ Två saker följer med lagret och är medvetna: Escape gör ingenting medan ytan är öppen (förut gjorde den ingenting med ytan; ovanpå en panel
 * hade den stängt panelen under det man pratade in i), och Tab stannar inom ytan medan den är öppen, som i varje Radix-dialog.
 *
 * @param {Parameters<typeof import("./OpsTalk.jsx").OpsTalk>[0]} props
 */
export function OpsTalkYta({ lage, fel, niva, sekunder = 0, tak = MAX_SEKUNDER, framsteg = null, kanIgen = false, text = "", textFel = "", ansluterIgen = false, medText = false, skickarText = TALK_SKICKAR_TEXT, kvitto = null, onAngra, onSkicka, onAvbryt, onIgen = () => {}, onTillatMikrofon, onInstallningar, marke, mal = [], valt = null, onValj, vidare, onAgent, agenter, agentForval, onAnteckning, samtalet, textVantar, utskriftFel, onSkrivUt, kanSpelaIStallet, onSpelaIStallet, onLank, vy, rost, onSamtal }) {
  /*
   * ⛔ ALDRIG UNDER TANGENTBORDET (0.232.0, cllp/ops-framework#602). CP 2026-11-16 om fältikonen: TALK "hamnade lite på olika platser". Ytan står
   * `fixed` mot layoutfönstrets underkant, och på iOS ligger tangentbordet över den delen utan att layoutfönstret krymper. Är tangentbordet uppe
   * medan ytan är öppen (huvudets TALK på en dator med skärmtangentbord, eller ett fält som behöll fokus) lyfts ytan med det som tangentbordet
   * täcker (`useTangentbordTackt`, samma mätning som chatten och bottenraden). Utan tangentbord är talet 0 och ingenting ändras. Mikrofonen i
   * fältet släpper fokus när den startar TALK, så där fälls tangentbordet ned och ytan står på sin vanliga plats ovanför bottenraden.
   */
  const tackt = useTangentbordTackt();
  if (lage === "vila" || lage === "trycker") return null;
  return (
    <Dialog.Root open modal={false} onOpenChange={stangsBaraAvSinaKnappar}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          data-ops-talk=""
          data-lage={lage}
          {...{ [OVANFOR_PANEL]: "" }}
          aria-live="off"
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          // ⛔ SAMMA KANT SOM ARKEN, PLUS LUFT (granskningen av PR 366, BÖR 3). Här stod `env(...)+5.5rem`, en gissning av bottenradens
          // höjd som varken följde tokenen eller räknade med skalets spelrad, så fältet låg delvis över dem.
          style={/** @type {import("react").CSSProperties} */ ({ "--talk-tangentbord": `${tackt}px` })}
          className={TALK_YTANS_PLATS}
        >
          <Dialog.Title className="sr-only">TALK</Dialog.Title>
          <div className="rounded-3xl border border-line-strong bg-raised p-4 shadow-lg">
            <OpsInspelning
              lage={lage}
              fel={fel}
              niva={niva}
              sekunder={sekunder}
              tak={tak}
              framsteg={framsteg}
              kanIgen={kanIgen}
              text={text}
              textFel={textFel}
              ansluterIgen={ansluterIgen}
              medText={medText}
              skickarText={skickarText}
              kvitto={kvitto}
              onAngra={onAngra}
              onKlar={onSkicka}
              onAvbryt={onAvbryt}
              onIgen={onIgen}
              onTillatMikrofon={onTillatMikrofon}
              onInstallningar={onInstallningar}
              marke={marke}
              mal={mal}
              valt={valt}
              onValj={onValj}
              vidare={vidare}
              onAgent={onAgent}
              agenter={agenter}
              agentForval={agentForval}
              onAnteckning={onAnteckning}
              samtalet={samtalet}
              textVantar={textVantar}
              utskriftFel={utskriftFel}
              onSkrivUt={onSkrivUt}
              kanSpelaIStallet={kanSpelaIStallet}
              onSpelaIStallet={onSpelaIStallet}
              onLank={onLank}
              vy={vy}
              rost={rost}
              onSamtal={onSamtal}
            />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * TALK:s yta stängs bara av sina egna knappar (Klar, Avbryt, Stäng och valen), som före 0.231.0. Radix ber om att stänga en dialog på Escape,
 * på ett tryck utanför och när fokus lämnar den, och inget av det stängde ytan förut: man pratar och trycker samtidigt i panelen under.
 */
function stangsBaraAvSinaKnappar() {}

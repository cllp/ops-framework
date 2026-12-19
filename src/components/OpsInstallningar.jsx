import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { cx } from "../lib/cx.js";
import { definierade, forvalda } from "../lib/ord.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { ChevronHogerIkon, KugghjulIkon } from "./icons.jsx";
import { OpsButton } from "./OpsButton.jsx";
import { OpsModal } from "./OpsModal.jsx";
import { SIDRUBRIK_KLASS } from "./OpsTillbaka.jsx";
import { TillbakaKnapp } from "./TillbakaKnapp.jsx";
import { useOpsDetaljlage } from "./detaljlage.js";

/**
 * Inställningarna: en lista med sektioner, och varje sektion i en egen panel med tillbaka-pil (0.69.0, #274).
 *
 * ══ ⛔ HÄNDELSEN ═════════════════════════════════════════════════════════════════════════════════════════════════
 *
 * CP 2026-10-06 20:12, med en skärmbild av Inställningar i LifeHub på surfplatta: "hela inställnings-panelen är superrörig.
 * Vi måste bygga ett intuitivt, enkelt och rent inställningspanel. Sektioner kanske skall stå ensamma, med att man navigerar
 * till en specifik panel med tillbaka-pil mm. Texterna känns ihoptryckta." Sidan var ett enda långt flöde där kategorier,
 * prioriteter, slag och modultyper låg staplade som kort, med små rubriker och täta rader.
 *
 * ══ ⛔ RAMVERKET GER SKALET, APPEN GER SEKTIONERNA ══════════════════════════════════════════════════════════════════
 *
 * Varje sektion är `{ id, ikon, rubrik, beskrivning, antal, innehall }`. Ramverket vet inte vad en sektion innehåller och känner
 * inga samlingsnamn: innehållet är appens egna komponenter (ofta `OpsKatalogInstallning` och `OpsModulTyper`), och de skriver
 * genom appens datakällor som förut.
 *
 * ⛔ DEN VALDA SEKTIONEN ÄR APPENS, OCH DEN LIGGER I ADRESSEN. `vald` och `onValj` kommer utifrån, som `valt` i `OpsMeddelanden`.
 * Ramverket känner ingen router: appen läser sektionen ur adressen (`/installningar/medlemmar` eller `?sektion=medlemmar`) och
 * skriver den dit i `onValj`. Då fungerar webbläsarens tillbaka, en länk till en sektion går att dela, och en omladdning står
 * kvar där man var. Ett eget `useState` här hade gjort varje av de tre omöjliga.
 *
 * ⛔ ETT OKÄNT `vald` ÄR INGEN TOM PANEL. En gammal länk till en sektion som inte längre finns (eller som den här rollen inte får
 * se) ritar listan, som om inget var valt. En tom panel med en rubrik som inte finns hade sett ut som ett fel i appen.
 *
 * ══ ⛔ LAYOUTEN: EN KOLUMN UNDER `lg`, TVÅ FRÅN `lg` ════════════════════════════════════════════════════════════════
 *
 * Ärendet: "På dator står listan till vänster och den valda sektionen till höger. På telefon och surfplatta i stående läge
 * ersätter panelen listan." En iPad i stående läge är 820 px, så gränsen är `lg` (1024) och inte `md` som i Meddelanden: två
 * kolumner i 820 px ger en panel på drygt 500 px, och en katalog med färg, ikon och knappar per rad trängs där igen, vilket är
 * exakt vad CP klagade på. Bytet sker i CSS och inte i JavaScript, så att det inte blinkar vid första ritningen och så att
 * `check-skalyta` mäter samma sak som telefonen ser.
 *
 * ⛔ TILLBAKA-PILEN FINNS BARA DÄR LISTAN ÄR DOLD. Från `lg` står listan bredvid, och en pil som "går tillbaka" till något som
 * redan syns är en knapp som inte gör något synligt.
 *
 * ══ ⛔ LUFT: RADER PÅ MINST 56 PX, RUBRIK OCH HJÄLPTEXT PÅ VAR SIN RAD ════════════════════════════════════════════════
 *
 * Raden är `min-h-14` (56 px): ikonen i en ruta på 36 px, rubriken i brödtextens storlek (16 px) och halvfet, beskrivningen på
 * egen rad i 14 px dämpat med 20 px radhöjd, antalet till höger i tabellsiffror och en chevron sist som säger att raden leder
 * vidare. Panelens rubrik är 18 px och dess beskrivning 14 px på egen rad. Mätt i `check-skalyta` avsnitt 43.
 *
 * ⛔ BESKRIVNINGEN VAR 12 PX I FÖRSTA UTKASTET, och granskningen av PR 278 påpekade att det är just det CP kallade "ihoptryckt":
 * två rader i metatextens storlek under varje rubrik. Den är nu 14 px, samma som panelens beskrivning, och mäts mot 13 px som golv.
 *
 * ══ ⛔ TANGENTBORD OCH SKÄRMLÄSARE ═══════════════════════════════════════════════════════════════════════════════════
 *
 * Listan är en `<ul>` med en knapp per rad, och den valda bär `aria-current`. När en panel öppnas flyttas fokus till dess
 * rubrik (`tabIndex=-1`), så att skärmläsaren läser var man hamnat och nästa Tab går in i panelen. När man går tillbaka, med
 * pilen eller med webbläsarens tillbaka, flyttas fokus till raden man kom ifrån. Utan det hamnar fokus på `body` när panelen
 * avmonteras, och en tangentbordsanvändare får börja om från sidans topp. ⛔ Vid första ritningen flyttas inget fokus: en sida
 * som öppnas på en sektion ur adressen ska inte stjäla fokus från webbläsarens adressfält.
 *
 * ══ ⛔ RUBRIKNIVÅN ÄR APPENS ═════════════════════════════════════════════════════════════════════════════════════════
 *
 * Appskalet har redan sidans `h1`. Sidans rubrik ("Inställningar") och panelens rubrik står därför på `rubrikniva`, förval 2,
 * och delarna i en panel en nivå under. Sidan och panelen har SAMMA nivå med flit: under 1024 px är listan dold och panelen
 * ensam, och dess rubrik står då direkt under appskalets `h1`. En panel på nivå 3 hade hoppat över en nivå just där.
 *
 * ══ ⛔ TILLBAKA SKA GÅ TILLBAKA I HISTORIKEN ═══════════════════════════════════════════════════════════════════════════
 *
 * `onValj(null)` är appens. Har panelen öppnats med `pushState` ska appen svara med `history.back()` (eller en router som gör
 * samma sak), inte med en ny `pushState` till listan: annars står listan och panelen omväxlande i historiken, och webbläsarens
 * tillbaka från listan öppnar panelen igen. Öppnades sidan direkt på en sektion ur en länk finns ingen lista att gå tillbaka
 * till, och då är `replaceState` till listan rätt. Ramverket kan inte välja åt appen, eftersom det inte vet hur sidan öppnades.
 *
 * ══ ⛔ EN RUBRIK, INTE TVÅ ═══════════════════════════════════════════════════════════════════════════════════════════
 *
 * Panelen ger sitt innehåll en kontext (`useInstallningspanel`). `OpsKatalogInstallning` och `OpsModulTyper` läser den: deras
 * egen rubrik blir en nivå under panelens, och är den samma som panelens ritas den inte alls. Annars hade panelen
 * "Prioriteter" börjat med rubriken PRIORITETER en gång till, som första rad i innehållet.
 */

/*
 * ══ ⛔ RADEN SAMMANFATTAR, PANELEN FÖRKLARAR (0.326.0, cllp/lifehub.app#1341) ══════════════════════════════════════════════════
 *
 * CP 2026-12-15 om gruppens inställningar, efter skissen: "Bygg båda". Gruppens sida i LifeHub var ett enda långt flöde med sju versala rubriker
 * (Medlemmar, Ägarskap, Röst i TALK, Skicka händelser, GitHub, Verktygen, Jobb) och Lämna och Radera längst ned. Beslutet blev samma form som
 * Inställningar: en kort lista, sedan en sida per del. Fyra saker saknades här för att det skulle gå utan en egen lista i appen:
 *
 * - **`sammanfattning`** på en sektion: raden i listan säger LÄGET ("1 medlem · Bjud in", "9 påslagna · 2 jobb"), panelens rubrik säger VAD delen
 *   är ("Roller och ägarskap."). Utan den fick samma mening stå på båda ställena. Saknas den står `beskrivning` i raden, som förut.
 * - **`atgard`** på en sektion: en knapp till höger om panelens rubrik, som Bjud in i Medlemmar. Det befintliga står före det som skapas
 *   (skillen `interaktionsdesign`), och knappen öppnar formuläret.
 * - **`farliga`**: Lämna gruppen och Radera gruppen längst ned, avskilt från listan på samma lugna yta som listan; bara etiketten är röd. De är
 *   åtgärder och inte sektioner: de öppnar en bekräftelse och ingen panel.
 *   ⛔ EN FARLIG ÅTGÄRD KÖRS ALDRIG PÅ ETT TRYCK (beslut i granskningen av PR 744). Raden öppnar alltid en bekräftelse, och väntan bor i bekräftelsen,
 *   aldrig i raden. Kontraktet kräver det: antingen `bekrafta` (`{ titel, text, knapp, vantar }`), och då visar ramverket dialogen och kör `onValj` från
 *   dess knapp, som väntar med ett verb (`vantar`, "Raderar…") och spärras mot dubbeltryck av `OpsButton`; eller `oppnarBekraftelse: true`, och då är
 *   `onValj` appens egen dialog (en som behöver ett eget fält, till exempel gruppens namn eller vem som tar över). En rad som väntade själv hade behövt en
 *   andra kopia av knappens väntläge, och den första versionen av raden gjorde precis det: spärren låg bara i tillståndet, och två tryck i samma tick
 *   körde åtgärden två gånger.
 * - **`tillbakaTill`**: en väg tillbaka ovanför sidans rubrik, till det inställningarna gäller (gruppens sida). Panelens egen pil går till listan.
 *
 * Och **`OpsInstallningslankar`**: samma rad som listan, men som en länk till en annan sida. Gruppens Verktyg är en sådan lista: ett tryck öppnar
 * verktygets egna inställningar, samma sida som kugghjulet i verktyget, så att varje inställning har ett hem (regel 2).
 *
 * ⛔ INGA STRECK MELLAN RADERNA ELLER MELLAN LISTAN OCH DET FARLIGA (skillen `interaktionsdesign` avsnitt 8): luft och ytans ton skiljer dem åt.
 */

/**
 * @typedef {object} Installningssektion
 * @property {string} id Sektionens nyckel. Står i adressen, så den ska vara stabil och läsbar (`medlemmar`, inte ett slumpat id).
 * @property {import("react").ReactNode} [ikon] Ritad ikon, 20 px. Utelämnad: kugghjulet.
 * @property {string} rubrik
 * @property {string} [beskrivning] En rad om vad sektionen gäller, på användarens språk. Står under panelens rubrik, och i raden när `sammanfattning` saknas.
 * @property {string} [sammanfattning] (0.326.0) Radens rad i listan: läget i korthet ("1 medlem · Bjud in"). Utelämnad: `beskrivning`.
 * @property {import("react").ReactNode} [atgard] (0.326.0) En knapp till höger om panelens rubrik, till exempel Bjud in.
 * @property {number | string | null} [antal] Antalet där det passar (medlemmar, kalendrar). ⛔ 0 ritas som 0: tomt är ett svar.
 *   `undefined` och `null` ritar inget tal, för sektioner där ett antal inte säger något.
 * @property {import("react").ReactNode} innehall Panelens innehåll. Monteras bara när sektionen är vald.
 */

/** @type {import("../lib/ord.js").Ordbok} */
export const ORD_OPSINSTALLNINGAR = {
  rubrik: { sv: "Inställningar", en: "Settings" },
  tillbakaEtikett: { sv: "Tillbaka", en: "Back" },
  valjText: { sv: "Välj vad du vill se eller ändra.", en: "Choose what you want to view or change." },
};

/** @typedef {{ rubrik: string, rubrikId: string, niva: number }} Panel */

/**
 * En farlig åtgärd längst ned under listan (0.326.0, lifehub.app#1341): Lämna gruppen, Radera gruppen. ⛔ Den körs aldrig på ett tryck: se filhuvudet.
 * @typedef {object} FarligAtgard
 * @property {string} id
 * @property {string} etikett
 * @property {() => unknown} [onValj] Med `bekrafta`: åtgärden, körd från bekräftelsens knapp; ett löfte håller knappen upptagen, och ett avslag står i
 *   dialogen. Med `oppnarBekraftelse`: öppnar appens egen bekräftelse. Krävs utom när `avstangd`.
 * @property {{ titel: string, text: string, knapp: string, vantar: string }} [bekrafta] Ramverkets bekräftelse: rubrik, en mening om följden, knappens
 *   etikett och verbet i pågående form medan den väntar ("Raderar…").
 * @property {boolean} [oppnarBekraftelse] `onValj` öppnar appens egen bekräftelse, och väntan bor där.
 * @property {string} [beskrivning] En rad under etiketten. Krävs när `avstangd`: varför det inte går.
 * @property {boolean} [avstangd] Raden syns och läses upp som avstängd, men gör ingenting.
 */

/**
 * En rad som leder till en annan sida (0.326.0, lifehub.app#1341).
 * @typedef {object} Installningslank
 * @property {string} id
 * @property {import("react").ReactNode} [ikon] Ritad ikon, 20 px. Utelämnad: kugghjulet.
 * @property {string} rubrik
 * @property {string} [beskrivning] Läget i korthet, en rad.
 * @property {string} href
 */

const Panelkontext = createContext(/** @type {Panel | null} */ (null));

/**
 * Panelen en komponent står i, om den står i en: `{ rubrik, rubrikId, niva }` eller `null`. `OpsKatalogInstallning` och `OpsModulTyper`
 * läser den för att inte rita samma rubrik två gånger.
 */
export function useInstallningspanel() {
  return useContext(Panelkontext);
}

/**
 * Rubriken för en del av en panel: nivå 2 utanför en panel (som förut), en nivå under panelens inuti, och ingen synlig rubrik när den är
 * samma som panelens. ⛔ Rubriken används också som sektionens namn (`aria-labelledby`), så när den inte ritas pekar
 * namnet på panelens rubrik i stället.
 *
 * `underniva` är nivån för delens EGNA delrubriker (katalogens "Arkiverade", "Senaste ändringarna"): en under den närmaste rubrik som
 * faktiskt syns ovanför dem. Det är delens rubrik när den ritas, annars panelens.
 *
 * ⛔ REGELN BOR HÄR OCH INGEN ANNANSTANS (0.71.1, granskningen av PR 278). Katalogen räknade förut ut sin underrubrik själv med
 * `niva === 3 ? "h4" : "h3"`, och det var rätt bara vid förvalet 2. Med `rubrikniva={3}` blev "Arkiverade" h3, alltså samma nivå
 * som panelen den står i, och med en egen katalogrubrik på h4 hoppade den upp en nivå i stället för ned.
 *
 * @param {string} rubrik
 * @param {string} egetId
 * @param {Panel | null} panel
 * @returns {{ niva: number | null, etikettId: string, underniva: number }}
 */
export function delrubrik(rubrik, egetId, panel) {
  if (!panel) return { niva: 2, etikettId: egetId, underniva: 3 };
  if (rubrik.trim().toLocaleLowerCase("sv") === panel.rubrik.trim().toLocaleLowerCase("sv")) {
    return { niva: null, etikettId: panel.rubrikId, underniva: panel.niva + 1 };
  }
  return { niva: panel.niva + 1, etikettId: egetId, underniva: panel.niva + 2 };
}

/**
 * Lägger en del UNDER en annan del, så att det som står i den räknar sin nivå från delens rubrik i stället för från panelens.
 *
 * ⛔ FÖR EN DEL SOM BÄR ANDRA DELAR (0.73.1, #287). `OpsModulKataloger` ritar modulens namn och under det en katalog med egen
 * rubrik. Utan det här låg katalogens rubrik på samma nivå som modulnamnet, fast den står under det. Värdet är den närmaste synliga
 * rubriken: delens egen, eller panelens när delens inte ritas (`delrubrik` gav `niva: null`). Utanför en panel blir delen en panel
 * på sin egen nivå, så att regeln fortfarande bara finns i `delrubrik`.
 *
 * @param {{ rubrik: string, rubrikId: string, delen: { niva: number | null }, children: import("react").ReactNode }} props
 */
export function UnderDel({ rubrik, rubrikId, delen, children }) {
  const panel = useInstallningspanel();
  const narmast = delen.niva === null ? panel : { rubrik, rubrikId, niva: delen.niva };
  return <Panelkontext.Provider value={narmast}>{children}</Panelkontext.Provider>;
}

/**
 * Delens rubrik, på den nivå `delrubrik` gav. `null`: ingen synlig rubrik (panelens rubrik säger redan samma sak).
 *
 * ⛔ HTML har bara sex rubriknivåer. En nivå djupare än 6 (panelen på 5 och en katalog med egen rubrik, vars "Arkiverade" då är 7)
 * ritas som `h6` med `aria-level` satt till den riktiga nivån, så att skärmläsarens rubrikträd inte plattas till tyst. ARIA tillåter
 * nivåer över 6.
 *
 * @param {{ niva: number | null, id?: string, children: import("react").ReactNode }} props
 */
export function Delrubrik({ niva, id, children }) {
  if (niva === null) return null;
  const Tagg = rubriktagg(niva);
  return (
    <Tagg id={id} aria-level={niva > 6 ? niva : undefined} className="m-0 text-sektion uppercase text-accent">
      {children}
    </Tagg>
  );
}

/** @param {number} niva @returns {"h1" | "h2" | "h3" | "h4" | "h5" | "h6"} */
function rubriktagg(niva) {
  return /** @type {any} */ (`h${Math.min(niva, 6)}`);
}

/**
 * `rubrikniva` måste vara ett heltal från 1 till 5. ⛔ Förut kontrollerades det inte: `NaN` gav taggen `<hNaN>` och `9` blev tyst `h6`
 * (granskningen av PR 278). Taket är 5 och inte 6, eftersom delarna i en panel ligger en nivå under panelen, och en panel på 6 hade
 * inte haft någon nivå kvar åt dem.
 *
 * @param {unknown} niva
 * @returns {number}
 */
export function kontrolleraRubrikniva(niva) {
  if (typeof niva !== "number" || !Number.isInteger(niva) || niva < 1 || niva > 5) {
    throw new Error(
      `OpsInstallningar: rubrikniva måste vara ett heltal från 1 till 5, men var ${typeof niva === "string" ? `"${niva}"` : String(niva)}. Nivån blir sidans och panelens rubrik (h1 till h5), och delarna i panelen hamnar en nivå under.`,
    );
  }
  return niva;
}

/**
 * Radens innehåll, samma i listan och i `OpsInstallningslankar`: ikonen i en ruta på 36 px, rubriken, raden under, antalet och en chevron.
 * @param {{ ikon?: import("react").ReactNode, rubrik: string, rad?: string, antal?: number | string | null }} p
 */
function Radinnehall({ ikon, rubrik, rad, antal }) {
  return (
    <>
      <span aria-hidden="true" className="inline-flex size-9 shrink-0 items-center justify-center rounded-base bg-accent-faint text-accent">
        {ikon ?? <KugghjulIkon size={20} />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span data-radrubrik="" className="text-rubrik text-ink">
          {rubrik}
        </span>
        {rad ? (
          <span data-radbeskrivning="" className="text-etikett text-ink-muted">
            {rad}
          </span>
        ) : null}
      </span>
      {antal !== undefined && antal !== null ? (
        <span data-antal="" className="shrink-0 text-etikett tabular-nums text-ink-muted">
          {antal}
        </span>
      ) : null}
      <span aria-hidden="true" className="inline-flex shrink-0 text-ink-muted">
        <ChevronHogerIkon size={18} />
      </span>
    </>
  );
}

const RADKLASS =
  "flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-card px-3 py-3 text-left no-underline transition-colors duration-(--duration-fast) ease-standard focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";

/**
 * Rader som leder till en annan sida, med samma utseende som inställningslistan (0.326.0, lifehub.app#1341).
 *
 * Gruppens Verktyg: ett tryck öppnar verktygets egna inställningar, samma sida som kugghjulet i verktyget. Länken är en riktig `<a href>`, så att den går att
 * öppna i en ny flik och läses upp som en länk. `onNavigate(href, event)` låter appen byta sida utan omladdning (den anropar `preventDefault`), som `OpsGruppSida`.
 *
 * ⛔ I EN PANEL RITAS INGET EGET KORT, bara raderna på panelens yta: ett kort i ett kort är dubbel yta och dubbel luft.
 *
 * ⛔ EN TOM LISTA ÄR ETT SVAR (regel 5): `tom` står då i stället för en tom ruta. Utan `tom` och utan rader kastar komponenten, eftersom en tom ruta ser trasig ut.
 *
 * @param {object} props
 * @param {ReadonlyArray<Installningslank>} props.rader
 * @param {string} props.ariaLabel Listans namn för skärmläsaren.
 * @param {(href: string, event: any) => void} [props.onNavigate]
 * @param {string} [props.tom] Texten när listan är tom.
 */
export function OpsInstallningslankar({ rader, ariaLabel, onNavigate, tom }) {
  const panel = useInstallningspanel();
  if (!Array.isArray(rader)) throw new Error("OpsInstallningslankar: rader krävs, en lista med { id, rubrik, href }.");
  if (typeof ariaLabel !== "string" || ariaLabel === "") throw new Error("OpsInstallningslankar: ariaLabel krävs. Listan behöver ett namn för skärmläsaren.");
  for (const r of rader) {
    if (!r || typeof r.id !== "string" || !r.id || typeof r.rubrik !== "string" || !r.rubrik || typeof r.href !== "string" || !r.href) {
      throw new Error("OpsInstallningslankar: varje rad behöver id, rubrik och href. En rad utan mål är en länk som inte leder någonstans.");
    }
  }
  if (new Set(rader.map((r) => r.id)).size !== rader.length) throw new Error("OpsInstallningslankar: två rader har samma id. Id:t ska vara unikt.");
  if (rader.length === 0) {
    if (!tom) throw new Error("OpsInstallningslankar: listan är tom och tom saknas. Säg vad tomheten betyder i stället för en tom ruta.");
    return <p data-installningslankar="tom" className="m-0 text-etikett text-ink-muted">{tom}</p>;
  }
  return (
    // ⛔ INGET KORT I PANELENS KORT (granskningen av PR 744): i en panel står raderna direkt på panelens yta, med radens egen luft (`-mx-3` linjerar
    // ikonen med panelens text). Utanför en panel är listan ett eget kort, som inställningslistan.
    <nav aria-label={ariaLabel} data-installningslankar="" className={panel ? "-mx-3" : "rounded-xl bg-surface p-2"}>
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {rader.map((r) => (
          <li key={r.id}>
            <a
              href={r.href}
              data-installningslank={r.id}
              onClick={onNavigate ? (e) => onNavigate(r.href, e) : undefined}
              className={cx(RADKLASS, "hover:bg-hover")}
            >
              <Radinnehall ikon={r.ikon} rubrik={r.rubrik} rad={r.beskrivning} />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * @param {unknown} farliga
 * @returns {ReadonlyArray<FarligAtgard>}
 */
function kontrolleraFarliga(farliga) {
  if (farliga === undefined || farliga === null) return [];
  if (!Array.isArray(farliga)) throw new Error("OpsInstallningar: farliga ska vara en lista med { id, etikett, onValj, bekrafta eller oppnarBekraftelse }.");
  const sedda = new Set();
  for (const f of farliga) {
    if (!f || typeof f.id !== "string" || !f.id || typeof f.etikett !== "string" || !f.etikett) {
      throw new Error("OpsInstallningar: varje farlig åtgärd behöver ett id och en etikett.");
    }
    if (sedda.has(f.id)) throw new Error(`OpsInstallningar: två farliga åtgärder har id "${f.id}". Id:t ska vara unikt.`);
    sedda.add(f.id);
    if (f.avstangd) {
      if (typeof f.beskrivning !== "string" || !f.beskrivning) throw new Error(`OpsInstallningar: den farliga åtgärden "${f.id}" är avstängd utan beskrivning. Säg varför det inte går.`);
      continue;
    }
    if (typeof f.onValj !== "function") {
      throw new Error(`OpsInstallningar: den farliga åtgärden "${f.id}" saknar onValj. En knapp som inte gör något ser trasig ut.`);
    }
    const b = f.bekrafta;
    const harBekrafta = b !== undefined;
    if (harBekrafta && (!b || ["titel", "text", "knapp", "vantar"].some((k) => typeof b[k] !== "string" || !b[k]))) {
      throw new Error(`OpsInstallningar: bekrafta för "${f.id}" behöver titel, text, knapp och vantar (verbet medan den väntar, till exempel "Raderar…").`);
    }
    if (harBekrafta === (f.oppnarBekraftelse === true)) {
      throw new Error(
        `OpsInstallningar: den farliga åtgärden "${f.id}" ska ha antingen bekrafta (ramverkets dialog) eller oppnarBekraftelse: true (appens egen), och inte båda. En farlig åtgärd körs aldrig på ett tryck.`,
      );
    }
  }
  return farliga;
}

/** Ramverkets egna ord i bekräftelsen. */
const ORD_FARLIGA = { avbryt: { sv: "Avbryt", en: "Cancel" }, stang: { sv: "Stäng", en: "Close" } };

/**
 * De farliga åtgärderna längst ned: under listan, på samma lugna yta, med etiketten i farans ton. Ett tryck öppnar alltid en bekräftelse (filhuvudet).
 *
 * ⛔ RADEN VÄNTAR INTE. Med `bekrafta` bor väntan i dialogens knapp (`OpsButton`, som spärrar dubbeltryck i en `ref` och visar `vantar`), och dialogen går
 * inte att stänga medan den väntar. Ett avslag står i dialogen och knappen blir ledig igen; ett uppfyllt löfte stänger dialogen. Med `oppnarBekraftelse`
 * öppnar appen sin egen dialog, och väntan bor där.
 * @param {{ farliga: ReadonlyArray<FarligAtgard>, sprak: "sv" | "en" }} p
 */
function FarligaAtgarder({ farliga, sprak }) {
  const [oppen, setOppen] = useState(/** @type {string | null} */ (null));
  const [fel, setFel] = useState("");
  const vantar = useRef(false);
  const idPrefix = useId();
  if (farliga.length === 0) return null;
  const aktiv = farliga.find((f) => f.id === oppen && f.bekrafta) ?? null;
  /** @param {FarligAtgard} f */
  const valj = (f) => {
    if (f.avstangd || typeof f.onValj !== "function") return;
    if (f.bekrafta) {
      setFel("");
      setOppen(f.id);
      return;
    }
    const svar = /** @type {any} */ (f.onValj());
    if (svar && typeof svar.then === "function") {
      utvecklingsvarning(`OpsInstallningar: "${f.id}" har oppnarBekraftelse men onValj gav ett löfte. Raden väntar inte: öppna bekräftelsen, och vänta i den.`);
    }
  };
  const bekrafta = () => {
    if (!aktiv || typeof aktiv.onValj !== "function") return undefined;
    vantar.current = true;
    setFel("");
    return Promise.resolve(aktiv.onValj()).then(
      () => {
        vantar.current = false;
        setOppen(null);
      },
      (/** @type {unknown} */ e) => {
        vantar.current = false;
        // ⛔ AVSLAGET STÅR I DIALOGEN (regel 5), och knappen blir ledig igen. Det sväljs inte: det visas där frågan ställdes.
        setFel(e instanceof Error && e.message ? e.message : String(e));
      },
    );
  };
  return (
    <div data-installningar-farliga="" className="mt-2 rounded-xl bg-surface p-2">
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {farliga.map((f) => {
          const beskrivningId = f.beskrivning ? `${idPrefix}-${f.id}` : undefined;
          return (
            <li key={f.id}>
              <button
                type="button"
                data-farlig={f.id}
                aria-disabled={f.avstangd ? "true" : undefined}
                aria-haspopup={f.avstangd ? undefined : "dialog"}
                aria-describedby={beskrivningId}
                onClick={() => valj(f)}
                className={cx(
                  "flex min-h-14 w-full items-center gap-3 rounded-card px-3 py-3 text-left transition-colors duration-(--duration-fast) ease-standard focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
                  f.avstangd ? "cursor-default" : "cursor-pointer hover:bg-hover",
                )}
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={cx("text-rubrik", f.avstangd ? "text-ink-muted" : "text-danger")}>{f.etikett}</span>
                  {f.beskrivning ? (
                    // ⛔ Dold i namnet och uppläst som beskrivning (`aria-describedby`): annars läses raden "Radera gruppen Hemgruppen kan …" och sedan samma mening en gång till.
                    <span id={beskrivningId} aria-hidden="true" className="text-etikett text-ink-muted">
                      {f.beskrivning}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {aktiv && aktiv.bekrafta ? (
        <OpsModal
          open
          onOpenChange={(o) => {
            if (!o && !vantar.current) setOppen(null);
          }}
          title={aktiv.bekrafta.titel}
          description={aktiv.bekrafta.text}
          closeLabel={ORD_FARLIGA.stang[sprak]}
          footer={
            <>
              <OpsButton onClick={() => (vantar.current ? undefined : setOppen(null))}>{ORD_FARLIGA.avbryt[sprak]}</OpsButton>
              <OpsButton variant="danger" busyLabel={aktiv.bekrafta.vantar} onClick={bekrafta}>
                {aktiv.bekrafta.knapp}
              </OpsButton>
            </>
          }
        >
          {fel ? (
            <p role="alert" data-farlig-fel="" className="m-0 text-etikett text-danger wrap-anywhere">
              {fel}
            </p>
          ) : null}
        </OpsModal>
      ) : null}
    </div>
  );
}

/** @param {string} text */
function utvecklingsvarning(text) {
  // ⛔ Bara när bygget säger att det är utveckling (Vite och Vitest sätter `import.meta.env.DEV`), som i OpsCalendarDagruta.
  const env = /** @type {any} */ (import.meta).env;
  if (env && env.DEV) console.warn(text);
}

/**
 * @param {object} props
 * @param {ReadonlyArray<Installningssektion>} props.sektioner
 * @param {string | null | undefined} props.vald Den valda sektionens `id`, ur adressen. `null` eller ett okänt id: listan.
 * @param {(id: string | null) => void} props.onValj Skriver valet till adressen. `null` är tillbaka till listan.
 * @param {string} [props.rubrik] Sidans rubrik över listan. Förval "Inställningar".
 * @param {number} [props.rubrikniva] Nivån för sidans och panelens rubrik. Förval 2, under appskalets `h1`. Se filhuvudet.
 * @param {string} [props.beskrivning] En rad under sidans rubrik, till exempel vilken grupp inställningarna gäller.
 * @param {string} [props.tillbakaEtikett] Förval "Tillbaka".
 * @param {string} [props.valjText] Texten i högerkolumnen på dator när inget är valt.
 * @param {"sv" | "en"} [props.sprak]
 * @param {ReadonlyArray<FarligAtgard>} [props.farliga] (0.326.0) Åtgärder längst ned, avskilda från listan: Lämna gruppen, Radera gruppen.
 * @param {{ etikett: string, onClick: () => void }} [props.tillbakaTill] (0.326.0) En väg tillbaka ovanför sidans rubrik, till det inställningarna gäller.
 */
export function OpsInstallningar(props) {
  const kontext = useOpsSprak();
  const sprak = props.sprak ?? kontext;
  return <OpsInstallningarRitad {...forvalda(ORD_OPSINSTALLNINGAR, sprak)} {...definierade(props)} sprakVal={sprak === "en" ? "en" : "sv"} />;
}

/** @param {any} p */
function OpsInstallningarRitad({
  sektioner,
  vald,
  onValj,
  rubrik = ORD_OPSINSTALLNINGAR.rubrik.sv,
  beskrivning,
  tillbakaEtikett = ORD_OPSINSTALLNINGAR.tillbakaEtikett.sv,
  valjText = ORD_OPSINSTALLNINGAR.valjText.sv,
  rubrikniva = 2,
  farliga: farligaIn,
  tillbakaTill,
  sprakVal = "sv",
}) {
  if (!Array.isArray(sektioner)) throw new Error("OpsInstallningar: sektioner krävs, en lista med { id, rubrik, innehall }.");
  if (typeof onValj !== "function") {
    throw new Error("OpsInstallningar: onValj krävs. Den valda sektionen ligger i adressen, och det är appen som skriver dit den.");
  }
  const sedda = new Set();
  for (const s of sektioner) {
    if (!s || typeof s.id !== "string" || s.id === "" || typeof s.rubrik !== "string" || s.rubrik === "") {
      throw new Error("OpsInstallningar: varje sektion behöver ett id och en rubrik.");
    }
    // ⛔ En sektion utan innehåll är en rad som öppnar en tom panel, och en tom panel ser ut som ett fel i appen.
    if (s.innehall === undefined) throw new Error(`OpsInstallningar: sektionen "${s.id}" saknar innehall. En rad som öppnar en tom panel ser trasig ut.`);
    if (sedda.has(s.id)) throw new Error(`OpsInstallningar: två sektioner har id "${s.id}". Id:t står i adressen och måste vara unikt.`);
    sedda.add(s.id);
  }
  const farliga = kontrolleraFarliga(farligaIn);
  if (tillbakaTill !== undefined && (!tillbakaTill || typeof tillbakaTill.etikett !== "string" || typeof tillbakaTill.onClick !== "function")) {
    throw new Error("OpsInstallningar: tillbakaTill ska vara { etikett, onClick }.");
  }

  /** @type {Installningssektion | null} */
  const aktiv = (vald && sektioner.find((/** @type {Installningssektion} */ s) => s.id === vald)) || null;
  const aktivId = aktiv ? aktiv.id : null;
  if (vald && !aktiv) {
    utvecklingsvarning(`OpsInstallningar: ingen sektion har id "${vald}", så listan ritas. Det är rätt för en gammal länk, men kommer id:t från appens egen kod är det felstavat.`);
  }
  // ⛔ (cllp/lifehub.app#1473) EN ÖPPEN UNDERSIDA PÅ TELEFON ÄR EN DETALJ: skalets smala rad bär tillbaka till listan och sidans rubrik. Sidans egen
  // "Tillbaka" ritas inte då, och rubriken står kvar för skärmläsare och fokus.
  const iDetalj = useOpsDetaljlage(aktiv ? { titel: aktiv.rubrik, onTillbaka: () => onValj(null), tillbakaEtikett } : null);
  const Sidtagg = rubriktagg(kontrolleraRubrikniva(rubrikniva));
  const sidrubrikId = useId();
  const panelrubrikId = useId();
  const panelrubrik = useRef(/** @type {any} */ (null));
  const rader = useRef(/** @type {Map<string, HTMLButtonElement>} */ (new Map()));
  const forra = useRef(aktivId);

  // ⛔ FOKUS FÖLJER BYTET, INTE FÖRSTA RITNINGEN (se filhuvudet). `forra` börjar på det första värdet, så monteringen är inget byte.
  useEffect(() => {
    const fran = forra.current;
    forra.current = aktivId;
    if (fran === aktivId) return;
    if (aktivId) panelrubrik.current?.focus();
    else if (fran) rader.current.get(fran)?.focus();
  }, [aktivId]);

  return (
    <div data-ops-installningar="" className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(17rem,22rem)_minmax(0,1fr)] lg:items-start lg:gap-6">
      {/* ── Listan ─────────────────────────────────────────────────────────────────────────────────────── */}
      <div data-installningslista="" className={cx("min-w-0 flex-col gap-4", aktiv ? "hidden lg:flex" : "flex")}>
        <header className="flex flex-col gap-1.5 px-1">
          {tillbakaTill ? (
            <div className="-mt-1" data-installningar-tillbaka="">
              <TillbakaKnapp onClick={tillbakaTill.onClick} etikett={tillbakaTill.etikett} />
            </div>
          ) : null}
          <Sidtagg id={sidrubrikId} className={SIDRUBRIK_KLASS}>
            {rubrik}
          </Sidtagg>
          {beskrivning ? <p className="m-0 text-etikett text-ink-muted">{beskrivning}</p> : null}
        </header>
        <nav aria-labelledby={sidrubrikId} className="rounded-xl bg-surface p-2">
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {sektioner.map((/** @type {Installningssektion} */ s) => {
              const ar = s.id === aktivId;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    data-sektion={s.id}
                    aria-current={ar ? "true" : undefined}
                    ref={(el) => {
                      if (el) rader.current.set(s.id, el);
                      else rader.current.delete(s.id);
                    }}
                    onClick={() => onValj(s.id)}
                    className={cx(RADKLASS, ar ? "bg-hover" : "hover:bg-hover")}
                  >
                    <Radinnehall ikon={s.ikon} rubrik={s.rubrik} rad={s.sammanfattning || s.beskrivning} antal={s.antal} />
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        <FarligaAtgarder farliga={farliga} sprak={sprakVal} />
      </div>

      {/* ── Panelen, eller på dator raden om att välja ───────────────────────────────────────────────── */}
      {aktiv ? (
        <section
          data-installningspanel={aktiv.id}
          aria-labelledby={panelrubrikId}
          className="flex min-w-0 flex-col gap-5 rounded-xl bg-surface p-4 sm:p-6"
        >
          {iDetalj ? null : (
            <div className="-mt-1 lg:hidden">
              <TillbakaKnapp onClick={() => onValj(null)} etikett={tillbakaEtikett} />
            </div>
          )}
          {/* ⛔ RUBRIKEN ÄR ETT DIREKT BARN TILL HEADER, också med en åtgärd bredvid: ett rutnät i stället för en extra rad runt rubriken.
              Skalets mätning (`check-skalyta`, `header > h*`) läser panelens rubriknivå så, och en omslutande div gjorde nivån osynlig. */}
          <header className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5">
            <Sidtagg
              id={panelrubrikId}
              ref={panelrubrik}
              tabIndex={-1}
              className={cx("m-0 min-w-0 font-display text-titel leading-tight tracking-tight text-ink outline-none", iDetalj && "sr-only")}
            >
              {aktiv.rubrik}
            </Sidtagg>
            {aktiv.atgard ? (
              <div className="shrink-0" data-panelatgard="">
                {aktiv.atgard}
              </div>
            ) : null}
            {aktiv.beskrivning ? <p className="col-span-2 m-0 text-etikett text-ink-muted">{aktiv.beskrivning}</p> : null}
          </header>
          <Panelkontext.Provider value={{ rubrik: aktiv.rubrik, rubrikId: panelrubrikId, niva: rubrikniva }}>
            <div className="flex min-w-0 flex-col gap-6">{aktiv.innehall}</div>
          </Panelkontext.Provider>
        </section>
      ) : (
        <div data-installningar-valj="" className="hidden min-h-40 flex-col items-center justify-center rounded-xl bg-surface px-6 py-10 text-center lg:flex">
          <span aria-hidden="true" className="text-ink-muted opacity-50">
            <KugghjulIkon size={40} />
          </span>
          <p className="m-0 mt-3 text-etikett text-ink-muted">{valjText}</p>
        </div>
      )}
    </div>
  );
}

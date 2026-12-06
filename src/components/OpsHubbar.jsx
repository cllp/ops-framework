import { createContext, useContext, useState } from "react";
import { cx } from "../lib/cx.js";
import { text } from "../lib/sprak.js";
import { BockIkon, ChevronHogerIkon } from "./icons.jsx";

/**
 * Hubbarna: instanserna personen får öppna (0.52.0, cllp/lifehub.app#27). Sedan 0.289.0 i profilen, inte i Byt grupp.
 *
 * ══ ⛔ EN HUBB ÄR INTE EN GRUPP ═══════════════════════════════════════════════
 *
 * En hubb är en egen instans med egen data (MY HUB, MUSIC HUB); en grupp är ett sammanhang inne i en hubb. CP 2026-10-04:
 * "Var går jag ut och väljer fler hubbar".
 *
 * ══ ⛔ 0.289.0: HUBBARNA STÅR I PROFILEN, OCH BARA NÄR DET FINNS FLER ÄN EN ════════════════════════════════════════
 *
 * Förut (0.52.0 till 0.288.0) stod listan överst i arket Byt grupp (under `lg`) och i en meny bakom en chevron vid märket
 * (från `lg`). CP 2026-12-04 (cllp/lifehub.native#30, kommentaren "Var hubbväxlaren står"): "Byta grupp gör man ofta. Byta
 * hubb sällan, om alls. ... byta hubb under sin profil?" Det man gör ofta ska inte dela yta med det man nästan aldrig gör.
 *
 * Mätt före ändringen, med EN hubb: arket bar rubriken HUBBAR, ett chip "MY HUB ✓", raden "Alla hubbar" och rubriken
 * "GRUPPER I MY HUB" ovanför en enda grupp, och på bred skärm stod en naken chevron vid märket. Villkoret frågade bara om
 * listan fanns, aldrig hur lång den var. Därför:
 *
 * - ⛔ **Under två hubbar ritas ingenting om hubbar, någonstans** (`visaHubbar`). Ett val med ett alternativ är inget val,
 *   och en rubrik över det läses som att något saknas. Märket heter fortfarande den aktiva hubben (`OpsAppShell`).
 * - ⛔ **Platsen är profilen** (`OpsProfil`, avsnittet "Dina hubbar"). Skalet ger listan vidare genom `HubbarKontext`,
 *   så appen skickar `hubbar` en gång, till `OpsAppShell`, och inte en andra gång till profilen (regel 2).
 *
 * ⛔ EN ANNAN HUBB ÄR EN LÄNK, INTE EN KNAPP MED EN FUNKTION. Att byta hubb är att gå till en annan instans, och det
 * går via Identity (`href` är appens, ofta `<identity>/?open=<id>`). Ramverket vet inte vart, och ska inte veta det:
 * "Ramverket känner aldrig projekt-id eller samlingsnamn. Appen skickar in dem."
 *
 * ⛔ DEN AKTIVA HUBBEN ÄR INGEN LÄNK. Den bär `aria-current` och en bock; en länk till sidan man redan står på hade
 * laddat om appen och tappat det man gjorde.
 *
 * @typedef {object} OpsHubb
 * @property {string} id Instansens id, till exempel `my`.
 * @property {string | { sv: string, en?: string }} namn Det som står i listan, till exempel "MY HUB".
 * @property {string} [href] Vart en annan hubb öppnas. Krävs för alla utom den aktiva.
 * @property {string} [ikon] Hubbens ikon (0.296.0, cllp/lifehub.app#1101): en bild som står före namnet, så att hubbarna går att skilja
 *   åt med en blick. En `https:`-adress eller en adress på den egna webbplatsen (`/...`). Något annat ritas inte, och då står bara namnet.
 *   Bilden är dekor (`alt=""`), eftersom namnet bredvid säger vilken hubb det är.
 *
 * @typedef {object} OpsHubbarna
 * @property {string} aktiv Den hubb appen ÄR. Måste finnas i `lista`.
 * @property {ReadonlyArray<OpsHubb>} lista
 * @property {string} [allaHref] Vart "Alla hubbar" leder, till exempel Identitys startsida. Utelämnad: ingen rad.
 * @property {string} [rubrik] Rubriken i `OpsHubblista`. Förval "Hubbar". Profilen har sin egen (`OpsProfil hubbarEtikett`).
 * @property {string} [allaEtikett] Förval "Alla hubbar" (i profilen på profilens språk).
 * @property {string} [sprak]
 */

/**
 * Prövar formen och kastar med skälet. Den enda prövningen: skalet, profilen och `OpsHubblista` går alla hit.
 *
 * @param {OpsHubbarna} hubbar
 */
export function provaHubbar(hubbar) {
  const lista = hubbar?.lista ?? [];
  if (lista.length === 0) throw new Error("OpsHubbar: lista är tom. Minst den aktiva hubben ska stå där, annars säger listan att appen inte finns.");
  if (!lista.some((h) => h.id === hubbar.aktiv)) {
    throw new Error(`OpsHubbar: den aktiva hubben "${hubbar.aktiv}" står inte i listan. En lista utan den hubb man står i säger fel om var man är.`);
  }
  for (const h of lista) {
    if (h.id !== hubbar.aktiv && !h.href) {
      throw new Error(`OpsHubbar: hubben "${h.id}" saknar href. En hubb man inte kan öppna är en rad som ser ut som en länk.`);
    }
  }
}

/** Den aktiva hubbens namn, i appens språk. @param {OpsHubbarna} hubbar */
export function aktivHubbNamn(hubbar) {
  const h = hubbar.lista.find((x) => x.id === hubbar.aktiv);
  return h ? text(h.namn, hubbar.sprak) : "";
}

/**
 * Ska något om hubbar ritas? Bara med två hubbar eller fler (0.289.0). Se filhuvudet: med en hubb är listan ett val utan
 * alternativ. Prövar formen först, så en felaktig lista stoppas också när den är kort.
 *
 * @param {OpsHubbarna | null | undefined} hubbar
 * @returns {hubbar is OpsHubbarna}
 */
export function visaHubbar(hubbar) {
  if (!hubbar) return false;
  provaHubbar(hubbar);
  return hubbar.lista.length >= 2;
}

/**
 * Skalets `hubbar`, för profilen (0.289.0). `OpsAppShell` sätter den, `OpsProfil` läser den. Utan skal: `null`.
 */
export const HubbarKontext = createContext(/** @type {OpsHubbarna | null} */ (null));

/** @returns {OpsHubbarna | null} */
export function useSkaletsHubbar() {
  return useContext(HubbarKontext);
}

const RAD = cx(
  "inline-flex min-h-11 items-center gap-2 rounded-base border px-3 py-2 text-etikett font-medium",
  "transition-colors duration-(--duration-fast) ease-standard",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
);

/**
 * Hubbens ikon, om adressen går att lita på. Bara `https:` eller den egna webbplatsen: en `javascript:`- eller `data:`-adress i katalogen ritas
 * aldrig, och då står namnet ensamt.
 *
 * @param {unknown} ikon
 */
export function hubbIkonAdress(ikon) {
  if (typeof ikon !== "string") return "";
  const v = ikon.trim();
  if (/^\/(?!\/)/.test(v)) return v;
  return /^https:\/\/[^\s/]+/i.test(v) ? v : "";
}

/**
 * ⛔ EN BILD SOM INTE GÅR ATT LADDA RITAS INTE. En hubb utan ikon på sin adress, eller ett nät som faller, hade annars gett webbläsarens
 * trasiga bild bredvid namnet. Då står namnet ensamt, som utan `ikon`.
 *
 * @param {{ ikon?: string }} props
 */
function HubbIkon({ ikon }) {
  const src = hubbIkonAdress(ikon);
  const [fel, setFel] = useState("");
  if (!src || fel === src) return null;
  return <img src={src} alt="" width={20} height={20} data-hubbikon="" onError={() => setFel(src)} className="size-5 shrink-0 rounded-sm object-cover" />;
}

/**
 * Raderna: hubbarna på en rad som bryts, och "Alla hubbar" sist. Delas av `OpsHubblista` och profilen, så en hubb ser
 * likadan ut var den än står. Prövar inte själv: den som ritar har redan gått genom `provaHubbar` eller `visaHubbar`.
 *
 * @param {{ hubbar: OpsHubbarna, allaEtikett: string, sprak?: string, etikett?: string }} props
 */
export function HubbRader({ hubbar, allaEtikett, sprak, etikett }) {
  const sprakNu = hubbar.sprak ?? sprak;
  return (
    <ul aria-label={etikett} className="m-0 flex list-none flex-wrap gap-1.5 p-0">
      {hubbar.lista.map((h) => {
        const namn = text(h.namn, sprakNu);
        const vald = h.id === hubbar.aktiv;
        return (
          <li key={h.id}>
            {vald ? (
              <span aria-current="true" className={cx(RAD, "border-accent bg-accent/10 text-ink")}>
                <HubbIkon ikon={h.ikon} />
                {namn}
                <BockIkon size={14} />
              </span>
            ) : (
              <a href={h.href} className={cx(RAD, "border-line text-ink hover:bg-sunken")}>
                <HubbIkon ikon={h.ikon} />
                {namn}
              </a>
            )}
          </li>
        );
      })}
      {hubbar.allaHref ? (
        <li>
          <a href={hubbar.allaHref} className={cx(RAD, "border-transparent text-accent hover:bg-sunken")}>
            {hubbar.allaEtikett ?? allaEtikett}
            <ChevronHogerIkon size={14} />
          </a>
        </li>
      ) : null}
    </ul>
  );
}

/**
 * Listan med rubrik, för en app som vill rita den någon annanstans än profilen. Ramverket ritar den inte själv sedan 0.289.0.
 *
 * @param {{ hubbar: OpsHubbarna }} props
 */
export function OpsHubblista({ hubbar }) {
  provaHubbar(hubbar);
  const rubrik = hubbar.rubrik ?? "Hubbar";
  return (
    <section aria-label={rubrik} data-hubbar="">
      <h2 className="m-0 mb-2 text-meta font-semibold uppercase tracking-wide text-ink-secondary">{rubrik}</h2>
      <HubbRader hubbar={hubbar} allaEtikett="Alla hubbar" />
    </section>
  );
}

import { useState } from "react";
import { cx } from "../lib/cx.js";
import { ordet } from "../lib/ord.js";
import { ChevronNedIkon } from "./icons.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";

/**
 * Hopfällbart kort: en alltid synlig rubrik som fäller ut ett innehåll.
 *
 * ⛔ Byggt på native `<details>`/`<summary>`, inte en egen knapp med state.
 * Skälet är mätt: en hopfällning gjord av `<div onClick>` tappar tangentbord
 * (Enter/Space), fokusordning och skärmläsarens "expanderad/hopfälld" gratis,
 * och någon måste återuppfinna dem, oftast fel. `<details>` bär allt det i
 * plattformen. Den här komponenten lägger bara till form (token-radie, ram,
 * chevron till HÖGER — samma sida app-wide som Inkorg/Idag (CP)) och ett valfritt styrt läge.
 *
 * ⛔ Ramverket äger formen, inte innehållet. `summary` och `children` är vad
 * appen än vill visa: en rubrik med etiketter och ett belopp till höger, en
 * lista, en tabell. Ingen domän här.
 *
 * ── ⛔ DEN HÄR FILEN HAR HAFT TVÅ IMPLEMENTATIONER SAMTIDIGT ────────────────
 *
 * Den här versionen skrevs först och låg i en öppen PR som bolag-ops redan
 * pinnade till. En senare session byggde en ANDRA `OpsDisclosure` på main, med
 * en `label`-prop, en egen knapp och höjdanimering med grid, utan att veta att
 * den här fanns. Skälet var att sessionen listade repots öppna **issues** men
 * inte dess öppna **pull requests**.
 *
 * Lärdomen är inte "läs PR-listan". Den är att **ett begrepp kan finnas utan
 * att finnas på main**, och att en konsument kan peka på en ogrenad commit. Vad
 * ramverket består av går därför inte att avgöra genom att titta på main
 * ensamt.
 *
 * Den här implementationen vann, av två skäl som båda är principiella:
 *
 *   1. `<details>` har aldrig det fokusproblem den andra versionen byggde en
 *      `inert`-hantering för att lösa. Hopfälld panel är inte fokuserbar i
 *      plattformen. Att skriva 40 rader för att återskapa en garanti man redan
 *      har är per definition fel väg.
 *   2. `summary` var redan en publicerad yta som en app använde. Att byta den
 *      till `label` hade brutit en konsument för noll användarvinst.
 *
 * Det den andra versionen hade och som är värt att behålla ligger nedan:
 * `storageKey`, `badge` och 44 px träffyta. De är tillägg, inte en andra väg
 * att göra samma sak.
 *
 * Priset för `<details>` är att höjden inte går att animera. Det är ett
 * medvetet byte: en utfällning som hoppar fram är en kosmetisk brist, en
 * hopfällning man kan tabba in i är en trasig sida.
 *
 * @param {object} props
 * @param {import("react").ReactNode} props.summary Alltid synlig rad. Klickytan som fäller ut.
 * @param {import("react").ReactNode} props.children Innehållet som visas när den är öppen.
 * @param {boolean} [props.defaultOpen] Startläge när komponenten är ostyrd.
 * @param {boolean} [props.open] Styrt läge. Anges det äger appen öppet/stängt via `onOpenChange`.
 * @param {(open: boolean) => void} [props.onOpenChange] Anropas när användaren fäller ut eller ihop.
 * @param {string} [props.storageKey] Minns öppet eller stängt per webbläsare. Bara i ostyrt läge.
 * @param {number} [props.badge] Siffra efter rubriken, t.ex. antal ifyllda fält därinne. Visas bara över noll.
 * @param {string} [props.id]
 * @param {boolean} [props.lat] (0.209.0, cllp/lifehub.app#706) Innehållet ritas först när avsnittet är utfällt, och tas bort när det fälls ihop. `<details>` ritar annars sitt innehåll
 *   också hopfällt (bara dolt), och ett innehåll som läser något när det ritas ("I repot" i Biblioteket läser repot) hade då läst det för varje plats som visas, utan att någon bett om det.
 * @param {"kort" | "rad"} [props.variant] (0.323.0, cllp/lifehub.app#1348) `kort` (förval): ett avsnitt med svag yta och pilen till höger, för en
 *   post eller en grupp av rader. `rad`: en tyst rad i ett formulär, utan egen yta, med pilen före texten och samma vänsterkant som fälten; det
 *   utfällda står i samma linje som resten av formuläret. Se `OpsMerInstallningar`, som är den raden med ramverkets ord.
 */
export function OpsDisclosure({ summary, children, defaultOpen = false, open, onOpenChange, storageKey, badge, id, lat = false, variant = "kort" }) {
  if (variant !== "kort" && variant !== "rad") {
    throw new Error(`OpsDisclosure: okänd variant "${variant}". Giltiga: kort, rad.`);
  }
  const styrd = open !== undefined;
  const [internOppen, setInternOppen] = useState(() => readSaved(storageKey, defaultOpen));
  const arOppen = styrd ? open : internOppen;

  /** @param {any} e */
  function hanteraToggle(e) {
    const ny = e.currentTarget.open;
    // ⛔ I ostyrt läge följer state med native-elementet. I styrt läge rör vi
    // INTE internt state; appen bestämmer, annars finns två sanningar om öppet.
    if (!styrd) {
      setInternOppen(ny);
      writeSaved(storageKey, ny);
    }
    if (ny !== arOppen) onOpenChange?.(ny);
  }

  if (variant === "rad") {
    // ⛔ EN TYST RAD, INGEN RUTA (0.323.0, cllp/lifehub.app#1348). CP 2026-12-15 om Nytt projekt: "Mer inställningar" var en fylld ruta
    // (`rounded-lg bg-hover`) med fälten indragna inuti, alltså en egen yta mitt i panelen. Mönstret (punkt 4): en rad med pil, utan egen ruta,
    // och det utfällda står i samma linje som resten. Pilen står före ordet, som i skissen, och raden har ingen vågrät luft: dess vänsterkant
    // är fältens. 44 px träffyta som kortet.
    return (
      <details id={id} open={arOppen} onToggle={hanteraToggle} data-ops-disclosure="rad" className="group">
        <summary
          className={cx(
            "inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-etikett font-medium text-ink-secondary",
            "[&::-webkit-details-marker]:hidden transition-colors duration-(--duration-fast) ease-standard hover:text-ink",
            "rounded-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          )}
        >
          <span aria-hidden="true" className={cx("flex shrink-0 transition-transform duration-(--duration-fast)", arOppen && "rotate-180")}>
            <ChevronNedIkon size={16} />
          </span>
          <span className="min-w-0">{summary}</span>
          {badge && badge > 0 ? (
            <span className="shrink-0 rounded-full bg-accent-subtle px-2 py-0.5 text-meta font-medium tabular-nums text-ink">{badge}</span>
          ) : null}
        </summary>
        {lat && !arOppen ? null : <div className="flex flex-col gap-4 pt-2">{children}</div>}
      </details>
    );
  }

  return (
    <details
      id={id}
      open={arOppen}
      onToggle={hanteraToggle}
      // ⛔ INGEN KANTLINJE (0.196.0, CP 2026-11-06: "Ta bort borders runt chatten och överallt."). Avsnittet skiljs ut av en svag yta (`bg-hover`, samma som chattens bubblor och skrivfält), och innehållet
      // av avståndet under rubrikraden, inte av ett streck. Förut `border border-line bg-raised` och `border-t border-divider` runt innehållet: i ljust läge är `raised` nästan samma färg som sidan,
      // så det var kanten ensam som ritade rutan. Fokus syns med fokusringen på rubrikraden.
      className="group rounded-lg bg-hover"
    >
      <summary
        className={cx(
          // ⛔ 44 px träffyta. En rubrikrad som bara är lika hög som sin text är
          // svår att träffa med tummen, och det är den vanligaste platsen där
          // ett utfällbart avsnitt känns trasigt på telefon.
          "flex min-h-11 cursor-pointer list-none items-center gap-3 p-4",
          // Native marker bort (den ligger annars kvar bredvid chevronen).
          "[&::-webkit-details-marker]:hidden",
          "rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        )}
      >
        {/* ⛔ `text-etikett` (0.32.1, CP 2026-09-30 08:04, "Dubbelkolla även inkorgen"): utan en roll här ärvde innehåll
            utan egen klass bodyns 16 px, alltså större än SS rader (`text-sm`, 14). Appens egna klasser vinner som förut. */}
        <div className="min-w-0 flex-1 text-etikett">{summary}</div>
        {badge && badge > 0 ? (
          <span className="shrink-0 rounded-full bg-accent-subtle px-2 py-0.5 text-meta font-medium tabular-nums text-ink">{badge}</span>
        ) : null}
        <span
          aria-hidden="true"
          className={cx("shrink-0 text-ink-secondary transition-transform duration-(--duration-fast)", arOppen && "rotate-180")}
        >
          <ChevronNedIkon />
        </span>
      </summary>
      {lat && !arOppen ? null : <div className="px-4 pb-4">{children}</div>}
    </details>
  );
}

/** Ramverkets ord för raden (0.323.0). */
const ORD = {
  merInstallningar: { sv: "Mer inställningar", en: "More settings" },
};

/**
 * "Mer inställningar" i ett formulär (0.323.0, cllp/lifehub.app#1348): en `OpsDisclosure` med `variant="rad"` och ramverkets ord.
 *
 * ⛔ ETIKETTEN ÄR INTE APPENS. CP 2026-12-15: samma rad hette "Mer inställningar", "Mer" och "Mer uppgifter" i olika paneler, och samma sak med
 * tre namn ser ut som tre olika saker. Raden heter därför samma sak överallt, på appens språk, och tar ingen egen text. Det som inte är
 * inställningar (en lista, en historik) är inte den här raden: där är det `OpsDisclosure` med appens rubrik.
 *
 * @param {object} props
 * @param {import("react").ReactNode} props.children Fälten som fälls ut.
 * @param {boolean} [props.defaultOpen]
 * @param {boolean} [props.open]
 * @param {(open: boolean) => void} [props.onOpenChange]
 * @param {string} [props.storageKey]
 * @param {number} [props.badge] Antal ifyllda fält därinne, visas bara över noll.
 * @param {string} [props.id]
 * @param {boolean} [props.lat]
 * @param {string} [props.sprak] Språket, när formuläret har ett eget (`OpsGruppFormular` `sprak`). Förval appens språk (`useOpsSprak`).
 */
export function OpsMerInstallningar({ children, defaultOpen, open, onOpenChange, storageKey, badge, id, lat, sprak: sprakProp }) {
  const sprakKontext = useOpsSprak();
  const sprak = sprakProp ?? sprakKontext;
  return (
    <OpsDisclosure variant="rad" summary={ordet(ORD, "merInstallningar", sprak)} {...{ defaultOpen, open, onOpenChange, storageKey, badge, id, lat }}>
      {children}
    </OpsDisclosure>
  );
}

/**
 * ⛔ `localStorage` kastar i privat läge och när webbplatsdata är blockerad.
 * Läser man den utan try blir ett hopfällbart avsnitt anledningen att hela
 * sidan är vit.
 * @param {string | undefined} key @param {boolean} fallback @returns {boolean}
 */
function readSaved(key, fallback) {
  if (!key) return fallback;
  try {
    const saved = globalThis.localStorage?.getItem(key);
    if (saved === "1") return true;
    if (saved === "0") return false;
  } catch {
    // Blockerad lagring är inte ett fel, det är bara ingen minneskälla.
  }
  return fallback;
}

/** @param {string | undefined} key @param {boolean} value */
function writeSaved(key, value) {
  if (!key) return;
  try {
    globalThis.localStorage?.setItem(key, value ? "1" : "0");
  } catch {
    // Läget gäller för den här sidvisningen även om det inte kan sparas.
  }
}

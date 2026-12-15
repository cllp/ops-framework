import { useId } from "react";
import { cx } from "../lib/cx.js";

/**
 * Ett val bland flera, alla synliga.
 *
 * ── ⛔ VARFÖR DEN FINNS, MÄTT OCH INTE ANAT ───────────────────────────────
 *
 * Ramverket hade tre sätt att välja EN sak och inget av dem passade fyra
 * alternativ med en förklaring var:
 *
 *   - `OpsSegmented` kastar vid fyra lägen, med flit: fler lägen gör orden för
 *     korta för att betyda något.
 *   - `OpsSelect` göms bakom ett klick. Det är rätt för tjugo länder och fel för
 *     fyra sorter man vill jämföra innan man väljer.
 *   - `OpsToggleRow` är på/av per rad. Fyra sådana där bara en får vara på är en
 *     radiogrupp som ritats som något annat, och en skärmläsare läser upp dem
 *     som fyra lösa knappar utan att säga att de hör ihop.
 *
 * Den här stängde luckan när bolag-ops fick en fjärde sort att skicka in.
 *
 * ── ⛔ NATIVA RADIOKNAPPAR UNDER YTAN, INTE KNAPPAR MED ARIA ─────────────
 *
 * Varje alternativ ÄR en `<input type="radio">`, visuellt dold men i
 * tabbordningen. Det ger piltangentnavigering, gruppering, formulärsemantik och
 * "3 av 4" uppläst, gratis och korrekt.
 *
 * ⛔ Skriv aldrig om det till `<button role="radio">`. Då måste piltangenterna,
 * fokushanteringen och `aria-checked` byggas för hand, och den koden är fel i
 * något hörn i varje kodbas som har den. Det är dessutom omöjligt att se att den
 * är fel utan att prova med tangentbord.
 *
 * ── ⛔ TVÅ UTSEENDEN, INGA RUTOR (0.323.0, cllp/lifehub.app#1348) ─────────
 *
 * Fram till 0.322 var varje alternativ en egen ruta med kant ("knappar med text
 * och rundade hörn", CP:s förslag 2026-09). CP 2026-12-15 om panelerna: "Kolla
 * igenom alla paneler och se om du kan få det enhetligt, rent och snyggt", och
 * mönstret som följde: inga egna ytor eller ramar inne i panelen, och två eller
 * tre val är ett reglage på en rad. I Nytt projekt var Kalender tre rutor över
 * hela bredden, en för varje val.
 *
 *   - `lugn` (förval): en prick och etiketten, utan ruta och kant, med
 *     förklaringen under. För fyra eller fler val, eller val som behöver en
 *     förklaring var.
 *   - `segment`: två eller tre korta val på en rad i en gemensam yta, som
 *     `OpsSegmented` men som ett formulärval (`radiogroup` med nativa radios).
 *     ⛔ `OpsSegmented` är en flikrad (`tablist`) som byter urval i en lista,
 *     och ett formulärvärde i en `tablist` läses upp som flikar. Därför två
 *     komponenter med samma form och olika semantik. Kastar vid fler än tre val
 *     och vid `hint`: en förklaring per val får inte plats på en rad.
 *
 * ⛔ Dämpad till `ink-secondary` och aldrig `ink-muted`. Mätt på `OpsToggleRow`:
 * `ink-muted` gav 3,13:1 i ljust läge mot WCAG AA:s 4,5:1 för brödtext.
 * Undantaget för inaktiva kontroller gäller inte, eftersom ett ovalt alternativ
 * är fullt valbart.
 */

/**
 * @typedef {object} RadioVal
 * @property {string} value
 * @property {import("react").ReactNode} label
 * @property {import("react").ReactNode} [hint] Andra raden: vad alternativet är TILL FÖR. ⛔ Inte en omskrivning av etiketten.
 */

/**
 * @param {object} props
 * @param {RadioVal[]} props.options
 * @param {string} props.value
 * @param {(value: string) => void} props.onChange
 * @param {string} [props.ariaLabel] Vad gruppen frågar om. ⛔ Utelämnas bara när gruppen ligger i en `OpsField`, som redan namnger den.
 * @param {string} [props.name] Formulärnamn. Ett genereras när det saknas.
 * @param {1 | 2} [props.columns] Två kolumner på bred skärm. Alltid en på smal: en etikett med förklaring i halva telefonbredden bryts sönder. Bara `lugn`.
 * @param {"lugn" | "segment"} [props.variant] (0.323.0) `lugn` (förval) eller `segment` för två eller tre korta val. Se filhuvudet.
 * @param {boolean} [props.disabled] (0.323.0) Alla val låsta, till exempel medan formuläret sparar.
 */
export function OpsRadioGroup({ options, value, onChange, ariaLabel, name, columns = 1, variant = "lugn", disabled = false }) {
  const genererat = useId();
  const groupName = name ?? genererat;

  if (!Array.isArray(options) || options.length < 2) {
    throw new Error(
      `OpsRadioGroup: minst två alternativ krävs, fick ${Array.isArray(options) ? options.length : 0}. ` +
        "Ett ensamt alternativ är inget val, och noll är ett tomt formulärfält som ser ut att ladda.",
    );
  }
  if (variant !== "lugn" && variant !== "segment") {
    throw new Error(`OpsRadioGroup: okänd variant "${variant}". Giltiga: lugn, segment.`);
  }
  if (variant === "segment") {
    if (options.length > 3) {
      throw new Error(
        `OpsRadioGroup: variant="segment" tar två eller tre val, fick ${options.length}. Fler val gör orden för korta för att betyda något; använd förvalet (lugn) eller OpsSelect.`,
      );
    }
    if (options.some((o) => o.hint)) {
      throw new Error("OpsRadioGroup: variant=\"segment\" tar ingen hint. En förklaring per val får inte plats på en rad; skriv en hjälptext på fältet eller använd förvalet (lugn).");
    }
    return (
      <div
        role="radiogroup"
        aria-label={ariaLabel}
        aria-disabled={disabled || undefined}
        data-radio-variant="segment"
        // ⛔ SPÅRET HAR FÄLTETS YTA OCH KANT (`faltKlass`: `bg-surface`, `border-line`): det är ett formulärfält bland fält, inte en egen ruta.
        className={cx("grid w-full gap-0.5 rounded-base border border-line bg-surface p-0.5", options.length === 3 ? "grid-cols-3" : "grid-cols-2")}
      >
        {options.map((o) => {
          const chosen = o.value === value;
          return (
            <label
              key={o.value}
              className={cx(
                "flex min-h-10 min-w-0 items-center justify-center rounded-md px-2 text-center text-etikett font-medium",
                "transition-colors duration-(--duration-fast) ease-standard",
                "focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-accent",
                disabled ? "cursor-not-allowed opacity-55" : "cursor-pointer",
                chosen ? "bg-raised text-ink shadow-sm" : "text-ink-secondary hover:text-ink",
              )}
            >
              <input
                type="radio"
                name={groupName}
                value={o.value}
                checked={chosen}
                disabled={disabled}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              <span className="min-w-0 truncate">{o.label}</span>
            </label>
          );
        })}
      </div>
    );
  }

  return (
    // ⛔ `role="radiogroup"` PÅ BEHÅLLAREN trots att radioknapparna är nativa.
    // Nativa radios grupperas av sitt `name`, men gruppen får då inget eget namn
    // uppläst. Med rollen och etiketten hör man vad man svarar PÅ, inte bara vad
    // alternativen heter.
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      data-radio-variant="lugn"
      className={cx("grid gap-x-4", columns === 2 && "sm:grid-cols-2")}
    >
      {options.map((o) => {
        const chosen = o.value === value;
        return (
          <label
            key={o.value}
            className={cx(
              // ⛔ INGEN RUTA (0.323.0, cllp/lifehub.app#1348): ingen kant och ingen egen yta, bara pricken och texten. `min-h-11` (44 px) står
              // kvar: det är ett tumkrav, inte luft. Valet syns på pricken och på texten (vald `text-ink`, ovald `text-ink-secondary`).
              "flex min-h-11 flex-col justify-center gap-0.5 rounded-base py-1.5",
              "transition-colors duration-(--duration-fast) ease-standard",
              // ⛔ Fokusringen sitter på ETIKETTEN och inte på den dolda inputen,
              // eftersom det är etiketten man ser. Utan `focus-within` syns inte
              // var tangentbordsfokus är, och gruppen blir omöjlig att använda
              // utan mus trots att den fungerar.
              "focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent",
              disabled ? "cursor-not-allowed opacity-55" : "cursor-pointer",
              chosen ? "text-ink" : "text-ink-secondary hover:text-ink",
            )}
          >
            <span className="flex items-center gap-2.5">
              <input
                type="radio"
                name={groupName}
                value={o.value}
                checked={chosen}
                disabled={disabled}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              {/* Pricken är dekor: tillståndet bärs av den nativa inputen. */}
              <span
                aria-hidden="true"
                className={cx(
                  "inline-flex size-4 shrink-0 items-center justify-center rounded-full border-2",
                  chosen ? "border-accent" : "border-line-strong",
                )}
              >
                {chosen ? <span className="size-2 rounded-full bg-accent" /> : null}
              </span>
              <span className="min-w-0 text-etikett font-medium">{o.label}</span>
            </span>
            {o.hint ? <span className="pl-6.5 text-hjalp text-ink-muted">{o.hint}</span> : null}
          </label>
        );
      })}
    </div>
  );
}

import { useId } from "react";
import { cx } from "../lib/cx.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { forvalda } from "../lib/ord.js";

/**
 * Ett dragreglage med ett nolläge, för att laborera med ett tal utan att ändra det.
 *
 * ── ⛔ DET HÄR ÄR ETT SIMULERINGSREGLAGE, INTE ETT INMATNINGSFÄLT ────────
 *
 * Skillnaden bestämmer hela formen. Ett inmatningsfält frågar "vad ska värdet
 * vara?" och svaret sparas. Det här frågar "hur skulle det se ut om?", och
 * svaret ska kunna kastas. Därför har reglaget ett NOLLÄGE som är verkligheten,
 * och därför står nuläget alltid kvar bredvid det simulerade.
 *
 * Kommer ur bolag-ops#141: "Nuläget är utgångspunkten (reglaget står i mitten),
 * sedan kan man dra en post upp eller ner och se hur kassaflödet påverkas."
 *
 * ── ⛔ NOLLÄGET MÅSTE GÅ ATT TRÄFFA EXAKT, OCH DET ÄR INTE SAMMA SAK SOM ──
 *     ATT DET ÄR STARTVÄRDET
 *
 * Har man dragit reglaget och vill tillbaka till verkligheten måste man komma
 * PRECIS dit, annars är jämförelsen mot nuläget borta och siffran bredvid
 * ljuger med några procent. Ett reglage man siktar med räcker inte, och på en
 * touchskärm är det inte ens nära.
 *
 * Två saker löser det, och båda behövs:
 *
 *   1. En `Återställ`-knapp som sätter värdet till exakt `zero`.
 *   2. Ett synligt märke på skenan där nolläget ligger, så man ser vad man
 *      siktar mot innan man drar.
 *
 * ⛔ Knappen döljs INTE när man står på noll, den blir inaktiv. En knapp som
 * försvinner flyttar allt bredvid sig, och i en lista med ett reglage per rad
 * blir det ett hopp varje gång någon drar tillbaka till mitten. Exakt den
 * sortens hopp är vad bolag-ops#143 och #152 handlade om.
 *
 * ── ⛔ ETT NATIVT `input type=range`, INTE EN EGEN DIV ────────────────────
 *
 * Ett handgjort reglage måste återimplementera pekarfångst, touch, piltangenter,
 * Home och End, `role="slider"` och hela aria-värdefamiljen. Den
 * återimplementationen är precis det som brukar gå sönder på mobil, alltså på
 * den enda skärm CP uttryckligen ställde krav på.
 *
 * Det nativa elementet ger allt det gratis och är dessutom det enda som får
 * plattformens egna dragrörelser rätt. Priset är att tumme och skena bara går
 * att måla med leverantörsspecifika pseudoelement, som inte finns som
 * verktygsklasser. De ligger därför i `tokens/tokens.css` under `.ops-reglage`,
 * i ett `@layer components`, och de använder bara tokens.
 *
 * ⛔ Den CSS:en är inte valfri pynt. Utan den ritar webbläsaren sin egen tumme i
 * systemets accentfärg, alltså en färg utanför tokenkontraktet som inte byter
 * med mörkt läge.
 *
 * ── ⛔ `aria-valuetext` I ORD, ALDRIG BARA TALET ─────────────────────────
 *
 * Ett reglage som läses upp som "minus femton" säger ingenting: minus femton
 * vadå, och av vad? `formatValue` är därför OBLIGATORISK och inte en
 * bekvämlighet. Den som lyssnar ska höra samma sak som den som ser, alltså
 * "15 procent lägre, 4 500 kr per månad".
 *
 * ── ⛔ TRÄFFYTAN ────────────────────────────────────────────────────────
 *
 * Skenan är tunn men elementet är 44px högt, för det är tummen som ska träffa
 * reglaget och inte pekaren. En 4px skena är omöjlig att ta tag i på en telefon,
 * och en sådan kontroll rapporteras som "den funkar inte" snarare än som "den är
 * liten".
 */

/** Förvalen på båda språken (cllp/lifehub.app#1769). Appens egen text vinner alltid. */
const ORD_OPSSLIDER = {
  resetLabel: { sv: "Återställ", en: "Reset" },
};

/**
 * @param {object} props
 * @param {string} props.label Vad reglaget styr. Syns, och är kontrollens namn.
 * @param {number} props.value Nuvarande läge.
 * @param {(value: number) => void} props.onChange
 * @param {number} props.min
 * @param {number} props.max
 * @param {number} props.zero Läget som betyder "som det är idag".
 * @param {(value: number) => string} props.formatValue Läget i ord, för både skärm och uppläsning.
 * @param {boolean} [props.hiddenLabel] Döljer etiketten VISUELLT, aldrig för skärmläsare.
 *   För ett reglage som sitter i en rad som redan säger sitt namn.
 * @param {number} [props.step]
 * @param {string} [props.resetLabel] Texten på återställningsknappen.
 */
export function OpsSlider({
  label,
  value,
  onChange,
  min,
  max,
  zero,
  formatValue,
  hiddenLabel = false,
  step = 1,
  resetLabel: resetLabelVal,
}) {
  const o = forvalda(ORD_OPSSLIDER, useOpsSprak());
  const resetLabel = resetLabelVal === undefined ? o.resetLabel : resetLabelVal;
  /*
   * ⛔ KASTAR HELLRE ÄN RITAR ETT REGLAGE DÄR NOLLÄGET INTE GÅR ATT NÅ. Ligger
   * `zero` utanför spannet blir återställningsknappen en knapp som sätter ett
   * värde reglaget inte kan visa, och då står tumme och siffra och säger olika
   * saker. Det är en tyst felform: inget kraschar, det ser bara konstigt ut.
   */
  if (!(zero >= min && zero <= max)) {
    throw new Error(
      `OpsSlider: noll (${zero}) ligger utanför ${min} till ${max}. Nolläget är det man återställer till, så ett nolläge utanför skenan är ett reglage som inte går att nollställa.`,
    );
  }
  if (typeof formatValue !== "function") {
    throw new Error(
      "OpsSlider: formatValue måste vara en funktion. Ett reglage som läses upp som ett naket tal säger inte vad talet betyder, och det är hela poängen med att ha ett reglage i stället för ett fält.",
    );
  }

  const id = useId();
  const text = formatValue(value);
  const vidNoll = value === zero;

  // Nollmärkets plats på skenan, i procent. Räknas ur samma spann som reglaget
  // självt, så märket kan inte hamna på fel ställe utan att reglaget gör det med.
  const nollProcent = max === min ? 50 : ((zero - min) / (max - min)) * 100;

  return (
    <div className="flex flex-col gap-1">
      {/* ⛔ `hiddenLabel` DÖLJER ORDET, ALDRIG NAMNET. Etiketten står kvar som
          `<label htmlFor>`, bara utan att målas. Den som lyssnar hör alltså
          fortfarande vad reglaget styr, vilket är hela skälet till att en
          `aria-label` inte duger som ersättning: den hade tagit bort kopplingen
          mellan ordet och fältet för den som ser skärmen med förstoring.

          Finns för att reglaget ska kunna sitta i en rad som redan säger sitt
          namn, till exempel `OpsToggleRow`. Utan den står namnet två gånger på
          samma rad, och den andra gången lär ingen läsa. */}
      <div className={cx("flex items-baseline gap-3", hiddenLabel ? "justify-end" : "justify-between")}>
        <label htmlFor={id} className={cx("text-etikett font-medium text-ink", hiddenLabel && "sr-only")}>
          {label}
        </label>
        <span className={cx("text-etikett tabular-nums", vidNoll ? "text-ink-secondary" : "text-accent")}>{text}</span>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex h-11 flex-1 items-center">
          {/* ⛔ Märket ligger UNDER reglaget och är `pointer-events-none`. Låg det
              över skulle det äta ett tryck mitt på skenan, alltså precis där man
              siktar när man vill tillbaka till nuläget. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 h-3 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-line-strong"
            style={{ left: `${nollProcent}%` }}
          />
          <input
            id={id}
            type="range"
            className="ops-reglage relative h-11 w-full cursor-pointer bg-transparent"
            min={min}
            max={max}
            step={step}
            value={value}
            aria-valuetext={text}
            onChange={(e) => onChange(Number(e.target.value))}
          />
        </div>

        {/* ⛔ En vanlig knapp och inte `OpsButton`: den skulle importera en
            primitiv in i en annan primitiv, och då ärver reglaget knappens
            storlekar och varianter som en yta det inte bad om. */}
        <button
          type="button"
          disabled={vidNoll}
          onClick={() => onChange(zero)}
          className={cx(
            "shrink-0 rounded-md border px-3 py-2 text-etikett",
            "transition-colors duration-(--duration-fast) ease-standard",
            "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
            vidNoll
              ? "cursor-default border-line bg-sunken text-ink-muted"
              : "cursor-pointer border-line-strong bg-raised text-ink hover:border-accent",
          )}
        >
          {resetLabel}
        </button>
      </div>
    </div>
  );
}

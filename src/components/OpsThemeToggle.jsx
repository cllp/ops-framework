import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { cx } from "../lib/cx.js";
import { forvalda } from "../lib/ord.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { getTheme, setTheme } from "../lib/theme.js";
import { ManeIkon, SkarmIkon, SolIkon } from "./icons.jsx";
import { ValRad } from "./ValRad.jsx";
import { radBehallare } from "../lib/radKlass.js";

/**
 * Växlare för ljust, mörkt och följ systemet.
 *
 * ⛔ Den här låg tidigare i mallen, alltså kopierad in i varje app. Det betydde
 * att tre plattformar hade tre kopior som kunde glida isär, och att en rättning
 * i en av dem aldrig nådde de andra. Nu är det en primitiv som alla delar.
 *
 * ⛔ TRE lägen, inte en kryssruta. En boolean har bara "mörkt av" och "mörkt
 * på", och då försvinner "följ systemet": den som aldrig valt något fastnar i
 * ljust läge även med telefonen i mörkt, och det ser ut som att inställningen är
 * trasig.
 *
 * ── ⛔ IKONKNAPP, INTE EN TEXTDROPDOWN ─────────────────────────────────────
 *
 * Första versionen var en `OpsSelect` som visade "Följ systemet" i klartext.
 * Två fel följde av det, och båda syntes först på en riktig skärm:
 *
 *   1. Den tog omkring 140 px i sidhuvudet. I en app med många destinationer
 *      knuffade den ut de sista ur navigeringsraden, så "Schema" hamnade under
 *      växlaren och två destinationer försvann helt ur bild.
 *   2. Den ser inte ut som SessionStudios, som är en Sol/Måne-ikonknapp. Hela
 *      poängen med paritet är att samma sak ska se likadan ut.
 *
 * Nu: en 44 px ikonknapp som visar NUVARANDE läge, och en liten meny med de tre
 * valen bakom. Lägena är kvar, ytan är en femtedel.
 *
 * ⛔ Ikonen ensam bär inte betydelsen. Knappen har `aria-label` med läget
 * utskrivet, och menyvalen är text. En ikon utan namn är oläsbar för den som
 * använder skärmläsare och gissningsbar för alla andra.
 *
 * ── ⛔ RADERNA I EN MENY (`variant="rader"`, cllp/lifehub.app#1343) ─────────
 *
 * CP 2026-12-15, med en skärmbild av menyns undervy Utseende: "Och vad är detta
 * för meny?". Appen lade ikonknappen som undervy, så undervyn visade en ensam
 * måne i en hög tom panel, och valen låg bakom ännu en popover. En knapp som
 * öppnar en meny inuti en meny är ett steg för mycket. Med `variant="rader"`
 * står de tre valen direkt som rader, Ljust, Mörkt och Följ systemet, med
 * ikonen och en bock på det valda. Samma `setTheme` som knappen.
 */

/** OpsThemeToggles förval (0.172.0, cllp/lifehub.app#580). */
export const ORD_OPSTHEMETOGGLE = {
  ariaLabel: { sv: "Utseende", en: "Appearance" },
  system: { sv: "Följ systemet", en: "Follow the system" },
  light: { sv: "Ljust", en: "Light" },
  dark: { sv: "Mörkt", en: "Dark" },
};

/** Varianterna: ikonknappen i ett huvud, eller valen som rader i en meny. */
export const TEMAVARIANTER = Object.freeze(["knapp", "rader"]);

/**
 * @param {object} props
 * @param {string} [props.ariaLabel]
 * @param {{ system?: string, light?: string, dark?: string }} [props.labels]
 * @param {"knapp" | "rader"} [props.variant] (0.329.0) `"knapp"` (förval): ikonknappen med en popover. `"rader"`: de tre valen direkt som rader,
 *   till menyns undervy Utseende (`meny.sektioner`, `undervy`).
 */
export function OpsThemeToggle({ ariaLabel: ariaLabelProp, labels = {}, variant = "knapp" }) {
  if (!TEMAVARIANTER.includes(variant)) {
    throw new Error(`OpsThemeToggle: okänd variant "${String(variant)}". Giltiga: ${TEMAVARIANTER.join(", ")}.`);
  }
  const o = forvalda(ORD_OPSTHEMETOGGLE, useOpsSprak());
  const ariaLabel = ariaLabelProp ?? o.ariaLabel;
  // Läses en gång vid montering. Attributet på <html> är redan satt av
  // `initTheme` före första renderingen, så det finns inget att synka här.
  const [state, setLage] = useState(() => getTheme());
  const [oppen, setOppen] = useState(false);

  const choice = [
    { value: "system", label: labels.system ?? o.system, Ikon: SkarmIkon },
    { value: "light", label: labels.light ?? o.light, Ikon: SolIkon },
    { value: "dark", label: labels.dark ?? o.dark, Ikon: ManeIkon },
  ];

  const nuvarande = choice.find((v) => v.value === state) ?? choice[0];
  const NuIkon = nuvarande.Ikon;

  if (variant === "rader") {
    // Ljust, Mörkt, sedan Följ systemet: de två lägen man väljer själv först, och att lämna valet till systemet sist.
    const ordning = ["light", "dark", "system"].map((v) => /** @type {(typeof choice)[number]} */ (choice.find((c) => c.value === v)));
    return (
      <div role="group" aria-label={ariaLabel} data-ops-tema-rader="" className="flex flex-col gap-0.5">
        {ordning.map((v) => {
          const Ikon = v.Ikon;
          return (
            <ValRad
              key={v.value}
              chosen={v.value === state}
              ikon={<Ikon size={16} />}
              onClick={() => {
                setTheme(/** @type {any} */ (v.value));
                setLage(/** @type {any} */ (v.value));
              }}
            >
              {v.label}
            </ValRad>
          );
        })}
      </div>
    );
  }

  return (
    <Popover.Root open={oppen} onOpenChange={setOppen}>
      <Popover.Trigger
        aria-label={`${ariaLabel}: ${nuvarande.label}`}
        className={cx(
          "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md text-ink-secondary",
          "transition-colors duration-(--duration-fast) ease-standard hover:bg-accent-faint hover:text-ink",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        )}
      >
        <NuIkon />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={4}
          className={cx("z-(--z-dropdown) min-w-44 p-1", radBehallare())}
        >
          <div role="group" aria-label={ariaLabel} className="flex flex-col">
            {choice.map((v) => {
              const Ikon = v.Ikon;
              return (
                <ValRad
                  key={v.value}
                  chosen={v.value === state}
                  ikon={<Ikon size={16} />}
                  onClick={() => {
                    setTheme(/** @type {any} */ (v.value));
                    setLage(/** @type {any} */ (v.value));
                    setOppen(false);
                  }}
                >
                  {v.label}
                </ValRad>
              );
            })}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

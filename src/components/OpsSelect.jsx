import * as Select from "@radix-ui/react-select";
import { cx } from "../lib/cx.js";
import { faltListaBreddKlass, faltTriggerKlass, faltYtaKlass, valjAlternativKlass } from "../lib/radKlass.js";
import { useLofteVantan } from "../lib/useLofteVantan.js";
import { useFieldBinding } from "./OpsField.jsx";
import { OpsSpinner } from "./OpsSpinner.jsx";
import { BockIkon, ChevronNedIkon } from "./icons.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { forvalda } from "../lib/ord.js";

/**
 * Designad väljare.
 *
 * ⛔ Rå `<select>` är förbjuden i produkt-UI. Den renderas av operativsystemet,
 * ser olika ut i varje webbläsare, kan inte bära tokens och kan inte visa något
 * annat än text. Ett förbud utan ersättare är bara gnäll, alltså finns den här.
 *
 * ⛔ Beteendet är INTE handskrivet. Tangentbordsnavigering, typeahead,
 * fokushantering, positionering och att stänga på Escape är veckor att göra
 * själv och osynligt fel tills någon faktiskt använder tangentbord. Radix gör
 * beteendet, vi gör utseendet. Det är den enda arbetsdelning som håller.
 */

/** Förvalen på båda språken (cllp/lifehub.app#1769). Appens egen text vinner alltid. */
const ORD_OPSSELECT = {
  placeholder: { sv: "Välj", en: "Choose" },
};

/**
 * @param {object} props
 * @param {{ value: string, label: string, disabled?: boolean }[]} props.options
 * @param {string} [props.value]
 * @param {(value: string) => void | Promise<unknown>} props.onChange (0.142.0, #440) Ett löfte gör väljaren upptagen: snurra i stället för pilen,
 *   `aria-busy`, och ett andra val släpps inte fram förrän löftet är klart.
 * @param {string} [props.placeholder]
 * @param {boolean} [props.disabled]
 * @param {string} [props.ariaLabel] Bara när väljaren står utanför en OpsField.
 */
export function OpsSelect({ options, value, onChange, placeholder: placeholderVal, disabled = false, ariaLabel }) {
  const o = forvalda(ORD_OPSSELECT, useOpsSprak());
  const placeholder = placeholderVal === undefined ? o.placeholder : placeholderVal;
  if (!Array.isArray(options)) {
    throw new Error("OpsSelect: options måste vara en lista av { value, label }.");
  }
  const f = useFieldBinding();
  const { upptagen, anropa } = useLofteVantan(onChange);

  return (
    <Select.Root value={value} onValueChange={anropa} disabled={disabled} required={f.required || undefined}>
      <Select.Trigger
        id={f.id}
        className={cx(faltTriggerKlass({ invalid: f.invalid }), "data-[placeholder]:text-ink-muted")}
        aria-label={ariaLabel}
        aria-invalid={f.invalid || undefined}
        aria-describedby={f.describedBy}
        aria-busy={upptagen || undefined}
      >
        <Select.Value placeholder={placeholder} />
        <Select.Icon className="text-ink-muted">
          {upptagen ? <OpsSpinner size="sm" tone="current" decorative /> : <ChevronNedIkon />}
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        {/* Lagret kommer ur tokenkontraktet. ⛔ Aldrig en siffra här: två
            gissningar i olika komponenter blir en meny bakom en modal. */}
        <Select.Content
          position="popper"
          sideOffset={4}
          className={cx(faltYtaKlass, faltListaBreddKlass, "overflow-hidden")}
        >
          <Select.Viewport className="max-h-72 p-1">
            {options.map((o) => (
              <Select.Item key={o.value} value={o.value} disabled={o.disabled} className={valjAlternativKlass()}>
                <Select.ItemText>{o.label}</Select.ItemText>
                <Select.ItemIndicator className="ml-auto shrink-0 text-accent">
                  <BockIkon size={14} />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}

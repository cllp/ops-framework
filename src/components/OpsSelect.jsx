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
 * @param {{ value: string, label: string, disabled?: boolean, ikon?: import("react").ReactNode }[]} props.options `ikon` (cllp/lifehub.app#1853):
 *   en bild före namnet, i listan och i den stängda väljaren. Den är dekor: namnet för den som lyssnar, och det man skriver för att hoppa i
 *   listan, är bara `label`. Utan `ikon` ritas alternativet som förut. För en agent eller medlem: `<OpsIdentity size="sm" />`.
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
  const valdIkon = options.find((v) => v.value === value)?.ikon;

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
        {/* ⛔ IKONEN STÅR UTANFÖR `Select.Value` OCH `Select.ItemText` (cllp/lifehub.app#1853): Radix läser alternativets namn och bokstavshoppet ur
            texten där, och ett ansikte utan bild är initialer, alltså text. Inuti hade "Claude" hetat "CL Claude". */}
        {valdIkon ? (
          <span data-vald-ikon="" className="flex min-w-0 items-center gap-2">
            <Alternativikon>{valdIkon}</Alternativikon>
            <span className="min-w-0 truncate">
              <Select.Value placeholder={placeholder} />
            </span>
          </span>
        ) : (
          <Select.Value placeholder={placeholder} />
        )}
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
                {o.ikon ? <Alternativikon>{o.ikon}</Alternativikon> : null}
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

/** @param {{ children: import("react").ReactNode }} props */
function Alternativikon({ children }) {
  return (
    <span aria-hidden="true" data-alternativ-ikon="" className="flex shrink-0 items-center">
      {children}
    </span>
  );
}

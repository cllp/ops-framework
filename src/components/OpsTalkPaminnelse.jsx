import { useState } from "react";
import { OpsBanner } from "./OpsBanner.jsx";
import { OpsButton } from "./OpsButton.jsx";
import { OpsDatePicker } from "./OpsDatePicker.jsx";
import { OpsField, OpsInput } from "./OpsField.jsx";
import { OpsModal } from "./OpsModal.jsx";
import { OpsVantar } from "./OpsVantar.jsx";
import { OpsTimePicker } from "./OpsTimePicker.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { rapporteraFel } from "../lib/felrapport.js";
import { ordet } from "../lib/ord.js";
import { tolkaTalkPaminnelse } from "../lib/talkpaminnelse.js";

const ORD = {
  titel: { sv: "Påminnelse", en: "Reminder" },
  rubrik: { sv: "Rubrik", en: "Title" }, dag: { sv: "Dag", en: "Date" }, valjDag: { sv: "Välj dag", en: "Choose date" }, tid: { sv: "Tid", en: "Time" },
  timme: { sv: "Timme", en: "Hour" }, minut: { sv: "Minut", en: "Minute" },
  spara: { sv: "Spara", en: "Save" }, sparar: { sv: "Sparar…", en: "Saving…" }, avbryt: { sv: "Avbryt", en: "Cancel" },
  laser: { sv: "Läser kalendrar", en: "Loading calendars" },
  saknas: { sv: "En synlig kalender och en händelsetyp behövs. Välj dem under Kalender och försök igen.", en: "A visible calendar and an event type are needed. Choose them in Calendar and try again." },
  falt: { sv: "Fyll i rubrik, dag och tid.", en: "Enter a title, date and time." },
  misslyckades: { sv: "Påminnelsen kunde inte sparas. Försök igen.", en: "The reminder could not be saved. Try again." },
};

/** @param {{text:string,onStang:()=>void,kanSpara:boolean,onSpara:(utkast:{rubrik:string,datum:string,tid:string})=>Promise<unknown>,nu?:Date,laddar?:boolean,lasfel?:string}} p */
export function OpsTalkPaminnelse({ text, onStang, kanSpara, onSpara, nu, laddar = false, lasfel }) {
  const sprak = useOpsSprak() === "en" ? "en" : "sv";
  const [utkast, setUtkast] = useState(() => tolkaTalkPaminnelse(text, nu));
  const [fel, setFel] = useState("");
  const [sparar, setSparar] = useState(false);
  const spara = async () => {
    if (sparar || !kanSpara) return;
    if (!utkast.rubrik.trim() || !utkast.datum || !utkast.tid) { setFel(ordet(ORD, "falt", sprak)); return; }
    setSparar(true); setFel("");
    try { await onSpara(utkast); onStang(); }
    catch (e) { rapporteraFel(e, { yta: "OpsTalkPaminnelse", steg: "spara" }); setFel(ordet(ORD, "misslyckades", sprak)); }
    finally { setSparar(false); }
  };
  return <OpsModal open onOpenChange={open => { if (!open && !sparar) onStang(); }} title={ordet(ORD, "titel", sprak)} size="sm" footer={<><OpsButton variant="secondary" disabled={sparar} onClick={onStang}>{ordet(ORD, "avbryt", sprak)}</OpsButton><OpsButton variant="primary" disabled={!kanSpara} busy={sparar} busyLabel={ordet(ORD, "sparar", sprak)} onClick={spara}>{ordet(ORD, "spara", sprak)}</OpsButton></>}>
    <div className="flex flex-col gap-4">
      <OpsField label={ordet(ORD, "rubrik", sprak)}><OpsInput value={utkast.rubrik} disabled={sparar} onChange={rubrik => setUtkast({ ...utkast, rubrik })} /></OpsField>
      <OpsField label={ordet(ORD, "dag", sprak)}><OpsDatePicker locale={sprak === "en" ? "en-GB" : "sv-SE"} placeholder={ordet(ORD, "valjDag", sprak)} value={utkast.datum} disabled={sparar} onChange={datum => setUtkast({ ...utkast, datum: datum ?? "" })} /></OpsField>
      <OpsField label={ordet(ORD, "tid", sprak)}><OpsTimePicker value={utkast.tid} disabled={sparar} timAriaLabel={ordet(ORD, "timme", sprak)} minutAriaLabel={ordet(ORD, "minut", sprak)} onChange={tid => setUtkast({ ...utkast, tid: tid ?? "" })} /></OpsField>
      {laddar ? <OpsVantar text={ordet(ORD, "laser", sprak)} /> : null}
      {lasfel ? <OpsBanner tone="danger" title={lasfel} /> : null}
      {!kanSpara && !laddar && !lasfel ? <OpsBanner tone="warning" title={ordet(ORD, "saknas", sprak)} /> : null}
      {fel ? <p role="alert" className="text-etikett text-danger">{fel}</p> : null}
    </div>
  </OpsModal>;
}

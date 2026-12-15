import { useEffect, useState } from "react";
import { OpsButton } from "./OpsButton.jsx";
import { OpsDatePicker } from "./OpsDatePicker.jsx";
import { OpsField, OpsInput } from "./OpsField.jsx";
import { OpsModal } from "./OpsModal.jsx";
import { OpsVantar } from "./OpsVantar.jsx";
import { OpsTimePicker } from "./OpsTimePicker.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { useOpsToast } from "./OpsToast.jsx";
import { rapporteraFel } from "../lib/felrapport.js";
import { ordet } from "../lib/ord.js";
import { tolkaTalkPaminnelse } from "../lib/talkpaminnelse.js";

const ORD = {
  titel: { sv: "Påminnelse", en: "Reminder" },
  rubrik: { sv: "Rubrik", en: "Title" }, dag: { sv: "Dag", en: "Date" }, valjDag: { sv: "Välj dag", en: "Choose date" }, tid: { sv: "Tid", en: "Time" },
  timme: { sv: "Timme", en: "Hour" }, minut: { sv: "Minut", en: "Minute" },
  spara: { sv: "Spara", en: "Save" }, sparar: { sv: "Sparar…", en: "Saving…" }, avbryt: { sv: "Avbryt", en: "Cancel" },
  laser: { sv: "Läser kalendrar", en: "Loading calendars" },
  saknas: { sv: "En synlig kalender och en händelsetyp behövs.", en: "A visible calendar and an event type are needed." },
  falt: { sv: "Fyll i rubrik, dag och tid.", en: "Enter a title, date and time." },
  misslyckades: { sv: "Påminnelsen kunde inte sparas. Försök igen.", en: "The reminder could not be saved. Try again." },
};

/**
 * @typedef {{ rubrik: string, datum: string, tid: string }} Paminnelseutkast
 * @typedef {{ etikett: string, spara: (utkast: Paminnelseutkast) => Promise<unknown> } | { etikett: string, onClick: () => void }} Paminnelseatgard
 * @typedef {{ text: string, atgard?: Paminnelseatgard }} Paminnelsehinder
 */

/**
 * Påminnelsen ur TALK (0.294.0, cllp/lifehub.app#1118 del 1).
 *
 * ⛔ HINDRET SÄGER VAD SOM SAKNAS OCH GER EN VÄG PÅ ETT TRYCK (0.302.0, cllp/lifehub.app#1218). CP 2026-12-08 17.45 i telefonen: "Kunde inte spara
 * en påminnelse. Se gul." Rutan sade "En synlig kalender och en händelsetyp behövs. Välj dem under Kalender och försök igen." och Spara var avstängd.
 * Den sade inte vilket av de två som saknades, och "under Kalender" var en återvändsgränd för den som bara ville spara. Ramverket vet inte vad
 * som saknas, appen vet. Därför ger appen `hinder`: texten, och en åtgärd. `atgard.spara` ersätter Spara (samma väntan, samma fel, dialogen stängs
 * när den lyckats), till exempel "Spara i Kalender och visa den". `atgard.onClick` är en knapp i rutan, till exempel vägen till kalendrarna.
 * Utan `hinder` står den allmänna texten kvar, utan återvändsgränden.
 *
 * ⛔ HINDER OCH FEL SYNS SOM EN FLYTANDE VARNING, ALDRIG SOM EN GUL RUTA I FLÖDET (0.323.0, cllp/lifehub.app#1218 och beslutet i #1310). CP: "Bort med
 * dom jävla rutorna", "De behöver vara flytande varningar om det skall komma upp, som man kan stänga". Hindret, ett läsfel och ett misslyckat sparande
 * visas i `OpsToast` (kvar tills de stängs, med kryss, `nyckel` så att samma varning inte läggs på hög) och trycker inte undan dialogens fält. En
 * stängd varning visas inte igen förrän hindret ändras. Texten ligger också som `sr-only` i dialogen, eftersom Radix döljer allt utanför dialogen för
 * skärmläsare. Fältfelet "Fyll i rubrik, dag och tid" hör till fälten och står kvar under dem. Kräver `OpsToastProvider` (skalet har den).
 *
 * @param {{text:string,onStang:()=>void,kanSpara:boolean,onSpara:(utkast:Paminnelseutkast)=>Promise<unknown>,nu?:Date,laddar?:boolean,lasfel?:string,hinder?:Paminnelsehinder}} p
 */
export function OpsTalkPaminnelse({ text, onStang, kanSpara, onSpara, nu, laddar = false, lasfel, hinder }) {
  kontrolleraHinder(hinder);
  const sprak = useOpsSprak() === "en" ? "en" : "sv";
  const [utkast, setUtkast] = useState(() => tolkaTalkPaminnelse(text, nu));
  const [fel, setFel] = useState("");
  const [sparar, setSparar] = useState(false);
  const toast = useOpsToast();
  const visaHinder = !kanSpara && !laddar && !lasfel;
  const atgard = visaHinder ? hinder?.atgard : undefined;
  // Spara, eller hindrets sparande när Spara inte går (`atgard.spara`). `null`: inget att spara med.
  const sparaMed = kanSpara ? onSpara : atgard && "spara" in atgard ? atgard.spara : null;
  const hinderText = visaHinder ? hinder?.text ?? ordet(ORD, "saknas", sprak) : "";
  const hinderKlick = atgard && "onClick" in atgard ? atgard.onClick : undefined;
  const hinderEtikett = atgard && "onClick" in atgard ? atgard.etikett : undefined;
  // Varningen läggs när hindret uppstår eller ändras, och går att stänga. `toast.show` byter ut en med samma nyckel.
  useEffect(() => {
    if (hinderText) toast.show({ tone: "info", title: hinderText, kvar: true, nyckel: "talk-paminnelse-hinder", atgard: hinderKlick && hinderEtikett ? { etikett: hinderEtikett, onKlick: hinderKlick } : undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `toast` är en ny omslagsfunktion i varje rendering, och varningen ska bara läggas när hindret ändras.
  }, [hinderText, hinderEtikett]);
  useEffect(() => {
    if (lasfel) toast.show({ tone: "danger", title: lasfel, kvar: true, nyckel: "talk-paminnelse-lasfel" });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- samma skäl som ovan.
  }, [lasfel]);
  const spara = async () => {
    if (sparar || !sparaMed) return;
    if (!utkast.rubrik.trim() || !utkast.datum || !utkast.tid) { setFel(ordet(ORD, "falt", sprak)); return; }
    setSparar(true); setFel("");
    try { await sparaMed(utkast); onStang(); }
    catch (e) { rapporteraFel(e, { yta: "OpsTalkPaminnelse", steg: "spara" }); toast.show({ tone: "danger", title: ordet(ORD, "misslyckades", sprak), kvar: true, nyckel: "talk-paminnelse-misslyckades" }); }
    finally { setSparar(false); }
  };
  const sparaEtikett = !kanSpara && atgard && "spara" in atgard ? atgard.etikett : ordet(ORD, "spara", sprak);
  return <OpsModal open onOpenChange={open => { if (!open && !sparar) onStang(); }} title={ordet(ORD, "titel", sprak)} size="sm" footer={<><OpsButton variant="secondary" disabled={sparar} onClick={onStang}>{ordet(ORD, "avbryt", sprak)}</OpsButton><OpsButton variant="primary" disabled={!sparaMed} busy={sparar} busyLabel={ordet(ORD, "sparar", sprak)} onClick={spara}>{sparaEtikett}</OpsButton></>}>
    <div className="flex flex-col gap-4">
      <OpsField label={ordet(ORD, "rubrik", sprak)}><OpsInput value={utkast.rubrik} disabled={sparar} onChange={rubrik => setUtkast({ ...utkast, rubrik })} /></OpsField>
      <OpsField label={ordet(ORD, "dag", sprak)}><OpsDatePicker locale={sprak === "en" ? "en-GB" : "sv-SE"} placeholder={ordet(ORD, "valjDag", sprak)} value={utkast.datum} disabled={sparar} onChange={datum => setUtkast({ ...utkast, datum: datum ?? "" })} /></OpsField>
      <OpsField label={ordet(ORD, "tid", sprak)}><OpsTimePicker value={utkast.tid} disabled={sparar} timAriaLabel={ordet(ORD, "timme", sprak)} minutAriaLabel={ordet(ORD, "minut", sprak)} onChange={tid => setUtkast({ ...utkast, tid: tid ?? "" })} /></OpsField>
      {laddar ? <OpsVantar text={ordet(ORD, "laser", sprak)} /> : null}
      {hinderText || lasfel ? <p role="status" className="sr-only">{lasfel || hinderText}</p> : null}
      {fel ? <p role="alert" className="text-etikett text-danger">{fel}</p> : null}
    </div>
  </OpsModal>;
}

/**
 * ⛔ ETT HINDER UTAN TEXT ELLER MED EN ÅTGÄRD SOM INTE GÅR ATT TRYCKA PÅ KASTAR. En tom ruta, eller en knapp som varken sparar eller leder
 * någonstans, hade varit samma återvändsgränd som #1218 tog bort.
 * @param {Paminnelsehinder | undefined} hinder
 */
function kontrolleraHinder(hinder) {
  if (hinder === undefined) return;
  if (!hinder || typeof hinder.text !== "string" || !hinder.text.trim()) throw new Error("OpsTalkPaminnelse: hinder ska ha text, det som saknas sagt för den som ska spara.");
  const a = hinder.atgard;
  if (a === undefined) return;
  const medSpara = typeof (/** @type {any} */ (a).spara) === "function";
  const medKlick = typeof (/** @type {any} */ (a).onClick) === "function";
  if (!a || typeof a.etikett !== "string" || !a.etikett.trim() || medSpara === medKlick) {
    throw new Error("OpsTalkPaminnelse: hinder.atgard ska ha en etikett och precis en av spara (sparar i stället för Spara) och onClick (en knapp i rutan).");
  }
}

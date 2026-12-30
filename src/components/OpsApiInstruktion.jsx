import { useOpsSprak } from "./OpsSprak.jsx";
import { apiAdress, apiInstruktion } from "../lib/apiinstruktion.js";
import { forvalda } from "../lib/ord.js";
import { KopieraIkon } from "./icons.jsx";
import { OpsBanner } from "./OpsBanner.jsx";
import { OpsButton } from "./OpsButton.jsx";
import { useKopiera } from "./useKopiera.js";

/**
 * Adressen för anropen, och knappen som ger en färdig text till personens AI (cllp/lifehub.app#1896). Texten bor i `lib/apiinstruktion.js`.
 *
 * Händelsen: en riktig person kopierade sin nyckel och fick inte veta vart den ska skickas. CP: "API-adressen till LIFE HUB står inte för Rob när han kopierat nyckeln. Han
 * behöver en prompt."
 *
 * ⛔ NYCKELN STÅR ALDRIG I TEXTEN, och delen tar inte emot någon. Texten klistras in i en chatt, och en nyckel där är en nyckel i någon annans logg.
 *
 * @satisfies {import("../lib/ord.js").Ordbok}
 */
export const ORD_API_INSTRUKTION = {
  adress: { sv: "Adress för anropen", en: "Address for the requests" },
  hjalp: {
    sv: "Ge instruktionen till din AI. Nyckeln står inte i den, men den säger var nyckeln ska läggas.",
    en: "Give the instructions to your AI. The key is not in them, but they say where to put it.",
  },
  kopieraAdressen: { sv: "Kopiera adressen", en: "Copy the address" },
  kopieraInstruktionen: { sv: "Kopiera instruktionen", en: "Copy the instructions" },
  adressKopierad: { sv: "Adressen är kopierad.", en: "The address is copied." },
  instruktionKopierad: { sv: "Instruktionen är kopierad.", en: "The instructions are copied." },
  adressFel: { sv: "Det gick inte att kopiera. Markera adressen och kopiera den för hand.", en: "Copying failed. Select the address and copy it by hand." },
  instruktionFel: { sv: "Det gick inte att kopiera. Markera texten och kopiera den för hand.", en: "Copying failed. Select the text and copy it by hand." },
};

/**
 * En hubb: adressen som text och de två knapparna.
 *
 * @param {{ adress: string, namn?: string, sprak: string, o: Record<string, string> }} props
 */
function Hubbrad({ adress, namn, sprak, o }) {
  const adressen = useKopiera("OpsApiInstruktion");
  const instruktionen = useKopiera("OpsApiInstruktion");
  const text = apiInstruktion(adress, sprak);
  const knappnamn = (/** @type {string} */ ord) => (namn ? `${ord}: ${namn}` : ord);
  return (
    <div data-api-hubb="" className="flex min-w-0 flex-col gap-2">
      <p className="m-0 text-etikett text-ink-secondary">{namn ? `${o.adress}: ${namn}` : o.adress}</p>
      <p className="m-0 select-all break-all text-etikett text-ink">{apiAdress(adress)}</p>
      <div className="flex flex-wrap items-center gap-2">
        <OpsButton size="sm" variant="secondary" ariaLabel={knappnamn(o.kopieraInstruktionen)} onClick={() => { adressen.nolla(); instruktionen.kopiera(text); }}>
          <KopieraIkon size={16} />
          {o.kopieraInstruktionen}
        </OpsButton>
        <OpsButton size="sm" variant="secondary" ariaLabel={knappnamn(o.kopieraAdressen)} onClick={() => { instruktionen.nolla(); adressen.kopiera(apiAdress(adress)); }}>
          <KopieraIkon size={16} />
          {o.kopieraAdressen}
        </OpsButton>
        {/* ⛔ Statusraden finns också när den är tom, så att den läses upp när texten kommer (som `LankRad`). */}
        <span role="status" className="text-etikett text-ink-secondary">{instruktionen.kopierat ? o.instruktionKopierad : adressen.kopierat ? o.adressKopierad : ""}</span>
      </div>
      {adressen.misslyckades || instruktionen.misslyckades ? <OpsBanner tone="danger" title={instruktionen.misslyckades ? o.instruktionFel : o.adressFel} /> : null}
      {instruktionen.misslyckades ? <p data-api-instruktion-text="" className="m-0 select-all whitespace-pre-wrap wrap-anywhere rounded-base border border-line bg-raised p-3 text-etikett text-ink">{text}</p> : null}
    </div>
  );
}

/**
 * Adressen och knapparna Kopiera instruktionen och Kopiera adressen. Ställs intill Kopiera nyckeln. ⛔ Appen skickar in hubbens adress: ramverket känner ingen.
 *
 * @param {object} props
 * @param {string | ReadonlyArray<{ adress: string, namn: string }>} props.adress Hubbens adress, utan `/api/v1`. En lista när samma nyckel gäller i flera hubbar: då en rad per hubb,
 *   med hubbens namn. En lista med en hubb ritas som en enda adress, och en tom lista ritar inget.
 * @param {string} [props.sprak]
 */
export function OpsApiInstruktion({ adress, sprak: sprakProp }) {
  const kontext = useOpsSprak();
  const sprak = sprakProp ?? kontext;
  const o = forvalda(ORD_API_INSTRUKTION, sprak);
  const hubbar = typeof adress === "string" ? [{ adress, namn: "" }] : adress;
  if (hubbar.length === 0) return null;
  return (
    <div data-api-instruktion="" className="flex min-w-0 flex-col gap-3">
      {hubbar.map((h) => (
        <Hubbrad key={h.adress} adress={h.adress} namn={hubbar.length > 1 ? h.namn : ""} sprak={sprak} o={o} />
      ))}
      <p className="m-0 text-hjalp text-ink-secondary">{o.hjalp}</p>
    </div>
  );
}

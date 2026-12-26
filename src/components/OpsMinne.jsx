import { useState } from "react";
import { Bookmark } from "lucide-react";
import { farAndraMinne, minnestextFel } from "../lib/minne.js";
import { NAMN_RESERV } from "../lib/personnamn.js";
import { modulTillbaka } from "../lib/modulram.js";
import { OpsButton } from "./OpsButton.jsx";
import { OpsEmpty } from "./OpsEmpty.jsx";
import { OpsList, OpsListRow } from "./OpsList.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { OpsView } from "./OpsView.jsx";
import { formatDateTime } from "../lib/format.js";
import { ordet } from "../lib/ord.js";

/**
 * Minnets texter på båda språken (lifehub.app#1156, B14).
 *
 * ⛔ HÄNDELSEN: QA-svepet #801. Minnet förklarade sig bara när det var tomt ("Lyft en slutsats ur en tråd"), så den som öppnade ett minne
 * med rader såg en lista utan att veta vad den var eller att agenten läser den. Och alla minnets texter var svenska, också i en engelsk app.
 * `beskrivning` står nu alltid under rubriken, och varje text vyn ritar själv kommer härifrån (`ordet`), på det språk `useOpsSprak` ger.
 */
export const ORD_OPSMINNE = {
  rubrik: { sv: "Minne", en: "Memory" },
  beskrivning: { sv: "Här står det gruppen lyft ur trådarna, och agenten kan läsa det.", en: "This is what the group has saved from threads, and the agent can read it." },
  hamtar: { sv: "Hämtar minnet", en: "Loading the memory" },
  tomt: { sv: "Minnet är tomt.", en: "The memory is empty." },
  tomtHur: { sv: "Lyft en slutsats ur en tråd, så syns den här.", en: "Save a conclusion from a thread, and it shows up here." },
  lista: { sv: "Minnet", en: "Memory" },
  texten: { sv: "Texten i minnet", en: "The text in memory" },
  spara: { sv: "Spara", en: "Save" },
  avbryt: { sv: "Avbryt", en: "Cancel" },
  andra: { sv: "Ändra", en: "Edit" },
  taBort: { sv: "Ta bort", en: "Delete" },
  trasigEn: { sv: "1 rad kunde inte läsas och visas inte.", en: "1 line could not be read and is not shown." },
  trasigaFler: { sv: "{antal} rader kunde inte läsas och visas inte.", en: "{antal} lines could not be read and are not shown." },
  kallaSamtal: { sv: "Samtal", en: "Conversation" },
  kallaTrad: { sv: "Tråd", en: "Thread" },
  kallaMeddelande: { sv: "Meddelande", en: "Message" },
  kallaSaknas: { sv: "Källa saknas", en: "Source missing" },
  tidSaknas: { sv: "Tid saknas", en: "Time missing" },
};

/**
 * Gruppens minne: listan hela gruppen ser, och ändra eller ta bort för den som lyfte raden och för ägaren.
 *
 * Komponenten skriver ingenting själv. `onAndra` och `onTaBort` är appens källa, och den sätter klockan.
 * Saknas en av dem kastar vyn: en knapp som inte gör något är ett tyst fel.
 *
 * ⛔ `arAgare` KRÄVS SOM ETT SVAR. `true` när den inloggade är gruppens ägare, `false` annars. Utan propen
 * hade ägarens knappar uteblivit och sidan sett ut som att minnet bara kan läsas.
 *
 * @param {object} props
 * @param {readonly (import("../lib/minne.js").Minnesrad & { id: string })[]} props.rader
 * @param {string | null} [props.fel] Läsningen misslyckades. Tom lista med fel är inte "minnet är tomt".
 * @param {readonly { id: string, fel: string }[]} [props.trasiga]
 * @param {boolean} [props.laddar]
 * @param {string} props.uid Den inloggades id. Tom sträng när ingen är inloggad.
 * @param {boolean} props.arAgare
 * @param {(id: string, text: string) => void | Promise<void>} props.onAndra
 * @param {(id: string) => void | Promise<void>} props.onTaBort
 * @param {string} props.hubHref Hubbens adress. Tillbaka-raden behöver den.
 * @param {string} [props.hubEtikett]
 * @param {(href: string, event: any) => void} [props.onNavigate]
 */
export function OpsMinne({ rader, fel = null, trasiga = [], laddar = false, uid, arAgare, onAndra, onTaBort, hubHref, hubEtikett, onNavigate }) {
  if (typeof uid !== "string") {
    throw new Error("OpsMinne: uid krävs, den inloggades id, eller en tom sträng när ingen är inloggad.");
  }
  if (typeof arAgare !== "boolean") {
    throw new Error("OpsMinne: arAgare krävs, true när den inloggade är gruppens ägare och false annars. Utan propen syns ägarens knappar inte.");
  }
  if (typeof onAndra !== "function" || typeof onTaBort !== "function") {
    throw new Error("OpsMinne: onAndra och onTaBort krävs. Utan dem är Ändra och Ta bort knappar som inte gör något.");
  }
  if (typeof hubHref !== "string" || hubHref === "") {
    throw new Error("OpsMinne: hubHref krävs, hubbens adress. En tillbaka-rad som inte vet vart den leder är en knapp som inte gör något.");
  }
  const sprak = useOpsSprak();
  const o = (/** @type {keyof typeof ORD_OPSMINNE} */ nyckel) => ordet(ORD_OPSMINNE, nyckel, sprak);
  const [redigerar, setRedigerar] = useState(/** @type {string | null} */ (null));
  const [utkast, setUtkast] = useState("");
  const [handlingsfel, setHandlingsfel] = useState(/** @type {string | null} */ (null));
  // ⛔ Sparar en ändring just nu (0.129.0, cllp/lifehub.app#217). En `type="submit"` har ingen `onClick` att läsa ett löfte ur, så knappen får veta det här.
  const [sparar, setSparar] = useState(false);
  const jag = { uid, roll: arAgare ? "agare" : "medlem" };

  /** @param {string} id @param {string} text */
  const spara = async (id, text) => {
    if (sparar) return;
    setHandlingsfel(null);
    const textfel = minnestextFel(text, sprak);
    if (textfel) {
      setHandlingsfel(textfel);
      return;
    }
    setSparar(true);
    try {
      await onAndra(id, text);
      setRedigerar(null);
    } catch (e) {
      setHandlingsfel(e instanceof Error ? e.message : String(e));
    } finally {
      setSparar(false);
    }
  };
  /** @param {string} id */
  const taBort = async (id) => {
    setHandlingsfel(null);
    try {
      await onTaBort(id);
      if (redigerar === id) setRedigerar(null);
    } catch (e) {
      setHandlingsfel(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <OpsView tillbaka={modulTillbaka({ namn: o("rubrik"), beskrivning: o("beskrivning"), hubHref, hubEtikett, onNavigate, sprak })}>
      <div data-minne="" className="flex flex-col gap-4">
        {trasiga.length > 0 ? (
          <div role="status" data-minne-trasiga={trasiga.length} className="text-meta text-ink-muted">
            <p>{trasiga.length === 1 ? o("trasigEn") : o("trasigaFler").replace("{antal}", String(trasiga.length))}</p>
            <ul>
              {trasiga.map((t) => (
                <li key={t.id}>{t.id}: {t.fel}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {fel ? <p role="alert" data-minne-fel="">{fel}</p> : null}
        {handlingsfel ? <p role="alert" data-minne-handling="">{handlingsfel}</p> : null}
        {fel ? null : laddar ? (
          <OpsEmpty busy title={o("hamtar")} busyLabel={o("hamtar")} />
        ) : rader.length === 0 ? (
          <OpsEmpty title={o("tomt")} description={o("tomtHur")} />
        ) : (
          <OpsList ariaLabel={o("lista")} divided>
            {rader.map((rad) => {
              const far = farAndraMinne(rad, jag);
              const oppen = redigerar === rad.id;
              return (
                <OpsListRow key={rad.id}>
                  <span className="text-ink-secondary" aria-hidden="true">
                    <Bookmark size={20} />
                  </span>
                  <span className="min-w-0 flex-1">
                    {oppen ? (
                      <form
                        className="flex flex-col gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          spara(rad.id, utkast);
                        }}
                      >
                        <label className="flex flex-col gap-1">
                          <span className="sr-only">{o("texten")}</span>
                          <textarea
                            value={utkast}
                            onChange={(e) => setUtkast(e.target.value)}
                            rows={4}
                            className="min-h-24 w-full rounded-base border border-line bg-canvas px-2.5 py-2 text-etikett text-ink outline-none focus-visible:border-accent"
                          />
                        </label>
                        <span className="flex flex-wrap gap-2">
                          <OpsButton type="submit" busy={sparar}>{o("spara")}</OpsButton>
                          <OpsButton type="button" variant="ghost" onClick={() => setRedigerar(null)}>{o("avbryt")}</OpsButton>
                        </span>
                      </form>
                    ) : (
                      <span className="block whitespace-pre-wrap text-etikett text-ink">{rad.text}</span>
                    )}
                    <span className="mt-1 block text-meta text-ink-muted">
                      {kallanamn(rad.kalla.slag, sprak)} · {rad.lyftAv.namn || NAMN_RESERV[sprak === "en" ? "en" : "sv"].saknas} · {nar(rad.lyft, sprak)}
                    </span>
                    {far && !oppen ? (
                      <span className="mt-2 flex flex-wrap gap-2">
                        <OpsButton
                          type="button"
                          variant="ghost"
                          onClick={() => {
                            setUtkast(rad.text);
                            setRedigerar(rad.id);
                            setHandlingsfel(null);
                          }}
                        >
                          {o("andra")}
                        </OpsButton>
                        <OpsButton type="button" variant="ghost" onClick={() => taBort(rad.id)}>{o("taBort")}</OpsButton>
                      </span>
                    ) : null}
                  </span>
                </OpsListRow>
              );
            })}
          </OpsList>
        )}
      </div>
    </OpsView>
  );
}

/** @param {string} slag @param {string} sprak */
function kallanamn(slag, sprak) {
  if (slag === "samtal") return ordet(ORD_OPSMINNE, "kallaSamtal", sprak);
  if (slag === "trad") return ordet(ORD_OPSMINNE, "kallaTrad", sprak);
  if (slag === "meddelande") return ordet(ORD_OPSMINNE, "kallaMeddelande", sprak);
  return ordet(ORD_OPSMINNE, "kallaSaknas", sprak);
}

/** @param {number} ms @param {string} sprak */
function nar(ms, sprak) {
  if (!Number.isInteger(ms)) return ordet(ORD_OPSMINNE, "tidSaknas", sprak);
  // ⛔ Ramverkets tidsstämpel (0.194.0), inte `toLocaleString`, som gav sekunder och enhetens zon.
  return formatDateTime(ms, { locale: sprak });
}

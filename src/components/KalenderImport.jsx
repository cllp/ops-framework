import { useEffect, useRef, useState } from "react";
import { IMPORT_TAK, tolkaImport } from "../lib/kalenderimport.js";
import { ordet } from "../lib/ord.js";
import { OpsBanner } from "./OpsBanner.jsx";
import { OpsButton } from "./OpsButton.jsx";
import { OpsModal } from "./OpsModal.jsx";
import { OpsSelect } from "./OpsSelect.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { OpsCheckbox } from "./OpsToggle.jsx";
import { OpsVantar } from "./OpsVantar.jsx";

/**
 * Knappen Lägg in i kalendern under en tolkad kalenderfil, och rutan bakom den (cllp/lifehub.app#884).
 *
 * ⛔ APPEN SKRIVER, RAMVERKET FRÅGAR. Vilken kalender, vilka typer, vad som redan finns och själva skrivningen kommer ur `handelseImport`. Utan propen
 * ritas ingen knapp, och appen utelämnar den för den som inte får skapa händelser.
 * ⛔ VAD SOM REDAN FINNS FRÅGAS TVÅ GÅNGER: när rutan öppnas, och igen när man trycker, så att en händelse som lagts in under tiden inte blir två.
 *
 * @typedef {object} HandelseImport
 * @property {string} [kalender] Kalenderns namn, som det står i rutan.
 * @property {ReadonlyArray<{ value: string, label: string }>} [typer] Händelsetyperna att välja bland.
 * @property {string} [forvaldTyp]
 * @property {(nycklar: string[]) => Promise<Iterable<string>>} finnsRedan De av nycklarna som redan har en händelse.
 * @property {(handelse: import("../lib/kalenderimport.js").Importhandelse, val: { typ: string }) => Promise<unknown>} laggIn En händelse, samma väg som Ny händelse.
 *
 * @param {{ text: string, handelseImport: HandelseImport }} props
 */
export function KalenderImport({ text, handelseImport }) {
  const sprak = useOpsSprak();
  const o = (/** @type {keyof typeof ORD_KALENDERIMPORT} */ k) => ordet(ORD_KALENDERIMPORT, k, sprak);
  const [oppen, setOppen] = useState(false);
  return (
    <div data-kalenderimport="">
      <OpsButton variant="secondary" size="sm" onClick={() => setOppen(true)}>
        {o("knapp")}
      </OpsButton>
      <OpsModal open={oppen} onOpenChange={setOppen} title={o("knapp")}>
        {oppen ? <Valet text={text} handelseImport={handelseImport} onStang={() => setOppen(false)} /> : null}
      </OpsModal>
    </div>
  );
}

/** @param {{ text: string, handelseImport: HandelseImport, onStang: () => void }} props */
function Valet({ text, handelseImport, onStang }) {
  const sprak = useOpsSprak();
  const o = (/** @type {keyof typeof ORD_KALENDERIMPORT} */ k) => ordet(ORD_KALENDERIMPORT, k, sprak);
  const [fil] = useState(() => tolkaImport(text));
  const { handelser } = fil;
  const [typ, setTyp] = useState(handelseImport.forvaldTyp ?? handelseImport.typer?.[0]?.value ?? "");
  // `null` medan appen svarar på vad som redan finns.
  const [finns, setFinns] = useState(/** @type {Set<string> | null} */ (null));
  const [valda, setValda] = useState(/** @type {Set<string>} */ (new Set()));
  const [inlagda, setInlagda] = useState(/** @type {Set<string>} */ (new Set()));
  const [fel, setFel] = useState(/** @type {Record<string, string>} */ ({}));
  const [lasfel, setLasfel] = useState("");
  const [klart, setKlart] = useState(/** @type {number | null} */ (null));
  const [forsok, setForsok] = useState(0);
  const prop = useRef(handelseImport);
  prop.current = handelseImport;
  const meddelande = (/** @type {unknown} */ e) => (e instanceof Error && e.message ? e.message : String(e));
  // En dubbel rad i filen har samma nyckel som den första, så raderna märks med sin plats.
  const rader = handelser.map((h, i) => ({ h, id: String(i) }));

  useEffect(() => {
    let kvar = true;
    setFinns(null);
    setLasfel("");
    Promise.resolve()
      .then(() => prop.current.finnsRedan(handelser.filter((h) => !h.skal).map((h) => h.nyckel)))
      .then((svar) => {
        if (!kvar) return;
        const s = new Set(svar);
        setFinns(s);
        setValda(new Set(handelser.filter((h) => !h.skal && !s.has(h.nyckel)).slice(0, IMPORT_TAK).map((h) => h.nyckel)));
      })
      .catch((e) => {
        if (kvar) setLasfel(meddelande(e));
      });
    return () => {
      kvar = false;
    };
  }, [handelser, forsok]);

  if (lasfel) {
    return (
      <OpsBanner tone="danger" title={o("lasfel")} action={<OpsButton variant="secondary" size="sm" onClick={() => setForsok((n) => n + 1)}>{o("igen")}</OpsButton>}>
        {lasfel}
      </OpsBanner>
    );
  }
  if (!finns) return <OpsVantar text={o("tittar")} />;

  const gar = (/** @type {import("../lib/kalenderimport.js").Importhandelse} */ h) => !h.skal && !finns.has(h.nyckel) && !inlagda.has(h.nyckel);
  const antal = handelser.filter((h) => gar(h) && valda.has(h.nyckel)).length;
  const kvar = handelser.filter(gar).length;

  async function laggIn() {
    const attLagga = handelser.filter((h) => gar(h) && valda.has(h.nyckel));
    setKlart(null);
    setFel({});
    let redan;
    try {
      redan = new Set(await prop.current.finnsRedan(attLagga.map((h) => h.nyckel)));
    } catch (e) {
      setLasfel(meddelande(e));
      return;
    }
    setFinns((f) => new Set([...(f ?? []), ...redan]));
    let n = 0;
    for (const h of attLagga) {
      if (redan.has(h.nyckel)) continue;
      try {
        await prop.current.laggIn(h, { typ });
        n++;
        setInlagda((s) => new Set(s).add(h.nyckel));
      } catch (e) {
        setFel((f) => ({ ...f, [h.nyckel]: meddelande(e) }));
      }
    }
    setKlart(n);
  }

  // Allt valt är inlagt: då är Klar det enda som är kvar att trycka på.
  const fardig = klart !== null && antal === 0;
  const kalender = handelseImport.kalender || o("kalendern");
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {fardig ? null : <p className="m-0 text-etikett text-ink-muted">{o("antal").replace("{valda}", String(antal)).replace("{alla}", String(handelser.length)).replace("{kalender}", kalender)}</p>}
      {klart !== null ? <OpsBanner tone={Object.keys(fel).length ? "warning" : "success"} title={o("klart").replace("{antal}", String(klart))} /> : null}
      {kvar > IMPORT_TAK ? <p className="m-0 text-meta text-ink-muted">{o("tak").replace("{tak}", String(IMPORT_TAK))}</p> : null}
      {fil.utanSlut ? <p className="m-0 text-meta text-ink-muted">{o("utanSlut")}</p> : null}
      {fil.avkortad ? <p className="m-0 text-meta text-ink-muted">{o("avkortad").replace("{antal}", String(handelser.length))}</p> : null}
      {handelseImport.typer && handelseImport.typer.length > 1 ? (
        <OpsSelect ariaLabel={o("typ")} value={typ} onChange={setTyp} options={[...handelseImport.typer]} />
      ) : null}
      <ul data-kalenderimport-lista="" className="m-0 flex max-h-96 list-none flex-col gap-2 overflow-auto p-0">
        {rader.map(({ h, id }) => {
          const stang = !gar(h) || (antal >= IMPORT_TAK && !valda.has(h.nyckel));
          const lage = h.skal
            ? o(`skal_${h.skal}`).replace("{regel}", regelord(h.regel, sprak, o))
            : inlagda.has(h.nyckel)
              ? o("inlagd")
              : finns.has(h.nyckel)
                ? o("finns")
                : fel[h.nyckel]
                  ? `${o("felrad")} ${fel[h.nyckel]}`
                  : "";
          return (
            <li key={id} data-kalenderimport-rad={h.skal || (finns.has(h.nyckel) ? "finns" : inlagda.has(h.nyckel) ? "inlagd" : "ny")} className="flex min-w-0 flex-col">
              <OpsCheckbox
                label={h.rubrik || o("utanRubrik")}
                checked={gar(h) && valda.has(h.nyckel)}
                disabled={stang}
                onChange={(/** @type {boolean} */ pa) =>
                  setValda((v) => {
                    const ny = new Set(v);
                    if (pa) ny.add(h.nyckel);
                    else ny.delete(h.nyckel);
                    return ny;
                  })
                }
              />
              <span className="pl-6.5 text-meta break-words text-ink-muted">{[narText(h, sprak, o), lage].filter(Boolean).join(", ")}</span>
            </li>
          );
        })}
      </ul>
      <div className="flex justify-end gap-2">
        <OpsButton variant={fardig ? "primary" : "secondary"} onClick={onStang}>
          {klart !== null ? o("stang") : o("avbryt")}
        </OpsButton>
        {fardig ? null : (
          <OpsButton variant="primary" disabled={antal === 0} busyLabel={o("lagger")} onClick={laggIn}>
            {o("laggIn").replace("{antal}", String(antal))}
          </OpsButton>
        )}
      </div>
    </div>
  );
}

/**
 * Regeln vi inte räknar, med vardagsord när den är av den vanliga sorten (den sista fredagen i månaden). Annars inget tillägg: skälet står redan.
 * @param {string} regel @param {string} sprak @param {(k: any) => string} o
 */
function regelord(regel, sprak, o) {
  const dag = /BYDAY=([+-]?\d+)?(MO|TU|WE|TH|FR|SA|SU)(?:;|$)/.exec(regel);
  const nr = String(dag?.[1] ?? /BYSETPOS=(-?\d+)/.exec(regel)?.[1]).replace("+", "");
  if (!dag || !["1", "2", "3", "4", "5", "-1", "-2"].includes(nr) || !regel.startsWith("FREQ=MONTHLY")) return "";
  // 2024-01-01 var en måndag.
  const namn = new Intl.DateTimeFormat(sprak === "en" ? "en-GB" : "sv-SE", { weekday: "long", timeZone: "UTC" }).format(Date.UTC(2024, 0, 1 + ["MO", "TU", "WE", "TH", "FR", "SA", "SU"].indexOf(dag[2])));
  return ` (${o("imanaden").replace("{nr}", o(`nr_${nr}`)).replace("{dag}", namn)})`;
}

/**
 * När händelsen är, i svensk tid: dagen, klockslaget och slutet, och platsen.
 * @param {import("../lib/kalenderimport.js").Importhandelse} h @param {string} sprak @param {(k: any) => string} o
 */
function narText(h, sprak, o) {
  if (!h.datum) return "";
  const dag = (/** @type {string} */ d) => new Intl.DateTimeFormat(sprak === "en" ? "en-GB" : "sv-SE", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
  let nar = h.heldag ? `${dag(h.datum)}${h.slutDatum ? ` ${o("till")} ${dag(h.slutDatum)}` : ""}, ${o("heldag")}` : `${dag(h.datum)} ${h.tid}`;
  if (!h.heldag && h.slutTid) nar += ` ${o("till")} ${h.slutDatum ? `${dag(h.slutDatum)} ` : ""}${h.slutTid}`;
  if (h.omraknad) nar += ` (${o("svensk")})`;
  return h.plats ? `${nar}, ${h.plats}` : nar;
}

/** @type {import("../lib/ord.js").Ordbok} */
const ORD_KALENDERIMPORT = {
  knapp: { sv: "Lägg in i kalendern", en: "Add to the calendar" },
  kalendern: { sv: "kalendern", en: "the calendar" },
  tittar: { sv: "Ser vad som redan finns.", en: "Checking what is already there." },
  lasfel: { sv: "Det gick inte att se vad som redan finns.", en: "Could not check what is already there." },
  igen: { sv: "Försök igen", en: "Try again" },
  antal: { sv: "{valda} av {alla} läggs in i {kalender}.", en: "{valda} of {alla} will be added to {kalender}." },
  tak: { sv: "Högst {tak} åt gången. Öppna filen igen för resten.", en: "At most {tak} at a time. Open the file again for the rest." },
  utanSlut: { sv: "En upprepning utan slut tas med ett år framåt.", en: "A repeat with no end is added for one year ahead." },
  avkortad: { sv: "Filen har fler händelser. Bara de första {antal} visas.", en: "The file has more events. Only the first {antal} are shown." },
  typ: { sv: "Typ", en: "Type" },
  utanRubrik: { sv: "Utan rubrik", en: "No title" },
  finns: { sv: "finns redan", en: "already there" },
  inlagd: { sv: "inlagd", en: "added" },
  felrad: { sv: "lades inte in:", en: "was not added:" },
  skal_installd: { sv: "går inte att lägga in: inställd", en: "cannot be added: cancelled" },
  skal_upprepning: { sv: "går inte att lägga in: upprepningen stöds inte{regel}", en: "cannot be added: the repeat rule is not supported{regel}" },
  imanaden: { sv: "{nr} {dag}en i månaden", en: "the {nr} {dag} of the month" },
  nr_1: { sv: "första", en: "first" },
  nr_2: { sv: "andra", en: "second" },
  nr_3: { sv: "tredje", en: "third" },
  nr_4: { sv: "fjärde", en: "fourth" },
  nr_5: { sv: "femte", en: "fifth" },
  "nr_-1": { sv: "sista", en: "last" },
  "nr_-2": { sv: "näst sista", en: "second to last" },
  skal_zon: { sv: "går inte att lägga in: okänd tidszon", en: "cannot be added: unknown time zone" },
  skal_start: { sv: "går inte att lägga in: ingen läsbar starttid", en: "cannot be added: no readable start time" },
  skal_slut: { sv: "går inte att lägga in: slutar före start", en: "cannot be added: ends before it starts" },
  skal_dubbel: { sv: "står två gånger i filen", en: "appears twice in the file" },
  heldag: { sv: "heldag", en: "all day" },
  till: { sv: "till", en: "to" },
  svensk: { sv: "svensk tid", en: "Swedish time" },
  klart: { sv: "{antal} inlagda.", en: "{antal} added." },
  laggIn: { sv: "Lägg in {antal}", en: "Add {antal}" },
  lagger: { sv: "Lägger in…", en: "Adding…" },
  avbryt: { sv: "Avbryt", en: "Cancel" },
  stang: { sv: "Klar", en: "Done" },
};

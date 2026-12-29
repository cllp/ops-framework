import { useDeferredValue, useId, useMemo, useState } from "react";
import { AgentIkon, LankIkon } from "./icons.jsx";
import { IKON_FOR } from "./ikonlexikon.js";
import { KartaNal, vardeText } from "./KartaMarken.jsx";
import { KARTIKON_FOR } from "./kartikoner.js";
import { PopupLankar, useDrag } from "./OpsKartaPaneler.jsx";
import { OpsButton } from "./OpsButton.jsx";
import { OpsChip } from "./OpsChip.jsx";
import { OpsInput } from "./OpsField.jsx";
import { cx } from "../lib/cx.js";
import { popupTexter } from "../lib/karta.js";
import { httpsLank } from "../lib/kartbeskrivning.js";
import { sokform } from "../lib/kartmarken.js";

/**
 * Kartans panel (0.263.0, cllp/lifehub.app#967, och #1842): kartans titel i ett handtag, och under det söket, brickorna och platslistan, eller den valda platsens kort.
 *
 * ══ ⛔ KARTAN I FULL YTA, OCH PANELEN GÅR ATT DÖLJA (#1842) ═══════════════════════════════════════════════════════════════════════════════
 * CP 2026-12-29: "Jag gillade hur vi fick kartan i helskärm", och "man kunde dölja paneler". Panelen har fyra lägen:
 *   - `dold`: bara kartan, knapparna och tillhörigheten. På telefon står en liten flik kvar vid nederkanten, att dra upp eller trycka på. Knappen Visa panelerna
 *     i kartans knappkolumn gör samma sak på båda.
 *   - `nere`: handtaget med titeln.
 *   - `uppe`: handtaget och innehållet, högst sextio procent av kartan på telefon.
 *   - `hel`: nästan hela kartan. Bara på telefon.
 * Telefon: handtaget dras uppåt och nedåt ett steg i taget. Dator: panelen står uppe till vänster och dras åt vänster för att gömmas. Ett tryck på handtaget växlar mellan
 * `nere` och `uppe`, så att allt går utan att dra.
 *
 * ⛔ HANDTAGET ÄR EN KNAPP MED `aria-expanded`. Ingen annan väg finns för den som inte kan dra.
 */

/** @typedef {"dold" | "nere" | "uppe" | "hel"} Panellage */
/** @typedef {import("../lib/kartmarken.js").Kartobjekt} Kartobjekt */
/** @typedef {{ slag: "nyplats", lon: number, lat: number, namn: string, platsslag: string, osm: boolean } | { slag: "andraplats" | "tabortplats", id: string }} Platsbesked */

/** Handtagets höjd på telefon (`min-h-14`). Tidsraden, krediten och felraden räknar sin plats från panelens höjd (`--karta-ark`). */
const INFO_HANDTAG = "3.5rem";
/** Så många rader ritas i listan. En fil kan ha tusentals objekt, och då hittar man med sökfältet. */
const RADER = 200;

/** Ett steg i taget med handtaget på telefon. @param {Panellage} lage @param {boolean} upp @returns {Panellage} */
export function nastaLage(lage, upp) {
  const ordning = /** @type {Panellage[]} */ (["dold", "nere", "uppe", "hel"]);
  return ordning[Math.min(3, Math.max(0, ordning.indexOf(lage) + (upp ? 1 : -1)))];
}

/**
 * @param {object} props
 * @param {string} props.titel Kartans titel ur huvudet, eller kartans namn när huvudet saknar titel.
 * @param {string} props.beskrivning
 * @param {import("../lib/karta.js").KartaLager[]} props.lager
 * @param {Kartobjekt[]} props.objekt Raderna i platslistan, utan filter.
 * @param {(o: Kartobjekt) => boolean} props.syns Om objektet visas med filtret.
 * @param {string[]} props.statusar Statusarna som finns på kartan, i ordning.
 * @param {string[]} props.valdaStatusar
 * @param {string[]} props.valdaLager Lagren som brickorna visar som valda. Tom är alla.
 * @param {(status: string) => void} props.onStatus
 * @param {(typ: string) => void} props.onLager
 * @param {() => void} props.onVisaAlla
 * @param {Kartobjekt | null} props.vald
 * @param {(o: Kartobjekt) => void} props.onValj
 * @param {() => void} props.onOversikt
 * @param {Panellage} props.lage
 * @param {(lage: Panellage) => void} props.onLage
 * @param {boolean} props.bred
 * @param {boolean} props.helskarm Stäng står ovanför panelen på dator.
 * @param {(o: Kartobjekt) => string} props.slagnamn "Hamn", eller tomt.
 * @param {Map<string, import("../lib/kartbeskrivning.js").Kartvarde>} props.varden
 * @param {string} props.sprak
 * @param {boolean} [props.kallkrav]
 * @param {boolean} [props.andra]
 * @param {(b: Platsbesked) => void} [props.onPlats]
 * @param {(text: string) => void} [props.onFraga]
 * @param {() => void} [props.onDela]
 * @param {Record<string, string>} props.texter
 */
export function KartaInfo({ titel, beskrivning, vald, lage, onLage, bred, helskarm, texter, ...resten }) {
  const id = useId();
  const uppe = lage === "uppe" || lage === "hel";
  const drag = useDrag((d) => {
    if (bred) {
      if (d < 0) onLage("dold");
    } else onLage(nastaLage(lage, d < 0));
  }, bred);
  const StangIkon = IKON_FOR.stang;
  const PanelIkon = KARTIKON_FOR.visaPaneler;
  if (lage === "dold") {
    if (bred) return null;
    return (
      <button
        type="button"
        data-karta-info-flik=""
        data-karta-undvik=""
        aria-label={texter.visaPaneler}
        {...drag.pekare}
        onClick={() => {
          if (!drag.slukaKlick()) onLage("nere");
        }}
        className="absolute bottom-0 left-1/2 z-20 flex min-h-8 w-24 -translate-x-1/2 cursor-grab touch-none items-start justify-center rounded-t-2xl border border-b-0 border-line bg-raised pt-2.5 shadow-lg before:absolute before:inset-x-0 before:-top-3 before:h-11 before:content-[''] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
        style={{ paddingBottom: "var(--safe-bottom, 0px)" }}
      >
        <span aria-hidden="true" className="h-1 w-10 rounded-full bg-line" />
      </button>
    );
  }
  const rubrik = vald ? vald.namn || texter.plats : titel;
  const drar = drag.forskjutning;
  const synlig = uppe || (!bred && drar < 0);
  // Medan fingret drar uppåt från nere följer panelens höjd med (innehållet ritas och klipps). Åt andra hållet flyttas panelen.
  const hojd = !bred && lage === "nere" && drar < 0 ? `calc(${INFO_HANDTAG} + ${-drar}px)` : undefined;
  return (
    <section
      aria-label={texter.info}
      data-karta-info={uppe ? "uppe" : "nere"}
      data-karta-info-lage={lage}
      data-karta-undvik=""
      className={cx(
        "absolute z-20 flex flex-col overflow-hidden border-line bg-raised text-ink shadow-lg",
        bred ? "w-[22rem] max-w-[calc(100%-6rem)] rounded-xl border" : "inset-x-0 bottom-0 rounded-t-2xl border border-b-0",
      )}
      style={{
        ...(bred
          ? { left: "calc(var(--safe-left, 0px) + 0.75rem)", top: `calc(var(--safe-top, 0px) + ${helskarm ? 4.25 : 0.75}rem)`, maxHeight: `calc(100% - var(--safe-top, 0px) - var(--safe-bottom, 0px) - ${helskarm ? 5 : 1.5}rem)` }
          : { paddingBottom: "var(--safe-bottom, 0px)", maxHeight: hojd ?? (lage === "hel" ? "calc(100% - var(--safe-top, 0px) - 4.25rem)" : synlig ? "min(60%, 30rem)" : undefined), height: lage === "hel" ? "100%" : undefined }),
        transform: bred ? (drar < 0 ? `translateX(${drar}px)` : undefined) : drar > 0 ? `translateY(${drar}px)` : undefined,
      }}
    >
      <div className="relative shrink-0">
        <button
          type="button"
          data-karta-info-handtag=""
          aria-expanded={uppe}
          aria-controls={`${id}-innehall`}
          {...drag.pekare}
          onClick={() => {
            if (drag.slukaKlick()) return;
            onLage(uppe ? "nere" : "uppe");
          }}
          className={cx(
            "flex min-h-14 w-full cursor-grab touch-none flex-col justify-center gap-1.5 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
            bred ? "py-2 pr-24 pl-4" : "items-center px-14 pt-1.5 pb-2",
          )}
        >
          {bred ? null : <span aria-hidden="true" className="h-1 w-10 rounded-full bg-line" />}
          <span className={cx("w-full truncate font-karta-ort text-rubrik text-ink", !bred && "text-center")}>{rubrik}</span>
        </button>
        <div className={cx("absolute right-1 flex", bred ? "top-1.5" : "bottom-1")}>
          {vald ? (
            <button type="button" data-karta-kort-stang="" aria-label={texter.taBort} title={texter.taBort} onClick={resten.onOversikt} className={RUBRIKKNAPP}>
              <StangIkon size={18} aria-hidden="true" />
            </button>
          ) : null}
          {bred ? (
            <button type="button" data-karta-info-dolj="" aria-label={texter.doljPaneler} title={texter.doljPaneler} onClick={() => onLage("dold")} className={RUBRIKKNAPP}>
              <PanelIkon size={18} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
      {synlig ? (
        <div id={`${id}-innehall`} className="flex min-h-0 flex-1 flex-col" data-karta-info-innehall="">
          {vald ? (
            <div className="min-h-0 overflow-y-auto px-4 pb-3" data-karta-info-punkt="">
              <KartaKort plats={vald} texter={texter} {...resten} />
              <button
                type="button"
                onClick={() => {
                  // Krysset lämnar panelen som den stod före kortet. Den här raden visar listan, så panelen står kvar uppe.
                  resten.onOversikt();
                  onLage(lage);
                }}
                data-karta-info-oversikt=""
                className="inline-flex min-h-11 cursor-pointer items-center self-start text-etikett font-medium text-accent underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {texter.infoOversikt}
              </button>
            </div>
          ) : (
            <Oversikt beskrivning={beskrivning} texter={texter} {...resten} />
          )}
        </div>
      ) : null}
    </section>
  );
}

const RUBRIKKNAPP = "flex size-11 cursor-pointer items-center justify-center rounded-base text-ink-secondary hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";

/** Statusens ord ur `texter`. @param {string} status @param {Record<string, string>} texter */
export function statusOrd(status, texter) {
  return { klar: texter.statusKlar, oppen: texter.statusOppen, stangd: texter.statusStangd }[status] ?? "";
}

/**
 * Söket, brickorna och platslistan.
 *
 * ⛔ BRICKORNA VISAR BARA DET MAN VÄLJER, PANELEN LAGER SLÅR AV OCH PÅ. Båda ändrar samma filter, så att de aldrig säger olika saker. Ingen vald bricka är allt.
 *
 * @param {Pick<Parameters<typeof KartaInfo>[0], "beskrivning" | "lager" | "objekt" | "syns" | "statusar" | "valdaStatusar" | "valdaLager" | "onStatus" | "onLager" | "onVisaAlla" | "onValj" | "slagnamn" | "varden" | "andra" | "onFraga" | "onDela" | "texter"> & { statusfarg?: Record<string, string> }} props
 */
function Oversikt({ beskrivning, lager, objekt, syns, statusar, valdaStatusar, valdaLager, onStatus, onLager, onVisaAlla, onValj, slagnamn, varden, andra, onFraga, onDela, texter }) {
  const [sok, setSok] = useState("");
  const q = useDeferredValue(sokform(sok));
  const synliga = useMemo(() => objekt.filter(syns), [objekt, syns]);
  const traffar = useMemo(() => (q ? synliga.filter((o) => sokform(`${o.namn} ${slagnamn(o)}`).includes(q)) : synliga), [q, synliga, slagnamn]);
  const antal = objekt.length === 1 ? texter.enPlats : texter.antalPlatser.replace("{n}", String(objekt.length));
  return (
    <>
      <div className="flex shrink-0 flex-col gap-2 px-4 pb-2">
        <p className="m-0 text-etikett text-ink-secondary" data-karta-info-text="">{beskrivning || antal}</p>
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <OpsInput value={sok} onChange={setSok} type="search" yta="fylld" ariaLabel={onFraga ? texter.sokEllerFraga : texter.sok} placeholder={onFraga ? texter.sokEllerFraga : texter.sok} />
          </div>
          {onDela ? <OpsButton variant="secondary" size="sm" onClick={onDela}>{texter.dela}</OpsButton> : null}
        </div>
        {statusar.length ? (
          <div role="group" aria-label={texter.filterStatus} data-karta-brickor="status" className={BRICKRAD}>
            {statusar.map((s) => {
              const forst = objekt.find((o) => o.status === s);
              return (
                <OpsChip key={s} selected={valdaStatusar.includes(s)} onClick={() => onStatus(s)} icon={<KartaNal marke={{ farg: forst?.farg ?? "", status: s }} storlek={18} />}>
                  {statusOrd(s, texter)} <span className="text-ink-muted">{objekt.filter((o) => o.status === s).length}</span>
                </OpsChip>
              );
            })}
          </div>
        ) : null}
        {lager.length > 1 ? (
          <ul aria-label={texter.filterSlag} data-karta-info-lager="" data-karta-brickor="slag" className={cx(BRICKRAD, "m-0 list-none")}>
            {lager.map((l) => (
              <li key={l.typ || "__utan-typ"} className="flex shrink-0">
                <OpsChip selected={valdaLager.includes(l.typ)} onClick={() => onLager(l.typ)} icon={<LagerNal lager={l} objekt={objekt} />}>
                  {l.typ ? l.etikett : texter.utanTyp} <span className="text-ink-muted">{l.antal}</span>
                </OpsChip>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="min-h-0 overflow-y-auto overscroll-contain border-t border-line px-2 py-1">
        {onFraga && sok.trim() ? (
          <button type="button" data-karta-fraga="" onClick={() => onFraga(sok.trim().slice(0, 500))} className={RAD}>
            <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center text-accent"><AgentIkon size={18} /></span>
            <span className="min-w-0 flex-1 text-etikett font-medium text-accent wrap-anywhere">{texter.fraga.replace("{text}", () => sok.trim())}</span>
          </button>
        ) : null}
        <ul aria-label={texter.platslista} data-karta-platslista="" className="m-0 flex list-none flex-col p-0">
          {traffar.slice(0, RADER).map((o) => {
            const under = [slagnamn(o), statusOrd(o.status, texter)].filter(Boolean).join(", ");
            const v = varden.get(o.nyckel);
            return (
              <li key={o.nyckel}>
                <button type="button" data-karta-rad={o.nyckel} onClick={() => onValj(o)} className={RAD}>
                  <KartaNal marke={o} storlek={28} tyst={statusar.length > 0 && !o.status} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-etikett font-medium text-ink">{o.namn}</span>
                    {under ? <span className="truncate text-meta text-ink-secondary">{under}</span> : null}
                  </span>
                  {v?.varde || v?.tyst ? <span className={cx("shrink-0 text-etikett", v.tyst ? "text-ink-muted" : "font-medium text-ink")}>{vardeText(v)}</span> : null}
                </button>
              </li>
            );
          })}
        </ul>
        {traffar.length > RADER ? <p className="m-0 px-2 py-2 text-meta text-ink-secondary">{texter.delAvAlla.replace("{n}", String(RADER)).replace("{alla}", String(traffar.length))}</p> : null}
        {traffar.length === 0 && q ? <p role="status" className="m-0 px-2 py-3 text-etikett text-ink-secondary">{texter.ingaTraffar.replace("{text}", () => sok.trim())}</p> : null}
        {synliga.length === 0 && objekt.length > 0 ? (
          <div role="status" data-karta-allt-dolt="" className="flex flex-col items-start gap-2 px-2 py-3 text-etikett text-ink-secondary">
            {texter.allaDolda}
            <OpsButton variant="secondary" size="sm" onClick={onVisaAlla}>{texter.visaAlla}</OpsButton>
          </div>
        ) : null}
        {andra ? <p className="m-0 px-2 py-2 text-meta text-ink-secondary">{texter.nyPlatsHjalp}</p> : null}
      </div>
    </>
  );
}

const RAD = "flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-base px-2 py-1.5 text-left hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";
/** Brickorna står på en rad och sveps i sidled, så att listan under får platsen. */
const BRICKRAD = "-mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 [mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)] [scrollbar-width:none] *:shrink-0";

/** Lagrets nål i brickan: samma färg och ikon som platserna har på kartan. @param {{ lager: import("../lib/karta.js").KartaLager, objekt: Kartobjekt[] }} props */
function LagerNal({ lager, objekt }) {
  const o = objekt.find((x) => x.typ === lager.typ && !x.status);
  if (o) return <KartaNal marke={{ farg: o.farg, ikon: o.ikon, status: "" }} storlek={18} />;
  const Ikon = KARTIKON_FOR[lager.ikon ?? lager.typ] ?? KARTIKON_FOR.plats;
  return <Ikon size={14} aria-hidden="true" />;
}

/**
 * Den valda platsens kort: slag och status, text, mätvärden, länk, källa och Kartor. Står i panelen, och i popupen i den lilla rutan.
 *
 * ⛔ LÄNKEN UR EN FIL PRÖVAS HÄR, OCKSÅ NÄR FILEN ÄR PRÖVAD (`httpsLank`): agentens GeoJSON går inte genom beskrivningens prövning. Allt annat är text.
 *
 * @param {object} props
 * @param {Kartobjekt} props.plats
 * @param {boolean} [props.kallkrav] Kortet säger när källan saknas.
 * @param {(o: Kartobjekt) => string} props.slagnamn
 * @param {Map<string, import("../lib/kartbeskrivning.js").Kartvarde>} props.varden
 * @param {string} props.sprak
 * @param {boolean} [props.andra]
 * @param {(b: Platsbesked) => void} [props.onPlats]
 * @param {boolean} [props.utanText] Popupen har redan texten.
 * @param {Record<string, string>} props.texter
 */
export function KartaKort({ plats, slagnamn, varden, sprak, andra = false, onPlats, utanText = false, kallkrav = false, texter }) {
  const p = plats.feature.properties ?? {};
  const { beskrivning } = popupTexter(plats.feature);
  const slag = slagnamn(plats);
  const v = varden.get(plats.nyckel);
  const lank = typeof p.lank === "string" ? httpsLank(p.lank) : null;
  const kalla = typeof p.kalla === "string" ? p.kalla.trim() : "";
  const hamtad = typeof p.hamtad === "string" ? p.hamtad : "";
  const kalltext = kalla ? kallrad(kalla, hamtad, sprak, texter) : "";
  const ny = p._ny;
  const [lon, lat] = plats.lngLat ?? [0, 0];
  const id = typeof p.id === "string" || typeof p.id === "number" ? String(p.id) : "";
  return (
    <div className="flex flex-col gap-2" data-karta-kort="">
      {slag || plats.status ? (
        <p className="m-0 flex items-center gap-2 text-etikett text-ink-secondary">
          <KartaNal marke={plats} storlek={22} />
          {[slag, statusOrd(plats.status, texter)].filter(Boolean).join(", ")}
        </p>
      ) : null}
      {beskrivning && !utanText ? <p className="m-0 text-etikett text-ink wrap-anywhere">{beskrivning}</p> : null}
      {v ? (
        <div data-karta-varden="" className="flex flex-col gap-1">
          <dl aria-label={texter.matvarden} className="m-0 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-etikett">
            {v.rader.map((r) => (
              <div key={r.namn} className="contents">
                <dt className="text-ink-secondary">{r.namn}</dt>
                <dd className="m-0 text-right font-medium text-ink">{r.text}</dd>
              </div>
            ))}
          </dl>
          {v.nar ? <p className="m-0 text-meta text-ink-muted">{v.nar}</p> : null}
        </div>
      ) : null}
      {lank ? (
        <a href={lank} target="_blank" rel="noopener noreferrer" data-karta-lank="egen" className="inline-flex min-h-11 max-w-full items-center gap-1.5 self-start text-etikett font-medium text-accent underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
          <LankIkon size={16} />
          <span className="truncate">{kortAdress(lank) || texter.oppnaLank}</span>
        </a>
      ) : null}
      <PopupLankar feature={plats.feature} texter={texter} />
      {andra && onPlats && ny ? (
        <div>
          <OpsButton variant="primary" size="sm" onClick={() => onPlats({ slag: "nyplats", lon: Number(lon.toFixed(6)), lat: Number(lat.toFixed(6)), namn: plats.namn === texter.markerad ? "" : plats.namn, platsslag: String(ny), osm: p._osm === true })}>{texter.nyPlats}</OpsButton>
        </div>
      ) : null}
      {andra && onPlats && !ny && id && plats.lngLat ? (
        <div className="flex flex-wrap gap-2">
          <OpsButton variant="secondary" size="sm" onClick={() => onPlats({ slag: "andraplats", id })}>{texter.andraPlats}</OpsButton>
          <OpsButton variant="ghost" size="sm" onClick={() => onPlats({ slag: "tabortplats", id })}>{texter.taBortPlats}</OpsButton>
        </div>
      ) : null}
      {kalltext ? <p className="m-0 text-meta text-ink-muted wrap-anywhere" data-karta-kalla="">{kalltext}</p> : kallkrav && !ny ? <p className="m-0 text-meta text-ink-muted" data-karta-kalla="saknas">{texter.kallaSaknas}</p> : null}
    </div>
  );
}

/**
 * "Källa: Region Gotland, hämtad 27 december 2026". En källa som redan säger vad den gäller ("Läget: OpenStreetMap") får inte "Källa:" framför sig också.
 * @param {string} kalla @param {string} hamtad @param {string} sprak @param {Record<string, string>} texter
 */
function kallrad(kalla, hamtad, sprak, texter) {
  const ren = kalla.replace(/^(källa|source):\s*/i, "");
  const forst = /^[^:]{1,20}: /.test(ren) ? ren : texter.kalla.replace("{kalla}", () => ren);
  const dag = /^\d{4}-\d{2}-\d{2}$/.test(hamtad) ? Date.parse(hamtad) : NaN;
  if (Number.isNaN(dag)) return forst;
  // Kalenderdagen läses och skrivs i UTC, annars blir det dagen före i en annan tidszon.
  return `${forst}, ${texter.hamtad.replace("{datum}", () => new Intl.DateTimeFormat(sprak === "en" ? "en-GB" : "sv-SE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(dag))}`;
}

/** Adressen utan `https://` när den är kort nog att läsa. @param {string} url */
function kortAdress(url) {
  const syns = url.replace(/^https:\/\//, "").replace(/\/$/, "");
  return syns.length < 34 ? syns : "";
}

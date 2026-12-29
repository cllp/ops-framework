import { useDeferredValue, useId, useMemo, useState } from "react";
import { OpsSegmented } from "./OpsSegmented.jsx";
import { AgentIkon, LankIkon } from "./icons.jsx";
import { IKON_FOR } from "./ikonlexikon.js";
import { KartaNal, vardeText } from "./KartaMarken.jsx";
import { KARTIKON_FOR } from "./kartikoner.js";
import { PopupLankar, useDrag } from "./OpsKartaPaneler.jsx";
import { OpsButton } from "./OpsButton.jsx";
import { OpsChip } from "./OpsChip.jsx";
import { OpsInput } from "./OpsField.jsx";
import { OpsList, OpsListRow } from "./OpsList.jsx";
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
 * @param {import("../lib/kartbeskrivning.js").Planrad[]} props.plan Planens rader. Tom ger ingen plan.
 * @param {string | null} props.planrad Raden man tryckte på, som sin ordning.
 * @param {(rad: import("../lib/kartbeskrivning.js").Planrad, nr: number) => void} props.onPlanrad
 * @param {boolean} props.visarPlan @param {(pa: boolean) => void} props.onVisarPlan
 * @param {() => void} [props.onRundtur] Finns när kartan har en rundtur.
 * @param {(q: string) => { namn: string, lngLat: [number, number], slag: string }[]} props.sokKartan Namn ur kartans egna rutor. `q` i sökform.
 * @param {(t: { namn: string, lngLat: [number, number], slag: string }) => void} props.onKartnamn
 * @param {(o: Kartobjekt) => string[]} props.lagesrader Avståndet och vädret för platsen.
 * @param {(o: Kartobjekt) => void} [props.onZooma]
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
            <span data-karta-kort-stang="">
              <OpsButton variant="ghost" iconOnly ariaLabel={texter.taBort} title={texter.taBort} onClick={resten.onOversikt}>
                <StangIkon size={18} aria-hidden="true" />
              </OpsButton>
            </span>
          ) : null}
          {bred ? (
            <span data-karta-info-dolj="">
              <OpsButton variant="ghost" iconOnly ariaLabel={texter.doljPaneler} title={texter.doljPaneler} onClick={() => onLage("dold")}>
                <PanelIkon size={18} aria-hidden="true" />
              </OpsButton>
            </span>
          ) : null}
        </div>
      </div>
      {synlig ? (
        <div id={`${id}-innehall`} className="flex min-h-0 flex-1 flex-col" data-karta-info-innehall="">
          {vald ? (
            <div className="min-h-0 overflow-y-auto px-4 pb-3" data-karta-info-punkt="">
              <KartaKort plats={vald} texter={texter} {...resten} />
              <span data-karta-info-oversikt="" className="-ml-3 inline-flex">
                <OpsButton
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    // Krysset lämnar panelen som den stod före kortet. Den här raden visar listan, så panelen står kvar uppe.
                    resten.onOversikt();
                    onLage(lage);
                  }}
                >
                  {texter.infoOversikt}
                </OpsButton>
              </span>
            </div>
          ) : (
            <Oversikt beskrivning={beskrivning} texter={texter} {...resten} />
          )}
        </div>
      ) : null}
    </section>
  );
}

/** Statusens ord ur `texter`. @param {string} status @param {Record<string, string>} texter */
export function statusOrd(status, texter) {
  return { klar: texter.statusKlar, oppen: texter.statusOppen, stangd: texter.statusStangd }[status] ?? "";
}

/**
 * Söket, brickorna och platslistan.
 *
 * ⛔ BRICKORNA VISAR BARA DET MAN VÄLJER, PANELEN LAGER SLÅR AV OCH PÅ. Båda ändrar samma filter, så att de aldrig säger olika saker. Ingen vald bricka är allt.
 *
 * @param {Pick<Parameters<typeof KartaInfo>[0], "beskrivning" | "lager" | "objekt" | "syns" | "statusar" | "valdaStatusar" | "valdaLager" | "onStatus" | "onLager" | "onVisaAlla" | "onValj" | "plan" | "planrad" | "onPlanrad" | "visarPlan" | "onVisarPlan" | "onRundtur" | "sokKartan" | "onKartnamn" | "slagnamn" | "varden" | "andra" | "onFraga" | "onDela" | "texter">} props
 */
function Oversikt({ beskrivning, lager, objekt, syns, statusar, valdaStatusar, valdaLager, onStatus, onLager, onVisaAlla, onValj, plan, planrad, onPlanrad, visarPlan, onVisarPlan, onRundtur, sokKartan, onKartnamn, slagnamn, varden, andra, onFraga, onDela, texter }) {
  const [sok, setSok] = useState("");
  const q = useDeferredValue(sokform(sok));
  const synliga = useMemo(() => objekt.filter(syns), [objekt, syns]);
  const traffar = useMemo(() => (q ? rangordna(synliga, q, slagnamn) : synliga), [q, synliga, slagnamn]);
  const ortsnamn = useMemo(() => (q ? sokKartan(q) : []), [q, sokKartan]);
  const planen = visarPlan && plan.length > 0 && !q;
  const antal = objekt.length === 1 ? texter.enPlats : texter.antalPlatser.replace("{n}", String(objekt.length));
  return (
    <>
      <div className="flex shrink-0 flex-col gap-2 px-4 pb-2">
        <p className="m-0 text-etikett text-ink-secondary" data-karta-info-text="">{beskrivning || antal}</p>
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <OpsInput value={sok} onChange={setSok} type="search" yta="fylld" ariaLabel={onFraga ? texter.sokEllerFraga : texter.sok} placeholder={onFraga ? texter.sokEllerFraga : texter.sok} />
          </div>
          {onRundtur ? <span data-karta-tur-starta=""><OpsButton variant="secondary" size="sm" onClick={onRundtur}>{texter.rundtur}</OpsButton></span> : null}
          {onDela ? <OpsButton variant="secondary" size="sm" onClick={onDela}>{texter.dela}</OpsButton> : null}
        </div>
        {plan.length ? (
          <OpsSegmented
            ariaLabel={texter.planEllerPlatser}
            value={visarPlan ? "plan" : "platser"}
            onChange={(v) => onVisarPlan(v === "plan")}
            options={[
              { value: "plan", label: texter.plan },
              { value: "platser", label: texter.platser },
            ]}
          />
        ) : null}
        {statusar.length && !planen ? (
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
        {lager.length > 1 && !planen ? (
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
      {planen ? <KartaPlan plan={plan} vald={planrad} onRad={onPlanrad} objekt={objekt} texter={texter} /> : (
      <div className="min-h-0 overflow-y-auto overscroll-contain py-1" data-karta-platslista="" onKeyDown={bladdra}>
        <OpsList ariaLabel={texter.platslista} divided={false}>
          {onFraga && sok.trim() ? (
            <OpsListRow interactive onClick={() => onFraga(sok.trim().slice(0, 500))}>
              <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center text-accent"><AgentIkon size={18} /></span>
              <span data-karta-fraga="" className="min-w-0 flex-1 text-etikett font-medium text-accent wrap-anywhere">{texter.fraga.replace("{text}", () => sok.trim())}</span>
            </OpsListRow>
          ) : null}
          {traffar.slice(0, RADER).map((o) => {
            const under = [slagnamn(o), statusOrd(o.status, texter)].filter(Boolean).join(", ");
            const v = varden.get(o.nyckel);
            return (
              <OpsListRow key={o.nyckel} interactive onClick={() => onValj(o)}>
                <KartaNal marke={o} storlek={28} tyst={statusar.length > 0 && !o.status} />
                <span data-karta-rad={o.nyckel} className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-etikett font-medium text-ink">{o.namn}</span>
                    {under ? <span className="truncate text-meta text-ink-secondary">{under}</span> : null}
                  </span>
                  {v?.varde || v?.tyst ? <span className={cx("shrink-0 text-etikett", v.tyst ? "text-ink-muted" : "font-medium text-ink")}>{vardeText(v)}</span> : null}
                </span>
              </OpsListRow>
            );
          })}
        </OpsList>
        {traffar.length > RADER ? <p className="m-0 px-4 py-2 text-meta text-ink-secondary">{texter.delAvAlla.replace("{n}", String(RADER)).replace("{alla}", String(traffar.length))}</p> : null}
        {ortsnamn.length ? (
          <div data-karta-ortsnamn="">
            <h3 className="m-0 px-4 pt-3 pb-1 text-meta font-medium text-ink-secondary">{texter.finnsIKartan}</h3>
            <OpsList ariaLabel={texter.finnsIKartan} divided={false}>
              {ortsnamn.map((o) => {
                const Ikon = KARTIKON_FOR[o.slag] ?? KARTIKON_FOR.plats;
                return (
                  <OpsListRow key={o.namn} interactive onClick={() => onKartnamn(o)}>
                    <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center text-ink-secondary"><Ikon size={18} /></span>
                    <span className="min-w-0 flex-1 truncate text-etikett text-ink">{o.namn}</span>
                  </OpsListRow>
                );
              })}
            </OpsList>
          </div>
        ) : null}
        {traffar.length === 0 && !ortsnamn.length && q ? <p role="status" className="m-0 px-4 py-3 text-etikett text-ink-secondary">{texter.ingaTraffar.replace("{text}", () => sok.trim())}</p> : null}
        {synliga.length === 0 && objekt.length > 0 ? (
          <div role="status" data-karta-allt-dolt="" className="flex flex-col items-start gap-2 px-4 py-3 text-etikett text-ink-secondary">
            {texter.allaDolda}
            <OpsButton variant="secondary" size="sm" onClick={onVisaAlla}>{texter.visaAlla}</OpsButton>
          </div>
        ) : null}
        {andra ? <p className="m-0 px-4 py-2 text-meta text-ink-secondary">{texter.nyPlatsHjalp}</p> : null}
      </div>
      )}
    </>
  );
}

/**
 * Planen (#1842, steg 3): när, vad och var, uppifrån och ned. En rad med en plats går att trycka på: kartan åker dit och platsen markeras, och planen står kvar.
 *
 * @param {{ plan: import("../lib/kartbeskrivning.js").Planrad[], vald: string | null, onRad: (rad: import("../lib/kartbeskrivning.js").Planrad, nr: number) => void, objekt: Kartobjekt[], texter: Record<string, string> }} props
 */
function KartaPlan({ plan, vald, onRad, objekt, texter }) {
  const per = new Map(objekt.map((o) => [o.nyckel, o]));
  return (
    <div className="min-h-0 overflow-y-auto overscroll-contain py-1" data-karta-plan="" onKeyDown={bladdra}>
      <OpsList ariaLabel={texter.plan} divided={false}>
        {plan.map((r, i) => {
          const o = r.plats ? per.get(r.plats) : undefined;
          const status = r.status ?? o?.status ?? "";
          const innehall = (
            <span data-karta-planrad={i} data-karta-planrad-vald={vald === String(i) ? "ja" : undefined} className="flex w-full min-w-0 items-start gap-3">
              <span className="w-23 shrink-0 text-etikett font-medium text-ink-secondary">{r.nar}</span>
              <span className="flex w-6 shrink-0 justify-center">{status || o ? <KartaNal marke={{ farg: o?.farg ?? "var(--color-karta-lera)", ikon: o?.ikon, status }} storlek={22} /> : <span aria-hidden="true" className="mt-1.5 size-2 rounded-full bg-line" />}</span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-etikett font-medium text-ink wrap-anywhere">{r.rubrik}</span>
                {status ? <span className="text-meta text-ink-secondary">{statusOrd(status, texter)}</span> : null}
                {r.text ? <span className="text-etikett text-ink-secondary wrap-anywhere">{r.text}</span> : null}
              </span>
            </span>
          );
          return o ? <OpsListRow key={i} interactive selected={vald === String(i)} onClick={() => onRad(r, i)}>{innehall}</OpsListRow> : <OpsListRow key={i}>{innehall}</OpsListRow>;
        })}
      </OpsList>
    </div>
  );
}

/** Pil ned och upp går mellan raderna. @param {import("react").KeyboardEvent<HTMLElement>} e */
function bladdra(e) {
  const steg = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (!steg) return;
  const rader = /** @type {HTMLElement[]} */ ([...e.currentTarget.querySelectorAll("button, a[href]")]);
  const nr = rader.indexOf(/** @type {HTMLElement} */ (document.activeElement));
  if (nr < 0) return;
  e.preventDefault();
  rader[nr + steg]?.focus();
}

/** Namnet först, sedan slaget och sist texten, så att en träff i en text aldrig står före en plats som heter så. @param {Kartobjekt[]} objekt @param {string} q @param {(o: Kartobjekt) => string} slagnamn */
function rangordna(objekt, q, slagnamn) {
  const vikt = (/** @type {Kartobjekt} */ o) => {
    const namn = sokform(o.namn);
    if (namn.startsWith(q)) return 0;
    if (namn.includes(q)) return 1;
    if (sokform(slagnamn(o)).includes(q)) return 2;
    return sokform(popupTexter(o.feature).beskrivning).includes(q) ? 3 : 9;
  };
  return objekt.map((o) => ({ o, v: vikt(o) })).filter((x) => x.v < 9).sort((a, b) => a.v - b.v).map((x) => x.o);
}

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
 * @param {(o: Kartobjekt) => string[]} [props.lagesrader]
 * @param {(o: Kartobjekt) => void} [props.onZooma]
 * @param {Record<string, string>} props.texter
 */
export function KartaKort({ plats, slagnamn, varden, sprak, andra = false, onPlats, utanText = false, kallkrav = false, lagesrader, onZooma, texter }) {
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
      {lagesrader?.(plats).map((rad) => <p key={rad} data-karta-lagesrad="" className="m-0 text-etikett text-ink-secondary">{rad}</p>)}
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
      {onZooma && plats.lngLat ? (
        <div data-karta-zooma-hit="">
          <OpsButton variant="secondary" size="sm" onClick={() => onZooma(plats)}>{texter.zoomaHit}</OpsButton>
        </div>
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

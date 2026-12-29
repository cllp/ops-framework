import { useEffect, useId, useRef, useState } from "react";
import { flyttaIOrdning } from "../lib/kortdragning.js";
import { cx } from "../lib/cx.js";
import { ordet } from "../lib/ord.js";
import { OpsAtgardsblad } from "./OpsAtgardsblad.jsx";
import { OpsPill } from "./OpsPill.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { PlusIkon } from "./icons.jsx";
import { IKON_FOR } from "./ikonlexikon.js";
import { useKortdragning } from "./useKortdragning.js";

/**
 * En process: stegen i ordning, vad som händer i varje steg och vem som gör det (cllp/lifehub.app#1630).
 *
 * ══ ⛔ HÄNDELSEN ═════════════════════════════════════════════════════════
 *
 * CP 2026-12-23: "Processen måste synas på ett bra sätt. Att vi hade en visualisering på hela processen. Vad händer? Bygge till exempel?"
 * Och: "Gör vi det här generiskt så att alla typer av arbetsprocesser kan visualiseras så här? Inte bara kodning och byggen."
 *
 * ⛔ KOMPONENTEN VET INGET OM ARBETET. Ett steg är ett namn, en text, en rad om vem och en bild. Månadens bokföring, en fest och en deploy
 * ritas av samma kod. Orden är appens.
 *
 * ⛔ BREDDEN ÄR KOMPONENTENS EGEN, INTE SKÄRMENS (`@container`). Lodrätt under 48rem, vågrätt från och med det. En process i en smal panel på
 * en stor skärm ligger alltså lodrätt. Ryms inte stegen på en rad fortsätter de på nästa, så att inget steg göms i sidled.
 *
 * ⛔ LINJEN ÄR PROCESSEN. Den säger att ett steg följer på ett annat, och är därför ingen avdelare (interaktionsdesign, avsnitt 8).
 *
 * ⛔ ÄNDRA ÄR ALLTID LODRÄTT, också på dator. Där står ett steg per rad med grepp och meny, och platsen mellan två steg är en egen rad att
 * trycka på. Komponenten sparar ingenting: den säger vad personen gjorde, och appen äger utkastet.
 *
 * ⛔ ETT BORTTAG SÄGS NÄR STEGET ÄR BORTA (cllp/lifehub.app#1721). Appen får fråga först i `onTaBort`, och personen kan svara Avbryt.
 * Meddelandet till skärmläsaren och fokusflytten kommer därför när stegets id lämnat `steg`, inte vid trycket i menyn.
 *
 * ⛔ GREPPET ÄR INTE EN KNAPP (`useKortdragning`). Tangentbord och skärmläsare flyttar med menyn, som gör samma sak.
 *
 * @typedef {object} ProcessSteg
 * @property {string} id Unikt i processen. Följer med steget när det flyttas.
 * @property {string} namn Stegets namn.
 * @property {string} [text] Vad som händer, en mening.
 * @property {string} [vem] Vem som gör det.
 * @property {boolean} [vemSaknas] Sant när `vem` säger att någon fattas. Raden får accentfärgen.
 * @property {import("react").ReactNode} [marke] Den som gör det, som bild: `OpsIdentity` i storleken `md`. En agent ges `agent` och `utseende`, och ritas med antenn (cllp/lifehub.app#1633).
 * @property {import("react").ComponentType<{ size?: number }>} [ikon] En ikon på en lugn platta, när ingen person eller agent gör steget. `marke` väger tyngre.
 * @property {{ text: string, ton?: import("react").ComponentProps<typeof OpsPill>["tone"] }} [lage] Ett piller, till exempel hur många som pågår.
 * @property {import("react").ReactNode} [innehall] Något under steget, till exempel det som ligger där just nu. Ritas inte i ändra-läget.
 *
 * @typedef {object} ProcessAndra
 * @property {(ids: string[]) => void} onOrdning Den nya ordningen, alla id:n.
 * @property {(index: number) => void} onLaggTill Lägg in ett steg på platsen (0 är först).
 * @property {(id: string) => void} onTaBort Personen valde Ta bort. Appen får ta bort direkt eller fråga först. Steget räknas som borttaget när det
 *   inte längre finns i `steg`.
 * @property {boolean} [utanMellanplus] (cllp/lifehub.app#1856) Sant: inget plus mellan stegen, bara "Lägg till ett steg" sist. Ett nytt steg flyttas sedan
 *   till sin plats med greppet eller menyn. Förval false.
 */

/** @type {import("../lib/ord.js").Ordbok} */
export const ORD_OPSPROCESS = {
  flyttaUpp: { sv: "Flytta upp", en: "Move up" },
  flyttaNed: { sv: "Flytta ned", en: "Move down" },
  taBort: { sv: "Ta bort", en: "Remove" },
  laggTillHar: { sv: "Lägg till ett steg här", en: "Add a step here" },
  laggTillEfter: { sv: "Lägg till ett steg efter {namn}", en: "Add a step after {namn}" },
  laggTill: { sv: "Lägg till ett steg", en: "Add a step" },
  flyttat: { sv: "{namn} är steg {nr} av {antal}", en: "{namn} is step {nr} of {antal}" },
  borttaget: { sv: "{namn} är borttaget", en: "{namn} is removed" },
};

const KOLUMN = "process";
const PLATTA = "flex size-9 shrink-0 items-center justify-center rounded-md";

/** @param {{ steg: ProcessSteg }} props */
function Marke({ steg }) {
  const Ikon = steg.ikon;
  // Namnet på den som gör steget står i text bredvid. Bilden är dekoration, annars lästes namnet två gånger.
  return (
    <span aria-hidden="true" data-process-marke="" className="relative z-1 flex size-9 shrink-0">
      {steg.marke ?? <span className={cx(PLATTA, "bg-ink/6 text-ink-secondary")}>{Ikon ? <Ikon size={18} /> : null}</span>}
    </span>
  );
}

/** @param {{ steg: ProcessSteg, id: string }} props */
function Vem({ steg, id }) {
  return steg.vem ? (
    <span id={id} data-process-vem="" className={cx("block text-meta wrap-anywhere", steg.vemSaknas ? "text-accent" : "text-ink-muted")}>
      {steg.vem}
    </span>
  ) : null;
}

/** @param {{ steg: ProcessSteg, onOppna?: (id: string) => void, beskrivs?: string }} props */
function Namn({ steg, onOppna, beskrivs }) {
  if (!onOppna) return <span className="block text-radrubrik text-ink wrap-anywhere">{steg.namn}</span>;
  // Knappen är namnet, och dess yta täcker hela steget. Det som står under steget (`innehall`) ligger utanför och har sina egna knappar.
  return (
    <button
      type="button"
      data-process-oppna={steg.id}
      aria-describedby={beskrivs}
      onClick={() => onOppna(steg.id)}
      className={cx(
        "block max-w-full cursor-pointer text-start text-radrubrik text-ink wrap-anywhere",
        "after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none",
        "focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-accent",
      )}
    >
      {steg.namn}
    </button>
  );
}

/** @param {ReadonlyArray<ProcessSteg>} steg */
function kontrolleraSteg(steg) {
  if (!Array.isArray(steg)) throw new Error("OpsProcess: steg krävs och ska vara en lista, även när den är tom.");
  const sedda = new Set();
  for (const s of steg) {
    if (!s || typeof s.id !== "string" || s.id === "" || typeof s.namn !== "string") throw new Error("OpsProcess: varje steg behöver id och namn.");
    if (sedda.has(s.id)) throw new Error(`OpsProcess: två steg har id "${s.id}". Då går det inte att veta vilket som flyttas.`);
    sedda.add(s.id);
  }
}

/**
 * @param {object} props
 * @param {ReadonlyArray<ProcessSteg>} props.steg Stegen i ordning.
 * @param {string} props.ariaLabel Processens namn för skärmläsaren.
 * @param {(id: string) => void} [props.onOppna] Ett tryck på ett steg. Utan den är steget bara text.
 * @param {ProcessAndra} [props.andra] Ges den är processen i ändra-läget.
 */
export function OpsProcess({ steg, ariaLabel, onOppna, andra }) {
  kontrolleraSteg(steg);
  if (typeof ariaLabel !== "string" || ariaLabel.trim() === "") throw new Error("OpsProcess: ariaLabel krävs, processens namn.");
  if (andra) return <Andra steg={steg} ariaLabel={ariaLabel} onOppna={onOppna} andra={andra} />;
  return <Visa steg={steg} ariaLabel={ariaLabel} onOppna={onOppna} />;
}

/** @param {{ steg: ReadonlyArray<ProcessSteg>, ariaLabel: string, onOppna?: (id: string) => void }} props */
function Visa({ steg, ariaLabel, onOppna }) {
  const bas = useId();
  if (steg.length === 0) return null;
  return (
    <div className="@container" data-ops-process="">
      <ol aria-label={ariaLabel} className="m-0 flex list-none flex-col p-0 @3xl:grid @3xl:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] @3xl:gap-y-8">
        {steg.map((s, i) => {
          const sist = i === steg.length - 1;
          const beskrivs = [s.text ? `${bas}-${s.id}-t` : "", s.vem ? `${bas}-${s.id}-v` : "", s.lage ? `${bas}-${s.id}-l` : ""].filter(Boolean).join(" ") || undefined;
          return (
            <li key={s.id} data-process-steg={s.id} className={cx("relative flex min-w-0 flex-col gap-3 @3xl:pe-4 @3xl:pb-0", !sist && "pb-6")}>
              {sist ? null : (
                <span
                  aria-hidden="true"
                  data-process-linje=""
                  className="absolute start-[17px] top-9 bottom-0 w-0.5 bg-ink/15 @3xl:start-11 @3xl:end-0 @3xl:top-[17px] @3xl:bottom-auto @3xl:h-0.5 @3xl:w-auto"
                />
              )}
              <div className="relative flex min-w-0 gap-3.5 @3xl:flex-col">
                <Marke steg={s} />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-3 gap-y-1">
                    <Namn steg={s} onOppna={onOppna} beskrivs={beskrivs} />
                    {s.lage ? (
                      <span id={`${bas}-${s.id}-l`} data-process-lage="" className="flex shrink-0">
                        <OpsPill tone={s.lage.ton ?? "success"}>{s.lage.text}</OpsPill>
                      </span>
                    ) : null}
                  </div>
                  {s.text ? (
                    <span id={`${bas}-${s.id}-t`} data-process-text="" className="block text-etikett text-ink-secondary wrap-anywhere">
                      {s.text}
                    </span>
                  ) : null}
                  <Vem steg={s} id={`${bas}-${s.id}-v`} />
                </div>
              </div>
              {s.innehall ? (
                <div data-process-innehall="" className="ps-[50px] @3xl:ps-0">
                  {s.innehall}
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** @param {{ steg: ReadonlyArray<ProcessSteg>, ariaLabel: string, onOppna?: (id: string) => void, andra: ProcessAndra }} props */
function Andra({ steg, ariaLabel, onOppna, andra }) {
  const sprak = useOpsSprak();
  const o = (/** @type {string} */ nyckel, /** @type {Record<string, string | number>} */ v = {}) =>
    Object.entries(v).reduce((t, [k, varde]) => t.replace(`{${k}}`, String(varde)), ordet(ORD_OPSPROCESS, nyckel, sprak));
  const bas = useId();
  const rot = useRef(/** @type {HTMLDivElement | null} */ (null));
  const [sagt, setSagt] = useState("");
  /**
   * Steget personen valt att ta bort, tills det lämnat `steg`: vad som ska sägas, och platsen som får fokus (knappen man stod på finns inte längre).
   * Efter ett Avbryt ligger det kvar tills personen gör något annat i processen.
   */
  const bortvalt = useRef(/** @type {{ id: string, namn: string, plats: number } | null} */ (null));
  const ids = steg.map((s) => s.id);
  const namnFor = (/** @type {string} */ id) => steg.find((s) => s.id === id)?.namn ?? "";

  const flytta = (/** @type {string} */ id, /** @type {number} */ index) => {
    const ny = flyttaIOrdning([], ids, id, index, Infinity);
    if (ny.every((x, i) => x === ids[i])) return;
    bortvalt.current = null;
    andra.onOrdning(ny);
    setSagt(o("flyttat", { namn: namnFor(id), nr: ny.indexOf(id) + 1, antal: ny.length }));
  };
  const { greppProps, drar, mal } = useKortdragning({ onSlapp: ({ id, index }) => flytta(id, index) });

  const laggTill = (/** @type {number} */ index) => {
    bortvalt.current = null;
    andra.onLaggTill(index);
  };

  useEffect(() => {
    const val = bortvalt.current;
    if (val === null || steg.some((s) => s.id === val.id)) return;
    bortvalt.current = null;
    setSagt(o("borttaget", { namn: val.namn }));
    const { plats } = val;
    const knappar = rot.current?.querySelectorAll("[data-ops-atgard-knapp]") ?? [];
    const mot = knappar[Math.min(plats, knappar.length - 1)] ?? rot.current?.querySelector("[data-process-lagg-till]");
    if (mot instanceof HTMLElement) mot.focus();
  }, [steg]);

  // Platsen under fingret, som steget den hamnar efter: -1 är först, och `null` när inget skulle ändras.
  const utan = ids.filter((id) => id !== drar);
  const drasFran = drar ? ids.indexOf(drar) : -1;
  const malEfter = !drar || !mal || mal.index === drasFran ? null : mal.index === 0 ? -1 : ids.indexOf(utan[mal.index - 1]);
  const mark = (/** @type {string} */ klass) => <span aria-hidden="true" data-process-mal="" className={cx("pointer-events-none absolute start-0 end-0 h-0.5 rounded-full bg-accent", klass)} />;

  return (
    <div ref={rot} data-ops-process="andra" className="w-full max-w-prose">
      <ol aria-label={ariaLabel} data-drag-kolumn={KOLUMN} className="relative m-0 flex list-none flex-col p-0">
        {steg.map((s, i) => {
          const sist = i === steg.length - 1;
          return (
            <li key={s.id} data-process-steg={s.id} className="relative flex min-w-0 flex-col">
              {sist ? null : <span aria-hidden="true" data-process-linje="" className="absolute start-[17px] top-11 bottom-0 w-0.5 bg-ink/15" />}
              {malEfter === -1 && i === 0 ? mark("-top-1") : null}
              <div
                data-drag-kort={s.id}
                className="relative flex min-w-0 items-center gap-1 rounded-xl select-none [-webkit-touch-callout:none] [&[data-drag-kalla]]:opacity-30 [&[data-drag-skugga]]:bg-raised"
              >
                <div className="relative flex min-h-13 min-w-0 flex-1 items-center gap-3.5">
                  <Marke steg={s} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Namn steg={s} onOppna={onOppna} beskrivs={s.vem ? `${bas}-${s.id}` : undefined} />
                    <Vem steg={s} id={`${bas}-${s.id}`} />
                  </div>
                </div>
                <OpsAtgardsblad
                  namn={s.namn || o("laggTill")}
                  baraKnapp
                  poster={[
                    ...(i > 0 ? [{ id: "upp", etikett: o("flyttaUpp"), onValj: () => flytta(s.id, i - 1) }] : []),
                    ...(sist ? [] : [{ id: "ned", etikett: o("flyttaNed"), onValj: () => flytta(s.id, i + 1) }]),
                    {
                      id: "bort",
                      etikett: o("taBort"),
                      fara: true,
                      onValj: () => {
                        // Ett gammalt meddelande töms, så att samma mening sägs igen om den kommer två gånger.
                        setSagt("");
                        bortvalt.current = { id: s.id, namn: s.namn, plats: i };
                        andra.onTaBort(s.id);
                      },
                    },
                  ]}
                />
                <span
                  {...greppProps(s.id, KOLUMN)}
                  data-process-grepp={s.id}
                  className="flex w-11 shrink-0 cursor-grab items-center justify-center self-stretch text-ink-muted hover:text-ink active:cursor-grabbing"
                >
                  <IKON_FOR.grepp size={20} aria-hidden="true" />
                </span>
              </div>
              {malEfter === i ? mark(sist ? "-bottom-1" : andra.utanMellanplus ? "bottom-1.5" : "bottom-3.5") : null}
              {/* Utan plus står luften kvar, så att linjen mellan stegen syns. */}
              {sist ? null : andra.utanMellanplus ? <span aria-hidden="true" className="h-4" /> : (
                <button
                  type="button"
                  data-process-lagg-till={i + 1}
                  aria-label={o("laggTillEfter", { namn: s.namn })}
                  onClick={() => laggTill(i + 1)}
                  className={cx(
                    "group relative flex h-8 w-full cursor-pointer items-center gap-3.5 rounded-base text-start focus-visible:outline-2 focus-visible:outline-accent",
                    drar && "opacity-0",
                  )}
                >
                  <span className="flex w-9 shrink-0 justify-center">
                    <span className="flex size-6 items-center justify-center rounded-full bg-raised text-ink-secondary transition-colors duration-(--duration-fast) group-hover:bg-accent group-hover:text-accent-contrast group-focus-visible:bg-accent group-focus-visible:text-accent-contrast">
                      <PlusIkon size={14} />
                    </span>
                  </span>
                  <span className="text-etikett text-accent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">{o("laggTillHar")}</span>
                </button>
              )}
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        data-process-lagg-till={steg.length}
        onClick={() => laggTill(steg.length)}
        className="mt-2 flex min-h-11 w-full cursor-pointer items-center gap-3.5 rounded-base text-start focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span className="flex w-9 shrink-0 justify-center">
          <span className="flex size-6 items-center justify-center rounded-full bg-accent text-accent-contrast">
            <PlusIkon size={14} />
          </span>
        </span>
        <span className="text-etikett font-medium text-accent">{o("laggTill")}</span>
      </button>
      <p role="status" className="sr-only">
        {sagt}
      </p>
    </div>
  );
}

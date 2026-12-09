import { useEffect, useMemo, useRef, useState } from "react";
import { aktivHjalpSektion, hjalpSektioner, sokHjalp } from "../hjalp/sok.js";
import { GRUND_ID } from "../hjalp/generell.js";
import { definierade, forvalda } from "../lib/ord.js";
import { OpsBanner } from "./OpsBanner.jsx";
import { OpsCard } from "./OpsCard.jsx";
import { OpsDisclosure } from "./OpsDisclosure.jsx";
import { OpsEmpty } from "./OpsEmpty.jsx";
import { OpsField, OpsInput } from "./OpsField.jsx";
import { OpsMarkdown } from "./OpsMarkdown.jsx";
import { OpsPill } from "./OpsPill.jsx";
import { OpsSprakProvider, useOpsSprak } from "./OpsSprak.jsx";
import { OpsView, OpsViewHeader } from "./OpsView.jsx";

/**
 * Hjälpsidan: grundfunktioner plus ett avsnitt per installerad app (0.92.1).
 *
 * CP 2026-10-10: två lager. Ramverket äger grunderna. Varje modul äger sin
 * text i `hjalp`. Sökningen går över båda. Djuplänk `#hjalp/<modulId>` (eller
 * `#hjalp/grund`) rullar fram rätt sektion.
 *
 * ⛔ VYN ÄGER INGEN TEXT. Innehållet kommer ur `GENERELL_HJALP` och modulernas
 * `hjalp`. Det är samma strängar som söks.
 *
 * ⛔ PÅ PERSONENS SPRÅK (0.307.0, #719, cllp/lifehub.app#1111). Med engelska valt stod sidans egna ord på svenska ("Sök i hjälpen",
 * "N träffar", tomtexten, bannern), eftersom de var fastskrivna i vyn. Nu kommer de ur `ORD_OPSHJALPSIDA` på språket ur
 * `OpsSprakProvider`, och avsnitten läggs ut på samma språk (`hjalpSektioner`). Appens `title`, `description` och `sokHint` går
 * före ordboken, som för varje annan komponent.
 */

/**
 * @param {{ rubrik: string, under?: string, ikon?: unknown }} props
 */
function Sektionsrubrik({ rubrik, under, ikon }) {
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      {ikon ? (
        <span aria-hidden="true" className="inline-flex size-6 shrink-0 items-center justify-center text-ink-secondary">
          {/** @type {import("react").ReactNode} */ (ikon)}
        </span>
      ) : null}
      <span className="text-rubrik text-ink">{rubrik}</span>
      {under ? <span className="text-etikett text-ink-muted">{under}</span> : null}
    </span>
  );
}

/**
 * @param {{ traff: any, sokt: boolean, sektionId: string }} props
 */
function Avsnitt({ traff, sokt, sektionId }) {
  const a = traff.avsnitt;
  return (
    <OpsDisclosure
      summary={<Sektionsrubrik rubrik={a.fraga} under={sokt ? traff.omradeRubrik : undefined} />}
      defaultOpen={sokt}
      storageKey={sokt ? undefined : `hjalp:${sektionId}:${a.id}`}
    >
      <div className="flex flex-col gap-3">
        {traff.utdrag ? <p className="m-0 text-etikett text-ink-muted italic">{traff.utdrag}</p> : null}
        <OpsMarkdown text={a.svar} />
      </div>
    </OpsDisclosure>
  );
}

/**
 * @param {object} props
 * @param {ReadonlyArray<import("../lib/modul.js").Modul>} props.moduler
 * @param {{ moduler?: ReadonlyArray<string> } | null} [props.grupp]
 * @param {string} [props.hash] `location.hash`, för djuplänk.
 * @param {string} [props.title] Förval ur `ORD_OPSHJALPSIDA`.
 * @param {string} [props.description] Förval ur `ORD_OPSHJALPSIDA`.
 * @param {string} [props.sokHint] Förval ur `ORD_OPSHJALPSIDA`.
 * @param {import("react").ReactNode} [props.barnEfter] Extra under listan (till exempel en banner).
 * @param {string} [props.sprak] "sv" eller "en". Förval ur `OpsSprakProvider`.
 */
export function OpsHjalpSida(props) {
  const kontext = useOpsSprak();
  const sprak = props.sprak ?? kontext;
  // ⛔ Ett `sprak` från appen gäller också de inbyggda delarna (hopfällningen, fälten), inte bara sidans egna ord.
  return (
    <OpsSprakProvider sprak={sprak}>
      <HjalpSidaRitad {...forvalda(ORD_OPSHJALPSIDA, sprak)} {...definierade(props)} sprak={sprak} />
    </OpsSprakProvider>
  );
}

/**
 * @param {{ moduler: ReadonlyArray<import("../lib/modul.js").Modul>, grupp?: { moduler?: ReadonlyArray<string> } | null, hash?: string,
 *   title?: string, description?: string, sokHint?: string, barnEfter?: import("react").ReactNode, sprak: string } & Record<string, any>} props
 *   `title`, `description` och `sokHint` är alltid ifyllda: ordboken ger förvalen och appens värden går före.
 */
function HjalpSidaRitad({ moduler, grupp = null, hash = "", title, description, sokHint, barnEfter = null, sprak, ...ord }) {
  const o = /** @type {(nyckel: keyof typeof ORD_OPSHJALPSIDA) => string} */ ((nyckel) => ord[nyckel]);
  const [fraga, setFraga] = useState("");
  const sokt = fraga.trim().length > 0;
  const sektioner = useMemo(() => hjalpSektioner({ moduler, grupp, sprak }), [moduler, grupp, sprak]);
  const traffar = sokHjalp(sektioner, fraga);
  const aktiv = aktivHjalpSektion(sektioner, hash);
  const sektionsRef = useRef(/** @type {Record<string, HTMLElement | null>} */ ({}));

  useEffect(() => {
    if (!aktiv || sokt) return;
    const el = sektionsRef.current[aktiv];
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ block: "start" });
    }
  }, [aktiv, sokt, sektioner]);

  return (
    <OpsView>
      <OpsViewHeader title={title ?? ""} description={description} />

      <OpsCard>
        <OpsField label={o("sokEtikett")} hint={sokHint}>
          <OpsInput
            type="search"
            value={fraga}
            onChange={setFraga}
            name="q"
            placeholder={o("sokEtikett")}
            autoComplete="off"
            ariaLabel={o("sokEtikett")}
          />
        </OpsField>
      </OpsCard>

      {sokt ? (
        <>
          <div className="flex items-center gap-2">
            <OpsPill>{traffar.length === 1 ? o("enTraff") : o("flerTraffar").replace("{n}", String(traffar.length))}</OpsPill>
          </div>
          {traffar.length === 0 ? (
            <OpsEmpty title={o("ingaTraffar").replace("{fraga}", fraga.trim())} description={o("ingaTraffarText")} />
          ) : (
            <div className="flex flex-col gap-2">
              {traffar.map((t) => (
                <Avsnitt key={`${t.sektionId}-${t.avsnitt.id}`} traff={t} sokt sektionId={t.sektionId} />
              ))}
            </div>
          )}
        </>
      ) : (
        sektioner.map((s) => (
          <section
            key={s.id}
            id={`hjalp-${s.id}`}
            data-hjalp-sektion={s.id}
            ref={(el) => {
              sektionsRef.current[s.id] = el;
            }}
            className="flex flex-col gap-3 scroll-mt-4"
          >
            <h2 className="m-0 flex items-center gap-2 text-sektion uppercase text-accent">
              {s.ikon ? (
                <span aria-hidden="true" className="inline-flex size-5 items-center justify-center">
                  {/** @type {import("react").ReactNode} */ (s.ikon)}
                </span>
              ) : null}
              {s.rubrik}
            </h2>
            {s.slag === "grund"
              ? s.omraden.map((o) => (
                  <div key={o.id} className="flex flex-col gap-2">
                    <h3 className="m-0 text-etikett font-semibold uppercase tracking-wide text-ink-muted">{o.rubrik}</h3>
                    {o.avsnitt.map((a) => (
                      <Avsnitt
                        key={a.id}
                        traff={{ avsnitt: a, utdrag: "", omradeRubrik: o.rubrik }}
                        sokt={false}
                        sektionId={s.id}
                      />
                    ))}
                  </div>
                ))
              : s.omraden[0]?.avsnitt.map((a) => (
                  <Avsnitt
                    key={a.id}
                    traff={{ avsnitt: a, utdrag: "", omradeRubrik: s.rubrik }}
                    sokt={false}
                    sektionId={s.id}
                  />
                ))}
          </section>
        ))
      )}

      {barnEfter}

      {!sokt && sektioner.length === 1 && sektioner[0]?.id === GRUND_ID ? (
        <OpsBanner tone="info" title={o("ingaVerktygRubrik")}>
          {o("ingaVerktygText")}
        </OpsBanner>
      ) : null}
    </OpsView>
  );
}

/**
 * OpsHjalpSidas texter. `title`, `description` och `sokHint` är förval som appen kan byta; resten ritar sidan själv.
 *
 * @type {import("../lib/ord.js").Ordbok}
 */
export const ORD_OPSHJALPSIDA = {
  title: { sv: "Hjälp", en: "Help" },
  description: {
    sv: "Hur appen fungerar. Sök bland grunderna och de verktyg som är installerade i gruppen.",
    en: "How the app works. Search the basics and the tools installed in the group.",
  },
  sokHint: { sv: "Till exempel kalender, grupp, inkorg eller ett verktygs namn.", en: "For example calendar, group, inbox or the name of a tool." },
  sokEtikett: { sv: "Sök i hjälpen", en: "Search help" },
  enTraff: { sv: "1 träff", en: "1 result" },
  flerTraffar: { sv: "{n} träffar", en: "{n} results" },
  ingaTraffar: { sv: "Inga träffar för \"{fraga}\"", en: "No results for \"{fraga}\"" },
  ingaTraffarText: {
    sv: "Prova ett kortare ord. Sökningen letar i frågor, svar och sökord, men den böjer inte orden.",
    en: "Try a shorter word. The search looks in questions, answers and keywords, but it does not match other forms of a word.",
  },
  ingaVerktygRubrik: { sv: "Inga verktyg i hjälpen ännu", en: "No tools in help yet" },
  ingaVerktygText: {
    sv: "Installera ett verktyg i gruppen för att se dess hjälp här. Grundfunktionerna ovan gäller alltid.",
    en: "Install a tool in the group to see its help here. The basics above always apply.",
  },
};

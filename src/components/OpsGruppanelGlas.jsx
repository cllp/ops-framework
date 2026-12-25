import { ORD_OPSGRUPPANELGLAS } from "./gruppanelGlasOrd.js";
import { useEffect, useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { cx } from "../lib/cx.js";
import { gruppRutaKlass } from "../lib/radKlass.js";
import { gruppmarkeProps } from "../lib/gruppikoner.js";
import { text } from "../lib/sprak.js";
import { forvalda, ordet } from "../lib/ord.js";
import { ORD_VERKTYGSMENY } from "../lib/verktygsmeny.js";
import { OpsIdentity } from "./OpsIdentity.jsx";
import { RadMeny } from "./useRadMeny.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { useSmalSkarmLage } from "./OpsPanel.jsx";
import { KugghjulIkon, PlusIkon } from "./icons.jsx";

/**
 * Gruppanelen på telefonen: en glaspanel från vänster med gruppernas ikon och namn (cllp/ops-framework#727).
 *
 * ⛔ HÄNDELSEN: CP 2026-12-10, "Kör på 2", med skissen `gruppanelen-v1.1.png` (grenen `claude/startsidan-skiss` i lifehub.app,
 * `docs/skiss/gruppanelen/`). Panelen ersätter arket "Byt grupp" på telefonen och gruppkolumnen (#685), som bara bar ikoner. Svepet åt
 * höger som öppnade kolumnen är borta (CP: "fable har rätt om att den krockar. VI kan skita i svepet").
 *
 * Vad det blev, punkt för punkt mot ärendet:
 *   - ⛔ (cllp/lifehub.app#1351: numera ett eget rundat glasark strax under gruppknappen, se klasserna nedan.) EN HALVGENOMSKINLIG GLASPANEL FRÅN VÄNSTER, 272 PX, UNDER TOPPRADEN. Ytan är `bg-surface/80` med `backdrop-blur-md`, ramverkets
 *     egna tokens, och täckande för den som valt mindre genomskinlighet i telefonen (`prefers-reduced-transparency`). Den börjar under
 *     huvudet (`--sloja-topp`), så att den valda gruppens ikon syns kvar uppe till vänster. Sidan bredvid dämpas svagt (`bg-scrim/30`).
 *   - ⛔ EN RAD ÄR IKON OCH NAMN. Ingen roll, ingen penna och inget medlemsantal.
 *   - ⛔ KUGGHJUL PÅ RADEN MAN STÅR I (cllp/lifehub.app#1442, CP 2026-12-17: "Kugghjul i panelen"). "Redigera finns på gruppens hem" var
 *     inte sant för hemgruppen: dess hem är översikten, som inte har något kugghjul, så på telefonen fanns ingen väg till dess inställningar.
 *     Den grupp man står i får därför ett kugghjul till höger på sin rad, samma väg som pennan på bredare skärm (`onRedigera`), och bara för
 *     `roll` agare eller admin. Övriga rader är fortfarande bara ikon och namn.
 *   - ⛔ ORDNINGEN ÄR APPENS LISTA, OCH NY GRUPP STÅR SIST. Hemgruppen först är appens ordning (`grupper.lista`, i LifeHub
 *     `hemmetForst`), samma ordning som arket hade. Ingen rad Översikt. Den grupp man står i är markerad (`aria-current`).
 *   - ⛔ ETT TRYCK PÅ EN GRUPP TAR DIG DIT, OCH ETT TRYCK PÅ DEN DU STÅR I LEDER TILL DESS HEM (`onHem`, skalets `grupper.hem`; utan den
 *     `onValj` med samma id, som i LifeHub går till gruppens start).
 *   - ⛔ STÄNGS AV ETT TRYCK UTANFÖR, ETT NYTT TRYCK PÅ GRUPPIKONEN, BAKÅT OCH ESCAPE. Trycket utanför och på ikonen är Radix (ikonen
 *     ligger utanför panelen), Escape likaså. Bakåt är en egen post i historiken, samma mönster som `OpsSnabbmeny`: den tas bort när
 *     panelen stängs på annat sätt, och ett val körs först när posten är borta, så att appens navigering inte ångras av ett sent bakåt.
 *   - ⛔ FOKUS FLYTTAS IN OCH HÅLLS DÄR. Radix Dialog: fokus till den grupp man står i, Escape stänger, och fokus går tillbaka till
 *     gruppikonen.
 *   - ⛔ BARA UNDER `md`, DÄR ARKET VAR. Från `md` är växlaren en rullgardin och från `lg` en fast grupplista, och de rörs inte. Blir
 *     fönstret bredare medan panelen är öppen stängs den.
 *
 * Två vägar öppnar panelen, och därför äger skalet läget: ett tryck på gruppikonen (`OpsGruppvaxlare` med `panel`) och ett långtryck
 * på Meny (`OpsBottomNav` med `menyLangtryck`).
 */

export { ORD_OPSGRUPPANELGLAS } from "./gruppanelGlasOrd.js";

/** Historikens märke för panelens egen post. */
const POST = "opsGruppanel";

/**
 * @param {object} props
 * @param {boolean} props.oppen Styrd. Skalet äger läget, eftersom två vägar öppnar panelen.
 * @param {(oppen: boolean) => void} props.onOppen
 * @param {ReadonlyArray<import("./OpsGruppanel.jsx").GruppanelGrupp>} props.grupper Samma lista och ordning som växlaren.
 * @param {string} props.aktiv Den grupp man står i. Tom sträng: ingen (översikten).
 * @param {(id: string) => void} props.onValj
 * @param {() => void} [props.onHem] Ett tryck på den grupp man står i: gruppens hem. Utelämnad: `onValj` med samma id.
 * @param {() => void} [props.onSkapa] Raden Ny grupp sist. Utelämnad: ingen rad.
 * @param {(id: string) => void} [props.onRedigera] Kugghjulet på raden man står i, bara för `roll` agare eller admin. Utelämnad: inget kugghjul.
 * @param {string} [props.sprak]
 * @param {string} [props.rubrik] Skärmläsarens namn på panelen. Förval "Byt grupp".
 * @param {string} [props.listEtikett]
 * @param {string} [props.tomText]
 */
export function OpsGruppanelGlas({ oppen, onOppen, grupper, aktiv, onValj, onHem, onSkapa, onRedigera, sprak, rubrik, listEtikett, tomText }) {
  const kontext = useOpsSprak();
  const ord = forvalda(ORD_OPSGRUPPANELGLAS, sprak ?? kontext);
  const smal = useSmalSkarmLage();
  const visas = oppen && smal === true;
  const aktivKnapp = useRef(/** @type {HTMLButtonElement | null} */ (null));
  const forstaKnapp = useRef(/** @type {HTMLButtonElement | null} */ (null));
  /** Varför panelen stängs: "val" kör `vald` när historikens post är borta, "bak" har redan gått bakåt. */
  const orsak = useRef(/** @type {null | "val" | "utanfor" | "bak"} */ (null));
  const vald = useRef(/** @type {null | (() => void)} */ (null));
  const pushade = useRef(false);

  // ⛔ Från `md` finns ingen panel: blir fönstret bredare medan den är öppen stängs den, så att läget inte står kvar osynligt.
  useEffect(() => {
    if (oppen && smal === false) onOppen(false);
  }, [oppen, smal, onOppen]);

  // ⛔ BAKÅT STÄNGER. Samma mönster som `OpsSnabbmeny`: en egen post när panelen öppnas, och den tas bort när panelen stängs på annat sätt.
  useEffect(() => {
    if (!visas || typeof window === "undefined") {
      pushade.current = false;
      return undefined;
    }
    if (!pushade.current) {
      orsak.current = null;
      vald.current = null;
      window.history.pushState({ ...(window.history.state ?? {}), [POST]: true }, "");
      pushade.current = true;
    }
    const lyssna = () => {
      const o = orsak.current;
      const klar = vald.current;
      orsak.current = "bak";
      vald.current = null;
      pushade.current = false;
      onOppen(false);
      if (o === "val" && klar) setTimeout(klar, 0);
    };
    window.addEventListener("popstate", lyssna);
    return () => {
      window.removeEventListener("popstate", lyssna);
      // Skalet stängde (till exempel för att fönstret blev bredare) utan att gå bakåt. Posten ska inte ligga kvar.
      if (orsak.current !== "bak" && pushade.current && window.history.state?.[POST]) {
        orsak.current = "bak";
        window.history.back();
      }
    };
  }, [visas, onOppen]);

  /** @param {"val" | "utanfor"} o @param {null | (() => void)} [klar] */
  const stang = (o, klar = null) => {
    orsak.current = o;
    vald.current = klar;
    if (pushade.current && window.history.state?.[POST]) {
      window.history.back();
      return;
    }
    pushade.current = false;
    onOppen(false);
    if (o === "val" && klar) setTimeout(klar, 0);
  };

  const lista = grupper ?? [];
  const namnPa = rubrik || ord.rubrik;
  return (
    <Dialog.Root
      open={visas}
      onOpenChange={(nasta) => {
        if (nasta || orsak.current === "bak") return;
        stang("utanfor");
      }}
    >
      <Dialog.Portal>
        {/* Slöjan börjar under huvudet: sidan bredvid panelen dämpas svagt, och huvudet med gruppikonen gör det inte. */}
        <Dialog.Overlay data-gruppanel-glas-sloja="" className="fixed inset-x-0 top-(--sloja-topp) bottom-0 z-(--z-overlay) bg-scrim/30" />
        <Dialog.Content
          data-gruppanel-glas=""
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            // Fokus till gruppen man står i, inte till den första: det är därifrån man byter.
            e.preventDefault();
            (aktivKnapp.current ?? forstaKnapp.current)?.focus();
          }}
          onCloseAutoFocus={(e) => {
            // ⛔ Radix lämnar fokus till sin `Dialog.Trigger`, och panelen har ingen: två vägar öppnar den. Fokus går till gruppikonen.
            e.preventDefault();
            const ikon = document.querySelector("[data-gruppvaxlare]");
            if (ikon instanceof HTMLElement) ikon.focus();
          }}
          // ⛔ ETT EGET GLASARK, INTE EN KOLUMN MOT HUVUDET (cllp/lifehub.app#1351, CP 2026-12-15: toppraden och gruppanelen "skaver" när de möts).
          // Arket öppnas strax under gruppknappen med luft runt om (`--gruppark-luft`), rundat runt om och lika högt som sitt innehåll, högst ned till
          // bottenraden. Samma glas som kapslarna (`.ops-glas`), täckande med mindre genomskinlighet vald.
          className="ops-glas fixed top-[calc(var(--sloja-topp)+var(--gruppark-luft))] left-[calc(var(--safe-left)+var(--gruppark-luft))] z-(--z-modal) flex max-h-[calc(100dvh-var(--sloja-topp)-var(--bottom-nav-h)-var(--safe-bottom)-3*var(--gruppark-luft))] w-68 max-w-[calc(100vw-2*var(--gruppark-luft))] flex-col rounded-card outline-none"
        >
          <Dialog.Title className="sr-only">{namnPa}</Dialog.Title>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-2 py-3">
            {lista.length === 0 ? (
              <p className="m-0 px-3 py-2 text-meta text-ink-secondary">{tomText || ord.tomText}</p>
            ) : (
              <ul aria-label={listEtikett || ord.listEtikett} className="m-0 flex list-none flex-col gap-1 p-0">
                {lista.map((g, i) => {
                  const namn = text(g.namn, sprak);
                  const arVald = g.id === aktiv;
                  const kugghjul = arVald && typeof onRedigera === "function" && (g.roll === "agare" || g.roll === "admin");
                  // ⛔ HÅLL IN RADEN FÖR SAMMA VAL SOM KUGGHJULET (lifehub.app#1340). Utan kugghjul har raden inget långtryck.
                  const installningar = ord.installningar.replace("{namn}", namn);
                  const poster = kugghjul ? [{ id: "installningar", etikett: ordet(ORD_VERKTYGSMENY, "installningar", sprak ?? kontext), ikon: <KugghjulIkon size={16} />, onValj: () => stang("val", () => onRedigera?.(g.id)) }] : [];
                  return (
                    <RadMeny key={g.id} namn={namn} poster={poster} hoppaOver={(mal) => mal instanceof Element && Boolean(mal.closest("[data-gruppanel-glas-installningar]"))}>
                      {(rad) => (
                    <li {...rad.props} className={cx("flex items-center gap-1", rad.klass)}>
                      <button
                        type="button"
                        ref={(el) => {
                          if (arVald) aktivKnapp.current = el;
                          if (i === 0) forstaKnapp.current = el;
                        }}
                        onClick={() => stang("val", arVald && onHem ? onHem : () => onValj(g.id))}
                        aria-current={arVald ? "true" : undefined}
                        data-gruppanel-glas-rad=""
                        className={cx(
                          "flex min-h-11 w-full min-w-0 flex-1 items-center gap-3 rounded-base px-2 py-1.5 text-left",
                          "transition-colors duration-(--duration-fast) ease-standard",
                          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                          arVald ? "bg-accent-subtle" : "hover:bg-sunken",
                        )}
                      >
                        {/* Märket är bild, och namnet bredvid är radens namn: skärmläsaren hör "Dev", inte "D Dev". */}
                        <span aria-hidden="true" className={gruppRutaKlass({ vald: arVald, interaktiv: false })}>
                          <OpsIdentity name={namn} seed={g.id} imageUrl={g.bild || undefined} {...gruppmarkeProps(g)} size="rail" />
                        </span>
                        <span className="min-w-0 flex-1 truncate text-etikett font-medium text-ink">{namn}</span>
                      </button>
                      {kugghjul ? (
                        <button
                          type="button"
                          data-gruppanel-glas-installningar=""
                          aria-label={installningar}
                          onClick={() => stang("val", () => onRedigera(g.id))}
                          className="flex size-11 shrink-0 items-center justify-center rounded-base text-ink-secondary hover:bg-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                        >
                          <KugghjulIkon size={18} />
                        </button>
                      ) : null}
                    </li>
                      )}
                    </RadMeny>
                  );
                })}
              </ul>
            )}
            {typeof onSkapa === "function" ? (
              <>
                <button
                  type="button"
                  data-gruppanel-glas-ny=""
                  ref={(el) => {
                    if (lista.length === 0) forstaKnapp.current = el;
                  }}
                  onClick={() => stang("val", onSkapa)}
                  className="mt-3 flex min-h-11 w-full items-center gap-3 rounded-base px-2 py-1.5 text-left hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-base border border-dashed border-line-strong text-ink-secondary">
                    <PlusIkon size={16} />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-etikett font-medium text-ink-secondary">{ord.nyGrupp}</span>
                </button>
              </>
            ) : null}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

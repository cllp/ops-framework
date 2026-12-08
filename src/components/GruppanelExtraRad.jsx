import { useEffect, useRef, useState } from "react";
import { cx } from "../lib/cx.js";
import { skapaNyttKlass } from "../lib/radKlass.js";
import { text } from "../lib/sprak.js";
import { forvalda } from "../lib/ord.js";
import { OpsHelp } from "./OpsHelp.jsx";
import { OpsSpinner } from "./OpsSpinner.jsx";
import { PlusIkon } from "./icons.jsx";

/**
 * En av appens rader i gruppanelen, efter "Skapa grupp" (0.304.0, cllp/lifehub.app#1232 skiva 0). Formen och kontraktet står i
 * `lib/appensRader.js` (`GruppanelExtraRad`).
 *
 * ⛔ SAMMA STRECKADE FORM SOM "SKAPA GRUPP" (`skapaNyttKlass`), utfälld och infälld. Raden är också en väg till något nytt, och en annan
 * form hade sett ut som en grupp eller en menyrad.
 *
 * ⛔ RADEN VÄNTAR (interaktionsdesign avsnitt 7). Ger `onValj` ett löfte är raden upptagen tills det är klart: snurran i plussets ruta,
 * verbet (`busyLabel`, förval "Skapar…") i etikettens ruta utan att raden byter bredd, `aria-busy` och spärr mot ett andra tryck.
 * `OpsButton` tar ingen klass, och formen här är gruppanelens, så knappen är rå och bär väntan själv, som avsnittet säger.
 * Avvisas löftet står ett kort fel vid raden och den går att trycka igen. Infälld finns ingen plats för en mening, så felet står då i
 * namnet och tipset och läses upp.
 *
 * ⛔ HJÄLPEN BAKOM ETT FRÅGETECKEN UNDER KNAPPEN, och bara utfälld. Ett `OpsHelp` bredvid knappen hade fällt ut sin text i en smal
 * kolumn bredvid den, och ett frågetecken inne i knappen går inte: två knappar i varandra.
 *
 * @param {object} props
 * @param {string} props.id
 * @param {string | import("../lib/sprak.js").Namn} props.etikett
 * @param {string | import("../lib/sprak.js").Namn} [props.hjalp]
 * @param {string | import("../lib/sprak.js").Namn} [props.busyLabel]
 * @param {() => void | Promise<unknown>} props.onValj
 * @param {boolean} props.kollapsad
 * @param {string} [props.sprak]
 */
export function GruppanelExtraRad({ id, etikett: etikettProp, hjalp: hjalpProp, busyLabel, onValj, kollapsad, sprak }) {
  const o = forvalda(ORD_GRUPPANEL_EXTRA_RAD, sprak ?? "");
  const etikett = text(etikettProp, sprak);
  const hjalp = hjalpProp === undefined ? "" : text(hjalpProp, sprak);
  const verb = busyLabel === undefined ? o.vantar : text(busyLabel, sprak);
  const [upptagen, setUpptagen] = useState(false);
  const [fel, setFel] = useState(false);
  // ⛔ Spärren sitter också i en ref, så att ett dubbeltryck i samma varv inte når appen två gånger (samma skäl som `useLofteVantan`).
  const pagar = useRef(false);
  const monterad = useRef(true);
  useEffect(() => {
    monterad.current = true;
    return () => {
      monterad.current = false;
    };
  }, []);

  const tryck = () => {
    if (pagar.current) return undefined;
    setFel(false);
    const svar = onValj();
    if (svar && typeof (/** @type {any} */ (svar).then) === "function") {
      pagar.current = true;
      setUpptagen(true);
      /** @param {boolean} foll */
      const klart = (foll) => {
        pagar.current = false;
        if (!monterad.current) return;
        setUpptagen(false);
        setFel(foll);
      };
      /** @type {Promise<unknown>} */ (svar).then(() => klart(false), () => klart(true));
    }
    return svar;
  };

  const ikon = upptagen ? <OpsSpinner size="sm" tone="current" decorative /> : <PlusIkon size={16} />;

  if (kollapsad) {
    const namn = fel ? `${etikett}. ${o.fel}` : upptagen ? verb : etikett;
    return (
      <>
        <button
          type="button"
          data-extra-rad={id}
          onClick={tryck}
          aria-label={namn}
          title={namn}
          aria-busy={upptagen || undefined}
          aria-disabled={upptagen || undefined}
          className={cx(skapaNyttKlass({ kollapsad: true }), "aria-disabled:cursor-default")}
        >
          {ikon}
        </button>
        {fel ? <span role="alert" className="sr-only">{o.fel}</span> : null}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        data-extra-rad={id}
        onClick={tryck}
        aria-busy={upptagen || undefined}
        aria-disabled={upptagen || undefined}
        className={cx(skapaNyttKlass(), "aria-disabled:cursor-default")}
      >
        {ikon}
        {/* Etiketten ligger kvar osynlig i samma ruta medan verbet står, så raden är lika bred i båda lägena (som `OpsButton`s `busyLabel`). */}
        <span className="inline-grid">
          <span aria-hidden={upptagen || undefined} className={cx("col-start-1 row-start-1", upptagen && "invisible")}>{etikett}</span>
          {upptagen ? <span className="col-start-1 row-start-1 text-center">{verb}</span> : null}
        </span>
      </button>
      {fel ? <p role="alert" className="text-etikett text-danger">{o.fel}</p> : null}
      {hjalp ? <OpsHelp title={null} label={`${o.hjalpEtikett}: ${etikett}`}>{hjalp}</OpsHelp> : null}
    </div>
  );
}

/** Radens förval på svenska och engelska. */
export const ORD_GRUPPANEL_EXTRA_RAD = {
  vantar: { sv: "Skapar…", en: "Creating…" },
  fel: { sv: "Det gick inte. Försök igen.", en: "That did not work. Try again." },
  hjalpEtikett: { sv: "Visa förklaring", en: "Show explanation" },
};

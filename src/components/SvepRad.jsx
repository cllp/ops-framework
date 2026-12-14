import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { cx } from "../lib/cx.js";

/** Hur långt fingret drar raden innan ett släpp bockar av. Kortare drag fjädrar tillbaka. */
export const SVEP_GRANS_PX = 88;
/** Längre än så följer raden inte med: knappen syns helt, och mer drag säger inget nytt. */
const SVEP_TAK_PX = 128;

/**
 * En rad som går att svepa åt höger för att bocka av (0.322.0, lifehub.app#1240, Idag 2.4 del 2).
 *
 * ⛔ CP:S VAL 2026-12-14: "Bocka av" är en egen rundad knapp med luft till raden, i bakgrundens egen ton, med en tunn bock och dämpad text.
 * Raden glider rakt åt sidan utan egen rundning. Bocken blir grön ett ögonblick när avbockningen sker. Ett grönt block hade varit "blaffigt"
 * (CP om den första skissen) och en rundad rad såg "super weird" ut.
 *
 * ⛔ SVEPET ÄR EN GENVÄG OCH INTE ENDA VÄGEN. Samma åtgärd finns i radens panel och i långtryckets meny, som tangentbordet och skärmläsaren
 * når. Därför är ytan bakom raden `aria-hidden`.
 *
 * ⛔ BARA FINGER OCH PENNA. Ett musdrag i sidled på en lista är oftast ett försök att markera text, inte att bocka av något.
 * `touch-action: pan-y` låter sidan rulla som vanligt, och ett tryck som rört sig mer än några punkter i sidled blir inget klick.
 *
 * @param {object} props
 * @param {() => void | Promise<unknown>} props.onBockaAv
 * @param {string} props.etikett "Bocka av" i appens språk.
 * @param {boolean} [props.avbruten] Sant när långtryckets meny har öppnats under samma beröring: då är draget inget svep, och raden fjädrar tillbaka
 *   utan att bocka av (mac2023:s granskning av 741: en och samma gest skulle annars både öppna menyn och bocka av).
 * @param {import("react").ReactNode} props.children Raden.
 */
export function SvepRad({ onBockaAv, etikett, avbruten = false, children }) {
  const [dx, setDx] = useState(0);
  const [klar, setKlar] = useState(false);
  const start = useRef(/** @type {{ x: number, y: number, id: number } | null} */ (null));
  const flyttad = useRef(false);

  // ⛔ MENYN ÖPPNADES MITT I BERÖRINGEN: släpp taget direkt, så att ett drag efteråt inte blir ett svep.
  useEffect(() => {
    if (!avbruten) return;
    start.current = null;
    setDx(0);
  }, [avbruten]);

  /** @param {any} e */
  const ner = (e) => {
    if (e.pointerType === "mouse") return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    flyttad.current = false;
  };
  /** @param {any} e */
  const flytta = (e) => {
    const s = start.current;
    if (avbruten || !s || s.id !== e.pointerId) return;
    const x = e.clientX - s.x;
    const y = e.clientY - s.y;
    // Ett drag som mest går uppåt eller nedåt är en rullning, och då släpper raden taget.
    if (!flyttad.current && Math.abs(y) > Math.abs(x)) {
      start.current = null;
      return;
    }
    if (x > 6) flyttad.current = true;
    setDx(Math.max(0, Math.min(SVEP_TAK_PX, x)));
  };
  const slapp = () => {
    const nadde = !avbruten && dx >= SVEP_GRANS_PX;
    start.current = null;
    if (!nadde) {
      setDx(0);
      return;
    }
    setKlar(true);
    // ⛔ ETT SYNKRONT KAST STÄLLER TILLBAKA RADEN OCH KASTAS VIDARE: utan det nåddes aldrig `finally`, och raden stod kvar utdragen (mac2023:s granskning
    // av 741). Felet sväljs inte, det går vidare som vilket fel som helst i en händelse. Ett avvisat löfte går vidare på samma sätt, som i `OpsButton`.
    /** @type {unknown} */
    let svar;
    try {
      svar = onBockaAv();
    } catch (fel) {
      setKlar(false);
      setDx(0);
      throw fel;
    }
    Promise.resolve(svar).finally(() => {
      setKlar(false);
      setDx(0);
    });
  };

  return (
    <div className="relative" data-svep-rad="">
      {dx > 0 ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
          <span
            data-svep-knapp=""
            className={cx(
              "inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-meta transition-colors duration-(--duration-fast)",
              klar || dx >= SVEP_GRANS_PX ? "text-ink" : "text-ink-muted",
            )}
          >
            <Check size={14} strokeWidth={1.5} aria-hidden="true" className={klar ? "text-success" : undefined} />
            {etikett}
          </span>
        </div>
      ) : null}
      <div
        className="relative bg-canvas [touch-action:pan-y]"
        style={{ transform: dx ? `translateX(${dx}px)` : undefined, transition: start.current ? "none" : "transform 160ms ease-out" }}
        onPointerDown={ner}
        onPointerMove={flytta}
        onPointerUp={slapp}
        onPointerCancel={() => {
          start.current = null;
          setDx(0);
        }}
        onClickCapture={(e) => {
          if (flyttad.current) {
            e.preventDefault();
            e.stopPropagation();
            flyttad.current = false;
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}

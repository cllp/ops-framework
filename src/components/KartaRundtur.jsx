import { useEffect, useRef, useState } from "react";
import { HoppaBakatIkon, HoppaFramatIkon, PausaIkon, SpelaIkon } from "./icons.jsx";
import { IKON_FOR } from "./ikonlexikon.js";
import { OpsButton } from "./OpsButton.jsx";
import { useReduceradRorelse } from "./TalkPrickar.jsx";
import { avstand } from "../lib/kartkamera.js";

/**
 * Rundturen (cllp/lifehub.app#1842, steg 3): kartan åker från plats till plats, med namnet och texten i en rad längs nederkanten. En egen lat bit, som hämtas när någon
 * trycker på Rundtur.
 *
 * ⛔ DEN SOM TAR I KARTAN HAR TAGIT ÖVER. Ett drag, ett hjul eller Escape avslutar turen, och kartan står kvar där man är. Går turen klart visas hela kartan igen.
 */

const STANNA = 4.5;

/**
 * @param {object} props
 * @param {any} props.karta
 * @param {import("../lib/kartbeskrivning.js").Turstopp[]} props.stopp
 * @param {() => { top: number, right: number, bottom: number, left: number }} props.luft
 * @param {boolean} props.tre Kartan är i 3D.
 * @param {{ current: { tillKlockan: (klockan: string, ms: number) => void, tillbaka: () => void } | null }} props.vader
 * @param {(s: import("../lib/kartbeskrivning.js").Turstopp) => void} props.onStopp
 * @param {(klar: boolean) => void} props.onSlut
 * @param {Record<string, string>} props.texter
 */
export function KartaRundtur({ karta, stopp, luft, tre, vader, onStopp, onSlut, texter }) {
  const lugn = useReduceradRorelse();
  const [nr, setNr] = useState(0);
  const [paus, setPaus] = useState(false);
  const [framme, setFramme] = useState(false);
  const [gatt, setGatt] = useState(0);
  const s = stopp[Math.min(nr, stopp.length - 1)];
  const sek = s.sekunder ?? STANNA;
  /** ⛔ LÄGET BÖRJAR OM I SAMMA STEG SOM STOPPET BYTS, annars räknas nästa plats som redan sedd. @param {number} n */
  const till = (n) => {
    setFramme(false);
    setGatt(0);
    setNr(n);
  };
  const nu = useRef({ onStopp, onSlut, luft, gatt });
  nu.current = { onStopp, onSlut, luft, gatt };

  // Åker till stoppet.
  useEffect(() => {
    nu.current.onStopp(s);
    const c = karta.getCenter();
    const mal = /** @type {[number, number]} */ (s.center);
    const ms = lugn ? 0 : 1000 * Math.min(6, Math.max(3, 2.6 + avstand([c.lng, c.lat], mal) / 16));
    if (s.klockan) vader.current?.tillKlockan(s.klockan, ms);
    const l = nu.current.luft();
    const mitt = { center: mal, zoom: s.zoom ?? 13.5, bearing: tre ? (s.bearing ?? karta.getBearing()) : 0, ...(tre ? { pitch: s.pitch ?? 58 } : {}), offset: [(l.left - l.right) / 2, (l.top - l.bottom) / 2] };
    if (ms) karta.flyTo({ ...mitt, duration: ms, essential: true });
    else karta.easeTo({ ...mitt, duration: 0 });
    // ⛔ EN KLOCKA OCH INTE KARTANS EGET BESKED: en flygning som avbryts eller inte behövs ger inget, och då hade turen stått stilla.
    const klar = setTimeout(() => setFramme(true), ms + 80);
    return () => clearTimeout(klar);
  }, [nr, karta]);

  // Står kvar, och går vidare av sig själv.
  useEffect(() => {
    if (!framme || paus) return undefined;
    const kvar = sek - nu.current.gatt;
    if (tre && !lugn && kvar > 0.2) karta.easeTo({ bearing: karta.getBearing() + kvar * 2.2, duration: kvar * 1000, easing: (/** @type {number} */ t) => t, essential: true });
    let f = Date.now();
    const id = setInterval(() => {
      const t = Date.now();
      const d = Math.min(1, (t - f) / 1000);
      f = t;
      if (!document.hidden) setGatt((g) => g + d);
    }, 100);
    return () => clearInterval(id);
  }, [framme, paus, sek, tre, lugn, karta]);
  useEffect(() => {
    if (!framme || gatt < sek) return;
    if (nr + 1 < stopp.length) till(nr + 1);
    else nu.current.onSlut(true);
  }, [gatt, framme, sek, nr, stopp.length]);

  useEffect(() => {
    const avbryt = (/** @type {any} */ e) => {
      if (e?.originalEvent) nu.current.onSlut(false);
    };
    const tangent = (/** @type {KeyboardEvent} */ e) => {
      if (e.key !== "Escape") return;
      // Escape stänger också helskärmen. Under turen avslutar den bara turen.
      e.stopImmediatePropagation();
      nu.current.onSlut(false);
    };
    const handelser = ["dragstart", "zoomstart", "rotatestart", "pitchstart"];
    for (const h of handelser) karta.on(h, avbryt);
    window.addEventListener("keydown", tangent, true);
    return () => {
      for (const h of handelser) karta.off(h, avbryt);
      window.removeEventListener("keydown", tangent, true);
      vader.current?.tillbaka();
    };
  }, [karta]);

  const StangIkon = IKON_FOR.stang;
  /** @param {string} namn @param {string} data @param {() => void} vid @param {import("react").ReactNode} ikon @param {boolean} [av] */
  const knapp = (namn, data, vid, ikon, av = false) => <span data-karta-tur-knapp={data}><OpsButton variant="ghost" iconOnly ariaLabel={namn} title={namn} disabled={av} onClick={vid}>{ikon}</OpsButton></span>;
  return (
    <section aria-label={texter.rundtur} data-karta-rundtur={paus ? "paus" : "gar"} data-karta-undvik="" className="pointer-events-auto mx-auto flex max-w-xl flex-col gap-1 rounded-xl border border-line bg-raised px-4 pt-3 pb-1 text-ink shadow-md">
      <div aria-live="polite">
        <h2 className="m-0 truncate font-karta-ort text-rubrik">{s.namn}</h2>
        {s.text ? <p className="m-0 line-clamp-3 text-etikett text-ink-secondary">{s.text}</p> : null}
      </div>
      <div className="-mx-2 flex items-center">
        {knapp(texter.turForra, "forra", () => till(nr - 1), <HoppaBakatIkon size={18} />, nr === 0)}
        {knapp(paus ? texter.turFortsatt : texter.turPausa, "paus", () => { if (!paus) karta.stop?.(); setPaus(!paus); }, paus ? <SpelaIkon size={18} /> : <PausaIkon size={18} />)}
        {knapp(texter.turNasta, "nasta", () => (nr + 1 < stopp.length ? till(nr + 1) : onSlut(true)), <HoppaFramatIkon size={18} />)}
        <div role="img" aria-label={texter.turSteg.replace("{nr}", String(nr + 1)).replace("{n}", String(stopp.length))} data-karta-tur-steg={nr + 1} className="flex min-w-0 flex-1 gap-1 px-2">
          {stopp.map((_, i) => (
            <span key={i} className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-line">
              <span className="block h-full bg-accent" style={{ width: `${i < nr ? 100 : i > nr ? 0 : Math.min(100, (gatt / sek) * 100)}%` }} />
            </span>
          ))}
        </div>
        {knapp(texter.turAvsluta, "avsluta", () => onSlut(false), <StangIkon size={18} aria-hidden="true" />)}
      </div>
    </section>
  );
}

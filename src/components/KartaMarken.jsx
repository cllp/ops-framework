import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BockIkon, KryssIkon } from "./icons.jsx";
import { KARTIKON_FOR } from "./kartikoner.js";
import { cx } from "../lib/cx.js";
import { djup, kameran } from "../lib/kartkamera.js";
import { LAPP_LUFT, glesa } from "../lib/kartmarken.js";

/**
 * Kartans märken (cllp/lifehub.app#1842): en ikon i en rund nål och namnet i en papperslapp bredvid. Ersätter cirkellagret för punkter överallt: en karta ur Kartor, en
 * delad karta, agentens GeoJSON och punkterna på en rutt.
 *
 * ⛔ KNAPPAR I SIDAN, INTE BILDER I KARTAN. En nål är en riktig knapp med namn: den går att nå med tangentbord och skärmläsare, och ikonen är ramverkets.
 *
 * ⛔ LÄGET SÄTTS UTANFÖR REACT, för varje bild kartan ritar, så att nålen sitter på sin plats medan man drar. Vilka lapparna är och på vilken sida de står räknas om
 * högst var 140:e millisekund (`glesa`), och bara det går genom React. ⛔ BARA MÄRKEN SOM SYNS ligger i sidan, så att en fil med tusentals punkter går att öppna.
 */

/** @typedef {import("../lib/kartmarken.js").Marke} Marke */
/** @typedef {import("../lib/kartmarken.js").Placering} Placering */

/** Högst så ofta räknas lapparna om medan kartan rör sig. */
const TAKT = 140;
/** Så långt utanför kartans kant får en nål stå innan den tas bort. */
const MARGINAL = 40;

/**
 * @param {object} props
 * @param {any} props.karta MapLibre-kartan, eller `null` innan den finns.
 * @param {Marke[]} props.marken
 * @param {string | null} props.vald Nyckeln för den valda platsen.
 * @param {(marke: Marke, grupp: Marke[]) => void} props.onTryck
 * @param {boolean} props.namn Om lapparna visas.
 * @param {boolean} props.tysta Platser utan status ritas tyst, när andra på kartan har en.
 * @param {(marke: Marke) => string} props.etikett Det en skärmläsare säger om platsen.
 * @param {Map<string, import("../lib/kartbeskrivning.js").Kartvarde>} props.varden
 * @param {() => import("../lib/kartmarken.js").Ruta[]} props.upptaget Rutorna lapparna håller sig borta från, i kartans pixlar.
 * @param {string} props.fleraHar Ordet för en nål med flera platser, med `{n}` och `{namn}`.
 * @param {(skydd: { lngLat: [number, number], sida: string, bredd: number, storlek: number, namn: string }[]) => void} props.onPlacerat Var nålarna och lapparna står, och lappens namn (tomt utan lapp), så att kartans egna ortnamn viker undan.
 * @param {Record<string, string> | null} [props.duk] Kartans färger när vädrets ljus ändrar dem. Lapparna är då mörka på en mörk karta.
 * @param {unknown} props.nyckel Ändras den räknas lapparna om (en panel öppnades, kartan bytte storlek).
 */
export function KartaMarken({ karta, marken, vald, onTryck, namn, tysta, etikett, varden, upptaget, fleraHar, onPlacerat, duk = null, nyckel }) {
  const [placerade, setPlacerade] = useState(/** @type {Placering[]} */ ([]));
  const element = useRef(/** @type {Map<string, HTMLElement>} */ (new Map()));
  const matare = useRef(/** @type {HTMLSpanElement | null} */ (null));
  const bredder = useRef(/** @type {Map<string, number>} */ (new Map()));
  const sidor = useRef(/** @type {Map<string, import("../lib/kartmarken.js").Sida | null>} */ (new Map()));
  const perNyckel = useMemo(() => new Map(marken.map((m) => [m.nyckel, m])), [marken]);
  const nu = useRef({ marken, perNyckel, vald, namn, varden, upptaget, onPlacerat });
  nu.current = { marken, perNyckel, vald, namn, varden, upptaget, onPlacerat };

  /** Lappens bredd, mätt en gång per text i samma typsnitt som den ritas med. */
  const matBredd = useCallback((/** @type {string} */ text) => {
    if (!text) return 0;
    const sparad = bredder.current.get(text);
    if (sparad !== undefined) return sparad;
    const el = matare.current;
    if (!el) return 0;
    el.textContent = text;
    // jsdom mäter ingen bredd: ett rimligt mått per tecken, så att proven prövar samma väg.
    const b = el.getBoundingClientRect().width || Math.min(208, 14 + text.length * 6.4);
    el.textContent = "";
    bredder.current.set(text, b);
    return b;
  }, []);

  const flytta = useCallback(() => {
    if (!karta) return;
    for (const [n, el] of element.current) {
      const m = nu.current.perNyckel.get(n);
      if (!m) continue;
      const q = karta.project(m.lngLat);
      el.style.transform = `translate3d(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px,0)`;
    }
  }, [karta]);

  const rakna = useCallback(() => {
    if (!karta) return;
    const yta = karta.getContainer?.();
    const bredd = yta?.clientWidth ?? 0;
    const hojd = yta?.clientHeight ?? 0;
    const n = nu.current;
    const lista = [];
    // I 3D ligger en del platser bakom kameran eller långt bort vid horisonten. De ritas inte.
    const kam = (karta.getPitch?.() ?? 0) > 1 ? kameran(karta) : null;
    for (const marke of n.marken) {
      if (kam && Math.abs(djup(kam, marke.lngLat) - 2.6) > 2.5) continue;
      const q = karta.project(marke.lngLat);
      if (bredd && hojd && (q.x < -MARGINAL || q.y < -MARGINAL || q.x > bredd + MARGINAL || q.y > hojd + MARGINAL)) continue;
      lista.push({ marke, x: q.x, y: q.y, bredd: n.namn || marke.nyckel === n.vald ? matBredd(lappText(marke, n.varden)) : 0 });
    }
    const ny = glesa(lista, { bredd, hojd, upptaget: n.upptaget(), vald: n.vald, forra: sidor.current });
    sidor.current = new Map(ny.map((p) => [p.nyckel, p.sida]));
    setPlacerade((forut) => (lika(forut, ny) ? forut : ny));
  }, [karta, matBredd]);

  useEffect(() => {
    if (!karta) return undefined;
    let sist = 0;
    let vantar = /** @type {ReturnType<typeof setTimeout> | null} */ (null);
    const kor = () => {
      vantar = null;
      sist = Date.now();
      rakna();
    };
    const rorelse = () => {
      flytta();
      if (vantar === null) vantar = setTimeout(kor, Math.max(0, TAKT - (Date.now() - sist)));
    };
    const stilla = () => {
      flytta();
      rakna();
    };
    karta.on("move", rorelse);
    karta.on("moveend", stilla);
    karta.on("resize", stilla);
    rakna();
    // Typsnittet kan komma efter första räkningen, och då är lapparnas mått fel.
    let kvar = true;
    document.fonts?.ready?.then(() => {
      if (!kvar) return;
      bredder.current.clear();
      rakna();
    });
    return () => {
      kvar = false;
      if (vantar !== null) clearTimeout(vantar);
      karta.off?.("move", rorelse);
      karta.off?.("moveend", stilla);
      karta.off?.("resize", stilla);
    };
  }, [karta, flytta, rakna]);

  useEffect(() => {
    rakna();
  }, [marken, vald, namn, varden, nyckel, rakna]);

  useEffect(() => {
    if (!karta) return;
    const n = nu.current;
    n.onPlacerat(
      placerade.flatMap((p) => {
        const m = n.perNyckel.get(p.nyckel);
        return m ? [{ lngLat: m.lngLat, sida: p.sida ?? "", bredd: p.sida ? matBredd(lappText(m, n.varden)) : 0, storlek: m.storlek + (p.grupp.length > 1 ? 14 : 0), namn: p.sida ? m.namn : "" }] : [];
      }),
    );
  }, [karta, placerade, matBredd]);

  // ⛔ FÖRE MÅLNINGEN: en nål som just kommit in i sidan får sitt läge innan den syns, annars blinkar den till uppe till vänster.
  useLayoutEffect(flytta, [placerade, marken, flytta]);

  if (!karta) return null;
  const lager = (
    <div data-karta-marken="" className="pointer-events-none absolute inset-0 z-[1] overflow-hidden font-sans">
      <span ref={matare} aria-hidden="true" className={cx(LAPP, "invisible absolute top-0 left-0")} />
      {placerade.map((p) => {
        const m = perNyckel.get(p.nyckel);
        if (!m) return null;
        const grupp = p.grupp.map((n) => perNyckel.get(n)).filter((x) => x !== undefined);
        const arVald = m.nyckel === vald;
        const varde = varden.get(m.nyckel);
        return (
          <div
            key={p.nyckel}
            ref={(el) => {
              if (el) element.current.set(p.nyckel, el);
              else element.current.delete(p.nyckel);
            }}
            className={cx("absolute top-0 left-0 size-0", arVald ? "z-[2]" : "z-[1] has-[:focus-visible]:z-[3]")}
          >
            <button
              type="button"
              data-karta-marke={m.nyckel}
              data-karta-status={m.status || undefined}
              aria-pressed={arVald}
              aria-label={grupp.length > 1 ? fleraHar.replace("{n}", String(grupp.length)).replace("{namn}", () => grupp.map((g) => g.namn).filter(Boolean).slice(0, 6).join(", ")) : etikett(m)}
              onClick={() => onTryck(m, grupp)}
              style={{ width: m.storlek, height: m.storlek, marginLeft: -m.storlek / 2, marginTop: -m.storlek / 2 }}
              className="pointer-events-auto relative flex cursor-pointer items-center justify-center rounded-full before:absolute before:-inset-2 before:rounded-full before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <KartaNal marke={m} tyst={tysta && !m.status} vald={arVald} />
              {grupp.length > 1 ? (
                <span aria-hidden="true" data-karta-antal="" className="absolute -top-2 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full border border-karta-linje bg-karta-papper px-1 text-liten text-karta-text">
                  {grupp.length}
                </span>
              ) : null}
            </button>
            {p.sida ? (
              <span aria-hidden="true" data-karta-lapp={p.sida} className={cx(LAPP, "absolute")} style={duk ? { ...lappStil(p.sida, m.storlek), ...lappFarg(duk) } : lappStil(p.sida, m.storlek)}>
                {m.namn}
                {varde?.varde ? <span className={cx("ml-2.5", varde.tyst && "font-normal text-karta-lera")}>{vardeText(varde)}</span> : null}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
  // ⛔ INUTI KARTANS EGEN YTA, så att man kan dra och zooma också med fingret på en nål. Kartan lyssnar där, och ett tryck på en nål är aldrig ett tryck på kartan.
  const hem = karta.getCanvasContainer?.();
  return hem ? iKartan(lager, hem) : lager;
}

/**
 * Ritar i ett element som MapLibre äger: märkena i kartans yta, och kortet i popupen. ⛔ KARTANS ENDA PORTAL. Den är ingen dialog (`OpsModal`): innehållet måste ligga i
 * MapLibres eget element för att följa med kartan och för att synas i webbläsarens helskärm.
 * @param {import("react").ReactNode} innehall @param {Element} hem
 */
export const iKartan = (innehall, hem) => createPortal(innehall, hem);

/** Lappens utseende: kartans papper, text och linje, så att den är ljus också i mörkt läge som kartan själv. */
const LAPP = "pointer-events-none max-w-52 truncate rounded-sm border border-karta-linje bg-karta-papper px-1.5 text-meta/5 font-medium whitespace-nowrap text-karta-text shadow-sm";

/** Lapparnas färger i vädrets ljus, genom samma token. @param {Record<string, string>} d @returns {any} */
const lappFarg = (d) => ({ "--color-karta-papper": d.papper, "--color-karta-text": d.text, "--color-karta-linje": d.linje, "--color-karta-lera": d.text });

/** @param {Marke} m @param {Map<string, import("../lib/kartbeskrivning.js").Kartvarde>} varden */
function lappText(m, varden) {
  const v = varden.get(m.nyckel);
  return v?.varde ? `${m.namn}   ${vardeText(v)}` : m.namn;
}

/** Värdet bredvid namnet: "4,2 °C", och hur länge källan varit tyst när den är det. @param {import("../lib/kartbeskrivning.js").Kartvarde} v */
export function vardeText(v) {
  return [v.varde, v.tyst].filter(Boolean).join(" ");
}

/** @param {import("../lib/kartmarken.js").Sida} sida @param {number} storlek @returns {import("react").CSSProperties} */
function lappStil(sida, storlek) {
  const r = storlek / 2 + LAPP_LUFT;
  switch (sida) {
    case "hoger":
      return { left: r, top: -11 };
    case "vanster":
      return { right: r, top: -11 };
    case "under":
      return { left: 0, top: r, transform: "translateX(-50%)" };
    case "over":
      return { left: 0, bottom: r, transform: "translateX(-50%)" };
    case "hoger-upp":
      return { left: r - 5, top: -r - 9 };
    case "hoger-ned":
      return { left: r - 5, top: r - 13 };
    case "vanster-upp":
      return { right: r - 5, top: -r - 9 };
    default:
      return { right: r - 5, top: r - 13 };
  }
}

/**
 * Själva nålen: en rund yta i platsens färg med en ljus ring. Med status visar den bock, frågetecken eller kryss, annars slagets ikon. Samma nål står på kartan, i
 * platslistan och i kortet, så att en rad i listan går att känna igen på kartan.
 *
 * @param {{ marke: { farg: string, status: string, ikon?: string, storlek?: number }, tyst?: boolean, vald?: boolean, storlek?: number }} props
 */
export function KartaNal({ marke, tyst = false, vald = false, storlek = marke.storlek ?? 28 }) {
  const Ikon = KARTIKON_FOR[marke.ikon ?? "plats"] ?? KARTIKON_FOR.plats;
  const matt = Math.round(storlek * 0.54);
  return (
    <span
      aria-hidden="true"
      data-karta-nal={marke.status || (tyst ? "tyst" : "slag")}
      style={{ width: storlek, height: storlek, ...(tyst ? {} : { background: marke.farg }) }}
      className={cx(
        "flex shrink-0 items-center justify-center rounded-full border-2 shadow-md transition-transform duration-(--duration-fast) ease-standard motion-reduce:transition-none",
        tyst ? "border-karta-text bg-karta-papper text-karta-text" : "border-karta-papper text-karta-papper",
        marke.status && "[&_svg]:[stroke-width:2.75]",
        vald && "scale-125 outline-2 outline-karta-text",
      )}
    >
      {marke.status === "klar" ? <BockIkon size={matt} /> : marke.status === "stangd" ? <KryssIkon size={matt} /> : marke.status === "oppen" ? <span className={cx("font-medium", storlek < 24 ? "text-meta/none" : "text-brod/none")}>?</span> : <Ikon size={matt} strokeWidth={2} aria-hidden="true" />}
    </span>
  );
}

/** @param {Placering[]} a @param {Placering[]} b */
function lika(a, b) {
  return a.length === b.length && a.every((p, i) => p.nyckel === b[i].nyckel && p.sida === b[i].sida && p.grupp.length === b[i].grupp.length && p.grupp.every((g, j) => g === b[i].grupp[j]));
}

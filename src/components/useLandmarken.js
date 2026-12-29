import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MARKESSKYDD } from "../lib/karta.js";
import { andraLager, ANDRASLAG, ANDRA_LAGER, finnsLandmarket, landmarkesbild, landmarkesfarg, landmarkeslager, raknaLandmarket } from "../lib/kartlager.js";
import { KARTLAGER } from "../lib/kartbeskrivning.js";
import { nalFarg } from "../lib/kartmarken.js";

/**
 * Landmärkena på kartan (cllp/lifehub.app#1842, steg 2): lagren läggs till när de slås på, deras bilder ritas ur ramverkets ikoner, och räknaren säger hur många som syns.
 *
 * ⛔ BILDEN ÄR SAMMA IKON SOM I PANELEN. Lucide-ikonen ritas gömd i sidan (`Landmarkesikoner`) och kopieras till en liten rund nål. Ingen egen ikonuppsättning.
 */

const MATT = 24;
const TATHET = 2;
/** Nålen platserna att lägga till har (`andra`), ett par av slagen. */
const ANDRAIKONER = /* @__PURE__ */ [...new Set(Object.values(ANDRASLAG))];

/** @param {string} id */
export const landmarkesikon = (id) => (id.startsWith("andra-") ? id.slice(6) : KARTLAGER[id].ikon);

/**
 * @param {object} val
 * @param {any} val.karta
 * @param {string[]} val.pa Landmärkena som är på.
 * @param {boolean} val.andra Om platser ur kartan går att trycka på för att läggas till.
 * @param {Record<string, string>} val.farger Temats kartfärger.
 * @param {Record<string, string>} val.duk Kartans färger just nu, som kan vara nattens.
 * @param {string} val.sprak
 * @param {boolean} val.raknas Panelen Lager är öppen, så räkneverket går.
 * @param {string[]} val.omFinns Lager som bara visas där de finns.
 */
export function useLandmarken({ karta, pa, andra, farger, duk, sprak, raknas, omFinns }) {
  const ikoner = useRef(/** @type {HTMLDivElement | null} */ (null));
  const tillagda = useRef(/** @type {Map<string, string[]>} */ (new Map()));
  const [antal, setAntal] = useState(/** @type {Record<string, number | null>} */ ({}));
  const [finns, setFinns] = useState(/** @type {Record<string, boolean>} */ ({}));
  const nyckel = pa.join();
  const ritas = useMemo(() => [...pa, ...(andra ? ANDRAIKONER.map((s) => `andra-${s}`) : [])], [nyckel, andra]);

  useEffect(() => {
    if (!karta) return undefined;
    const lagg = () => {
      for (const id of ritas) {
        const andraIkon = id.startsWith("andra-");
        const bildid = andraIkon ? id : landmarkesbild(id);
        const bild = ritaNal(ikoner.current?.querySelector(`[data-ikon="${id}"] svg`) ?? null, andraIkon ? nalFarg(farger.lera, farger) : landmarkesfarg(id, farger), farger.papper);
        if (!bild) continue;
        if (karta.hasImage?.(bildid)) karta.updateImage(bildid, bild);
        else karta.addImage?.(bildid, bild, { pixelRatio: TATHET });
      }
      const over = karta.getLayer(MARKESSKYDD) ? MARKESSKYDD : undefined;
      const under = karta.getLayer("vag-stor") ? "vag-stor" : over;
      const mitt = karta.getLayer("ort-land") ? "ort-land" : over;
      for (const [id, lager] of tillagda.current) {
        if (pa.includes(id)) continue;
        for (const l of lager) if (karta.getLayer(l)) karta.removeLayer(l);
        tillagda.current.delete(id);
      }
      for (const id of pa) {
        if (tillagda.current.has(id)) continue;
        const nya = landmarkeslager(id, farger, sprak);
        for (const { plats, lager } of nya) karta.addLayer(lager, plats === "under" ? under : plats === "mitt" ? mitt : over);
        tillagda.current.set(id, nya.map((n) => n.lager.id));
      }
      if (andra && !karta.getLayer(ANDRA_LAGER)) karta.addLayer(andraLager(farger, sprak), over);
      else if (!andra && karta.getLayer(ANDRA_LAGER)) karta.removeLayer(ANDRA_LAGER);
    };
    lagg();
    return undefined;
  }, [karta, nyckel, andra, farger, sprak]);

  // Texten byter färg med ljuset. Nålarna har alltid sin egen färg med ljus ring.
  useEffect(() => {
    if (!karta) return;
    for (const id of pa) for (const { lager } of landmarkeslager(id, farger, sprak)) {
      if (lager.type !== "symbol" || !karta.getLayer(lager.id)) continue;
      karta.setPaintProperty(lager.id, "text-color", duk === farger ? lager.paint["text-color"] : duk.text);
      karta.setPaintProperty(lager.id, "text-halo-color", duk.papper);
    }
    if (karta.getLayer(ANDRA_LAGER)) {
      karta.setPaintProperty(ANDRA_LAGER, "text-color", duk.text);
      karta.setPaintProperty(ANDRA_LAGER, "text-halo-color", duk.papper);
    }
  }, [karta, duk, farger, nyckel, andra, sprak]);

  const rakna = useCallback(() => {
    if (!karta?.querySourceFeatures) return;
    setFinns((nu) => {
      const ny = Object.fromEntries(omFinns.map((id) => [id, nu[id] || pa.includes(id) || finnsLandmarket(karta, id)]));
      return omFinns.every((id) => nu[id] === ny[id]) ? nu : ny;
    });
    if (raknas) setAntal(Object.fromEntries(pa.map((id) => [id, raknaLandmarket(karta, id)])));
  }, [karta, nyckel, raknas, omFinns.join()]);
  useEffect(() => {
    if (!karta || (!raknas && !omFinns.length)) return undefined;
    rakna();
    karta.on("idle", rakna);
    return () => karta.off?.("idle", rakna);
  }, [karta, rakna, raknas]);

  return { ikoner, ritas, antal, finns };
}

/** Den runda nålen med ikonen i, i kartans egen bildform. @param {Element | null} svg @param {string} farg @param {string} ring */
function ritaNal(svg, farg, ring) {
  const matt = MATT * TATHET;
  const c = document.createElement("canvas");
  c.width = c.height = matt;
  // jsdom har ingen duk. Kartan ritas ändå, utan bilden.
  const g = typeof Path2D === "function" ? c.getContext("2d") : null;
  if (!g || !svg) return null;
  g.scale(TATHET, TATHET);
  const m = MATT / 2;
  g.shadowColor = "rgb(0 0 0 / 25%)";
  g.shadowBlur = 2;
  g.shadowOffsetY = 1;
  g.fillStyle = ring;
  g.beginPath();
  g.arc(m, m, m - 1.5, 0, 7);
  g.fill();
  g.shadowColor = "transparent";
  g.fillStyle = farg;
  g.beginPath();
  g.arc(m, m, m - 3, 0, 7);
  g.fill();
  const s = 12 / 24;
  g.translate(m - 6, m - 6);
  g.scale(s, s);
  g.strokeStyle = ring;
  g.lineWidth = 2.4;
  g.lineCap = g.lineJoin = "round";
  for (const del of svg.children) g.stroke(vagen(del));
  return g.getImageData(0, 0, matt, matt);
}

/** Ett element ur ikonens svg som en väg. @param {Element} el */
function vagen(el) {
  const n = (/** @type {string} */ a) => Number(el.getAttribute(a) ?? 0);
  if (el.tagName === "path") return new Path2D(el.getAttribute("d") ?? "");
  const p = new Path2D();
  if (el.tagName === "circle") p.arc(n("cx"), n("cy"), n("r"), 0, 7);
  else if (el.tagName === "ellipse") p.ellipse(n("cx"), n("cy"), n("rx"), n("ry"), 0, 0, 7);
  else if (el.tagName === "rect") p.roundRect(n("x"), n("y"), n("width"), n("height"), n("rx"));
  else if (el.tagName === "line") {
    p.moveTo(n("x1"), n("y1"));
    p.lineTo(n("x2"), n("y2"));
  } else {
    const punkter = (el.getAttribute("points") ?? "").trim().split(/[\s,]+/).map(Number);
    for (let i = 0; i + 1 < punkter.length; i += 2) p.lineTo(punkter[i], punkter[i + 1]);
    if (el.tagName === "polygon") p.closePath();
  }
  return p;
}

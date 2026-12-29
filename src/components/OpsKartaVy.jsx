import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { IKON_FOR } from "./ikonlexikon.js";
import { OpsBanner } from "./OpsBanner.jsx";
import { useHelskarm } from "./useHelskarm.js";
import { GeolocateControl, Map as Maplibrekarta, Popup, getWorkerUrl, setWorkerUrl } from "maplibre-gl";
// @ts-expect-error CSS-importen löses av appens bundler. tsc har ingen deklaration för den.
import "maplibre-gl/dist/maplibre-gl.css";
import { basPensel, berika, byggStil, granser, grundensSynlighet, kartansLager, KARTPOPUP_CSS, KARTPOPUP_KLASS, KARTPOPUP_STIL_ID, KARTVY_CSS, lagerFilter, lasKartFarger, objektPensel, OBJEKT_LAGER, ortFilter, ORTNAMN_LAGER, popupElement, MARKESSKYDD, skuggPensel, skyddData, terrangKalla, terrangSkugga, TERRANG_SKUGGA, utanUppgifter } from "../lib/karta.js";
import { beskrivningTillSamling, KARTLAGER, provaKarta, provaVarden, VADERLAGER } from "../lib/kartbeskrivning.js";
import { markenUr, nalFarg, objektUr, sokform, visas } from "../lib/kartmarken.js";
import { ORD_KARTVY } from "../lib/kartord.js";
import { forvalda } from "../lib/ord.js";
import { avstand, vaderstreck } from "../lib/kartkamera.js";
import { ANDRA_LAGER, kartnamn, lagergrupper, landmarkeAv, landmarkesnamn, slagAvKlass, sokIKartan } from "../lib/kartlager.js";
import { VADERKALLA } from "../data/kartvader.js";
import { KartaInfo, KartaKort, statusOrd } from "./KartaInfo.jsx";
import { KartaLager, Landmarkesikoner } from "./KartaLager.jsx";
import { landmarkesikon, useLandmarken } from "./useLandmarken.js";
import { iKartan, KartaMarken, vardeText } from "./KartaMarken.jsx";
import { KARTIKON_FOR, ikonNamn } from "./kartikoner.js";
import { KartKnapp, KartaPanelKnappar, KartaPaneler, useBredKarta, useKartPaneler } from "./OpsKartaPaneler.jsx";
import { useReduceradRorelse } from "./TalkPrickar.jsx";
import { cx } from "../lib/cx.js";

/** @typedef {import("../lib/kartmarken.js").Kartobjekt} Kartobjekt */
/** @typedef {import("../lib/kartmarken.js").Marke} Marke */
/** @typedef {import("./KartaInfo.jsx").Panellage} Panellage */
/** @typedef {import("./KartaInfo.jsx").Platsbesked} Platsbesked */

/**
 * Själva kartan (0.223.0, cllp/ops-framework#570). Importeras bara av `OpsKarta`, med en dynamisk import, så MapLibre och dess CSS ligger i en egen bit.
 *
 * ⛔ WORKERN. MapLibre 6 lämnar workerns adress tom (`getWorkerUrl()` är `""`, mätt). Utan `setWorkerUrl` ritas ingen karta.
 * Samma mönster som pdf.js: `new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url)`, som Vite gör till en egen fil. `check:delbarhet` mäter den.
 */
if (!getWorkerUrl()) setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

/** Så länge hålls fingret stilla på kartan innan en ny plats markeras, och så långt får det flytta sig. */
const HALL_IN = 500;
const HALL_STILLA = 10;
/** Nyckeln för platsen man just markerat på kartan (`andra`). */
const NY_PLATS = "__ny";

/*
 * ⛔ VÄDRET, RUNDTUREN OCH 3D HÄMTAS NÄR NÅGON SLÅR PÅ DEM (#1842). De flesta öppnar en karta för att se var något ligger. En del som inte gick att hämta säger det, och nästa
 * tryck försöker igen.
 */
/** @type {Record<string, Promise<any> | undefined>} */
const delar = {};
const HAMTA = {
  vader: () => import("./KartaVader.jsx"),
  rundtur: () => import("./KartaRundtur.jsx"),
  tre: () => import("../lib/kart3d.js"),
};

/** @template {keyof typeof HAMTA} D @param {D} del @param {boolean} behovs @param {() => void} vidFel @returns {Awaited<ReturnType<(typeof HAMTA)[D]>> | null} */
function useDel(del, behovs, vidFel) {
  const [modul, setModul] = useState(/** @type {any} */ (null));
  const fel = useRef(vidFel);
  fel.current = vidFel;
  useEffect(() => {
    if (!behovs || modul) return undefined;
    let kvar = true;
    (delar[del] ??= HAMTA[del]()).then(
      (m) => kvar && setModul(() => m),
      () => {
        delete delar[del];
        if (kvar) fel.current();
      },
    );
    return () => {
      kvar = false;
    };
  }, [del, behovs, modul]);
  return modul;
}

/** Vad som är på när kartan öppnas, ur beskrivningens `lager`. @param {import("../lib/karta.js").KartaSamling} samling */
function forval(samling) {
  const l = samling.mer?.lager ?? {};
  const slag = kartansLager(samling).map((x) => x.typ);
  /** @type {Record<string, boolean>} */
  const pa = {};
  for (const id of [...Object.keys(KARTLAGER), ...Object.keys(VADERLAGER)]) if (l[id] === true) pa[id] = true;
  const egna = (samling.mer?.grupper ?? []).flatMap((g) => (typeof g === "object" ? g.lager : [])).filter((x) => typeof x === "object" && l[x.id] === false).flatMap((x) => x.slag);
  return { pa, avslagna: l.platser === false ? slag : slag.filter((s) => l[s] === false || egna.includes(s)), ortnamn: l.ortnamn !== false, hus: l.hus !== false };
}
const VADRET = Object.keys(VADERLAGER);
/**
 * Kartan ur en samling, eller ur en beskrivning som prövas först (#1842). ⛔ EN BESKRIVNING SOM INTE GÅR IGENOM PRÖVNINGEN RITAS INTE, inte ens delvis: samma prövning som när den sparades.
 *
 * @param {Omit<Parameters<typeof OpsKartaVy>[0], "samling"> & { samling?: import("../lib/karta.js").KartaSamling, beskrivning?: object | string }} props
 */
export function OpsKartaInnehall({ samling, beskrivning, texter, sprak = "sv", fyll, varden, andra, onPlats, onFraga, onDela, onPanel }) {
  const last = useMemo(() => {
    if (samling) return { samling };
    const { karta, fel } = provaKarta(tolka(beskrivning));
    return karta && !fel.length ? { samling: /** @type {import("../lib/karta.js").KartaSamling} */ (beskrivningTillSamling(karta, sprak)) } : { fel };
  }, [samling, beskrivning, sprak]);
  if (!last.samling) return <div data-karta-fel="beskrivning"><OpsBanner tone="danger" title={texter.ogiltig} /></div>;
  // En tom karta går att öppna för den som får lägga till platser, eller när kartan själv säger vad den visar.
  if (!last.samling.features.length && !andra && !last.samling.vyer?.start && !last.samling.vyer?.oversikt) return <p role="status" data-karta-lage="tom" className="m-0 text-etikett text-ink-secondary">{texter.tom}</p>;
  return <OpsKartaVy samling={last.samling} texter={texter} sprak={sprak} fyll={fyll} varden={varden} andra={andra} onPlats={onPlats} onFraga={onFraga} onDela={onDela} onPanel={onPanel} />;
}

/** @param {unknown} v */
function tolka(v) {
  if (typeof v !== "string") return v;
  try {
    return JSON.parse(v);
  } catch {
    return null;
  }
}

/**
 * @param {object} props
 * @param {import("../lib/karta.js").KartaSamling} props.samling
 * @param {Record<string, string>} props.texter
 * @param {string} [props.sprak]
 * @param {boolean | "kant"} [props.fyll] Kartan fyller sin yta med panelerna framme, som i verktyget Kartor (#1842). `"kant"`: ytan går ända ut till skärmens kant, så att
 *   knapparna räknar de säkra zonerna. Utan det ligger appens egna rader runt kartan och har redan räknat dem.
 * @param {unknown} [props.varden] Mätvärden för platserna, prövade av `provaVarden`.
 * @param {boolean} [props.andra]
 * @param {(b: Platsbesked) => void} [props.onPlats]
 * @param {(text: string, var_: { utsnitt: [number, number, number, number], zoom: number }) => void} [props.onFraga] Frågan, och det kartan visar: väst, syd, öst och nord.
 * @param {() => void} [props.onDela]
 * @param {(dold: boolean) => void} [props.onPanel]
 */
export function OpsKartaVy({ samling, texter: ord, sprak = "sv", fyll = false, varden: varden_, andra = false, onPlats, onFraga, onDela, onPanel }) {
  const texter = useMemo(() => ({ ...forvalda(ORD_KARTVY, sprak), ...ord }), [sprak, ord]);
  const ruta = useRef(/** @type {HTMLDivElement | null} */ (null));
  const ram = useRef(/** @type {HTMLDivElement | null} */ (null));
  const karta = useRef(/** @type {any} */ (null));
  /** Samma karta, som tillstånd: märkena ritas när den finns. */
  const [kartan, setKartan] = useState(/** @type {any} */ (null));
  const senast = useRef({ samling, texter });
  senast.current = { samling, texter };
  const [fel, setFel] = useState(/** @type {string} */ (""));
  // Den öppna popupen: platsen i dess innehåll där vyn ritar sina knappar (en portal), och popupen själv.
  // ⛔ MIN POSITION SOM INTE GICK ATT FÅ SYNS (0.234.0, regel 5): "nekad" när personen eller telefonen sagt nej, "fel" när positionen inte kom.
  const [platsFel, setPlatsFel] = useState(/** @type {"" | "nekad" | "fel"} */ (""));
  const [popupMal, setPopupMal] = useState(/** @type {{ plats: HTMLElement, popup: any, objekt: Kartobjekt } | null} */ (null));
  const popupNu = useRef(popupMal);
  popupNu.current = popupMal;
  /*
   * ══ ⛔ HELSKÄRM (0.234.0) ═══════════════════════════════════════════════════════════════════════════════════════════════════════
   * CP 2026-11-16: "Jag kan inte få en fullscreen för kartor, det är ett måste." Samma beteende och samma ord som PDF-vyns Helskärm (0.196.0),
   * genom `useHelskarm`: webbläsarens helskärm där den finns, annars ett fast lager över hela skärmen (iPhone ger inte ett element helskärm),
   * med Stäng, säkra zoner och Escape. Kartan ritas om till den nya storleken när den går in i och ut ur läget (`resize`).
   *
   * ⛔ BARA ETT AKTIVT TRYCK STÄNGER HELSKÄRMEN (0.263.0, cllp/lifehub.app#967). CP 2026-11-25: "det ska vara lite svårare att stänga helskärmsläge, man
   * får aktivt trycka för att stänga helskärm. Annars så stängs den nästan hela tiden när man sveper runt." Mätt i WebKits källa: på iPhone och iPad stänger
   * ett svep nedåt webbläsarens helskärm, och sidan kan inte stänga av det (`useHelskarm`, `undvikSvep`). Kartan väljer därför lagret där, och lagret stängs
   * bara av Stäng uppe till vänster och av Escape på ett tangentbord. Ett tryck på kartan väljer en punkt, det stänger ingenting. Lagret täcker hela
   * skärmen: kartan ritas också under statusraden, och knapparna står innanför de säkra zonerna. CP om helskärmen: "Där blir verkligen helskärm för hela
   * kartan. Det gillar jag skarpt."
   */
  const { lage: helskarm, oppna: oppnaHelskarm, avsluta: stangHelskarm } = useHelskarm(ram, { undvikSvep: true });
  const helskarmNu = useRef(helskarm);
  helskarmNu.current = helskarm;
  /*
   * ══ ⛔ KARTGRUND, ORTNAMN OCH LAGER (0.258.0, cllp/lifehub.app#950 skiva 2 och 3) ══════════════════════════════════════════════════════
   * Valen görs i panelerna Inställningar och Lager, som bara finns i den öppnade kartan (`KartaPaneler`), och med brickorna i `KartaInfo`.
   *
   * ⛔ TERRÄNGEN ÄR FÖRVAL (#1842). CP 2026-12-29 pekade på en karta med skuggad terräng i papperston och ville ha det utseendet överallt. Höjddatan hämtas därför
   * för varje karta som ritas, också förhandsvisningen i Biblioteket, och Mapterhorn får besökarens nätadress som OpenFreeMap redan får. Karta utan skuggning är ett val.
   */
  const bred = useBredKarta();
  const paneler = useKartPaneler(bred);
  const stangTelefonpanel = useRef(paneler.setTelefonLage);
  stangTelefonpanel.current = paneler.setTelefonLage;
  const oppen = Boolean(helskarm) || Boolean(fyll);
  // Panelens läge (#1842). I `fyll` på dator börjar den uppfälld, annars syns kartan och handtaget med titeln.
  const [lage_, setLage] = useState(/** @type {Panellage} */ (fyll && bred ? "uppe" : "nere"));
  const lage = bred && lage_ === "hel" ? "uppe" : lage_;
  const dold = oppen && lage === "dold";
  /** Läget panelen hade när ett kort öppnades, så att den går tillbaka dit. */
  const foreKort = useRef(/** @type {Panellage | null} */ (null));
  const [valdNyckel, setValdNyckel] = useState(/** @type {string | null} */ (null));
  /** Platsen man markerat på kartan för att lägga till den (`andra`). */
  const [ny, setNy] = useState(/** @type {{ lngLat: [number, number], namn: string, slag: string, osm: boolean, slagord?: string } | null} */ (null));
  // (0.263.0) Min position som knappen visar: av, följer (kartan följer positionen) eller bakgrund (positionen ritas, kartan har flyttats bort från den).
  const [platsLage, setPlatsLage] = useState(/** @type {"av" | "foljer" | "bakgrund"} */ ("av"));
  const [grund, setGrund] = useState("terrang");
  const [start] = useState(() => forval(samling));
  const [ortnamn, setOrtnamn] = useState(start.ortnamn);
  const [platsnamn, setPlatsnamn] = useState(true);
  const [avslagna, setAvslagna] = useState(start.avslagna);
  /** Landmärkena och väderlagren som är på. */
  const [pa, setPa] = useState(start.pa);
  const [hus, setHus] = useState(start.hus);
  const [tre, setTre] = useState(samling.mer?.vy === "3d");
  const [tur, setTur] = useState(false);
  const [delFel, setDelFel] = useState(false);
  const [riktning, setRiktning] = useState(0);
  const [statusval, setStatusval] = useState(/** @type {string[]} */ ([]));
  const [minPosition, setMinPosition] = useState(false);
  const [terrangFel, setTerrangFel] = useState(/** @type {"" | "fel"} */ (""));
  const lager = useMemo(() => kartansLager(samling), [samling]);
  /** ⛔ Kartan har laddat klart en gång. `isStyleLoaded()` duger inte: den är falsk så länge en enda ruta hämtas, och då försvann ett lagerval eller en ändrad plats utan ett ord (#1842). */
  const klar = useRef(false);
  /** Samma sak som tillstånd, så att det som läggs till på kartan väntar på den. */
  const [redo, setRedo] = useState(false);
  const grundfilter = useRef(/** @type {Record<string, unknown>} */ ({}));
  const platsKontroll = useRef(/** @type {any} */ (null));
  const terrangReserv = useRef(false);
  const val = useRef({ grund, ortnamn, avslagna });
  val.current = { grund, ortnamn, avslagna };
  const ritad = useRef(samling);
  const treNu = useRef(false);
  treNu.current = tre && oppen;
  /** Om personen flyttat kartan själv. Då behåller den sitt läge när rutan byter storlek. */
  const rort = useRef(false);

  /*
   * ══ ⛔ OBJEKTEN PÅ KARTAN, EN GÅNG RÄKNADE (#1842) ═══════════════════════════════════════════════════════════════════════════════════════
   * Punkterna är märken i sidan (`KartaMarken`), linjer och ytor ritas av MapLibre. Listan, brickorna, märkena och kortet läser samma `objekt`, så att ingen av dem
   * kan visa något annat än de andra. En beskrivning ur Kartor och agentens GeoJSON kommer hit i samma form.
   */
  const [farger, setFarger] = useState(() => lasKartFarger().farger);
  const varden = useMemo(() => provaVarden(varden_), [varden_]);
  const perTyp = useMemo(() => new Map(lager.map((l) => [l.typ, l])), [lager]);
  const { marken, objekt } = useMemo(() => {
    const features = /** @type {any[]} */ (berika(samling, farger).features);
    const m = markenUr(features, farger).map((x) => ({ ...x, ikon: ikonNamn(perTyp.get(x.typ)?.ikon, x.typ) }));
    return { marken: m, objekt: objektUr(features, m, farger) };
  }, [samling, farger, perTyp]);
  const statusar = useMemo(() => ["klar", "oppen", "stangd"].filter((s) => marken.some((m) => m.status === s)), [marken]);
  // En status som inte längre finns på kartan filtrerar inte, annars hade kartan blivit tom utan att en bricka syns.
  const valdaStatusar = useMemo(() => statusval.filter((s) => statusar.includes(s)), [statusval, statusar]);
  const syns = useCallback((/** @type {Kartobjekt} */ o) => visas(o, avslagna, valdaStatusar), [avslagna, valdaStatusar]);
  const markerad = useMemo(() => {
    if (!ny) return null;
    const namn = ny.namn || texter.markerad;
    return /** @type {Marke} */ ({
      nr: -1,
      nyckel: NY_PLATS,
      feature: { type: "Feature", geometry: { type: "Point", coordinates: ny.lngLat }, properties: { namn, _ny: ny.slag, _osm: ny.osm, ...(ny.slagord ? { _slagord: ny.slagord } : {}), ...(ny.osm ? { kalla: "OpenStreetMap" } : {}) } },
      namn,
      lngLat: ny.lngLat,
      typ: "",
      status: "",
      farg: nalFarg(farger.accent, farger),
      ikon: ikonNamn(ny.slag, "plats"),
      storlek: 28,
    });
  }, [ny, farger, texter]);
  const synligaMarken = useMemo(() => {
    const ut = marken.filter(syns);
    return markerad ? [...ut, markerad] : ut;
  }, [marken, syns, markerad]);
  const vald = useMemo(() => {
    if (!valdNyckel) return null;
    if (valdNyckel === NY_PLATS) return markerad;
    return marken.find((m) => m.nyckel === valdNyckel) ?? objekt.find((o) => o.nyckel === valdNyckel) ?? null;
  }, [valdNyckel, marken, objekt, markerad]);
  const slagnamn = useCallback(
    (/** @type {Kartobjekt} */ o) => {
      const eget = o.feature.properties?._slagord;
      if (typeof eget === "string") return eget;
      const l = perTyp.get(o.typ);
      return l?.typ ? (l.enskild ?? l.etikett) : "";
    },
    [perTyp],
  );
  const etikett = useCallback(
    (/** @type {Marke} */ m) => {
      const v = varden.get(m.nyckel);
      return [m.namn || texter.plats, slagnamn(m), statusOrd(m.status, texter), v ? vardeText(v) : ""].filter(Boolean).join(", ");
    },
    [slagnamn, texter, varden],
  );
  const listan = useMemo(() => objekt.filter((o) => o.namn), [objekt]);

  const zooma = (/** @type {"zoomIn" | "zoomOut"} */ hur) => {
    rort.current = true;
    karta.current?.[hur]?.();
  };
  // En beskrivning utan källor säger det i kortet (`kallkrav`). En vanlig GeoJSON-fil har inget sådant fält att sakna.
  const kortfragor = { kallkrav: Boolean(samling.vyer), slagnamn, varden, sprak, andra, onPlats };

  /** Rutorna lapparna håller sig borta från: panelen, knapparna och tidsraden, i kartans pixlar. */
  const upptaget = useCallback(() => {
    const r = ram.current;
    if (!r) return [];
    const o = r.getBoundingClientRect();
    return [...r.querySelectorAll("[data-karta-undvik], .maplibregl-ctrl-attrib")].map((el) => {
      const b = el.getBoundingClientRect();
      return /** @type {[number, number, number, number]} */ ([b.left - o.left, b.top - o.top, b.right - o.left, b.bottom - o.top]);
    }).filter((b) => b[2] > b[0] && b[3] > b[1]);
  }, []);

  /** Luften runt det som ska synas: panelen, knappkolumnen och plats för lapparna. */
  const luft = useCallback(() => {
    const r = ram.current;
    const ut = { top: 40, right: 60, bottom: 36, left: 40 };
    if (!r) return ut;
    const o = r.getBoundingClientRect();
    if (oppenNu.current) {
      ut.top = 56;
      ut.right = 84;
      ut.bottom = 48;
      const info = r.querySelector("[data-karta-info]")?.getBoundingClientRect();
      const tid = r.querySelector("[data-karta-tidsrad]")?.getBoundingClientRect();
      if (info?.width) {
        if (info.width < o.width * 0.9) ut.left = info.right - o.left + 40;
        else ut.bottom = o.bottom - info.top + 40;
      }
      // ⛔ TIDSRADEN RÄKNAS PÅ SIN HÖJD: på telefon står den ovanpå arket, och den har inte flyttat med när arket just öppnats. En vald plats hamnade under den.
      if (tid?.height) ut.bottom = info?.width && info.width >= o.width * 0.9 ? ut.bottom + tid.height + 20 : Math.max(ut.bottom, o.bottom - tid.top + 24);
    }
    // MapLibre flyttar inte kartan alls när luften är större än ytan. Minst en tredjedel av den är kvar.
    for (const [a, b, matt] of /** @type {["left" | "top", "right" | "bottom", number][]} */ ([["left", "right", o.width], ["top", "bottom", o.height]])) {
      const tak = matt * 0.67;
      const summa = ut[a] + ut[b];
      if (matt && summa > tak) {
        ut[a] *= tak / summa;
        ut[b] *= tak / summa;
      }
    }
    return ut;
  }, []);
  const oppenNu = useRef(oppen);
  oppenNu.current = oppen;

  /** Visar hela kartan: vyn kartan själv angett, annars alla objekt. @param {"start" | "oversikt"} vyn @param {boolean} [mjukt] */
  const helaKartan = useCallback((/** @type {"start" | "oversikt"} */ vyn, mjukt = false) => {
    const k = karta.current;
    if (k) passa(k, senast.current.samling, vyn, luft(), mjukt, treNu.current);
  }, [luft]);

  /** Kartans egna ortnamn viker undan för märkena, och en ort som redan står på en lapp skrivs inte två gånger. Filtret sätts bara när namnen ändrats: det ritar om ortnamnen. */
  const ortNamnNu = useRef("");
  const vikUndan = useCallback((/** @type {{ lngLat: [number, number], sida: string, bredd: number, storlek: number, namn: string }[]} */ skydd) => {
    const k = karta.current;
    k?.getSource?.(MARKESSKYDD)?.setData?.(skyddData(skydd));
    const namn = [...new Set(skydd.map((s) => s.namn.toLowerCase()).filter(Boolean))].sort();
    const nyckel = namn.join("\n");
    if (!k?.getLayer?.(ORTNAMN_LAGER[0]) || nyckel === ortNamnNu.current) return;
    ortNamnNu.current = nyckel;
    for (const id of ORTNAMN_LAGER) k.setFilter(id, ortFilter(grundfilter.current[id], namn));
  }, []);

  // ── det kartan bär utöver platserna (#1842, steg 2 och 3) ──
  const mer = samling.mer;
  const plan = useMemo(() => mer?.plan ?? [], [mer]);
  const [visarPlan, setVisarPlan] = useState(plan.length > 0);
  const [planrad, setPlanrad] = useState(/** @type {string | null} */ (null));
  // Utan en egen rundtur går turen genom planens platser, i planens ordning.
  const stopp = useMemo(() => {
    if (mer?.rundtur?.length) return mer.rundtur;
    const per = new Map(marken.map((m) => [m.nyckel, m]));
    const ur = plan.flatMap((r) => {
      const m = r.plats ? per.get(r.plats) : null;
      return m ? [{ center: m.lngLat, plats: m.nyckel, namn: m.namn, text: [r.nar, r.text].filter(Boolean).join(": ") }] : [];
    });
    return ur.length > 1 ? ur : [];
  }, [mer, plan, marken]);
  const omrade = useMemo(() => granser(samling), [samling]);
  const vaderplats = useMemo(() => {
    const v = mer?.vaderplats;
    if (v) return { lngLat: /** @type {[number, number]} */ ([v.lon, v.lat]), namn: v.namn };
    if (!omrade) return null;
    const [a, b] = omrade;
    return { lngLat: /** @type {[number, number]} */ ([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), namn: "" };
  }, [mer, omrade]);
  const tackt = Boolean(vaderplats && VADERKALLA.tacker(vaderplats.lngLat));
  const vaderlager = { vind: pa.vind === true, effekter: pa.effekter === true, ljus: pa.ljus === true };
  const vaderPa = oppen && Boolean(vaderplats) && (vaderlager.vind || vaderlager.effekter || vaderlager.ljus);
  const [vaderNu, setVaderNu] = useState(/** @type {import("./KartaVader.jsx").Vaderlage | null} */ (null));
  const vaderhandtag = useRef(/** @type {{ tillKlockan: (klockan: string, ms: number) => void, tillbaka: () => void } | null} */ (null));
  const saDelFel = useCallback(() => setDelFel(true), []);
  const Vader = useDel("vader", vaderPa, saDelFel)?.KartaVader;
  const Rundtur = useDel("rundtur", tur, saDelFel)?.KartaRundtur;
  const tredje = useDel("tre", tre && oppen, saDelFel);
  useEffect(() => {
    if (!vaderPa) setVaderNu(null);
  }, [vaderPa]);

  const tidsradFinns = vaderPa && Boolean(Vader);
  /*
   * ⛔ HELA KARTAN I DEN YTA SOM ÄR KVAR (#1842). Fälls panelen ut eller göms den passas kartan in igen, så att platserna inte ligger bakom den, och så att en gömd panel ger
   * kartan hela ytan. Har man flyttat kartan själv, eller har ett kort framme, står den kvar.
   */
  const panelNu = useRef(lage);
  const tidsradNu = useRef(false);
  useEffect(() => {
    const forut = panelNu.current;
    const medTid = tidsradNu.current;
    panelNu.current = lage;
    tidsradNu.current = tidsradFinns;
    if ((forut !== lage || medTid !== tidsradFinns) && lage !== "hel" && oppenNu.current && !valdNyckel && !rort.current && karta.current) helaKartan("start", true);
  }, [lage, valdNyckel, helaKartan, tidsradFinns]);

  // ── ljuset: en palett, en målare ──
  const [ljus, setLjus] = useState(/** @type {any} */ (null));
  const duk = ljus?.ljus.farger ?? farger;
  const malat = useRef(/** @type {Map<string, string>} */ (new Map()));
  useEffect(() => {
    if (!kartan || !klar.current) return;
    // ⛔ BARA DET SOM ÄNDRATS SÄTTS: när dygnet spelas upp körs det här många gånger i sekunden.
    for (const [lager, prop, varde] of [...basPensel(duk), ...objektPensel(farger), ...(kartan.getLayer?.(TERRANG_SKUGGA) ? skuggPensel(duk) : [])]) {
      const n = `${lager} ${prop}`;
      const v = JSON.stringify(varde);
      if (malat.current.get(n) === v) continue;
      malat.current.set(n, v);
      kartan.setPaintProperty(lager, prop, varde);
    }
  }, [kartan, duk, farger, grund, redo]);

  // ── 3D ──
  const lugn = useReduceradRorelse();
  const treduk = { farger, ljus: ljus?.ljus, solvinkel: ljus?.sol, tak: mer?.tak, vagg: mer?.vagg };
  const tredukNu = useRef(treduk);
  tredukNu.current = treduk;
  const stadar = useRef(() => {});
  useEffect(() => {
    if (!tredje || !kartan || !redo || !tre || !oppen) return undefined;
    stadar.current();
    rort.current = true;
    const egen = senast.current.samling.vyer?.start;
    const ms = lugn ? 0 : 900;
    tredje.pa3d(kartan, tredukNu.current, { reserv: terrangReserv.current, fore: MARKESSKYDD, lutning: egen?.pitch, riktning: egen?.pitch ? egen.bearing : undefined, ms });
    return () => {
      stadar.current = tredje.av3d(kartan, ms);
    };
  }, [tredje, kartan, redo, tre, oppen, lugn]);
  useEffect(() => {
    if (tredje && kartan && treNu.current) tredje.mala3d(kartan, tredukNu.current);
  }, [ljus, farger]);
  useEffect(() => {
    if (tredje && kartan && treNu.current) tredje.visaHus(kartan, hus);
  }, [tredje, kartan, redo, tre, oppen, hus]);
  useEffect(() => {
    if (!kartan) return undefined;
    const vrids = () => setRiktning(Math.round(kartan.getBearing?.() ?? 0));
    kartan.on("rotate", vrids);
    return () => kartan.off?.("rotate", vrids);
  }, [kartan]);

  // ── lagren ──
  const grupper = useMemo(() => lagergrupper(mer?.grupper, lager, sprak), [mer, lager, sprak]);
  const lagerOppen = oppen && !dold && paneler.arOppen("lager");
  const landmarkenPa = useMemo(() => Object.keys(KARTLAGER).filter((id) => pa[id]), [pa]);
  const omFinns = useMemo(() => grupper.flatMap((g) => g.rader.filter((x) => x.omFinns).map((x) => x.id)), [grupper]);
  const landmarken = useLandmarken({ karta: redo ? kartan : null, pa: landmarkenPa, andra: andra && oppen, farger, duk, sprak, raknas: lagerOppen, omFinns: lagerOppen ? omFinns : [] });
  const synligaGrupper = useMemo(() => grupper.map((g) => ({ ...g, rader: g.rader.filter((x) => !x.omFinns || landmarken.finns[x.id] || pa[x.id]) })).filter((g) => g.rader.length), [grupper, landmarken.finns, pa]);
  const vaderSaknas = (/** @type {string} */ id) => !vaderplats || (!tackt && id !== "ljus");
  /** @param {import("../lib/kartlager.js").Lagerrad} rad */
  const arPa = (rad) => (rad.sort === "slag" ? rad.typer.some((t) => !avslagna.includes(t)) : pa[rad.id] === true);
  /** @param {import("../lib/kartlager.js").Lagerrad[]} rader @param {boolean} p */
  const sattLager = (rader, p) => {
    setDelFel(false);
    const typer = rader.flatMap((x) => x.typer);
    if (typer.length) setAvslagna((nu) => (p ? nu.filter((t) => !typer.includes(t)) : [...new Set([...nu, ...typer])]));
    const id = rader.filter((x) => x.sort !== "slag").map((x) => x.id);
    if (id.length) setPa((nu) => ({ ...nu, ...Object.fromEntries(id.map((x) => [x, p])) }));
  };
  /** @param {import("../lib/kartlager.js").Lagerrad} rad */
  const lagerrad = (rad) => {
    if (rad.sort === "slag") {
      const n = rad.typer.reduce((a, t) => a + (perTyp.get(t)?.antal ?? 0), 0);
      return n === 1 ? texter.enPlats : texter.antalPlatser.replace("{n}", String(n));
    }
    if (rad.sort === "vader") {
      if (vaderSaknas(rad.id)) return texter.vaderUtanforKort;
      if (!pa[rad.id] || rad.id === "ljus") return "";
      if (rad.id === "effekter") return [vaderNu?.effekt, lugn ? texter.lugnRorelse : ""].filter(Boolean).join(". ");
      return [texter.prognosFran.replace("{kalla}", VADERKALLA.namn), vaderNu?.matt].filter(Boolean).join(". ");
    }
    if (!pa[rad.id]) return "";
    const n = landmarken.antal[rad.id];
    if (n === null) return texter.synsNarmare;
    return n === undefined || n < 0 ? "" : n === 0 ? texter.ingaHar : texter.antalHar.replace("{n}", String(n));
  };
  const vaxlaVader = () => {
    setDelFel(false);
    setPa((nu) => ({ ...nu, ...Object.fromEntries(VADRET.map((id) => [id, !vaderPa && !vaderSaknas(id)])) }));
  };

  // ── kortet ──
  const lagesrader = (/** @type {Kartobjekt} */ o) => {
    if (!o.lngLat) return [];
    const ut = [];
    const v = mer?.vaderplats;
    const km = v?.namn && vaderplats ? avstand(vaderplats.lngLat, o.lngLat) : 0;
    if (v && vaderplats && km > 0.9) ut.push(texter.avstand.replace("{km}", km < 10 ? km.toFixed(1).replace(".", sprak === "en" ? "." : ",") : String(Math.round(km))).replace("{riktning}", texter.vaderstreck.split(" ")[vaderstreck(vaderplats.lngLat, o.lngLat)]).replace("{plats}", () => v.namn));
    const vinden = vaderNu?.vind(o.lngLat);
    if (vinden) ut.push(vinden);
    return ut;
  };
  const zoomaHit = (/** @type {Kartobjekt} */ o) => {
    const k = karta.current;
    if (!k || !o.lngLat) return;
    rort.current = true;
    const l = luft();
    k.easeTo({ center: o.lngLat, zoom: Math.min(18, Math.max((k.getZoom?.() ?? 0) + 2, 15)), ...(treNu.current ? { pitch: Math.max(50, k.getPitch?.() ?? 0) } : {}), offset: [(l.left - l.right) / 2, (l.top - l.bottom) / 2], duration: lugn ? 0 : 1100 });
  };
  const sokKartan = useCallback((/** @type {string} */ q) => sokIKartan(karta.current, sokform, q, sprak, new Set(objekt.map((o) => o.namn))), [objekt, sprak]);
  const visaKartnamn = (/** @type {{ namn: string, lngLat: [number, number], slag: string, slagord?: string }} */ t, flytta = true) => {
    const n = { ...t, osm: true };
    setNy(n);
    oppnaKort(/** @type {any} */ ({ nyckel: NY_PLATS }));
    if (flytta) akTill(/** @type {any} */ ({ lngLat: t.lngLat }));
  };
  const fraga = onFraga
    ? (/** @type {string} */ text) => {
        const k = karta.current;
        const b = k?.getBounds?.();
        onFraga(text, { utsnitt: b ? [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()] : [-180, -85, 180, 85], zoom: k?.getZoom?.() ?? 0 });
      }
    : undefined;

  // ── rundturen ──
  const turAktiv = tur && oppen && stopp.length > 0;
  const startaTur = () => {
    stangKort();
    stangTelefonpanel.current(null);
    setDelFel(false);
    setPlanrad(null);
    setTur(true);
  };
  const slutaTur = (/** @type {boolean} */ klart) => {
    setTur(false);
    setTurplats(null);
    karta.current?.stop?.();
    if (klart) {
      rort.current = false;
      helaKartan("oversikt", !lugn);
    }
  };
  const [turplats, setTurplats] = useState(/** @type {string | null} */ (null));

  /** Åker till ett objekt så att det står mitt i den fria ytan. @param {Kartobjekt} o */
  const akTill = (o) => {
    const k = karta.current;
    if (!k) return;
    rort.current = true;
    const l = luft();
    if (!o.lngLat) {
      const g = granser(/** @type {any} */ ({ features: [o.feature] }));
      if (g) k.fitBounds(g, { padding: l, maxZoom: 15 });
      return;
    }
    k.easeTo?.({ center: o.lngLat, zoom: Math.max(k.getZoom?.() ?? 0, 13), offset: [(l.left - l.right) / 2, (l.top - l.bottom) / 2], duration: 700 });
  };

  // Ett märke som hamnat bakom kortet flyttas fram i den fria ytan, med samma zoom. Panelen har fått sin nya höjd när effekten körs.
  useEffect(() => {
    const k = karta.current;
    const r = ram.current;
    if (!oppen || !vald?.lngLat || !k?.project || !r?.clientWidth || k.isMoving?.()) return;
    const q = k.project(vald.lngLat);
    const l = luft();
    if (q.x >= l.left - 20 && q.x <= r.clientWidth - l.right + 20 && q.y >= l.top - 10 && q.y <= r.clientHeight - l.bottom + 10) return;
    rort.current = true;
    k.easeTo?.({ center: vald.lngLat, offset: [(l.left - l.right) / 2, (l.top - l.bottom) / 2], duration: 400 });
  }, [vald?.nyckel, oppen]);

  /** Öppnar kortet för ett objekt i panelen. @param {Kartobjekt} o */
  const oppnaKort = (o) => {
    stangTelefonpanel.current(null);
    foreKort.current ??= lage;
    if (o.nyckel !== NY_PLATS) setNy(null);
    setValdNyckel(o.nyckel);
    setLage((nu) => (nu === "hel" ? nu : "uppe"));
  };
  const stangKort = () => {
    setValdNyckel(null);
    setNy(null);
    const fore = foreKort.current;
    foreKort.current = null;
    if (fore) setLage(fore);
  };
  const bytLage = (/** @type {Panellage} */ nytt) => {
    // Göms panelen med ett kort framme är kortet också stängt, så att fliken öppnar listan nästa gång.
    if (nytt === "dold") {
      setValdNyckel(null);
      setNy(null);
      foreKort.current = null;
      stangTelefonpanel.current(null);
    }
    setLage(nytt);
  };

  /** @param {Kartobjekt} o @param {any} [lngLat] Där man tryckte, för en linje. */
  const valj = (o, lngLat) => {
    const tomt = popupElement(o.feature);
    if (oppen) {
      if (tomt || o.status || o.nyckel === NY_PLATS) oppnaKort(o);
      return;
    }
    if (tomt) oppnaPopup(o, tomt, o.lngLat ?? lngLat);
  };

  /** @param {Kartobjekt} o @param {HTMLElement} innehall @param {any} lngLat */
  const oppnaPopup = (o, innehall, lngLat) => {
    popupNu.current?.popup?.remove?.();
    // ⛔ POPUPEN I APPENS TOKEN (0.234.0, `KARTPOPUP_CSS`), med en egen Stäng: en riktig knapp med namn och en träffyta på 44 px. MapLibres kryss var 20 px och nästan osynligt
    // i mörkt läge. Knappen och kortet ritas av vyn genom en portal till `plats`, så att ikonen är ramverkets (`IKON_FOR.stang`) och inte en handritad.
    const popup = new Popup({ closeButton: false, maxWidth: "16rem", className: KARTPOPUP_KLASS, ...(o.lngLat ? { offset: 18 } : {}) });
    const plats = document.createElement("div");
    plats.setAttribute("data-karta-popup-tillagg", "");
    innehall.append(plats);
    popup.on?.("close", () => setPopupMal((m) => (m?.plats === plats ? null : m)));
    setPopupMal({ plats, popup, objekt: o });
    popup.setLngLat(lngLat).setDOMContent(innehall).addTo(karta.current);
  };

  /** Ett tryck på ett märke. En nål med flera platser zoomar in till dem, tills de inte går att skilja åt. @param {Marke} m @param {Marke[]} grupp */
  const tryckMarke = (m, grupp) => {
    if (turAktiv) slutaTur(false);
    const k = karta.current;
    const g = grupp.length > 1 ? granser(/** @type {any} */ ({ features: grupp.map((x) => x.feature) })) : null;
    if (g && m.nyckel !== valdNyckel && (k?.getZoom?.() ?? 0) < 16.5 && Math.hypot(g[1][0] - g[0][0], g[1][1] - g[0][1]) > 0.0003) {
      rort.current = true;
      k.fitBounds(g, { padding: luft(), maxZoom: 17 });
      return;
    }
    valj(m);
  };

  /** Ett tryck på kartan, bredvid märkena. @param {any} e */
  const tryckKarta = (e) => {
    const k = karta.current;
    if (!k || e.originalEvent?.target?.closest?.("[data-karta-marke]") || Date.now() - hallen.current < 800) return;
    const traff = k.queryRenderedFeatures(e.point, { layers: OBJEKT_LAGER });
    const feature = OBJEKT_LAGER.map((id) => traff.find((/** @type {any} */ f) => f.layer?.id === id)).find(Boolean);
    if (feature) {
      const nr = feature.properties?._nr;
      valj((typeof nr === "number" ? objekt.find((o) => o.nr === nr) : null) ?? { nr: -1, nyckel: `tryck-${nr ?? ""}`, feature, namn: "", typ: "", status: "", farg: farger.accent, lngLat: null }, e.lngLat);
      return;
    }
    const landmarke = oppen ? landmarketVid(k, e.point, sprak) : null;
    if (landmarke) {
      visaKartnamn(landmarke, false);
      return;
    }
    const namn = andra && oppen ? ortVid(k, e.point, sprak) : null;
    if (namn) {
      setNy({ lngLat: namn.lngLat ?? [e.lngLat.lng, e.lngLat.lat], namn: namn.namn, slag: namn.slag, osm: true });
      oppnaKort(/** @type {any} */ ({ nyckel: NY_PLATS }));
      return;
    }
    // Ett tryck bredvid stänger kortet. Inget tryck på kartan stänger helskärmen.
    if (valdNyckel) stangKort();
  };

  /** Håll in eller högerklicka: en nål där man vill lägga till en plats. @param {any} e */
  const markera = (e) => {
    if (!andra || !oppen || e.originalEvent?.target?.closest?.("[data-karta-marke]")) return;
    hallen.current = Date.now();
    setNy({ lngLat: [e.lngLat.lng, e.lngLat.lat], namn: "", slag: "plats", osm: false });
    oppnaKort(/** @type {any} */ ({ nyckel: NY_PLATS }));
  };
  const hallen = useRef(0);
  const handelser = useRef({ tryckKarta, markera });
  handelser.current = { tryckKarta, markera };

  // Nypning på en styrplatta (hjul med Ctrl) och på en iPad zoomar kartan, aldrig hela sidan, också när pekaren står över panelen.
  useEffect(() => {
    const el = ram.current;
    if (!oppen || !el) return undefined;
    const sparra = (/** @type {any} */ e) => {
      if (e.type !== "wheel" || e.ctrlKey) e.preventDefault();
    };
    for (const h of ["wheel", "gesturestart"]) el.addEventListener(h, sparra, { passive: false });
    return () => {
      for (const h of ["wheel", "gesturestart"]) el.removeEventListener(h, sparra);
    };
  }, [oppen]);

  // En plats som försvann ur kartan stänger sitt kort. Den tillfälliga nålen försvinner när en plats står där.
  useEffect(() => {
    if (valdNyckel && !vald) stangKort();
  });
  useEffect(() => {
    setNy((n) => (n && marken.some((m) => Math.abs(m.lngLat[0] - n.lngLat[0]) < 1e-5 && Math.abs(m.lngLat[1] - n.lngLat[1]) < 1e-5) ? null : n));
  }, [marken]);

  const panelBesked = useRef(onPanel);
  panelBesked.current = onPanel;
  const sagtDold = useRef(false);
  useEffect(() => {
    if (dold === sagtDold.current) return;
    sagtDold.current = dold;
    panelBesked.current?.(dold);
  }, [dold]);

  /*
   * ⛔ PANELENS OCH TIDSRADENS HÖJD SOM CSS-VARIABLER (#1842). Krediten, felraden och tidsraden står ovanför panelen på telefon, hur hög den än är, i stället för att räkna med
   * ett fast handtag. Krediten får aldrig täckas (licensen).
   */
  useLayoutEffect(() => {
    const r = ram.current;
    if (!r) return undefined;
    const delar = /** @type {HTMLElement[]} */ ([...r.querySelectorAll("[data-karta-info], [data-karta-info-flik], [data-karta-tidsrad]")]);
    const mat = () => {
      const hojd = (/** @type {string} */ v) => /** @type {HTMLElement | null} */ (r.querySelector(v))?.offsetHeight ?? 0;
      r.style.setProperty("--karta-ark", `${bred ? 0 : hojd("[data-karta-info], [data-karta-info-flik]")}px`);
      r.style.setProperty("--karta-tid", `${hojd("[data-karta-tidsrad]")}px`);
    };
    mat();
    const o = new ResizeObserver(mat);
    for (const d of delar) o.observe(d);
    return () => o.disconnect();
  }, [bred, oppen, lage, vaderPa, turAktiv, Boolean(Vader), Boolean(Rundtur)]);

  /*
   * ⛔ ETT FINGER I HELSKÄRM (0.258.0, cllp/lifehub.app#950 skiva 1). Tvåfingersläget (`cooperativeGestures`) finns för att sidan ska gå att
   * rulla förbi en karta i en lista. I helskärm finns ingen sida att rulla, och där var det bara i vägen: ett finger flyttade ingenting, som
   * om kartan var trasig. Det slås av i helskärm och på igen när läget lämnas, i samma steg som kartan ritas om till sin nya storlek.
   */
  useEffect(() => {
    const k = karta.current;
    k?.resize?.();
    if (oppen) k?.cooperativeGestures?.disable?.();
    else k?.cooperativeGestures?.enable?.();
    // (0.263.0) I helskärm står punktens text i infofältet, så en popup från rutan tas bort. Ut ur helskärm börjar fältet om från översikten.
    // Popupens egen "close" tömmer `popupMal`.
    if (oppen) popupNu.current?.popup?.remove?.();
    else {
      setValdNyckel(null);
      setNy(null);
      foreKort.current = null;
      setLage("nere");
    }
    // ⛔ HELA KARTAN I DEN NYA YTAN (#1842). Den lilla rutans utsnitt i helskärm är en liten karta mitt i en stor yta. Har man flyttat kartan själv behåller den sitt läge.
    if (!rort.current && klar.current) helaKartan("start");
  }, [helskarm, oppen, helaKartan]);

  useEffect(() => {
    const el = ruta.current;
    if (!el) return undefined;
    const { farger, saknas } = lasKartFarger();
    if (saknas.length) {
      setFel("farger");
      return undefined;
    }
    setFel("");
    let kvar = true;
    /** @type {any} */
    let kartaNu;
    // ⛔ KONSTRUKTORN KASTAR SYNKRONT UTAN WEBGL (MapLibre 6.17.0, `map.ts:4242`, GPUInitializationError), före varje lyssnare, så lyssnaren
    // på "error" nedan når aldrig det felet. Utan fångsten kraschade effekten i stället för att visa kartans egen felrad (ChatGPT:s granskning av 587).
    const stil = byggStil(farger, senast.current.samling);
    grundfilter.current = Object.fromEntries(stil.layers.filter((l) => OBJEKT_LAGER.includes(l.id) || ORTNAMN_LAGER.includes(l.id)).map((l) => [l.id, /** @type {any} */ (l).filter]));
    ortNamnNu.current = "";
    try {
      kartaNu = new Maplibrekarta({
        container: el,
        style: /** @type {any} */ (stil),
        attributionControl: { compact: false },
        cooperativeGestures: !oppenNu.current,
        transformRequest: utanUppgifter,
        locale: {
          "Popup.Close": senast.current.texter.stang,
          "GeolocateControl.FindMyLocation": senast.current.texter.minPosition,
          "GeolocateControl.LocationNotAvailable": senast.current.texter.positionSaknas,
          "AttributionControl.ToggleAttribution": senast.current.texter.visaTillhorighet,
          "CooperativeGesturesHandler.WindowsHelpText": senast.current.texter.ctrl,
          "CooperativeGesturesHandler.MacHelpText": senast.current.texter.cmd,
          "CooperativeGesturesHandler.MobileHelpText": senast.current.texter.tvaFingrar,
        },
        fadeDuration: 0,
        // ⛔ PLATT TILLS NÅGON VÄLJER 3D: annars lutar ett tvåfingersdrag kartan utan hus och höjder.
        maxPitch: 0,
      });
    } catch {
      setFel("lasfel");
      return undefined;
    }
    karta.current = kartaNu;
    setKartan(kartaNu);
    // Popupens stil läggs när kartan finns, inte först vid ett tryck, så att den står i dokumentet före första popupen.
    installeraPopupStil();
    /*
     * ══ ⛔ ZOOM OCH MIN POSITION ÄR RAMVERKETS KNAPPAR (0.263.0, cllp/lifehub.app#967) ═══════════════════════════════════════════════
     * CP 2026-11-25 om MapLibres vita fyrkanter och positionens röda snedstreck: "Ser bara lite 90-tal buggigt ut." `NavigationControl` läggs inte till
     * längre: zoomen är två knappar i kartans knappkolumn (`zoomIn`, `zoomOut`). Min position ritas också av vyn, men logiken är kvar i `GeolocateControl`
     * (följ-läget, punkten och träffsäkerhetens cirkel), vars egen knapp döljs (`KARTVY_CSS`) och styrs med `trigger()`.
     *
     * ══ ⛔ MIN POSITION (0.234.0) ═══════════════════════════════════════════════════════════════════════════════════════════════════
     * CP 2026-11-16: "Kan man få sin position i en karta också?" MapLibres egen kontroll, med följ-läge och träffsäkerhetens cirkel. Positionen
     * ritas bara i kartan i den här webbläsaren: ingenting sparas och ingenting skickas. Knappen står under zoomen, och följer med i helskärm.
     * Ett nej eller en position som inte kommer blir en rad i kartan (`data-karta-plats-fel`) och en dämpad knapp med ett namn som säger varför,
     * aldrig en knapp som bara slutar svara.
     */
    const plats = new GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true, showAccuracyCircle: true, showUserLocation: true });
    plats.on("error", (/** @type {{ code?: number }} */ e) => {
      if (kvar) setPlatsFel(e?.code === 1 ? "nekad" : "fel");
    });
    plats.on("geolocate", () => {
      if (kvar) setPlatsFel("");
    });
    // (0.258.0) Min position i panelen Inställningar följer kontrollens eget läge, så att reglaget och knappen i kartan aldrig säger olika saker.
    plats.on("trackuserlocationstart", () => {
      if (!kvar) return;
      setMinPosition(true);
      setPlatsLage("foljer");
    });
    plats.on("trackuserlocationend", () => {
      if (!kvar) return;
      setMinPosition(false);
      setPlatsLage("av");
    });
    // Kartan flyttades bort från positionen: punkten ritas fortfarande, men kartan följer inte. Ett tryck på knappen följer igen.
    plats.on("userlocationlostfocus", () => {
      if (kvar) setPlatsLage("bakgrund");
    });
    platsKontroll.current = plats;
    kartaNu.addControl(plats, "top-right");
    kartaNu.on("click", (/** @type {any} */ e) => handelser.current.tryckKarta(e));
    kartaNu.on("contextmenu", (/** @type {any} */ e) => handelser.current.markera(e));
    // ⛔ HÅLL IN MED ETT FINGER (#1836): iPhone ger ingen `contextmenu`. Två fingrar, eller ett finger som flyttar sig, är att röra kartan.
    let haller = /** @type {ReturnType<typeof setTimeout> | null} */ (null);
    let fran = { x: 0, y: 0 };
    const slapp = () => {
      if (haller !== null) clearTimeout(haller);
      haller = null;
    };
    kartaNu.on("touchstart", (/** @type {any} */ e) => {
      slapp();
      if ((e.points?.length ?? 1) !== 1) return;
      fran = e.point;
      haller = setTimeout(() => handelser.current.markera(e), HALL_IN);
    });
    kartaNu.on("touchmove", (/** @type {any} */ e) => {
      if (haller !== null && ((e.points?.length ?? 1) !== 1 || Math.hypot(e.point.x - fran.x, e.point.y - fran.y) > HALL_STILLA)) slapp();
    });
    for (const h of ["touchend", "touchcancel"]) kartaNu.on(h, slapp);
    // Bara en rörelse av en hand räknas: vyns egna flyttar har inget `originalEvent`.
    for (const h of ["dragstart", "zoomstart"]) kartaNu.on(h, (/** @type {any} */ e) => {
      if (e?.originalEvent) rort.current = true;
    });
    kartaNu.on("load", () => {
      if (!kvar) return;
      klar.current = true;
      setRedo(true);
      laggData(kartaNu, senast.current.samling);
      helaKartan("start");
      tillampaVal(kartaNu, val.current, grundfilter.current, terrangReserv.current);
    });
    kartaNu.on("error", (/** @type {any} */ e) => {
      // ⛔ TERRÄNGENS KÄLLA FALLER: byt till reserven en gång, och säg till om också den faller (regel 5). Kartan i sig står kvar.
      // `sourceId` sätts av stilen på varje händelse från en källa (MapLibre 6.17.0, `tileManager.setEventedParent` med `sourceId: id`). En bricka
      // som svarar 404 ger inget fel alls (havet har ingen höjd), så det som når hit är en källa som inte svarar eller en beskrivning som inte går att läsa.
      if (kvar && e?.sourceId === "terrang") {
        if (!terrangReserv.current) {
          terrangReserv.current = true;
          bytTerrangKalla(kartaNu);
          malat.current.clear();
        } else setTerrangFel("fel");
        return;
      }
      // En bricka som faller är inte kartan som faller: underlaget fylls i när nästa kommer. Bara att ytan inte går att rita alls (WebGL) byter ut vyn.
      const meddelande = String(e?.error?.message || "");
      if (kvar && /webgl|initialize/i.test(meddelande)) setFel("lasfel");
    });
    // ⛔ YTAN MÄTS, OCH EN YTA UTAN MÅTT ÄR ETT FEL SOM SYNS (cllp/lifehub.app#765, CP 2026-11-14: kartan var en svart ruta, utan ett enda fel i konsolen).
    // Rutan har höjd, men ytan MapLibre ritar i hade 0 px. MapLibre ritar då ingenting och säger ingenting. Är rutan hög och ytan platt är det ett
    // layoutfel och inte ett nätfel, så det får sin egen rad (`ytfel`) och inte "kontrollera nätet".
    const matYtan = () => {
      const yttre = ram.current;
      if (!kvar || !yttre || yttre.clientHeight === 0 || yttre.clientWidth === 0) return;
      if (el.clientHeight === 0 || el.clientWidth === 0) setFel((f) => f || "ytfel");
    };
    const observator = new ResizeObserver(() => {
      kartaNu.resize();
      matYtan();
      if (!rort.current && klar.current) helaKartan("start");
    });
    observator.observe(el);
    matYtan();
    return () => {
      kvar = false;
      klar.current = false;
      setRedo(false);
      malat.current.clear();
      observator.disconnect();
      slapp();
      setKartan(null);
      kartaNu.remove();
      if (karta.current === kartaNu) karta.current = null;
    };
  }, []);

  useEffect(() => {
    const kartaNu = karta.current;
    if (!kartaNu || !klar.current) return;
    laggData(kartaNu, samling);
    // ⛔ EN ÄNDRAD KARTA BEHÅLLER SITT LÄGE (#1836): har den kvar en plats den hade är det samma karta, och den som lagt till en plats ska inte tappa bort sig.
    const forut = ritad.current;
    ritad.current = samling;
    if (forut !== samling && !sammaKarta(forut, samling)) {
      rort.current = false;
      const f = forval(samling);
      setPa(f.pa);
      setAvslagna(f.avslagna);
      setOrtnamn(f.ortnamn);
      setHus(f.hus);
      setTre(samling.mer?.vy === "3d");
      setVisarPlan(Boolean(samling.mer?.plan?.length));
      setPlanrad(null);
      setTur(false);
      helaKartan("start");
    }
  }, [samling, helaKartan]);

  useEffect(() => {
    const kartaNu = karta.current;
    if (!kartaNu || !klar.current) return;
    tillampaVal(kartaNu, { grund, ortnamn, avslagna }, grundfilter.current, terrangReserv.current);
  }, [grund, ortnamn, avslagna]);

  useEffect(() => {
    const rot = document.documentElement;
    const medier = window.matchMedia?.("(prefers-color-scheme: dark)");
    const uppdatera = () => {
      const kartaNu = karta.current;
      if (!kartaNu) return;
      const { farger, saknas } = lasKartFarger();
      if (saknas.length) return;
      // Effekten ovan målar om kartan när färgerna ändrats, med vädrets ljus när det är på.
      setFarger(farger);
      laggData(kartaNu, senast.current.samling);
    };
    const observator = new MutationObserver(uppdatera);
    observator.observe(rot, { attributes: true, attributeFilter: ["data-theme"] });
    medier?.addEventListener?.("change", uppdatera);
    return () => {
      observator.disconnect();
      medier?.removeEventListener?.("change", uppdatera);
    };
  }, []);

  if (fel === "farger") return <p role="alert" data-karta-fel="farger" className="m-0 text-etikett text-danger">{texter.farger}</p>;
  // ⛔ RUTAN HAR EN EGEN HÖJD (0.228.0, cllp/lifehub.app#765, CP 2026-11-14: "Jag kan inte se att jag får upp en karta."). Från 0.223.0 bar den bara klassnamnet `ops-karta`, som ingen CSS
  // någonstans definierade, och den inre ytan är `absolute inset-0`. Rutan blev 0 px hög, och MapLibre ritade i en yta som inte syntes. jsdom mäter ingen CSS, så inget prov såg det:
  // `check-skalyta` mäter höjden (avsnittet om kartan i Bibliotekets detalj). Storleken följer Bibliotekets andra förhandsvisningar: full bredd, `rounded-lg`, `bg-sunken`,
  // och samma tak som textrutan och videon (`max-h-96`, 384 px) från 768 px (`md:h-96`), lägre på telefon (`h-72`, 288 px) så att Ladda ned syns under. `relative` ger den inre ytan och felraden något att stå i.
  // ⛔ DEN INRE YTAN ÄR `h-full w-full`, ALDRIG `absolute inset-0` (0.229.1, cllp/lifehub.app#765, CP 2026-11-14: "helt mörk"). MapLibre sätter klassen `maplibregl-map` på ytan,
  // och `maplibre-gl.css` ger den `position: relative`. Den regeln ligger utanför alla lager och vinner därför över Tailwinds `absolute` (som ligger i `@layer utilities`),
  // var den än står i filen. `inset-0` utan `absolute` ger ingen höjd: ytan blev 0 px i en ruta på 384, och MapLibre ritade ingenting. Höjden ärvs nu av rutans
  // egen höjd, som MapLibres CSS inte rör. `check-skalyta` bäddar in `maplibre-gl.css` som appen gör och mäter ytan mot rutan.
  const HelskarmIkon = IKON_FOR.helskarm;
  const StangIkon = IKON_FOR.stang;
  const ZoomaInIkon = IKON_FOR.zoomaIn;
  const ZoomaUtIkon = IKON_FOR.zoomaUt;
  const PositionIkon = IKON_FOR.minPosition;
  const HelaIkon = KARTIKON_FOR.helaKartan;
  const VisaIkon = KARTIKON_FOR.visaPaneler;
  // ⛔ KNAPPARNA STÅR INNANFÖR DE SÄKRA ZONERNA I HELSKÄRM. Kartan själv fyller hela skärmen, också under statusraden (0.263.0).
  const kant = helskarm ? { top: "calc(var(--safe-top, 0px) + 0.75rem)" } : undefined;
  const platsFinns = typeof navigator !== "undefined" && "geolocation" in navigator;
  const platsNamn = !platsFinns ? texter.positionSaknas : platsFel === "nekad" ? texter.platsNekad : platsFel === "fel" ? texter.platsFel : texter.minPosition;
  const VaderIkon = KARTIKON_FOR.sol;
  /** Telefon med panelen uppe: kort knapprad. */
  const kort_ = oppen && !bred && (lage === "uppe" || lage === "hel");
  const huvud = samling.karta;
  const alla = lager.map((l) => l.typ);
  const valdaLager = avslagna.length ? alla.filter((t) => !avslagna.includes(t)) : [];
  return (
    <div
      ref={ram}
      className={cx(
        "w-full min-w-0 overflow-hidden bg-sunken",
        // ⛔ RESERVLAGRET (`fonster`) täcker hela skärmen UTAN egen marginal (0.263.0): kartan ritas ända ut, och knapparna räknar de säkra zonerna själva.
        // Till 0.262.0 hade lagret de säkra zonerna som utfyllnad, och då stod en mörk rand över och under kartan. I webbläsarens helskärm sätter webbläsaren storleken.
        // ⛔ `fixed` ELLER `relative`, ALDRIG BÅDA (0.263.0, mätt i montaget för #967). Till 0.262.0 bar lagret båda klasserna, och i Tailwinds ordning kommer
        // `relative` efter `fixed`: lagret blev aldrig fast, utan låg kvar i sidans kolumn med sidan synlig runt sig. Ingen såg det, eftersom Chromium (och vakten)
        // fick webbläsarens helskärm och CP:s iPhone också. Nu när iPhone får lagret mäter `check-skalyta` det (avsnitt 52e).
        // ⛔ OCKSÅ I WEBBLÄSARENS HELSKÄRM ÄR KARTAN ETT EGET FAST LAGER (0.263.1, CP 2026-11-25: "kommer upp fullskärm men inom samma ram"). Läget
        // sätts innan webbläsaren svarat, och med bara `relative` låg kartan kvar i sin ram medan begäran väntade, eller för alltid om den aldrig blev av.
        // PDF-vyn har alltid haft sitt eget lager. När webbläsarens helskärm tar över sätter den samma mått, så lagret kostar ingenting där.
        helskarm ? "fixed inset-0 z-[1000] h-dvh" : fyll ? "relative h-full min-h-72" : "relative h-72 rounded-lg md:h-96",
      )}
      style={!helskarm && fyll === true ? INGEN_KANT : undefined}
      role="region"
      aria-label={texter.rubrik}
      data-karta=""
      data-karta-helskarm={helskarm || undefined}
      data-karta-oppen={oppen ? "ja" : undefined}
      data-karta-paneler-dolda={dold ? "ja" : undefined}
      data-karta-bred={bred ? "ja" : "nej"}
      data-karta-fel={fel || undefined}
    >
      <div ref={ruta} className="h-full w-full" data-karta-yta="" />
      <Landmarkesikoner hem={landmarken.ikoner} ids={landmarken.ritas} />
      <KartaMarken
        karta={kartan}
        marken={synligaMarken}
        vald={popupMal?.objekt.nyckel ?? valdNyckel ?? turplats ?? (visarPlan && planrad !== null ? (plan[Number(planrad)]?.plats ?? null) : null)}
        duk={ljus ? duk : null}
        onTryck={tryckMarke}
        namn={platsnamn}
        tysta={statusar.length > 0}
        etikett={etikett}
        varden={varden}
        upptaget={upptaget}
        fleraHar={texter.fleraHar}
        onPlacerat={vikUndan}
        nyckel={`${helskarm}${lage}${bred}${vaderPa}${turAktiv}${Boolean(Vader)}`}
      />
      {/* ⛔ KNAPPEN STÅR UPPE TILL VÄNSTER: zoomen och Min position står uppe till höger. I helskärm är den Stäng, den enda vägen ut med ett tryck. Fyller kartan redan
          sin yta (`fyll`) står panelen där, och Helskärm är en av knapparna i kolumnen. */}
      {helskarm || !fyll ? (
        <div className={cx("absolute z-40", helskarm ? "" : "top-2 left-2")} style={helskarm ? { ...kant, left: "calc(var(--safe-left, 0px) + 0.75rem)" } : undefined}>
          <KartKnapp namn={helskarm ? texter.avslutaHelskarm : texter.helskarm} data={{ "data-karta-helskarm-knapp": helskarm ? "stang" : "oppna" }} onClick={() => (helskarm ? stangHelskarm() : oppnaHelskarm())}>
            {helskarm ? <StangIkon size={20} aria-hidden="true" /> : <HelskarmIkon size={20} aria-hidden="true" />}
          </KartKnapp>
        </div>
      ) : null}
      {/* (0.263.0) Knappkolumnen uppe till höger: zoom, Hela kartan, Min position och, i den öppnade kartan, Lager, Inställningar och Dölj panelerna (#1842).
          ⛔ PÅ TELEFON MED LISTAN UPPE bara de fyra som hör till det man ser (Hela kartan, Väder, Lager, Dölj), i EN kolumn, så att de inte täcker märkena. Zoomen
          finns i fingrarna och resten när listan är nere. ⛔ RYMS DEN INTE på en liggande telefon blir den två kolumner. Inget ligger under panelen eller tidsraden. */}
      {turAktiv || (kort_ && lage === "hel") ? null : (
      <div
        data-karta-kontroller={kort_ ? "kort" : "hel"}
        className={cx("pointer-events-none absolute z-10 flex flex-col flex-wrap-reverse content-start items-end gap-2", oppen ? "" : "top-2 right-2")}
        style={
          oppen
            ? {
                top: "calc(var(--safe-top, 0px) + 0.75rem)",
                right: "calc(var(--safe-right, 0px) + 0.75rem)",
                maxHeight: "max(13rem, calc(100% - var(--safe-top, 0px) - var(--karta-ark, 0px) - var(--karta-tid, 0px) - 3rem))",
              }
            : undefined
        }
      >
        {kort_ ? null : (
        <div className="pointer-events-auto flex flex-col overflow-hidden rounded-full border border-line bg-raised shadow-md" data-karta-zoom="" data-karta-undvik="">
          <button type="button" aria-label={texter.zoomaIn} title={texter.zoomaIn} data-karta-zoom-in="" onClick={() => zooma("zoomIn")} className={ZOOMKNAPP}>
            <ZoomaInIkon size={20} aria-hidden="true" />
          </button>
          <span aria-hidden="true" className="mx-2 h-px bg-line" />
          <button type="button" aria-label={texter.zoomaUt} title={texter.zoomaUt} data-karta-zoom-ut="" onClick={() => zooma("zoomOut")} className={ZOOMKNAPP}>
            <ZoomaUtIkon size={20} aria-hidden="true" />
          </button>
        </div>
        )}
        {riktning && !kort_ ? (
          <KartKnapp namn={texter.aterstall} data={{ "data-karta-norr": "" }} onClick={() => karta.current?.easeTo?.({ bearing: 0, duration: lugn ? 0 : 500 })}>
            <span aria-hidden="true" className="flex flex-col items-center text-etikett/4 font-medium" style={{ transform: `rotate(${-riktning}deg)` }}>
              <span className="h-1.5 w-2 bg-accent [clip-path:polygon(50%_0,100%_100%,0_100%)]" />
              {texter.norrKort}
            </span>
          </KartKnapp>
        ) : null}
        <KartKnapp
          namn={texter.helaKartan}
          data={{ "data-karta-hela": "" }}
          onClick={() => {
            rort.current = false;
            helaKartan("oversikt", true);
          }}
        >
          <HelaIkon size={20} aria-hidden="true" />
        </KartKnapp>
        {kort_ ? null : (
        <KartKnapp
          namn={platsNamn}
          data={{ "data-karta-plats-knapp": !platsFinns ? "saknas" : platsFel ? "fel" : platsLage }}
          tryckt={platsLage !== "av"}
          ton={!platsFinns || platsFel ? "dampad" : platsLage === "foljer" ? "vald" : platsLage === "bakgrund" ? "accent" : undefined}
          saknas={!platsFinns}
          onClick={() => {
            if (platsFinns) platsKontroll.current?.trigger?.();
          }}
        >
          <PositionIkon size={20} aria-hidden="true" />
        </KartKnapp>
        )}
        {oppen && !kort_ ? (
          <KartKnapp
            namn={tre ? texter.visa2d : texter.visa3d}
            data={{ "data-karta-3d": tre ? "pa" : "av" }}
            tryckt={tre}
            ton={tre ? "vald" : undefined}
            onClick={() => {
              setDelFel(false);
              setTre(!tre);
            }}
          >
            <span aria-hidden="true" className="text-etikett font-medium">{tre ? texter.kort2d : texter.kort3d}</span>
          </KartKnapp>
        ) : null}
        {oppen && vaderplats ? (
          <KartKnapp namn={vaderPa ? texter.doljVader : texter.visaVader} data={{ "data-karta-vader-knapp": vaderPa ? "pa" : "av" }} tryckt={vaderPa} ton={vaderPa ? "vald" : undefined} onClick={vaxlaVader}>
            <VaderIkon size={20} aria-hidden="true" />
          </KartKnapp>
        ) : null}
        {oppen && !helskarm && !kort_ ? (
          <KartKnapp namn={texter.helskarm} data={{ "data-karta-helskarm-knapp": "oppna" }} onClick={oppnaHelskarm}>
            <HelskarmIkon size={20} aria-hidden="true" />
          </KartKnapp>
        ) : null}
        {oppen ? (
          <>
            <KartaPanelKnappar paneler={paneler} texter={texter} dolda={dold} bara={kort_ ? "lager" : undefined} onTaFram={() => bytLage("nere")} />
            {/* På dator har panelen sin egen Dölj i rubriken, så knappen här behövs bara när den är dold. */}
            {bred && !dold ? null : (
              <KartKnapp namn={dold ? texter.visaPaneler : texter.doljPaneler} data={{ "data-karta-dolj-paneler": "" }} tryckt={dold} ton={dold ? "vald" : undefined} onClick={() => bytLage(dold ? (bred ? "uppe" : "nere") : "dold")}>
                <VisaIkon size={20} aria-hidden="true" />
              </KartKnapp>
            )}
          </>
        ) : null}
      </div>
      )}
      {popupMal
        ? iKartan(
            <>
            <button
              type="button"
              aria-label={texter.stang}
              data-karta-popup-stang=""
              onClick={() => popupMal.popup.remove()}
              className="absolute top-0 right-0 flex size-11 cursor-pointer items-center justify-center rounded-base text-ink-secondary hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
            >
              <StangIkon size={18} aria-hidden="true" />
            </button>
            <KartaKort plats={popupMal.objekt} utanText texter={texter} {...kortfragor} andra={false} />
            </>,
            popupMal.plats,
          )
        : null}
      {oppen ? (
        <>
          {turAktiv ? null : (
          <KartaInfo
            titel={huvud?.titel || texter.rubrik}
            beskrivning={huvud?.beskrivning ?? ""}
            lager={lager}
            objekt={listan}
            syns={syns}
            statusar={statusar}
            valdaStatusar={valdaStatusar}
            valdaLager={valdaLager}
            onStatus={(st) => setStatusval((nu) => (nu.includes(st) ? nu.filter((x) => x !== st) : [...nu, st]))}
            onLager={(typ) => {
              const nya = valdaLager.includes(typ) ? valdaLager.filter((t) => t !== typ) : [...valdaLager, typ];
              setAvslagna(nya.length && nya.length < alla.length ? alla.filter((t) => !nya.includes(t)) : []);
            }}
            onVisaAlla={() => {
              setAvslagna([]);
              setStatusval([]);
            }}
            vald={vald}
            onValj={(o) => {
              oppnaKort(o);
              akTill(o);
            }}
            plan={plan}
            planrad={planrad}
            onPlanrad={(rad, nr) => {
              const o = objekt.find((x) => x.nyckel === rad.plats);
              if (!o) return;
              // Raden visar alltid sin plats, också när ett filter gömt den.
              setStatusval([]);
              setAvslagna((nu) => nu.filter((t) => t !== o.typ));
              setPlanrad(String(nr));
              akTill(o);
            }}
            visarPlan={visarPlan}
            onVisarPlan={setVisarPlan}
            onRundtur={stopp.length > 1 ? startaTur : undefined}
            sokKartan={sokKartan}
            onKartnamn={visaKartnamn}
            lagesrader={lagesrader}
            onZooma={zoomaHit}
            onOversikt={stangKort}
            lage={lage}
            onLage={bytLage}
            bred={bred}
            helskarm={Boolean(helskarm)}
            {...kortfragor}
            onFraga={fraga}
            onDela={onDela}
            texter={texter}
          />
          )}
          {dold || turAktiv ? null : (
          <KartaPaneler
            paneler={paneler}
            lager={
              <KartaLager
                grupper={synligaGrupper}
                arPa={arPa}
                onSatt={sattLager}
                under={lagerrad}
                saknas={(rad) => rad.sort === "vader" && vaderSaknas(rad.id)}
                skala={vaderNu?.skala ?? []}
                nal={(typ) => marken.find((m) => m.typ === typ) ?? null}
                texter={texter}
              />
            }
            hus={tre ? hus : null}
            onHus={setHus}
            grund={grund}
            onGrund={(g) => {
              setTerrangFel("");
              setGrund(g);
            }}
            ortnamn={ortnamn}
            onOrtnamn={setOrtnamn}
            platsnamn={platsnamn}
            onPlatsnamn={setPlatsnamn}
            minPosition={minPosition}
            onMinPosition={(pa) => {
              if (pa !== minPosition) platsKontroll.current?.trigger?.();
            }}
            terrangFel={terrangFel}
            bred={bred}
            texter={texter}
          />
          )}
          {vaderPa || turAktiv ? (
            <div
              data-karta-tidsrad=""
              className="pointer-events-none absolute z-10"
              style={{
                left: `calc(var(--safe-left, 0px) + ${bred ? 23.5 : 0.75}rem)`,
                right: `calc(var(--safe-right, 0px) + ${bred ? 4.25 : 0.75}rem)`,
                bottom: `calc(var(--safe-bottom, 0px) * ${bred ? 1 : 0} + var(--karta-ark, 0px) + 1.75rem)`,
              }}
            >
              {vaderPa && Vader && redo && kartan && vaderplats && omrade ? (
                <Vader karta={kartan} plats={vaderplats} granser={omrade} pa={vaderlager} farger={farger} onLjus={setLjus} onLage={setVaderNu} handtag={vaderhandtag} tidszon={mer?.tidszon} sprak={sprak} bred={bred} gomd={turAktiv || (kort_ && lage === "hel")} texter={texter} />
              ) : null}
              {turAktiv && Rundtur && redo && kartan ? <Rundtur karta={kartan} stopp={stopp} luft={luft} tre={tre} vader={vaderhandtag} onStopp={(/** @type {any} */ st) => setTurplats(st.plats ?? null)} onSlut={slutaTur} texter={texter} /> : null}
            </div>
          ) : null}
        </>
      ) : null}
      {platsFel || delFel ? (
        <p
          role="status"
          data-karta-plats-fel={platsFel || undefined}
          data-karta-del-fel={delFel || undefined}
          className={cx("absolute z-10 m-0 rounded-base border border-line bg-raised px-3 py-2 text-etikett text-ink shadow-md", oppen ? "" : "inset-x-2 bottom-2")}
          style={
            oppen
              ? {
                  // Bredvid panelen: på telefon ovanför den, på dator till höger om den, och alltid ovanför krediten och tidsraden.
                  left: bred ? "calc(var(--safe-left, 0px) + 23.5rem)" : "calc(var(--safe-left, 0px) + 0.75rem)",
                  right: `calc(var(--safe-right, 0px) + ${bred ? 4.25 : 0.75}rem)`,
                  bottom: `calc(${bred ? "var(--safe-bottom, 0px) + " : ""}var(--karta-ark, 0px) + var(--karta-tid, 0px) + 2.25rem)`,
                }
              : undefined
          }
        >
          {platsFel === "nekad" ? texter.platsNekad : platsFel ? texter.platsFel : texter.delFel}
        </p>
      ) : null}
      {fel === "lasfel" || fel === "ytfel" ? <p role="alert" className="absolute inset-x-0 bottom-0 m-0 bg-karta-papper px-3 py-2 text-etikett text-karta-text">{texter[fel]}</p> : null}
    </div>
  );
}

/** Appens rader runt kartan har redan räknat de säkra zonerna. */
const INGEN_KANT = /** @type {import("react").CSSProperties} */ ({ "--safe-top": "0px", "--safe-right": "0px", "--safe-bottom": "0px", "--safe-left": "0px" });

/** Zoomens två knappar i sin gemensamma pill (0.263.0): samma storlek och tryckyta som kartans andra knappar (`KARTKNAPP`), utan egen ram. */
const ZOOMKNAPP = "flex size-11 cursor-pointer items-center justify-center text-ink hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";

/** Popupens och kartvyns stil i dokumentet, en gång (`KARTPOPUP_CSS`, `KARTVY_CSS`). */
function installeraPopupStil() {
  if (typeof document === "undefined" || document.getElementById(KARTPOPUP_STIL_ID)) return;
  const stil = document.createElement("style");
  stil.id = KARTPOPUP_STIL_ID;
  stil.textContent = `${KARTPOPUP_CSS}\n${KARTVY_CSS}`;
  document.head.appendChild(stil);
}

/** Objektets ordning som egenskap, så att ett tryck på en linje hittar tillbaka till sitt objekt. @param {{ type: string, features: any[] }} data */
function numrera(data) {
  return { ...data, features: data.features.map((f, i) => ({ ...f, properties: { ...f.properties, _nr: i } })) };
}

/**
 * @param {any} kartaNu
 * @param {import("../lib/karta.js").KartaSamling} samling
 */
function laggData(kartaNu, samling) {
  const { farger, saknas } = lasKartFarger();
  if (saknas.length) return;
  const kalla = kartaNu.getSource("objekt");
  if (kalla && "setData" in kalla) kalla.setData(numrera(berika(samling, farger)));
}

/**
 * Visar hela kartan i den fria ytan (#1842). En beskrivning kan ha en egen vy: `start` när den öppnas, `oversikt` för knappen Hela kartan.
 *
 * @param {any} kartaNu
 * @param {import("../lib/karta.js").KartaSamling} samling
 * @param {"start" | "oversikt"} vyn
 * @param {{ top: number, right: number, bottom: number, left: number }} luft
 * @param {boolean} mjukt
 * @param {boolean} tre Kartan är i 3D och behåller sin lutning.
 */
function passa(kartaNu, samling, vyn, luft, mjukt, tre) {
  const egen = samling.vyer?.[vyn];
  const till = (/** @type {any} */ v) => (mjukt && kartaNu.easeTo ? kartaNu.easeTo({ ...v, duration: 700 }) : kartaNu.jumpTo(v));
  if (egen?.center) {
    till({ center: egen.center, zoom: egen.zoom ?? 13, bearing: egen.bearing ?? 0, ...(tre ? { pitch: egen.pitch ?? 58 } : {}) });
    return;
  }
  const ruta = granser(samling);
  if (!ruta) return;
  const [a, b] = ruta;
  if (a[0] === b[0] && a[1] === b[1]) {
    till({ center: a, zoom: 13 });
    return;
  }
  kartaNu.fitBounds(ruta, { padding: luft, maxZoom: 15, animate: mjukt });
}

/** Om två samlingar är samma karta före och efter en ändring: de delar minst ett id ur filen. @param {any} a @param {any} b */
function sammaKarta(a, b) {
  const id = new Set(a.features.map((/** @type {any} */ f) => f.properties?.id).filter(Boolean));
  return b.features.some((/** @type {any} */ f) => id.has(f.properties?.id));
}

/**
 * Landmärket under fingret, eller en plats att lägga till för den som får ändra kartan.
 * @param {any} kartaNu @param {{ x: number, y: number }} punkt @param {string} sprak
 */
function landmarketVid(kartaNu, punkt, sprak) {
  const lager = [...Object.keys(KARTLAGER).flatMap((id) => [`landmarke-${id}-punkt`, `landmarke-${id}-yta`]), ANDRA_LAGER].filter((id) => kartaNu.getLayer(id));
  if (!lager.length) return null;
  const alla = kartaNu.queryRenderedFeatures([[punkt.x - 8, punkt.y - 8], [punkt.x + 8, punkt.y + 8]], { layers: lager });
  // En punkt går före ytan den ligger på.
  const traff = alla.find((/** @type {any} */ f) => f.geometry?.type === "Point") ?? alla[0];
  if (!traff) return null;
  const id = landmarkeAv(traff.layer.id);
  const slagord = id ? landmarkesnamn(id, sprak)[0] : "";
  const c = traff.geometry?.type === "Point" ? traff.geometry.coordinates : null;
  const mitt = c ?? Object.values(kartaNu.unproject([punkt.x, punkt.y])).slice(0, 2);
  return { namn: kartnamn(traff.properties, sprak) || slagord, slag: id ? landmarkesikon(id) : slagAvKlass(traff.properties?.class), lngLat: /** @type {[number, number]} */ ([mitt[0], mitt[1]]), ...(slagord ? { slagord } : {}) };
}

/**
 * Kartans eget namn under fingret: en ort, en ö eller ett vatten (#1836).
 * @param {any} kartaNu @param {{ x: number, y: number }} punkt @param {string} sprak
 */
function ortVid(kartaNu, punkt, sprak) {
  const lager = [...ORTNAMN_LAGER, "vatten-namn"].filter((id) => !kartaNu.getLayer || kartaNu.getLayer(id));
  const traff = kartaNu.queryRenderedFeatures([[punkt.x - 6, punkt.y - 6], [punkt.x + 6, punkt.y + 6]], { layers: lager })[0];
  const p = traff?.properties;
  const namn = kartnamn(p, sprak);
  if (!namn) return null;
  const c = traff.geometry?.type === "Point" ? traff.geometry.coordinates : null;
  return { namn, slag: slagAvKlass(p.class), lngLat: /** @type {[number, number] | null} */ (c ? [c[0], c[1]] : null) };
}

/**
 * Kartgrunden, ortnamnen och lagren på kartan (0.258.0). Terrängens skuggning och källa läggs till första gången Terräng väljs, aldrig förr: en källa
 * i stilen hade hämtat sin beskrivning vid varje karta (Fables punkt om vem som får adressen).
 *
 * @param {any} kartaNu
 * @param {{ grund: string, ortnamn: boolean, avslagna: string[] }} val
 * @param {Record<string, unknown>} grundfilter
 * @param {boolean} reserv
 */
function tillampaVal(kartaNu, val, grundfilter, reserv) {
  if (val.grund === "terrang" && !kartaNu.getLayer?.(TERRANG_SKUGGA)) laggTillTerrang(kartaNu, reserv);
  if (kartaNu.getLayer?.(TERRANG_SKUGGA)) kartaNu.setLayoutProperty(TERRANG_SKUGGA, "visibility", val.grund === "terrang" ? "visible" : "none");
  for (const [id, synlig] of grundensSynlighet(val.grund, val.ortnamn)) {
    if (!kartaNu.getLayer || kartaNu.getLayer(id)) kartaNu.setLayoutProperty(id, "visibility", synlig);
  }
  for (const id of OBJEKT_LAGER) if (!kartaNu.getLayer || kartaNu.getLayer(id)) kartaNu.setFilter(id, lagerFilter(grundfilter[id], val.avslagna));
}

/** @param {any} kartaNu @param {boolean} reserv */
function laggTillTerrang(kartaNu, reserv) {
  const { farger, saknas } = lasKartFarger();
  if (saknas.length) return;
  if (!kartaNu.getSource("terrang")) kartaNu.addSource("terrang", terrangKalla(reserv));
  kartaNu.addLayer(terrangSkugga(farger), "vatten");
}

/** Mapterhorn föll: samma lager, med AWS Terrain Tiles som källa. @param {any} kartaNu */
function bytTerrangKalla(kartaNu) {
  const synlig = kartaNu.getLayoutProperty?.(TERRANG_SKUGGA, "visibility");
  if (kartaNu.getLayer?.(TERRANG_SKUGGA)) kartaNu.removeLayer(TERRANG_SKUGGA);
  if (kartaNu.getSource("terrang")) kartaNu.removeSource("terrang");
  laggTillTerrang(kartaNu, true);
  if (synlig === "none") kartaNu.setLayoutProperty(TERRANG_SKUGGA, "visibility", "none");
}

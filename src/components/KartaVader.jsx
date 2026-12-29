import { useEffect, useMemo, useRef, useState } from "react";
import { PausaIkon, SpelaIkon } from "./icons.jsx";
import { iKartan } from "./KartaMarken.jsx";
import { KARTIKON_FOR } from "./kartikoner.js";
import { startaNederbord, startaVind } from "./kartvaderdukar.js";
import { OpsButton } from "./OpsButton.jsx";
import { OpsVantar } from "./OpsVantar.jsx";
import { useReduceradRorelse } from "./TalkPrickar.jsx";
import { avstand, mercX, mercY } from "../lib/kartkamera.js";
import { arMork, gradtext, klamp, klockan, ljuset, nattlager, solen, styrkan, tolka, vadertext, vidTid, vindfalt, VINDGRANS, vindfarger, vindnat, vindtext } from "../lib/kartvader.js";
import { VADERKALLA } from "../data/kartvader.js";

/**
 * Kartans väder (cllp/lifehub.app#1842, steg 2): tidsraden längs nederkanten, vinden, regnet och snön, och ljuset efter klockan. En egen lat bit, som hämtas när ett
 * väderlager slås på.
 *
 * ══ ⛔ BESLUTET ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
 * CP 2026-12-29: "Jag gillade hur vi fick kartan i helskärm och att det var proffsigt med väder och vind och forecast i realtid". Vädret i verktyget Kartor flyttades hit
 * funktion för funktion, i Life Hubs färger. Det finns ingen annan väderkarta.
 *
 * ⛔ UTANFÖR KÄLLANS OMRÅDE SÄGER RADEN DET. Tiden och ljuset fungerar överallt, eftersom solen räknas ut här. Vinden och nederbörden finns bara där källan har dem.
 *
 * @typedef {{ skjut: number, laget: "hamtar" | "klart" | "fel" | "utanfor", effekt: string, matt: string, skala: { farg: string, fran: number }[], vind: (lngLat: [number, number]) => string }} Vaderlage Det
 *   panelen Lager och platsens kort visar.
 */

/** Dygnet framåt, i minuter. */
const DYGN = 1440;
const VANTA = 45000;
/** Krediten ligger på en källa med ett tomt lager, så att MapLibre skriver den bland de andra, och tar bort den när vädret stängs av. */
const KREDIT = "vader-kredit";

/**
 * @param {object} props
 * @param {any} props.karta
 * @param {{ lngLat: [number, number], namn: string }} props.plats Vädrets plats.
 * @param {[[number, number], [number, number]]} props.granser Området vinden hämtas för.
 * @param {{ vind: boolean, effekter: boolean, ljus: boolean }} props.pa
 * @param {Record<string, string>} props.farger
 * @param {(l: { ljus: ReturnType<typeof ljuset>, sol: { hojd: number, rikt: number } } | null) => void} props.onLjus
 * @param {(l: Vaderlage) => void} props.onLage
 * @param {{ current: { tillKlockan: (klockan: string, ms: number) => void, tillbaka: () => void } | null }} props.handtag Rundturen flyttar klockan genom det här.
 * @param {string} [props.tidszon]
 * @param {string} props.sprak
 * @param {boolean} props.bred
 * @param {boolean} [props.gomd] Tidsraden visas inte, som under rundturen. Vädret syns ändå.
 * @param {Record<string, string>} props.texter
 */
export function KartaVader({ karta, plats, granser, pa, farger, onLjus, onLage, handtag, tidszon, sprak, bred, gomd = false, texter }) {
  const lugn = useReduceradRorelse();
  const [skjut, setSkjut] = useState(0);
  const [nu, setNu] = useState(Date.now);
  const [spelar, setSpelar] = useState(false);
  const [punkt, setPunkt] = useState(/** @type {import("../data/kartvader.js").Prognossteg[] | null} */ (null));
  const [falt, setFalt] = useState(/** @type {import("../lib/kartvader.js").Vindfalt | null} */ (null));
  const [matning, setMatning] = useState("");
  const [fel, setFel] = useState(false);
  const [omgang, setOmgang] = useState(0);
  const klocka = useMemo(() => klockan(tidszon, sprak), [tidszon, sprak]);
  const tackt = VADERKALLA.tacker(plats.lngLat);
  const t = nu + skjut * 6e4;
  const platsnyckel = plats.lngLat.join();
  const omrade = granser.flat().join();

  // ── hämta ──
  const forsok = useRef(0);
  useEffect(() => {
    if (!tackt) return undefined;
    let kvar = true;
    /** @type {ReturnType<typeof setTimeout>} */
    let igen;
    const senare = (/** @type {number} */ ms) => {
      igen = setTimeout(() => setOmgang((n) => n + 1), ms);
    };
    (async () => {
      const p = await VADERKALLA.prognos(plats.lngLat).catch(() => null);
      if (!kvar) return;
      if (p) setPunkt(p);
      const f = pa.vind ? await hamtaFalt(granser) : null;
      if (!kvar) return;
      if (f) setFalt(() => f);
      const gick = Boolean(p) && (!pa.vind || Boolean(f));
      setFel(!gick);
      if (gick) {
        forsok.current = 0;
        senare(36e5);
      } else if (++forsok.current < 4) senare(forsok.current * VANTA);
      if (!p) return;
      const nara = narmast(await VADERKALLA.matningar().catch(() => []), plats.lngLat);
      if (kvar && nara) setMatning(texter.uppmatt.replace("{namn}", () => nara.namn).replace("{klockan}", klocka.tid(nara.t)).replace("{vind}", String(Math.round(nara.vind))));
    })();
    return () => {
      kvar = false;
      clearTimeout(igen);
    };
  }, [platsnyckel, omrade, pa.vind, tackt, omgang]);

  // Klockan går också när ingen rör raden.
  useEffect(() => {
    const id = setInterval(() => {
      if (!document.hidden) setNu(Date.now());
    }, 30000);
    return () => clearInterval(id);
  }, []);

  // ── vad som gäller just då ──
  const p = punkt ? vidTid(punkt, t) : null;
  const v = p ? tolka(p) : null;
  const effekter = Boolean(v) && pa.effekter && !lugn;
  if (falt) falt.satt(t);
  const sol = solen(t, plats.lngLat);
  const ljus = useMemo(() => (pa.ljus ? ljuset(farger, sol.hojd) : null), [pa.ljus, farger, Math.round(sol.hojd * 10)]);
  const duk = ljus?.farger ?? farger;
  const mork = arMork(duk);
  const solsteg = Math.round(sol.rikt / 2);
  const ljusNu = useRef(onLjus);
  ljusNu.current = onLjus;
  useEffect(() => {
    ljusNu.current(ljus ? { ljus, sol } : null);
  }, [ljus, solsteg]);
  useEffect(() => () => ljusNu.current(null), []);

  // ── dukarna ──
  const vindduk = useRef(/** @type {HTMLCanvasElement | null} */ (null));
  const falltduk = useRef(/** @type {HTMLCanvasElement | null} */ (null));
  const las = useRef(/** @type {any} */ (null));
  las.current = { falt: pa.vind ? falt : null, farger: vindfarger(farger, mork), mork, lugn, nyckel: Math.round(t / 6e5), regn: effekter ? v?.regn : 0, sno: effekter ? v?.sno : 0, u: p?.u ?? 0, v: p?.v ?? 0 };
  const visaVind = pa.vind && tackt;
  const visaFall = pa.effekter && tackt && !lugn;
  useEffect(() => (visaVind && vindduk.current ? startaVind(vindduk.current, karta, () => las.current) : undefined), [karta, visaVind]);
  useEffect(() => (visaFall && falltduk.current ? startaNederbord(falltduk.current, karta, () => ({ ...las.current, farger })) : undefined), [karta, visaFall, farger]);

  // ── gatornas och orternas ljus när det är mörkt ──
  const natt = ljus?.natt ?? 0;
  const tant = natt > 0.02;
  useEffect(() => {
    if (!tant) return undefined;
    const fore = karta.getLayer("ort-land") ? "ort-land" : undefined;
    for (const l of nattlager(farger, natt)) if (!karta.getLayer(l.id)) karta.addLayer(l, fore);
    return () => stada(karta, nattlager(farger, 0).map((l) => l.id));
  }, [karta, tant, farger]);
  useEffect(() => {
    for (const l of nattlager(farger, natt)) if (karta.getLayer(l.id)) for (const [n, v] of Object.entries(l.paint)) if (n.endsWith("opacity")) karta.setPaintProperty(l.id, n, v);
  }, [karta, natt, tant, farger]);

  // ── krediten ──
  // På telefon står källan i tidsraden, så att kartans kredit får plats på en rad. Utan tidsrad står den där.
  const medKalla = tackt && (pa.vind || pa.effekter) && (bred || gomd);
  useEffect(() => {
    if (!medKalla || karta.getSource(KREDIT)) return undefined;
    karta.addSource(KREDIT, { type: "geojson", data: { type: "FeatureCollection", features: [] }, attribution: VADERKALLA.tillhorighet });
    karta.addLayer({ id: KREDIT, type: "circle", source: KREDIT });
    return () => stada(karta, [KREDIT], KREDIT);
  }, [karta, medKalla]);

  // ── det panelen och kortet visar ── Högst fyra gånger i sekunden, så att ett uppspelat dygn inte ritar om hela kartvyn för varje bild.
  const laget = !tackt ? "utanfor" : punkt ? "klart" : fel ? "fel" : "hamtar";
  const besked = useRef(onLage);
  besked.current = onLage;
  const effekttext = v ? vadertext(v, texter, skjut > 0) : "";
  const sagt = useRef(0);
  useEffect(() => {
    const ge = () => {
      sagt.current = Date.now();
      besked.current({ skjut, laget, effekt: effekttext, matt: matning, skala: tackt && pa.vind ? vindfarger(farger, false).map((farg, i) => ({ farg, fran: i ? VINDGRANS[i - 1] : 0 })) : [], vind: (c) => (falt && pa.vind ? vindtext(falt.prov(mercX(c[0]), mercY(c[1])), texter) : "") });
    };
    const id = setTimeout(ge, Math.max(0, 250 - (Date.now() - sagt.current)));
    return () => clearTimeout(id);
  }, [skjut, laget, effekttext, matning, falt, pa.vind, Math.round(t / 6e5)]);

  // ── spela dygnet, och glid till en tid ──
  const skjutNu = useRef(skjut);
  skjutNu.current = skjut;
  useEffect(() => {
    if (!spelar) return undefined;
    let f = performance.now();
    let ram = requestAnimationFrame(function steg(tid) {
      const till = skjutNu.current + Math.min(250, tid - f) * 0.055;
      f = tid;
      setSkjut(Math.min(DYGN, till));
      if (till >= DYGN) setSpelar(false);
      else ram = requestAnimationFrame(steg);
    });
    return () => cancelAnimationFrame(ram);
  }, [spelar]);
  const glid = useRef(0);
  const glidTill = (/** @type {number} */ mal, ms = 1400) => {
    cancelAnimationFrame(glid.current);
    setSpelar(false);
    if (lugn) {
      setSkjut(mal);
      return;
    }
    const fran = skjutNu.current;
    const t0 = performance.now();
    glid.current = requestAnimationFrame(function steg(tid) {
      const k = klamp((tid - t0) / ms, 0, 1);
      setSkjut(fran + (mal - fran) * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2));
      if (k < 1) glid.current = requestAnimationFrame(steg);
    });
  };
  useEffect(() => () => cancelAnimationFrame(glid.current), []);
  const fore = useRef(/** @type {number | null} */ (null));
  useEffect(() => {
    handtag.current = {
      tillKlockan: (kl, ms) => {
        if (!pa.ljus || (kl === "dag" && solen(Date.now() + skjutNu.current * 6e4, plats.lngLat).hojd > 4)) return;
        fore.current ??= skjutNu.current;
        const [h, m] = (kl === "dag" ? "12:00" : kl).split(/[:.]/).map(Number);
        glidTill((((h * 60 + m - klocka.minut(Date.now())) % DYGN) + DYGN) % DYGN, ms);
      },
      tillbaka: () => {
        if (fore.current !== null) glidTill(fore.current, 2500);
        fore.current = null;
      },
    };
    return () => {
      handtag.current = null;
    };
  });

  const hem = karta.getCanvasContainer?.();
  const dimma = effekter && v ? klamp(v.dimma * 0.8 + Math.max(v.regn, v.sno) * 0.22, 0, 0.85) : 0;
  const DUK = "pointer-events-none absolute inset-0 h-full w-full";
  return (
    <>
      {hem
        ? iKartan(
            <div aria-hidden="true" data-karta-vaderdukar="" className="pointer-events-none absolute inset-0 overflow-hidden">
              {visaVind ? <canvas ref={vindduk} data-karta-vind="" className={DUK} /> : null}
              <div data-karta-dimma="" className={DUK} style={{ opacity: dimma, background: `linear-gradient(to bottom, ${duk.creme}, transparent 85%), radial-gradient(circle at 30% 60%, ${duk.papper}, transparent 75%)` }} />
              {visaFall ? <canvas ref={falltduk} data-karta-nederbord="" className={DUK} /> : null}
            </div>,
            hem,
          )
        : null}
      {gomd ? null : (
        <Tidsrad
          skjut={skjut}
          onSkjut={(m) => {
            cancelAnimationFrame(glid.current);
            setSpelar(false);
            setSkjut(m);
          }}
          nu={nu}
          plats={plats}
          farger={farger}
          klocka={klocka}
          bred={bred}
          spelar={spelar}
          onSpela={() => {
            cancelAnimationFrame(glid.current);
            if (!spelar && skjut >= DYGN - 5) setSkjut(0);
            setSpelar(!spelar);
          }}
          onNu={() => glidTill(0)}
          kalla={!bred && tackt && (pa.vind || pa.effekter)}
          texter={texter}
        >
          {laget === "klart" && p ? (
            <>
              <strong className="shrink-0 text-rubrik font-medium" data-karta-grader="">{gradtext(p.c)}</strong>
              {styrkan(p) >= 0.5 ? <Vindpil u={p.u} v={p.v} /> : null}
              <span className="truncate" data-karta-vadertext="">
                {vindtext(p, texter)}
                {bred && plats.namn ? ` ${texter.iPlats.replace("{plats}", () => plats.namn)}` : ""}
                {v && (v.grad || v.dimma > 0.25) ? `, ${effekttext.toLowerCase()}` : ""}
              </span>
            </>
          ) : laget === "hamtar" ? <OpsVantar storlek="sm" text={texter.vaderHamtar} /> : (
            <span role="status" data-karta-vaderlage={laget} className="text-ink-secondary">{{ utanfor: bred ? texter.vaderUtanfor.replace("{kalla}", VADERKALLA.namn) : texter.vaderUtanforKort, fel: texter.vaderFel, klart: "" }[laget]}</span>
          )}
        </Tidsrad>
      )}
    </>
  );
}

/** Pilen visar vart vinden blåser. @param {{ u: number, v: number }} props */
function Vindpil({ u, v }) {
  const Pil = KARTIKON_FOR.vindpil;
  return <Pil size={16} aria-hidden="true" className="shrink-0 text-accent" style={{ transform: `rotate(${(Math.atan2(u, v) * 180) / Math.PI}deg)` }} />;
}

/**
 * Raden med vädret nu, klockan och ett dygn att dra i. Skenan visar dagen och natten som de blir på platsen.
 *
 * @param {object} props
 * @param {number} props.skjut Minuter från nu. @param {(m: number) => void} props.onSkjut @param {number} props.nu
 * @param {{ lngLat: [number, number], namn: string }} props.plats @param {Record<string, string>} props.farger
 * @param {ReturnType<typeof klockan>} props.klocka @param {boolean} props.bred @param {boolean} props.spelar @param {() => void} props.onSpela @param {() => void} props.onNu
 * @param {boolean} props.kalla Källan skrivs i raden.
 * @param {Record<string, string>} props.texter @param {import("react").ReactNode} props.children
 */
function Tidsrad({ skjut, onSkjut, nu, plats, farger, klocka, bred, spelar, onSpela, onNu, kalla, texter, children }) {
  const kvart = Math.floor(nu / 9e5) * 9e5;
  const { himmel, timmar } = useMemo(() => {
    const steg = Array.from({ length: 49 }, (_, i) => {
      const h = solen(kvart + i * 18e5, plats.lngLat).hojd;
      const l = ljuset(farger, h);
      return `${h > -6 && h < 4 ? l.horisont : l.himmel} ${((i / 48) * 100).toFixed(1)}%`;
    });
    const start = klocka.minut(nu);
    const t = [];
    for (let i = 1; i <= 24; i++) {
      const m = i * 60 - (start % 60);
      const h = (Math.floor(start / 60) + i) % 24;
      if (h % 6 === 0 && m > 70 && m < 1400) t.push({ h: String(h).padStart(2, "0"), vid: (m / DYGN) * 100 });
    }
    return { himmel: `linear-gradient(90deg, ${steg.join(", ")})`, timmar: t };
  }, [kvart, plats.lngLat.join(), farger, klocka]);
  const t = nu + skjut * 6e4;
  const namn = spelar ? texter.pausaDygnet : texter.spelaDygnet;
  return (
    <div role="group" aria-label={texter.vader} data-karta-vader="" data-karta-undvik="" className="pointer-events-auto mx-auto flex max-w-3xl flex-col rounded-xl border border-line bg-raised px-2 pt-1.5 pb-1 text-ink shadow-md">
      <div className="flex min-h-7 items-center gap-2 px-2 text-etikett">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">{children}</div>
        {kalla ? <a href={VADERKALLA.adress} target="_blank" rel="noopener noreferrer" data-karta-vaderkalla="" className="shrink-0 text-liten text-ink-muted">{VADERKALLA.namn}</a> : null}
        <time data-karta-klocka="" className="shrink-0 font-medium">{klocka.dag(t, !bred)} {klocka.tid(t)}</time>
      </div>
      <div className="flex items-center gap-1">
        <span data-karta-spela=""><OpsButton variant="ghost" iconOnly ariaLabel={namn} title={namn} onClick={onSpela}>{spelar ? <PausaIkon size={18} /> : <SpelaIkon size={18} />}</OpsButton></span>
        <div className="relative min-w-0 flex-1">
          <div aria-hidden="true" className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full border border-line" style={{ background: himmel }} />
          {timmar.map((x) => <span key={x.h} aria-hidden="true" className="absolute bottom-0 -translate-x-1/2 text-liten text-ink-muted" style={{ left: `${x.vid}%` }}>{x.h}</span>)}
          <input type="range" min={0} max={DYGN} step={5} value={Math.round(skjut)} onChange={(e) => onSkjut(Number(e.target.value))} aria-label={texter.tidFramat} aria-valuetext={`${klocka.dag(t, false)} ${klocka.tid(t)}`} data-karta-tid="" className="ops-reglage ops-fargreglage relative block h-11 w-full cursor-pointer bg-transparent" />
        </div>
        <span data-karta-nu=""><OpsButton variant="ghost" size="sm" disabled={skjut < 1} onClick={onNu}>{texter.nu}</OpsButton></span>
      </div>
    </div>
  );
}

/** Prognosen i ett rutnät över platserna, sex frågor åt gången. Källan svarar ibland att det är fullt, och då frågas det som saknas en gång till. @param {[[number, number], [number, number]]} granser */
async function hamtaFalt(granser) {
  const nat = vindnat(granser);
  /** @type {(import("../data/kartvader.js").Prognossteg[] | null)[]} */
  const svar = nat.noder.map(() => null);
  const ko = nat.noder.map((_, i) => i).filter((i) => VADERKALLA.tacker(nat.noder[i]));
  const arbeta = async () => {
    for (let i = ko.shift(); i !== undefined; i = ko.shift()) svar[i] = await VADERKALLA.prognos(nat.noder[i]).catch(() => null);
  };
  await Promise.all(Array.from({ length: 6 }, arbeta));
  const kvar = nat.noder.map((_, i) => i).filter((i) => !svar[i] && VADERKALLA.tacker(nat.noder[i]));
  if (kvar.length && kvar.length < svar.length * 0.7) {
    await new Promise((klar) => setTimeout(klar, 1800));
    ko.push(...kvar);
    await Promise.all([arbeta(), arbeta()]);
  }
  return vindfalt(nat, svar);
}

/** Tar bort lager och källa. ⛔ KARTAN KAN VARA BORTTAGEN FÖRE VÄDRET (vyn stängdes), och då finns inget att städa. @param {any} karta @param {string[]} lager @param {string} [kalla] */
function stada(karta, lager, kalla) {
  try {
    for (const id of lager) if (karta.getLayer(id)) karta.removeLayer(id);
    if (kalla && karta.getSource(kalla)) karta.removeSource(kalla);
  } catch {
    // Tomt med avsikt.
  }
}

/** Stationen närmast platsen, inom fyra mil. @template {{ lngLat: [number, number] }} T @param {T[]} matningar @param {[number, number]} vid */
function narmast(matningar, vid) {
  const forst = matningar.map((m) => /** @type {[number, T]} */ ([avstand(vid, m.lngLat), m])).sort((a, b) => a[0] - b[0])[0];
  return forst && forst[0] < 40 ? forst[1] : null;
}

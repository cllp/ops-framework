import { createElement, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { avkodaTextfil, filadressFel } from "../lib/bibliotek.js";
import { blobBytes } from "../lib/blobbytes.js";
import { ordet } from "../lib/ord.js";
import { RITNING_BYTE, RITNINGSSTILAR, SKISS_QA_SKRIPT, medStil, ritningensStil, tolkaRitning, tolkaSkissRapport } from "../lib/ritning.js";
import { Skiss } from "../vendor/skiss-webb.js";
import { OpsHtmlDokument } from "./OpsHtmlDokument.jsx";
import { OpsSegmented } from "./OpsSegmented.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { OpsVantar } from "./OpsVantar.jsx";

/**
 * En ritning i Biblioteket, ritad live i skissramverkets stil (cllp/lifehub.app#989, steg 2).
 *
 * ══ SAMMA KOD SOM PNG OCH PDF ════════════════════════════════════════════════════════════════════════════════════
 *
 * Specen ritas av skissramverkets egen kärna (`src/vendor/skiss-webb.js`, en låst kopia av `cllp/skissramverk` PR 8), och dokumentet visas i ramverkets
 * enda avspärrade ruta (`OpsHtmlDokument`): eget anonymt ursprung, zoomen med Anpassa till bredd, helskärm och Spara som PDF. Det man ser här är det
 * renderaren skriver ut. Sist i dokumentet ligger ett skript som ritar accenterna och kör QA:n, och rapporten visas ovanför rutan (`tolkaSkissRapport`).
 *
 * STILEN BYTS BARA HÄR, aldrig i filen (CP 2026-11-30: "Det kan människan välja direkt i en dropdown så ändras det direkt"). Förvalet är stilen i specen.
 *
 * IKONERNA ÄR LUCIDES, SOM I SKISSRAMVERKET (lifehub.app#989, steg 3c). Skissramverket läser dem ur lucide-static i Node, med namnen i kebabform
 * ("house"). Här finns lucide-react, med samma ritningar under samma namn i PascalCase (`House`). Ritningen ritas först en gång för att samla
 * vilka ikoner specen använder, sedan hämtas och ritas just de ikonerna dolt i sidan och läses av som SVG (`IkonKalla`), och sist ritas
 * ritningen igen med dem. En ikon som inte finns i Lucide blir en tom ruta, och raden under stilen säger vilka. Bilder visas när de är
 * data-adresser; en sökväg i repot finns inte här, och den blir ett fel i QA.
 *
 * HÅRD REGEL: VARJE IKON HÄMTAS FÖR SIG (`lucide-react/dynamicIconImports`), ALDRIG HELA KARTAN. 0.276.0 importerade `icons`, alla Lucides ikoner,
 * och mätt i lifehub.app 2026-12-01 blev den här vyn 733 kB (195 kB gzip). Uppdelningen flyttade dessutom en av appens egna ikoner till en egen
 * startfil, så att appen hämtade 887 byte mer före första vyn. Nu hämtas bara de ikoner ritningen nämner, var och en en liten fil.
 *
 * QA-RAPPORTEN UT UR VISNINGEN (lifehub.app#989, steg 3c, "QA-rapporten på versionen"). QA:n körs bara här, i webbläsaren, och utan en väg ut stod svaret bara
 * under ritningen. `onKontroll(rapport)` ges rapporten så att appen kan spara den där agenten läser den. Den anropas bara när rapporten mäter ritningen som den är:
 * - stilen som visas är specens egen (`ritningensStil`). En annan stil är en förhandsvisning, och dess fel är inte filens.
 * - ritningen ritades utan fel, och ur den fil som visas nu (`sokvag`), inte ur en fil som hunnit bytas.
 * - alla ikoner är lästa (`attLasa` är tom). Före det ritas ikonerna som tomma rutor, och en rapport då mäter en sida som inte är den färdiga.
 * Och bara en gång per fil och rapport: en omritning (stilen fram och tillbaka, en ny QA-körning med samma svar) anropar inte igen.
 * Ramverket fångar inte vad `onKontroll` kastar eller avslår: det är appens att logga. Användaren ser inget fel, för anropet görs utanför Reacts ritning.
 *
 * @param {{ hamta: (sokvag: string) => Promise<Blob>, sokvag: string, namn: string, skapadAv?: unknown, fonster?: string, onKontroll?: (rapport: { sida: number, fel: string[] }[]) => unknown }} props
 */
export function RitningForhandsvisning({ hamta, sokvag, namn, skapadAv, fonster, onKontroll }) {
  const sprak = useOpsSprak();
  const o = (/** @type {keyof typeof ORD_RITNING} */ k) => ordet(ORD_RITNING, k, sprak);
  const [lage, setLage] = useState(/** @type {{ lage: "hamtar" } | { lage: "klar", spec: Record<string, any>, sokvag: string } | { lage: "inte", skal: "json" | "form" } | { lage: "stor" } | { lage: "fel", fel: string }} */ ({ lage: "hamtar" }));
  const [stil, setStil] = useState(/** @type {string | null} */ (null));
  const [rapport, setRapport] = useState(/** @type {{ sida: number, fel: string[] }[] | null} */ (null));
  const hamtaRef = useRef(hamta);
  hamtaRef.current = hamta;
  useEffect(() => {
    let kvar = true;
    setLage({ lage: "hamtar" });
    Promise.resolve()
      .then(() => hamtaRef.current(sokvag))
      .then(async (blob) => {
        if (blob.size > RITNING_BYTE) {
          if (kvar) setLage({ lage: "stor" });
          return;
        }
        // `blobBytes` och inte `blob.text()`: samma väg som textens förhandsvisning, som också klarar en webbläsare utan `Blob.text`.
        const t = tolkaRitning(avkodaTextfil(new Uint8Array(await blobBytes(blob))));
        if (!kvar) return;
        setLage(t.ok ? { lage: "klar", spec: t.spec, sokvag } : { lage: "inte", skal: t.skal });
        if (t.ok) setStil(ritningensStil(t.spec));
      })
      .catch((e) => {
        if (kvar) setLage({ lage: "fel", fel: filadressFel(e, sprak) });
      });
    return () => {
      kvar = false;
    };
  }, [sokvag]);

  // De ikoner som är lästa som SVG, per namn i kebabform. Fylls av `IkonKalla`.
  const [ikoner, setIkoner] = useState(/** @type {Record<string, string>} */ ({}));
  const [ejHamtade, setEjHamtade] = useState(/** @type {string[]} */ ([]));
  const ritad = useMemo(() => {
    if (lage.lage !== "klar" || !stil) return null;
    /** @type {Set<string>} */
    const anvanda = new Set();
    try {
      const html = Skiss.html(medStil(lage.spec, stil), {
        // EN TOM PLATS FÖR EN IKON SOM INTE ÄR LÄST ÄNNU, ELLER SOM INTE FINNS I LUCIDE: skissramverket kräver en text och nekar en tom.
        ikon: (/** @type {string} */ n) => {
          anvanda.add(n);
          return ikoner[n] ?? " ";
        },
      });
      return { html: html.replace("</body>", `${SKISS_QA_SKRIPT}</body>`), anvanda: [...anvanda], fel: "" };
    } catch (e) {
      return { html: "", anvanda: [...anvanda], fel: e instanceof Error ? e.message : String(e) };
    }
  }, [lage, stil, ikoner]);
  /** Namnen som ska läsas (finns i Lucide och är inte lästa än), och de som inte finns i Lucide. */
  const attLasa = ritad ? ritad.anvanda.filter((n) => !(n in ikoner) && lucideLaddare(n)) : [];
  // Ett namn som inte finns i Lucide, och en ikon som inte gick att hämta (`IkonKalla` lägger då en tom text och namnet i `ejHamtade`).
  const saknade = ritad ? ritad.anvanda.filter((n) => !lucideLaddare(n) || ejHamtade.includes(n)) : [];
  // En ny stil ritar om dokumentet, och den gamla rapporten gäller inte längre.
  useEffect(() => setRapport(null), [ritad]);
  // Den senaste rapporten som gavs `onKontroll`, med filen den gällde. Samma fil och samma rapport ges inte igen.
  const skickad = useRef("");

  if (lage.lage === "hamtar") return <div data-ritning="hamtar" className="m-0 text-etikett text-ink-muted"><OpsVantar text={o("hamtar")} /></div>;
  if (lage.lage === "fel") return <p role="alert" data-ritning="fel" className="m-0 text-etikett text-danger">{`${o("fel")} ${lage.fel}`}</p>;
  if (lage.lage === "stor") return <p role="status" data-ritning="stor" className="m-0 text-etikett text-ink-muted">{o("stor")}</p>;
  if (lage.lage === "inte") return <p role="status" data-ritning="inte" className="m-0 text-etikett text-ink-muted">{o(lage.skal === "json" ? "inteJson" : "inteForm")}</p>;

  const antalFel = rapport ? rapport.reduce((n, r) => n + r.fel.length, 0) : 0;
  return (
    <div data-ritning="klar" className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <OpsSegmented
          ariaLabel={o("stil")}
          value={stil ?? "redaktionell"}
          onChange={(v) => setStil(String(v))}
          options={RITNINGSSTILAR.map((s) => ({ value: s.id, label: o(/** @type {keyof typeof ORD_RITNING} */ (`stil_${s.id.replace("-", "_")}`)) }))}
        />
        <p data-ritning-qa={rapport ? (antalFel === 0 ? "ok" : "fel") : "kor"} role="status" className={antalFel > 0 ? "m-0 text-etikett text-warning" : "m-0 text-etikett text-ink-muted"}>
          {rapport ? (antalFel === 0 ? o("qaOk") : o("qaFel").replace("{antal}", String(antalFel))) : o("qaKor")}
        </p>
      </div>
      {saknade.length > 0 ? <p data-ritning-ikoner="" className="m-0 text-hjalp text-ink-muted">{o("ikoner").replace("{namn}", saknade.join(", "))}</p> : null}
      {attLasa.length > 0 ? <IkonKalla
          namn={attLasa}
          onLast={(lasta, fel) => {
            setIkoner((nu) => ({ ...nu, ...lasta, ...Object.fromEntries(fel.map((n) => [n, " "])) }));
            if (fel.length > 0) setEjHamtade((nu) => [...nu, ...fel]);
          }}
        /> : null}
      {rapport && antalFel > 0 ? (
        <ul data-ritning-qa-lista="" className="m-0 flex list-none flex-col gap-1 p-0 text-hjalp text-warning">
          {rapport.flatMap((r) => r.fel.map((f, i) => <li key={`${r.sida}-${i}`}>{o("qaRad").replace("{sida}", String(r.sida)).replace("{fel}", f)}</li>))}
        </ul>
      ) : null}
      {ritad?.fel ? (
        <p role="alert" data-ritning-ritfel="" className="m-0 text-etikett text-danger">{`${o("ritfel")} ${ritad.fel}`}</p>
      ) : ritad ? (
        <OpsHtmlDokument
          html={ritad.html}
          namn={namn}
          skapadAv={skapadAv}
          fonster={fonster}
          onMeddelande={(d) => {
            const r = tolkaSkissRapport(d);
            if (!r) return;
            setRapport(r);
            // Villkoren står vid `onKontroll` i JSDoc ovan. `ritad.fel` är tomt här: annars ritas ingen ruta som kan svara.
            if (typeof onKontroll !== "function" || lage.sokvag !== sokvag || stil !== ritningensStil(lage.spec) || ritad.fel || attLasa.length > 0) return;
            const nyckel = `${sokvag}\n${JSON.stringify(r)}`;
            if (skickad.current === nyckel) return;
            skickad.current = nyckel;
            onKontroll(r);
          }}
        />
      ) : null}
    </div>
  );
}

/**
 * Hämtningen av Lucides ikon för ett namn i kebabform ("arrow-up-right"), eller `null` när ikonen inte finns. Varje ikon är en egen liten fil.
 * @param {string} namn
 * @returns {null | (() => Promise<{ default: import("react").ComponentType<any> }>)}
 */
export function lucideLaddare(namn) {
  if (typeof namn !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(namn)) return null;
  const pascal = namn.split("-").map((d) => d.charAt(0).toUpperCase() + d.slice(1)).join("");
  return () =>
    import("lucide-react").then((m) => {
      const K = Object.prototype.hasOwnProperty.call(m.icons, pascal) ? /** @type {any} */ (m.icons)[pascal] : null;
      if (!K) throw new Error(`Ikonen ${namn} finns inte i Lucide.`);
      return { default: K };
    });
}

/**
 * Hämtar ikonerna, ritar dem dolt och lämnar dem som SVG-text, per namn. React ritar dem med Lucides egna attribut (width och height 24, stroke-width 2),
 * samma som lucide-static, så att skissramverket skalar dem på samma sätt som i Node. En ikon som inte gick att hämta lämnas i `fel`, aldrig tyst.
 * @param {{ namn: string[], onLast: (lasta: Record<string, string>, fel: string[]) => void }} props
 */
function IkonKalla({ namn, onLast }) {
  const ref = useRef(/** @type {HTMLDivElement | null} */ (null));
  const onLastRef = useRef(onLast);
  onLastRef.current = onLast;
  const nyckel = namn.join(",");
  const [hamtade, setHamtade] = useState(/** @type {null | { nyckel: string, komponenter: Array<[string, any]>, fel: string[] }} */ (null));
  useEffect(() => {
    let kvar = true;
    const lista = nyckel.split(",");
    Promise.all(
      lista.map((n) => {
        const ladda = lucideLaddare(n);
        return ladda ? ladda().then((m) => /** @type {[string, any]} */ ([n, m.default]), () => /** @type {[string, any]} */ ([n, null])) : Promise.resolve(/** @type {[string, any]} */ ([n, null]));
      }),
    ).then((par) => {
      if (kvar) setHamtade({ nyckel, komponenter: par.filter(([, K]) => K), fel: par.filter(([, K]) => !K).map(([n]) => n) });
    });
    return () => {
      kvar = false;
    };
  }, [nyckel]);
  useLayoutEffect(() => {
    const rot = ref.current;
    if (!rot || !hamtade || hamtade.nyckel !== nyckel) return;
    /** @type {Record<string, string>} */
    const lasta = {};
    for (const el of rot.querySelectorAll("[data-ikon]")) {
      const n = el.getAttribute("data-ikon");
      const svg = el.querySelector("svg");
      if (n && svg) lasta[n] = svg.outerHTML;
    }
    onLastRef.current(lasta, hamtade.fel);
  }, [hamtade, nyckel]);
  return (
    <div ref={ref} aria-hidden="true" data-ritning-ikonkalla="" style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}>
      {hamtade && hamtade.nyckel === nyckel ? hamtade.komponenter.map(([n, K]) => <span key={n} data-ikon={n}>{createElement(K)}</span>) : null}
    </div>
  );
}

/** @type {import("../lib/ord.js").Ordbok} */
export const ORD_RITNING = {
  hamtar: { sv: "Hämtar ritningen.", en: "Fetching the drawing." },
  fel: { sv: "Ritningen gick inte att hämta.", en: "The drawing could not be fetched." },
  stor: { sv: "Ritningen är för stor för att visas här. Ladda ned den.", en: "The drawing is too large to show here. Download it." },
  inteJson: { sv: "Filen är inte giltig JSON, så ritningen kan inte ritas.", en: "The file is not valid JSON, so the drawing cannot be shown." },
  inteForm: { sv: "Filen saknar sidor (pages), så ritningen kan inte ritas.", en: "The file has no pages, so the drawing cannot be shown." },
  stil: { sv: "Stil", en: "Style" },
  stil_redaktionell: { sv: "Redaktionell", en: "Editorial" },
  stil_lifehub_mork: { sv: "LifeHub mörk", en: "LifeHub dark" },
  stil_lifehub_ljus: { sv: "LifeHub ljus", en: "LifeHub light" },
  qaKor: { sv: "Kontrollerar ritningen.", en: "Checking the drawing." },
  qaOk: { sv: "Inga fel.", en: "No errors." },
  qaFel: { sv: "{antal} fel att rätta.", en: "{antal} errors to fix." },
  qaRad: { sv: "Sida {sida}: {fel}", en: "Page {sida}: {fel}" },
  ikoner: { sv: "Ikonerna finns inte i Lucide och visas som tomma rutor: {namn}.", en: "These icons are not in Lucide and show as empty boxes: {namn}." },
  ritfel: { sv: "Ritningen gick inte att rita:", en: "The drawing could not be drawn:" },
};

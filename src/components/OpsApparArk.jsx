import { useEffect, useRef, useState, useLayoutEffect } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { arkRader, flyttaFore, flyttaId, medInstallningslage, ordningMedSynliga } from "../lib/apparark.js";
import { cx } from "../lib/cx.js";
import { ordet } from "../lib/ord.js";
import { arkHyllaZ, arkOvanforRad, radBehallare } from "../lib/radKlass.js";
import { text } from "../lib/sprak.js";
import { ChevronHogerIkon, ChevronVansterIkon, HubIkon } from "./icons.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { medKarna } from "../lib/karna.js";
import { PERSONLIGA_VERKTYG_TAK, PersonligaVerktygForm, validatePersonligaVerktyg } from "./PersonligaVerktyg.jsx";
import { OpsVantar } from "./OpsVantar.jsx";
import { useHelaNamn } from "./useHelaNamn.js";
import { LANGTRYCK_KLASS, LANGTRYCK_SYNS, useLangtryck } from "./useLangtryck.js";
import { OpsCountBadge } from "./counter.jsx";
import { useVerktygGenvag } from "./OpsSkapaGenvag.jsx";
import { useRadMeny } from "./useRadMeny.jsx";
import { verktygsmenyPoster } from "../lib/verktygsmeny.js";

/**
 * App-arket (0.89.0).
 *
 * CP 2026-10-09, med en bild av Outlook på telefonen: ett tryck på Appar i
 * bottenraden öppnar ett ark ovanför raden, inte en ny sida. Arket dimmar
 * innehållet, har ett handtag, och stängs med dimningen, ett drag nedåt eller
 * Escape. Appar lyser medan arket är öppet. När det stängs är den flik man
 * stod på vald igen, eftersom adressen aldrig byttes.
 *
 * Innehållet är gruppens installerade moduler, fyra i bredd, också de som är
 * fästa i huvudet. Sista rutan är Alla appar och leder till hubbsidan.
 * Byt ordning (ägare och admin) visar grepp och en vickande ikon. Ikonerna
 * dras med pekaren (mus och finger), och pilarna på rutan och piltangenterna
 * gör samma flytt. Klar skriver `groups.moduler` via `onOrdning` och lämnar
 * läget. Det är samma lista som inställningarnas Ordning och huvudmenyn.
 * Stängning utan Klar släpper utkastet. Ett långt tryck öppnar modulen i
 * inställningsläge (`?lage=installningar`).
 *
 * På surfplatta och dator är samma innehåll en panel under huvudet. Bottenraden
 * finns inte där, och ett ark mot skärmens underkant hade täckt något som inte
 * är en flikrad.
 *
 * ⛔ HANDTAGETS FOKUSRING ÄR INTE EN APP (CP 2026-10-10, gruppen Travel, dator).
 * Arket öppnas och Radix fokuserar första knappen. Det är handtaget som drar
 * ned arket på telefonen: träffytan är `h-11` gånger `w-16`, en tunn list i
 * mitten, och `:focus-visible` ritar en accentkant runt hela träffytan. Den
 * kanten är den tomma inramade rutan högst upp, före apparna. Mätt i CP:s bild:
 * rutan sitter centrerad i panelens överkant, i accentfärgen, i samma ruta som
 * handtagets fokusring. På dator är ytan en panel, inte ett ark man drar ned,
 * så handtaget ritas inte där (`md:hidden`). Det ligger utanför tabbordningen,
 * får ingen kontur, och öppning flyttar inte fokus till det. Släppmarkeringen
 * (`data-ark-mal`) finns bara medan en app dras.
 *
 * ⛔ KROMET SKA GÅ ATT TRYCKA PÅ. En modal sätter `pointer-events: none` på
 * `body`, och då är fliken Appar död fast den syns ovanför arket. Mätt
 * 2026-10-09: arkets ruta slutade vid bottenradens överkant, men
 * `elementFromPoint` på fliken missade den. Huvudet och bottenraden får
 * pekarhändelser tillbaka, och ett tryck där stänger inte arket som ett
 * tryck utanför: flikens egen klick växlar eller navigerar.
 *
 * ⛔ HYLLAN LIGGER UNDER KROMET. Samma dag: arket ritades på `--z-modal` och
 * klippte den upphöjda plusknappen, fast underkanten redan satt vid raden.
 * Knappen bor i raden (`--z-chrome`). `arkHyllaZ` är `--z-ark`, under kromet,
 * så pluset målar över kanten. En modal som täcker skärmen från underkanten
 * stannar på `--z-modal`.
 *
 * ⛔ FOKUSFÄLLA, ESCAPE OCH ROLL ÄR RADIX. Samma skäl som Mer-arket: det är
 * lätt att glömma en av dem när man skriver dem själv.
 */

/** @type {import("../lib/ord.js").Ordbok} */
export const ORD_OPSAPPARARK = {
  titel: { sv: "Verktyg", en: "Tools" },
  anpassa: { sv: "Anpassa", en: "Customize" },
  bytOrdning: { sv: "Byt ordning", en: "Reorder" },
  klar: { sv: "Klar", en: "Done" },
  allaAppar: { sv: "Alla verktyg", en: "All tools" },
  hamtar: { sv: "Hämtar verktygen.", en: "Loading the tools." },
  inga: { sv: "Gruppen har inga verktyg.", en: "The group has no tools." },
  handtag: { sv: "Dra ned för att stänga", en: "Drag down to close" },
  ordning: { sv: "Ordning på verktygen", en: "Tool order" },
  lista: { sv: "Installerade verktyg", en: "Installed tools" },
  installningar: { sv: "Öppna inställningar", en: "Open settings" },
  flytta: { sv: "Använd piltangenterna för att flytta.", en: "Use the arrow keys to move." },
  vanster: { sv: "Flytta vänster", en: "Move left" },
  hoger: { sv: "Flytta höger", en: "Move right" },
  sparandeSaknas: { sv: "Ordningen är inte kopplad. Ingenting sparades.", en: "The order is not connected. Nothing was saved." },
  nya: { sv: "nya", en: "new" },
};

/**
 * @param {object} props
 * @param {boolean} props.oppen
 * @param {(oppen: boolean) => void} props.onOppen
 * @param {ReadonlyArray<import("../lib/modul.js").Modul>} props.moduler
 * @param {{ moduler: ReadonlyArray<string>, huvudmeny?: ReadonlyArray<string> | null } | null} props.grupp
 * @param {boolean} props.farAndra Sant för ägare och admin. Annars syns inte Byt ordning.
 * @param {(moduler: string[]) => void | Promise<void>} [props.onOrdning]
 * @param {import("./PersonligaVerktyg.jsx").PersonligaVerktyg} [props.personligaVerktyg] Personens val, aldrig gruppens installationer.
 * @param {string} props.allaHref Hubbsidans adress, sista rutan.
 * @param {(href: string, event: any) => void} [props.onNavigate]
 * @param {boolean} [props.flytande] (cllp/lifehub.app#1351) Med skalets flytande rad är arket ett KORT under 768 px: det flyter ovanför bottenraden med
 *   samma luft mot raden som mellan raden och skärmens kant, har rundade hörn runt om och luft mot sidorna, stiger upp ur Verktyg-fliken och tonar ned
 *   sidan bakom lite. Raden syns hela tiden och går att trycka på. Förval false: arket som förut.
 * @param {boolean} [props.rutmeny] (lifehub.app#1340) Långtrycket på en ruta öppnar en meny (Öppna, Inställningar, Visa i huvudmenyn, Flytta) i stället för att gå rakt till
 *   inställningarna. ⛔ Förval false: allt som förut. En ruta med ett eget långtryck ("Ny …" hos personens verktyg) behåller det alltid.
 * @param {ReadonlyArray<string>} [props.utanInstallningar] (lifehub.app#1853) Id:n på appar som inte har några inställningar, samma lista som
 *   `rutmeny.utanInstallningar` i `OpsGruppHubb`. De får inget Inställningar i menyn, och utan `rutmeny` leder långtrycket ingenstans.
 * @param {ReadonlyArray<string>} [props.utanLankar] (lifehub.app#1856) Adresser som inte ritas i arket, till exempel Inkorg och Sök när de redan står i
 *   toppen. Bara arket: de står kvar i Anpassa, i personens val och i gruppens ordning. Utelämnad: alla ritas.
 * @param {(huvudmeny: string[]) => void | Promise<unknown>} [props.onSparaHuvudmeny] Med `rutmeny`: "Visa i huvudmenyn" i menyn, för den som får ändra (`farAndra`).
 */
export function OpsApparArk({ oppen, onOppen, moduler, grupp, farAndra, onOrdning, allaHref, onNavigate, personligaVerktyg, flytande = false, rutmeny = false, onSparaHuvudmeny, utanInstallningar, utanLankar }) {
  validatePersonligaVerktyg(personligaVerktyg);
  if (typeof farAndra !== "boolean") {
    throw new Error("OpsApparArk: farAndra krävs som true eller false. Utan propen syns Byt ordning för den som inte får ordna, eller tvärtom.");
  }
  if (typeof allaHref !== "string" || allaHref === "") {
    throw new Error("OpsApparArk: allaHref krävs, hubbsidans adress. Sista rutan ska öppna Appar-sidan som redan finns.");
  }
  const sprak = useOpsSprak();
  const helaNamn = useHelaNamn();
  const t = (/** @type {keyof typeof ORD_OPSAPPARARK} */ nyckel) => ordet(ORD_OPSAPPARARK, nyckel, sprak);
  const [anpassar, setAnpassar] = useState(false);
  const [ordnar, setOrdnar] = useState(false);
  const [utkast, setUtkast] = useState(/** @type {string[] | null} */ (null));
  const [hallen, setHallen] = useState(/** @type {string[] | null} */ (null));
  const [drar, setDrar] = useState(/** @type {string | null} */ (null));
  const [mal, setMal] = useState(/** @type {string | null} */ (null));
  const [fel, setFel] = useState("");
  const sparaForsok = useRef(0);
  const drag = useRef(/** @type {{ y: number, dy: number } | null} */ (null));
  const pek = useRef(/** @type {{ id: string, mal: string | null } | null} */ (null));
  const startOrdning = useRef(/** @type {string[] | null} */ (null));
  const [dragY, setDragY] = useState(0);
  const smal = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(max-width: 767px)").matches;
  const gruppRader = arkRader(grupp, moduler ?? []);
  const allaRader = personligaVerktyg
    ? [...new Set([...personligaVerktyg.ordning, ...personligaVerktyg.poster.map((p) => p.href)])].map((href) => {
      const post = personligaVerktyg.poster.find((p) => p.href === href);
      if (!post) return null;
      const rad = gruppRader.find((r) => r.href === href) ?? { id: href, href, ikon: post.icon, namn: { sv: post.label, en: post.label } };
      return { ...rad, fast: personligaVerktyg.valda.includes(href), post };
    }).filter((rad) => rad != null)
    : gruppRader;
  // ⛔ Bara det som ritas. Anpassa läser `personligaVerktyg`, och `ordningMedSynliga` håller kvar det utelämnade på sin plats när gruppen byter ordning.
  const rader = utanLankar ? allaRader.filter((r) => !utanLankar.includes(r.href)) : allaRader;
  /** Appens rad i gruppens lista, om den har inställningar. @param {{ href: string }} rad */
  const harInstallningar = (rad) => gruppRader.some((r) => r.href === rad.href && !utanInstallningar?.includes(r.id));
  const propIds = rader.map((r) => r.id);
  const propNyckel = propIds.join("\0");
  const hallenNyckel = hallen ? hallen.join("\0") : null;
  const visadeIds = ordnar && utkast ? utkast : hallen && hallenNyckel !== propNyckel ? hallen : propIds;
  const visade = visadeIds.map((id) => rader.find((r) => r.id === id)).filter((r) => r != null);
  const reducerad = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // ⛔ KORTET STIGER UR VERKTYG-FLIKEN (cllp/lifehub.app#1351): rörelsens utgångspunkt är flikens mitt, mätt när kortet öppnas.
  const [ursprung, setUrsprung] = useState(/** @type {number | null} */ (null));
  useLayoutEffect(() => {
    if (!oppen || !flytande || typeof document === "undefined") return;
    const flik = document.querySelector("nav[data-flytande-navigering] [data-ops-appar-knapp]");
    if (!flik) return setUrsprung(null);
    const r = flik.getBoundingClientRect();
    // Kortets vänsterkant är `1rem` plus den säkra ytan, samma som kapselns.
    const kant = flik.closest("[data-flytande-kapsel]")?.getBoundingClientRect().left ?? 16;
    setUrsprung(Math.round(r.left + r.width / 2 - kant));
  }, [oppen, flytande]);

  useEffect(() => {
    if (hallenNyckel !== null && hallenNyckel === propNyckel) setHallen(null);
  }, [hallenNyckel, propNyckel]);

  useEffect(() => {
    if (!oppen || typeof document === "undefined") return undefined;
    const noder = document.querySelectorAll("header, [data-ops-bottenrad]");
    /** @type {Array<[HTMLElement, string]>} */
    const tidigare = [];
    for (const nod of noder) {
      if (!(nod instanceof HTMLElement)) continue;
      tidigare.push([nod, nod.style.pointerEvents]);
      nod.style.pointerEvents = "auto";
    }
    return () => {
      for (const [nod, varde] of tidigare) nod.style.pointerEvents = varde;
    };
  }, [oppen]);

  const nollstallPek = () => {
    pek.current = null;
    startOrdning.current = null;
    setOrdnar(false);
    setUtkast(null);
    setDrar(null);
    setMal(null);
  };

  const stang = (/** @type {boolean} */ nasta) => {
    if (!nasta) {
      setAnpassar(false);
      nollstallPek();
      setDragY(0);
      setFel("");
    }
    onOppen(nasta);
  };

  const ga = (/** @type {string} */ href, /** @type {any} */ e) => {
    stang(false);
    // ⛔ ETT LÅNGTRYCK OCH ETT VAL I MENYN ÄR INGET KLICK PÅ EN LÄNK (lifehub.app#1340), men appens `onNavigate` får ändå något att anropa `preventDefault()` på,
    // som i `OpsGruppHubb`. Utan det kastade appen, och ingenting hände.
    onNavigate?.(href, e ?? { preventDefault() {} });
  };

  /**
   * ⛔ EN ORDNING SOM INTE SPARADES VISAS INTE (0.104.0). Förut låg den hållna ordningen (`hallen`) kvar när `onOrdning` avvisade sitt
   * löfte: felet stod i arket, men rutorna visade ordningen som aldrig sparades, också efter att arket stängts och öppnats igen. Det
   * såg ut som att flytten gått igenom. Nu sätts `hallen` bara när anropet gått iväg, och släpps när löftet avvisas, så att arket
   * visar propens ordning och felet. Ett äldre anrop som avvisas efter ett nyare rör inte det nyare (`sparaForsok`).
   * @param {string[]} nasta Hela modullistan som skickas. @param {string[]} visas Det arket håller medan sparandet pågår.
   */
  const spara = (nasta, visas) => {
    if (typeof onOrdning !== "function") {
      setFel(t("sparandeSaknas"));
      return;
    }
    setFel("");
    sparaForsok.current += 1;
    const mitt = sparaForsok.current;
    try {
      const svar = onOrdning(nasta);
      setHallen(visas);
      if (svar && typeof svar.then === "function") {
        svar.catch((e) => {
          if (mitt !== sparaForsok.current) return;
          setHallen(null);
          setFel(e instanceof Error ? e.message : String(e));
        });
      }
    } catch (e) {
      setHallen(null);
      setFel(e instanceof Error ? e.message : String(e));
    }
  };

  const oppnaOrdning = () => {
    const ids = visade.map((r) => r.id);
    startOrdning.current = ids;
    setUtkast(ids);
    setFel("");
    setOrdnar(true);
  };

  const stangOrdning = () => {
    const ut = utkast;
    const fran = startOrdning.current;
    if (grupp && ut && fran) {
      const samma = fran.length === ut.length && fran.every((id, i) => id === ut[i]);
      // ⛔ Hela listan som den lästes, med kärnan (0.106.0, #386). Utan den hade en kärnmodul som saknas i den sparade listan
      // stått i arket men inte i `alla`, och `ordningMedSynliga` hade tappat den.
      if (!samma) spara(ordningMedSynliga(medKarna(grupp.moduler, moduler ?? []), propIds, ut), ut);
    }
    nollstallPek();
  };

  /**
   * Menyns poster för en ruta, eller tom lista utan `rutmeny` (lifehub.app#1340). Bara det appen kan utföra.
   * @param {{ id: string, href: string }} rad
   */
  const rutansPoster = (rad) => {
    if (!rutmeny) return [];
    const modul = gruppRader.find((r) => r.href === rad.href);
    // Flytta går till det ställe där ordningen ändras: Anpassa för personens verktyg, annars Byt ordning för den som får.
    const flyttaRad = personligaVerktyg ? () => setAnpassar(true) : farAndra && typeof onOrdning === "function" ? oppnaOrdning : null;
    return verktygsmenyPoster({
      oppna: () => ga(rad.href, null),
      installningar: harInstallningar(rad) ? () => ga(medInstallningslage(rad.href), null) : null,
      huvudmeny: modul && farAndra && typeof onSparaHuvudmeny === "function" ? { lista: grupp?.huvudmeny, modulId: modul.id, onSpara: onSparaHuvudmeny, max: personligaVerktyg ? PERSONLIGA_VERKTYG_TAK.dator : undefined } : null,
      flytta: flyttaRad,
      sprak,
    });
  };

  const flytta = (/** @type {string} */ id, /** @type {number} */ steg) => {
    setUtkast((nu) => flyttaId(nu ?? propIds, id, steg));
  };

  /** @param {EventTarget | null} nod */
  const idPa = (nod) => (nod instanceof Element ? nod.closest("[data-ark-id]")?.getAttribute("data-ark-id") ?? null : null);

  /**
   * Utan pekarfångst är händelsens mål rutan under pekaren. Med fångst blir
   * målet listan, och då är punkten under fingret sanningen.
   * @param {{ clientX: number, clientY: number, target: EventTarget | null }} e
   */
  const idUnder = (e) => {
    const franMal = idPa(e.target);
    if (franMal) return franMal;
    const punkt = typeof document.elementFromPoint === "function" ? document.elementFromPoint(e.clientX, e.clientY) : null;
    return idPa(punkt);
  };

  /** @param {import("react").PointerEvent<HTMLElement>} e */
  const borja = (e) => {
    // jsdom lämnar `button` tomt. En riktig primärknapp och ett finger är 0.
    const knapp = e.button ?? 0;
    if (!ordnar || knapp !== 0) return;
    if (e.target instanceof Element && e.target.closest("[data-ark-pil]")) return;
    const id = idPa(e.target);
    if (!id) return;
    pek.current = { id, mal: null };
    setDrar(id);
    setMal(null);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // jsdom har ingen aktiv pekare. Proven skickar händelserna direkt till rutan.
    }
  };

  /** @param {import("react").PointerEvent<HTMLElement>} e */
  const under = (e) => {
    if (!pek.current) return;
    const id = idUnder(e);
    pek.current.mal = id && id !== pek.current.id ? id : null;
    setMal(pek.current.mal);
  };

  /** @param {import("react").PointerEvent<HTMLElement>} e */
  const slapp = (e) => {
    const fran = pek.current?.id ?? null;
    const till = idUnder(e) || pek.current?.mal || null;
    pek.current = null;
    setDrar(null);
    setMal(null);
    if (!fran || !till || fran === till) return;
    setUtkast((nu) => flyttaFore(nu ?? [], fran, till));
  };

  const avbrytPek = () => {
    pek.current = null;
    setDrar(null);
    setMal(null);
  };

  return (
    <Dialog.Root open={oppen} onOpenChange={stang}>
      <Dialog.Portal>
        <Dialog.Overlay
          data-appar-kort-sloja={flytande ? "" : undefined}
          className={cx(
            "fixed inset-x-0 top-0 z-(--z-scrim)",
            // ⛔ cllp/lifehub.app#1351: med kortet tonas sidan bakom ned LITE, hela vägen ned (raden ligger ovanpå, `--z-chrome`).
            flytande ? "bottom-0 bg-scrim/50" : cx("bg-scrim", arkOvanforRad),
            "md:bottom-0 md:top-[calc(var(--safe-top)+var(--topbar-height))]",
          )}
        />
        <Dialog.Content
          id="ops-appar-ark"
          data-appar-ark=""
          data-appar-kort={flytande ? "" : undefined}
          data-rorelse={reducerad ? "reducerad" : "normal"}
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            // Första knappen är handtaget. Dess fokusring är den tomma rutan, se filhuvudet.
            e.preventDefault();
          }}
          onPointerDownOutside={(e) => {
            if (arKrom(e.target)) e.preventDefault();
          }}
          onFocusOutside={(e) => {
            if (arKrom(e.target)) e.preventDefault();
          }}
          onPointerDown={(e) => {
            const tanger = /** @type {HTMLElement} */ (e.target).closest?.("[data-ark-handtag]");
            if (!tanger) return;
            drag.current = { y: e.clientY, dy: 0 };
            setDragY(0);
            e.currentTarget.setPointerCapture?.(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            const dy = Math.max(0, e.clientY - drag.current.y);
            drag.current.dy = dy;
            if (!reducerad && smal) setDragY(dy);
          }}
          onPointerUp={() => {
            if (drag.current && drag.current.dy > 72) stang(false);
            drag.current = null;
            setDragY(0);
          }}
          style={{ ...(dragY > 0 ? { transform: `translateY(${dragY}px)` } : {}), ...(flytande && ursprung !== null ? { transformOrigin: `${ursprung}px 100%` } : {}) }}
          className={cx(
            "fixed flex flex-col outline-none",
            arkHyllaZ,
            // ⛔ KORTET (cllp/lifehub.app#1351): luft mot sidorna som raden (`1rem`), rundat runt om, och lika långt ovanför kapseln som kapseln står
            // ovanför skärmens kant. Kapselns överkant är `--safe-bottom + --bottom-nav-h - --bottom-nav-lyft / 2` från underkanten och luften under
            // den `--safe-bottom + --bottom-nav-lyft / 2`, så kortets underkant är summan. Ingen rak kant och inget band.
            flytande
              ? "max-md:inset-x-[calc(1rem+var(--safe-left))] max-md:bottom-[calc(var(--bottom-nav-h)+2*var(--safe-bottom)+var(--spelrad-h,0px))] max-md:max-h-[min(30rem,60dvh)] max-md:rounded-card max-md:border max-md:border-line max-md:bg-surface max-md:shadow-lg md:border-line md:bg-surface md:shadow-lg"
              : cx(radBehallare({ ark: true }), "inset-x-0 max-h-[min(30rem,70dvh)]", arkOvanforRad),
            "md:inset-x-auto md:bottom-auto md:left-1/2 md:top-[calc(var(--safe-top)+var(--topbar-height)+0.5rem)] md:w-[28rem] md:max-w-[calc(100vw-2rem)] md:-translate-x-1/2 md:rounded-b-card md:border",
            !reducerad && "motion-safe:transition-transform motion-safe:duration-200",
          )}
        >
          <Dialog.Title className="sr-only">{t("titel")}</Dialog.Title>
          <div className="relative flex min-h-11 items-center justify-end px-3">
            <button
              type="button"
              data-ark-handtag=""
              tabIndex={-1}
              aria-label={t("handtag")}
              className="absolute top-2 left-1/2 inline-flex h-11 w-16 -translate-x-1/2 cursor-grab items-center justify-center focus-visible:outline-none md:hidden"
            >
              <span aria-hidden="true" className="h-1 w-9 rounded-full bg-line-strong" />
            </button>
            {personligaVerktyg && !anpassar ? <button type="button" className="relative z-(--z-base) inline-flex min-h-11 items-center rounded-base px-2 text-etikett font-semibold text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" onClick={() => setAnpassar(true)}>{t("anpassa")}</button> : null}
            {farAndra && !personligaVerktyg ? (
              /* vantar-ej: ordningen ritas direkt (hallen) och ställs tillbaka med ett fel om onOrdning avslås, se spara() */
              <button
                type="button"
                onClick={() => (ordnar ? stangOrdning() : oppnaOrdning())}
                className="relative z-(--z-base) inline-flex min-h-11 items-center rounded-base px-2 text-etikett font-semibold text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {ordnar ? t("klar") : t("bytOrdning")}
              </button>
            ) : null}
          </div>
          <div data-appar-kort-innehall={flytande ? "" : undefined} className={cx("min-h-0 flex-1 px-3 pb-4", anpassar ? "flex flex-col overflow-hidden" : "overflow-auto")}>
            {/* ⛔ Felet med ramverkets felfärg och etikettstorlek, som TALK:s och fältens fel (0.104.0). Förut stod det ostylat. */}
            {fel ? <p role="alert" data-appar-ark-fel="" className="m-0 pb-2 text-etikett text-danger">{fel}</p> : null}
            {anpassar && personligaVerktyg ? <PersonligaVerktygForm key={personligaVerktyg.omfattning} val={personligaVerktyg} sprak={sprak} onKlar={() => setAnpassar(false)} /> : <>
            {!grupp ? <OpsVantar text={t("hamtar")} /> : null}
            {grupp && allaRader.length === 0 ? <p data-appar-ark-tom="">{t("inga")}</p> : null}
            <ul
              ref={helaNamn}
              aria-label={ordnar ? t("ordning") : t("lista")}
              role={ordnar ? "listbox" : "list"}
              className={cx("-mx-2 my-0 grid list-none grid-cols-4 gap-x-1 gap-y-2 p-0 md:mx-0", ordnar && "touch-none select-none")}
              onPointerDown={ordnar ? borja : undefined}
              onPointerMove={ordnar ? under : undefined}
              onPointerUp={ordnar ? slapp : undefined}
              onPointerCancel={ordnar ? avbrytPek : undefined}
            >
              {visade.map((rad, index) =>
                ordnar ? (
                  <OrdnaRuta
                    key={rad.id}
                    rad={rad}
                    sprak={sprak}
                    flyttaEtikett={t("flytta")}
                    vansterEtikett={`${t("vanster")}, ${text(rad.namn, sprak)}`}
                    hogerEtikett={`${t("hoger")}, ${text(rad.namn, sprak)}`}
                    forst={index === 0}
                    sist={index === visade.length - 1}
                    drar={drar === rad.id}
                    mal={mal === rad.id}
                    onFlytta={(steg) => flytta(rad.id, steg)}
                  />
                ) : (
                  <li key={rad.id} className="min-w-0">
                    {personligaVerktyg && "post" in rad && rad.post ? (
                      <VerktygArkRuta rad={rad} post={/** @type {import("../lib/nav.js").NavPost} */ (rad.post)} poster={rutansPoster(rad)} sprak={sprak} badgeText={t("nya")} onOppna={(e) => ga(rad.href, e)} />
                    ) : (
                    <ArkRuta
                      rad={rad}
                      sprak={sprak}
                      installningarEtikett={t("installningar")}
                      poster={rutansPoster(rad)}
                      onOppna={(e) => ga(rad.href, e)}
                      onInstallningar={harInstallningar(rad) ? (e) => ga(medInstallningslage(rad.href), e) : undefined}
                    />
                    )}
                  </li>
                ),
              )}
              <li className="min-w-0">
                <a
                  href={allaHref}
                  onClick={(e) => ga(allaHref, e)}
                  className={rutaKlass()}
                >
                  <span aria-hidden="true" className={ikonLada()}>
                    <HubIkon size={24} />
                  </span>
                  <span data-verktygsnamn="" className="line-clamp-2 w-full">{t("allaAppar")}</span>
                </a>
              </li>
            </ul>
            </>}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * Rutan i ordningsläget. Den är inte en knapp: pilknapparna inuti får inte
 * ligga i en knapp. Piltangenter och knapparna flyttar ett steg. Själva rutan
 * dras via pekarhändelser på listan.
 *
 * @param {object} props
 * @param {{ id: string, href: string, ikon: unknown, namn: { sv: string, en: string } }} props.rad
 * @param {string} props.sprak
 * @param {string} props.flyttaEtikett
 * @param {string} props.vansterEtikett
 * @param {string} props.hogerEtikett
 * @param {boolean} props.forst
 * @param {boolean} props.sist
 * @param {boolean} props.drar
 * @param {boolean} props.mal
 * @param {(steg: number) => void} props.onFlytta
 */
function OrdnaRuta({ rad, sprak, flyttaEtikett, vansterEtikett, hogerEtikett, forst, sist, drar, mal, onFlytta }) {
  const namn = text(rad.namn, sprak);
  return (
    <li
      role="option"
      aria-selected={drar}
      aria-label={namn}
      data-ark-id={rad.id}
      data-ark-drar={drar ? "" : undefined}
      data-ark-mal={mal ? "" : undefined}
      tabIndex={0}
      aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown"
      title={flyttaEtikett}
      onKeyDown={(e) => {
        if (e.target instanceof Element && e.target.closest("[data-ark-pil]")) return;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          onFlytta(1);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          onFlytta(-1);
        }
      }}
      className={cx(rutaKlass(), "relative cursor-grab", drar && "opacity-60", mal && "bg-accent-subtle")}
    >
      <span data-ark-grepp="" aria-hidden="true" className="absolute top-1 right-1 grid grid-cols-2 gap-0.5">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="size-1 rounded-full bg-ink-muted" />
        ))}
      </span>
      <Ikonruta ikon={rad.ikon} vicka />
      <span data-verktygsnamn="" className="line-clamp-2 w-full">{namn}</span>
      <span className="flex w-full justify-center gap-1">
        <button
          type="button"
          data-ark-pil=""
          aria-label={vansterEtikett}
          disabled={forst}
          onClick={() => onFlytta(-1)}
          className={pilKlass()}
        >
          <ChevronVansterIkon size={16} />
        </button>
        <button
          type="button"
          data-ark-pil=""
          aria-label={hogerEtikett}
          disabled={sist}
          onClick={() => onFlytta(1)}
          className={pilKlass()}
        >
          <ChevronHogerIkon size={16} />
        </button>
      </span>
    </li>
  );
}

/**
 * @param {object} props
 * @param {{ id: string, href: string, ikon: unknown, namn: { sv: string, en: string } }} props.rad
 * @param {string} props.sprak
 * @param {string} props.installningarEtikett
 * @param {(e: any) => void} props.onOppna
 * @param {(e: any) => void} [props.onInstallningar] Bara destinationer med riktiga modulinställningar.
 * @param {import("./OpsAtgardsblad.jsx").Atgard[]} props.poster Menyn vid långtryck (`rutmeny`). Tom: långtrycket går till inställningarna, som förut.
 */
function ArkRuta({ rad, sprak, installningarEtikett, onOppna, onInstallningar, poster }) {
  const namn = text(rad.namn, sprak);
  // ⛔ #1340: ETT LÅNGTRYCK, EN KROK. Rutan hade en egen timer, och utan synlig hållning, haptik eller Shift+F10. Nu är det `useLangtryck`: samma hålltid som överallt,
  // klicket efter släppet sväljs, rutan trycks in medan den hålls och högerklick öppnar inställningarna. Musen håller inte in (`utanMus`): den har högerklick.
  const direkt = poster.length === 0 ? onInstallningar : undefined;
  const lang = useLangtryck({ onLangtryck: direkt ? () => direkt(null) : null, hogerklick: true, utanMus: true, haptik: true });
  const meny = useRadMeny({ namn, poster });
  return (
    <>
    <a
      href={rad.href}
      data-ark-id={rad.id}
      aria-label={namn}
      title={direkt ? installningarEtikett : undefined}
      aria-keyshortcuts={meny.aktiv ? "Shift+F10" : lang.kortkommando}
      {...(meny.aktiv ? meny.props : lang.handelser)}
      onKeyDown={(e) => {
        // Shift+Enter är ramverkets äldre tangent för rutan och står kvar bredvid Shift+F10.
        if (onInstallningar && e.key === "Enter" && e.shiftKey) {
          e.preventDefault();
          onInstallningar(e);
          return;
        }
        (meny.aktiv ? meny.props : lang.handelser).onKeyDown?.(e);
      }}
      onClick={(e) => {
        // `onClickCapture` i kroken har redan svalt klicket efter ett långtryck.
        onOppna(e);
      }}
      className={direkt || meny.aktiv ? `${rutaKlass()} ${LANGTRYCK_KLASS} ${LANGTRYCK_SYNS}` : rutaKlass()}
    >
      <Ikonruta ikon={rad.ikon} />
      <span data-verktygsnamn="" className="line-clamp-2 w-full">{namn}</span>
    </a>
    {meny.meny}
    </>
  );
}

/**
 * Ett av personens verktyg i bladet (0.329.0, lifehub.app#1349): räknaren och långtrycket som verktyget har på varje annan yta.
 *
 * ⛔ CP 2026-12-15: "Räknare på alla verktyg, överallt, där verktyget har en", och långtryck på ett verktyg öppnar dess "Ny …". Därför ritar rutan
 * postens `badge`, och ett långtryck gör det postens `skapa` eller `langtryck` säger (`useVerktygGenvag`), samma som i bubblan och på sidan Verktyg.
 * ⛔ INGET LÅNGTRYCK TILL INSTÄLLNINGARNA HÄR: CP ville ha "nytt" "istället för en inställning", och ett verktyg utan något att skapa har inget
 * långtryck. Inställningarna nås inne i verktyget (kugghjulet). Utan `personligaVerktyg` ritar bladet `ArkRuta` som förut.
 *
 * @param {object} props
 * @param {{ id: string, href: string, ikon: unknown, namn: { sv: string, en: string } }} props.rad
 * @param {import("../lib/nav.js").NavPost} props.post
 * @param {string} props.sprak
 * @param {string} props.badgeText
 * @param {(e: any) => void} props.onOppna
 * @param {import("./OpsAtgardsblad.jsx").Atgard[]} props.poster Menyn vid långtryck (`rutmeny`), bara på ett verktyg utan "Ny …".
 */
function VerktygArkRuta({ rad, post, sprak, badgeText, onOppna, poster }) {
  const namn = text(rad.namn, sprak);
  const genvag = useVerktygGenvag({ skapa: post.skapa, langtryck: post.langtryck, label: namn });
  // ⛔ "Ny …" VINNER (CP 2026-12-15): menyn ges bara den ruta som inte har något långtryck alls, så att inget byter betydelse.
  const meny = useRadMeny({ namn, poster: genvag.aktiv ? [] : poster });
  return (
    <>
    <a
      href={rad.href}
      data-ark-id={rad.id}
      {...genvag.handelser}
      data-skapa-genvag={genvag.aktiv && !post.langtryck ? post.skapa ?? undefined : undefined}
      data-langtryck={genvag.aktiv && post.langtryck ? "" : undefined}
      aria-keyshortcuts={meny.aktiv ? "Shift+F10" : genvag.kortkommando}
      {...meny.props}
      onClick={(e) => {
        genvag.tryckt();
        onOppna(e);
      }}
      className={cx(rutaKlass(), "relative", genvag.klass, meny.aktiv && cx(meny.klass, LANGTRYCK_SYNS))}
    >
      <Ikonruta ikon={rad.ikon} />
      <span data-verktygsnamn="" className="line-clamp-2 w-full">{namn}</span>
      {/* ⛔ MÄRKET STÅR SIST I LÄNKEN, så att länkens namn blir "Inkorg 3 nya" och inte "3 nya Inkorg" (källans ordning, som på sidan Verktyg).
          Det ritas på ikonrutans övre högra hörn: rutan är 48 px och centrerad, och `py-2` är dess överkant. */}
      {typeof post.badge === "number" && post.badge > 0 ? (
        <span data-verktyg-marke="" className="pointer-events-none absolute top-1 left-[calc(50%+0.875rem)]">
          <OpsCountBadge count={post.badge} text={badgeText} placement="inline" />
        </span>
      ) : null}
    </a>
    {meny.meny}
    </>
  );
}

/** @param {{ ikon: unknown, vicka?: boolean }} props */
function Ikonruta({ ikon, vicka = false }) {
  return (
    <span aria-hidden="true" className={cx(ikonLada(), vicka && "animate-vicka")}>
      {/** @type {import("react").ReactNode} */ (ikon)}
    </span>
  );
}

/**
 * Huvudet och bottenraden ligger utanför dialogen med flit: de ska synas och gå
 * att trycka på medan arket är öppet.
 * @param {EventTarget | null} mal
 */
function arKrom(mal) {
  return mal instanceof Element && Boolean(mal.closest("header, [data-ops-bottenrad]"));
}

function rutaKlass() {
  return cx(
    "flex min-h-11 w-full flex-col items-center gap-1 rounded-base py-2 text-center text-liten text-ink",
    "hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
  );
}

function ikonLada() {
  return "flex size-12 items-center justify-center rounded-xl bg-raised text-ink [&_svg]:size-6";
}

function pilKlass() {
  return "inline-flex size-11 items-center justify-center rounded-full text-ink hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40";
}

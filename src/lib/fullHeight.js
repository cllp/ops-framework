import { useEffect, useState } from "react";

/**
 * Höjden ut till bottenraden (eller skärmens underkant), mätt och räknad i CSS.
 *
 * ══ ⛔ VARFÖR DEN FINNS, OCH VARFÖR DEN INTE ÄR EN KLASS ════════════════
 *
 * En yta som ska rulla i sig själv i stället för att rulla sidan måste veta hur
 * hög den får vara. `flex-1 min-h-0` räcker när ytan bor i en kolumn med känd
 * höjd, vilket den gör i SessionStudio. I en app där skalet rullar dokumentet
 * finns ingen sådan förälder: ytan sitter mitt på en sida och vet ingenting om
 * var den hamnade.
 *
 * ⛔ DÄRFÖR MÄTS BÅDA KANTERNA, var ytan börjar och var den får sluta, och
 * läggs i två CSS-variabler. Höjden räknas sedan i klassen, så att `min-h-60`
 * fortfarande kan vara ett golv som en inline-höjd hade kört över.
 *
 * ⛔ DE MÄTS OM NÄR NÅGON AV KANTERNA KAN HA FLYTTAT, inte bara vid mount. Varför
 * står vid `useFullHeight`, och händelsen som gjorde det nödvändigt (0.32.1) står
 * vid `FULL_HEIGHT_CLASSES`.
 *
 * ══ ⛔ EN DELAD HOOK OCH INTE TVÅ KOPIOR ═══════════════════════════════
 *
 * Kalendern fick det här först. När listan behövde samma sak (CP 2026-09-22:
 * "filterraden är fast i kalendervyn men den scrollar i listvyn, låt listvyn
 * fungera precis som kalendervyn") fanns två vägar: kopiera tjugo rader, eller
 * flytta dem hit. En kopia hade glidit isär första gången någon rättade den ena,
 * och den rättelsen hade inte synts på den andra sidan förrän någon jämförde dem.
 */

/**
 * Klassraderna som räknar höjden ur de två uppmätta talen.
 *
 * ══ ⛔ 0.32.1: INGEN VIEWPORT-ENHET I HÖJDEN, OCH VARFÖR ════════════════
 *
 * CP 2026-09-30, två skärmbilder från telefonen: "Kalender och idag går inte
 * ända ner utan huggs av i botten." Innehållet slutade långt ovanför
 * bottenraden, ett kort i Idag klipptes rakt av och veckoraden i Kalender
 * klipptes horisontellt.
 *
 * Rotorsaken var två antaganden i samma uttryck, `calc(100svh - topp - rad -
 * säker yta - 1.5rem)`:
 *
 *   1. `svh` ÄR DEN MINSTA VYHÖJDEN, men bottenraden är `fixed bottom-0` och
 *      följer den VERKLIGA kanten. När Safaris verktygsfält fälls in växer den
 *      synliga ytan och raden flyttar ner, medan `100svh` står still: ytan
 *      slutade för tidigt. I hemskärmsläget kan `svh` dessutom skilja sig från
 *      den synliga höjden med de säkra zonerna. Mätt i diagnosen: 107 och 104 px
 *      mellan ytan och raden i stället för 23.
 *   2. TOPPEN MÄTTES BARA VID MOUNT OCH RESIZE. Försvann en rad ovanför ytan
 *      (en banner, ett filter) låg talet kvar för högt. Mätt: 209 px.
 *
 * ⛔ NU RÄKNAS INGENTING UR EN ENHET SOM BESKRIVER FÖNSTRET. Det som mäts är
 * precis det ytan ska nå: bottenradens övre kant om raden syns, annars fönstrets
 * underkant minus den säkra ytan. Ingen enhet kan ha fel åsikt om var raden
 * sitter när det är raden själv som mäts.
 *
 * ⛔ `--fullhojd-botten` ÄR REDAN BOTTENRADEN OCH DEN SÄKRA YTAN. Därför finns
 * ingen `md:`-variant längre: på en dator finns ingen synlig rad, och då är
 * botten fönstrets kant minus den säkra ytan, precis det `md:`-raden räknade förut.
 *
 * ⛔ 0.33.1: YTAN MÖTER RADEN MED 0 PX, OCH LUFTEN LIGGER INUTI RULLYTAN.
 * CP 2026-09-30 11:50, efter 0.32.1 och en hårduppdatering: "glappet är mindre men
 * kvar", en beige remsa mellan listan och bottenraden. Mätt: exakt 24 px i alla
 * tre lägen, i båda vyerna, och `--safe-bottom` var inte dubbelräknad (gapet var
 * 24 med en säker yta på 34). Remsan var `- 1.5rem` i uttrycket, alltså luften
 * som 0.32.1 bad om med avsikt ("24 px luft som i dag"). Det var arkitektens miss:
 * en luft UTANFÖR ytan är canvas mellan innehållet och raden. Luften ska ligga
 * INUTI ytan (`pb-6` i `OpsScrollArea`, `pb-6` i kalenderns lista), så att sista
 * kortet kan rullas upp ovanför raden men aldrig ligger mot den i vila.
 *
 * ⛔ `-mb-6` ÄR DEN ANDRA HALVAN AV SAMMA UTTRYCK. `OpsView` har egen bottenpadding
 * (0.31.2, CP 2026-09-29 22:33, "Den scrollar liksom upp"): sidan är ytan plus
 * `pb-6` plus `main`s `pb` (radens höjd och den säkra ytan). Drogs `pb-6` inte
 * bort blev sidan högre än fönstret och dokumentet rullade OVANPÅ ytans egen
 * rullning. Förut drogs den bort ur höjden (och blev remsan). Nu tar ytan hela
 * höjden ut till raden och en negativ marginal tar tillbaka samma 1,5 rem ur
 * sidans höjd. Summan är oförändrad: dokumentet är lika högt som fönstret.
 *
 * ⛔ ETT GOLV PÅ `min-h-60`, för den dag ytan hamnar långt ner på en kort sida.
 * Utan det kan uttrycket bli noll eller negativt, och då försvinner innehållet
 * helt i stället för att bli obekvämt litet.
 *
 * ⛔ YTAN RULLAR BARA I HÖJDLED (`overflow-x-hidden`, lifehub.app#1337). Med bara `overflow-y-auto` räknar webbläsaren också sidled som
 * `auto`, och då räckte radlistans klickyta (ett `::after` som når 12 px utanför raden) för att hela Idag gick att dra åt sidan på en
 * telefon, med en vågrät rullningslist under och rubriken avklippt till "ag" (CP:s inspelning 2026-12-15, v1.0.1945). Ett svep på en rad
 * som inte går att bocka av flyttade då hela listan i stället för ingenting.
 */
export const FULL_HEIGHT_CLASSES = [
  "overflow-y-auto overflow-x-hidden overscroll-contain",
  "h-[calc(var(--fullhojd-botten)_-_var(--fullhojd-topp)_+_var(--fullhojd-under,0px))]",
  "mb-[calc(-1.5rem_-_var(--fullhojd-under,0px)_-_var(--fullhojd-plus,0px))]",
  "min-h-60",
].join(" ");

/**
 * ⛔ LUFTEN INUTI YTAN, med den flytande raden (cllp/lifehub.app#1351). `pb-6` som förut, plus sträckan ytan går in under kapslarna
 * (`--fullhojd-under`, 0 med den klassiska raden) och den flytande plusknappen när den syns (`--fullhojd-plus`, 0 på datorn), så att sista
 * raden går att rulla fram ovanför dem. Delad av `OpsScrollArea` och kalenderns lista, så att de inte räknar olika.
 */
export const FULL_HEIGHT_LUFT = "pb-[calc(1.5rem_+_var(--fullhojd-under,0px)_+_var(--fullhojd-plus,0px)_+_var(--talk-reserv-botten))]";

/**
 * `data-rullad` på en rullyta medan den inte står överst. Delad av `OpsScrollArea` och kalenderns lista (`.ops-tona` i `tokens.css`, cllp/lifehub.app#1351).
 * @param {HTMLElement} el
 */
export function markeraRullad(el) {
  if (el.scrollTop > 0) el.setAttribute("data-rullad", "");
  else el.removeAttribute("data-rullad");
}

/** Reservvärde när inget går att mäta (SSR, jsdom före mount): en telefonhöjd, så att uttrycket aldrig blir tomt. */
const RESERV_BOTTEN = 800;

/**
 * Hur många pixlar en pågående CSS-övergång ännu ska flytta noden i höjdled: slutvärdet minus värdet just nu. 0 utan övergång.
 *
 * ⛔ YTAN VÄXER INNAN RADERNA HAR GÅTT KLART (cllp/lifehub.app#1472). Toppraden ger tillbaka sin plats med en övergång. Mättes bara läget just nu växte
 * ytan först när övergången var slut, och under tiden stod en tom remsa på 56 px längst ned som sedan fylldes i ett ryck (mätt i den byggda appen).
 * @param {Element | null} nod
 * @param {"margin-bottom" | "transform"} egenskap
 * @returns {number}
 */
function kvarAttFlytta(nod, egenskap) {
  if (!nod || typeof nod.getAnimations !== "function") return 0;
  const overgang = nod.getAnimations().find((a) => "transitionProperty" in a && a.transitionProperty === egenskap);
  const ramar = overgang?.effect instanceof KeyframeEffect ? overgang.effect.getKeyframes() : [];
  const slut = ramar[ramar.length - 1];
  if (!slut) return 0;
  const nu = getComputedStyle(nod);
  const kvar = egenskap === "transform" ? forskjutning(String(slut.transform)) - forskjutning(nu.transform) : parseFloat(String(slut.marginBottom)) - parseFloat(nu.marginBottom);
  return Number.isFinite(kvar) ? kvar : 0;
}

/**
 * Hur långt en `transform` har flyttat noden i höjdled.
 * @param {string} transform
 */
function forskjutning(transform) {
  return transform && transform !== "none" && typeof DOMMatrixReadOnly === "function" ? new DOMMatrixReadOnly(transform).m42 : 0;
}

/**
 * Bottenraden, om den finns och SYNS. `OpsBottomNav` är `md:hidden`, så på en
 * dator finns noden men har ingen yta: då räknas den som frånvarande.
 *
 * ⛔ EN RAD SOM GLIDIT UNDAN RÄKNAS PÅ SIN PLATS (`undan`, cllp/lifehub.app#1472). Ytan går då ända ned till fönstrets kant, som med den flytande raden,
 * och bär radens höjd som luft inuti sig. Räknades raden som borta slutade ytan vid den säkra zonen (34 px tom remsa på en iPhone), och luften under
 * sista raden krympte så att listan hoppade i sitt slut och det flytande plusset låg över sista raden.
 * @returns {{ top: number, flytande: boolean, undan: boolean } | null} Radens överkant, om den är den flytande och om den har glidit undan.
 */
function synligBottenrad() {
  const nav = document.querySelector("nav[data-ops-bottenrad]");
  if (!nav) return null;
  const r = nav.getBoundingClientRect();
  if (r.height <= 0) return null;
  const stil = getComputedStyle(nav);
  if (stil.display === "none") return null;
  // Också medan raden är på väg tillbaka: ytan krymper när raden är framme, inte före, annars syns en tom remsa där den ska stå.
  const undan = nav.closest("[data-ops-skroll-dold]") !== null || kvarAttFlytta(nav, "transform") !== 0;
  return { top: r.top - forskjutning(stil.transform), flytande: undan || arFlytande(nav), undan };
}

/**
 * Är bottenraden den flytande (kapslarna, cllp/lifehub.app#1351)? Då ligger den OVANPÅ sidan, och ytan går ända ned till fönstrets kant.
 * @param {Element} nav
 */
function arFlytande(nav) {
  return nav.hasAttribute("data-flytande-navigering");
}

/**
 * Skalets spelrad (0.102.0), om den syns. Den ligger fast ovanför bottenraden (på en dator längst ned), och en yta som slutar vid
 * bottenraden hade haft sina nedersta rader under den (granskningen av PR 366, varv 2, MÅSTE 1).
 * Följer spelraden med när bottenraden glider undan räknas platsen den är på väg till (#1472).
 * @returns {{ top: number } | null}
 */
function synligSpelrad() {
  const rad = document.querySelector("[data-ops-spelrad]");
  if (!rad) return null;
  const r = rad.getBoundingClientRect();
  return r.height > 0 ? { top: r.top + Math.max(0, kvarAttFlytta(rad.closest("[data-ops-spelrad-ruta]"), "transform")) } : null;
}

/**
 * Den säkra ytan i botten i pixlar. `--safe-bottom` är `env(...)`, och ett
 * `env()` i en egen egenskap går inte att läsa som ett tal ur
 * `getComputedStyle`: därför mäts den som höjden på en osynlig låda.
 * @returns {number}
 */
function sakerBotten() {
  const d = document.createElement("div");
  d.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;width:0;height:var(--safe-bottom,0px)";
  document.body.appendChild(d);
  const h = d.getBoundingClientRect().height || 0;
  d.remove();
  return h;
}

/**
 * Mäter var ytan börjar och var den får sluta, och ger stilen som bär talen.
 *
 * ⛔ TOPPEN ÄR DOKUMENTETS OFFSET OCH INTE RUTANS. `getBoundingClientRect().top`
 * ensamt är avståndet till fönstrets överkant PRECIS NU, och en höjd räknad ur
 * det växer med lika mycket som sidan rullas: då blir sidan längre, går att
 * rulla längre, och ytan växer igen. Med `scrollY` adderat är talet detsamma
 * oavsett när mätningen sker. Botten är bottenradens kant, som är `fixed` och
 * alltså också oberoende av rullningen.
 *
 * ⛔ OMMÄTS VID ALLT SOM FLYTTAR NÅGON AV KANTERNA:
 *   - `resize` och `orientationchange` (fönstret, en vriden telefon, Safaris
 *     verktygsfält som fälls in eller ut),
 *   - `visualViewport` `resize` och `scroll` (verktygsfältet och zoomen på iOS,
 *     där fönstrets egen `resize` inte alltid kommer),
 *   - en `ResizeObserver` på föräldern, `offsetParent`, `main`, dokumentets
 *     kropp och syskonen ovanför. Det är den som fångar en banner eller ett
 *     filter som försvinner OVANFÖR ytan (0.32.1: 209 px för högt utan den).
 *
 * ⛔ EN MÄTNING PER BILDRUTA (`requestAnimationFrame`). Ytans egen nya höjd
 * ändrar kroppens höjd, och observatören svarar då med en mätning till. Den ger
 * samma tal och därmed ingen ny rendering, men utan ramen kunde ett tal som
 * pendlar en pixel bli en slinga inom samma bildruta.
 *
 * @param {{ current: HTMLElement | null }} ref Elementet som ska rulla.
 * @returns {import("react").CSSProperties} Sätts som `style` på samma element.
 */
export function useFullHeight(ref) {
  const [mat, setMat] = useState(() => ({
    topp: 0,
    botten: typeof window !== "undefined" && window.innerHeight > 0 ? window.innerHeight : RESERV_BOTTEN,
    under: 0,
    rad: false,
  }));

  // ⛔ ELEMENTET, INTE BARA REF-OBJEKTET (#525). Granskningen av PR 524 (0.190.0): ett `key` bytte elementet under hooken, ref-objektet var detsamma,
  // och mätningen och observatörerna satt kvar på det gamla, urkopplade elementet. Gästens telefonsida blev 965 px hög i 844. Nu läses `ref.current`
  // efter varje rendering, och ett nytt element startar om mätningen (`fullhojd-elementbyte-525.test.jsx`).
  const [el, setEl] = useState(/** @type {HTMLElement | null} */ (null));
  useEffect(() => {
    if (ref.current !== el) setEl(ref.current);
  });

  useEffect(() => {
    if (!el || typeof window === "undefined") return undefined;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      // Är toppraden på väg undan räknas toppen den ger när den är framme. På väg tillbaka räknas läget nu, och ytan krymper när raden är framme (#1472).
      const uppat = Math.min(0, kvarAttFlytta(document.querySelector("[data-ops-topprad]"), "margin-bottom"));
      const topp = Math.max(0, Math.round(rect.top + (window.scrollY || 0) + uppat));
      const rad = synligBottenrad();
      const fonster = window.innerHeight || window.visualViewport?.height || RESERV_BOTTEN;
      const spelrad = synligSpelrad();
      // ⛔ Ytan slutar vid det som ligger högst av bottenraden och spelraden. `main` har spelradens höjd i sin nedre utfyllnad,
      // så dokumentet blir fortfarande exakt fönstrets höjd och rullar inte ovanpå ytans egen rullning.
      // Har bottenraden glidit undan har spelraden tagit dess plats, och då är det bara den som tar slut på ytan (#1472).
      const kant = Math.min(rad?.undan && spelrad ? Infinity : rad ? rad.top : fonster - sakerBotten(), spelrad ? spelrad.top : Infinity);
      const botten = Math.max(0, Math.round(kant));
      // ⛔ DEN FLYTANDE RADEN LIGGER OVANPÅ (cllp/lifehub.app#1351). CP 2026-12-15: "Man skall alltså scrolla hela vägen ner bakom." Ytan
      // går då ända ned till fönstrets kant, `under` px förbi radens överkant, och bär samma sträcka som luft inuti sig (`FULL_HEIGHT_LUFT`).
      // `--fullhojd-botten` står kvar på radens överkant: chatten och gästens yta räknar sin höjd ur den och har ett skrivfält i botten,
      // som inte ska hamna bakom kapslarna. En spelrad är täckande, och då slutar ytan ovanför den som förut.
      const under = rad && rad.flytande && !spelrad ? Math.max(0, Math.round(fonster - botten)) : 0;
      const harRad = rad !== null;
      setMat((f) => (f.topp === topp && f.botten === botten && f.under === under && f.rad === harRad ? f : { topp, botten, under, rad: harRad }));
    };

    let ram = 0;
    const planera = () => {
      if (ram) return;
      ram = typeof requestAnimationFrame === "function" ? requestAnimationFrame(() => { ram = 0; measure(); }) : 0;
      if (!ram) measure();
    };

    measure();
    window.addEventListener("resize", planera);
    // Skalet säger till i samma varv som raderna byter läge. Mäts det genast hinner ingen bildruta målas med den gamla höjden (#1472).
    window.addEventListener("ops-layout", measure);
    // ⛔ RADERNA SOM GLIDER UNDAN (cllp/lifehub.app#1472) flyttar toppen utan att någon observerad yta byter storlek. Skalet säger till när läget byts
    // (`meddelaFullhojdsLayout`), och här mäts igen när övergången är slut eller avbruten. Utan rörelse (reduced motion) räcker skalets besked.
    const overgick = (/** @type {Event} */ e) => {
      if (e.target instanceof Element && e.target.matches("[data-ops-topprad],[data-ops-bottenrad],[data-ops-spelrad-ruta]")) planera();
    };
    document.addEventListener("transitionend", overgick, true);
    document.addEventListener("transitioncancel", overgick, true);
    window.addEventListener("orientationchange", planera);
    const vv = window.visualViewport;
    vv?.addEventListener("resize", planera);
    vv?.addEventListener("scroll", planera);

    /** @type {ResizeObserver | null} */
    let obs = null;
    if (typeof ResizeObserver === "function") {
      obs = new ResizeObserver(planera);
      const bevakade = new Set(/** @type {(Element | null)[]} */ ([el.parentElement, el.offsetParent, el.closest("main"), document.body]));
      for (let s = el.previousElementSibling; s; s = s.previousElementSibling) bevakade.add(s);
      for (const b of bevakade) if (b) obs.observe(b);
    }

    return () => {
      window.removeEventListener("resize", planera);
      window.removeEventListener("ops-layout", measure);
      document.removeEventListener("transitionend", overgick, true);
      document.removeEventListener("transitioncancel", overgick, true);
      window.removeEventListener("orientationchange", planera);
      vv?.removeEventListener("resize", planera);
      vv?.removeEventListener("scroll", planera);
      obs?.disconnect();
      if (ram && typeof cancelAnimationFrame === "function") cancelAnimationFrame(ram);
    };
  }, [el]);

  /*
   * ⛔ Kastad till `CSSProperties`, eftersom TypeScript inte känner till egna
   * CSS-variabler i ett stilobjekt. Det är typsystemets lucka och inte en
   * osäkerhet: webbläsaren tar emot variablerna som vilken deklaration som helst.
   */
  return /** @type {import("react").CSSProperties} */ ({
    "--fullhojd-topp": `${mat.topp}px`,
    "--fullhojd-botten": `${mat.botten}px`,
    "--fullhojd-under": `${mat.under}px`,
    // ⛔ DET FLYTANDE PLUSSET (cllp/lifehub.app#1352). Medan det syns lägger skalets `main` dess höjd på sin nedre utfyllnad (under 768 px, där
    // bottenraden finns), och ytan drog inte bort den: dokumentet blev 72 px högre än fönstret och rullade ovanpå ytans egen rullning. På en
    // telefon flyttade det sidan med verktygsraden 50 till 70 px upp och ned medan man rullade listan långsamt (CP:s inspelning 2026-12-15,
    // Kalenderns månadslista). Nu dras höjden bort ur ytans marginal och läggs som luft inuti den, så att sista raden kommer fram ovanför plusset.
    "--fullhojd-plus": mat.rad ? "var(--flytande-skapa-h, 0px)" : "0px",
  });
}

/** Säger till ytorna att mäta om. Skalet anropar den när raderna glider undan eller kommer tillbaka: då byter ingen observerad yta storlek (#1472). */
export function meddelaFullhojdsLayout() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("ops-layout"));
}

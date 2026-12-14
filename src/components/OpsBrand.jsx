import { cx } from "../lib/cx.js";
import { gruppRutaKlass } from "../lib/radKlass.js";

/**
 * Märket i skalet: TEXT, inte en bild (0.31.0).
 *
 * ══ ⛔ CP 2026-09-29: "VI TAR BORT BILDER, KÖR MED TEXT" ═══════════════════
 *
 * "Font: Glacial Indifference Regular. Colors: Light Gray och Gray Orange. Ha
 * detta både på inloggning och inne i appen. Följ detta exakt." Före 0.31.0
 * var märket fyra webp-bilder (OPS Hub) plus PH.ST-märket i fyra utföranden,
 * med generatorer, vakter och ett bildläge i den här komponenten. De är
 * borta. Det som finns kvar är text i två rader och ett monogram, och allt
 * som gör att det ser ut som CP:s förlaga är tokens (`tokens/tokens.css`,
 * `--marke-*`, `--font-marke`, `--color-marke-accent`), aldrig en literal här.
 *
 *   Utfälld (180 px, panelens innehållsbredd):   Infälld / mobil (40 px):
 *
 *        O P S  H U B                              ┌────┐
 *   C L A E S  P H I L I P  S T A I G E R  A B     │ OH │
 *                                                   └────┘
 *
 * Rad 1 är `namn`: första ordet ljusgrått (`ink`), andra ordet gråorange
 * (`marke-accent`). Rad 2 är `undertext`: appens eller gruppens namn, mindre,
 * ljusgrå. Båda är versaler med spärrning mätt i CP:s bild (`cp-utfalld.webp`),
 * se CHANGELOG 0.31.0 och tokenkommentaren för hur.
 *
 * ── ⛔ #203: OH OCH GRUPPEN, INTE OH ELLER GRUPPEN ─────────────────────────
 *
 * CP 2026-09-30: "OH kvarstår (plattformskoncept OPS HUB). Bredvid OH: aktivt
 * gruppnamn (max ~20 tecken, truncate) så det är tydligt vilken grupp man
 * jobbar i. Desktop infällt grupper-panel: OH | Travel (inte byta ut OH mot
 * gruppbokstäver). [...] Appnamn (Bolag Ops) ≠ OH ≠ grupp, tre lager." Den
 * infällda panelen visade bara monogrammet OH, så man såg inte vilken grupp
 * man arbetade i förrän panelen fälldes ut. Nu står OH kvar OCH gruppens namn
 * bredvid (`data-marke="gruppnamn"`), avkortat i CSS vid ungefär 20 tecken
 * (`max-w-[calc(20ch+20*spärrningen)]`, `truncate`), med hela namnet i `title` och
 * i skärmläsartexten. OH byts aldrig mot gruppens bokstäver: gruppens märke är
 * remsans och gruppväxlarens, inte märkets. Utfälld och på telefon är det som
 * förut (rad 2 respektive bara gruppmärket): tre rader som tävlar om 56 px är
 * det CP bad oss undvika.
 *
 * ── Rörelse och placering, som SessionStudio (`AppHeader.jsx:174-193`) ───
 *
 * Med `panelInfalld` (skalet skickar den när `grupper` finns) ritas BÅDA
 * formerna alltid, och växlingen är en opacity-crossfade på 200 ms, aldrig
 * mount/unmount (samma lärdom som `AppSidebar.jsx:13-16`: en nod som kommer
 * och går ur DOM:en trasslar layouten i samma tick som opaciteten hade kunnat
 * sköta ensam). Rutan är 180 px från `md` när panelen är utfälld, annars 40 px,
 * och står över panelens INNEHÅLLSBREDD (`--panel-kant` in från panelens kant),
 * så ordmärkets mittlinje är kortens mittlinje och monogramrutan är exakt en
 * remsruta (`gruppRutaKlass`, samma funktion som remsan). Utan `panelInfalld`
 * (mobil eller en app utan grupper): monogramrutan under `md`, ordmärket från `md`.
 *
 * ⛔ SPÄRRNINGEN LÄGGER ETT TOMT AVSTÅND EFTER SISTA BOKSTAVEN. Utan
 * kompensation hamnar den synliga texten en halv spärrning till vänster om
 * mitten, och CP:s krav är att mittlinjerna stämmer inom 1 px. Därför bär varje
 * rad lika mycket `padding-left` som den har spärrning.
 *
 * ── ⛔ BILDEN, NÄR HUBBEN HAR EN (cllp/lifehub.app#1239, CP 2026-12-09) ───────
 *
 * CP 08.05: "Här är det bra om vi använder loggan [LIFE HUB-ordmärket]. Bara när vi skall använda ikoner kör vi LH-loggan."
 * Texten ovan är fortfarande märket för en hubb som inte har någon bild, och det är reservfallet: utan `bild` ritas
 * exakt det som ritades före 0.306.0. Med `bild` byts bara INNEHÅLLET i de två formerna, aldrig deras rutor:
 *
 *   - `bild.logga` ritas i ordmärkets ruta (180 x 40 px, `object-contain`, centrerad som texten) i stället för raderna.
 *   - `bild.ikon` ritas i monogramrutans mått (40 x 40 px, samma rundning som remsans rutor) i stället för monogrammet.
 *     Ingen kant och ingen platta (CP 08.50: "Ingen ikon behöver någon kant"), ikonen är sin egen ruta.
 *
 * En bild per tema, som inloggningen och de publika sidorna (`.ops-ordmarke-ljus` och `.ops-ordmarke-mork` i
 * `tokens.css`, som följer både systemet och temaväxlaren). Den ljusa loggan ritas med `mix-blend-multiply`, som i
 * `PublikMarke`, så att en vit bakgrund i bilden blir toppradens. Ikonen blandas inte: dess ruta är en färg CP valt.
 * Bilderna har `alt=""`, eftersom namnet redan står en gång som `sr-only` (se nedan). Crossfaden, rutornas mått och
 * gruppnamnet bredvid (#203) är desamma med och utan bild.
 *
 * ⛔ PÅ TELEFON VISAS IKONEN, STRECKET OCH GRUPPENS NAMN NÄR HUBBEN HAR EN IKON. 0.31.1 tog bort märket ur mobilhuvudet
 * när `grupper` finns ("Header i mobil skall vi ta bort texten helt"), eftersom texten inte ryms. En ikon på 40 px ryms,
 * och då står den uppe till vänster med gruppens namn bredvid, som i den infällda panelen på dator. Utan `bild.ikon` är
 * mobilhuvudet som förut. Skalet (`OpsAppShell`, `varumarke`) visar länken under `md` bara i det fallet.
 *
 * ── Tillgänglighet ─────────────────────────────────────────────────────────
 *
 * Ordmärket och monogrammet är `aria-hidden` och namnet står EN gång som
 * `sr-only`-text: annars läser en skärmläsare samma märke två gånger (båda
 * formerna finns i DOM:en) och en tredje gång i länkens namn.
 *
 * @typedef {string | { forsta: string, andra?: string }} MarkeNamn
 * @typedef {{ ljus: string, mork: string }} MarkeBildPar En bild per tema: `ljus` visas i ljust tema, `mork` i mörkt.
 * @typedef {{ logga?: MarkeBildPar, ikon?: MarkeBildPar }} MarkeBild
 */

/**
 * Prövar `bild` och kastar med ett namn på det som är fel. Ett halvt par (bara `ljus`) hade gett en tom ruta i det ena temat.
 * @param {unknown} bild
 * @returns {MarkeBild | undefined}
 */
export function provaMarkeBild(bild) {
  if (bild === undefined || bild === null) return undefined;
  if (typeof bild !== "object" || Array.isArray(bild)) {
    throw new Error("OpsBrand: bild är { logga?: { ljus, mork }, ikon?: { ljus, mork } }, där ljus och mork är bildernas adresser.");
  }
  const b = /** @type {Record<string, unknown>} */ (bild);
  for (const nyckel of Object.keys(b)) {
    if (nyckel !== "logga" && nyckel !== "ikon") throw new Error(`OpsBrand: okänd nyckel "${nyckel}" i bild. Giltiga: logga, ikon.`);
  }
  for (const nyckel of /** @type {const} */ (["logga", "ikon"])) {
    const par = b[nyckel];
    if (par === undefined) continue;
    const p = /** @type {Record<string, unknown> | null} */ (typeof par === "object" ? par : null);
    if (!p || typeof p.ljus !== "string" || !p.ljus.trim() || typeof p.mork !== "string" || !p.mork.trim()) {
      throw new Error(`OpsBrand: bild.${nyckel} är { ljus, mork }: en bild per tema, båda adresser.`);
    }
  }
  return /** @type {MarkeBild} */ (b);
}

/**
 * Ett bildpar, en bild per tema. Klasserna `ops-ordmarke-*` (tokens.css) döljer den som inte hör till temat.
 * @param {{ par: MarkeBildPar, className: string, blandaLjus?: boolean }} props
 */
function BildPar({ par, className, blandaLjus = false }) {
  return (
    <>
      <img src={par.ljus} alt="" className={cx("ops-ordmarke-ljus", className, blandaLjus && "mix-blend-multiply")} />
      <img src={par.mork} alt="" className={cx("ops-ordmarke-mork", className)} />
    </>
  );
}

/**
 * Delar ett namn i första ordet och resten. `{ forsta, andra }` används som det är.
 * @param {MarkeNamn} namn
 * @returns {{ forsta: string, andra: string }}
 */
export function delaNamn(namn) {
  if (typeof namn === "object" && namn !== null) {
    return { forsta: String(namn.forsta ?? "").trim(), andra: String(namn.andra ?? "").trim() };
  }
  const ord = String(namn).trim().split(/\s+/).filter(Boolean);
  return { forsta: ord[0] ?? "", andra: ord.slice(1).join(" ") };
}

/**
 * Förvalt monogram: första bokstaven i varje ord ("OPS HUB" blir "OH").
 * @param {string} forsta @param {string} andra
 * @returns {string}
 */
export function standardMonogram(forsta, andra) {
  return [...forsta.split(/\s+/), ...andra.split(/\s+/)]
    .filter(Boolean)
    .map((ord) => [...ord][0].toLocaleUpperCase())
    .join("");
}

/**
 * Ordmärkets två rader. Delas av toppradens ordmärke och inloggningens.
 * @param {{ forsta: string, andra: string, undertext?: string, stor?: boolean }} props
 */
function Rader({ forsta, andra, undertext, stor = false }) {
  return (
    <>
      <span
        data-marke="rad1"
        className={cx(
          "block max-w-full whitespace-nowrap",
          stor ? "text-(length:--marke-storlek-stor)" : "text-(length:--marke-storlek)",
          "tracking-(--marke-sparrning) pl-(--marke-sparrning)",
        )}
      >
        <span className="text-ink">{forsta}</span>
        {andra ? (
          <>
            {" "}
            <span className="text-marke-accent">{andra}</span>
          </>
        ) : null}
      </span>
      {undertext ? (
        <span
          data-marke="rad2"
          className={cx(
            "block max-w-full truncate text-ink",
            stor ? "text-(length:--marke-undertext-stor)" : "text-(length:--marke-undertext)",
            "tracking-(--marke-undertext-sparrning) pl-(--marke-undertext-sparrning)",
          )}
        >
          {undertext}
        </span>
      ) : null}
    </>
  );
}

/**
 * Raderna i sin kolumn: centrerade, i märkets typsnitt, versaler.
 * @param {{ children: import("react").ReactNode, className?: string }} props
 */
function Kolumn({ children, className }) {
  return (
    <span className={cx("flex min-w-0 flex-col items-center justify-center gap-(--marke-radavstand) text-center font-marke leading-none uppercase", className)}>
      {children}
    </span>
  );
}

/**
 * Monogrammet: första bokstaven ljusgrå, resten gråorange.
 * @param {{ tecken: string }} props
 */
function Monogram({ tecken }) {
  const [forsta, ...rest] = [...tecken];
  return (
    <span className="font-marke text-(length:--marke-monogram) leading-none tracking-(--marke-monogram-sparrning) pl-(--marke-monogram-sparrning)">
      <span className="text-ink">{forsta}</span>
      <span className="text-marke-accent">{rest.join("")}</span>
    </span>
  );
}

/**
 * @param {object} props
 * @param {MarkeNamn} [props.namn] Rad 1. Förval "OPS HUB". Första ordet ljusgrått, resten gråorange. Ett objekt `{ forsta, andra }` bestämmer delningen själv.
 * @param {string} [props.undertext] Rad 2: appens eller gruppens namn. Utelämnad: bara rad 1, centrerad lodrätt. ⛔ Skalet sätter den till den aktiva gruppens namn när `grupper` finns och en grupp är vald, och faller annars tillbaka på det här värdet.
 * @param {string} [props.monogram] Tecknen i monogramrutan. Förval: första bokstaven i varje ord i `namn` ("OH").
 * @param {boolean} [props.panelInfalld] Grupp-panelens läge, NÄR `OpsAppShell`s `grupper`-panel finns (skalet sätter den). Given: båda formerna är monterade och växlar med en crossfade på 200 ms i en ruta som är 180 px (utfälld, från `md`) eller 40 px (infälld, alltid under `md`). Utelämnad: monogramrutan under `md`, ordmärket från `md`.
 * @param {"topp" | "stor"} [props.storlek] `"topp"` (förval): toppradens storlek, ryms i 56 px. `"stor"`: inloggningens (rad 1 32 px), bara ordmärket, centrerat, aldrig något monogram.
 * @param {MarkeBild} [props.bild] (0.306.0, cllp/lifehub.app#1239) Hubbens bilder, en per tema: `{ logga?: { ljus, mork }, ikon?: { ljus, mork } }`.
 *   `logga` ritas i ordmärkets ruta (180 x 40 px, `object-contain`, centrerad) i stället för raderna, `ikon` i monogramrutans mått
 *   (40 x 40 px) i stället för monogrammet. `ljus` visas i ljust tema och `mork` i mörkt. Rutorna, crossfaden och gruppens namn
 *   bredvid den infällda formen är oförändrade, och `namn` står kvar som skärmläsarens namn (bilderna har `alt=""`). Telefonens
 *   huvud ändras inte av `bild` (0.306.1, CP 2026-12-09: "telefonen blir exakt som idag"). Utelämnad, eller utan en
 *   av nycklarna: den formen är text som förut. Gäller toppraden; `storlek="stor"` ritar alltid text (inloggningens bild är
 *   `OpsInloggning`s `ordmarke`).
 */
export function OpsBrand({ namn = "OPS HUB", undertext, monogram, panelInfalld, storlek = "topp", bild }) {
  const { forsta, andra } = delaNamn(namn);
  if (!forsta) {
    throw new Error("OpsBrand: namn får inte vara tomt. Märket är text, och utan text är det ingenting att rita. Utelämna propen för förvalet \"OPS HUB\".");
  }
  if (storlek !== "topp" && storlek !== "stor") {
    throw new Error(`OpsBrand: okänd storlek "${storlek}". Giltiga: topp, stor.`);
  }
  const bilder = provaMarkeBild(bild);
  const under = typeof undertext === "string" && undertext.trim() !== "" ? undertext.trim() : undefined;
  const heltNamn = [forsta, andra].filter(Boolean).join(" ");

  if (storlek === "stor") {
    // Inloggningen: ordmärket ensamt, centrerat. Texten är synlig och läses som den är, ingen dubblett att dölja.
    return (
      <Kolumn className="w-full">
        <Rader forsta={forsta} andra={andra} undertext={under} stor />
      </Kolumn>
    );
  }

  const tecken = monogram ?? standardMonogram(forsta, andra);
  const namnForSkarmlasare = under ? `${heltNamn}, ${under}` : heltNamn;
  // Loggan i ordmärkets ruta: hela rutan, bilden ryms i den och står mitt i, som texten. `data-marke="bild"` som inloggningens.
  const loggaBild = bilder?.logga ? (
    <span data-marke="bild" className="flex size-full items-center justify-center">
      <BildPar par={bilder.logga} blandaLjus className="max-h-(--marke-logga-hojd) w-auto max-w-full object-contain" />
    </span>
  ) : null;
  const ordmarke = loggaBild ?? (
    <Kolumn className="size-full">
      <Rader forsta={forsta} andra={andra} undertext={under} />
    </Kolumn>
  );
  // Ikonen i monogramrutans mått (`size-10`, `rounded-base` som `gruppRutaKlass`), utan kant och platta. Samma `data-marke="ruta"`,
  // så att mätningen av rutans läge över panelen (`check-skalyta` 10) gäller med och utan bild.
  const monogramRuta = bilder?.ikon ? (
    <span data-marke="ruta" data-marke-ikon="" className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-base">
      <BildPar par={bilder.ikon} className="size-full object-contain" />
    </span>
  ) : (
    <span data-marke="ruta" className={cx(gruppRutaKlass({ interaktiv: false }), "font-marke")}>
      <Monogram tecken={tecken} />
    </span>
  );

  if (typeof panelInfalld === "boolean") {
    return (
      <>
      <span
        className={cx(
          "relative block h-10 shrink-0 lg:ml-(--panel-kant)",
          panelInfalld ? "w-(--logo-bredd-infalld)" : "w-(--logo-bredd-infalld) md:w-(--logo-bredd)",
        )}
      >
        <span className="sr-only">{namnForSkarmlasare}</span>
        {/* Båda formerna ALLTID i DOM:en, växlingen är opacity (SS `AppHeader.jsx:174-193`). */}
        <span
          data-marke="ordmarke"
          aria-hidden="true"
          className={cx(
            "absolute inset-0 transition-opacity duration-200 ease-out",
            panelInfalld ? "pointer-events-none opacity-0" : "opacity-100 max-md:pointer-events-none max-md:opacity-0",
          )}
        >
          {ordmarke}
        </span>
        <span
          data-marke="monogram"
          aria-hidden="true"
          className={cx(
            "absolute inset-y-0 left-0 transition-opacity duration-200 ease-out",
            panelInfalld ? "opacity-100" : "pointer-events-none opacity-0 max-md:pointer-events-auto max-md:opacity-100",
          )}
        >
          {monogramRuta}
        </span>
      </span>
      {/* ⛔ #203: INFÄLLD PANEL, DATOR: OH + DEN AKTIVA GRUPPENS NAMN. Se filhuvudet. Ett SYSKON till rutan och inte ett barn:
          rutan (`a > span:first-child`) är fortfarande exakt 40 px över panelens innehållsbredd, och namnet tar sin egen
          plats i raden så att flikarna flyttas undan i stället för att läggas under det. Utfälld syns namnet redan som
          rad 2 i ordmärket, så här ritas det bara när panelen är infälld, och bara från `lg` (där panelen finns; under
          `lg` bär gruppväxlaren namnet). Avkortningen är CSS, inte en `slice` av strängen, så hela namnet finns kvar för
          `title` och skärmläsare.
          ⛔ 0.306.1 (cllp/lifehub.app#1239): ALDRIG UNDER `md`, inte ens med `bild.ikon`. 0.306.0 visade ikon, streck och gruppnamn på
          telefon, och då fick toppradens knappar inte plats på 390 px. CP 2026-12-09: "telefonen blir exakt som idag". Under `lg` döljer
          skalet hela märket som förut (#262). Utfälld med `bild.logga` har ordmärket ingen rad 2:
          loggan är bilden, och den aktiva gruppen står vald i panelen bredvid. */}
      {under ? (
        <span
          data-marke="gruppnamn"
          aria-hidden="true"
          title={under}
          className={cx("ml-1 hidden min-w-0 items-center font-marke uppercase", panelInfalld && "lg:flex")}
        >
          {/* ⛔ 0.320.3 (cllp/lifehub.app#1239, #1312): INGET STRECK MELLAN IKONEN OCH NAMNET. CP 2026-12-14: "Behövs det lilla strecket
              mellan gruppnamnet och ikonen?" Nej: avståndet skiljer dem, och en avdelare här är en av de streck #1312 tar bort. */}
          <span
            className="block truncate text-ink text-(length:--marke-storlek) leading-none tracking-(--marke-undertext-sparrning) max-w-[calc(20ch+20*var(--marke-undertext-sparrning))]"
          >
            {under}
          </span>
        </span>
      ) : null}
      </>
    );
  }

  // Utan panel: monogramrutan under md, ordmärket från md. Ingen crossfade, det är två skärmstorlekar och inte ett tillstånd.
  return (
    <span className="inline-flex h-10 items-center">
      <span className="sr-only">{namnForSkarmlasare}</span>
      <span data-marke="monogram" aria-hidden="true" className="md:hidden">
        {monogramRuta}
      </span>
      <span data-marke="ordmarke" aria-hidden="true" className="hidden md:flex md:h-full md:items-center">
        {loggaBild ? (
          <span className="block h-10 w-(--logo-bredd)">{loggaBild}</span>
        ) : (
          <Kolumn className="px-1">
            <Rader forsta={forsta} andra={andra} undertext={under} />
          </Kolumn>
        )}
      </span>
    </span>
  );
}

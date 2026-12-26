import { useState } from "react";
import { cx } from "../lib/cx.js";
import { gruppRutaKlass, skapaNyttKlass } from "../lib/radKlass.js";
import { ritasRadenSomAgent } from "../lib/agentutseende.js";
import { OpsIdentity } from "./OpsIdentity.jsx";
import { OpsCountBadge } from "./counter.jsx";
import { OpsPanel } from "./OpsPanel.jsx";
import { OpsPill } from "./OpsPill.jsx";
import { AndraIkon, ChevronVansterIkon, ChevronHogerIkon, GruppIkon, HusIkon, InfoIkon, PersonIkon, PlusIkon } from "./icons.jsx";
import { text } from "../lib/sprak.js";
import { forvalda } from "../lib/ord.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { gruppmarkeProps } from "../lib/gruppikoner.js";
import { fargTillKulor } from "../lib/gruppfarg.js";
import { useSmalSkarm } from "./OpsPanel.jsx";
import { RadMeny } from "./useRadMeny.jsx";
import { ORD_OPSGRUPPANELGLAS } from "./gruppanelGlasOrd.js";
import { GruppanelExtraRad } from "./GruppanelExtraRad.jsx";
import { valideraExtraRader } from "../lib/appensRader.js";

/**
 * Grupp-panelen: SessionStudios arbetsytor, MÄTTA ur källan (#161).
 *
 * ══ ⛔ RÄTTAD 2026-09-28. FÖRSTA VERSIONEN VAR EN GISSNING ═════════════════
 *
 * Panelbredd (288/72), avatarstorlek (32px) och kortet byggt på `OpsCard`
 * var alla en uppskattning mot en skärmbild. CP: "CP har sagt att det ska
 * vara EXAKT som SessionStudio." De riktiga talen och klasserna är lästa ur
 * `sessions-platform/apps/web/src/components/` (läs, ändra aldrig): rad-för-
 * rad-referenser står vid varje mått nedan, så nästa person kan verifiera
 * själv i stället för att lita på den här kommentaren.
 *
 * ══ ⛔ VARFÖR EN NY KOMPONENT OCH INTE `OpsGruppvaljare` ═════════════════
 *
 * `OpsGruppvaljare` (#139) löser en annan fråga: raden i en meny. Den bär
 * varken medlemsantal, åtgärder eller avatarer, och den kollapsar inte.
 * `OpsGruppanel` är en egen, bredare yta: den ÅTERANVÄNDER `OpsIdentity`, men
 * bygger sin egen rad.
 *
 * ══ ⛔ INGEN RAD "ALLA MINA GRUPPER" (0.35.0, #190) ═══════════════════════
 *
 * CP 2026-09-30: "Ja, frågan om alla grupper: Ta bort det." Det finns alltid
 * exakt en aktiv grupp, och listan består bara av grupperna. Raden som stod
 * överst (SS "Alla arbetsytor", `AppSidebar.jsx` rad 74-88 och 119-133) är
 * borttagen i alla tre formerna: panelen, remsan och växlarens ark. Det är en
 * medveten avvikelse från förebilden, med beslutet ovan som skäl.
 *
 * ══ ⛔ ÅTGÄRDER OCH KNAPPAR ÄR APPENS, RAMVERKET GISSAR INGET ════════════
 *
 * Glob/info/penna, bibliotek och chatt öppnar APPENS egna vyer. Ramverket
 * känner inte till någon av dem: `atgarder` och `knappar` är listor appen
 * skickar in per grupp (ikon, etikett, `onClick`, en valfri räknare).
 *
 * ══ ⛔ KORTET ÄR INTE `OpsCard`. Byggt för hand, med skälet utskrivet ═════
 *
 * `OpsCard` (`p-(--card-padding)`, ~20px, ingen kant som förval) är
 * ramverkets EGEN kortform. SessionStudios `GroupCard.jsx` är en annan
 * form: `p-3` (12px) MED en 1px kant som förval, `rounded-[var(--radius)]`
 * (12px, INTE `--radius-card` 24px). Att pressa SessionStudios mått genom
 * `OpsCard`s props hade antingen krävt att öppna `OpsCard`s stängda API
 * (padding/kant som appen skickar in, vilket `check-closed-api` finns för
 * att förhindra) eller gett ett kort som ser ut som `OpsCard` fast med fel
 * siffror. Raden är därför handbyggd, med SessionStudios egna klasser.
 *
 * ══ ⛔ HELA RADEN VÄLJER, MEN DET ÄR EN `<div>`, INTE EN `<button>` ═══════
 *
 * SessionStudios `GroupCard.jsx` (rad 59-66) är en `<div onClick={onClick}>`
 * som omsluter TRE riktiga `<button>`/`<a>`-element (glob, info, penna) och
 * TVÅ till (bibliotek, chatt), var och en med `e.stopPropagation()` så ett
 * tryck på en ikon inte också väljer kortet. Det är den enda formen som
 * fungerar: en `<button>` FÅR INTE innehålla en `<button>` (ogiltig HTML,
 * webbläsaren bryter isär trädet), så "hela raden är EN knapp" är inte en
 * möjlig läsning av källan, oavsett hur den beskrivs i ett uppdrag.
 *
 * ⛔ VI LÄGGER TILL `role="button"`, `tabIndex={0}` OCH `onKeyDown`
 * (Enter/Space), NÅGOT SESSIONSTUDIOS EGEN `<div>` INTE HAR. Husets linje är
 * annars RIKTIGA kontroller, aldrig en `<div role="button">` som LÅTSAS vara
 * en knapp utan att göra jobbet (se `OpsRadioGroup`s filhuvud): här gör den
 * jobbet, tangentbord inkluderat, vilket är en förbättring över förlagan och
 * inte en genväg förbi den. Åtgärdsknapparna INUTI stoppar propagering på
 * sitt eget `onClick`, exakt som `GroupCard.jsx`.
 *
 * ══ ⛔ INGET PER-GRUPP HEX-FÄRG. ACCENT-TOKENET, MED FLIT ═════════════════
 *
 * SessionStudios markering målar med `group.color` (en fri hexsträng per
 * grupp) plus en alfa-suffix (`"10"`, `"15"`, `"28"`, `"40"`). Ramverkets
 * `GruppanelGrupp` har inget färgfält, och `OpsIdentity` härleder sin ton ur
 * `seed` genom en FAST palett (`identityTone`), aldrig en fri hexsträng: det
 * är samma arkitekturbeslut som `OpsIdentity`s eget filhuvud ("Identitet
 * bärs aldrig av en färgad prick"), applicerat på markeringen. Vald grupp
 * använder därför `--color-accent`, inte gruppens egen färg. En app som vill
 * ha exakt SessionStudios per-grupp-färgade markering får bygga sitt eget
 * lager ovanpå `atgarder`/`onValj`, ramverket erbjuder inte hex-in.
 *
 * ══ ⛔ EN LISTA, INTE EN POPOVER, AV SAMMA SKÄL SOM `OpsGruppvaljare` ═════
 *
 * En popover går inte att driva med `fireEvent` i jsdom. Panelen är en
 * kolonn med riktiga knappar, alltid framme från 1024 px och uppåt.
 *
 * ══ ⛔ UNDER 1024 PX: EN KNAPP OCH ETT ARK, INTE EN KOLUMN ═══════════════
 *
 * `OpsGruppvaxlare` (samma fil) ritar den aktiva gruppens märke och namn som
 * en knapp i headern. Ett tryck öppnar samma lista i `OpsPanel`, ramverkets
 * ark/rullgardin, i en enklare form (utan åtgärder/knappar/avatarer).
 *
 * ⛔ MEDVETEN AVVIKELSE: `OpsPanel` byter yta vid Tailwinds `md` (768 px),
 * inte vid 1024. Att duplicera `OpsPanel`s brytpunktsmaskin för EN till
 * konsument hade brutit mot en sanning per faktum (arbetsreglernas punkt 2).
 *
 * ══ ⛔ KOLLAPS ÄGS AV APPEN, PRECIS SOM VALET ═════════════════════════════
 *
 * `infalld`/`onInfalld` är STYRDA precis som `aktiv`/`onValj` (brandens form
 * hänger på samma läge, se `OpsAppShell`/`OpsBrand`). Utan dem sköter
 * komponenten kollapset själv, samma mönster som `OpsPanel`s styrda/ostyrda
 * `open`.
 */

/**
 * SessionStudios `--radius` (`index.css` rad 215): `0.75rem` = 12px, bas för
 * kort, knappar och `GroupMark`. Ramverkets skala saknade det steget fram
 * till 0.29.0 (bara 10 och 16), så första utkastet skrev `rounded-[12px]`
 * som en literal. Nu är talet ett token ur fixturen (`radier.bas` i
 * `tokens/sessionstudio-profil.json`, `--radius-base` i `tokens.css`), och
 * konstanten här finns kvar bara så att namnet står på ETT ställe.
 */
const RADIE = "rounded-base";

/**
 * @typedef {object} GruppanelKnapp En liten ikonknapp (glob, info, penna,
 *   bibliotek, chatt). Ramverket vet inte vad den gör, bara hur den ser ut.
 * @property {import("react").ReactNode} icon
 * @property {string} label Skärmläsarnamnet.
 * @property {number} [badge] Räknare i knappens hörn (`OpsCountBadge`). Utelämnad: ingen.
 * @property {() => void} onClick
 */

/**
 * @typedef {object} GruppanelAvatar
 * @property {string} id Stabilt id, `OpsIdentity seed`.
 * @property {string} namn
 * @property {string} [bild]
 * @property {string} [typ] `"agent"` ritar agentens märke med antenn (cllp/lifehub.app#1633).
 * @property {true} [ritasSomAgent] Samma märke för ett inloggningskonto som är en AI. Styr bara ritningen.
 * @property {import("../lib/agentutseende.js").Agentutseende} [utseende] Agentens valda ikon och färg.
 * @property {string} [epost] (0.234.0, cllp/lifehub.app#861) Initialerna tas ur adressen när namnet saknas, som i medlemslistan.
 */

/**
 * @typedef {object} GruppanelGrupp
 * @property {string} id
 * @property {import("../lib/sprak.js").Namn} namn
 * @property {string} [bild] Gruppens egen bild till märket. Utelämnad: ikon eller initialer (`OpsIdentity`).
 * @property {string} [farg] Gruppens valda färg: `kulor:<0-359>` (0.65.0, #265) eller en äldre ton ur `PROFILFARGER` (0.32.0). Utelämnad eller tom: kulören härleds ur `id`.
 * @property {string} [ikon] Gruppens valda ikon, ett Lucide-namn ur gruppikonkatalogen (0.65.0, #265) eller ett äldre id (`GRUPPIKONER`), eller `initialer:AB`. Utelämnad eller tom: initialer ur namnet.
 * @property {number} [medlemsantal] Utelämnad: ingen siffra ritas, aldrig "0" som gissning.
 * @property {"agare"|"admin"|"medlem"|"gast"} [roll] Utelämnad: ingen rollpill, och ingen penna. `gast` (0.188.0, cllp/lifehub.app#658) är en grupp personen är gäst i: pillen säger Gäst, och varken (i) eller pennan ritas, eftersom en gäst inte har gruppens sida eller får ändra den.
 * @property {ReadonlyArray<GruppanelKnapp>} [atgarder] Uppe till höger på kortet (glob/info/penna, `GroupCard.jsx` rad 71-107). Utelämnad: inga.
 * @property {ReadonlyArray<GruppanelKnapp>} [knappar] Runda knappar på tredje raden (bibliotek/chatt, `GroupCard.jsx` rad 128-166). Utelämnad: inga.
 * @property {ReadonlyArray<GruppanelAvatar>} [avatarer] Avatarraden längst ner, max fyra, sedan "+N" (`GroupCard.jsx` rad 176-191). Utelämnad: ingen rad.
 */

/**
 * Kortets kant och ljusa bakgrund när det är valt, i GRUPPENS färg (0.32.0, #180 G2, SS `GroupCard.jsx:60-65`:
 * `borderColor: group.color; backgroundColor: ${group.color}10`).
 *
 * ⛔ SEDAN 0.65.0 (#265) ÄR FÄRGEN EN KULÖR, inte en av sex klasser: `.ops-grupp-vald` (tokens.css) ritar kanten i märkets
 * färg och bakgrunden i plattans, ur `--grupp-kulor`. En äldre ton ("1" till "6") ger sin kulör (`fargTillKulor`). En grupp
 * UTAN sparad färg använder accenten som förut: märket har en kulör ur `id`, men kortet påstår inget val som inte gjorts.
 * @param {string | undefined} farg
 * @returns {{ className: string, style?: import("react").CSSProperties }}
 */
function valdStil(farg) {
  const kulor = fargTillKulor(farg);
  if (kulor === null) return { className: "border-accent bg-accent/10 shadow-sm" };
  return { className: "ops-grupp-vald shadow-sm", style: /** @type {import("react").CSSProperties} */ ({ "--grupp-kulor": kulor }) };
}

/** Hur många avatarer som ritas innan resten blir en "+N" (`GroupCard.jsx` rad 178: `.slice(0, 4)`). */
const MAX_AVATARER = 4;

/**
 * Raderna i FULL FORM (kort, åtgärder, knappar, avatarer), bara för panelen.
 * `OpsGruppvaxlare`s ark använder `EnkelGruppanelRader` nedan i stället.
 *
 * @param {object} props
 * @param {ReadonlyArray<GruppanelGrupp>} props.grupper
 * @param {string} props.aktiv
 * @param {(id: string) => void} props.onValj
 * @param {string} [props.sprak]
 * @param {string} props.listEtikett
 * @param {string} [props.tomText]
 * @param {Record<string, string>} props.rollNamn
 * @param {string} props.medlemmarEtikett
 * @param {string} props.flerAvatarerEtikett
 * @param {(id: string) => void} [props.onInfo]
 * @param {(id: string) => void} [props.onRedigera]
 * @param {string} props.infoEtikett
 * @param {string} props.redigeraEtikett
 */
function GruppanelRader({ grupper, aktiv, onValj, sprak, listEtikett, tomText, rollNamn, medlemmarEtikett, flerAvatarerEtikett, onInfo, onRedigera, infoEtikett, redigeraEtikett }) {
  const mina = grupper ?? [];

  return (
    // ⛔ `gap-1.5` (AppSidebar.jsx rad 43), inte `gap-3`.
    <ul className="flex flex-col gap-1.5" aria-label={listEtikett}>
      {mina.length === 0 && tomText ? <li className="px-2.5 py-1 text-etikett text-ink-secondary">{tomText}</li> : null}

      {mina.map((g) => {
        const namn = text(g.namn, sprak);
        const vald = g.id === aktiv;
        const avatarer = g.avatarer ?? [];
        const synligaAvatarer = avatarer.slice(0, MAX_AVATARER);
        const resten = avatarer.length - synligaAvatarer.length;
        const valj = () => onValj(g.id);
        /*
         * ⛔ (i) OCH PENNA ÄR RAMVERKETS, DE ANDRA ÅTGÄRDERNA APPENS (0.32.0, #180 G2, SS `GroupCard.jsx:88-113`: glob, info, penna i den ordningen).
         * Pennan ritas BARA för `roll` agare eller admin: SS `canEditGroup` (#2705) döljer den för den som inte får, och en roll som saknas ger
         * ingen penna, ramverket gissar aldrig "får nog". (i) är inte rollgatad: en medlem har sin väg in via den.
         */
        const kanRedigera = typeof onRedigera === "function" && (g.roll === "agare" || g.roll === "admin");
        /** @type {GruppanelKnapp[]} */
        const alla = [
          ...(g.atgarder ?? []),
          ...(onInfo && g.roll !== "gast" ? [{ icon: <InfoIkon size={14} />, label: infoEtikett, onClick: () => onInfo(g.id) }] : []),
          ...(kanRedigera ? [{ icon: <AndraIkon size={14} />, label: redigeraEtikett, onClick: () => onRedigera?.(g.id) }] : []),
        ];

        // ⛔ SAMMA VAL SOM PÅ RADEN, HÅLL IN KORTET (lifehub.app#1340). Kortets egna knappar har sina egna tryck.
        const poster = alla.map((a, i) => ({ id: `atgard-${i}`, etikett: a.label, ikon: a.icon, onValj: a.onClick }));

        return (
          <RadMeny key={g.id} namn={namn} poster={poster} hoppaOver={(mal) => mal instanceof Element && Boolean(mal.closest("button:not([data-gruppkort-val]), a"))}>
            {(rad) => (
          // ⛔ `GroupCard.jsx` rad 59-66: `<div onClick>`, INTE en `<button>`.
          // Se filhuvudet: en knapp kan inte innehålla åtgärdsknapparna
          // nedan. `role="button"`/`tabIndex`/`onKeyDown` läggs till för
          // tangentbordet, något förlagan saknar.
          <li
            data-gruppkort={g.id}
            {...rad.props}
            onClick={valj}
            style={vald ? valdStil(g.farg).style : undefined}
            className={cx(
              "relative flex w-full cursor-pointer flex-col overflow-hidden border p-3 text-left transition-all hover:shadow-md",
              RADIE,
              "has-[[data-gruppkort-val]:focus-visible]:outline-2 has-[[data-gruppkort-val]:focus-visible]:outline-offset-2 has-[[data-gruppkort-val]:focus-visible]:outline-accent",
              vald ? valdStil(g.farg).className : "border-line bg-surface hover:border-line-strong",
              rad.klass,
            )}
          >
            {/*
             * ⛔ #521 (lifehub.app): KORTET ÄR INTE EN KNAPP MED KNAPPAR I. Valet är en egen knapp som täcker kortet för tangentbord och skärmläsare,
             * och musen träffar kortet (`onClick` på raden) genom den (`pointer-events-none`). Åtgärdsknapparna är syskon, inte barn.
             */}
            <button
              type="button"
              data-gruppkort-val=""
              aria-current={vald ? "true" : undefined}
              aria-label={namn}
              onClick={(e) => {
                e.stopPropagation();
                valj();
              }}
              className="pointer-events-none absolute inset-0 outline-none"
            />
            {/* Rad 1: märke + åtgärder. GroupCard.jsx rad 70-107, sizePx=20. */}
            <div className="mb-1.5 flex items-center justify-between">
              <OpsIdentity name={namn} seed={g.id} imageUrl={g.bild || undefined} {...gruppmarkeProps(g)} size="xs" />
              {alla.length > 0 ? (
                <div className="flex shrink-0 items-center gap-0.5">
                  {alla.map((a, i) => (
                    <button
                      // eslint-disable-next-line react/no-array-index-key -- ⛔ ÅTGÄRDER HAR INGET EGET ID. Appen skickar en lista ikoner, index räcker eftersom listan inte sorteras om under komponentens liv.
                      key={i}
                      type="button"
                      onClick={(e) => {
                        // ⛔ `e.stopPropagation()`, GroupCard.jsx rad 79/88/98.
                        // Utan den väljer ett tryck på ikonen ÄVEN kortet.
                        e.stopPropagation();
                        a.onClick();
                      }}
                      aria-label={a.label}
                      title={a.label}
                      className={cx("p-1.5 text-ink-muted hover:text-accent", RADIE, "hover:bg-sunken")}
                    >
                      {a.icon}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Rad 2: namn. GroupCard.jsx rad 111-113. */}
            <p className="mb-1 truncate text-meta leading-tight font-semibold text-ink">{namn}</p>

            {g.roll ? (
              <p className="mb-1">
                <OpsPill tone={g.roll === "agare" ? "info" : "neutral"}>{rollNamn[g.roll] || g.roll}</OpsPill>
              </p>
            ) : null}

            {/* Rad 3: medlemsantal + knappar. GroupCard.jsx rad 116-168. */}
            <div className="mt-1.5 flex items-center justify-between">
              {typeof g.medlemsantal === "number" ? (
                <span className="flex items-center gap-1 text-liten text-ink-muted">
                  <PersonIkon size={10} />
                  {g.medlemsantal}
                  <span className="sr-only"> {medlemmarEtikett}</span>
                </span>
              ) : (
                <span />
              )}
              {g.knappar && g.knappar.length > 0 ? (
                <div className="flex items-center gap-1.5">
                  {g.knappar.map((k, i) => (
                    <button
                      // eslint-disable-next-line react/no-array-index-key -- se noten vid atgarder ovan.
                      key={i}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        k.onClick();
                      }}
                      aria-label={k.label}
                      title={k.label}
                      className="relative flex size-7 items-center justify-center rounded-full border border-line bg-surface text-ink-secondary hover:border-accent hover:text-accent"
                    >
                      {k.icon}
                      {typeof k.badge === "number" ? <OpsCountBadge count={k.badge} text={k.label} placement="icon" /> : null}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Rad 4: avatarer. GroupCard.jsx rad 176-191: gap-0.5, Avatar size=5 (20px). */}
            {avatarer.length > 0 ? (
              <div className="mt-1.5 flex items-center gap-0.5">
                {synligaAvatarer.map((a) => (
                  // ⛔ Rent dekorativt här: ramverket har inget `onViewUser`-
                  // fält på `GruppanelAvatar` (#161-scope), till skillnad från
                  // SessionStudios klickbara profil-avatar (GroupCard.jsx rad
                  // 178-190). Ett tryck på en avatar navigerar alltså ingenstans
                  // ännu, och en span som bara visar bilden ljuger då inte om
                  // vad den gör.
                  <span key={a.id} className="inline-flex rounded-full">
                    <OpsIdentity name={a.namn || a.epost || ""} seed={a.id} imageUrl={a.bild || undefined} size="xs" agent={ritasRadenSomAgent(a)} utseende={a.utseende} />
                  </span>
                ))}
                {resten > 0 ? (
                  <span className="ml-0.5 text-liten text-ink-muted">
                    +{resten}
                    <span className="sr-only"> {flerAvatarerEtikett}</span>
                  </span>
                ) : null}
              </div>
            ) : null}
          </li>
            )}
          </RadMeny>
        );
      })}
    </ul>
  );
}

/**
 * Raderna i ENKEL FORM: namn, medlemsantal och rollpill, ingen info-knapp,
 * ingen avatarstapel. Se `OpsGruppanel`s filhuvud för varför arket inte
 * återanvänder `GruppanelRader` rakt av (för smalt för hela kortet).
 *
 * Pennan är samma väg som på kortet (`onRedigera`, bara `agare` eller `admin`).
 * Den ligger BREVID raden, inte i den: raden är en `<button>`, och en knapp
 * kan inte innehålla pennan. Ingen "Skapa grupp" (0.37.0).
 *
 * @param {object} props
 * @param {ReadonlyArray<GruppanelGrupp>} props.grupper
 * @param {string} props.aktiv
 * @param {(id: string) => void} props.onValj
 * @param {() => void} [props.onValjOchStang]
 * @param {string} [props.sprak]
 * @param {string} props.listEtikett
 * @param {string} [props.tomText]
 * @param {Record<string, string>} props.rollNamn
 * @param {(id: string) => void} [props.onRedigera]
 * @param {string} [props.redigeraEtikett]
 */
function EnkelGruppanelRader({ grupper, aktiv, onValj, onValjOchStang, sprak, listEtikett, tomText, rollNamn, onRedigera, redigeraEtikett }) {
  const mina = grupper ?? [];
  const valj = (/** @type {string} */ id) => {
    onValj(id);
    onValjOchStang?.();
  };

  return (
    <ul className="flex flex-col gap-1.5" aria-label={listEtikett}>
      {mina.length === 0 && tomText ? <li className="px-3 py-1 text-etikett text-ink-secondary">{tomText}</li> : null}

      {mina.map((g) => {
        const namn = text(g.namn, sprak);
        const vald = g.id === aktiv;
        // Samma grind som `GruppanelRader`: pennan bara för ägare och admin, och bara när någon lyssnar.
        const kanRedigera = typeof onRedigera === "function" && (g.roll === "agare" || g.roll === "admin");
        // Samma förval som panelen. Inte ett parameterförval: check-sprak får inte stiga.
        const pennNamn = redigeraEtikett || (sprak === "en" ? "Edit group" : "Redigera grupp");
        const poster = kanRedigera ? [{ id: "redigera", etikett: pennNamn, ikon: <AndraIkon size={16} />, onValj: () => onRedigera(g.id) }] : [];
        return (
          <RadMeny key={g.id} namn={namn} poster={poster} hoppaOver={(mal) => mal instanceof Element && Boolean(mal.closest("[data-grupp-penna]"))}>
            {(rad) => (
          <li {...rad.props} className={cx("flex items-stretch gap-1", rad.klass)}>
            <button
              type="button"
              onClick={() => valj(g.id)}
              aria-current={vald ? "true" : undefined}
              aria-label={namn}
              className={cx(
                "flex min-h-11 min-w-0 flex-1 items-center gap-2.5 border px-3 py-2 text-left",
                RADIE,
                "transition-colors duration-(--duration-fast) ease-standard",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                vald ? "border-accent bg-accent/10" : "border-transparent hover:bg-sunken",
              )}
            >
              <OpsIdentity name={namn} seed={g.id} imageUrl={g.bild || undefined} {...gruppmarkeProps(g)} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-etikett font-medium text-ink">{namn}</span>
                {typeof g.medlemsantal === "number" ? (
                  <span className="block truncate text-meta text-ink-secondary">
                    {g.medlemsantal} {sprak === "en" ? (g.medlemsantal === 1 ? "member" : "members") : g.medlemsantal === 1 ? "medlem" : "medlemmar"}
                  </span>
                ) : null}
              </span>
              {g.roll ? <OpsPill tone={g.roll === "agare" ? "info" : "neutral"}>{rollNamn[g.roll] || g.roll}</OpsPill> : null}
            </button>
            {kanRedigera ? (
              <button
                type="button"
                data-grupp-penna=""
                aria-label={`${pennNamn}, ${namn}`}
                title={pennNamn}
                onClick={() => onRedigera(g.id)}
                className={cx(
                  "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center text-ink-muted hover:bg-sunken hover:text-accent",
                  RADIE,
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                )}
              >
                <AndraIkon size={16} />
              </button>
            ) : null}
          </li>
            )}
          </RadMeny>
        );
      })}
    </ul>
  );
}

/**
 * Den infällda remsan: bara märkena, i samma ordning. Ingen text.
 * `AppSidebar.jsx` rad 61-107.
 *
 * @param {object} props
 * @param {ReadonlyArray<GruppanelGrupp>} props.grupper
 * @param {string} props.aktiv
 * @param {(id: string) => void} props.onValj
 * @param {string} [props.sprak]
 * @param {string} props.listEtikett
 */
function GruppanelRemsa({ grupper, aktiv, onValj, sprak, listEtikett }) {
  return (
    // ⛔ `gap-1.5`, `AppSidebar.jsx` rad 60/61.
    <ul className="flex flex-col gap-1.5" aria-label={listEtikett}>
      {(grupper ?? []).map((g) => {
        const namn = text(g.namn, sprak);
        const vald = g.id === aktiv;
        return (
          <li key={g.id}>
            {/* Gruppknapp, rad 89-107: w-10 h-10, overflow-hidden p-0.5, märke 34px. */}
            <button
              type="button"
              onClick={() => onValj(g.id)}
              aria-current={vald ? "true" : undefined}
              aria-label={namn}
              title={namn}
              className={cx(
                gruppRutaKlass({ vald }),
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              )}
            >
              <OpsIdentity name={namn} seed={g.id} imageUrl={g.bild || undefined} {...gruppmarkeProps(g)} size="rail" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Grupp-panelen, från 1024 px och uppåt.
 *
 * @param {object} props
 * @param {ReadonlyArray<GruppanelGrupp>} props.grupper Mina, plus `medlemsantal`/`roll`/`atgarder`/`knappar`/`avatarer` när appen har dem. Ramverket räknar och känner till ingenting av det.
 * @param {string} props.aktiv Den aktiva gruppens id, ur `aktivGrupp`.
 * @param {(id: string) => void} props.onValj
 * @param {() => void} [props.onSkapa] Utelämnad: ingen "Skapa grupp"-knapp.
 * @param {(id: string) => void} [props.onInfo] (0.32.0, G2) (i) på kortet: appen öppnar gruppens detaljsida (`OpsGruppSida`). Utelämnad: ingen knapp.
 * @param {(id: string) => void} [props.onRedigera] (0.32.0, G2) Pennan på kortet. Ritas bara för grupper med `roll` `agare` eller `admin`.
 * @param {string} [props.infoEtikett] Förval "Visa grupp".
 * @param {string} [props.redigeraEtikett] Förval "Redigera grupp".
 * @param {boolean} [props.infalld] Styrd. Utelämnad: panelen sköter läget själv.
 * @param {(infalld: boolean) => void} [props.onInfalld]
 * @param {string} [props.sprak]
 * @param {string} [props.listEtikett] Skärmläsarnamnet på listan. Förval "Mina grupper".
 * @param {string} [props.skapaEtikett]
 * @param {string} [props.tomText]
 * @param {string} [props.kollapsaEtikett]
 * @param {string} [props.fallUtEtikett]
 * @param {Record<string, string>} [props.rollNamn]
 * @param {string} [props.medlemmarEtikett] Skärmläsarordet efter medlemsantalet.
 * @param {string} [props.flerAvatarerEtikett] Skärmläsartext efter "+N".
 * @param {{ onValj: () => void, etikett?: string }} [props.oversikt] (0.227.0) Raden Översikt först i panelen, med samma ord, samma
 *   hus och samma `onValj` som växlarens rad. ⛔ CP 2026-11-14 lät huset gå till gruppens start (`grupper.hem` i `OpsAppShell`), och
 *   sa att vägen till Översikten går genom gruppväxlaren. Från `lg` ÄR panelen växlaren, och utan raden hade en dator saknat vägen.
 *   Skalet skickar den bara när `grupper.hem` är given. Utelämnad är panelen exakt som förut.
 * @param {ReadonlyArray<import("../lib/appensRader.js").GruppanelExtraRad>} [props.extraRader] (0.304.0, cllp/lifehub.app#1232) Appens egna
 *   rader efter "Skapa grupp", i samma streckade form, också i den infällda remsan: `{ id, etikett, hjalp?, busyLabel?, onValj }`. Ger
 *   `onValj` ett löfte väntar raden med verbet (`busyLabel`, förval "Skapar…"). `hjalp` står bakom ett frågetecken under raden.
 *   Utelämnad eller tom: inga rader. Se `lib/appensRader.js`.
 */
export function OpsGruppanel({
  oversikt,
  extraRader: extraRaderProp,
  grupper,
  aktiv,
  onValj,
  onSkapa,
  onInfo,
  onRedigera,
  infoEtikett: infoEtikettProp,
  redigeraEtikett: redigeraEtikettProp,
  infalld,
  onInfalld,
  sprak: sprakProp,
  listEtikett: listEtikettProp,
  skapaEtikett: skapaEtikettProp,
  tomText: tomTextProp,
  kollapsaEtikett: kollapsaEtikettProp,
  fallUtEtikett: fallUtEtikettProp,
  rollNamn: rollNamnProp,
  medlemmarEtikett: medlemmarEtikettProp,
  flerAvatarerEtikett: flerAvatarerEtikettProp,
}) {
  // ⛔ 0.172.0 (cllp/lifehub.app#580): förvalen på appens språk, ur ORD_OPSGRUPPANEL. Appens egna etiketter vinner.
  const kontextSprak = useOpsSprak();
  const sprak = sprakProp ?? kontextSprak;
  const o = forvalda(ORD_OPSGRUPPANEL, sprak);
  const infoEtikett = infoEtikettProp ?? o.infoEtikett;
  const redigeraEtikett = redigeraEtikettProp ?? o.redigeraEtikett;
  const listEtikett = listEtikettProp ?? o.listEtikett;
  const skapaEtikett = skapaEtikettProp ?? o.skapaEtikett;
  const tomText = tomTextProp ?? o.tomText;
  const kollapsaEtikett = kollapsaEtikettProp ?? o.kollapsaEtikett;
  const fallUtEtikett = fallUtEtikettProp ?? o.fallUtEtikett;
  const rollNamn = rollNamnProp ?? { agare: o.rollAgare, admin: o.rollAdmin, medlem: o.rollMedlem, gast: o.rollGast };
  const medlemmarEtikett = medlemmarEtikettProp ?? o.medlemmarEtikett;
  const flerAvatarerEtikett = flerAvatarerEtikettProp ?? o.flerAvatarerEtikett;
  if (typeof onValj !== "function") {
    throw new Error("OpsGruppanel: onValj krävs. En panel som inte kan välja är en lista som ser ut som en kontroll.");
  }
  if (oversikt !== undefined && (!oversikt || typeof oversikt !== "object" || typeof oversikt.onValj !== "function")) {
    throw new Error("OpsGruppanel: oversikt ska vara { onValj, etikett? }, eller utelämnas. En rad Översikt som inte gör något är en knapp som ljuger.");
  }
  const extraRader = valideraExtraRader(extraRaderProp);
  const oversiktNamn = oversikt ? oversikt.etikett || forvalda(ORD_OPSOVERSIKT, sprak ?? "").etikett : "";
  // ⛔ STYRD ELLER OSTYRD, SAMMA MÖNSTER SOM `OpsPanel`s `open`.
  const styrd = typeof infalld === "boolean";
  const [egetInfalld, setEgetInfalld] = useState(false);
  const kollapsad = styrd ? infalld : egetInfalld;
  const vaxlaInfalld = () => {
    const nytt = !kollapsad;
    if (!styrd) setEgetInfalld(nytt);
    onInfalld?.(nytt);
  };

  return (
    <nav
      aria-label={listEtikett}
      // ⛔ BREDDEN SITTER PÅ NAVEN, INTE PÅ SKALETS WRAPPER (se `OpsAppShell`).
      // ⛔ `w-(--panel-bredd)`/`w-(--panel-bredd-infalld)`: 184px/44px, MÄTTA
      // ur `AppSidebar.jsx` rad 43-49 (`md:w-[184px]` / `w-11`), inte 288/72.
      // ⛔ INGEN BREDD-TRANSITION. `AppSidebar.jsx` rad 13-16: transitionen
      // togs bort medvetet 2026-04-22, den gav flimmer mellan bredd och
      // `hidden`/`md:flex`-innehållet. Bredden byter direkt här också.
      // ⛔ 0.39.1 (#497): `relative`, `[&>*]:shrink-0` OCH `pb-5`, och varje del har sin händelse i CHANGELOG 0.39.1.
      //   - `[&>*]:shrink-0`: panelen är en flexkolumn med fast höjd, och flexbarn krymper som standard. När listan inte rymdes
      //     tryckte flexen ihop knapparna i stället för att låta panelen rulla: "Skapa grupp" (size-10) blev 18 px hög i den
      //     infällda remsan och halva plusset hamnade utanför fönstret. Ett barn som inte får krympa gör att panelen rullar.
      //   - `relative`: `sr-only` är `position: absolute`, och utan en positionerad förälder inne i rullytan är den närmaste
      //     förälder som är positionerad skalets `sticky`-ruta UTANFÖR panelen. Spanen rullade då inte med och klipptes inte:
      //     dokumentet fick 865 px rullning under en panel med tolv grupper, på en sida som inte har något innehåll.
      //   - `pb-5`: luften i botten bor INUTI rullytan (samma lärdom som 0.33.1), så att sista raden går att rulla fram
      //     ovanför fönstrets kant i stället för att ligga tätt mot den. 20 px som `lg:pt-5` ovanför.
      className={cx(
        "relative flex h-full flex-col gap-1.5 overflow-y-auto px-(--panel-kant) pb-5 [&>*]:shrink-0",
        kollapsad ? "w-(--panel-bredd-infalld)" : "w-(--panel-bredd)",
      )}
    >
      {/*
       * ⛔ CHEVRONEN ÄR FÖRSTA BARNET, I PANELEN (`AppSidebar.jsx` rad 51-59),
       * INTE I TOPPRADEN. `w-full ... p-1.5`, ikon `w-3.5 h-3.5` (14px).
       */}
      <button
        type="button"
        onClick={vaxlaInfalld}
        aria-label={kollapsad ? fallUtEtikett : kollapsaEtikett}
        // ⛔ 0.30.1: INFÄLLD ÄR KNAPPEN SAMMA 40 PX-RUTA MED KANT SOM REMSANS ÖVRIGA POSTER (CP:s inspelning,
        // SS infällda ram: en ruta med chevron, inte en naken pil). Utfälld är den full bredd överst (`AppSidebar.jsx:51-59`).
        className={cx(
          "flex items-center justify-center text-ink-secondary",
          // ⛔ #838: utfälld behåller knappen full bredd och 26 px höjd (px-1.5 py-0.5 runt en ruta på 22 px), men hovringens
          // bakgrund ritas bara runt pilen. En ram på 180 x 26 px med en pil på 14 px lästes som en tom ruta ovanför märket.
          kollapsad ? cx(gruppRutaKlass(), "hover:text-ink") : "group w-full rounded-base px-1.5 py-0.5 hover:text-ink",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        )}
      >
        {kollapsad ? (
          <ChevronHogerIkon size={14} />
        ) : (
          <span data-pilruta className="inline-flex rounded-base p-1 group-hover:bg-sunken">
            <ChevronVansterIkon size={14} />
          </span>
        )}
      </button>

      {/*
       * ⛔ INGEN `flex-1` PÅ LISTAN. "Skapa nytt" FÖLJER listan (`AppSidebar.jsx`
       * rad 119-184: samma `flex-col gap-1.5`, knappen är sista barnet), den
       * fästs inte i panelens botten. Hela panelen scrollar (`overflow-y-auto`
       * på asiden, rad 49), inte listan för sig. CP:s bild bekräftar: knappen
       * står direkt under sista kortet.
       */}
      <div className="flex flex-col gap-1.5">
        {/* ⛔ 0.227.0: RADEN ÖVERSIKT FÖRST, när skalets hus går till gruppens start (se `oversikt` ovan). Infälld är den en ruta i
            remsan, som grupperna, med namnet som skärmläsarnamn och tips. */}
        {oversikt ? (
          kollapsad ? (
            <button
              type="button"
              data-oversikt=""
              onClick={oversikt.onValj}
              aria-label={oversiktNamn}
              title={oversiktNamn}
              className={cx(gruppRutaKlass(), "text-ink-secondary hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent")}
            >
              <HusIkon size={16} />
            </button>
          ) : (
            <OversiktRad namn={oversiktNamn} vald={false} onValj={oversikt.onValj} />
          )
        ) : null}
        {kollapsad ? (
          <GruppanelRemsa grupper={grupper} aktiv={aktiv} onValj={onValj} sprak={sprak} listEtikett={listEtikett} />
        ) : (
          <GruppanelRader
            grupper={grupper}
            aktiv={aktiv}
            onValj={onValj}
            sprak={sprak}
            listEtikett={listEtikett}
            tomText={tomText}
            rollNamn={rollNamn}
            medlemmarEtikett={medlemmarEtikett}
            flerAvatarerEtikett={flerAvatarerEtikett}
            onInfo={onInfo}
            onRedigera={onRedigera}
            infoEtikett={infoEtikett}
            redigeraEtikett={redigeraEtikett}
          />
        )}
      </div>

      {onSkapa ? (
        kollapsad ? (
          // "Skapa nytt", infälld: rad 108-112, w-10 h-10 dashed.
          <button
            type="button"
            onClick={onSkapa}
            aria-label={skapaEtikett}
            title={skapaEtikett}
            className={skapaNyttKlass({ kollapsad: true })}
          >
            <PlusIkon size={16} />
          </button>
        ) : (
          // "Skapa nytt", utfälld: rad 157-166, p-3 dashed, text-sm font-medium.
          <button
            type="button"
            onClick={onSkapa}
            className={skapaNyttKlass()}
          >
            <PlusIkon size={16} />
            {skapaEtikett}
          </button>
        )
      ) : null}

      {/* ⛔ 0.304.0 (cllp/lifehub.app#1232): APPENS EGNA RADER EFTER "SKAPA GRUPP", i samma streckade form och i samma remsa. */}
      {extraRader.map((r) => (
        <GruppanelExtraRad
          key={r.id}
          id={r.id}
          etikett={r.etikett}
          hjalp={r.hjalp}
          busyLabel={r.busyLabel}
          onValj={r.onValj}
          kollapsad={kollapsad}
          sprak={sprak}
        />
      ))}
    </nav>
  );
}

/** Förvalen på båda språken (cllp/lifehub.app#1769). Appens egen text vinner alltid. */
const ROLLNAMN = {
  sv: { agare: "Ägare", admin: "Admin", medlem: "Medlem", gast: "Gäst" },
  en: { agare: "Owner", admin: "Admin", medlem: "Member", gast: "Guest" },
};
const ORD_OPSGRUPPVAXLARE = {
  listEtikett: { sv: "Mina grupper", en: "My groups" },
  ingenGruppEtikett: { sv: "Ingen grupp", en: "No group" },
  tomText: { sv: "Du är inte medlem i någon grupp än. Skapa en med plusset.", en: "You are not a member of any group yet. Create one with the plus." },
  etikett: { sv: "Byt grupp", en: "Switch group" },
  nuEtikett: { sv: "nu", en: "now" },
};

/**
 * Gruppväxlaren på smal skärm: knappen i headern plus ett ark med samma
 * grupper, i ENKEL FORM (se `EnkelGruppanelRader`s filhuvud).
 *
 * ⛔ ARKET HAR INGEN "SKAPA GRUPP" (0.37.0). CP 2026-09-30, med en skärmbild av arket "Byt grupp" på telefonen: "Ta bort
 * skapa grupp från gruppväljaren. Vill att det skall vara rent där. Finns ju andra ställen att skapa grupp ifrån", och
 * rättelsen samma kväll: "Nej bara i mobil vy." Arket är för att BYTA grupp; en ny grupp skapas med plussets "Ny grupp"
 * (`skapa.grupp`). Gruppanelen på dator har kvar sin knapp. Är personen inte med i någon grupp säger arket det och
 * pekar på plusset (`tomText`), i stället för att vara tomt (arbetsreglernas punkt 5).
 *
 * Pennan (0.58.0) är samma `onRedigera` som gruppanelen: ägare och admin, och
 * samma formulär (`skapa.redigeraGrupp`). Ingen andra editor, och ingen "Skapa grupp".
 *
 * ⛔ SE `OpsGruppanel`s FILHUVUD om brytpunkten (`OpsPanel`s `md`, inte 1024)
 * och om varför det är en medveten avvikelse och inte en glömd detalj.
 *
 * @param {object} props
 * @param {ReadonlyArray<GruppanelGrupp>} props.grupper
 * @param {string} props.aktiv
 * @param {(id: string) => void} props.onValj
 * @param {string} [props.sprak]
 * @param {string} [props.listEtikett] Skärmläsarnamnet på listan. Förval "Mina grupper".
 * @param {string} [props.ingenGruppEtikett] Knappens namn när personen inte är med i någon grupp. Förval "Ingen grupp".
 * @param {string} [props.tomText] Förval säger att personen inte är med i någon grupp och pekar på plusset.
 * @param {Record<string, string>} [props.rollNamn]
 * @param {string} [props.etikett] Skärmläsarnamn på hela växlaren/arket.
 * @param {string} [props.nuEtikett] (0.31.1) Ordet före det aktiva namnet i knappens skärmläsarnamn: "Byt grupp, nu: Alfa AB". Förval "nu".
 * @param {import("./OpsHubbar.jsx").OpsHubbarna} [props.hubbar] (0.52.0, cllp/lifehub.app#27) Utan verkan sedan 0.289.0: arket visar
 *   bara grupper, och hubbarna står i profilen (se `OpsHubbar.jsx`). Tas emot så att en app som skickar den inte går sönder.
 * @param {string} [props.gruppRubrik] (0.52.0) Utan verkan sedan 0.289.0, av samma skäl: utan hubbar i arket finns ingen rubrik "Grupper i <hubb>".
 * @param {(id: string) => void} [props.onRedigera] (0.58.0) Pennan bredvid raden, bara för `roll` `agare` eller `admin`. Samma callback som `OpsGruppanel`.
 * @param {string} [props.redigeraEtikett] Förval "Redigera grupp".
 * @param {{ aktiv: boolean, onValj: () => void, etikett?: string }} [props.oversikt] (0.112.0, cllp/lifehub.app#319) Raden Översikt
 *   överst, med hemikon. Att välja den anropar `onValj`, och appen går ur gruppen. Med `aktiv` är knappen hemikonen och namnet
 *   "Översikt", och ingen grupprad är vald. Utelämnad: växlaren som förut.
 * @param {{ oppen: boolean, onOppen: (oppen: boolean) => void }} [props.panel] (cllp/ops-framework#727) Under `md`: ett tryck på gruppikonen
 *   öppnar och stänger skalets gruppanel (`OpsGruppanelGlas`) i stället för arket, och knappen heter "Byt grupp, <grupp> vald" med
 *   `aria-expanded`. Från `md` är knappen rullgardinen som förut. Utelämnad: arket som förut på alla bredder.
 */
export function OpsGruppvaxlare({
  grupper,
  aktiv,
  onValj,
  sprak,
  listEtikett: listEtikettVal,
  ingenGruppEtikett: ingenGruppEtikettVal,
  tomText: tomTextVal,
  rollNamn: rollNamnVal,
  etikett: etikettVal,
  nuEtikett: nuEtikettVal,
  onRedigera,
  redigeraEtikett,
  oversikt,
  panel,
}) {
  const sprakKontext = useOpsSprak();
  const o = forvalda(ORD_OPSGRUPPVAXLARE, sprak ?? sprakKontext);
  const rollNamn = rollNamnVal === undefined ? ROLLNAMN[(sprak ?? sprakKontext) === "en" ? "en" : "sv"] : rollNamnVal;
  const listEtikett = listEtikettVal === undefined ? o.listEtikett : listEtikettVal;
  const ingenGruppEtikett = ingenGruppEtikettVal === undefined ? o.ingenGruppEtikett : ingenGruppEtikettVal;
  const tomText = tomTextVal === undefined ? o.tomText : tomTextVal;
  const etikett = etikettVal === undefined ? o.etikett : etikettVal;
  const nuEtikett = nuEtikettVal === undefined ? o.nuEtikett : nuEtikettVal;
  const smal = useSmalSkarm();
  if (typeof onValj !== "function") {
    throw new Error("OpsGruppvaxlare: onValj krävs. En växlare som inte kan välja är en lista som ser ut som en kontroll.");
  }
  const mina = grupper ?? [];
  // ⛔ 0.112.0: I ÖVERSIKTEN ÄR INGEN GRUPP AKTIV, även om appen har en grupp i bakgrunden (cllp/lifehub.app#319).
  const iOversikt = Boolean(oversikt?.aktiv);
  const oversiktNamn = oversikt ? oversikt.etikett || forvalda(ORD_OPSOVERSIKT, sprak ?? "").etikett : "";
  const aktivRad = iOversikt ? undefined : mina.find((g) => g.id === aktiv);
  // ⛔ UTAN AKTIV RAD HAR PERSONEN INGEN GRUPP (0.35.0): det enda tillståndet utan aktiv grupp, och det får ett eget namn, inte ett läge.
  // ⛔ 0.144.0: I ÖVERSIKTEN VISAR KNAPPEN VAD DEN GÖR (`GruppIkon` och `etikett`, "Byt grupp"), VARKEN ETT HUS ELLER "INGEN GRUPP".
  // Huset är hemknappen i skalet (`HemKnapp`), markerad i översikten (CP 2026-10-25: huset ska stå kvar och lysa), och en andra husikon
  // bredvid den hade varit två hus för samma plats. "Ingen grupp" (0.35.0) är ett EGET tillstånd, personen som inte är med i någon, och
  // lånas inte hit: den som HAR grupper och står hemma skulle läsa det som att grupperna är borta. Och inte `PersonIkon`: under `md` är
  // det knappen bredvid avataren, alltså två personer i huvudet. Inte bakgrundsgruppen heller: `aktiv` är den grupp appen minns, och att
  // visa den som vald skulle säga att man är i den (0.112.0). Skärmläsaren hör ändå var man är: "nu: Översikt" (`oversiktNamn`).
  const aktivtNamn = iOversikt ? oversiktNamn : aktivRad ? text(aktivRad.namn, sprak) : ingenGruppEtikett;
  const synligtNamn = iOversikt ? etikett : aktivtNamn;
  const Tomikon = iOversikt ? GruppIkon : PersonIkon;
  const [oppet, setOppet] = useState(false);

  /*
   * ⛔ #727: UNDER `md` ÖPPNAR GRUPPIKONEN GRUPPANELEN, INTE ARKET (CP 2026-12-10, "Kör på 2"). Panelen ritas av skalet, eftersom även
   * långtrycket på Meny öppnar den, och läget är skalets. Knappen ser ut som förut: gruppens märke på loggans plats. Namnet säger vilken
   * grupp som är vald och `aria-expanded` om panelen är öppen. Ett nytt tryck stänger: med panelen öppen är trycket ett tryck utanför
   * den, och Radix stänger (i en webbläsare når klicket aldrig knappen, eftersom Radix stänger av pekarhändelser utanför panelen).
   */
  if (panel && smal) {
    const valdOrd = forvalda(ORD_OPSGRUPPANELGLAS, sprak ?? "").vald;
    return (
      <button
        type="button"
        data-gruppvaxlare=""
        aria-label={aktivRad ? `${etikett}, ${aktivtNamn} ${valdOrd}` : `${etikett}, ${aktivtNamn}`}
        aria-expanded={panel.oppen}
        aria-haspopup="dialog"
        onClick={() => panel.onOppen(!panel.oppen)}
        className="flex size-11 shrink-0 items-center justify-center rounded-md text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span data-gruppmarke="" className={gruppRutaKlass({ vald: Boolean(aktivRad), interaktiv: false })}>
          {!aktivRad ? <Tomikon size={16} /> : <OpsIdentity name={aktivtNamn} seed={aktiv} imageUrl={aktivRad?.bild || undefined} {...gruppmarkeProps(aktivRad)} size="rail" />}
        </span>
      </button>
    );
  }

  return (
    <OpsPanel
      label={etikett}
      open={oppet}
      onOpenChange={setOppet}
      align="start"
      trigger={
        // ⛔ EN RIKTIG <button>, INTE EN <span>. `OpsPanel`s `trigger` monteras
        // med Radix `asChild`, som SÄTTER a11y-attributen på elementet man ger
        // den men inte GÖR om det till en knapp.
        // ⛔ 0.30.1: UNDER `md` VISAS BARA MÄRKET, INTE NAMNET. CP 2026-09-29 13:44, med bild från
        // telefonen: "Claes Philip St..." i klartext låg ovanpå inkorg, sök och avatar i 390 px.
        // Namnet står kvar i knappens `aria-label` (etiketten) och i arket som öppnas, och
        // synligt från `md`, där det finns plats. SS har ingen gruppväxlare med namn i mobilhuvudet
        // (`AppHeaderMobileToolbar.jsx`: tema, sök, plus, avatar).
        <button
          type="button"
          data-gruppvaxlare=""
          aria-label={`${etikett}, ${nuEtikett}: ${aktivtNamn}`}
          // ⛔ 0.138.0 till 0.143.0 var den här knappen hemikonen i översikten (`aria-current="page"`, `data-hemikon`). Sedan 0.144.0 är hemikonen
          // alltid skalets `HemKnapp`, markerad i översikten, och den här knappen är bara växlaren: ett hus i huvudet, aldrig två.
          className="flex size-11 shrink-0 items-center justify-center rounded-md text-etikett font-medium text-ink md:size-auto md:min-h-11 md:max-w-40 md:justify-start md:gap-2 md:px-2 md:hover:bg-sunken"
        >
          {/* ⛔ 0.31.1: UNDER `md` ÄR KNAPPEN GRUPPMÄRKET OCH INGET ANNAT, på loggans plats längst till vänster (CP 2026-09-29 18:40:
              "VI behöver en bra Grupp-väljare-ikon i mobil istället för logga"). Samma ruta som remsan (`gruppRutaKlass`, 40 px) med
              samma märke (`OpsIdentity rail`), och utan grupp (0.35.0: personen är inte med i någon) den neutrala `PersonIkon`. 44 px
              träffyta runt en 40 px ruta. Från `md` är det märket + namnet som förut. */}
          <span data-gruppmarke="" className={cx(gruppRutaKlass({ vald: Boolean(aktivRad), interaktiv: false }), "md:hidden")}>
            {!aktivRad ? <Tomikon size={16} /> : <OpsIdentity name={aktivtNamn} seed={aktiv} imageUrl={aktivRad?.bild || undefined} {...gruppmarkeProps(aktivRad)} size="rail" />}
          </span>
          {/* ⛔ 0.138.0: `min-w-0` PÅ DEN HÄR RADEN, annars kortas inte namnet av. `md:max-w-40` på knappen satte en gräns som radens
              innehåll inte följde: ett flexbarn har `min-width: auto`, alltså aldrig smalare än sin text, så `truncate` på namnet
              längst in gjorde ingenting och ett långt namn rann ut över flikarna (mätt 2026-10-22 vid 768 px, "Claes Philip Staiger
              Konsulting Aktiebolag" låg ovanpå "Idag"; fanns före hemikonen, som flyttade namnet 52 px åt höger och gjorde det värre). */}
          <span className="hidden min-w-0 items-center gap-2 md:flex">
            {!aktivRad ? <Tomikon size={18} /> : <OpsIdentity name={aktivtNamn} seed={aktiv} imageUrl={aktivRad?.bild || undefined} {...gruppmarkeProps(aktivRad)} size="sm" />}
            <span className="min-w-0 truncate">{synligtNamn}</span>
          </span>
        </button>
      }
    >
      {() => {
        const gruppRader = (
          <EnkelGruppanelRader
            grupper={mina}
            aktiv={iOversikt ? "" : aktiv}
            onValj={onValj}
            onValjOchStang={() => setOppet(false)}
            sprak={sprak}
            listEtikett={listEtikett}
            tomText={tomText}
            rollNamn={rollNamn}
            onRedigera={typeof onRedigera === "function" ? (id) => { setOppet(false); onRedigera(id); } : undefined}
            redigeraEtikett={redigeraEtikett}
          />
        );
        // ⛔ 0.289.0: ARKET ÄR BARA GRUPPER. Hubbarna stod här (0.52.0) och flyttade till profilen: CP 2026-12-04 (cllp/lifehub.native#30),
        // "Byta grupp gör man ofta. Byta hubb sällan, om alls." Med en hubb bar arket dessutom rubriken HUBBAR, ett chip, "Alla hubbar"
        // och "GRUPPER I MY HUB" ovanför en enda grupp. Se `OpsHubbar.jsx`.
        return oversikt ? (
          <div className="flex flex-col gap-1.5">
            <OversiktRad namn={oversiktNamn} vald={iOversikt} onValj={() => { oversikt.onValj(); setOppet(false); }} />
            {gruppRader}
          </div>
        ) : gruppRader;
      }}
    </OpsPanel>
  );
}

/** OpsGruppanels förval på svenska och engelska (0.172.0, cllp/lifehub.app#580). */
export const ORD_OPSGRUPPANEL = {
  infoEtikett: { sv: "Visa grupp", en: "Show group" },
  redigeraEtikett: { sv: "Redigera grupp", en: "Edit group" },
  listEtikett: { sv: "Mina grupper", en: "My groups" },
  skapaEtikett: { sv: "Skapa grupp", en: "Create group" },
  tomText: { sv: "Du är inte medlem i någon grupp.", en: "You are not a member of any group." },
  kollapsaEtikett: { sv: "Fäll ihop grupplistan", en: "Collapse the group list" },
  fallUtEtikett: { sv: "Fäll ut grupplistan", en: "Expand the group list" },
  rollAgare: { sv: "Ägare", en: "Owner" },
  rollAdmin: { sv: "Admin", en: "Admin" },
  rollMedlem: { sv: "Medlem", en: "Member" },
  rollGast: { sv: "Gäst", en: "Guest" },
  medlemmarEtikett: { sv: "medlemmar", en: "members" },
  flerAvatarerEtikett: { sv: "fler", en: "more" },
};

/**
 * Växlarens ord för översikten (0.112.0, cllp/lifehub.app#319). En tabell per språk, som `ORD_OPSBOTTOMNAV`.
 */
export const ORD_OPSOVERSIKT = {
  etikett: { sv: "Översikt", en: "Overview" },
};

/**
 * Raden Översikt överst i växlarens ark. Samma form som en grupprad (`EnkelGruppanelRader`), med hemikonen i gruppmärkets ruta.
 *
 * @param {{ namn: string, vald: boolean, onValj: () => void }} props
 */
function OversiktRad({ namn, vald, onValj }) {
  return (
    <button
      type="button"
      data-oversikt=""
      onClick={onValj}
      aria-current={vald ? "true" : undefined}
      aria-label={namn}
      className={cx(
        "flex min-h-11 min-w-0 items-center gap-2.5 border px-3 py-2 text-left",
        RADIE,
        "transition-colors duration-(--duration-fast) ease-standard",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        vald ? "border-accent bg-accent/10" : "border-transparent hover:bg-sunken",
      )}
    >
      <span className={gruppRutaKlass({ vald, interaktiv: false })}><HusIkon size={16} /></span>
      <span className="min-w-0 flex-1 truncate text-etikett font-medium text-ink">{namn}</span>
    </button>
  );
}

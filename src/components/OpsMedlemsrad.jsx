import { cx } from "../lib/cx.js";
import { definierade, forvalda } from "../lib/ord.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { OpsIdentity } from "./OpsIdentity.jsx";
import { OpsPill } from "./OpsPill.jsx";
import { agentVakenLage } from "../lib/agentvaken.js";
import { OpsAgentVaken } from "./OpsAgentVaken.jsx";

/**
 * Ordet på pillren, på båda språken (lifehub.app#1457: inga fraser utan språkhantering). Appens `etiketter` vinner alltid.
 * @type {import("../lib/ord.js").Ordbok}
 */
const ORD_OPSMEDLEMSRAD = {
  ai: { sv: "AI", en: "AI" },
  agare: { sv: "Ägare", en: "Owner" },
  admin: { sv: "Admin", en: "Admin" },
  gast: { sv: "Gäst", en: "Guest" },
  medlem: { sv: "Medlem", en: "Member" },
  konto: { sv: "Konto", en: "Account" },
  avstangd: { sv: "Avstängd", en: "Off" },
};

/**
 * En rad i en medlemslista, med EN form för människor, gäster och agenter (cllp/lifehub.app#1456).
 *
 * Avataren till vänster (en människa är rund, en agent ritas med `OpsAgentMarke`, fyrkantig med antenn, cllp/lifehub.app#1633), sedan en kolumn: överst namnet följt av små piller, under en dämpad rad.
 * Raden är lodrätt centrerad mot avataren, också när bara namnet finns.
 *
 * ⛔ PILLREN BÄR ROLLEN, ALDRIG LÖS VERSALTEXT. "OWNER" och "ADMIN" stod som versaler bredvid namnet och bröt till en egen rad när en adress fanns under,
 * så att raden såg skev ut. Nu: **AI** på varje agent (accent), **Ägare** (grön), **Admin** och **Gäst** (neutrala). ⛔ **Medlem får inget piller**: den är
 * förvalet, och ett piller på varje rad är brus som gör att de som faktiskt skiljer sig inte syns.
 *
 * ⛔ UNDERRADEN ÄR EN ENDA RAD OCH HITTAS INTE PÅ. Den bär det som finns (adress, "Din agent", "Agent för Maja", "Gruppens nyckel", "Gäst via länk") och är annars
 * tom, och då ritas ingen. Komponenten har ingen egen källa: appen vet vems agenten är, ramverket vet det inte.
 *
 * @param {object} props
 * @param {string} props.name Namnet som visas.
 * @param {string} props.seed Avatarens frö (uid).
 * @param {string} [props.imageUrl]
 * @param {import("react").ComponentType<any>} [props.icon] En egen ikon i stället för initialer. Läses inte för en agent, som bär `utseende`.
 * @param {boolean} [props.agent] Agent: märket med antenn och pillret AI.
 * @param {import("../lib/agentutseende.js").Agentutseende} [props.utseende] (#1633) Agentens valda ikon och färg.
 * @param {true} [props.ritasSomAgent] (cllp/lifehub.app#1633) Ett inloggningskonto som är en AI: märket med antenn och pillret AI, i övrigt en persons rad.
 * @param {boolean} [props.konto] (#1456) Agenten har också ett inloggningskonto: pillret Konto står efter AI, före rollen.
 * @param {"agare"|"admin"|"medlem"|"gast"} [props.roll] `medlem` (och utelämnad) ger inget piller.
 * @param {import("react").ReactNode} [props.undertext] Den dämpade raden. Tom eller utelämnad: ingen rad.
 * @param {boolean} [props.avstangd] Avstängd agent: namnet dämpas och pillret Avstängd står sist.
 * @param {boolean} [props.laddar] Namnet hämtas: dämpat.
 * @param {boolean} [props.saknas] Namnet saknas (reserv ritad): märks med `data-namn-saknas`.
 * @param {import("react").ReactNode} [props.avatarTillagg] Läggs över avatarens hörn, till exempel online-pricken.
 * @param {unknown} [props.agentDok] (cllp/lifehub.app#1543 skiva a) Agentens statusdokument. Samma källa som chattens statusrad.
 * @param {boolean} [props.agentVackt] Sant bara när väckningen är känd. Utelämnad: ingen svag punkt.
 * @param {string} [props.sprak] Språket för förvalen. Utelämnat: `useOpsSprak()`.
 * @param {{ ai?: string, agare?: string, admin?: string, gast?: string, medlem?: string, konto?: string, avstangd?: string }} [props.etiketter]
 * @param {boolean} [props.kompakt] (cllp/lifehub.app#1552) Personens roll står under namnet, utan piller. Agenten behåller pillret AI.
 *   Utelämnad: raden är som förut, med piller för Ägare, Admin och Gäst.
 */
export function OpsMedlemsrad({ name, seed, imageUrl, icon, agent = false, ritasSomAgent, konto = false, roll, undertext, avstangd = false, laddar = false, saknas = false, utseende, avatarTillagg, agentDok = null, agentVackt = false, sprak, etiketter, kompakt = false }) {
  const sprakKontext = useOpsSprak();
  const t = { ...forvalda(ORD_OPSMEDLEMSRAD, sprak ?? sprakKontext), ...definierade(etiketter ?? {}) };
  // Märket och pillret AI följer ritningen; namnet och agentens läge följer `agent`.
  const marke = agent || ritasSomAgent === true;
  const avatar = <OpsIdentity name={name} seed={seed} imageUrl={imageUrl || undefined} icon={icon} size="medlem" rund={!marke} agent={marke} utseende={utseende} />;
  const rollUnder = kompakt && !agent ? (roll === "agare" ? t.agare : roll === "admin" ? t.admin : roll === "gast" ? t.gast : t.medlem) : "";
  const under = undertext !== undefined && undertext !== null && undertext !== "" && undertext !== false ? undertext : rollUnder;
  const harUnder = Boolean(under);
  // Den kompakta agentradens punkt ritas bara för en KÄND status (cllp/lifehub.app#1543, #1552). Vila och ingen status går inte att skilja åt.
  const punktlage = kompakt && agent ? agentVakenLage({ dok: agentDok, vackt: agentVackt }).lage : "vila";
  const harPunkt = punktlage !== "vila";
  return (
    <span className="flex min-w-0 flex-1 items-center gap-3" data-medlemsrad-form="">
      {avatarTillagg ? (
        <span className="relative flex shrink-0" data-medlem-avatar="">
          {avatar}
          {avatarTillagg}
        </span>
      ) : (
        <span className="flex shrink-0">{avatar}</span>
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-2">
          {agent && !kompakt ? (
            <span
              className={cx("min-w-0 text-etikett", laddar || avstangd ? "text-ink-muted" : "text-ink")}
              data-namn-saknas={saknas && !laddar ? "" : undefined}
              data-namn-laddas={laddar ? "" : undefined}
            >
              <OpsAgentVaken namn={name} dok={agentDok} vackt={agentVackt} sprak={sprak} />
            </span>
          ) : agent ? (
            <span
              className={cx("min-w-0 truncate text-etikett", laddar || avstangd ? "text-ink-muted" : "text-ink")}
              data-namn-saknas={saknas && !laddar ? "" : undefined}
              data-namn-laddas={laddar ? "" : undefined}
            >
              {name}
            </span>
          ) : (
            <span
              className={cx("min-w-0 truncate text-etikett", laddar || avstangd ? "text-ink-muted" : "text-ink")}
              data-namn-saknas={saknas && !laddar ? "" : undefined}
              data-namn-laddas={laddar ? "" : undefined}
            >
              {name}
            </span>
          )}
          {marke ? (
            <span className="shrink-0" data-pill="ai">
              <OpsPill tone="accent" size="liten">{t.ai}</OpsPill>
            </span>
          ) : null}
          {konto ? (
            <span className="shrink-0" data-pill="konto">
              <OpsPill tone="neutral" size="liten">{t.konto}</OpsPill>
            </span>
          ) : null}
          {!kompakt && roll === "agare" ? (
            <span className="shrink-0" data-pill="agare">
              <OpsPill tone="success" size="liten">{t.agare}</OpsPill>
            </span>
          ) : null}
          {!kompakt && roll === "admin" ? (
            <span className="shrink-0" data-pill="admin">
              <OpsPill tone="neutral" size="liten">{t.admin}</OpsPill>
            </span>
          ) : null}
          {!kompakt && roll === "gast" ? (
            <span className="shrink-0" data-pill="gast">
              <OpsPill tone="neutral" size="liten">{t.gast}</OpsPill>
            </span>
          ) : null}
          {avstangd ? (
            <span className="shrink-0" data-pill="avstangd">
              <OpsPill tone="neutral" size="liten">{t.avstangd}</OpsPill>
            </span>
          ) : null}
        </span>
        {harUnder || harPunkt ? (
          <span className="flex min-w-0 items-center gap-1.5 text-liten text-ink-muted" data-medlemsrad-under="">
            {harPunkt ? <KompaktAgentpunkt namn={name} lage={punktlage} /> : null}
            {harUnder ? <span className="min-w-0 truncate">{under}</span> : null}
          </span>
        ) : null}
      </span>
    </span>
  );
}

/**
 * Punkten på den kompakta agentraden, samma läge som #1543. ⛔ Ritas aldrig i vila: utan känd status vet vi inte om agenten sover, så en grå punkt
 * hade påstått något ingen mätt. (Skissen för #1552 ritade en grå punkt. Den togs bort.)
 * @param {{ namn: string, lage: "arbetar" | "vackt" }} p
 */
function KompaktAgentpunkt({ namn, lage }) {
  return <span role="img" aria-label={namn} data-agent-vaken-punkt={lage} className={cx("size-2 shrink-0 rounded-full", lage === "arbetar" ? "bg-success" : "bg-success/40")} />;
}

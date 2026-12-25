import { cx } from "../lib/cx.js";
import { identityTone, initials } from "../lib/identity.js";
import { OpsAgentMarke } from "./OpsAgentMarke.jsx";

/**
 * Identitetsmärke för en grupp, ett projekt eller en person.
 *
 * ⛔ IDENTITET BÄRS ALDRIG AV EN FÄRGAD PRICK. En prick säger ingenting till
 * den som inte redan lärt sig färgkoden, den går inte att läsa upp för en
 * skärmläsare, och den är oanvändbar för var tjugonde man. Märket visar bild,
 * ikon eller initialer, och färgen är bakgrund till det, aldrig budskapet.
 *
 * ⛔ Tonen väljs ur `seed`, som ska vara ett STABILT id. Inte namnet. Härleds
 * färgen ur namnet byter gruppen färg den dag någon rättar en stavning, och då
 * är färgen värdelös som igenkänning.
 */

/**
 * ⛔ Klassnamnen står utskrivna, inte byggda med `bg-identity-${n}`.
 *
 * Tailwind läser källkoden som text och hittar bara klasser som faktiskt står
 * där. En interpolerad sträng genererar ingen CSS, och resultatet är ett märke
 * utan bakgrundsfärg som fungerar i utvecklingsläge och försvinner i bygget.
 */
const TONKLASSER = {
  1: "bg-identity-1",
  2: "bg-identity-2",
  3: "bg-identity-3",
  4: "bg-identity-4",
  5: "bg-identity-5",
  6: "bg-identity-6",
};

const STORLEKAR = {
  /** 20px: SessionStudios gruppmärke i kortet (GroupCard.jsx:71) och avatarraden (Avatar size 5). #161. */
  xs: "size-5 text-liten",
  sm: "size-6 text-meta",
  md: "size-9 text-brod",
  /** 34 px (0.30.1): SessionStudios märke i den infällda remsan, `AppSidebar.jsx:95` `GroupMark sizePx={34}` i en 40 px ruta med kant. */
  rail: "size-8.5 text-brod",
  /** 32 px (0.32.0, #180 G2): SS `Avatar size={8}` i detaljsidans medlemslista, `GroupDetailView.jsx`. */
  medlem: "size-8 text-meta",
  lg: "size-12 text-brod",
  /** 56 px (0.32.0, #180 G2): SS `GroupMark sizePx={56}` i detaljsidans rubrik. */
  xl: "size-14 text-titel",
  /** 28 px (0.30.0, #173): SessionStudios avatar i toppraden, `AppHeader.jsx:463`. Alltid rund, se `rund`. */
  avatar: "size-7 text-liten",
};

/**
 * @param {object} props
 * @param {string} props.name Visningsnamn. Används för initialer och som alternativtext.
 * @param {string} props.seed Stabilt id som bestämmer tonen NÄR `tone` inte skickas in. Aldrig namnet.
 * @param {string} [props.imageUrl]
 * @param {"xs"|"sm"|"md"|"rail"|"medlem"|"lg"|"xl"|"avatar"} [props.size]
 * @param {import("react").ComponentType<{size?: number}>} [props.icon] En egen ikon i stället för initialer,
 *   ritad bara när `imageUrl` saknas (#164, korrigering C: "standardikon plus färg kräver ingen Storage").
 *   Ramverket känner inte till vilka ikoner som finns, appen skickar in komponenten (se `src/lib/profilikoner.js`
 *   för profilvyns karta).
 * @param {string} [props.initialer] Egna initialer (1 till 3 tecken) i stället för de som härleds ur `name` (0.32.0, #180: en grupps `initialer:AB`).
 *   Ritas bara när varken `imageUrl` eller `icon` finns. En ikon väger tyngre: den är ett uttryckligt val av samma slag.
 * @param {boolean} [props.rund] Rund i stället för rundad ruta. Förval falskt, utom för `size="avatar"` som alltid är rund (SS avatar är en cirkel, en grupp är en rundad ruta: formen säger vilket).
 * @param {1|2|3|4|5|6} [props.tone] Åsidosätter tonen `identityTone(seed)` annars härleder. Ett UTTRYCKLIGT val,
 *   t.ex. personens sparade `farg` (#164), väger tyngre än det härledda.
 * @param {number} [props.kulor] (0.65.0, #265) En GRUPPS kulör i grader (0 till 359). Ges den ritas märket som gruppmärke: ikonen eller
 *   initialerna i kulören på en tonad platta av samma kulör (`.ops-gruppmarke` i tokens.css, ljushet och mättnad ur temat). Vinner över
 *   `tone`. `gruppmarkeProps` sätter den för varje grupp, och sedan 0.70.0 `personmarkeProps` för varje person (lifehub.identity#27).
 * @param {boolean} [props.agent] (cllp/lifehub.app#1633) Raden är en agent: `OpsAgentMarke` ritas, med antenn, i samma yttermått. `imageUrl` och `icon`
 *   står i rutan (ordningen i `OpsAgentMarke`). `initialer`, `tone`, `kulor` och `rund` räknas inte: en agent ser aldrig ut som en människa.
 * @param {import("../lib/agentutseende.js").Agentutseende | null} [props.utseende] Agentens valda ikon och färg. Läses bara med `agent`.
 * @param {boolean} [props.pausad] (cllp/lifehub.app#1739) Agenten är pausad, se `OpsAgentMarke`. Läses bara med `agent`.
 */
export function OpsIdentity({ name, seed, imageUrl, size = "md", icon: Icon, tone, initialer, kulor, rund = false, agent = false, utseende, pausad = false }) {
  const storlekKlass = STORLEKAR[size];
  if (!storlekKlass) {
    throw new Error(`OpsIdentity: okänd size "${size}". Giltiga: ${Object.keys(STORLEKAR).join(", ")}.`);
  }
  if (agent) {
    return <OpsAgentMarke name={name} utseende={utseende} size={size} imageUrl={imageUrl} icon={Icon} pausad={pausad} />;
  }
  if (!seed) {
    throw new Error("OpsIdentity: seed krävs och ska vara ett stabilt id. Utan den blir tonen slumpad, och då byter samma grupp färg mellan två renderingar.");
  }

  const base = cx("inline-flex shrink-0 items-center justify-center overflow-hidden", rund || size === "avatar" ? "rounded-full" : "rounded-md", storlekKlass);

  if (imageUrl) {
    // Bilden har alt="" och märket bär namnet, annars läses namnet upp två
    // gånger i rad av skärmläsaren.
    return (
      <span className={base} role="img" aria-label={name}>
        <img src={imageUrl} alt="" className="size-full object-cover" />
      </span>
    );
  }

  const ikonStorlek = size === "xl" ? 28 : size === "lg" ? 24 : size === "xs" || size === "sm" || size === "avatar" ? 12 : 18;

  if (typeof kulor === "number" && Number.isFinite(kulor)) {
    // ⛔ KULÖREN ÄR ETT TAL I EN CSS-VARIABEL, INTE EN KLASS: 360 kulörer kan inte stå utskrivna för Tailwind, och färgen räknas i
    // tokens.css ur temats ljushet och mättnad. Värdet avrundas och hålls inom 0 till 359 så att ingen sträng når stilen.
    const grader = ((Math.round(kulor) % 360) + 360) % 360;
    return (
      <span
        className={cx(base, "ops-gruppmarke font-semibold")}
        style={/** @type {import("react").CSSProperties} */ ({ "--grupp-kulor": grader })}
        role="img"
        aria-label={name}
        data-grupp-kulor={grader}
      >
        <span aria-hidden="true">{Icon ? <Icon size={ikonStorlek} /> : initialer || initials(name)}</span>
      </span>
    );
  }

  const vaildTone = tone && TONKLASSER[tone] ? tone : identityTone(seed);

  return (
    <span className={cx(base, TONKLASSER[vaildTone], "font-semibold text-ink-inverse")} role="img" aria-label={name}>
      <span aria-hidden="true">{Icon ? <Icon size={ikonStorlek} /> : initialer || initials(name)}</span>
    </span>
  );
}

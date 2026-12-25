/**
 * En agents utseende: en ikon och en färg ur ett bibliotek (cllp/lifehub.app#1633).
 *
 * CP 2026-12-23: "Det ska alltid synas att det är en agent. Med någon typ av antenn på bubblan." och "Själva ikonen är ju bra om alla kan välja så att
 * man känner igen sin agent, vem som är vem."
 *
 * ⛔ SAMMA KONTRAKT I ALLA TRE REPON: `utseende: { ikon: string, farg: string }` på samma objekt som bär agentens namn. Nycklarna här är de enda.
 * Nyckeln för en ikon är lucide-ikonens namn.
 *
 * ⛔ REN DATA, INGA IKONER. Den här filen följer med i första vyns JS. Ritningarna ligger i `agentikonkatalog.jsx` och laddas först när de behövs.
 */

/** @typedef {{ ikon?: string, farg?: string }} Agentutseende */

/**
 * Ikonerna, i den ordning väljaren ritar dem. En sträng som delas, eftersom lucide-namnet för solen är samma ord som en engelsk förkortad veckodag:
 * här är de ikonnamn och inga datum.
 */
export const AGENT_IKONER = Object.freeze(
  "hammer feather telescope calculator party-popper handshake rocket compass leaf flame moon sun cat bird fish gem anchor palette music coffee zap cloud sprout glasses".split(" "),
);

/** Färgerna, i den ordning väljaren ritar dem. */
export const AGENT_FARGER = Object.freeze(/** @type {const} */ (["gron", "bla", "rosa", "orange", "sand", "turkos", "lila", "gra"]));

/**
 * Färgens token i `ops-framework/tokens.css` per nyckel. Värdet står bara där, och är detsamma i ljust och mörkt tema (vit ikon mot alla åtta).
 * Numrerade token, för tokennamn bär inga färgord (`check-tokens`).
 */
export const AGENT_FARGTOKEN = Object.freeze(Object.fromEntries(AGENT_FARGER.map((n, i) => [n, `--color-agent-${i + 1}`])));

/** Förvalets färg. Förvalets ikon är agentikonen (`bot`), som redan finns i första vyn. */
export const AGENT_FORVALSFARG = "gra";

/**
 * Ritas raden med agentens märke? Antingen är den en agent (`typ: "agent"`), eller så säger appen det med `ritasSomAgent: true`
 * (cllp/lifehub.app#1633): ett inloggningskonto som är en AI är `typ: "person"` i datan och i all logik, men ritas med antenn.
 *
 * ⛔ FÄLTET STYR BARA RITNINGEN: märket och pillret AI. Vem som väcks eller tillfrågas, roller, Ta bort och privata samtal läser `typ`.
 *
 * ⛔ FÄLTET SÄTTS AV APPEN EFTER LÄSNINGEN OCH SPARAS ALDRIG. `byggMedlemskap` släpper inte igenom det.
 *
 * @param {unknown} rad En rad med namn och bild, i valfri form.
 * @returns {boolean}
 */
export function ritasRadenSomAgent(rad) {
  const r = /** @type {{ typ?: unknown, ritasSomAgent?: unknown } | null | undefined} */ (rad);
  return r?.typ === "agent" || r?.ritasSomAgent === true;
}

/**
 * Det appen svarar på `agentFor(uid)` i `OpsKommentarer` och `OpsOmrostning`.
 *
 * - `null` eller `undefined`: en människa.
 * - `{ utseende, bild }`: en agent, ritad med märket och antennen.
 * - `{ program: true, bild }` (cllp/lifehub.app#1437): ett program, en API-nyckel. Det är aldrig en medlem och ritas med sin bild, aldrig med
 *   antennen eller AI-märket och aldrig med en människas initialer. `bild` ska vara appens nyckelbild. Saknas den ritar komponenten en nyckel.
 *
 * @typedef {{ program?: boolean, utseende?: Agentutseende, bild?: string }} Agentsvar
 */

/**
 * Så ritas den som ett `agentFor`-svar handlar om. EN läsare av svaret, så att komponenterna inte kan säga olika om ett program.
 *
 * @param {Agentsvar | null | undefined} svar
 * @param {boolean} [sagdAgent] Sant när posten själv säger att en agent skrev den. Ett program vinner över det.
 * @returns {{ program: boolean, agent: boolean, bild: string | undefined, utseende: Agentutseende | undefined }}
 */
export function ritasSvaret(svar, sagdAgent = false) {
  if (svar?.program === true) return { program: true, agent: false, bild: svar.bild || undefined, utseende: undefined };
  return { program: false, agent: sagdAgent || Boolean(svar), bild: svar?.bild || undefined, utseende: svar?.utseende };
}

/**
 * Det som ska ritas. Saknat eller okänt värde ger förvalet, var för sig: `ikon: null` ritas som agentikonen, och färgen blir grå.
 *
 * ⛔ KASTAR ALDRIG. En rad som en nyare app skrivit med en ikon som den här versionen inte känner ska ritas, inte fälla listan.
 *
 * @param {unknown} utseende
 * @returns {{ ikon: string | null, farg: (typeof AGENT_FARGER)[number] }}
 */
export function agentutseende(utseende) {
  const u = utseende && typeof utseende === "object" ? /** @type {Record<string, unknown>} */ (utseende) : {};
  const ikon = AGENT_IKONER.find((n) => n === u.ikon) ?? null;
  const farg = AGENT_FARGER.find((n) => n === u.farg) ?? AGENT_FORVALSFARG;
  return { ikon, farg };
}

/** (cllp/lifehub.app#1739) Ordet för en pausad agent, där appen inte gett en egen undertext och som märkets alternativtext. */
export const ORD_AGENTPAUS = { pausad: { sv: "pausad", en: "paused" }, pausadRad: { sv: "Pausad", en: "Paused" } };

/**
 * (cllp/lifehub.app#1739) Raden om pausen för en medlem: appens `undertext`, annars "Pausad". Tom när medlemmen inte är pausad.
 * @param {{ pausad?: boolean, undertext?: string } | null | undefined} m @param {string} sprak
 */
export const pausradFor = (m, sprak) => (m?.pausad === true ? m.undertext?.trim() || ORD_AGENTPAUS.pausadRad[sprak === "en" ? "en" : "sv"] : "");

/** Samma rad efter ett namn och ett komma: "Claude, pausad till kl 9". @param {{ pausad?: boolean, undertext?: string } | null | undefined} m @param {string} sprak */
export const pausradEfterNamn = (m, sprak) => {
  const rad = pausradFor(m, sprak);
  return rad.charAt(0).toLocaleLowerCase(sprak) + rad.slice(1);
};

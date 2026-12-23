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

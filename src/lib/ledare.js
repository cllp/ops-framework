/**
 * Vem som leder en grupp: ägaren och admin, med ett aktivt medlemskap (0.287.0, cllp/lifehub.app#1067 skiva 4).
 *
 * EGEN FIL UTAN IMPORTER. Två saker frågar samma sak: vilka grupper som står först (`ledandeForst` i `grupplage.js`) och vem som får
 * rapportera vilka som var med (`farRapportera` i `deltagande.js`). Svaret ska ha ett hem (regel 2), och en liten fil utan beroenden kan
 * båda importera utan att dra in varandra.
 */

/**
 * Rollerna som leder en grupp: ägaren och admin. Samma två som `opsArAdmin` i `regelfragment()` släpper in, och samma två som får
 * rapportera vilka som var med (`farRapportera` i `deltagande.js`).
 */
export const LEDARROLLER = /** @type {const} */ (["agare", "admin"]);

/**
 * Om ett medlemskap, eller en grupprad som bär personens roll, leder gruppen: rollen är ägare eller admin och medlemskapet är aktivt.
 *
 * EN VILANDE ROLL LEDER INTE. Ett avslutat eller avstängt medlemskap med rollen admin är en före detta admin, och en grupp där man
 * inte längre får något ska inte stå först.
 *
 * EN SAKNAD STATUS LÄSES SOM AKTIV, som i `medlemsinfo` och `byggMottagare`. En grupprad i appen bär rollen men inte statusen, eftersom
 * raderna bara byggs ur aktiva medlemskap (`minaGrupper`).
 *
 * @param {{ roll?: unknown, status?: unknown } | null | undefined} m
 * @returns {boolean}
 */
export function arLedare(m) {
  if (!m) return false;
  const status = m.status ?? "aktiv";
  return status === "aktiv" && /** @type {readonly unknown[]} */ (LEDARROLLER).includes(m.roll);
}

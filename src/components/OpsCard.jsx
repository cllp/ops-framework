import { cx } from "../lib/cx.js";
import { kantKlass } from "../lib/kant.js";
import { slagKant } from "../lib/slag.js";

/**
 * Kort.
 *
 * ⛔ En box sätter aldrig sin egen radie eller skugga. Tre olika "kort" i samma
 * vy är det första någon lägger märke till utan att kunna säga varför något
 * känns slarvigt. Radien kommer ur tokenkontraktet och varianterna är fyra.
 */

const TONER = {
  raised: "bg-raised border-line",
  sunken: "bg-sunken border-transparent",
  plain: "bg-canvas border-line",
};

/**
 * ⛔ #167: FÖRVAL UTAN SYNLIG KANT, MÄTT MOT SESSIONSTUDIO.
 * `tokens/sessionstudio-profil.json` "kort": SessionStudios kort skiljer sig
 * från sidan med en TONSKILLNAD (`bg-card` mot `bg-primary`), aldrig med en
 * kant. `OpsCard` satte tidigare `border` ovillkorligt på alla fyra
 * varianter. `kant` är nu ett eget val, förvalt `false`. Ytan (`tone`) bär
 * fortfarande skillnaden mot bakgrunden, kanten är ett extra val däröver.
 */

/**
 * @param {object} props
 * @param {"raised"|"sunken"|"plain"} [props.tone]
 * @param {boolean} [props.rad] En listpost direkt på sidan, utan rundad kortyta. Bevarar innehåll, slag och identitet. Förval false.
 * @param {boolean} [props.kant] Synlig kant (`border`). Förval `false`: SessionStudio skiljer
 *   kortet från sidan med `tone` (tonskillnad), aldrig med en kant. Sätt `true`
 *   för ytor som behöver en synlig avgränsning ändå (t.ex. mot en likfärgad granne).
 * @param {boolean} [props.elevated] Skugga. Används för det som ligger ÖVER sidan, inte för att lyfta fram.
 * @param {boolean} [props.flush] Ingen inre padding. För kort som bär en lista kant i kant.
 * @param {"kort"|"bubbla"} [props.rounding] Hur mjukt hörnet är. `kort` (8 px) är
 *   förvalet och gäller allt som är en RUTA: en panel, en sektion, en tabell.
 *   `bubbla` (24 px) är för det som är ett OBJEKT i en ström, alltså en händelse,
 *   ett meddelande, ett kort i en lista man bläddrar igenom.
 *   ⛔ TVÅ RADIER OCH INTE EN SKALA. Skillnaden ska gå att se utan att jämföra;
 *   ett tredje steg emellan gör att ingen av dem längre betyder något.
 * @param {1|2|3|4|5|6} [props.edge] Färgad vänsterkant ur identitetspaletten. För kort som tillhör något: en scope, en grupp, en avdelning.
 * @param {string} [props.edgeLabel] Vad kanten betyder, för skärmläsare. ⛔ Krävs när `edge` används.
 * @param {1|2|3} [props.slag] Vad kortet ÄR, ur slagpaletten. Samma ton som kalenderns prick för samma post.
 *   ⛔ Vinner över `edge` när båda finns. Se `lib/slag.js`.
 * @param {string} [props.slagLabel] Vad slaget heter. ⛔ Krävs när `slag` används.
 * @param {string} [props.id]
 * @param {import("react").ReactNode} props.children
 */
export function OpsCard({ rad = false, tone = "raised", rounding = "kort", kant = false, elevated = false, flush = false, edge, edgeLabel, slag, slagLabel, id, children }) {
  const tonKlass = TONER[tone];
  if (!tonKlass) {
    throw new Error(`OpsCard: okänd tone "${tone}". Giltiga: ${Object.keys(TONER).join(", ")}.`);
  }

  /*
   * ⛔ 24 px ÄR MÄTT MOT FÖREBILDEN OCH INTE VALT PÅ KÄNSLA. SessionStudios
   * `--radius-card` är 1.5rem, alltså 24 px, och vår `--radius-3xl` råkade
   * redan vara exakt det. CP 2026-09-22: "Samma mjuka SS-rundning på alla
   * händelsebubblor (hög radius / squircle som SessionStudio session-kort)."
   *
   * ⛔ INGET NYTT TOKEN. Steget fanns, det användes bara inte här.
   */
  const rundningKlass = RUNDNINGAR[rounding];
  if (!rundningKlass) {
    throw new Error(`OpsCard: okänd rounding "${rounding}". Giltiga: ${Object.keys(RUNDNINGAR).join(", ")}.`);
  }

  // ⛔ KANTEN OCH DESS KRAV BOR I `lib/kant.js`, eftersom kalenderns postkort
  // ritar samma sak. Se den filen för varför ett ord krävs.
  /*
   * ⛔ SLAGET VINNER ÖVER `edge`. `edge` säger VEM kortet tillhör, `slag` säger
   * VAD det är, och bara det senare har en motsvarighet som prick i kalendern.
   * Vann `edge` skulle samma post kunna bära två färger på två ytor.
   */
  const kanten = slagKant(slag, slagLabel, "OpsCard") || kantKlass(edge, edgeLabel, "OpsCard");

  return (
    <div
      id={id}
      className={cx(
        rad ? "rounded-none bg-transparent" : rundningKlass,
        !rad && kant && "border",
        !rad && tonKlass,
        // Kanten ritas som en tjockare vänsterram i stället för ett extra
        // element, så den följer radien och inte kan hamna utanför kortet.
        kanten && cx(rad ? "border-l-3" : "border-l-4", kanten), // streck-ok: Slagets färg med obligatoriskt ord, inte en avdelare mellan poster (CP #1313).
        !rad && elevated && "shadow-md",
        // ⛔ #157: `--card-padding` och inte `p-4`. Talet bor i tokens.css, så
        // en justering mot SessionStudios mått (20 px) gäller varje kort och
        // inte bara det här stället.
        rad ? cx("py-4", kanten && "pl-3") : flush ? "p-0 overflow-hidden" : "p-(--card-padding)",
      )}
    >
      {kanten ? <span className="sr-only">{slagLabel || edgeLabel}</span> : null}
      {children}
    </div>
  );
}

const RUNDNINGAR = /** @type {const} */ ({
  // ⛔ #164: `kort` var `rounded-lg`. Det var rätt så länge `--radius-lg` var
  // 8px (SessionStudios eget kortmått), men #164 flyttade den skalan och
  // `--radius-lg` är nu 16px (SessionStudios `.rounded-app` `--radius-lg`,
  // ett annat mått). Kortet ska följa `--radius-card` (24px, SessionStudios
  // eget kortsteg, `.rounded-app` `--radius-card`), namngivet och inte ett
  // sammanträffande med en generisk skalsteg.
  kort: "rounded-[var(--radius-card)]",
  bubbla: "rounded-3xl",
});

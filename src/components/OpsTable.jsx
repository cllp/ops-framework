import { cx } from "../lib/cx.js";

/**
 * Tabell.
 *
 * ⛔ Den viktigaste raden i filen är `overflow-x-auto` på omslaget. En tabell
 * som är bredare än skärmen ska scrolla i SIN EGEN behållare. Utan det scrollar
 * hela sidan i sidled på telefon, och då glider rubrik och innehåll isär så att
 * inget går att läsa. Det är ett fel som aldrig syns på en stor skärm.
 *
 * ⛔ Cellvärden får vara React-noder, och det bryter INTE det stängda API:et.
 * Skillnaden är att en nod är *innehåll*, medan `className` är *utseende*. En
 * tabell utan möjlighet att lägga ett piller i en cell är oanvändbar, men den
 * behöver aldrig kunna färgas om utifrån.
 *
 * ⛔ Siffror högerställs och får `tabular-nums`. Beloppskolumner med
 * proportionella siffror gör att kronorna inte linjerar, och då går kolumnen
 * inte att summera med ögat, vilket är hela poängen med en beloppskolumn.
 *
 * ⛔ DEN LÅSTA KOLUMNEN LIGGER UNDER APPSKALET, OCH DET ÄR MÄTT. Kolumnen låg
 * på `--z-sticky`, samma lager som OpsAppShells header. Vid lika z-index avgör
 * dokumentordningen, och tabellen står i `main`, alltså efter `header`. Följden
 * på telefon 2026-09-18: kolumnen målade rakt över headern under scroll, och
 * logotyp, inkorg och temaknapp försvann bakom en tabellcell. Appskalet ligger
 * nu på `--z-chrome` och tabellen rör det inte.
 *
 * ⛔ Det finns med flit ingen `onRowClick`. En klickbar `<tr>` går inte att nå
 * med tangentbord, och att ge raden `role="button"` förstör tabellsemantiken:
 * en rad kan inte vara både rad och knapp. Lägg en länk eller en knapp i en
 * cell i stället. Samma regel som i OpsListRow, av samma skäl.
 */

/**
 * @typedef {object} Kolumn
 * @property {string} key
 * @property {string} label
 * @property {boolean} [numeric] Högerställd med tabular-nums.
 * @property {boolean} [tight] Kolumnen tar bara den bredd innehållet kräver.
 */

/**
 * @param {object} props
 * @param {Kolumn[]} props.columns
 * @param {Record<string, any>[]} props.rows Varje rad behöver ett `id`.
 * @param {string} props.caption Läses av skärmläsare. Dölj den visuellt med `hideCaption`.
 * @param {boolean} [props.hideCaption]
 * @param {boolean} [props.stickyHeader]
 * @param {import("react").ReactNode} [props.empty] Visas i stället för tom tabellkropp.
 */
export function OpsTable({ columns, rows, caption, hideCaption = false, stickyHeader = false, empty }) {
  if (!Array.isArray(columns) || columns.length === 0) {
    throw new Error("OpsTable: columns krävs och måste ha minst en kolumn.");
  }
  if (!caption) {
    throw new Error(
      "OpsTable: caption krävs. Den är det enda som talar om för en skärmläsare vad tabellen innehåller, och utan den är en tabell bara ett rutnät av lösryckta värden.",
    );
  }

  if (Array.isArray(rows) && rows.length === 0 && empty) {
    return <>{empty}</>;
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse text-etikett">
        <caption className={cx("text-left text-etikett text-ink-muted", hideCaption ? "sr-only" : "pb-2")}>{caption}</caption>
        <thead>
          <tr>
            {columns.map((k, i) => (
              <th
                key={k.key}
                scope="col"
                className={cx(
                  // ⛔ #167: font-medium, inte font-semibold. Samma mätning
                  // som OpsStat: semibold är för rubriker på ink, inte för en
                  // sekundärfärgad etikett (SessionStudio, se OpsStat.jsx).
                  "px-3 py-2 text-etikett font-medium text-ink-secondary",
                  k.numeric ? "text-right" : "text-left",
                  k.tight && "w-px whitespace-nowrap",
                  // ⛔ Första kolumnen låses vid vänsterkanten så radrubriken syns
                  // medan beloppskolumnerna scrollar förbi. Bakgrund krävs, annars
                  // lyser innehållet under igenom. bg-raised: tabellen bor på ett
                  // OpsCard (raised).
                  i === 0 && "sticky left-0 bg-raised",
                  stickyHeader && "sticky top-0 bg-raised",
                  // ⛔ ETT LAGER PER CELL, ALDRIG TVÅ KLASSER SOM SÄTTER SAMMA SAK.
                  // Rubrikraden måste ligga över den låsta kolumnen, annars glider
                  // tbody-cellerna över sina egna rubriker när båda är på: tbody
                  // står efter thead i dokumentet och vinner vid lika z-index.
                  stickyHeader ? "z-(--z-sticky-header)" : i === 0 && "z-(--z-sticky)",
                )}
              >
                {k.label}
              </th>
            ))}
          </tr>
        </thead>
        {/* Raderna skiljs med ytans ton och inte med linjer (cllp/lifehub.app#1312). Den låsta första cellen följer sin rads ton. */}
        <tbody>
          {(rows ?? []).map((row) => (
            <tr key={row.id} className="group/rad odd:bg-hover">
              {columns.map((k, i) => (
                <td
                  key={k.key}
                  className={cx(
                    "px-3 py-2 align-top text-ink",
                    // ⛔ `whitespace-nowrap` PÅ SIFFERKOLUMNER, och det är mätt.
                    // I en 390 px vy bröt "126 720 kr" mellan talet och "kr", och
                    // "2026-08" mitt i årtalet. Ett tal som bryts mitt itu läses
                    // som två tal, och hela skälet till en beloppskolumn är att
                    // den ska gå att summera med ögat.
                    //
                    // Tabellen scrollar redan i sin EGEN behållare
                    // (`overflow-x-auto` på omslaget), så en kolumn som vägrar
                    // brytas ger scroll i tabellen och aldrig i sidan.
                    k.numeric ? "text-right tabular-nums whitespace-nowrap" : "text-left",
                    k.tight && "whitespace-nowrap",
                    i === 0 && "sticky left-0 z-(--z-sticky) bg-raised group-odd/rad:bg-hover",
                  )}
                >
                  {row[k.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Påminnelser i en kalenderfil (.ics), på platsen `bibliotek.visare` (cllp/lifehub.app#1842): Biblioteket, en äldre version, eget fönster och en delad länk.
 *
 * ⛔ RAMVERKET HÄMTAR FILEN, MODULEN RITAR TEXTEN. Komponenten får `{ innehall, namn, fyll }` och aldrig filens adress.
 */

/** Påminnelsernas rubriker i filen. @param {string} innehall */
export const rubriker = (innehall) => [...innehall.matchAll(/BEGIN:VTODO[\s\S]*?\nSUMMARY:(.*)/g)].map((m) => m[1].trim());

/** Är en textfil modulens? Bara för `tolkar`: en fil av modulens egen typ är alltid dess. @param {string} innehall */
export const arPaminnelser = (innehall) => rubriker(innehall).length > 0;

/** @param {{ innehall: string, namn: string }} props */
export default function PaminnelserFil({ innehall, namn }) {
  return (
    <ul aria-label={namn} className="m-0 flex flex-col gap-1 pl-5 text-etikett text-ink">
      {rubriker(innehall).map((rubrik, i) => (
        <li key={i}>{rubrik}</li>
      ))}
    </ul>
  );
}

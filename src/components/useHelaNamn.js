import { useLayoutEffect, useState } from "react";

/**
 * Rutnät av verktyg där inget namn kapas (cllp/lifehub.app#1748).
 *
 * ⛔ ORSAKEN VAR SPALTANTALET, INTE TEXTEN. Arket hade alltid fyra spalter och sidan Verktyg alltid två, så en ruta kunde bli smalare än namnets längsta
 * ord, och ordet klipptes ("Meddelande" på en 390 px telefon). CSS har inget spaltantal som följer innehållet (`repeat(auto-fit, max-content)` går
 * inte), så det räknas här: klasserna säger det STÖRSTA antalet, och blir rutan smalare än det längsta ordet kräver dras antalet ned tills ordet ryms.
 * Alla spalter förblir lika breda. Ryms namnen står rutnätet orört.
 *
 * Namnen märks med `data-verktygsnamn` och ligger i var sin `li`. Mätningen läser `offsetWidth`, som inte påverkas av arkets inzoomning.
 *
 * @returns {(lista: HTMLUListElement | null) => void} Sätts som `ref` på listan.
 */
export function useHelaNamn() {
  const [lista, setLista] = useState(/** @type {HTMLUListElement | null} */ (null));

  useLayoutEffect(() => {
    if (lista) passaSpalter(lista);
  });

  useLayoutEffect(() => {
    if (!lista || typeof ResizeObserver !== "function") return undefined;
    // Ny bredd, ny textstorlek och ett typsnitt som kommer sent ändrar alla listans mått.
    const vakt = new ResizeObserver(() => passaSpalter(lista));
    vakt.observe(lista);
    return () => vakt.disconnect();
  }, [lista]);

  return setLista;
}

/** @param {HTMLElement} lista */
function passaSpalter(lista) {
  lista.style.gridTemplateColumns = "";
  const bredd = lista.clientWidth;
  if (!bredd) return;
  const stil = getComputedStyle(lista);
  const storst = stil.gridTemplateColumns.split(" ").length;
  const lucka = parseFloat(stil.columnGap) || 0;
  let behov = 0;
  for (const namn of /** @type {NodeListOf<HTMLElement>} */ (lista.querySelectorAll("[data-verktygsnamn]"))) {
    const ruta = namn.closest("li");
    if (!ruta) continue;
    const runtom = ruta.offsetWidth - namn.offsetWidth;
    namn.style.width = "min-content";
    // `offsetWidth` är avrundat till heltal, så en pixel läggs till.
    behov = Math.max(behov, runtom + namn.offsetWidth + 1);
    namn.style.width = "";
  }
  const ryms = Math.max(1, Math.floor((bredd + lucka) / (behov + lucka)));
  if (ryms < storst) lista.style.gridTemplateColumns = `repeat(${ryms}, minmax(0, 1fr))`;
}

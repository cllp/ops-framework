/**
 * Vad ett långtryck på en rad erbjuder (lifehub.app#1340): Öppna, källans egna åtgärder och Dela. Samma poster på Idags rader och i
 * kalenderns dagpanel, beslutade här en gång.
 */

/**
 * Radens ord i Idag 2.4 del 2 (0.322.0): långtryckets Öppna och Dela, och svepets Bocka av.
 * @type {{ oppna: { sv: string, en: string }, dela: { sv: string, en: string }, bockaAv: { sv: string, en: string } }}
 */
export const ORD_IDAGRAD = {
  oppna: { sv: "Öppna", en: "Open" },
  dela: { sv: "Dela", en: "Share" },
  bockaAv: { sv: "Bocka av", en: "Check off" },
};

/**
 * ⛔ ETT ÖPPNA, INTE TVÅ (lifehub.app#1337, CP:s inspelning 2026-12-15). Radens eget Öppna står först, för samma tryck på raden gör samma sak.
 * En källåtgärd som HETER Öppna, på något av språken, tas bort när raden har ett eget: två poster med samma namn och olika mål går inte att
 * skilja åt. Källan som vill ha en egen väg ger den ett namn som säger vart den går ("Öppna i Inkorgen"), och då står den kvar. Bara id `oppna`
 * räcker inte: "Öppna i GitHub" med det id:t är en annan sak och ska synas.
 *
 * @param {object} val
 * @param {(() => void) | null} val.oppna Radens eget Öppna, eller `null` när raden inte har något att öppna.
 * @param {ReturnType<typeof import("./radkallor.js").losKnapprad> | null} val.losta Källans knapprad för raden, eller `null`.
 * @param {(href: string, nyFlik: boolean | undefined) => void} val.ga Går till en adress.
 * @param {"sv" | "en"} val.sprak
 * @returns {import("../components/OpsAtgardsblad.jsx").Atgard[]}
 */
export function radPoster({ oppna, losta, ga, sprak }) {
  /** @type {import("../components/OpsAtgardsblad.jsx").Atgard[]} */
  const p = [];
  const somOppna = (/** @type {string} */ etikett) => {
    const e = etikett.trim().toLocaleLowerCase(sprak);
    return e === ORD_IDAGRAD.oppna.sv.toLocaleLowerCase("sv") || e === ORD_IDAGRAD.oppna.en.toLocaleLowerCase("en");
  };
  const kallansOppna = oppna ? losta?.atgarder.filter((a) => somOppna(a.etikett)) ?? [] : [];
  if (oppna) p.push({ id: "oppna", etikett: ORD_IDAGRAD.oppna[sprak], onValj: oppna });
  if (!losta) return p;
  for (const a of losta.atgarder) {
    if (kallansOppna.includes(a)) continue;
    const klick = a.onClick;
    const href = a.href;
    p.push({ id: `kalla-${a.id}`, etikett: a.etikett, onValj: () => (klick ? void klick(undefined) : href ? ga(href, a.nyFlik) : undefined) });
  }
  const delaKlick = losta.dela?.onClick;
  const delaHref = losta.dela?.href;
  if (delaKlick || delaHref) p.push({ id: "dela", etikett: ORD_IDAGRAD.dela[sprak], onValj: () => (delaKlick ? void delaKlick(undefined) : delaHref ? ga(delaHref, losta.dela?.nyFlik) : undefined) });
  return p;
}

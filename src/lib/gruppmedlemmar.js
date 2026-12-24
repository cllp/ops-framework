/**
 * Medlemsantal, avatarer och medlemslista för EN grupp, härledda ur dess medlemskap (0.32.0, #180 G2).
 *
 * ══ ⛔ ETT ANTAL LAGRAS ALDRIG, DET HÄRLEDS (arbetsreglernas punkt 2) ═══════════════════════════════════════
 *
 * Gruppkortet visar "3 medlemmar" och en avatarrad. En kolumn `medlemsantal` på `groups` hade varit en spegel av `memberships`, och
 * en spegel glider: någon lämnar gruppen och siffran står kvar. Läser appen i stället medlemskapen per grupp (regeln tillåter det för
 * medlemmar sedan 0.32.0) räknas allt HÄR, av samma rader som medlemslistan ritas ur. Appen behöver bara lista `memberships` där
 * `groupId` är gruppens, eller alla sina och låta `groupId` här välja.
 *
 * ⛔ BARA AKTIVA. Ett avslutat medlemskap är historik (`MEDLEMSSTATUS`), inte en medlem, och räknas varken i antalet eller i avatarerna.
 * ⛔ ORDNINGEN ÄR ÄGARE, ADMIN, MEDLEM och därefter namn: avatarraden och listan visar de som förvaltar gruppen först, som SS medlemslista.
 * ⛔ FILEN ÄR REN och ligger därför i båda ingångarna: en Cloud Function som svarar med kortets siffror ska inte dra in React.
 */

/** Ordningen rollerna sorteras i. */
const ROLLORDNING = /** @type {Record<string, number>} */ ({ agare: 0, admin: 1, medlem: 2 });

/**
 * En API-nyckels medlemskap (cllp/lifehub.app#1552, #391). Prefixet är det som skiljer nyckeln från en agent:
 * `typ: "agent"` ensamt hade fångat gruppens egna och inbjudna agenter, och prefixet ensamt en person vars uid råkar börja så.
 * ⛔ EN SANNING I RAMVERKET. Listan, räknaren och `medlemsinfo` läser den här. Appen har i dag en egen kopia i
 * `functions/apinyckelform.js`; skiva 2 ska läsa ramverkets, så att chattens @-lista och medlemslistan inte räknar olika.
 */
export const NYCKELMEDLEM_PREFIX = "api_";

/**
 * Är medlemskapet en API-nyckel? Båda villkoren: typen agent och prefixet.
 * @param {{ typ?: unknown, userId?: unknown, id?: unknown } | null | undefined} m
 * @returns {boolean}
 */
export function arNyckelmedlem(m) {
  if (!m || m.typ !== "agent") return false;
  const id = typeof m.userId === "string" && m.userId !== "" ? m.userId : typeof m.id === "string" ? m.id : "";
  return id.startsWith(NYCKELMEDLEM_PREFIX);
}

/**
 * Räknartexten för medlemslistan (cllp/lifehub.app#1552). En person: "1 person". Flera: "2 personer".
 * Noll AI skrivs inte ut. Med AI: "2 personer · 2 AI".
 *
 * @param {number} personer Antalet personkonton. API-nycklar räknas inte.
 * @param {number} [ai] Antalet AI-agenter. 0 eller utelämnad: ingen AI-del.
 * @param {string} [sprak]
 * @returns {string}
 */
export function medlemsraknare(personer, ai = 0, sprak = "sv") {
  const p = Number.isFinite(personer) ? Math.max(0, Math.floor(personer)) : 0;
  const a = Number.isFinite(ai) ? Math.max(0, Math.floor(ai)) : 0;
  const en = sprak === "en";
  const personDel = p === 1 ? "1 person" : en ? `${p} people` : `${p} personer`;
  if (a <= 0) return personDel;
  return `${personDel} · ${a} AI`;
}

/**
 * Tiden som detaljvyn visar: "I dag 08.12", "I går 08.12", annars datum och klockslag.
 * Saknad eller ogiltig tid ger tom sträng, och vyn hittar inte på ett datum.
 *
 * @param {unknown} tid Millisekunder, eller en sträng `Date` kan läsa.
 * @param {{ nu?: number, sprak?: string }} [val]
 * @returns {string}
 */
export function medlemsTidText(tid, { nu = Date.now(), sprak = "sv" } = {}) {
  const ms = typeof tid === "number" ? tid : typeof tid === "string" && tid !== "" ? Date.parse(tid) : NaN;
  if (!Number.isFinite(ms)) return "";
  const en = sprak === "en";
  const locale = en ? "en-GB" : "sv-SE";
  const klocka = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(ms).replace(":", ".");
  const dag = (/** @type {number} */ t) => {
    const d = new Date(t);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  };
  if (dag(ms) === dag(nu)) return `${en ? "Today" : "I dag"} ${klocka}`;
  const igar = new Date(nu);
  igar.setDate(igar.getDate() - 1);
  if (dag(ms) === dag(igar.getTime())) return `${en ? "Yesterday" : "I går"} ${klocka}`;
  const datum = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(ms);
  return `${datum} ${klocka}`;
}

/**
 * Delar en grupps medlemskap i personer och agenter för medlemslistan. API-nycklar lämnas utanför.
 * Inbjudna agenter (`agentAv`) och gruppens egna agenter hamnar bland agenterna. Ett konto som är en AI
 * (`ritasSomAgent`) står kvar bland personerna.
 *
 * @param {ReadonlyArray<{ userId?: string, groupId?: string, roll?: string, typ?: string, status?: string, namn?: string, bild?: string, epost?: string, agentAv?: string, ritasSomAgent?: true, utseende?: import("./agentutseende.js").Agentutseende }>} medlemskap
 * @param {string} [groupId]
 * @returns {{ personer: ReturnType<typeof medlemsinfo>["medlemmar"], agenter: ReturnType<typeof medlemsinfo>["agenter"] }}
 */
export function medlemslistanUr(medlemskap, groupId) {
  if (!Array.isArray(medlemskap)) {
    throw new Error(`medlemslistanUr: medlemskap måste vara en lista rader ur memberships, inte ${typeof medlemskap}.`);
  }
  const utanNycklar = medlemskap.filter((m) => !arNyckelmedlem(m));
  const info = medlemsinfo(utanNycklar, groupId);
  return { personer: info.medlemmar, agenter: info.agenter };
}

/**
 * @typedef {object} Gruppmedlem
 * @property {string} id Personens uid, samma som `OpsIdentity seed`.
 * @property {string} namn Ur medlemskapets denormaliserade `namn` (#138). Tom sträng om det saknas.
 * @property {string} bild Ur medlemskapets `bild`, eller tom sträng.
 * @property {true} [ritasSomAgent] (cllp/lifehub.app#1633) Appens märkning av ett konto som är en AI. Styr bara ritningen.
 * @property {import("./agentutseende.js").Agentutseende} [utseende] Med `ritasSomAgent`.
 * @property {string} [epost] Ur medlemskapets `epost` (0.234.0, cllp/lifehub.app#861). `medlemsinfo` sätter den alltid, tom sträng när adressen saknas; valfri så att en app som bygger raden själv inte måste ha den. Används för sortering och för att räkna bort den som redan är medlem, aldrig som namn åt andra (0.324.0, cllp/lifehub.app#1334).
 * @property {"agare"|"admin"|"medlem"|"gast"} roll `gast` ger pillret Gäst; `medlem` inget piller.
 * @property {string} [undertext] (0.333.0, lifehub.app#1456) Den dämpade raden under namnet, till exempel "Gäst via länk". Appen sätter den; `medlemsinfo` gör det inte.
 */

/**
 * @typedef {object} Medlemsinfo
 * @property {number} medlemsantal Aktiva medlemmar. `0` är ett svar (tom grupp), aldrig utelämnat.
 * @property {ReadonlyArray<{ id: string, namn: string, bild: string, epost?: string, ritasSomAgent?: true, utseende?: import("./agentutseende.js").Agentutseende }>} avatarer ALLA aktiva medlemmar i ordning. Kortet ritar de fyra första och "+N", så N går att räkna ur listan.
 * @property {ReadonlyArray<Gruppmedlem>} medlemmar Samma personer med roll, för medlemslistan.
 * @property {ReadonlyArray<Gruppagent>} agenter Gruppens agenter, aktiva och avstängda (lifehub.app#47). Tom lista när det inte finns någon.
 */

/**
 * @typedef {object} Gruppagent
 * @property {string} id Agentens userId, `agentId(groupId)` för gruppens egen.
 * @property {string} namn
 * @property {"aktiv"|"avstangd"} status
 * @property {string} [bild] (cllp/lifehub.app#1633) Agentens egen bild, ur medlemsraden. Ritas i märket, med antennen kvar.
 * @property {boolean} [konto]
 * @property {import("./agentutseende.js").Agentutseende} [utseende] (cllp/lifehub.app#1633) Agentens valda ikon och färg, ur medlemsraden.
 * @property {"agare"|"admin"|"medlem"|"gast"} [roll]
 * @property {string} [undertext] (0.333.0, lifehub.app#1456) `konto`: agenten har också ett inloggningskonto (pillret Konto). `roll`: en roll utöver AI (pillret Ägare, Admin eller Gäst). Raden under namnet: "Din AI", "Agent för Maja", "Gruppens nyckel". Appen vet vems agenten är; `medlemsinfo` sätter den inte.
 */

/**
 * Det som styr hur en persons rad ritas när appen satt `ritasSomAgent` (cllp/lifehub.app#1633). Utan fältet: inget, så att raden är som förut.
 *
 * @param {{ ritasSomAgent?: unknown, utseende?: import("./agentutseende.js").Agentutseende }} m
 * @returns {{ ritasSomAgent?: true, utseende?: import("./agentutseende.js").Agentutseende }}
 */
function ritfalt(m) {
  if (m.ritasSomAgent !== true) return {};
  return { ritasSomAgent: true, ...(m.utseende ? { utseende: m.utseende } : {}) };
}

/**
 * @param {ReadonlyArray<{ userId?: string, groupId?: string, roll?: string, typ?: string, status?: string, namn?: string, bild?: string, epost?: string, ritasSomAgent?: true, utseende?: import("./agentutseende.js").Agentutseende }>} medlemskap Rader ur `memberships`.
 * @param {string} [groupId] Bara den här gruppens rader. Utelämnad: alla rader räknas som EN grupp, alltså anropas funktionen med en grupps rader.
 * @returns {Medlemsinfo}
 */
export function medlemsinfo(medlemskap, groupId) {
  if (!Array.isArray(medlemskap)) {
    throw new Error(`medlemsinfo: medlemskap måste vara en lista rader ur memberships, inte ${typeof medlemskap}.`);
  }
  /** @type {Gruppmedlem[]} */
  const medlemmar = [];
  /** @type {Gruppagent[]} */
  const agenter = [];
  const sedda = new Set();
  for (const m of medlemskap) {
    if (!m || typeof m.userId !== "string" || m.userId === "") continue;
    if (groupId !== undefined && m.groupId !== groupId) continue;
    // ⛔ EN API-NYCKEL ÄR INTE EN MEDLEM (cllp/lifehub.app#1552, #1437). Den syns under API-nycklar, aldrig i listan eller räknaren.
    if (arNyckelmedlem(m)) continue;
    /*
     * ⛔ AGENTEN ÄR INTE EN AV PERSONERNA (lifehub.app#47). Kortets "3 medlemmar" och avatarraden räknar människor, och
     * en agent i varje grupp hade lagt en robot och en etta till allihop. Den står i `agenter`, också avstängd: annars
     * försvinner den ur listan i samma stund som ägaren stänger av den, och då går den inte att slå på igen.
     */
    if (m.typ === "agent") {
      if ((m.status === "aktiv" || m.status === "avstangd") && !sedda.has(m.userId)) {
        sedda.add(m.userId);
        agenter.push({ id: m.userId, namn: typeof m.namn === "string" ? m.namn : "", status: m.status, ...(m.bild ? { bild: m.bild } : {}), ...(m.utseende ? { utseende: m.utseende } : {}) });
      }
      continue;
    }
    if ((m.status ?? "aktiv") !== "aktiv") continue;
    // Samma person två gånger är samma medlem (nyckeln är härledd, men en lista kan ha slagits ihop av två frågor).
    if (sedda.has(m.userId)) continue;
    sedda.add(m.userId);
    const roll = m.roll === "agare" || m.roll === "admin" ? m.roll : "medlem";
    /*
     * ⛔ ADRESSEN FÖLJER MED (0.234.0, cllp/lifehub.app#861). CP 2026-11-16: "Det får ALDRIG stå namn saknas. Det måste
     * alltid finnas en fallback på eposten." Sedan 0.324.0 (#1334) ritar `personnamn` inte längre adressen som
     * namn åt andra ("Ny medlem" i stället). Adressen står kvar på raden för sortering och för att räkna bort den som redan är medlem.
     */
    medlemmar.push({ id: m.userId, namn: typeof m.namn === "string" ? m.namn : "", bild: typeof m.bild === "string" ? m.bild : "", epost: typeof m.epost === "string" ? m.epost : "", roll, ...ritfalt(m) });
  }
  // Sorteras på det som visas: namnet, annars adressen (0.234.0). En rad utan namn hamnar inte först bara för att "" sorteras före "A".
  medlemmar.sort((a, b) => ROLLORDNING[a.roll] - ROLLORDNING[b.roll] || (a.namn || a.epost || "").localeCompare(b.namn || b.epost || "", "sv") || a.id.localeCompare(b.id));
  return Object.freeze({
    medlemsantal: medlemmar.length,
    avatarer: Object.freeze(medlemmar.map(({ id, namn, bild, epost, ritasSomAgent, utseende }) => ({ id, namn, bild, epost, ...ritfalt({ ritasSomAgent, utseende }) }))),
    medlemmar: Object.freeze(medlemmar),
    agenter: Object.freeze(agenter.sort((a, b) => a.id.localeCompare(b.id))),
  });
}

import { NAMN_SAKNAS, reservnamnPa } from "../lib/personnamn.js";
import { FALT_BORT } from "./contract.js";
import { KOMMENTARBILAGAFALT } from "../lib/handelsemodell.js";
import { AGENTSTATUS_ID, FASTA_TAK, OMROSTNINGSROSTTAK, OMROSTNINGSVALTAK, REAKTIONSTAK, amnesId, arDelatSamtal, arNamnd, bilagenyckel, byggFastning, byggMeddelande, byggOmrostningsmeddelande, byggOmrostningsrost, byggOmrostningsval, byggReaktion, omrostningsrostnyckel, byggSamtal, byggTrad, kravAmnesrubrik, kravTradnamn, motpart, nyttAmnesId, olastaI, samtalsnyckel, synligText, undersamlingskrock } from "../lib/samtal.js";

/**
 * Samtalskällan: läser och skriver ramverkets samtal genom en datakälla (0.34.0, #182, #185).
 *
 * ⛔ RAMVERKET KÄNNER INTE SAMLINGSNAMNEN. Appen skickar in dem, med samma namn som till `samtalsregelfragment()`.
 * Meddelanden och läst-status är undersamlingar till samtalet: sökvägen byggs här, `<samtal>/<id>/<meddelanden>`.
 *
 * ⛔ UNDERSAMLINGAR OCH INTE EGNA SAMLINGAR, och skälet är arbetsreglernas punkt 2. Ett meddelande i en egen samling
 * hade behövt bära samtalets `groupId` och deltagare för att regeln ska kunna avgöra vem som läser det, alltså en kopia
 * per meddelande av något samtalet redan vet. Som undersamling slår regeln upp samtalet en gång, och ett meddelande kan
 * inte hamna i ett samtal med andra läsare än det skrevs i.
 *
 * ⛔ HÖGST ETT SAMTAL PER PAR KOMMER UR NYCKELN, INTE UR EN FRÅGA FÖRE. `oppnaPrivat` skapar direkt med den härledda
 * nyckeln. Finns samtalet redan är skapelsen en uppdatering som regeln nekar, och då läses det befintliga. Frågan
 * "finns det redan?" före skrivningen hade varit en läs-sedan-skriv-kontroll, och två som öppnar samtidigt hade båda
 * fått "nej".
 *
 * @param {object} konfig
 * @param {import("./contract.js").DataSource<any>} konfig.kalla
 * @param {string} [konfig.samtal] Förval `"samtal"`.
 * @param {string} [konfig.meddelanden] Förval `"meddelanden"`.
 * @param {string} [konfig.last] Förval `"last"`.
 * @param {string} [konfig.tradar] (0.68.0) Trådarnas samlingsnamn. ⛔ INGET FÖRVAL: utan det har källan inga trådfunktioner,
 *   och `OpsMeddelanden` ritar inga trådar. Appen slår på trådarna genom att skicka samma namn som till
 *   `samtalsregelfragment({ tradar })`. Trådens meddelanden ligger under tråden med samma namn som samtalets (`meddelanden`),
 *   eftersom de har samma form och samma regel.
 * @param {string} [konfig.vackutfall] (cllp/lifehub.app#1543) Samlingsnamnet för väckningens utfall, `<samtal>/{sid}/<vackutfall>/{agentens uid}` och samma under en
 *   tråd. Samma namn som till `samtalsregelfragment({ vackutfall })`. Utan det visar vyn "Agenten vaknar" som före 1543.
 * @param {string} [konfig.status] (#273) Samlingsnamnet för agentens status, `<samtal>/{sid}/<status>/agent` och samma under en
 *   tråd. ⛔ INGET FÖRVAL, samma skäl som `tradar`: utan det har källan inga statusfunktioner och vyn visar ingen statusrad.
 *   Samma namn som till `samtalsregelfragment({ status })`.
 * @param {string} [konfig.reaktioner] (chattens nattskiva) Samlingsnamnet för reaktionerna, `<samtal>/{sid}/<reaktioner>/{mid|uid|kod}` och
 *   samma under en tråd. ⛔ INGET FÖRVAL. Samma namn som till `samtalsregelfragment({ reaktioner })`.
 * @param {string} [konfig.omrostningsval] (cllp/lifehub.app#438 skiva 1) Samlingsnamnet för omröstningarnas alternativ,
 *   `<samtal>/{sid}/<omrostningsval>/{mid|stycke}`. ⛔ INGET FÖRVAL, och bara tillsammans med `omrostningsroster`. Bara i samtalet, inte i en
 *   tråd. Samma namn som till `samtalsregelfragment({ omrostningsval })`.
 * @param {string} [konfig.omrostningsroster] (cllp/lifehub.app#438 skiva 1) Samlingsnamnet för rösterna, `<samtal>/{sid}/<omrostningsroster>/{mid|uid}`.
 *   ⛔ INGET FÖRVAL. Samma namn som till `samtalsregelfragment({ omrostningsroster })`.
 * @param {boolean} [konfig.omnamnanden] (chattens nattskiva) `true` slår på fältet `namner` på meddelandena. ⛔ INGET FÖRVAL: utan det
 *   kastar `skicka` på ett `namner`, och vyn har ingen @-lista. Samma som till `samtalsregelfragment({ omnamnanden: true })`.
 * @param {boolean} [konfig.citat] (chattens nattskiva) `true` slår på `svarPa` på samtalets meddelanden (svar med citat i privata
 *   samtal). ⛔ INGET FÖRVAL. Samma som till `samtalsregelfragment({ citat: true })`.
 * @param {string} [konfig.fasta] (chattens nattskiva) Samlingsnamnet för fästa meddelanden, `<samtal>/{sid}/<fasta>/{mid}`. ⛔ INGET
 *   FÖRVAL. Samma namn som till `samtalsregelfragment({ fasta })`.
 * @param {boolean} [konfig.bilagor] (0.77.0, #292, ändrat 0.80.0, #300) `true` slår på fältet `bilaga` på meddelandena.
 *   ⛔ INGET FÖRVAL: utan det kastar `skicka` på en `bilaga`, och pluset i skrivfältet ritas inte av källan. Kräver
 *   `bilagaSamling`. Samma val som till `samtalsregelfragment({ bilagor: true, bilagaSamling })`.
 * @param {string} [konfig.bilagaSamling] (0.80.0, #300) Samlingsnamnet för filerna, `<samtal>/{sid}/<bilagaSamling>/{meddelandets id}`.
 *   ⛔ INGET FÖRVAL, och namnet krävs när `bilagor` är på. Meddelandet bär bara `{ namn, typ }`. Filen ligger i det egna
 *   dokumentet och läses när den visas. Firebase Storage används inte, och ramverket känner ingen sökväg utöver det namn
 *   appen skickar in.
 * @param {string} [konfig.tyst] (0.80.0, #301) Samlingsnamnet för tysta notiser, `<samtal>/{sid}/<tyst>/{uid}` med `{ tyst: bool }`.
 *   ⛔ INGET FÖRVAL. Utan det finns ingen tystning, och `samtalsnotiser` beter sig som förut.
 * @param {boolean} [konfig.amnen] (0.106.0, #386 skiva 2) `true` slår på samtal per ämne med agenten: `nyttAmne`, `skickaIAmne`,
 *   `oppnaAmne`, `sattRubrik` och `arkivera`, och översikten hoppar över arkiverade ämnen. ⛔ INGET FÖRVAL: utan det finns ett
 *   agentsamtal per person, som förut. Samma val som till `samtalsregelfragment({ amnen: true })`, som släpper in den fjärde delen i
 *   nyckeln, `rubrik` och `arkiverad`.
 * @param {boolean} [konfig.flera] (cllp/lifehub.app#1492) `true` slår på samtal med tre eller fler: `oppnaFlera` och `sattSamtalsnamn`. ⛔ INGET FÖRVAL. Samma val som till
 *   `samtalsregelfragment({ flera: true })`.
 * @param {boolean} [konfig.projekt] (0.215.0, cllp/lifehub.app#760 skiva 2) `true` slår på projektens chattar: `oppnaProjekt`, och `lista` och `oversikt` tar med gruppens
 *   projektchattar (en tredje fråga, `slag: "projekt"`). ⛔ INGET FÖRVAL: utan det finns inga projektchattar i källan, som förut. Samma val som till
 *   `samtalsregelfragment({ projekt: true })`, som släpper in nyckeln och läsningen. ⛔ EN PROJEKTCHATT UTAN MEDDELANDEN STÅR INTE I `oversikt`: raden härleds ur att
 *   samtalet har ett meddelande, och ett projekt som någon bara tittat in i ska inte fylla inkorgen.
 * @param {boolean} [konfig.levandeInkorg] (0.106.0, #386 skiva 7) `true` ger `bevakaInkorg`: en lyssnare per samtal i inkorgen på
 *   dess TVÅ senaste meddelanden (`limit: 2`, se `inkorgsradMed`), och `inkorgsrad`, som läser om en rad. `useSamtal` läser då om den rad som fått ett meddelande
 *   från någon annan, i stället för att vänta på att fönstret får fokus. ⛔ INGET FÖRVAL: varje synligt samtal är en lyssnare, och det
 *   är appens val. Ingen ny samling och ingen ny regel: frågan är samma läsning av meddelandena som chatten redan gör.
 *   Kostnaden är mätt i emulatorn, `rules/__tests__/inkorg-levande.test.mjs`.
 * @param {number} [konfig.sida] Hur många av de senaste meddelandena som läses per samtal. Förval 50.
 * @param {() => number} [konfig.klocka] Förval `Date.now`. Prov byter den.
 */
export function createSamtalskalla(konfig) {
  const { kalla, samtal = "samtal", meddelanden = "meddelanden", last = "last", tradar, status, vackutfall, reaktioner, omrostningsval, omrostningsroster, omnamnanden, citat, fasta, bilagor, bilagaSamling, tyst, amnen, projekt, flera, levandeInkorg, sida = 50, klocka = Date.now } = konfig ?? /** @type {any} */ ({});
  if (!kalla || typeof kalla.list !== "function") {
    throw new Error("createSamtalskalla: kalla krävs, en datakälla (createFirestoreSource, createMemorySource).");
  }
  const frivilliga = Object.fromEntries(Object.entries({ tradar, status, vackutfall, reaktioner, omrostningsval, omrostningsroster, fasta, bilagaSamling, tyst }).filter(([, v]) => v !== undefined));
  for (const [falt, v] of Object.entries({ samtal, meddelanden, last, ...frivilliga })) {
    if (typeof v !== "string" || !/^[A-Za-z][A-Za-z0-9_-]*$/.test(v)) {
      throw new Error(`createSamtalskalla: ${falt} "${v}" är inte ett samlingsnamn.`);
    }
  }
  // ⛔ KAN 7 (granskningen av PR 268): samma namn som en annan undersamling hade blandat trådar med meddelanden eller läsmärken.
  // Samma prövning för varje frivillig undersamling (#273 och framåt), med ETT hem: `undersamlingskrock` i lib/samtal.js.
  undersamlingskrock({ meddelanden, last, tradar, status, vackutfall, reaktioner, omrostningsval, omrostningsroster, fasta, bilagaSamling, tyst }, "createSamtalskalla");
  // ⛔ OMRÖSTNINGARNA ÄR TVÅ SAMLINGAR OCH ETT VAL (cllp/lifehub.app#438). Alternativ utan röster, eller röster utan alternativ, är ingen omröstning.
  if ((omrostningsval === undefined) !== (omrostningsroster === undefined)) throw new Error("createSamtalskalla: omrostningsval och omrostningsroster ges tillsammans, eller inte alls. Samma namn som till samtalsregelfragment.");
  if (omnamnanden !== undefined && typeof omnamnanden !== "boolean") throw new Error("createSamtalskalla: omnamnanden är true eller utelämnat.");
  if (citat !== undefined && typeof citat !== "boolean") throw new Error("createSamtalskalla: citat är true eller utelämnat.");
  if (amnen !== undefined && amnen !== true) throw new Error("createSamtalskalla: amnen är true eller utelämnat.");
  if (projekt !== undefined && projekt !== true) throw new Error("createSamtalskalla: projekt är true eller utelämnat.");
  if (flera !== undefined && flera !== true) throw new Error("createSamtalskalla: flera är true eller utelämnat.");
  if (levandeInkorg !== undefined && levandeInkorg !== true) throw new Error("createSamtalskalla: levandeInkorg är true eller utelämnat.");
  if (bilagor !== undefined && bilagor !== true) throw new Error("createSamtalskalla: bilagor är true eller utelämnat.");
  if (bilagor === true && bilagaSamling === undefined) throw new Error("createSamtalskalla: bilagor: true kräver bilagaSamling, samlingsnamnet för filerna. Samma namn som till samtalsregelfragment.");
  if (bilagor !== true && bilagaSamling !== undefined) throw new Error("createSamtalskalla: bilagaSamling kräver bilagor: true.");

  /**
   * Meddelandet som skrivs. ⛔ `namner` utan `omnamnanden` kastar: regeln hade nekat skrivningen, och ett fel här säger varför.
   * Samma sak för `bilaga` utan `bilagor`.
   * @param {{ text: string, av: string, namner?: ReadonlyArray<string> | null, svarPa?: string | null, bilaga?: import("../lib/file.js").Bilaga | null }} d @param {string} vem
   */
  const nyttMeddelande = ({ text, av, namner, svarPa, bilaga }, vem) => {
    if (namner && namner.length && omnamnanden !== true) throw new Error(`${vem}: namner kräver omnamnanden: true, med samma val i samtalsregelfragment.`);
    if (svarPa && citat !== true) throw new Error(`${vem}: svarPa kräver citat: true, med samma val i samtalsregelfragment.`);
    if (bilaga && bilagor !== true) throw new Error(`${vem}: bilaga kräver bilagor: true, med samma val i samtalsregelfragment.`);
    return byggMeddelande({ text, av, tid: klocka(), namner, svarPa, bilaga });
  };

  /**
   * Det som skrivs. Arrayer och bilagan kopieras, så att den frusna modellen inte är det dokument källan lagrar.
   * @param {import("../lib/samtal.js").Meddelande} m
   */
  const meddelandeAttLagra = (m) => ({
    text: m.text,
    av: m.av,
    tid: m.tid,
    ...(m.namner ? { namner: [...m.namner] } : {}),
    ...(m.svarPa ? { svarPa: m.svarPa } : {}),
    // ⛔ Märket, inte filen. `dataUrl` på meddelandet är det #300 tar bort ur översikten.
    ...(m.bilaga ? { bilaga: { namn: m.bilaga.namn, typ: m.bilaga.typ } } : {}),
    ...(m.omrostning ? { omrostning: true } : {}),
  });

  /**
   * Filens fält, och inga andra. Regeln har `hasOnly` på samma lista.
   * @param {import("../lib/file.js").Bilaga | { namn: string, typ: string }} bilaga
   */
  const bilagaAttLagra = (bilaga) => {
    /** @type {Record<string, unknown>} */
    const ut = {};
    for (const k of KOMMENTARBILAGAFALT) if (k in bilaga) ut[k] = /** @type {any} */ (bilaga)[k];
    return ut;
  };

  let foljd = 0;
  /**
   * Id som meddelandet och filen delar. Klockan anropas inte här: `nyttMeddelande` har redan tagit tiden.
   *
   * ⛔ SLUMPDELEN (granskningen av PR 307). Tid och följd är unika i EN flik. Två flikar, eller två personer, som skickar
   * samma millisekund får samma följdnummer, och då hade den andra skrivningen träffat den förstas dokument. Regeln nekar
   * den (ingen uppdatering), så det hade blivit ett fel i stället för en överskriven fil, men felet hade varit ett
   * "Missing or insufficient permissions" som ingen kan förstå.
   */
  const nyttDokumentId = (/** @type {number} */ tid) => {
    foljd += 1;
    const slump = globalThis.crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
    return `m_${tid.toString(36)}_${foljd}_${slump}`;
  };

  /** @param {string} sid */
  const bilagavag = (sid) => `${samtal}/${sid}/${bilagaSamling}`;

  /**
   * Skriver meddelandet. Med en bilaga skrivs märket och filen i samma batch, eller inte alls.
   *
   * ⛔ FILEN BÄR MEDDELANDETS `tid` (granskningen av PR 307). Chattinfo läser de nyaste filerna först, och utan tiden på
   * filen fanns ingen ordning att fråga efter. Regeln kräver att tiden är meddelandets (`getAfter`), så den kan inte
   * glida isär från meddelandet.
   *
   * @param {string} vag @param {string} sid @param {import("../lib/samtal.js").Meddelande} m @param {string} [trad]
   * @param {string} [givetId] (0.203.0) Id:t som redan valts, när vyn visar meddelandet innan det är skrivet (`skickaITrad`).
   */
  async function skrivMeddelande(vag, sid, m, trad, givetId) {
    const lagrad = meddelandeAttLagra(m);
    if (!m.bilaga) return kalla.create(vag, givetId ? { id: givetId, ...lagrad } : lagrad);
    if (typeof kalla.batch !== "function") {
      throw new Error("samtalskalla: en bilaga kräver kalla.batch, så meddelandet och filen skrivs tillsammans eller inte alls. En ensam skrivning hade lämnat ett meddelande som pekar på en fil som inte finns, eller en fil som inget meddelande nämner.");
    }
    const id = givetId ?? nyttDokumentId(m.tid);
    const svar = await kalla.batch([
      { op: "create", collection: vag, data: { id, ...lagrad } },
      { op: "create", collection: bilagavag(sid), data: { id: bilagenyckel(id, trad), ...bilagaAttLagra(m.bilaga), tid: m.tid } },
    ]);
    return svar[0];
  }

  /** @param {string} sid */
  const meddelandevag = (sid) => `${samtal}/${sid}/${meddelanden}`;
  /** @param {string} sid */
  const lastvag = (sid) => `${samtal}/${sid}/${last}`;

  /** Ämnen som redan setts finnas i den här källan: listade, eller skapade härifrån (se `skickaIAmne`). */
  const kandaAmnen = new Set();

  /**
   * Gruppchatten och mina privata samtal i en grupp.
   *
   * ⛔ TVÅ FRÅGOR, INTE EN. En fråga över hela gruppen hade tagit med andras privata samtal, och regeln nekar den (prov
   * i `rules/__tests__/samtal.test.mjs`). Därför frågas gruppchatten på `slag` och de privata på `deltagare`.
   *
   * @param {{ groupId: string, uid: string }} fraga
   * @returns {Promise<import("../lib/samtal.js").Samtal[]>}
   */
  async function lista({ groupId, uid }) {
    if (!groupId || !uid) throw new Error("samtalskalla.lista: groupId och uid krävs.");
    const [gruppens, mina, projektens] = await Promise.all([
      kalla.list(samtal, { where: { groupId, slag: "grupp" } }),
      kalla.list(samtal, { where: { groupId }, innehaller: { deltagare: uid } }),
      // (0.215.0) Projektens chattar: en fråga på `slag`, som gruppchatten. Regeln släpper in dem för gruppens medlemmar (`samtalsregelfragment({ projekt: true })`).
      projekt === true ? kalla.list(samtal, { where: { groupId, slag: "projekt" } }) : Promise.resolve([]),
    ]);
    const sedda = new Set();
    const ut = [...gruppens, ...projektens, ...mina].filter((s) => (sedda.has(s.id) ? false : (sedda.add(s.id), true)));
    // ⛔ Ett ämne i listan finns: `skickaIAmne` skapar det inte igen (P0 2026-10-15, se där).
    for (const s of ut) if (s.slag === "agent") kandaAmnen.add(s.id);
    return ut;
  }

  /**
   * @param {import("../lib/samtal.js").Samtal} s
   * @param {string} uid
   */
  async function skapaEllerHamta(s, uid) {
    try {
      const { id, ...falt } = s;
      await kalla.create(samtal, { id, ...falt, ...(falt.deltagare ? { deltagare: [...falt.deltagare] } : {}) });
      return s;
    } catch (fel) {
      // Finns samtalet redan nekas skapelsen (den är en uppdatering). Då är det befintliga svaret.
      const finns = (await lista({ groupId: s.groupId, uid })).find((x) => x.id === s.id);
      if (finns) return finns;
      throw fel;
    }
  }

  /**
   * Gruppens chatt. Skapas första gången någon öppnar den.
   *
   * @param {{ groupId: string, uid: string }} d
   */
  async function oppnaGrupp({ groupId, uid }) {
    const id = samtalsnyckel({ groupId, slag: "grupp" });
    const finns = (await lista({ groupId, uid })).find((x) => x.id === id);
    if (finns) return finns;
    return skapaEllerHamta(byggSamtal({ groupId, slag: "grupp", skapadAv: uid, skapad: klocka() }), uid);
  }

  /**
   * (0.215.0) Ett projekts chatt, nyckeln `<grupp>|projekt|<tagg>`. Skapas första gången någon öppnar den, som gruppchatten. ⛔ Taggen prövas av `byggSamtal`, och om projektet finns
   * avgör appen: chatten är gruppens rum för projektet och behöver inget projektdokument för att reglerna ska släppa in en medlem.
   * @param {{ groupId: string, uid: string, tagg: string }} d
   */
  async function oppnaProjekt({ groupId, uid, tagg }) {
    const s = byggSamtal({ groupId, slag: "projekt", tagg, skapadAv: uid, skapad: klocka() });
    const finns = (await lista({ groupId, uid })).find((x) => x.id === s.id);
    return finns ?? skapaEllerHamta(s, uid);
  }

  /**
   * Ett privat samtal mellan `uid` och `annan`, eller ett agentsamtal (`slag: "agent"`). Högst ett per par och grupp.
   *
   * @param {{ groupId: string, uid: string, annan: string, slag?: "personer" | "agent" }} d
   */
  async function oppnaPrivat({ groupId, uid, annan, slag = "personer" }) {
    const s = byggSamtal({ groupId, slag, deltagare: [uid, annan], skapadAv: uid, skapad: klocka() });
    /*
     * ⛔ LISTAN FÖRST ÄR EN BESPARING, INTE UNIKHETEN. Den som redan har samtalet i sin inkorg ska inte göra en skrivning
     * som regeln ändå nekar. Unikheten kommer ur nyckeln och regeln, se filhuvudet, och gäller även när två öppnar
     * samtidigt och båda får "finns inte" här.
     */
    const finns = (await lista({ groupId, uid })).find((x) => x.id === s.id);
    return finns ?? skapaEllerHamta(s, uid);
  }

  /**
   * (#1492) Ett samtal med tre eller fler, nyckeln `<grupp>|flera|<sorterade uid>`. Högst ett per mängd deltagare och grupp.
   * @param {{ groupId: string, uid: string, deltagare: ReadonlyArray<string>, rubrik?: string | null }} d
   */
  async function oppnaFlera({ groupId, uid, deltagare, rubrik }) {
    if (flera !== true) throw new Error("samtalskalla.oppnaFlera: källan har inte samtal med flera (flera: true).");
    const alla = [...new Set([uid, ...(deltagare ?? [])])];
    const s = byggSamtal({ groupId, slag: "flera", deltagare: alla, skapadAv: uid, skapad: klocka(), rubrik });
    const finns = (await lista({ groupId, uid })).find((x) => x.id === s.id);
    return finns ?? skapaEllerHamta(s, uid);
  }

  /**
   * (#1492) Sätter eller tar bort namnet på ett samtal med flera. Tomt eller `null` tar bort namnet, och då visas deltagarna.
   * @param {string} sid @param {string | null} rubrik
   */
  async function sattSamtalsnamn(sid, rubrik) {
    if (flera !== true) throw new Error("samtalskalla.sattSamtalsnamn: källan har inte samtal med flera (flera: true).");
    const r = kravAmnesrubrik(rubrik, "samtalskalla.sattSamtalsnamn");
    return kalla.update(samtal, sid, { rubrik: r ?? FALT_BORT });
  }

  /**
   * De senaste meddelandena i ett samtal, i stigande tid.
   *
   * @param {string} sid
   * @param {{ limit?: number }} [val]
   * @returns {Promise<Array<import("../lib/samtal.js").Meddelande & { id: string }>>}
   */
  async function lasMeddelanden(sid, val = {}) {
    const rader = await kalla.list(meddelandevag(sid), { sortBy: "tid", direction: "desc", limit: val.limit ?? sida });
    return [...rader].reverse();
  }

  /**
   * Ett meddelande i samtalet, eller `null`. För citatet (chattens nattskiva) och fästningarna, när meddelandet inte är laddat.
   * @param {string} sid @param {string} mid
   * @returns {Promise<(import("../lib/samtal.js").Meddelande & { id: string }) | null>}
   */
  async function lasMeddelande(sid, mid) {
    return /** @type {any} */ (await kalla.read(meddelandevag(sid), mid));
  }

  /**
   * Nästa sida BAKÅT: meddelandena före det äldsta som redan är läst, i stigande tid (chattens nattskiva, "Visa äldre").
   *
   * Före chattens nattskiva gick det 51:a meddelandet bakåt inte att nå alls: kontraktet hade ingen markör, och källan läste de
   * senaste `sida` och inget mer. Nu används kontraktets `fore`.
   *
   * ⛔ TVÅ MEDDELANDEN SAMMA MILLISEKUND FALLER INTE MELLAN SIDORNA. Frågan är "till och med" det äldstas tid (`fore: tid + 1`), och
   * de som redan är lästa (`kanda`) sorteras bort. Med "strikt före" hade ett meddelande med samma tid som sidans äldsta, men som
   * inte kom med på sidan, aldrig gått att nå. Bara om en HEL sida bär samma tid frågas strikt före, annars hade knappen gett samma
   * sida för alltid.
   *
   * @param {string} sid
   * @param {{ tid: number, kanda: ReadonlySet<string> | ReadonlyArray<string>, trad?: string }} fran Det äldsta lästa meddelandets tid, id:na som
   *   redan är lästa, och (med trådar) trådens id för en sida bakåt i tråden.
   * @returns {Promise<{ rader: Array<import("../lib/samtal.js").Meddelande & { id: string }>, fler: boolean }>} `fler`: sidan var full, och
   *   det kan finnas fler. `false` betyder att samtalets början är nådd.
   */
  async function aldreMeddelanden(sid, { tid, kanda, trad: tradId }) {
    if (!Number.isInteger(tid)) throw new Error("samtalskalla.aldreMeddelanden: tid är det äldsta lästa meddelandets tid, ett heltal.");
    if (tradId !== undefined && tradar === undefined) throw new Error("samtalskalla.aldreMeddelanden: en tråd kräver tradar.");
    const vag = tradId === undefined ? meddelandevag(sid) : `${samtal}/${sid}/${tradar}/${tradId}/${meddelanden}`;
    const sedda = new Set(kanda);
    // ⛔ En rad mer än sidan: den äldsta lästa kommer alltid med i "till och med", och utan den extra raden hade varje sida bakåt
    // varit en kortare än de andra.
    const tak = sida + 1;
    const fraga = (/** @type {number} */ grans) => kalla.list(vag, { fore: { falt: "tid", varde: grans }, sortBy: "tid", direction: "desc", limit: tak });
    let rader = await fraga(tid + 1);
    let nya = rader.filter((r) => !sedda.has(r.id));
    if (nya.length === 0 && rader.length >= tak) {
      rader = await fraga(tid);
      nya = rader.filter((r) => !sedda.has(r.id));
    }
    return { rader: [...nya].reverse(), fler: rader.length >= tak };
  }

  /**
   * Lyssnar på ett samtals meddelanden, om källan kan prenumerera. Annars `null`, och vyn läser om efter varje skickat.
   *
   * @param {string} sid
   * @param {{ onData: (rader: any[]) => void, onError: (fel: Error) => void }} lyssnare
   * @returns {(() => void) | null}
   */
  function prenumerera(sid, lyssnare) {
    if (typeof kalla.subscribe !== "function") return null;
    return kalla.subscribe(meddelandevag(sid), { sortBy: "tid", direction: "desc", limit: sida }, {
      onData: (rader) => lyssnare.onData([...rader].reverse()),
      onError: lyssnare.onError,
    });
  }

  /**
   * @param {string} sid
   * @param {{ text: string, av: string, namner?: ReadonlyArray<string> | null, svarPa?: string | null, bilaga?: import("../lib/file.js").Bilaga | null }} d
   */
  async function skicka(sid, { text, av, namner, svarPa, bilaga }) {
    const m = nyttMeddelande({ text, av, namner, svarPa, bilaga }, "samtalskalla.skicka");
    return skrivMeddelande(meddelandevag(sid), sid, m);
  }

  /**
   * @param {string} sid
   * @param {string} uid
   * @returns {Promise<number>} 0 när inget läsmärke finns: allt är oläst.
   */
  async function lastTill(sid, uid) {
    const rad = await kalla.read(lastvag(sid), uid);
    return rad && typeof rad.lastTill === "number" ? rad.lastTill : 0;
  }

  /**
   * Sätter läsmärket till `tid`, den senaste tid personen sett. Vyn skickar bara en tid som är senare än den förra.
   *
   * @param {string} sid
   * @param {string} uid
   * @param {number} tid
   */
  async function markeraLast(sid, uid, tid) {
    if (!Number.isInteger(tid)) throw new Error("samtalskalla.markeraLast: tid är millisekunder, ett heltal.");
    await kalla.create(lastvag(sid), { id: uid, lastTill: tid });
  }

  /**
   * ⛔ MARKERA OLÄST (cllp/lifehub.app#1344). Flyttar personens läsmärke BAKÅT till strax före det senaste meddelandet från någon annan, så att
   * samtalet räknas som oläst igen (ett oläst, `olastaI`) i räknaren, på raden och i filtret Olästa. Det är samma dokument och samma fält som
   * `markeraLast` skriver (`samtal/{sid}/last/{uid}`, `{ lastTill }`), och ingen ny samling: reglerna släpper redan igenom vilken tid som helst
   * i personens EGET märke, och ett märke är aldrig någon annans. Ingenting i själva samtalet ändras, och ingen annan ser något.
   *
   * ⛔ BARA ETT MEDDELANDE FRÅN NÅGON ANNAN KAN BLI OLÄST. Har ingen annan skrivit i det fönster som läses (`sida`), finns inget att göra oläst och
   * märket rörs inte: svaret är `false`, så att vyn kan säga det i stället för att låtsas.
   *
   * @param {string} sid
   * @param {string} uid
   * @returns {Promise<boolean>} `true` när märket flyttades.
   */
  async function markeraOlast(sid, uid) {
    if (!uid) throw new Error("samtalskalla.markeraOlast: uid krävs. Läsmärket är en persons.");
    const ms = await lasMeddelanden(sid);
    const annans = [...ms].reverse().find((m) => m && m.av !== uid && Number.isInteger(m.tid));
    if (!annans) return false;
    await markeraLast(sid, uid, annans.tid - 1);
    return true;
  }

  /**
   * Inkorgens rad för ETT samtal: senaste meddelandet, olästa, läsmärket och (med `tyst`) tystnaden. `oversikt` läser varje rad så,
   * och `useSamtal` läser om en enda rad när `bevakaInkorg` säger att den fått ett meddelande (0.106.0, #386 skiva 7).
   * Kostnad: `sida` meddelanden, läsmärket och tystnaden, alltså samma som en rad i översikten.
   *
   * @param {import("../lib/samtal.js").Samtal} s
   * @param {string} uid
   * @returns {Promise<Inkorgsrad>}
   */
  async function inkorgsrad(s, uid) {
    const [ms, till, tystad] = await Promise.all([
      lasMeddelanden(s.id),
      lastTill(s.id, uid),
      tyst === undefined ? Promise.resolve(false) : tystFor(s.id, uid),
    ]);
    const olastaRader = ms.filter((m) => m && m.av !== uid && m.tid > till);
    return {
      samtal: s,
      senaste: ms[ms.length - 1] ?? null,
      olasta: olastaI(ms, till, uid),
      olastaFler: ms.length >= sida && ms[0].tid > till,
      olastaRader,
      // ⛔ (0.106.0, granskningen av PR 390) Tiderna i det fönster som lästes, för `inkorgsradMed`. Bara med en levande inkorg.
      ...(levandeInkorg === true ? { fonster: ms.map((m) => m.tid) } : {}),
      lastTill: till,
      motpart: motpart(s, uid),
      // ⛔ Bara när appen slagit på tystning. Utan nyckeln är raden densamma som förut.
      ...(tyst === undefined ? {} : { tyst: tystad }),
      // ⛔ (0.106.0) De äldsta lästa meddelandena, för ämnets härledda rubrik (`amnesrubrik`). Bara för ett agentsamtal med `amnen`.
      // (bedömning) Är sidan full är de äldsta lästa inte samtalets första. Agenten sätter rubriken med sitt första svar, så det
      // härledda behövs nästan bara för korta samtal, och en läsning till per ämne hade kostat mer än den ger.
      ...(amnen === true && s.slag === "agent" ? { forsta: ms.slice(0, 3) } : {}),
    };
  }

  /**
   * ══ ⛔ EN INKORG SOM LEVER (0.106.0, #386 skiva 7) ═══════════════════════════════════════════════════════════════════════
   *
   * Gapanalysen i #386: räknarna för andra samtal stod still tills fönstret fick fokus, så den som satt i ett ämne såg inte att agenten
   * svarat i ett annat. En lyssnare per samtal på dess TVÅ senaste meddelanden, inte på sidan: den första ögonblicksbilden är två dokument
   * per samtal, och varje nytt meddelande ett dokument till. Vad som läses om när något kommit avgör `useSamtal`.
   *
   * Utan `subscribe` på källan (minnesadaptern) finns ingen lyssnare, och svaret är `null`: inkorgen läses då som förut, vid fokus.
   *
   * @param {ReadonlyArray<string>} sids Samtalen som står i inkorgen.
   * @param {{ onSenaste: (sid: string, m: (import("../lib/samtal.js").Meddelande & { id: string }) | null, foregaende: (import("../lib/samtal.js").Meddelande & { id: string }) | null) => void, onError: (fel: Error) => void }} lyssnare
   * @returns {(() => void) | null}
   */
  function bevakaInkorg(sids, lyssnare) {
    if (typeof kalla.subscribe !== "function") return null;
    const subscribe = /** @type {NonNullable<typeof kalla.subscribe>} */ (kalla.subscribe);
    const stang = sids.map((sid) =>
      subscribe(meddelandevag(sid), { sortBy: "tid", direction: "desc", limit: 2 }, {
        onData: (rader) => lyssnare.onSenaste(sid, rader[0] ?? null, rader[1] ?? null),
        onError: lyssnare.onError,
      }),
    );
    return () => stang.forEach((f) => f());
  }

  /**
   * ⛔ ETT MEDDELANDE RÄKNAS IN LOKALT (granskningen av PR 390). `bevakaInkorg` har redan meddelandet i handen, och att läsa om hela
   * raden för det (`sida` meddelanden, mätt ~51 dokument per klient och meddelande) betalade en andra gång för något lyssnaren just
   * fått. Raden räknas fram ur sig själv: de olästa och deras rader, `senaste`, och fönstret den lästes ur.
   *
   * ⛔ BARA OM LYSSNAREN INTE SLAGIT IHOP MEDDELANDEN (omgranskningen av PR 390, MÅSTE 1). Lyssnaren ser de två senaste. Är det näst
   * senaste inte det raden redan har som `senaste` har ett meddelande kommit emellan (två innan svaret levererades, flera i en
   * ögonblicksbild, en flik som kopplas upp igen), och då räknas ingenting lokalt: svaret är `null`. Mätt: Bo skickar två samtidigt,
   * lyssnaren på ETT meddelande gav 1 olästa mot sant 2.
   *
   * ⛔ LÄSMÄRKET LÄSES FÖR VARJE MEDDELANDE, ÄVEN ETT EGET (1 dokument, mot sidan om 50). En annan enhet kan ha läst samtalet sedan
   * raden senast lästes: 2 olästa mot sant 1 för ett meddelande från någon annan (omgranskningen), och för ett eget meddelande
   * står datorn kvar på 1 fast den som svarar från telefonen har läst samtalet där (omgranskningens andra varv). Kontrakten har
   * ingen prenumeration på ETT dokument, och en fråga på samlingen `last` nekas av reglerna (de släpper bara in läsningen av det
   * egna dokumentet), så läsmärket syns när nästa meddelande kommer och vid fokus, som i 0.105.0 men för ett dokument i stället för 51.
   *
   * ⛔ `oppet`: SAMTALET ÄR ÖPPET OCH ETT MEDDELANDE KOMMER FRÅN NÅGON ANNAN. Då räknas ingenting och ingenting läses: raden får bara
   * ett nytt `senaste` och ett längre `fonster`, och de olästa lämnas som de var. Det öppna samtalet markeras läst efter renderingen
   * (en skrivning över nätet), och en läsning av raden dessförinnan fick läsmärket från innan och visade 1 i en stund (mätt: läsmärket
   * skrivs 40 ms senare, `onOlasta` fick `[1, 1]` för två meddelanden). Det sanna värdet kommer när läsmärket är skrivet: vyn anropar
   * `onLast`, och inkorgen läses om. Går fönstret inte att föra fram lämnas det (`undefined`), så att nästa meddelande läser raden.
   *
   * ⛔ `null` BETYDER "LÄS OM", och det gäller när raden inte går att räkna med säkerhet: lyssnaren slog ihop meddelanden, summan är
   * redan ett golv (`olastaFler`), meddelandet gör den till ett (sidan blir full med dess äldsta ändå oläst), meddelandet kommer i
   * oordning eller delar tid med ett annat så att det som faller ur fönstret inte kan pekas ut, läsmärket gick bakåt, eller raden
   * saknar fönstret (läst före levande inkorg). Hellre en läsning för mycket än en siffra som ser exakt ut och inte är det (regel 5).
   * Ett eget meddelande eller ett meddelande i det öppna samtalet, i en rad utan fönster (en rad `laggIn` lagt lokalt), får bara ett nytt `senaste`, som förut.
   *
   * `forsta` (ämnets härledda rubrik) fylls på så länge fönstret inte är fullt, och lämnas annars: i ett fullt fönster är de äldsta
   * lästa ändå inte samtalets första (se `inkorgsrad`).
   *
   * @param {Inkorgsrad & { fonster?: number[] }} rad
   * @param {import("../lib/samtal.js").Meddelande & { id: string }} m Det senaste meddelandet i lyssnarens bild.
   * @param {string} uid
   * @param {(import("../lib/samtal.js").Meddelande & { id: string }) | null | undefined} foregaende Det näst senaste i samma bild, `null` om det inte finns något, `undefined` om anroparen inte vet.
   * @param {boolean} [oppet] Samtalet är öppet nu: ett meddelande från någon annan ändrar bara `senaste` och `fonster`.
   * @returns {Promise<Inkorgsrad | null>}
   */
  async function inkorgsradMed(rad, m, uid, foregaende, oppet = false) {
    if (!m || !rad) return null;
    const egen = m.av === uid;
    const oppetAnnans = oppet && !egen;
    const tider = rad.fonster;
    if (!Array.isArray(tider)) return egen || oppet ? { ...rad, senaste: m } : null;
    // Ett öppet samtal läses inte om här (läsmärket är inte skrivet än): raden får ett nytt `senaste` och tappar fönstret.
    const ejRaknat = () => (oppetAnnans ? { ...rad, senaste: m, fonster: undefined } : null);
    if (!Array.isArray(rad.olastaRader) || foregaende === undefined || rad.olastaFler === true) return ejRaknat();
    // ⛔ Slog lyssnaren ihop meddelanden? Det näst senaste ska vara det raden redan har.
    if ((foregaende?.id ?? null) !== (rad.senaste?.id ?? null)) return ejRaknat();
    if (tider.length > 0 && m.tid <= tider[tider.length - 1]) return ejRaknat();
    const fullt = tider.length >= sida;
    const nya = [...tider, m.tid].slice(-sida);
    if (fullt && nya[0] === tider[0]) return ejRaknat();
    const forsta = rad.forsta && !fullt && rad.forsta.length < 3 ? { forsta: [...rad.forsta, m] } : {};
    if (oppetAnnans) return { ...rad, senaste: m, fonster: nya, ...forsta };
    // ⛔ Läsmärket läses också för ett eget meddelande: en annan enhet kan ha läst samtalet.
    const till = await lastTill(rad.samtal.id, uid);
    if (till < rad.lastTill) return null;
    if (nya.length >= sida && nya[0] > till) return null;
    const kvar = (fullt ? rad.olastaRader.filter((r) => r.tid >= nya[0]) : rad.olastaRader).filter((r) => r.tid > till);
    const olastaRader = !egen && m.tid > till ? [...kvar, m] : kvar;
    return {
      ...rad,
      senaste: m,
      olasta: olastaRader.length,
      olastaFler: false,
      olastaRader,
      lastTill: till,
      fonster: nya,
      ...forsta,
    };
  }
  const inkorgsfunktioner = levandeInkorg === true ? { inkorgsrad, inkorgsradMed, bevakaInkorg } : {};

  /**
   * Inkorgens rader: varje samtal med det senaste meddelandet, antal olästa och läsmärket, nyast först.
   *
   * ⛔ `olastaFler` (chattens nattskiva): de olästa räknas över de senaste `sida` meddelandena. Är sidan full och dess äldsta ändå
   * oläst kan fler ligga bakom, och då är antalet ett golv. Förut visades 120 olästa som 50, utan plustecken, en siffra som såg
   * exakt ut och inte var det (regel 5).
   *
   * ⛔ `olastaRader` är de olästa meddelanden andra skrev, ur samma läsning. Den härledda notisen "nämnd i gruppchatten" läser dem,
   * utan en läsning till.
   *
   * @param {{ groupId: string, uid: string, arkiverade?: boolean }} fraga `arkiverade` (0.106.0): bara de arkiverade ämnena med agenten, för listan "Arkiverade". Utan `amnen` på källan finns inga.
   * @returns {Promise<Inkorgsrad[]>}
   */
  async function oversikt({ groupId, uid, arkiverade = false }) {
    /*
     * ⛔ ETT ARKIVERAT ÄMNE KOSTAR NOLL LÄSNINGAR (0.106.0, #386). Samtalsdokumentet är redan läst, och ett arkiverat ämne sorteras bort
     * INNAN dess meddelanden läses. Utan det hade varje ämne man någonsin haft med agenten kostat 50 meddelanden och ett läsmärke vid
     * varje omläsning av inkorgen. Med `arkiverade: true` läses tvärtom bara de arkiverade, för listan "Arkiverade".
     */
    const alla = (await lista({ groupId, uid })).filter((s) => (amnen === true && s.slag === "agent" ? (s.arkiverad === true) === arkiverade : !arkiverade));
    const rader = await Promise.all(alla.map((s) => inkorgsrad(s, uid)));
    // ⛔ Ett ämne utan meddelanden visas inte: det är ett ämne vars första meddelande inte gick att skriva efter samtalet (0.106.0).
    // ⛔ (0.215.0) Inte heller en projektchatt utan meddelanden: raden finns när någon skrivit, inte när någon tittat in.
    return rader
      .filter((r) => !(r.senaste === null && (amnesId(r.samtal.id) || r.samtal.slag === "projekt")))
      .sort((a, b) => (b.senaste?.tid ?? b.samtal.skapad ?? 0) - (a.senaste?.tid ?? a.samtal.skapad ?? 0));
  }

  /*
   * ══ ⛔ SAMTAL PER ÄMNE MED AGENTEN (0.106.0, #386 skiva 2) ═════════════════════════════════════════════════════════════
   *
   * Modellen och skälen står i `lib/samtal.js`. Här: hur källan skapar, skriver och ändrar ett ämne. Bara med `amnen: true`.
   */

  /**
   * Ett nytt ämne med agenten, INTE SKRIVET. Id:t genereras här och används vid första Skicka (`skickaIAmne`), så att ett Nytt samtal
   * som ångras inte lämnar ett tomt ämne.
   * @param {{ groupId: string, uid: string, agent: string, rubrik?: string | null }} d
   * @returns {import("../lib/samtal.js").Samtal}
   */
  function nyttAmne({ groupId, uid, agent, rubrik }) {
    const tid = klocka();
    return byggSamtal({ groupId, slag: "agent", deltagare: [uid, agent], skapadAv: uid, skapad: tid, amne: nyttAmnesId(tid), rubrik });
  }

  /**
   * Skickar i ett ämne och skapar ämnet först, om det inte finns. Meddelandet byggs FÖRST: ett tomt meddelande ska inte lämna ett
   * tomt ämne efter sig, samma princip som `skickaITrad`.
   *
   * ⛔ FÖRST SAMTALET, SEDAN MEDDELANDET. Regeln för meddelandet kräver att samtalet finns. Faller den andra skrivningen står ett tomt
   * ämne kvar, och översikten döljer det (ett ämne utan meddelanden).
   *
   * @param {import("../lib/samtal.js").Samtal} s Ur `nyttAmne`, eller ett ämne som redan finns.
   * @param {{ text: string, av: string, namner?: ReadonlyArray<string> | null, svarPa?: string | null, bilaga?: import("../lib/file.js").Bilaga | null }} d
   */
  async function skickaIAmne(s, d) {
    const m = nyttMeddelande(d, "samtalskalla.skickaIAmne");
    if (!s || s.slag !== "agent") throw new Error("samtalskalla.skickaIAmne: ett ämne är ett samtal med agenten.");
    /*
     * ⛔ SAMTALSDOKUMENTET LÄSES EN GÅNG PER ÄMNE OCH KÄLLA, inte före varje meddelande (granskningen av PR 390). Läsningen avgör bara
     * om samtalet ska skapas först, och ett ämne som redan setts finnas (läst, eller skapat härifrån) behöver inte frågas om. Kontrollen
     * försvagas inte: regeln för meddelandet kräver ändå att samtalet finns (`exists`), så en skrivning mot ett samtal som försvunnit
     * nekas, och då glöms ämnet här och nästa försök läser och skapar om det behövs.
     */
    /*
     * ⛔ P0 2026-10-15: LÄS ALDRIG ETT SAMTAL SOM KANSKE INTE FINNS. Här stod `kalla.read(samtal, s.id)`. Läsregeln är
     * `opsFarLasaSamtal(resource.data)`, och för ett dokument som inte finns är `resource` null, så läsningen nekades ("Missing or
     * insufficient permissions") och varken ämnet eller meddelandet skrevs: CP kunde inte skicka i ett Nytt samtal, och TALK:s Agent
     * (`oppnaAmne`) föll på samma rad. Minneskällan har inga regler, så inget komponentprov såg det; emulatorprovet
     * `rules/__tests__/amnen-kalla.test.mjs` gör det. Nu samma väg som `oppnaPrivat`: skapa, och nekas skapelsen, hämta ur listan.
     * ⛔ Ett ämne som setts i en listning är känt (`lista` lägger in det), så ett befintligt ämne skrivs aldrig om med `setDoc`.
     */
    if (!kandaAmnen.has(s.id)) {
      await skapaEllerHamta(s, d.av);
      kandaAmnen.add(s.id);
    }
    try {
      return await skrivMeddelande(meddelandevag(s.id), s.id, m);
    } catch (fel) {
      kandaAmnen.delete(s.id);
      throw fel;
    }
  }

  /**
   * Ett nytt ämne med sitt första meddelande, i ett anrop. För TALK:s Agent: det sagda blir första raden i ett eget ämne.
   * @param {{ groupId: string, uid: string, agent: string, text: string, rubrik?: string | null }} d
   * @returns {Promise<{ samtal: import("../lib/samtal.js").Samtal, meddelande: any }>}
   */
  async function oppnaAmne({ groupId, uid, agent, text, rubrik }) {
    const s = nyttAmne({ groupId, uid, agent, rubrik });
    const meddelande = await skickaIAmne(s, { text, av: uid });
    return { samtal: s, meddelande };
  }

  /**
   * Sätter ämnets rubrik, eller (med `null` eller tomt) går tillbaka till den härledda. Regeln släpper bara igenom ett agentsamtal.
   * @param {string} sid @param {string | null} rubrik
   */
  async function sattRubrik(sid, rubrik) {
    const r = kravAmnesrubrik(rubrik, "samtalskalla.sattRubrik");
    return kalla.update(samtal, sid, { rubrik: r ?? FALT_BORT });
  }

  /**
   * Arkiverar ämnet, eller tar fram det igen. Ett framtaget ämne bär inget fält, samma som ett som aldrig arkiverats.
   * @param {string} sid @param {boolean} pa
   */
  async function arkivera(sid, pa) {
    if (typeof pa !== "boolean") throw new Error("samtalskalla.arkivera: pa är true eller false.");
    return kalla.update(samtal, sid, { arkiverad: pa ? true : FALT_BORT });
  }

  const amnesfunktioner = amnen === true ? { amnen: true, nyttAmne, skickaIAmne, oppnaAmne, sattRubrik, arkivera } : {};

  /*
   * ══ ⛔ TRÅDARNA (0.68.0, cllp/lifehub.app#60) ═══════════════════════════════════════════════════════════════════
   *
   * Modellen och skälen står i `lib/samtal.js`. Här: hur källan läser och skriver dem. Bara när appen skickat `tradar`.
   *
   * ⛔ EN TRÅD SKAPAS FÖRST NÄR DET FÖRSTA SVARET SKICKAS (`skickaITrad`), inte när någon öppnar den. "Svara i tråd" som
   * ångras lämnar då ingen tom tråd efter sig, och märket under meddelandet ljuger aldrig om ett svar som inte finns.
   *
   * ⛔ LÄSNINGARNA ÄR RÄKNADE (granskningen av PR 268, BÖR 4). Första versionen läste alla trådar i samtalet och 50 meddelanden
   * per tråd, vid varje nytt meddelande. Nu:
   *   - `tradarFor(sid, rotter)` läser en tråd per rot, och bara de rötter vyn ber om: vyn frågar bara om nya rötter.
   *     Kontraktet har ingen `in`-fråga, och en per rot kräver ingen ny form i varje adapter (regel 13);
   *   - `antalSvar` är en aggregatfråga (`count`) där källan kan, och annars en lista med `sida` som tak (minneskällan);
   *   - märkets namn kräver inga meddelanden: det är trådens `namn`, eller rotmeddelandet som redan står i chatten.
   * Antalet svar räknas fram och lagras inte: en räknare på tråden hade varit en andra sanning om meddelandena.
   * ⛔ Det senaste svaret (0.203.0, `senasteSvar`) läses också fram, samma sak: ett fält "senaste" på tråden hade varit en kopia av
   * det nyaste meddelandet, en skrivning till per svar som kan misslyckas för sig, och ett utdrag som står kvar när texten den kom ur inte gör det.
   */

  /** @param {string} sid */
  const tradvag = (sid) => `${samtal}/${sid}/${tradar}`;
  /** @param {string} sid @param {string} tid */
  const tradmeddelandevag = (sid, tid) => `${tradvag(sid)}/${tid}/${meddelanden}`;

  /**
   * Trådar som källan sett finnas, `sid/tid` (0.203.0). Samma form som `kandaAmnen`.
   *
   * ⛔ VARFÖR (CP 2026-11-08: "Det var också en fördröjning på svar i tråden. Så jag fattade först inte var mitt trådsvar blev av.").
   * `skickaITrad` öppnade tråden före varje svar, och `oppnaTrad` läser tråden först. Svaret skrevs alltså först efter en läsning mot
   * servern, och för det första svaret efter ännu en skrivning (trådens), medan gruppchattens `skicka` skriver direkt. Lästes ur koden,
   * inte mätt i produktion. En tråd som setts finnas finns för alltid: regeln har `allow delete: if false` på trådarna, så minnet kan
   * inte bli osant. Läsningen före görs därför bara för en tråd källan inte sett.
   */
  const kandaTradar = new Set();
  /** @param {string} sid @param {string} tid */
  const tradnyckel = (sid, tid) => `${sid}/${tid}`;

  /**
   * En tråd, eller `null` om den inte finns än.
   * @param {string} sid @param {string} tid
   * @returns {Promise<import("../lib/samtal.js").Trad | null>}
   */
  async function trad(sid, tid) {
    const t = /** @type {any} */ (await kalla.read(tradvag(sid), tid));
    if (t) kandaTradar.add(tradnyckel(sid, tid));
    return t;
  }

  /**
   * Öppnar tråden ur rotmeddelandet `rot`: den befintliga, eller en ny. Högst en per meddelande.
   *
   * ⛔ UNIKHETEN BÄRS AV REGELN, INTE AV DEN HÄR FUNKTIONEN (KAN 8). Nyckeln är rotens id, och regeln nekar en andra skapelse:
   * kontraktets `create` med eget id ersätter (som `setDoc`), och en ersättning är en uppdatering som rör mer än `namn`. Läsningen
   * först är en besparing, och läsningen efter ett nej ger den befintliga. ⛔ I EN KÄLLA UTAN REGLER (minneskällan, ett prov)
   * finns ingen sådan spärr: två som öppnar samma tråd i samma ögonblick, båda före den andras skrivning, skriver båda, och den
   * sista skaparen står kvar. Svaren går inte förlorade, de ligger under samma nyckel; bara `skapadAv` kan bli den andras.
   *
   * @param {{ sid: string, rot: string, uid: string }} d
   * @returns {Promise<import("../lib/samtal.js").Trad>}
   */
  async function oppnaTrad({ sid, rot, uid }) {
    if (!sid) throw new Error("samtalskalla.oppnaTrad: sid krävs.");
    const ny = byggTrad({ rot, skapadAv: uid, skapad: klocka() });
    const finns = await trad(sid, ny.id);
    if (finns) return finns;
    try {
      const { id, ...falt } = ny;
      await kalla.create(tradvag(sid), { id, ...falt });
      kandaTradar.add(tradnyckel(sid, ny.id));
      return ny;
    } catch (fel) {
      const igen = await trad(sid, ny.id);
      if (igen) return igen;
      throw fel;
    }
  }

  /**
   * De trådar som finns bland rötterna, en läsning per rot. Rötter utan tråd ger ingen rad.
   *
   * @param {string} sid @param {ReadonlyArray<string>} rotter
   * @returns {Promise<Array<import("../lib/samtal.js").Trad>>}
   */
  async function tradarFor(sid, rotter) {
    if (!Array.isArray(rotter)) throw new Error("samtalskalla.tradarFor: rotter krävs, de meddelanden vars trådar ska läsas. Hela samtalet läses aldrig.");
    const rader = await Promise.all(rotter.map((r) => trad(sid, r)));
    return /** @type {any} */ (rader.filter(Boolean));
  }

  /**
   * Antalet svar i en tråd. `fler` när källan saknar `count` och taket `sida` nåddes.
   * @param {string} sid @param {string} tid
   * @returns {Promise<{ antal: number, fler: boolean }>}
   */
  async function antalSvar(sid, tid) {
    if (typeof kalla.count === "function") {
      try {
        return { antal: await kalla.count(tradmeddelandevag(sid, tid)), fler: false };
      } catch (fel) {
        // ⛔ #272: aggregatfrågan fungerar inte offline, men listan kan läsas ur cachen. Bara ett nätfel faller tillbaka.
        // Ett regelfel (permission-denied) kastas vidare: en lista hade då dolt att reglerna säger nej.
        if (!arNatfel(fel)) throw fel;
      }
    }
    const ms = await kalla.list(tradmeddelandevag(sid, tid), { limit: sida });
    return { antal: ms.length, fler: ms.length >= sida };
  }

  /**
   * Det nyaste svaret i en tråd, eller `null` när tråden inte har något (0.203.0). Trådens märke i gruppchatten visar det:
   * "1 svar · Collan: "Starkaste öppningen…" · 16.07" (CP 2026-11-08).
   *
   * ⛔ EN LÄSNING, OCH INGET LAGRAT. En fråga på `tid` fallande med `limit: 1`, samma ordning som `tradmeddelanden` och
   * `prenumereraTrad`, alltså samma meddelande som står sist i trådvyn. Vyn läser det när den räknar antalet, inte oftare.
   * ⛔ INGET ATT HOPPA ÖVER. Ett svar i en tråd ändras och raderas aldrig (regeln: `allow update, delete: if false`), och trådvyn ritar
   * varje svar, så det nyaste här är det nyaste där. Ett svar utan synlig text finns inte: `byggMeddelande` kräver text eller en bilaga.
   *
   * @param {string} sid @param {string} tid
   * @returns {Promise<(import("../lib/samtal.js").Meddelande & { id: string }) | null>}
   */
  async function senasteSvar(sid, tid) {
    const [m] = await kalla.list(tradmeddelandevag(sid, tid), { sortBy: "tid", direction: "desc", limit: 1 });
    return m ?? null;
  }

  /**
   * De senaste meddelandena i en tråd, i stigande tid.
   * @param {string} sid @param {string} tid
   * @returns {Promise<Array<import("../lib/samtal.js").Meddelande & { id: string }>>}
   */
  async function tradmeddelanden(sid, tid) {
    const rader = await kalla.list(tradmeddelandevag(sid, tid), { sortBy: "tid", direction: "desc", limit: sida });
    return [...rader].reverse();
  }

  /**
   * Lyssnar på en tråds meddelanden, om källan kan prenumerera. Annars `null`.
   * @param {string} sid @param {string} tid
   * @param {{ onData: (rader: any[]) => void, onError: (fel: Error) => void }} lyssnare
   * @returns {(() => void) | null}
   */
  function prenumereraTrad(sid, tid, lyssnare) {
    if (typeof kalla.subscribe !== "function") return null;
    return kalla.subscribe(tradmeddelandevag(sid, tid), { sortBy: "tid", direction: "desc", limit: sida }, {
      onData: (rader) => lyssnare.onData([...rader].reverse()),
      onError: lyssnare.onError,
    });
  }

  /**
   * Skickar i tråden ur `tid`, och öppnar tråden först om den inte finns.
   *
   * ⛔ `onLokal` (0.203.0): anropas med svaret SOM DET SKRIVS, med sitt id, innan källan rörs. Trådvyn visar det direkt med
   * "Skickas…", och när svaret kommer tillbaka ur källan är det samma id, så att det står en gång och inte två. Id:t väljs här
   * (`nyttDokumentId`, samma form som ett meddelande med bilaga redan har) och inte av adaptern, eftersom vyn behöver det innan
   * skrivningen är klar. Utan id hade vyn fått gissa vilket inkommande meddelande som var dess eget.
   *
   * @param {string} sid @param {string} tid
   * @param {{ text: string, av: string, namner?: ReadonlyArray<string> | null, bilaga?: import("../lib/file.js").Bilaga | null }} d
   * @param {{ onLokal?: (m: import("../lib/samtal.js").Meddelande & { id: string }) => void }} [val]
   */
  async function skickaITrad(sid, tid, { text, av, namner, bilaga }, val) {
    // Meddelandet byggs först: ett tomt svar ska inte lämna en tom tråd efter sig. En bilaga utan text är ett svar.
    const m = nyttMeddelande({ text, av, namner, bilaga }, "samtalskalla.skickaITrad");
    const id = nyttDokumentId(m.tid);
    // Bilagan med sitt innehåll, så att vyn kan rita den innan filen finns att läsa. Det lagrade meddelandet bär bara märket.
    val?.onLokal?.(/** @type {any} */ ({ id, ...meddelandeAttLagra(m), ...(m.bilaga ? { bilaga: m.bilaga } : {}) }));
    if (!kandaTradar.has(tradnyckel(sid, tid))) await oppnaTrad({ sid, rot: tid, uid: av });
    // Filen ligger under samtalet, inte under tråden: panelen läser en samling. Trådens id står i nyckeln, så att regeln
    // hittar meddelandet (`bilagenyckel`).
    return skrivMeddelande(tradmeddelandevag(sid, tid), sid, m, tid, id);
  }

  /**
   * Skriver på en rot med ett id som följer av något annat (0.191.0, cllp/lifehub.app#663: kommentarstråden för en bibliotekspost, `kommentarRotId`). Finns roten inte SKAPAS
   * den, med `rotText` och id:t `rot`. Finns den redan blir `text` ett svar i rotens tråd.
   *
   * ⛔ UNIKHETEN ÄR ID:T, INTE EN FRÅGA FÖRE. Två som skriver samtidigt går båda mot samma id, och den som får "finns redan" skriver som svar. Med `createNew` (minneskällan,
   * Admin SDK) avgörs det i samma atomära steg. Utan den (webbklientens källa, där `create` med eget id är `setDoc`) är det REGELN som säger nej: meddelanden har
   * `allow update: if false`, så en andra skapelse är en uppdatering som nekas, och då läses roten. Finns den inte efter ett nej kastas felet vidare, aldrig tyst.
   *
   * @param {string} sid @param {string} rot
   * @param {{ text: string, rotText: string, av: string }} d
   * @returns {Promise<{ rot: boolean, meddelande: any }>} `rot`: kommentaren blev roten. Annars blev den ett svar i tråden.
   */
  async function skickaPaRot(sid, rot, { text, rotText, av }) {
    if (!sid) throw new Error("samtalskalla.skickaPaRot: sid krävs.");
    if (typeof rot !== "string" || rot === "" || rot.includes("/")) throw new Error(`samtalskalla.skickaPaRot: rot "${String(rot)}" är inget dokument-id.`);
    // Båda texterna byggs (och prövas) först, så att ett tomt svar inte lämnar en rot efter sig.
    const forsta = nyttMeddelande({ text: rotText, av }, "samtalskalla.skickaPaRot");
    nyttMeddelande({ text, av }, "samtalskalla.skickaPaRot");
    const data = { id: rot, ...meddelandeAttLagra(forsta) };
    if (typeof kalla.createNew === "function") {
      const svar = await kalla.createNew(meddelandevag(sid), data);
      if (svar.created) return { rot: true, meddelande: svar.row };
    } else {
      try {
        return { rot: true, meddelande: await kalla.create(meddelandevag(sid), data) };
      } catch (fel) {
        if (!(await rotmeddelande(sid, rot))) throw fel;
      }
    }
    return { rot: false, meddelande: await skickaITrad(sid, rot, { text, av }) };
  }

  /**
   * Döper om tråden, eller (med `null` eller tomt) går tillbaka till det härledda namnet.
   * @param {string} sid @param {string} tid @param {string | null} namn
   */
  async function dopOm(sid, tid, namn) {
    const n = kravTradnamn(namn, "samtalskalla.dopOm");
    return kalla.update(tradvag(sid), tid, { namn: n ?? FALT_BORT });
  }

  /**
   * Rotmeddelandet en tråd startades ur, eller `null`.
   * @param {string} sid @param {string} tid
   */
  async function rotmeddelande(sid, tid) {
    return /** @type {any} */ (await kalla.read(meddelandevag(sid), tid));
  }

  const tradfunktioner = tradar === undefined ? {} : { tradar, trad, oppnaTrad, tradarFor, antalSvar, senasteSvar, tradmeddelanden, prenumereraTrad, skickaITrad, skickaPaRot, dopOm, rotmeddelande };

  /*
   * ══ ⛔ AGENTENS STATUS (#273) ═════════════════════════════════════════════════════════════════════════════════════════
   *
   * Modellen och skälen står i `lib/samtal.js`. Källan LÄSER bara: statusen skrivs av appens server med Admin SDK. Därför finns
   * ingen skrivfunktion här, och regeln nekar varje klientskrivning.
   */

  /** @param {string} sid @param {string | undefined} tid */
  const statusvag = (sid, tid) => (tid === undefined ? `${samtal}/${sid}/${status}` : `${samtal}/${sid}/${tradar}/${tid}/${status}`);

  /**
   * Kontrollerar att en tråds status bara efterfrågas när källan har trådar. Annars hade vägen innehållit `undefined`.
   * @param {string | undefined} tid
   */
  const kravTradForStatus = (tid) => {
    if (tid !== undefined && tradar === undefined) throw new Error("samtalskalla: en tråds status kräver tradar. Skicka samma namn som till samtalsregelfragment({ tradar }).");
  };

  /**
   * Statusdokumentet som det står, eller `null`.
   * @param {string} sid @param {{ tid?: string }} [val] `tid`: trådens, annars samtalets.
   */
  async function lasStatus(sid, val = {}) {
    kravTradForStatus(val.tid);
    return kalla.read(statusvag(sid, val.tid), AGENTSTATUS_ID);
  }

  /**
   * ALLA statusdokument i samlingen (cllp/lifehub.app#1461): appens egen agents `agent` och en extern agents `<uid>`, ett dokument per agent så att flera
   * agenter i samma chatt inte skriver över varandra. Varje rad bär sitt `id`.
   * @param {string} sid @param {{ tid?: string }} [val]
   * @returns {Promise<any[]>}
   */
  async function lasAllaStatus(sid, val = {}) {
    kravTradForStatus(val.tid);
    return ((await kalla.list(statusvag(sid, val.tid))) ?? []).filter((/** @type {any} */ r) => r && typeof r.id === "string");
  }

  /**
   * Lyssnar på statusen, om källan kan prenumerera. Annars `null`, och vyn läser en gång (`lasStatus`).
   * @param {string} sid
   * @param {{ onData: (dok: any, alla?: any[]) => void, onError: (fel: Error) => void }} lyssnare `onData` får `agent`-dokumentet, eller `null`, och som andra argument alla dokument i samlingen (en extern agents bär sin uid som id).
   * @param {{ tid?: string }} [val]
   * @returns {(() => void) | null}
   */
  function prenumereraStatus(sid, lyssnare, val = {}) {
    kravTradForStatus(val.tid);
    if (typeof kalla.subscribe !== "function") return null;
    // ⛔ Samlingen har ett dokument per agent: `agent` för appens egen och `<uid>` för en extern. Det är få, så en lyssnare på samlingen är en läsning.
    return kalla.subscribe(statusvag(sid, val.tid), undefined, {
      onData: (rader) => lyssnare.onData(rader.find((r) => r && r.id === AGENTSTATUS_ID) ?? null, rader.filter((r) => r && typeof r.id === "string")),
      onError: lyssnare.onError,
    });
  }

  const statusfunktioner = status === undefined ? {} : { status, lasStatus, lasAllaStatus, prenumereraStatus };

  /**
   * Väckningens utfall (cllp/lifehub.app#1543): ett dokument per agent, skrivet av appens server. Bara en lyssnare: utfallet kommer efter att meddelandet
   * skickats, så en enda läsning hade missat det. Utan `kalla.subscribe` svarar den `null`, och vyn gör som före utfallet.
   *
   * @param {string} sid
   * @param {{ onData: (rader: any[]) => void, onError: (fel: Error) => void }} lyssnare
   * @param {{ tid?: string }} [val] `tid`: trådens, annars samtalets.
   * @returns {(() => void) | null}
   */
  function prenumereraVackutfall(sid, lyssnare, val = {}) {
    kravTradForStatus(val.tid);
    if (typeof kalla.subscribe !== "function") return null;
    const vag = val.tid === undefined ? `${samtal}/${sid}/${vackutfall}` : `${samtal}/${sid}/${tradar}/${val.tid}/${vackutfall}`;
    return kalla.subscribe(vag, undefined, { onData: (rader) => lyssnare.onData(rader.filter((r) => r && typeof r.id === "string")), onError: lyssnare.onError });
  }

  // Typen är tom: metoderna smalnas fram med `harVackutfall`, och den härledda typen för källan får annars inte plats (TS7056).
  /** @type {{}} */
  const vackutfallsfunktioner = vackutfall === undefined ? {} : { vackutfall, prenumereraVackutfall };

  /*
   * ══ ⛔ REAKTIONERNA (chattens nattskiva) ═════════════════════════════════════════════════════════════════════════════════
   *
   * Modellen och skälen står i `lib/samtal.js`. ⛔ EN LÄSNING PER SAMTAL (eller tråd), INTE EN PER MEDDELANDE: de senaste
   * `REAKTIONSTAK` reaktionerna i tidsordning. Kontraktet har ingen `in`-fråga, och en lyssnare per synligt meddelande hade varit
   * femtio öppna läsningar per samtal.
   */

  /** @param {string} sid @param {string | undefined} tid */
  const reaktionsvag = (sid, tid) => {
    if (tid !== undefined && tradar === undefined) throw new Error("samtalskalla: en tråds reaktioner kräver tradar.");
    return tid === undefined ? `${samtal}/${sid}/${reaktioner}` : `${samtal}/${sid}/${tradar}/${tid}/${reaktioner}`;
  };
  const reaktionsfraga = /** @type {const} */ ({ sortBy: "tid", direction: "desc", limit: REAKTIONSTAK });

  /**
   * Reaktionerna i ett samtal eller en tråd. `fler`: taket nåddes, och äldre reaktioner finns som inte lästes.
   * @param {string} sid @param {{ trad?: string }} [val]
   * @returns {Promise<{ rader: any[], fler: boolean }>}
   */
  async function lasReaktioner(sid, val = {}) {
    const rader = await kalla.list(reaktionsvag(sid, val.trad), reaktionsfraga);
    return { rader, fler: rader.length >= REAKTIONSTAK };
  }

  /**
   * Lyssnar på reaktionerna, om källan kan prenumerera. Annars `null`, och vyn läser om efter varje egen ändring.
   * @param {string} sid
   * @param {{ onData: (svar: { rader: any[], fler: boolean }) => void, onError: (fel: Error) => void }} lyssnare
   * @param {{ trad?: string }} [val]
   * @returns {(() => void) | null}
   */
  function prenumereraReaktioner(sid, lyssnare, val = {}) {
    const vag = reaktionsvag(sid, val.trad);
    if (typeof kalla.subscribe !== "function") return null;
    return kalla.subscribe(vag, reaktionsfraga, { onData: (rader) => lyssnare.onData({ rader, fler: rader.length >= REAKTIONSTAK }), onError: lyssnare.onError });
  }

  /**
   * Reagerar på ett meddelande. Nyckeln är härledd, så en andra likadan reaktion är samma dokument (och regeln nekar den).
   * @param {string} sid @param {{ mid: string, kod: string, av: string }} d @param {{ trad?: string }} [val]
   */
  async function reagera(sid, { mid, kod, av }, val = {}) {
    const r = byggReaktion({ mid, kod, av, tid: klocka() });
    return kalla.create(reaktionsvag(sid, val.trad), { ...r });
  }

  /**
   * Tar bort sin egen reaktion. Regeln släpper bara igenom den egna.
   * @param {string} sid @param {{ mid: string, kod: string, av: string }} d @param {{ trad?: string }} [val]
   */
  async function taBortReaktion(sid, { mid, kod, av }, val = {}) {
    const r = byggReaktion({ mid, kod, av, tid: 0 });
    return kalla.remove(reaktionsvag(sid, val.trad), r.id);
  }

  const reaktionsfunktioner = reaktioner === undefined ? {} : { reaktioner, lasReaktioner, prenumereraReaktioner, reagera, taBortReaktion };

  /*
   * ══ ⛔ OMRÖSTNINGARNA (cllp/lifehub.app#438 skiva 1, läsningen skiva 2 #742) ════════════════════════════════════════════════
   *
   * Modellen och skälen står i `lib/samtal.js`. ⛔ EN LÄSNING PER OMRÖSTNING (skiva 2): likhet på `mid` och ett tak per omröstning
   * (`OMROSTNINGSVALTAK`, `OMROSTNINGSROSTTAK`), inte de senaste i hela samtalet. Ingen sortering, så frågan behöver inget sammansatt index.
   * Bara i samtalet: en omröstning i en tråd finns inte, och reglerna har ingen väg dit.
   */

  /** @param {string} sid */
  const valvag = (sid) => `${samtal}/${sid}/${omrostningsval}`;
  /** @param {string} sid */
  const rostvag = (sid) => `${samtal}/${sid}/${omrostningsroster}`;
  /**
   * Frågan för en omröstning: en rad över taket, så att `fler` betyder att fler finns och inte att taket råkade fyllas.
   * @param {unknown} mid @param {number} tak @param {string} vem
   */
  const omrostningsfraga = (mid, tak, vem) => {
    if (typeof mid !== "string" || !mid) throw new Error(`samtalskalla.${vem}: mid krävs, omröstningens meddelande. Alternativ och röster läses per omröstning (cllp/lifehub.app#742).`);
    return { where: { mid }, limit: tak + 1 };
  };
  /** @param {any[]} rader @param {number} tak @returns {{ rader: any[], fler: boolean }} */
  const inomTak = (rader, tak) => ({ rader: rader.length > tak ? rader.slice(0, tak) : rader, fler: rader.length > tak });

  /**
   * Alternativen i en omröstning, högst `OMROSTNINGSVALTAK`. `fler`: omröstningen har fler än så (bara förbi byggaren).
   * @param {string} sid @param {string} mid @returns {Promise<{ rader: any[], fler: boolean }>}
   */
  function lasOmrostningsval(sid, mid) {
    const fraga = omrostningsfraga(mid, OMROSTNINGSVALTAK, "lasOmrostningsval");
    return kalla.list(valvag(sid), fraga).then((rader) => inomTak(rader, OMROSTNINGSVALTAK));
  }

  /**
   * Rösterna i en omröstning, högst `OMROSTNINGSROSTTAK`. `fler`: fler har röstat än så.
   * @param {string} sid @param {string} mid @returns {Promise<{ rader: any[], fler: boolean }>}
   */
  function lasOmrostningsroster(sid, mid) {
    const fraga = omrostningsfraga(mid, OMROSTNINGSROSTTAK, "lasOmrostningsroster");
    return kalla.list(rostvag(sid), fraga).then((rader) => inomTak(rader, OMROSTNINGSROSTTAK));
  }

  /**
   * Lyssnar på en omröstnings alternativ, om källan kan prenumerera. Annars `null`, och vyn läser om efter varje egen ändring.
   * @param {string} sid @param {string} mid @param {{ onData: (svar: { rader: any[], fler: boolean }) => void, onError: (fel: Error) => void }} lyssnare
   * @returns {(() => void) | null}
   */
  function prenumereraOmrostningsval(sid, mid, lyssnare) {
    const fraga = omrostningsfraga(mid, OMROSTNINGSVALTAK, "prenumereraOmrostningsval");
    if (typeof kalla.subscribe !== "function") return null;
    return kalla.subscribe(valvag(sid), fraga, { onData: (rader) => lyssnare.onData(inomTak(rader, OMROSTNINGSVALTAK)), onError: lyssnare.onError });
  }

  /**
   * Lyssnar på en omröstnings röster, om källan kan prenumerera. Annars `null`.
   * @param {string} sid @param {string} mid @param {{ onData: (svar: { rader: any[], fler: boolean }) => void, onError: (fel: Error) => void }} lyssnare
   * @returns {(() => void) | null}
   */
  function prenumereraOmrostningsroster(sid, mid, lyssnare) {
    const fraga = omrostningsfraga(mid, OMROSTNINGSROSTTAK, "prenumereraOmrostningsroster");
    if (typeof kalla.subscribe !== "function") return null;
    return kalla.subscribe(rostvag(sid), fraga, { onData: (rader) => lyssnare.onData(inomTak(rader, OMROSTNINGSROSTTAK)), onError: lyssnare.onError });
  }

  /**
   * Ställer en omröstning: meddelandet och de första alternativen i EN batch, eller ingenting.
   *
   * ⛔ BATCHEN ÄR KRAVET, SOM FÖR EN BILAGA. En ensam skrivning hade kunnat lämna en fråga utan alternativ, och reglerna kan inte räkna
   * dem (se `lib/samtal.js`). ⛔ ALTERNATIVEN FÅR VAR SIN MILLISEKUND efter frågan, så att ordningen i kortet är den skaparen skrev
   * (`summeraOmrostning` sorterar på tiden), och alla ligger inom regelns fem minuter.
   *
   * @param {string} sid @param {{ fraga: string, alternativ: ReadonlyArray<string>, av: string }} d
   * @returns {Promise<any>} Meddelandet.
   */
  async function skickaOmrostning(sid, { fraga, alternativ, av }) {
    const { meddelande, alternativ: texter } = byggOmrostningsmeddelande({ fraga, alternativ, av, tid: klocka() });
    if (typeof kalla.batch !== "function") {
      throw new Error("samtalskalla: en omröstning kräver kalla.batch, så frågan och alternativen skrivs tillsammans eller inte alls. En ensam skrivning hade kunnat lämna en fråga utan alternativ.");
    }
    const id = nyttDokumentId(meddelande.tid);
    const val = texter.map((text, i) => byggOmrostningsval({ mid: id, text, av, tid: meddelande.tid + i + 1 }));
    const svar = await kalla.batch([
      { op: "create", collection: meddelandevag(sid), data: { id, ...meddelandeAttLagra(meddelande) } },
      ...val.map((v) => ({ op: /** @type {const} */ ("create"), collection: valvag(sid), data: { ...v } })),
    ]);
    return svar[0];
  }

  /**
   * Lägger till ett alternativ. Vem som helst i samtalet. `befintliga`: texterna omröstningen redan har, så att taket och dubbletten prövas.
   * @param {string} sid @param {{ mid: string, text: string, av: string, befintliga?: ReadonlyArray<string> }} d
   */
  async function laggTillAlternativ(sid, { mid, text, av, befintliga }) {
    const v = byggOmrostningsval({ mid, text, av, tid: klocka(), ...(befintliga ? { befintliga } : {}) });
    return kalla.create(valvag(sid), { ...v });
  }

  /**
   * Röstar för första gången. Nyckeln är `mid|uid`, så en andra röst är samma dokument (och regeln nekar skapelsen): byt med `andraRost`.
   * @param {string} sid @param {{ mid: string, val: string, av: string }} d
   */
  async function rosta(sid, { mid, val, av }) {
    return kalla.create(rostvag(sid), { ...byggOmrostningsrost({ mid, val, av, tid: klocka() }) });
  }

  /**
   * Byter den egna rösten: bara `val` och `tid` skrivs, samma fält som regeln släpper igenom.
   * @param {string} sid @param {{ mid: string, val: string, av: string }} d
   */
  async function andraRost(sid, { mid, val, av }) {
    const r = byggOmrostningsrost({ mid, val, av, tid: klocka() });
    return kalla.update(rostvag(sid), r.id, { val: r.val, tid: r.tid });
  }

  /**
   * Tar tillbaka den egna rösten. Regeln släpper bara igenom den egna.
   * @param {string} sid @param {{ mid: string, av: string }} d
   */
  async function taBortRost(sid, { mid, av }) {
    return kalla.remove(rostvag(sid), omrostningsrostnyckel({ mid, av }));
  }

  /*
   * ⛔ TYPEN NÅS GENOM `harOmrostningar`, INTE GENOM KÄLLANS HÄRLEDDA TYP (cllp/lifehub.app#438). Varje `villkor ? {} : { ... }` som sprids i
   * källan fördubblar den härledda typen (en union per val), och med omröstningarnas elva funktioner blev den för lång för deklarationsfilen
   * (TS7056 i `npm run build`, mätt). Därför står spridningen som `{}` för kompilatorn, och `harOmrostningar(kalla)` ger
   * `K & Omrostningsfunktioner`: samma väg som vyn redan går för reaktionerna och trådarna. I körningen är funktionerna där som vanligt.
   */
  const omrostningsfunktioner = /** @type {{}} */ (
    omrostningsval === undefined ? {} : { omrostningsval, omrostningsroster, lasOmrostningsval, lasOmrostningsroster, prenumereraOmrostningsval, prenumereraOmrostningsroster, skickaOmrostning, laggTillAlternativ, rosta, andraRost, taBortRost }
  );

  /*
   * ══ ⛔ FÄSTA MEDDELANDEN (chattens nattskiva) ═══════════════════════════════════════════════════════════════════════════
   * Modellen och skälen står i `lib/samtal.js`. En läsning per samtal, de senaste `FASTA_TAK`.
   */
  /** @param {string} sid */
  const fastvag = (sid) => `${samtal}/${sid}/${fasta}`;
  const fastfraga = /** @type {const} */ ({ sortBy: "tid", direction: "desc", limit: FASTA_TAK });

  /** @param {string} sid @returns {Promise<{ rader: any[], fler: boolean }>} */
  async function lasFasta(sid) {
    const rader = await kalla.list(fastvag(sid), fastfraga);
    return { rader, fler: rader.length >= FASTA_TAK };
  }
  /**
   * @param {string} sid @param {{ onData: (svar: { rader: any[], fler: boolean }) => void, onError: (fel: Error) => void }} lyssnare
   * @returns {(() => void) | null}
   */
  function prenumereraFasta(sid, lyssnare) {
    if (typeof kalla.subscribe !== "function") return null;
    return kalla.subscribe(fastvag(sid), fastfraga, { onData: (rader) => lyssnare.onData({ rader, fler: rader.length >= FASTA_TAK }), onError: lyssnare.onError });
  }
  /**
   * Fäster ett meddelande. Nyckeln är meddelandets id, så en andra fästning är samma dokument (och regeln nekar den).
   * @param {string} sid @param {{ mid: string, av: string }} d
   */
  async function fast(sid, { mid, av }) {
    return kalla.create(fastvag(sid), { ...byggFastning({ mid, av, tid: klocka() }) });
  }
  /** Lossar en fästning. @param {string} sid @param {string} mid */
  async function lossa(sid, mid) {
    return kalla.remove(fastvag(sid), mid);
  }
  const fastfunktioner = fasta === undefined ? {} : { fasta, lasFasta, prenumereraFasta, fast, lossa };

  /*
   * ══ ⛔ BILAGOR I EGNA DOKUMENT (0.80.0, #300) ══════════════════════════════════════════════════════════════════════
   *
   * Översikten läser meddelandena, och ett meddelande med filen i sig var uppåt 700 000 tecken. Märket räcker för listan
   * och notisen. Filen läses när någon visar meddelandet eller öppnar Chattinfo.
   */
  /*
   * ⛔ FILERNA CACHAS PER NYCKEL (granskningen av PR 307). En fil ändras aldrig och tas aldrig bort (regeln), så en läst
   * fil är sann så länge sidan lever. Utan cachen läste bubblan och panelen samma fil var för sig, och varje ny ögonblicksbild
   * av meddelandena gav en läsning till. Mätt före: tre nya meddelanden gav sex omläsningar av alla filer. Taket håller
   * minnet nere, eftersom en fil kan vara 700 000 tecken. Ett misslyckat eller tomt svar sparas inte: nästa visning försöker igen.
   */
  const CACHETAK = sida * 2;
  /** @type {Map<string, Promise<any>>} */
  const bilagecache = new Map();
  /** @param {string} nyckel @param {Promise<any>} p */
  const cacha = (nyckel, p) => {
    bilagecache.delete(nyckel);
    bilagecache.set(nyckel, p);
    while (bilagecache.size > CACHETAK) bilagecache.delete(/** @type {string} */ (bilagecache.keys().next().value));
  };
  /**
   * Filen bakom ett meddelande, eller `null`. Ett svar i en tråd anger tråden, eftersom den står i filens nyckel.
   * @param {string} sid @param {string} mid @param {{ trad?: string }} [val]
   */
  async function lasBilaga(sid, mid, val = {}) {
    const nyckel = `${sid}/${bilagenyckel(mid, val.trad)}`;
    const kand = bilagecache.get(nyckel);
    if (kand) return kand;
    const p = kalla.read(bilagavag(sid), bilagenyckel(mid, val.trad)).then(
      (rad) => {
        if (!rad) bilagecache.delete(nyckel);
        return rad;
      },
      (e) => {
        bilagecache.delete(nyckel);
        throw e;
      },
    );
    cacha(nyckel, p);
    return p;
  }
  /**
   * Filerna i ett samtal, de NYASTE `sida` först (fallande `tid`). `fler` när taket nåddes, alltså när äldre filer kan finnas.
   * Varje fil läggs i cachen, så att bubblan inte läser den en gång till.
   * @param {string} sid
   * @returns {Promise<{ rader: any[], fler: boolean }>}
   */
  async function lasBilagor(sid) {
    const rader = await kalla.list(bilagavag(sid), { sortBy: "tid", direction: "desc", limit: sida });
    for (const r of rader) if (r && typeof r.id === "string") cacha(`${sid}/${r.id}`, Promise.resolve(r));
    return { rader, fler: rader.length >= sida };
  }
  const bilagefunktioner = bilagor === true ? { bilagaSamling, lasBilaga, lasBilagor } : {};

  /*
   * ══ ⛔ TYSTA NOTISER (0.80.0, #301) ════════════════════════════════════════════════════════════════════════════════
   * En rad per person och samtal. Notisen läser den och hoppar över samtalet. Ingen annan läser raden (regeln).
   */
  /** @param {string} sid */
  const tystvag = (sid) => `${samtal}/${sid}/${tyst}`;
  /**
   * @param {string} sid @param {string} uid
   * @returns {Promise<boolean>}
   */
  async function tystFor(sid, uid) {
    const rad = await kalla.read(tystvag(sid), uid);
    return Boolean(rad && /** @type {any} */ (rad).tyst === true);
  }
  /**
   * @param {string} sid @param {string} uid @param {boolean} pa
   */
  async function sattTyst(sid, uid, pa) {
    if (typeof pa !== "boolean") throw new Error("samtalskalla.sattTyst: pa är true eller false. Utan ett värde går det inte att se om samtalet är tystat.");
    if (!uid) throw new Error("samtalskalla.sattTyst: uid krävs. Tystningen är en persons, inte samtalets.");
    await kalla.create(tystvag(sid), { id: uid, tyst: pa });
  }
  const tystfunktioner = tyst === undefined ? {} : { tyst, tystFor, sattTyst };
  // ⛔ (0.215.0, #760) SOM OMRÖSTNINGARNA: spridningen står som `{}` för kompilatorn, och typen nås genom `harProjekt(kalla)`. Med en spridning till blev den härledda typen för lång för
  // deklarationsfilen (TS7056 i `npm pack`, mätt 2026-11-11 i `samtalskalla.js` och i `OpsMeddelanden.jsx`). I körningen är `oppnaProjekt` där som vanligt.
  const projektfunktioner = /** @type {{}} */ (projekt === true ? { oppnaProjekt } : {});
  const flerafunktioner = /** @type {{}} */ (flera === true ? { flera: true, oppnaFlera, sattSamtalsnamn } : {});

  return Object.freeze({
    lista,
    oppnaGrupp,
    oppnaPrivat,
    meddelanden: lasMeddelanden,
    meddelande: lasMeddelande,
    aldreMeddelanden,
    prenumerera,
    skicka,
    lastTill,
    markeraLast,
    markeraOlast,
    oversikt,
    sida,
    ...tradfunktioner,
    ...statusfunktioner,
    ...vackutfallsfunktioner,
    ...reaktionsfunktioner,
    ...omrostningsfunktioner,
    ...fastfunktioner,
    ...bilagefunktioner,
    ...tystfunktioner,
    ...amnesfunktioner,
    ...projektfunktioner,
    ...flerafunktioner,
    ...inkorgsfunktioner,
    ...(omnamnanden === true ? { omnamnanden: true } : {}),
    ...(citat === true ? { citat: true } : {}),
    ...(bilagor === true ? { bilagor: true } : {}),
  });
}

/**
 * @typedef {object} Tradfunktioner (0.68.0) Det en samtalskälla har när appen skickat `tradar`.
 * @property {string} tradar
 * @property {(sid: string, tid: string) => Promise<import("../lib/samtal.js").Trad | null>} trad
 * @property {(d: { sid: string, rot: string, uid: string }) => Promise<import("../lib/samtal.js").Trad>} oppnaTrad
 * @property {(sid: string, rotter: ReadonlyArray<string>) => Promise<Array<import("../lib/samtal.js").Trad>>} tradarFor
 * @property {(sid: string, tid: string) => Promise<{ antal: number, fler: boolean }>} antalSvar
 * @property {(sid: string, tid: string) => Promise<(import("../lib/samtal.js").Meddelande & { id: string }) | null>} [senasteSvar] (0.203.0) Det nyaste svaret, eller `null`
 *   när tråden inget har. En läsning (`limit: 1` på `tid` fallande), inget lagrat. FRIVILLIG för den som byggt en egen källa med samma form: utan den visar
 *   trådens märke bara antalet, som före 0.203.0.
 * @property {(sid: string, tid: string) => Promise<Array<import("../lib/samtal.js").Meddelande & { id: string }>>} tradmeddelanden
 * @property {(sid: string, tid: string, lyssnare: { onData: (rader: any[]) => void, onError: (fel: Error) => void }) => (() => void) | null} prenumereraTrad
 * @property {(sid: string, tid: string, d: { text: string, av: string, namner?: ReadonlyArray<string> | null, bilaga?: import("../lib/file.js").Bilaga | null }, val?: { onLokal?: (m: import("../lib/samtal.js").Meddelande & { id: string }) => void }) => Promise<any>} skickaITrad
 *   (0.203.0) `val.onLokal` får svaret med sitt id innan det skrivs, så att vyn kan visa det direkt (se `OpsTrad`).
 * @property {(sid: string, rot: string, d: { text: string, rotText: string, av: string }) => Promise<{ rot: boolean, meddelande: any }>} skickaPaRot (0.191.0) Skapar roten med id:t, eller svarar i dess tråd när den finns.
 * @property {(sid: string, tid: string, namn: string | null) => Promise<any>} dopOm
 * @property {(sid: string, tid: string) => Promise<(import("../lib/samtal.js").Meddelande & { id: string }) | null>} rotmeddelande
 */

/**
 * @typedef {object} Statusfunktioner (#273) Det en samtalskälla har när appen skickat `status`.
 * @property {string} status
 * @property {(sid: string, val?: { tid?: string }) => Promise<any>} lasStatus
 * @property {(sid: string, val?: { tid?: string }) => Promise<any[]>} [lasAllaStatus] Alla statusdokument, ett per agent (cllp/lifehub.app#1461).
 * @property {(sid: string, lyssnare: { onData: (dok: any, alla?: any[]) => void, onError: (fel: Error) => void }, val?: { tid?: string }) => (() => void) | null} prenumereraStatus
 */

/**
 * Har källan agentens status, alltså har appen slagit på den med `status`? (#273) Samma form som `harTradar`.
 * @template {object} K
 * @param {K | null | undefined} kalla
 * @returns {kalla is K & Statusfunktioner}
 */
export function harStatus(kalla) {
  return Boolean(kalla) && typeof (/** @type {any} */ (kalla).prenumereraStatus) === "function";
}

/**
 * @typedef {object} Vackutfallsfunktioner (cllp/lifehub.app#1543) Det en samtalskälla har när appen skickat `vackutfall`.
 * @property {string} vackutfall
 * @property {(sid: string, lyssnare: { onData: (rader: any[]) => void, onError: (fel: Error) => void }, val?: { tid?: string }) => (() => void) | null} prenumereraVackutfall
 */

/**
 * Säger källan hur väckningen gick, alltså har appen slagit på den med `vackutfall`?
 * @template {object} K
 * @param {K | null | undefined} kalla
 * @returns {kalla is K & Vackutfallsfunktioner}
 */
export function harVackutfall(kalla) {
  return Boolean(kalla) && typeof (/** @type {any} */ (kalla).prenumereraVackutfall) === "function";
}

/**
 * @typedef {object} Reaktionsfunktioner (chattens nattskiva) Det en samtalskälla har när appen skickat `reaktioner`.
 * @property {string} reaktioner
 * @property {(sid: string, val?: { trad?: string }) => Promise<{ rader: any[], fler: boolean }>} lasReaktioner
 * @property {(sid: string, lyssnare: { onData: (svar: { rader: any[], fler: boolean }) => void, onError: (fel: Error) => void }, val?: { trad?: string }) => (() => void) | null} prenumereraReaktioner
 * @property {(sid: string, d: { mid: string, kod: string, av: string }, val?: { trad?: string }) => Promise<any>} reagera
 * @property {(sid: string, d: { mid: string, kod: string, av: string }, val?: { trad?: string }) => Promise<any>} taBortReaktion
 */

/**
 * Har källan reaktioner, alltså har appen slagit på dem med `reaktioner`? Samma form som `harTradar`.
 * @template {object} K
 * @param {K | null | undefined} kalla
 * @returns {kalla is K & Reaktionsfunktioner}
 */
export function harReaktioner(kalla) {
  return Boolean(kalla) && typeof (/** @type {any} */ (kalla).reagera) === "function";
}

/**
 * @typedef {object} Omrostningsfunktioner (cllp/lifehub.app#438 skiva 1) Det en samtalskälla har när appen skickat `omrostningsval` och `omrostningsroster`.
 * @property {string} omrostningsval
 * @property {string} omrostningsroster
 * @property {(sid: string, mid: string) => Promise<{ rader: any[], fler: boolean }>} lasOmrostningsval (#742) En omröstnings alternativ.
 * @property {(sid: string, mid: string) => Promise<{ rader: any[], fler: boolean }>} lasOmrostningsroster (#742) En omröstnings röster.
 * @property {(sid: string, mid: string, lyssnare: { onData: (svar: { rader: any[], fler: boolean }) => void, onError: (fel: Error) => void }) => (() => void) | null} prenumereraOmrostningsval
 * @property {(sid: string, mid: string, lyssnare: { onData: (svar: { rader: any[], fler: boolean }) => void, onError: (fel: Error) => void }) => (() => void) | null} prenumereraOmrostningsroster
 * @property {(sid: string, d: { fraga: string, alternativ: ReadonlyArray<string>, av: string }) => Promise<any>} skickaOmrostning
 * @property {(sid: string, d: { mid: string, text: string, av: string, befintliga?: ReadonlyArray<string> }) => Promise<any>} laggTillAlternativ
 * @property {(sid: string, d: { mid: string, val: string, av: string }) => Promise<any>} rosta
 * @property {(sid: string, d: { mid: string, val: string, av: string }) => Promise<any>} andraRost
 * @property {(sid: string, d: { mid: string, av: string }) => Promise<any>} taBortRost
 */

/**
 * Har källan omröstningar, alltså har appen slagit på dem med `omrostningsval` och `omrostningsroster`? Samma form som `harReaktioner`.
 * @template {object} K
 * @param {K | null | undefined} kalla
 * @returns {kalla is K & Omrostningsfunktioner}
 */
export function harOmrostningar(kalla) {
  return Boolean(kalla) && typeof (/** @type {any} */ (kalla).skickaOmrostning) === "function";
}

/**
 * @typedef {object} Fastfunktioner (chattens nattskiva) Det en samtalskälla har när appen skickat `fasta`.
 * @property {string} fasta
 * @property {(sid: string) => Promise<{ rader: any[], fler: boolean }>} lasFasta
 * @property {(sid: string, lyssnare: { onData: (svar: { rader: any[], fler: boolean }) => void, onError: (fel: Error) => void }) => (() => void) | null} prenumereraFasta
 * @property {(sid: string, d: { mid: string, av: string }) => Promise<any>} fast
 * @property {(sid: string, mid: string) => Promise<any>} lossa
 */

/**
 * Har källan fästa meddelanden, alltså har appen slagit på dem med `fasta`? (chattens nattskiva)
 * @template {object} K
 * @param {K | null | undefined} kalla
 * @returns {kalla is K & Fastfunktioner}
 */
export function harFasta(kalla) {
  return Boolean(kalla) && typeof (/** @type {any} */ (kalla).lossa) === "function";
}

/**
 * @typedef {object} Amnesfunktioner (0.106.0, #386) Det en samtalskälla har när appen skickat `amnen: true`.
 * @property {true} amnen
 * @property {(d: { groupId: string, uid: string, agent: string, rubrik?: string | null }) => import("../lib/samtal.js").Samtal} nyttAmne
 * @property {(s: import("../lib/samtal.js").Samtal, d: { text: string, av: string, namner?: ReadonlyArray<string> | null, svarPa?: string | null, bilaga?: import("../lib/file.js").Bilaga | null }) => Promise<any>} skickaIAmne
 * @property {(d: { groupId: string, uid: string, agent: string, text: string, rubrik?: string | null }) => Promise<{ samtal: import("../lib/samtal.js").Samtal, meddelande: any }>} oppnaAmne
 * @property {(sid: string, rubrik: string | null) => Promise<any>} sattRubrik
 * @property {(sid: string, pa: boolean) => Promise<any>} arkivera
 */

/**
 * Har källan samtal per ämne med agenten, alltså har appen slagit på dem med `amnen: true`? (0.106.0, #386)
 * @template {object} K
 * @param {K | null | undefined} kalla
 * @returns {kalla is K & Amnesfunktioner}
 */
export function harAmnen(kalla) {
  return Boolean(kalla) && typeof (/** @type {any} */ (kalla).skickaIAmne) === "function";
}

/**
 * Har källan projektens chattar, alltså har appen slagit på dem med `projekt: true`? (0.215.0, lifehub.app#760) Samma form som `harTradar`.
 * @template {object} K
 * @param {K | null | undefined} kalla
 * @returns {kalla is K & { oppnaProjekt: (d: { groupId: string, uid: string, tagg: string }) => Promise<import("../lib/samtal.js").Samtal> }}
 */
export function harProjekt(kalla) {
  return Boolean(kalla) && typeof (/** @type {any} */ (kalla).oppnaProjekt) === "function";
}

/**
 * Har källan samtal med tre eller fler, alltså har appen slagit på dem med `flera: true`? (#1492)
 * @template {object} K
 * @param {K | null | undefined} kalla
 * @returns {kalla is K & { oppnaFlera: (d: { groupId: string, uid: string, deltagare: ReadonlyArray<string>, rubrik?: string | null }) => Promise<import("../lib/samtal.js").Samtal>, sattSamtalsnamn: (sid: string, rubrik: string | null) => Promise<any> }}
 */
export function harFlera(kalla) {
  return Boolean(kalla) && typeof (/** @type {any} */ (kalla).oppnaFlera) === "function";
}

/**
 * En rad i inkorgen, ur `oversikt` och `inkorgsrad`.
 * @typedef {{ samtal: import("../lib/samtal.js").Samtal, senaste: (import("../lib/samtal.js").Meddelande & { id: string }) | null, olasta: number, olastaFler?: boolean, olastaRader?: Array<import("../lib/samtal.js").Meddelande & { id: string }>, lastTill: number, motpart: string | null, tyst?: boolean, forsta?: Array<import("../lib/samtal.js").Meddelande & { id: string }>, fonster?: number[] }} Inkorgsrad
 */

/**
 * @typedef {object} Inkorgsfunktioner (0.106.0, #386 skiva 7) Det en samtalskälla har när appen skickat `levandeInkorg: true`.
 * @property {(s: import("../lib/samtal.js").Samtal, uid: string) => Promise<Inkorgsrad>} inkorgsrad
 * @property {(rad: Inkorgsrad, m: any, uid: string, foregaende?: any) => Promise<Inkorgsrad | null>} inkorgsradMed Raden med ett nytt meddelande inräknat, eller `null` när raden måste läsas om.
 * @property {(sids: ReadonlyArray<string>, lyssnare: { onSenaste: (sid: string, m: any, foregaende?: any) => void, onError: (fel: Error) => void }) => (() => void) | null} bevakaInkorg
 */

/**
 * Lever källans inkorg, alltså har appen skickat `levandeInkorg: true`? (0.106.0, #386 skiva 7) Samma form som `harTradar`.
 * @template {object} K
 * @param {K | null | undefined} kalla
 * @returns {kalla is K & Inkorgsfunktioner}
 */
export function harLevandeInkorg(kalla) {
  return Boolean(kalla) && typeof (/** @type {any} */ (kalla).bevakaInkorg) === "function";
}

/**
 * Har källan citat, alltså har appen slagit på dem med `citat: true`? (chattens nattskiva)
 * @param {unknown} kalla
 */
export function harCitat(kalla) {
  return Boolean(kalla) && /** @type {any} */ (kalla).citat === true;
}

/**
 * Har källan omnämnanden, alltså har appen slagit på dem med `omnamnanden: true`? (chattens nattskiva)
 * @param {unknown} kalla
 */
export function harOmnamnanden(kalla) {
  return Boolean(kalla) && /** @type {any} */ (kalla).omnamnanden === true;
}

/**
 * Har källan bilagor på meddelanden, alltså har appen slagit på dem med `bilagor: true`? (0.77.0, #292)
 * @param {unknown} kalla
 */
export function harBilagor(kalla) {
  return Boolean(kalla) && /** @type {any} */ (kalla).bilagor === true;
}

/**
 * Har källan tysta notiser, alltså har appen slagit på dem med `tyst`? (0.80.0, #301)
 * @param {unknown} kalla
 */
export function harTyst(kalla) {
  return Boolean(kalla) && typeof (/** @type {any} */ (kalla).sattTyst) === "function";
}

/**
 * Har källan trådar, alltså har appen slagit på dem med `tradar`? (0.68.0, granskningen av PR 268, BÖR 2.)
 *
 * ⛔ EN FRÅGA, ETT STÄLLE. Vyn ritar "Svara i tråd" och märkena bara när svaret är ja, så att en app som inte bett om trådar
 * aldrig får en knapp som skriver till en samling dess regler inte släpper in.
 *
 * @template {object} K
 * @param {K | null | undefined} kalla
 * @returns {kalla is K & Tradfunktioner}
 */
export function harTradar(kalla) {
  return Boolean(kalla) && typeof (/** @type {any} */ (kalla).oppnaTrad) === "function";
}

/**
 * Notiser för olästa meddelanden i privata samtal, som en källa för ytan `notiser` (0.34.0, #182 F4).
 *
 * ══ ⛔ INGET NYTT NOTISSYSTEM, OCH INGEN NY RAD SOM SKRIVS ════════════════════════════════════════════
 *
 * Ramverket har redan notisytan (`OpsNotiser`, källkontraktets `notiser`), med läsmärken som appens data. Den här
 * funktionen fyller den. Notisen SKRIVS inte någonstans när ett meddelande kommer: den härleds ur samtalet och
 * läsmärket när notiserna hämtas, så att den försvinner i samma stund som meddelandet läses. En skriven notis hade
 * varit en andra sanning om samma oläst, och hade krävt en server som skriver den åt mottagaren (en klient får inte
 * skriva i någon annans namn).
 *
 * Notisens id är `<samtalets id>|<senaste meddelandets id>`, så ett nytt meddelande i samma samtal är en ny notis.
 *
 * ⛔ NÄMND I GRUPPCHATTEN (chattens nattskiva, med `medlemmar`). Gruppchatten ger ingen notis för varje meddelande, men den som
 * NÄMNS i ett oläst meddelande får en: "Anna nämnde dig i gruppchatten". Härledd på samma sätt, ur de olästa meddelandena och
 * läsmärket, och den läser bara omnämnanden som är auktoriserade mot medlemskapet (`arNamnd`): ett påhittat uid i `namner` når
 * ingen, och "alla" expanderas här, vid läsningen. Id:t är `<samtal>|<det senaste meddelandet som nämner>`. Utan `medlemmar`
 * finns ingen sådan notis, eftersom ingen auktorisering går att göra, och notiserna är exakt som förut.
 *
 * @param {object} konfig
 * @param {ReturnType<typeof createSamtalskalla>} konfig.samtal
 * @param {string} konfig.uid
 * @param {(uid: string) => string} konfig.namnFor Visningsnamnet för ett uid, ur gruppens medlemskap. ⛔ Saknas namnet ska den svara med
 *   `personnamn(m.namn, { epost: m.epost }).text`, som ger adressen när namnet saknas (0.333.0, cllp/lifehub.app#1456, #1357), och "Ny medlem" först när ingen adress finns. "Namn saknas" står bara när den svarar tomt.
 * @param {(samtalId: string) => string} [konfig.href] Vart notisen leder.
 * @param {string} [konfig.sprak] Språket på förvalda titlar och reservnamnet (`"en"`, annars svenska).
 * @param {(namn: string, samtal?: import("../lib/samtal.js").Samtal) => string} [konfig.titel] Förval `"<namn> skickade ett meddelande"`.
 *   (#1492) Andra argumentet är samtalet, så att appen kan säga vilket samtal med flera notisen gäller (`fleraSamtalsnamn`).
 * @param {ReadonlyArray<{ userId: string, typ?: string, status?: string }>} [konfig.medlemmar] (chattens nattskiva) Gruppens medlemskap,
 *   för notisen "nämnd i gruppchatten". Utelämnat: ingen sådan notis.
 * @param {(namn: string, samtal?: import("../lib/samtal.js").Samtal) => string} [konfig.namndTitel] Förval `"<namn> nämnde dig i gruppchatten"`, och (0.215.0) `"<namn> nämnde dig i projektets chatt"` i ett projekts chatt.
 *   (0.215.0) Andra argumentet är samtalet, så att appen kan säga vilket projekt.
 * @returns {(fraga: { groupId: string }) => Promise<Array<{ id: string, titel: string, text: string, prio: "normal", href?: string }>>}
 */
export function samtalsnotiser({ samtal, uid, namnFor, href, sprak = "sv", titel = (namn) => (sprak === "en" ? `${namn} sent a message` : `${namn} skickade ett meddelande`), medlemmar, namndTitel = (namn, s) => (sprak === "en" ? `${namn} mentioned you in the ${s?.slag === "projekt" ? "project" : "group"} chat` : s?.slag === "projekt" ? `${namn} nämnde dig i projektets chatt` : `${namn} nämnde dig i gruppchatten`) }) {
  if (!samtal || typeof samtal.oversikt !== "function") throw new Error("samtalsnotiser: samtal krävs, en källa ur createSamtalskalla.");
  if (!uid) throw new Error("samtalsnotiser: uid krävs. Notiserna är en persons, inte gruppens.");
  if (typeof namnFor !== "function") throw new Error("samtalsnotiser: namnFor krävs. En notis utan namn säger inte vem som skrev.");
  return async ({ groupId }) => {
    const rader = (await samtal.oversikt({ groupId, uid })).filter((r) => r.tyst !== true);
    const privata = rader
      // ⛔ (0.215.0) Ett projekts chatt är ett rum för flera, som gruppchatten: notis vid ett omnämnande, inte vid varje meddelande.
      .filter((r) => !arDelatSamtal(r.samtal.slag) && r.olasta > 0 && r.senaste)
      .map((r) => {
        const s = /** @type {NonNullable<typeof r.senaste>} */ (r.senaste);
        return {
          id: `${r.samtal.id}|${s.id}`,
          titel: titel(namnFor(s.av) || reservnamnPa(NAMN_SAKNAS, sprak), r.samtal),
          text: synligText(s),
          prio: /** @type {const} */ ("normal"),
          ...(href ? { href: href(r.samtal.id) } : {}),
        };
      });
    if (!medlemmar) return privata;
    const namnda = rader
      .filter((r) => arDelatSamtal(r.samtal.slag))
      .flatMap((r) => {
        const s = [...(r.olastaRader ?? [])].reverse().find((m) => arNamnd(m, uid, medlemmar));
        if (!s) return [];
        return [{
          id: `${r.samtal.id}|${s.id}`,
          titel: namndTitel(namnFor(s.av) || reservnamnPa(NAMN_SAKNAS, sprak), r.samtal),
          text: synligText(s),
          prio: /** @type {const} */ ("normal"),
          ...(href ? { href: href(r.samtal.id) } : {}),
        }];
      });
    return [...privata, ...namnda];
  };
}

/**
 * Är felet att nätet saknas (#272)? Firestore säger `unavailable` när servern inte nås. `permission-denied`,
 * `failed-precondition` (till exempel ett index som saknas) och allt annat är inte nätfel.
 *
 * @param {unknown} fel
 */
export function arNatfel(fel) {
  const kod = /** @type {any} */ (fel)?.code;
  return kod === "unavailable";
}

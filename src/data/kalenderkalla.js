import { gruppensRader, katalognyckel } from "../lib/katalog.js";
import { byggGruppkalender, byggKalenderpost, byggMinKalender, efterOrdning, lasKalenderpost, lasMinKalender, lasMinaKalendrar, validateGruppkalendrar } from "../lib/kalendrar.js";
import { byggKommentar, byggSvar } from "../lib/handelsemodell.js";
import { DELTAGARIDFORM, MAX_DELTAGARE, byggDeltagande, byggUtfall } from "../lib/deltagande.js";
import { byggKalenderdelning, lasKalenderdelningar } from "../lib/kalenderdelning.js";

/**
 * Kalenderkällan: läser och skriver gruppens kalendrar, mina kalendrar och posterna i mina kalendrar (0.37.0, #179 F2).
 *
 * ⛔ RAMVERKET KÄNNER INTE SAMLINGSNAMNEN. Appen skickar in dem, med samma namn som till `kalenderregelfragment()`.
 *
 * ⛔ EN FLERRADSÄNDRING SKRIVS I EN BATCH NÄR KÄLLAN KAN. Att byta förvald rör två rader, och att flytta en kalender kan
 * röra flera. Skrivs den nya förvalda och den gamla var för sig och den andra skrivningen misslyckas står två förvalda
 * kvar, och `validateGruppkalendrar` kastar vid nästa läsning. Har källan ingen `batch` skrivs raderna en i taget, och
 * det står i svaret (`atomar: false`), i stället för att se ut som att allt gick ihop.
 *
 * ⛔ `id` LAGRAS INTE PÅ RADEN. Dokumentets nyckel är id:t (för gruppens kalendrar `groupId|id`, samma som katalogen), och
 * adaptern tar `id` ur datan. Se `kalenderregelfragment` om vad 0.36.0 krävde och varför det var fel.
 *
 * @param {object} konfig
 * @param {import("./contract.js").DataSource<any>} konfig.kalla
 * @param {string} [konfig.anvandare] Förval `"users"`, samma som till `regelfragment()`.
 * @param {string} [konfig.gruppkalendrar] Förval `"gruppkalendrar"`.
 * @param {string} [konfig.minaKalendrar] Förval `"minaKalendrar"`.
 * @param {string} [konfig.kalenderposter] Förval `"kalenderposter"`.
 * @param {string} [konfig.kalenderdelningar] (0.154.0, cllp/lifehub.app#485) Samlingen där en delning av en egen kalender står, med samma namn som till
 *   `kalenderregelfragment({ kalenderdelningar })`. Inget förval: utan den finns ingen delning, och metoderna för delning kastar med skälet.
 */
export function createKalenderkalla(konfig) {
  const { kalla, anvandare = "users", gruppkalendrar = "gruppkalendrar", minaKalendrar = "minaKalendrar", kalenderposter = "kalenderposter", kalenderdelningar } = konfig ?? /** @type {any} */ ({});
  if (!kalla || typeof kalla.list !== "function" || typeof kalla.create !== "function") {
    throw new Error("createKalenderkalla: kalla krävs, en datakälla (createFirestoreSource, createMemorySource).");
  }
  for (const [falt, v] of Object.entries({ anvandare, gruppkalendrar, minaKalendrar, kalenderposter, ...(kalenderdelningar === undefined ? {} : { kalenderdelningar }) })) {
    if (typeof v !== "string" || !/^[A-Za-z][A-Za-z0-9_-]*$/.test(v)) throw new Error(`createKalenderkalla: ${falt} "${v}" är inte ett samlingsnamn.`);
  }
  /** Delningarnas samling, eller ett kast som säger vad som saknas. */
  const delningsSamling = () => {
    if (kalenderdelningar === undefined) throw new Error("createKalenderkalla: kalenderdelningar krävs för att dela en kalender, samma namn som till kalenderregelfragment({ kalenderdelningar }).");
    return kalenderdelningar;
  };
  /** @param {string} uid */
  const kravUid = (uid) => {
    if (typeof uid !== "string" || !uid) throw new Error("createKalenderkalla: uid krävs. Mina kalendrar är en persons.");
    return uid;
  };
  const minaVag = (/** @type {string} */ uid) => `${anvandare}/${kravUid(uid)}/${minaKalendrar}`;
  const posterVag = (/** @type {string} */ uid) => `${anvandare}/${kravUid(uid)}/${kalenderposter}`;

  /**
   * Skriver raderna, i en batch om källan kan.
   * @param {Array<{ collection: string, data: Record<string, any> }>} ops
   * @returns {Promise<{ skrivna: number, atomar: boolean }>}
   */
  async function skriv(ops) {
    if (ops.length === 0) return { skrivna: 0, atomar: true };
    if (typeof kalla.batch === "function") {
      await kalla.batch(ops.map((o) => ({ op: /** @type {const} */ ("create"), collection: o.collection, data: o.data })));
      return { skrivna: ops.length, atomar: true };
    }
    for (const o of ops) await kalla.create(o.collection, o.data);
    return { skrivna: ops.length, atomar: ops.length === 1 };
  }

  /**
   * Gruppens kalendrar, alla, också arkiverade, validerade och i sin ordning. En funktion och inte en metod, så att
   * `sparaGruppens` når den utan `this` (en app som plockar ut metoden ur källan ska inte få den att gå sönder).
   * @param {string} groupId
   */
  async function lasGruppens(groupId) {
    const rader = await kalla.list(gruppkalendrar, { where: { groupId } });
    return validateGruppkalendrar(gruppensRader(rader, { groupId }).rader).sort(efterOrdning);
  }

  return Object.freeze({
    /**
     * Gruppens kalendrar, alla, också arkiverade (inställningsvyn visar dem), validerade och i sin ordning.
     * @param {string} groupId
     */
    gruppens: lasGruppens,

    /**
     * Sparar en eller flera av gruppens kalendrar (ny, ändrad, arkiverad, förvald, ordning).
     *
     * ⛔ RADEN SKRIVS UTAN DE AVVECKLADE FÄLTEN (0.129.0, `AVVECKLADE_KALENDERFALT`) OCH ERSÄTTER DOKUMENTET (`setDoc`), så en gammal kalender
     * som bär `githubEtikett` blir av med det första gången den sparas. Skickar anroparen fältet uttryckligen kastar `byggGruppkalender`.
     *
     * @param {string} groupId @param {ReadonlyArray<Record<string, any>>} rader
     * @param {{ sprak?: string } | null} [_val] Används inte sedan 0.129.0 (felet om en upptagen GitHub-etikett är borta). Parametern finns
     *   kvar så att ett anrop som `sparaGruppens(groupId, rader, { sprak })` fortfarande går igenom typkontrollen i en app som inte hunnit ändras.
     */
    async sparaGruppens(groupId, rader, _val) {
      const byggda = rader.map((r) => {
        if (r.groupId && r.groupId !== groupId) throw new Error(`kalenderkalla: kalendern "${r.id}" hör till gruppen "${r.groupId}" och sparas inte i "${groupId}".`);
        return byggGruppkalender({ ...r, groupId });
      });
      return skriv(byggda.map((k) => ({ collection: gruppkalendrar, data: { ...k, id: katalognyckel(groupId, k.id) } })));
    },

    /**
     * Mina kalendrar, också arkiverade, validerade och i sin ordning.
     *
     * ⛔ LÄSVÄGEN LÄKER (0.153.0, #463): `lasMinaKalendrar` släpper det reglerna inte längre tar emot (en ikon som inte är ett namn ur listan, ett okänt fält, ett fält av fel sort), så att raden
     * går att skriva om. Skrivvägen (`sparaMina`) är strikt som förut.
     * @param {string} uid
     */
    async mina(uid) {
      const rader = await kalla.list(minaVag(uid));
      return lasMinaKalendrar(rader).sort(efterOrdning);
    },

    /** Sparar en eller flera av mina kalendrar. @param {string} uid @param {ReadonlyArray<Record<string, any>>} rader */
    async sparaMina(uid, rader) {
      return skriv(rader.map((r) => ({ collection: minaVag(uid), data: byggMinKalender(r) })));
    },

    /** Posterna i mina kalendrar, läkta på samma sätt som kalendrarna (`lasKalenderpost`, 0.153.0). @param {string} uid */
    async poster(uid) {
      return (await kalla.list(posterVag(uid))).map((r) => lasKalenderpost(r));
    },

    /**
     * Sparar en post. Kalendern prövas mot mina kalendrar (finns, inte arkiverad) innan skrivningen, och regeln gör samma sak.
     * @param {string} uid @param {Record<string, any>} post @param {ReadonlyArray<{ id: string, arkiverad?: boolean }>} kalendrar
     */
    async sparaPost(uid, post, kalendrar) {
      const p = byggKalenderpost(post, { kalendrar });
      await kalla.create(posterVag(uid), p);
      return p;
    },

    /** Tar bort en post. En privat post får raderas av sin ägare (se `kalenderregelfragment`). @param {string} uid @param {string} id */
    async taBortPost(uid, id) {
      await kalla.remove(posterVag(uid), id);
    },

    /*
     * ══ ⛔ DELNING AV EN EGEN KALENDER (0.154.0, cllp/lifehub.app#485): BARA LÄSNING ══════════════════════════════════════════
     *
     * En delning är en rad i `kalenderdelningar` (`lib/kalenderdelning.js`), och reglerna släpper in mottagarens läsning av kalendern och dess poster medan raden
     * finns. Ingen av metoderna nedan skriver i ägarens kalender eller poster: mottagaren har ingen skrivväg, och ägarens är oförändrad.
     */

    /** Ägarens delningar av sina kalendrar. Frågan begränsar `agare`, som reglerna kräver. @param {string} agare */
    async delningar(agare) {
      return lasKalenderdelningar(await kalla.list(delningsSamling(), { where: { agare: kravUid(agare) } }));
    },

    /**
     * Delar en av ägarens kalendrar med en person (`{ person: uid }`) eller en grupp (`{ grupp: gid }`), bara för läsning. Att dela med en grupp när kalendern
     * redan delas med en annan byter gruppen (en kalender delas med högst en grupp, se `lib/kalenderdelning.js`). Reglerna kräver att kalendern är ägarens och inte
     * arkiverad, och att ägaren är aktiv medlem i gruppen.
     * @param {string} agare @param {string} kalenderId @param {import("../lib/kalenderdelning.js").Kalendermottagare} mottagare
     */
    async dela(agare, kalenderId, mottagare) {
      const m = /** @type {Record<string, any>} */ (mottagare ?? {});
      const d = byggKalenderdelning({ agare: kravUid(agare), kalenderId, ...("person" in m ? { person: m.person } : {}), ...("grupp" in m ? { groupId: m.grupp } : {}) });
      await kalla.create(delningsSamling(), d);
      return d;
    },

    /**
     * Slutar dela: tar bort raden, och då stänger reglerna läsningen. En delning som redan är borta är ingen fel (någon annan flik hann före).
     * ⛔ EN ANNANS DELNING KASTAR HÄR, med ett fel som säger varför, innan reglerna hinner säga "Missing or insufficient permissions".
     * @param {string} agare @param {string} delningId
     */
    async slutaDela(agare, delningId) {
      const samling = delningsSamling();
      const rad = await kalla.read(samling, delningId);
      if (!rad) return { borttagen: false };
      if (rad.agare !== kravUid(agare)) throw new Error("createKalenderkalla.slutaDela: delningen är någon annans. Bara den som delat en kalender slutar dela den.");
      await kalla.remove(samling, delningId);
      return { borttagen: true };
    },

    /**
     * Delningarna till den som tittar: de som delats med personen, och med den aktiva gruppen när den anges. Två frågor, var och en begränsad så som reglerna
     * kräver (`person` respektive `groupId`). `deladeKalendrar` gör dem till en rad per kalender.
     * @param {string} uid @param {{ groupId?: string | null }} [val]
     */
    async deladeMedMig(uid, { groupId = null } = {}) {
      const samling = delningsSamling();
      const [personer, grupp] = await Promise.all([
        kalla.list(samling, { where: { person: kravUid(uid) } }),
        groupId ? kalla.list(samling, { where: { groupId } }) : Promise.resolve([]),
      ]);
      return lasKalenderdelningar([...personer, ...grupp]);
    },

    /**
     * Var en delad kalender och dess poster läses: en sökväg och ett id för kalendern, och en sökväg och en fråga för posterna. ⛔ FRÅGAN BEGRÄNSAR `kalenderId`, och
     * det är inte en optimering: reglerna kan bara bevisa att den som läser har fått delningen när frågan säger vilken kalender den gäller. För en app som läser live
     * (`useLiveCollection(poster.samling, poster.fraga)`), så att samma fråga används som i `deladePoster`.
     * @param {string} agare @param {string} kalenderId
     */
    deladeVagar(agare, kalenderId) {
      return { kalender: { samling: minaVag(agare), id: kalenderId }, poster: { samling: posterVag(agare), fraga: { where: { kalenderId } } } };
    },

    /** En kalender som delats med mig, läkt som ägarens egen läsning (`lasMinKalender`), eller `null` när den inte finns. @param {string} agare @param {string} kalenderId */
    async deladKalender(agare, kalenderId) {
      const rad = await kalla.read(minaVag(agare), kalenderId);
      return rad ? lasMinKalender(rad) : null;
    },

    /** Posterna i en kalender som delats med mig, läkta (`lasKalenderpost`). @param {string} agare @param {string} kalenderId */
    async deladePoster(agare, kalenderId) {
      return (await kalla.list(posterVag(agare), { where: { kalenderId } })).map((r) => lasKalenderpost(r));
    },
  });
}

/**
 * Svarskällan: Kommer / Kommer inte på en händelse (0.37.0, #179 F3).
 *
 * ⛔ SÖKVÄGEN ÄR `<händelser>/{händelse}/<svar>/{uid}`, och nyckeln är personen (se `handelsemodell.js`).
 *
 * @param {object} konfig
 * @param {import("./contract.js").DataSource<any>} konfig.kalla
 * @param {string} [konfig.handelser] APPENS samling med händelser. Förval `"handelser"`.
 * @param {string} [konfig.svar] Undersamlingens namn. Förval `"svar"`.
 */
export function createSvarskalla(konfig) {
  const { kalla, handelser = "handelser", svar = "svar" } = konfig ?? /** @type {any} */ ({});
  if (!kalla || typeof kalla.list !== "function" || typeof kalla.read !== "function") {
    throw new Error("createSvarskalla: kalla krävs, en datakälla (createFirestoreSource, createMemorySource).");
  }
  for (const [falt, v] of Object.entries({ handelser, svar })) {
    if (typeof v !== "string" || !/^[A-Za-z][A-Za-z0-9_-]*$/.test(v)) throw new Error(`createSvarskalla: ${falt} "${v}" är inte ett samlingsnamn.`);
  }
  /** @param {string} hid */
  const vag = (hid) => {
    if (typeof hid !== "string" || !hid || hid.includes("/")) throw new Error(`createSvarskalla: händelsens id "${hid}" är inte ett id.`);
    return `${handelser}/${hid}/${svar}`;
  };

  /** @param {ReadonlyArray<{ id: string, svar: unknown }>} rader */
  const lasSvar = (rader) => rader.map((r) => ({ id: r.id, ...byggSvar(r.svar) }));

  return Object.freeze({
    /**
     * Alla svar på en händelse: `[{ id: uid, svar }]`.
     * @param {string} hid @returns {Promise<Array<{ id: string, svar: "kommer" | "kanske" | "kommerInte" }>>}
     */
    async lista(hid) {
      return lasSvar(await kalla.list(vag(hid)));
    },

    /**
     * Svaren live på en öppen händelse (lifehub.app#714). Samma rader som `lista`, varje gång urvalet ändras, också första gången.
     *
     * ⛔ EN LYSSNARE FÖR DEN ÖPPNA HÄNDELSEN, INTE EN PER RAD. En lista med många händelser ska inte prenumerera på varje rad.
     * Utan `subscribe` på källan kastar den: en vy som ser levande ut men inte är det visar ett svar först efter omladdning.
     * Då är `lista` vägen, och den säger ifrån.
     *
     * @param {string} hid
     * @param {{ onData: (rader: Array<{ id: string, svar: "kommer" | "kanske" | "kommerInte" }>) => void, onError: (fel: Error) => void }} lyssnare
     * @returns {() => void}
     */
    prenumerera(hid, lyssnare) {
      if (!lyssnare || typeof lyssnare.onData !== "function" || typeof lyssnare.onError !== "function") {
        throw new Error("createSvarskalla.prenumerera: lyssnare krävs, { onData, onError }. Utan onError hade ett fel i strömmen försvunnit tyst, och vyn hade fortsatt visa en gammal lista.");
      }
      if (typeof kalla.subscribe !== "function") {
        throw new Error("createSvarskalla.prenumerera: källan har ingen subscribe. Använd lista().");
      }
      return kalla.subscribe(vag(hid), undefined, {
        onData: (rader) => {
          try {
            lyssnare.onData(lasSvar(rader));
          } catch (e) {
            lyssnare.onError(e instanceof Error ? e : new Error(String(e)));
          }
        },
        onError: (e) => lyssnare.onError(e instanceof Error ? e : new Error(String(e))),
      });
    },

    /**
     * Personens egna svar på händelserna, som en karta händelse-id till svar. En läsning per händelse, av personens
     * egen rad: inkorgen behöver bara veta om HEN svarat, inte vad alla andra sagt.
     * @param {ReadonlyArray<string>} hids @param {string} uid @returns {Promise<Map<string, "kommer" | "kanske" | "kommerInte">>}
     */
    async mina(hids, uid) {
      if (!uid) throw new Error("createSvarskalla.mina: uid krävs. Svaren är en persons.");
      const rader = await Promise.all(hids.map(async (hid) => [hid, await kalla.read(vag(hid), uid)]));
      return new Map(rader.filter(([, r]) => r).map(([hid, r]) => [/** @type {string} */ (hid), byggSvar(/** @type {any} */ (r).svar).svar]));
    },

    /**
     * Personens svar. Samma rad skrivs om när man ändrar sig.
     * @param {string} hid @param {string} uid @param {"kommer" | "kanske" | "kommerInte"} val
     */
    async svara(hid, uid, val) {
      if (!uid) throw new Error("createSvarskalla.svara: uid krävs. Bara personen själv svarar.");
      await kalla.create(vag(hid), { id: uid, ...byggSvar(val) });
    },
  });
}

/**
 * Kommentarkällan: tråden på en händelse och personens läsmärke (0.48.0, #232, beslut 0002).
 *
 * ⛔ SÖKVÄGARNA ÄR `<händelser>/{händelse}/<kommentarer>/{id}` OCH `<händelser>/{händelse}/<läsmärken>/{uid}`, med samma namn som till
 * `handelseregelfragment()`. Ramverket känner inte namnen; appen skickar in dem.
 *
 * ⛔ TRÅDEN LÄSES ÄLDST FÖRST. En tråd läses uppifrån, och den som svarar på en kommentar ska stå under den.
 *
 * @param {object} konfig
 * @param {import("./contract.js").DataSource<any>} konfig.kalla
 * @param {string} [konfig.handelser] APPENS samling med händelser. Förval `"handelser"`.
 * @param {string} [konfig.kommentarer] Förval `"kommentarer"`.
 * @param {string} [konfig.lasmarken] Förval `"lasmarken"`.
 */
export function createKommentarkalla(konfig) {
  const { kalla, handelser = "handelser", kommentarer = "kommentarer", lasmarken = "lasmarken" } = konfig ?? /** @type {any} */ ({});
  if (!kalla || typeof kalla.list !== "function" || typeof kalla.read !== "function" || typeof kalla.remove !== "function") {
    throw new Error("createKommentarkalla: kalla krävs, en datakälla (createFirestoreSource, createMemorySource).");
  }
  for (const [falt, v] of Object.entries({ handelser, kommentarer, lasmarken })) {
    if (typeof v !== "string" || !/^[A-Za-z][A-Za-z0-9_-]*$/.test(v)) throw new Error(`createKommentarkalla: ${falt} "${v}" är inte ett samlingsnamn.`);
  }
  /** @param {string} hid */
  const hidKrav = (hid) => {
    if (typeof hid !== "string" || !hid || hid.includes("/")) throw new Error(`createKommentarkalla: händelsens id "${hid}" är inte ett id.`);
    return hid;
  };
  const trad = (/** @type {string} */ hid) => `${handelser}/${hidKrav(hid)}/${kommentarer}`;
  const marken = (/** @type {string} */ hid) => `${handelser}/${hidKrav(hid)}/${lasmarken}`;
  const ordna = (/** @type {any[]} */ rader) => rader.slice().sort((a, b) => String(a.skapad).localeCompare(String(b.skapad)) || String(a.id).localeCompare(String(b.id)));

  return Object.freeze({
    /** Trådens kommentarer, äldst först. @param {string} hid */
    async lista(hid) {
      return ordna(await kalla.list(trad(hid)));
    },

    /**
     * Tråden live, äldst först. Utan `subscribe` i källan kastar den: en tråd som ser levande ut men inte är det visar inte
     * det någon just skrev, och då skriver hen igen.
     * @param {string} hid @param {{ onData: (rader: any[]) => void, onError: (e: Error) => void }} lyssnare
     */
    prenumerera(hid, lyssnare) {
      if (typeof kalla.subscribe !== "function") throw new Error("createKommentarkalla.prenumerera: källan har ingen subscribe. Använd lista().");
      return kalla.subscribe(trad(hid), undefined, { onData: (r) => lyssnare.onData(ordna(r)), onError: lyssnare.onError });
    },

    /**
     * Skriver en kommentar i den inloggades namn.
     * @param {string} hid @param {string} text @param {{ skapare: any, nu?: () => string }} arg
     */
    async skriv(hid, text, arg) {
      return kalla.create(trad(hid), byggKommentar(text, arg));
    },

    /**
     * Tar bort en egen kommentar. Regeln släpper bara igenom den som skrev den; här kastar en annans kommentar redan innan,
     * med ett fel som säger varför i stället för databasens "Missing or insufficient permissions".
     * @param {string} hid @param {string} kid @param {string} uid
     */
    async taBort(hid, kid, uid) {
      if (!uid) throw new Error("createKommentarkalla.taBort: uid krävs. Bara den som skrev en kommentar tar bort den.");
      const k = await kalla.read(trad(hid), kid);
      if (!k) throw new Error(`createKommentarkalla.taBort: kommentaren "${kid}" finns inte.`);
      if (k.skapadAv?.uid !== uid) throw new Error("createKommentarkalla.taBort: kommentaren är någon annans. Bara den som skrev den tar bort den.");
      await kalla.remove(trad(hid), kid);
    },

    /**
     * Personens läsmärken på händelserna, som en karta händelse-id till ISO-tid. En läsning per händelse, av personens egen rad.
     * @param {ReadonlyArray<string>} hids @param {string} uid @returns {Promise<Map<string, string>>}
     */
    async lastTill(hids, uid) {
      if (!uid) throw new Error("createKommentarkalla.lastTill: uid krävs. Läsmärket är en persons.");
      const rader = await Promise.all(hids.map(async (hid) => [hid, await kalla.read(marken(hid), uid)]));
      return new Map(rader.filter(([, r]) => r && typeof (/** @type {any} */ (r)).lastTill === "string").map(([hid, r]) => [/** @type {string} */ (hid), /** @type {any} */ (r).lastTill]));
    },

    /**
     * Flyttar personens läsmärke. Appen anropar den när händelsen öppnas, och inkorgens rad försvinner.
     * @param {string} hid @param {string} uid @param {string} [tid] ISO-tid, förval nu.
     */
    async markeraLast(hid, uid, tid = new Date().toISOString()) {
      if (!uid) throw new Error("createKommentarkalla.markeraLast: uid krävs. Läsmärket är en persons.");
      await kalla.create(marken(hid), { id: uid, lastTill: tid });
    },
  });
}

/**
 * Deltagandekällan: vilka som var med på en händelse, och utfallet på händelsen (0.285.0, cllp/lifehub.app#1067 skiva 1). Modellen står i
 * `lib/deltagande.js`, regeln i `handelseregelfragment({ deltagande })`.
 *
 * ⛔ SÖKVÄGEN ÄR `<händelser>/{händelse}/<deltagande>/{person}`, och båda namnen är appens. `deltagande` har inget förval, som i regelfragmentet:
 * en app som inte bett om deltagandet har inga regler för det, och en källa med ett gissat namn hade skrivit där regeln nekar allt.
 *
 * ⛔ `spara` ÄR EN BATCH, ALLT ELLER INGET. Raderna och utfallet skrivs i samma steg. Utan `batch` i källan kastar den (kontraktets regel 6):
 * en slinga över enskilda skrivningar hade kunnat lämna en händelse som ser genomförd ut med halva listan, eller en lista utan utfall.
 *
 * @param {object} konfig
 * @param {import("./contract.js").DataSource<any>} konfig.kalla
 * @param {string} [konfig.handelser] APPENS samling med händelser. Förval `"handelser"`.
 * @param {string} konfig.deltagande Undersamlingens namn, samma som till `handelseregelfragment({ deltagande })`. Krävs.
 */
export function createDeltagandekalla(konfig) {
  const { kalla, handelser = "handelser", deltagande } = konfig ?? /** @type {any} */ ({});
  if (!kalla || typeof kalla.list !== "function" || typeof kalla.read !== "function") {
    throw new Error("createDeltagandekalla: kalla krävs, en datakälla (createFirestoreSource, createMemorySource).");
  }
  if (deltagande === undefined) throw new Error("createDeltagandekalla: deltagande krävs, samma namn som till handelseregelfragment({ deltagande }). Ramverket gissar inte appens samlingsnamn.");
  for (const [falt, v] of Object.entries({ handelser, deltagande })) {
    if (typeof v !== "string" || !/^[A-Za-z][A-Za-z0-9_-]*$/.test(v)) throw new Error(`createDeltagandekalla: ${falt} "${v}" är inte ett samlingsnamn.`);
  }
  /** @param {string} hid */
  const vag = (hid) => {
    if (typeof hid !== "string" || !hid || hid.includes("/")) throw new Error(`createDeltagandekalla: händelsens id "${hid}" är inte ett id.`);
    return `${handelser}/${hid}/${deltagande}`;
  };
  /** @param {ReadonlyArray<{ id: string, deltog: unknown }>} rader */
  const las = (rader) => rader.map((r) => ({ id: r.id, ...byggDeltagande(r.deltog) })).sort((a, b) => a.id.localeCompare(b.id));

  return Object.freeze({
    /**
     * Alla rader på en händelse: `[{ id: person, deltog }]`.
     * @param {string} hid @returns {Promise<Array<{ id: string, deltog: boolean }>>}
     */
    async lista(hid) {
      return las(await kalla.list(vag(hid)));
    },

    /**
     * Raderna live på den öppna händelsen. Utan `subscribe` i källan kastar den: då är `lista` vägen.
     * @param {string} hid
     * @param {{ onData: (rader: Array<{ id: string, deltog: boolean }>) => void, onError: (fel: Error) => void }} lyssnare
     * @returns {() => void}
     */
    prenumerera(hid, lyssnare) {
      if (!lyssnare || typeof lyssnare.onData !== "function" || typeof lyssnare.onError !== "function") {
        throw new Error("createDeltagandekalla.prenumerera: lyssnare krävs, { onData, onError }. Utan onError hade ett fel i strömmen försvunnit tyst.");
      }
      if (typeof kalla.subscribe !== "function") throw new Error("createDeltagandekalla.prenumerera: källan har ingen subscribe. Använd lista().");
      return kalla.subscribe(vag(hid), undefined, {
        onData: (rader) => {
          try {
            lyssnare.onData(las(rader));
          } catch (e) {
            lyssnare.onError(e instanceof Error ? e : new Error(String(e)));
          }
        },
        onError: (e) => lyssnare.onError(e instanceof Error ? e : new Error(String(e))),
      });
    },

    /**
     * Sparar vilka som var med och utfallet, i en batch. Samma rader skrivs om när ledaren ändrar sig.
     *
     * @param {string} hid
     * @param {{ deltog: ReadonlyMap<string, boolean> | Record<string, boolean>, start: string, slut: string, skapare: { uid?: string | null, namn?: string, typ?: string, kalla?: string }, nu?: () => string }} arg
     * @returns {Promise<{ start: string, slut: string, sattAv: import("../lib/skapare.js").Skapare, satt: string }>} Utfallet som skrevs.
     */
    async spara(hid, arg) {
      if (typeof kalla.batch !== "function") throw new Error("createDeltagandekalla.spara: källan har ingen batch. Raderna och utfallet skrivs allt eller inget, aldrig en i taget.");
      const { deltog, start, slut, skapare, nu } = arg ?? /** @type {any} */ ({});
      const par = deltog instanceof Map ? [...deltog.entries()] : Object.entries(deltog ?? {});
      if (par.length === 0) throw new Error("createDeltagandekalla.spara: listan är tom. Utan personer går det inte att säga vilka som var med.");
      if (par.length > MAX_DELTAGARE) throw new Error(`createDeltagandekalla.spara: ${par.length} personer, taket är ${MAX_DELTAGARE}.`);
      for (const [id] of par) if (!DELTAGARIDFORM.test(id)) throw new Error(`createDeltagandekalla.spara: "${id}" är inte ett uid eller ett gäst-id.`);
      const utfall = byggUtfall({ start, slut, skapare, nu });
      if (!utfall.sattAv.uid) throw new Error("createDeltagandekalla.spara: skapare.uid krävs. Regeln släpper bara in utfallet i den inloggades namn.");
      const kat = vag(hid);
      await kalla.batch([
        ...par.map(([id, d]) => (/** @type {const} */ ({ op: "create", collection: kat, data: { id, ...byggDeltagande(d) } }))),
        { op: "update", collection: handelser, id: hid, data: { utfall } },
      ]);
      return utfall;
    },
  });
}

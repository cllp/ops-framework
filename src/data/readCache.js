/**
 * Läscachen: en läsning per unik fråga och källa, för sessionen.
 *
 * ══ ⛔ VARFÖR DEN FINNS, MÄTT OCH INTE ANTAGET ═══════════════════════════
 *
 * bolag-ops #256, CP 2026-09-22: Ekonomi öppnade med en helsidesspinner tills
 * alla läsningar var klara, och `data/pension` hämtades TVÅ gånger på samma
 * mount: en gång av översiktens hook och en gång av pensionshooken. Ingen av
 * dem gjorde fel. De visste bara inte om varandra.
 *
 * Två skilda problem gömde sig bakom samma symptom, och båda löses här:
 *
 *   1. SAMTIDIGA IDENTISKA LÄSNINGAR. Två hookar som monteras i samma
 *      renderpass frågar efter samma sak och betalar två gånger.
 *   2. OMMONTERING. Man byter vy och kommer tillbaka, och allt hämtas om fast
 *      ingenting hunnit ändras.
 *
 * ══ ⛔ VAD SOM CACHAS OCH VAD SOM INTE GÖR DET ══════════════════════════
 *
 * ⛔ FEL CACHAS ALDRIG. En misslyckad läsning tas bort ur cachen igen, så nästa
 * försök verkligen är ett försök. Cachade man felet skulle en enda nätverksstöt
 * göra resten av sessionen trasig, och den som trycker "försök igen" skulle få
 * samma fel utan att något faktiskt provats.
 *
 * ⛔ `useLiveCollection` RÖR INTE CACHEN, varken läser eller skriver. En ström är
 * sin egen sanning och uppdaterar sig själv; att blanda in en ögonblicksbild
 * hade gett två svar på samma fråga, och det svar man ser hade berott på vilken
 * hook som råkade montera först.
 *
 * ══ ⛔ CACHEN HÖR TILL KÄLLAN, INTE TILL MODULEN ════════════════════════
 *
 * Nyckeln är `DataSource`-instansen, i en `WeakMap`. Det ger tre saker gratis:
 *
 *   - En app som skapar sin källa en gång vid uppstart får en SESSIONSCACHE,
 *     vilket är precis vad som efterfrågades.
 *   - Två källor kan inte förorena varandra. En routande källa och en
 *     minneskälla i samma process har var sin låda.
 *   - Prov isoleras av sig själva: varje prov som bygger en ny minneskälla får
 *     en tom cache utan att någon behöver komma ihåg att rensa. En global
 *     modulcache hade gjort provordningen till en dold beroendekedja, och den
 *     sortens fel dyker upp först när någon lägger till ett prov någon
 *     annanstans.
 *
 * ══ ⛔ FÄRSKHET ÄR EN ANNAN FRÅGA, OCH DEN ÄR INTE LÖST HÄR ═════════════
 *
 * Kommentaren i `useData.jsx` sade "ingen cache, med avsikt", och den avsikten
 * gällde FÄRSKHET: ett arbetsverktyg ska visa det som gäller nu. Den meningen
 * står kvar, för den handlar om något annat än dubbletter i samma renderpass.
 *
 * Så här ser färskheten ut med cachen på plats:
 *
 *   - `update()` glömmer nyckeln och hämtar på riktigt. Det är vägen tillbaka
 *     till servern för en vy som vill se om.
 *   - En omladdning av sidan ger en ny källa och därmed en tom cache.
 *   - (#699) EN SKRIVNING GLÖMMER DET DEN PÅVERKAR. `createDataSource` lindar
 *     källans skrivningar (`create`, `update`, `remove`, `batch`, `updateIf`,
 *     `createNew`), och när en av dem är klar blir dokumentets svar och varje
 *     listning av samlingen inaktuella (`glomSkrivning`). Se rubrikerna om
 *     händelsen och om skrivklockan nedan.
 *   - En skrivning som INTE går genom en källa, som en callable i appens
 *     functions, ser ingen källa. Den som anropar en sådan anropar
 *     `glomLasningar(samling, id)` efteråt. Ramverket kan inte gissa vad en
 *     callable rör, och en gissning som glömmer för lite är samma fel igen.
 *   - ⛔ EN VY SOM ÄR MONTERAD NÄR SKRIVNINGEN SKER HÄMTAR INTE OM AV SIG SJÄLV.
 *     Glömskan gäller nästa läsning, alltså nästa montering eller `update()`.
 *     Att väcka monterade hookar hade varit en ström genom bakdörren, och en vy
 *     som skriver i en effekt som beror på sin egen data hade skrivit i en
 *     loop. Behövs det är det ett eget beslut, inte en sidoeffekt här.
 *   - Det som INTE finns är en automatisk invalidering när någon annan skrivit.
 *     I bolag-ops synkar banken ett par gånger per dygn, och nästa steg där är
 *     en revisionsflagga som synken bumpar (#256, «lätt D»). Tills den finns är
 *     en vy som stått öppen i timmar lika gammal som när den öppnades.
 *
 * ⛔ INGEN TIDSGRÄNS, MED FLIT. En `maxAlder` på fem minuter hade sett
 * förnuftig ut och varit ett tal taget ur luften: ingen mätning säger fem, och
 * en siffra som ingen kan härleda blir kvar för alltid. Antingen vet man när
 * datan ändrades, och då är revisionsflaggan svaret, eller så vet man det inte,
 * och då är sessionen den ärliga gränsen.
 *
 * ══ ⛔ HÄNDELSEN SOM GAV SKRIVNINGARNAS GLÖMSKA (#699) ════════════════════
 *
 * cllp/lifehub.app#863: CP valde Svea för gruppen i Ekonomi, Inställningar, och
 * Bokföring sa fortfarande "ingen bank vald". Valet var sparat. Bokföring läser
 * gruppens rad genom den här cachen, och inget glömde den när valet sparades,
 * så en vy som öppnats tidigare samma besök visade det gamla läget tills sidan
 * laddades om. Före #699 stod det här att den som skriver ska anropa `update()`,
 * men `update()` hör till EN hook i EN vy, och vyn som sparade var en annan.
 *
 * ══ ⛔ SKRIVKLOCKAN ÄR GEMENSAM FÖR ALLA KÄLLOR, MED FLIT ════════════════
 *
 * Svaren ligger per källa (ovan), men vilka svar som blivit inaktuella avgörs
 * av en klocka för hela processen: varje skrivning får ett nummer, och ett svar
 * vars läsning STARTADE före en skrivning i samma samling är inaktuellt.
 *
 * ⛔ PER KÄLLA HADE MISSAT DEN SKRIVNING SOM FAKTISKT SKER. Hookarna läser genom
 * den källa som står i `OpsDataProvider`, och den är nästan aldrig den som
 * skriver: lifehub läser genom `medAktivGrupp(kalla)` och en routande källa
 * skriver genom källan bakom sig. Glömskan hade hamnat i en låda ingen läser
 * ur. En gemensam klocka gör att det spelar roll VAD som skrivs, aldrig genom
 * vilket av omslagen.
 *
 * ⛔ PRISET ÄR EN EXTRA LÄSNING, ALDRIG ETT GAMMALT SVAR. En skrivning i en annan
 * källa med samma samlingsnamn (ett prov bredvid ett annat) gör svaret
 * inaktuellt i onödan. Det kostar en läsning. Det omvända, en glömska som
 * missar, kostar ett sparat val som inte syns.
 *
 * ⛔ STARTEN RÄKNAS, INTE SLUTET. En läsning som startade före skrivningen och
 * landar efter den bär läget FÖRE skrivningen. Hade landningen räknats skulle
 * glömskan ha ångrats av sig själv.
 */

/**
 * @typedef {object} Entry
 * @property {any} value
 * @property {number} startad Skrivklockan när läsningen startade.
 */

/**
 * @typedef {object} Pending
 * @property {Promise<any>} promise
 * @property {number} startad
 */

/**
 * @typedef {object} Box
 * @property {Map<string, Entry>} values Färdiga svar, för den synkrona titten.
 * @property {Map<string, Pending>} promises Läsningar som är ute just nu.
 */

/** @type {WeakMap<object, Box>} */
const BOXES = new WeakMap();

/** @param {object} source @returns {Box} */
function box(source) {
  let l = BOXES.get(source);
  if (!l) {
    l = { values: new Map(), promises: new Map() };
    BOXES.set(source, l);
  }
  return l;
}

/*
 * ══ Skrivklockan (#699) ═══════════════════════════════════════════════════
 *
 * ⛔ NYCKLARNAS INNEHÅLL STÅR I `META` OCH TOLKAS ALDRIG UR STRÄNGEN. Ett
 * samlingsnamn är en sökväg och ett id är appens, och båda kan bära ett kolon.
 * En nyckel som delas upp på kolon hade gett fel samling för just de namnen.
 */

/** @type {Map<string, { samling: string, id?: string }>} */
const META = new Map();

let klocka = 0;
/** Senaste skrivningen per samling. Gör listningar inaktuella. @type {Map<string, number>} */
const SAMLING_SKRIVEN = new Map();
/** Senaste skrivningen per dokument. @type {Map<string, number>} */
const DOKUMENT_SKRIVET = new Map();
/** Senaste skrivningen i samlingen där id:t inte gick att veta. Gör varje dokument i den inaktuellt. @type {Map<string, number>} */
const OKANT_DOKUMENT_SKRIVET = new Map();

/** @param {string} samling @param {string} id */
const dokumentnyckel = (samling, id) => `${samling}\u0000${id}`;

/**
 * Om ett svar som började läsas vid `startad` har hunnit bli inaktuellt.
 * @param {string} key @param {number} startad
 */
function inaktuell(key, startad) {
  const m = META.get(key);
  if (!m) return false;
  if (m.id === undefined) return (SAMLING_SKRIVEN.get(m.samling) ?? 0) > startad;
  const senast = Math.max(DOKUMENT_SKRIVET.get(dokumentnyckel(m.samling, m.id)) ?? 0, OKANT_DOKUMENT_SKRIVET.get(m.samling) ?? 0);
  return senast > startad;
}

/**
 * Nyckeln för en listning. Frågan ingår, eftersom två urval ur samma samling är
 * två olika svar.
 *
 * ⛔ `JSON.stringify` PÅ FRÅGAN OCH INTE PÅ OBJEKTET SOM SÅDANT. Ett
 * objektliteral i en vy är en ny referens vid varje rendering, så en
 * referensnyckel hade gett en ny cachepost per rendering, alltså en cache som
 * växer och aldrig träffar. Samma jämförelse som hookarna redan gör i sina
 * beroendelistor.
 *
 * @param {string} collectionName
 * @param {unknown} query
 */
export function listKey(collectionName, query) {
  const key = `lista:${collectionName}:${JSON.stringify(query ?? null)}`;
  if (!META.has(key)) META.set(key, { samling: collectionName });
  return key;
}

/**
 * Nyckeln för ett dokument.
 *
 * @param {string} collectionName
 * @param {string} id
 */
export function documentKey(collectionName, id) {
  const key = `las:${collectionName}:${id}`;
  if (!META.has(key)) META.set(key, { samling: collectionName, id });
  return key;
}

/**
 * Det cachade svaret, synkront.
 *
 * ⛔ RETURNERAR `{ has, value }` OCH INTE BARA VÄRDET. `read` svarar `null` för
 * "dokumentet finns inte", och det är ett giltigt svar som ska cachas. Ett
 * returvärde som blandar ihop "inget cachat" med "cachat null" hade gjort att
 * just de dokumenten hämtades om varje gång, alltså precis de som kostar mest
 * att leta efter.
 *
 * ⛔ ETT INAKTUELLT SVAR ÄR INGET SVAR (#699). Det tas bort här, så att vyn som
 * monteras efter en sparning laddar i stället för att visa läget före den.
 *
 * @param {object} source
 * @param {string} key
 * @returns {{ has: boolean, value: any }}
 */
export function cached(source, key) {
  const l = BOXES.get(source);
  const e = l?.values.get(key);
  if (!l || !e) return { has: false, value: undefined };
  if (inaktuell(key, e.startad)) {
    l.values.delete(key);
    return { has: false, value: undefined };
  }
  return { has: true, value: e.value };
}

/**
 * Läser genom cachen: delar en pågående läsning, eller startar en.
 *
 * @template T
 * @param {object} source
 * @param {string} key
 * @param {() => Promise<T>} load Vad som ska göras när svaret inte finns.
 * @returns {Promise<T>}
 */
export function throughCache(source, key, load) {
  const l = box(source);

  const hit = cached(source, key);
  if (hit.has) return Promise.resolve(hit.value);

  /*
   * ⛔ EN PÅGÅENDE LÄSNING SOM STARTADE FÖRE EN SKRIVNING DELAS INTE (#699).
   * Den bär läget före skrivningen, och den som frågar efter sparningen ska
   * inte få det.
   */
  const pending = l.promises.get(key);
  if (pending && !inaktuell(key, pending.startad)) return pending.promise;

  const startad = klocka;
  /** @type {Promise<T>} */
  const promise = load()
    .then((value) => {
      // ⛔ Bara den läsning som fortfarande gäller sparar sitt svar. `forget` och
      // en nyare läsning byter ut löftet, och ett svar från en ersatt läsning
      // hade skrivit över det nyare.
      if (l.promises.get(key)?.promise === promise) {
        l.promises.delete(key);
        if (!inaktuell(key, startad)) l.values.set(key, { value, startad });
      }
      return value;
    })
    .catch((error) => {
      // ⛔ Felet lämnar inget spår i cachen. Se filens huvud: ett cachat fel
      // gör en tillfällig störning permanent för resten av sessionen.
      if (l.promises.get(key)?.promise === promise) l.promises.delete(key);
      throw error;
    });

  l.promises.set(key, { promise, startad });
  return promise;
}

/**
 * Glömmer en nyckel, så nästa läsning går till källan.
 *
 * ⛔ GLÖMMER BÅDE SVARET OCH DEN PÅGÅENDE LÄSNINGEN. Lämnades löftet kvar skulle
 * ett `update()` mitt under en hämtning få tillbaka exakt det svar man bad om
 * att slippa, och knappen hade sett ut att fungera medan ingenting hände.
 *
 * @param {object} source
 * @param {string} key
 */
export function forget(source, key) {
  const l = BOXES.get(source);
  if (!l) return;
  l.values.delete(key);
  l.promises.delete(key);
}

/**
 * En skrivning i `samling` är klar: varje listning av samlingen, och dokumentet
 * med `id`, blir inaktuella i alla källor (#699). Anropas av `createDataSource`
 * efter varje skrivning.
 *
 * ⛔ VARJE LISTNING, INTE BARA DEN UTAN FRÅGA. En ny rad kan höra till vilket
 * urval som helst, och en ändrad rad kan ha flyttat in i eller ut ur ett. Att
 * räkna ut vilka frågor som träffas hade krävt att cachen förstod frågespråket
 * för varje källa, och en uträkning som missar ett fall är samma fel som #699.
 *
 * ⛔ DOKUMENTET OCKSÅ NÄR LÄSNINGEN SVARADE `null`. "Finns inte" cachas (se
 * `cached`), och en `create` med det id:t måste glömma det svaret, annars
 * fortsätter vyn säga att posten saknas.
 *
 * ⛔ UTAN ID BLIR VARJE DOKUMENT I SAMLINGEN INAKTUELLT. En skrivning vars id inte
 * gick att veta (en `create` som kastade innan den svarade) kan ha rört vilket
 * som helst av dem.
 *
 * @param {string} samling
 * @param {string} [id]
 */
export function glomSkrivning(samling, id) {
  klocka += 1;
  SAMLING_SKRIVEN.set(samling, klocka);
  if (typeof id === "string" && id) DOKUMENT_SKRIVET.set(dokumentnyckel(samling, id), klocka);
  else OKANT_DOKUMENT_SKRIVET.set(samling, klocka);
}

/**
 * Den publika vägen att glömma cachade läsningar efter en skrivning som inte
 * gick genom en källa, till exempel en callable i appens functions (#699).
 *
 * `glomLasningar("groups", groupId)` efter att anropet svarat: nästa
 * `useDocument("groups", groupId)` och nästa `useCollection("groups", ...)` går
 * till källan. Utan id blir varje dokument i samlingen inaktuellt.
 *
 * ⛔ INGEN KÄLLA I ANROPET. Hookarna läser genom ett omslag och skrivningen går
 * genom ett annat, och en glömska som måste träffa rätt omslag hade missat (se
 * filens huvud om skrivklockan).
 *
 * @param {string} samling
 * @param {string} [id]
 */
export function glomLasningar(samling, id) {
  if (typeof samling !== "string" || !samling) {
    throw new Error("glomLasningar: samlingens namn krävs, samma som vyn läser. Utan det glöms ingenting och vyn visar det som gällde före sparningen.");
  }
  if (id !== undefined && (typeof id !== "string" || !id)) {
    throw new Error("glomLasningar: id är dokumentets id eller utelämnas. Ett tomt id hade glömt fel sak i tysthet.");
  }
  glomSkrivning(samling, id);
}

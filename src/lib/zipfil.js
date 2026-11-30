/**
 * Innehållet i ett zip-arkiv: namnen, storlekarna och om arkivet är lösenordsskyddat (cllp/lifehub.app#884 punkt 7).
 *
 * ══ ⛔ VARFÖR ═══════════════════════════════════════════════════════════════════════════════════════════════════
 *
 * CP 2026-11-18, "Kör alla i ett svep", med punkten "Arkiv (`.zip`): innehållslista, och uppackning till en mapp på begäran. Skydd mot zip-bomber och
 * sökvägar utanför mappen." Sedan 0.234.0 tas ett arkiv emot och visas som en fil med namn, storlek och Ladda ned. Den som får det vet alltså inte vad
 * som finns i det förrän det är nedladdat och uppackat.
 *
 * ══ ⛔ `tolkaZip` LÄSER BARA FÖRTECKNINGEN, INGENTING PACKAS UPP ══════════════════════════════════════════════════
 *
 * Läsaren läser arkivets innehållsförteckning (den centrala katalogen, i slutet av filen) och ingenting annat. Inget innehåll packas upp, och därför
 * kan en zip-bomb inte göra skada här: förteckningen är lika stor oavsett hur mycket innehållet växer uppackat. Inget skrivs heller, så ett namn med
 * `../` eller ett absolut namn kan inte hamna utanför en mapp. Namnet är bara text som visas. ⛔ UPPACKNINGEN TILL EN MAPP ÄR ETT EGET STEG: den
 * skriver data och ska ha sina egna skydd (tak för uppackad storlek och för antalet filer, och namnen prövade mot mappen).
 *
 * ⛔ EN ENSKILD POST GÅR ATT LÄSA, MED ETT TAK (0.277.0, cllp/lifehub.app#884, Office). `lasZippost` packar upp en post i minnet, aldrig till en mapp, och slutar vid
 * taket den får: en post som säger sig vara liten men växer uppackad (en zip-bomb) läses bara fram till taket och sägs avkortad. Inget skrivs, och namnet används
 * bara för att hitta posten. Det är vad ett Office-dokument behöver: det är ett zip-arkiv med XML-delar, och förhandsvisningen läser några av dem.
 *
 * ⛔ REN LOGIK UTAN BEROENDEN, som `lib/sie.js` och `lib/mejlfil.js`, så att samma läsning går att använda i API:t (`ops-framework/node`). Uppackningen använder
 * `DecompressionStream("deflate-raw")`, som finns i webbläsaren och i Node 18 och senare.
 *
 * ══ HUR ═════════════════════════════════════════════════════════════════════════════════════════════════════════
 *
 * Slutet på den centrala katalogen (EOCD, `PK\x05\x06`) letas fram bakifrån, inom kommentarens största längd. Den pekar ut katalogen, och varje post i
 * den (`PK\x01\x02`) bär namnet, storlekarna och flaggorna. ZIP64 läses när fälten säger 0xFFFF eller 0xFFFFFFFF. Namnet är UTF-8 när flaggan säger
 * det (bit 11), och annars UTF-8 om det går, latin1 om inte. ⛔ VARJE LÄSNING PRÖVAS MOT FILENS LÄNGD: ett trasigt eller fientligt arkiv ger ett nej,
 * aldrig ett undantag och aldrig en läsning utanför byten.
 */

/** Fler poster än så läses inte. Resten räknas som avkortat. */
export const ZIP_POSTER_MAX = 10_000;

const EOCD = 0x06054b50;
const EOCD64 = 0x06064b50;
const EOCD64_PEKARE = 0x07064b50;
const KATALOGPOST = 0x02014b50;
const EOCD_MIN = 22;
const KOMMENTAR_MAX = 0xffff;

/**
 * Systemfilerna som macOS lägger i ett arkiv. De döljs i listan och räknas för sig, eftersom de inte är något någon packat ned.
 * @param {string} namn
 */
export const arSystemfil = (namn) => namn.startsWith("__MACOSX/") || /(^|\/)\.DS_Store$/.test(namn) || /(^|\/)\._[^/]*$/.test(namn);

/**
 * @typedef {{ namn: string, byte: number | null, packad: number | null, katalog: boolean, krypterad: boolean, metod: number, lokal: number }} Zippost
 * @typedef {{ poster: Zippost[], antal: number, avkortat: boolean, krypterat: boolean, uppackat: number | null, packat: number }} Zipinnehall
 */

/** @param {Uint8Array} b @param {boolean} utf8Flagga */
const namnUr = (b, utf8Flagga) => {
  if (utf8Flagga) return new TextDecoder("utf-8").decode(b);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(b);
  } catch {
    let s = "";
    for (const x of b) s += String.fromCharCode(x);
    return s;
  }
};

/**
 * Arkivets innehållsförteckning, eller ett nej med skälet.
 * @param {Uint8Array} bytes
 * @returns {{ ok: true, zip: Zipinnehall } | { ok: false, skal: "inte-zip" | "trasig" }}
 */
export function tolkaZip(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < EOCD_MIN) return { ok: false, skal: "inte-zip" };
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const n = bytes.length;
  const u16 = (/** @type {number} */ i) => (i >= 0 && i + 2 <= n ? v.getUint16(i, true) : -1);
  const u32 = (/** @type {number} */ i) => (i >= 0 && i + 4 <= n ? v.getUint32(i, true) : -1);
  const u64 = (/** @type {number} */ i) => {
    if (i < 0 || i + 8 > n) return -1;
    const x = v.getBigUint64(i, true);
    return x > BigInt(Number.MAX_SAFE_INTEGER) ? -1 : Number(x);
  };

  let eocd = -1;
  for (let i = n - EOCD_MIN; i >= Math.max(0, n - EOCD_MIN - KOMMENTAR_MAX); i -= 1) {
    if (u32(i) === EOCD && i + EOCD_MIN + u16(i + 20) === n) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return { ok: false, skal: "inte-zip" };

  let antal = u16(eocd + 10);
  let storlek = u32(eocd + 12);
  let start = u32(eocd + 16);
  if (antal === 0xffff || storlek === 0xffffffff || start === 0xffffffff) {
    if (u32(eocd - 20) !== EOCD64_PEKARE) return { ok: false, skal: "trasig" };
    const e64 = u64(eocd - 12);
    if (e64 < 0 || u32(e64) !== EOCD64) return { ok: false, skal: "trasig" };
    antal = u64(e64 + 32);
    storlek = u64(e64 + 40);
    start = u64(e64 + 48);
  }
  if (antal < 0 || storlek < 0 || start < 0 || start + storlek > n) return { ok: false, skal: "trasig" };

  /** @type {Zippost[]} */
  const poster = [];
  let i = start;
  let krypterat = false;
  let uppackat = /** @type {number | null} */ (0);
  let packat = 0;
  const lasas = Math.min(antal, ZIP_POSTER_MAX);
  for (let k = 0; k < lasas; k += 1) {
    if (u32(i) !== KATALOGPOST) return { ok: false, skal: "trasig" };
    const flaggor = u16(i + 8);
    const metod = u16(i + 10);
    let lokal = u32(i + 42);
    let packad = u32(i + 20);
    let byte = u32(i + 24);
    const namnLangd = u16(i + 28);
    const extraLangd = u16(i + 30);
    const kommentarLangd = u16(i + 32);
    const slut = i + 46 + namnLangd + extraLangd + kommentarLangd;
    if (namnLangd < 0 || extraLangd < 0 || kommentarLangd < 0 || slut > start + storlek) return { ok: false, skal: "trasig" };
    const namn = namnUr(bytes.subarray(i + 46, i + 46 + namnLangd), (flaggor & 0x800) !== 0);
    // ZIP64: storlekarna står i extrafältet 0x0001, uppackad först, i den ordning de stod som 0xFFFFFFFF.
    if (byte === 0xffffffff || packad === 0xffffffff || lokal === 0xffffffff) {
      let e = i + 46 + namnLangd;
      const eSlut = e + extraLangd;
      let hittad = false;
      while (e + 4 <= eSlut) {
        const id = u16(e);
        const len = u16(e + 2);
        if (id === 0x0001) {
          let p = e + 4;
          if (byte === 0xffffffff) {
            byte = u64(p);
            p += 8;
          }
          if (packad === 0xffffffff) {
            packad = u64(p);
            p += 8;
          }
          if (lokal === 0xffffffff) lokal = u64(p);
          hittad = true;
          break;
        }
        e += 4 + len;
      }
      if (!hittad) {
        byte = -1;
        packad = -1;
        lokal = -1;
      }
    }
    const krypterad = (flaggor & 0x1) !== 0;
    if (krypterad) krypterat = true;
    const post = { namn, byte: byte < 0 ? null : byte, packad: packad < 0 ? null : packad, katalog: namn.endsWith("/"), krypterad, metod, lokal };
    if (post.byte === null) uppackat = null;
    else if (uppackat !== null) uppackat += post.byte;
    packat += post.packad ?? 0;
    poster.push(post);
    i = slut;
  }
  return { ok: true, zip: { poster, antal, avkortat: antal > lasas, krypterat, uppackat, packat } };
}

/**
 * Raderna som visas: filerna, utan mappar och utan macOS systemfiler, och hur många systemfiler som doldes och i hur många mappar filerna ligger.
 * @param {Zipinnehall} zip
 */
export function zipRader(zip) {
  const filer = zip.poster.filter((p) => !p.katalog && !arSystemfil(p.namn));
  const systemfiler = zip.poster.filter((p) => !p.katalog && arSystemfil(p.namn)).length;
  const mappar = new Set(filer.map((p) => p.namn.split("/").slice(0, -1).join("/")).filter(Boolean)).size;
  return { filer, systemfiler, mappar };
}

const LOKALPOST = 0x04034b50;

/**
 * En posts innehåll, uppackat i minnet och högst `maxByte` byte (0.277.0, cllp/lifehub.app#884). Lagrad (metod 0) och deflate (metod 8) läses. ⛔ TAKET HÅLLS
 * MEDAN DET PACKAS UPP, inte efter: uppackningen avbryts när taket nås, och posten sägs då `avkortad`. Det är skyddet mot en post som är liten packad men enorm
 * uppackad. En krypterad post, en annan metod eller ett lokalt huvud som inte stämmer ger ett nej, och trasig deflate-data ett nej med `trasig`.
 *
 * @param {Uint8Array} bytes Hela arkivet, samma som till `tolkaZip`.
 * @param {Zippost} post
 * @param {number} maxByte
 * @returns {Promise<{ ok: true, data: Uint8Array, avkortad: boolean } | { ok: false, skal: "krypterad" | "metod" | "trasig" }>}
 */
export async function lasZippost(bytes, post, maxByte) {
  if (post.krypterad) return { ok: false, skal: "krypterad" };
  if (post.metod !== 0 && post.metod !== 8) return { ok: false, skal: "metod" };
  const n = bytes.length;
  const i = post.lokal;
  if (post.packad === null || i < 0 || i + 30 > n) return { ok: false, skal: "trasig" };
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (v.getUint32(i, true) !== LOKALPOST) return { ok: false, skal: "trasig" };
  const start = i + 30 + v.getUint16(i + 26, true) + v.getUint16(i + 28, true);
  if (start + post.packad > n) return { ok: false, skal: "trasig" };
  const packad = bytes.subarray(start, start + post.packad);
  const tak = Math.max(0, Math.floor(maxByte));
  if (post.metod === 0) return { ok: true, data: packad.slice(0, tak), avkortad: packad.length > tak };
  try {
    return { ok: true, ...(await inflera(packad, tak)) };
  } catch {
    return { ok: false, skal: "trasig" };
  }
}

/**
 * Deflate-data uppackad, högst `tak` byte.
 * @param {Uint8Array} packad
 * @param {number} tak
 */
async function inflera(packad, tak) {
  const ds = new DecompressionStream("deflate-raw");
  const skriv = ds.writable.getWriter();
  // Skrivningen väntas inte in: läsningen nedan driver den, och ett fel i datan kommer fram där. Löftena fångas så att ett avbrott vid taket inte blir ett ohanterat fel. Kopian (`slice`) är för att strömmen tar en vy i en vanlig ArrayBuffer, och arkivets byte kan vara en vy i delat minne.
  skriv.write(packad.slice()).catch(() => {});
  skriv.close().catch(() => {});
  const las = ds.readable.getReader();
  /** @type {Uint8Array[]} */
  const delar = [];
  let langd = 0;
  let avkortad = false;
  for (;;) {
    const { done, value } = await las.read();
    if (done) break;
    if (langd + value.length > tak) {
      delar.push(value.subarray(0, tak - langd));
      langd = tak;
      avkortad = true;
      await las.cancel().catch(() => {});
      break;
    }
    delar.push(value);
    langd += value.length;
  }
  const data = new Uint8Array(langd);
  let p = 0;
  for (const d of delar) {
    data.set(d, p);
    p += d.length;
  }
  return { data, avkortad };
}

/**
 * En liten XML-läsare för Office-dokumentens delar (0.277.0, cllp/lifehub.app#884).
 *
 * ══ ⛔ VARFÖR EN EGEN ═══════════════════════════════════════════════════════════════════════════════════════════
 *
 * `DOMParser` finns i webbläsaren och i jsdom men inte i Node, och tolkningen av Excel, Word och PowerPoint ska gå att köra i appens API
 * (`ops-framework/node`), som SIE. Ett XML-paket hade varit ett beroende för något som bara behöver element, attribut och text.
 *
 * ══ ⛔ VAD DEN INTE GÖR ═════════════════════════════════════════════════════════════════════════════════════════
 *
 * - **Ingen DTD.** En fil med `<!DOCTYPE` ger ett nej. Office-delar har aldrig en, och en DTD är vägen till egna entiteter som växer (billion laughs) och
 *   till externa entiteter som läser filer. Bara de fem fördefinierade entiteterna och teckenreferenser avkodas, och en okänd entitet står kvar som text.
 * - **Inget djup över `XML_DJUP_MAX`.** Ett fientligt dokument med hundratusen nästlade element hade annars sprängt stacken i den som går igenom trädet.
 * - **Ingen HTML.** Trädet är data. Den som ritar det ritar text.
 *
 * ⛔ ETT AVKORTAT DOKUMENT LÄSES SÅ LÅNGT DET RÄCKER. En del som packats upp till sitt tak slutar mitt i ett element. Läsaren stänger då de öppna elementen och
 * säger `avbruten`, så att det som hann läsas visas och avkortningen sägs (regel 5).
 *
 * Namnrymder löses: elementets och attributets `ns` är namnrymdens adress, och `namn` det lokala namnet utan prefix. Prefixen i Office är
 * konventioner och inte garantier, så den som frågar frågar efter det lokala namnet och vid behov namnrymden.
 */

/** Djupare än så läses inte, och dokumentet ger ett nej. */
export const XML_DJUP_MAX = 256;

/**
 * @typedef {{ namn: string, ns: string, varde: string }} Xmlattr
 * @typedef {{ namn: string, ns: string, attr: Xmlattr[], barn: Array<Xmlnod | string> }} Xmlnod
 */

const ENTITETER = /** @type {Record<string, string>} */ ({ lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" });

/**
 * Text med entiteter och teckenreferenser avkodade.
 * @param {string} s
 */
export function avkodaXmltext(s) {
  if (!s.includes("&")) return s;
  return s.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (hel, e) => {
    if (e[0] === "#") {
      const kod = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(kod) && kod > 0 && kod <= 0x10ffff ? String.fromCodePoint(kod) : hel;
    }
    return ENTITETER[e] ?? hel;
  });
}

/** @param {string} qnamn */
const delaNamn = (qnamn) => {
  const k = qnamn.indexOf(":");
  return k < 0 ? { prefix: "", lokal: qnamn } : { prefix: qnamn.slice(0, k), lokal: qnamn.slice(k + 1) };
};

const ATTR = /([^\s=/>]+)\s*=\s*("([^"]*)"|'([^']*)')/g;

/**
 * Ett XML-dokument som träd, eller ett nej.
 * @param {string} text
 * @returns {{ ok: true, rot: Xmlnod, avbruten: boolean } | { ok: false }}
 */
export function lasXml(text) {
  /** @type {Xmlnod} */
  const dokument = { namn: "", ns: "", attr: [], barn: [] };
  /** @type {Array<{ nod: Xmlnod, qnamn: string, ns: Map<string, string> }>} */
  const stack = [{ nod: dokument, qnamn: "", ns: new Map([["xml", "http://www.w3.org/XML/1998/namespace"]]) }];
  const n = text.length;
  let i = 0;
  let avbruten = false;
  while (i < n) {
    const lt = text.indexOf("<", i);
    const topp = stack[stack.length - 1];
    if (lt < 0) {
      if (stack.length > 1 && /\S/.test(text.slice(i))) topp.nod.barn.push(avkodaXmltext(text.slice(i)));
      break;
    }
    if (lt > i && stack.length > 1) topp.nod.barn.push(avkodaXmltext(text.slice(i, lt)));
    if (text.startsWith("<!--", lt)) {
      const slut = text.indexOf("-->", lt + 4);
      if (slut < 0) {
        avbruten = true;
        break;
      }
      i = slut + 3;
      continue;
    }
    if (text.startsWith("<![CDATA[", lt)) {
      const slut = text.indexOf("]]>", lt + 9);
      if (slut < 0) {
        avbruten = true;
        break;
      }
      if (stack.length > 1) topp.nod.barn.push(text.slice(lt + 9, slut));
      i = slut + 3;
      continue;
    }
    if (text.startsWith("<!", lt)) return { ok: false };
    if (text.startsWith("<?", lt)) {
      const slut = text.indexOf("?>", lt + 2);
      if (slut < 0) {
        avbruten = true;
        break;
      }
      i = slut + 2;
      continue;
    }
    const gt = slutPaTagg(text, lt + 1);
    if (gt < 0) {
      avbruten = true;
      break;
    }
    i = gt + 1;
    if (text[lt + 1] === "/") {
      const qnamn = text.slice(lt + 2, gt).trim();
      if (stack.length <= 1 || topp.qnamn !== qnamn) return { ok: false };
      stack.pop();
      continue;
    }
    const tomt = text[gt - 1] === "/";
    const inne = text.slice(lt + 1, tomt ? gt - 1 : gt);
    const m = /^[^\s/>]+/.exec(inne);
    if (!m) return { ok: false };
    const qnamn = m[0];
    /** @type {Array<{ q: string, v: string }>} */
    const raa = [];
    const ns = new Map(topp.ns);
    ATTR.lastIndex = qnamn.length;
    for (let a = ATTR.exec(inne); a; a = ATTR.exec(inne)) {
      const q = a[1];
      const v = avkodaXmltext(a[3] ?? a[4] ?? "");
      if (q === "xmlns") ns.set("", v);
      else if (q.startsWith("xmlns:")) ns.set(q.slice(6), v);
      else raa.push({ q, v });
    }
    const { prefix, lokal } = delaNamn(qnamn);
    /** @type {Xmlnod} */
    const nod = {
      namn: lokal,
      ns: ns.get(prefix) ?? "",
      attr: raa.map(({ q, v }) => {
        const d = delaNamn(q);
        return { namn: d.lokal, ns: d.prefix ? ns.get(d.prefix) ?? "" : "", varde: v };
      }),
      barn: [],
    };
    topp.nod.barn.push(nod);
    if (!tomt) {
      if (stack.length > XML_DJUP_MAX) return { ok: false };
      stack.push({ nod, qnamn, ns });
    }
  }
  if (stack.length > 1) avbruten = true;
  const rot = dokument.barn.find((b) => typeof b !== "string");
  if (!rot || typeof rot === "string") return { ok: false };
  return { ok: true, rot, avbruten };
}

/**
 * Var taggen som börjar vid `i` slutar (`>`), med citattecken i attributen överhoppade. -1 när filen tar slut först.
 * @param {string} text
 * @param {number} i
 */
function slutPaTagg(text, i) {
  let citat = "";
  for (let k = i; k < text.length; k += 1) {
    const c = text[k];
    if (citat) {
      if (c === citat) citat = "";
    } else if (c === '"' || c === "'") citat = c;
    else if (c === ">") return k;
  }
  return -1;
}

/**
 * Ett attributs värde, eller `null`. `ns` utelämnad: vilken namnrymd som helst. `""`: utan namnrymd. Annars ett prov på namnrymdens adress.
 * @param {Xmlnod | null | undefined} nod
 * @param {string} namn
 * @param {string | ((ns: string) => boolean)} [ns]
 */
export function xmlAttr(nod, namn, ns) {
  if (!nod) return null;
  for (const a of nod.attr) {
    if (a.namn !== namn) continue;
    if (ns === undefined || (typeof ns === "function" ? ns(a.ns) : a.ns === ns)) return a.varde;
  }
  return null;
}

/**
 * Barnelementen med ett lokalt namn, eller alla när namnet utelämnas.
 * @param {Xmlnod | null | undefined} nod
 * @param {string} [namn]
 * @returns {Xmlnod[]}
 */
export function xmlBarn(nod, namn) {
  if (!nod) return [];
  /** @type {Xmlnod[]} */
  const ut = [];
  for (const b of nod.barn) if (typeof b !== "string" && (namn === undefined || b.namn === namn)) ut.push(b);
  return ut;
}

/**
 * Det första barnelementet med namnet, eller `null`. Flera namn: en väg nedåt.
 * @param {Xmlnod | null | undefined} nod
 * @param {...string} namn
 * @returns {Xmlnod | null}
 */
export function xmlForsta(nod, ...namn) {
  let nu = nod ?? null;
  for (const n of namn) {
    if (!nu) return null;
    nu = /** @type {Xmlnod | undefined} */ (nu.barn.find((b) => typeof b !== "string" && b.namn === n)) ?? null;
  }
  return nu;
}

/**
 * Alla element med namnet under noden, i dokumentordning. Delträd med ett namn i `hoppaOver` gås inte in i.
 * @param {Xmlnod | null | undefined} nod
 * @param {string} namn
 * @param {ReadonlySet<string>} [hoppaOver]
 * @returns {Xmlnod[]}
 */
export function xmlAlla(nod, namn, hoppaOver) {
  if (!nod) return [];
  /** @type {Xmlnod[]} */
  const ut = [];
  /** @type {Array<Xmlnod | string>} */
  const kvar = [...nod.barn].reverse();
  while (kvar.length > 0) {
    const b = /** @type {Xmlnod | string} */ (kvar.pop());
    if (typeof b === "string") continue;
    if (b.namn === namn) ut.push(b);
    if (hoppaOver?.has(b.namn)) continue;
    for (let k = b.barn.length - 1; k >= 0; k -= 1) kvar.push(b.barn[k]);
  }
  return ut;
}

/**
 * All text direkt i noden och under den, i ordning.
 * @param {Xmlnod | null | undefined} nod
 */
export function xmlText(nod) {
  if (!nod) return "";
  let ut = "";
  /** @type {Array<Xmlnod | string>} */
  const kvar = [...nod.barn].reverse();
  while (kvar.length > 0) {
    const b = /** @type {Xmlnod | string} */ (kvar.pop());
    if (typeof b === "string") ut += b;
    else for (let k = b.barn.length - 1; k >= 0; k -= 1) kvar.push(b.barn[k]);
  }
  return ut;
}

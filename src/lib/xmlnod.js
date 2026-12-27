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
 *
 * (0.278.0, e-fakturor och annan XML i Biblioteket) Samma läsare används för UBL-fakturor (`efaktura.js`) och för att visa annan XML med indrag
 * (`formateraXml`). För det senare bär varje element och attribut också namnet som det står i filen (`q`, med prefix), och elementet sina
 * namnrymdsdeklarationer (`xmlns`). Ett nej säger varför (`orsak`): `dtd`, `djup` eller `trasig`. Byten blir text i `avkodaXml`.
 * Kommentarer och processinstruktioner läses inte in i trädet, och CDATA blir vanlig text, så `formateraXml` visar dem inte som sådana.
 */

/** Djupare än så läses inte, och dokumentet ger ett nej. */
export const XML_DJUP_MAX = 256;

/**
 * @typedef {{ namn: string, ns: string, q: string, varde: string }} Xmlattr
 * @typedef {{ namn: string, ns: string, q: string, attr: Xmlattr[], xmlns: Array<{ q: string, varde: string }>, barn: Array<Xmlnod | string> }} Xmlnod
 * @typedef {{ ok: true, rot: Xmlnod, avbruten: boolean } | { ok: false, orsak: "dtd" | "djup" | "trasig" }} XmlLasning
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

/*
 * ⛔ ETT ATTRIBUT LÄSES I TVÅ STEG: namnet, och sedan `=` och värdet precis efter det. Ett enda uttryck med båda provades från varje tecken i ett
 * långt namn utan `=`, och tiden växte med kvadraten på längden (cllp/lifehub.app#884). Misslyckas steg två vid namnets början, misslyckas det
 * också längre in i samma namn, så nästa försök börjar efter det.
 */
const ATTRNAMN = /[^\s=/>]+/g;
const ATTRVARDE = /\s*=\s*(?:"([^"]*)"|'([^']*)')/y;

/**
 * Ett XML-dokument som träd, eller ett nej.
 * @param {string} text
 * @returns {XmlLasning}
 */
export function lasXml(text) {
  /** @type {Xmlnod} */
  const dokument = { namn: "", ns: "", q: "", attr: [], xmlns: [], barn: [] };
  // ⛔ NAMNRYMDERNA ÄRVS GENOM PROTOTYPKEDJAN, inte genom en kopia per element: tusentals deklarationer i roten gånger tusentals element var
  // kvadratiskt (cllp/lifehub.app#884). Utan prototyp i botten, så att inget prefix krockar med ett ärvt namn som `constructor`.
  /** @type {Record<string, string>} */
  const grundNs = Object.assign(Object.create(null), { xml: "http://www.w3.org/XML/1998/namespace" });
  /** @type {Array<{ nod: Xmlnod, qnamn: string, ns: Record<string, string> }>} */
  const stack = [{ nod: dokument, qnamn: "", ns: grundNs }];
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
    if (text.startsWith("<!DOCTYPE", lt)) return { ok: false, orsak: "dtd" };
    if (text.startsWith("<!", lt)) return { ok: false, orsak: "trasig" };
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
      if (stack.length <= 1 || topp.qnamn !== qnamn) return { ok: false, orsak: "trasig" };
      stack.pop();
      continue;
    }
    const tomt = text[gt - 1] === "/";
    const inne = text.slice(lt + 1, tomt ? gt - 1 : gt);
    const m = /^[^\s/>]+/.exec(inne);
    if (!m) return { ok: false, orsak: "trasig" };
    const qnamn = m[0];
    /** @type {Array<{ q: string, v: string }>} */
    const raa = [];
    /** @type {Array<{ q: string, varde: string }>} */
    const xmlns = [];
    let ns = topp.ns;
    ATTRNAMN.lastIndex = qnamn.length;
    for (let a = ATTRNAMN.exec(inne); a; a = ATTRNAMN.exec(inne)) {
      ATTRVARDE.lastIndex = ATTRNAMN.lastIndex;
      const w = ATTRVARDE.exec(inne);
      if (!w) continue;
      ATTRNAMN.lastIndex = ATTRVARDE.lastIndex;
      const q = a[0];
      const v = avkodaXmltext(w[1] ?? w[2] ?? "");
      if (q === "xmlns" || q.startsWith("xmlns:")) {
        if (ns === topp.ns) ns = Object.create(topp.ns);
        ns[q === "xmlns" ? "" : q.slice(6)] = v;
        xmlns.push({ q, varde: v });
      } else raa.push({ q, v });
    }
    const { prefix, lokal } = delaNamn(qnamn);
    /** @type {Xmlnod} */
    const nod = {
      namn: lokal,
      ns: ns[prefix] ?? "",
      q: qnamn,
      attr: raa.map(({ q, v }) => {
        const d = delaNamn(q);
        return { namn: d.lokal, ns: d.prefix ? ns[d.prefix] ?? "" : "", q, varde: v };
      }),
      xmlns,
      barn: [],
    };
    topp.nod.barn.push(nod);
    if (!tomt) {
      if (stack.length > XML_DJUP_MAX) return { ok: false, orsak: "djup" };
      stack.push({ nod, qnamn, ns });
    }
  }
  if (stack.length > 1) avbruten = true;
  const rot = dokument.barn.find((b) => typeof b !== "string");
  if (!rot || typeof rot === "string") return { ok: false, orsak: "trasig" };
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
 * Barnelementen med ett lokalt namn, eller alla när namnet utelämnas. `ns` (0.278.0) som i `xmlAttr`: utelämnad betyder vilken namnrymd som helst,
 * annars namnrymdens adress. UBL-fakturan frågar med namnrymd, eftersom ett `ID` i fel namnrymd inte är fakturans nummer.
 * @param {Xmlnod | null | undefined} nod
 * @param {string} [namn]
 * @param {string} [ns]
 * @returns {Xmlnod[]}
 */
export function xmlBarn(nod, namn, ns) {
  if (!nod) return [];
  /** @type {Xmlnod[]} */
  const ut = [];
  for (const b of nod.barn) if (typeof b !== "string" && (namn === undefined || b.namn === namn) && (ns === undefined || b.ns === ns)) ut.push(b);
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

/**
 * En XML-fils byte som text (0.278.0). UTF-16 när filen börjar med en sådan BOM, annars UTF-8, och när byten inte är giltig UTF-8 kodningen deklarationen
 * säger (`encoding="ISO-8859-1"`), med Windows-1252 som reserv. En BOM tas bort. Ett hem för avkodningen: Office-delarna och XML-filen i Biblioteket läser här.
 * @param {Uint8Array} bytes
 * @returns {string}
 */
export function avkodaXml(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    // Inte giltig UTF-8: deklarationen nedan avgör.
  }
  let borjan = "";
  for (const b of bytes.subarray(0, 200)) borjan += String.fromCharCode(b);
  const deklarerad = /encoding\s*=\s*["']([A-Za-z0-9._-]+)["']/.exec(borjan)?.[1];
  if (deklarerad) {
    try {
      return new TextDecoder(deklarerad).decode(bytes);
    } catch {
      // En kodning TextDecoder inte känner: reserven nedan.
    }
  }
  return new TextDecoder("windows-1252").decode(bytes);
}

/** Så många rader som `formateraXml` ger. Resten står i filen, och svaret säger att det är avkortat. */
export const XML_RADER = 5000;

/** Så många tecken en rad från `formateraXml` får ha. En längre rad kapas, och svaret säger att det är avkortat. */
export const XML_TECKEN_RAD = 2000;

/** @param {string} s */
const skyddaText = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** @param {string} s */
const skyddaAttribut = (s) => skyddaText(s).replace(/"/g, "&quot;");

/**
 * Trädet som rader med indrag, två blanksteg per nivå, för att läsas som text (0.278.0). Ett element med bara text står på en rad, tom text mellan element
 * hoppas över, och text slås ihop till en rad. Namnen står som i filen, med prefix och namnrymdsdeklarationer. Högst `maxRader` rader och `XML_TECKEN_RAD`
 * tecken per rad; `avkortad` säger om något fick stå utanför. RADERNA ÄR TEXT: den som visar dem ritar text, och `<` och `&` i filens text står skyddade.
 * Kommentarer och processinstruktioner finns inte i trädet (`lasXml`) och syns alltså inte här.
 *
 * @param {Xmlnod} rot
 * @param {{ maxRader?: number }} [val]
 * @returns {{ rader: string[], avkortad: boolean }}
 */
export function formateraXml(rot, val = {}) {
  const maxRader = val.maxRader ?? XML_RADER;
  /** @type {string[]} */
  const rader = [];
  let avkortad = false;
  /** @param {number} djup @param {string} rad */
  const lagg = (djup, rad) => {
    if (rader.length >= maxRader) {
      avkortad = true;
      return;
    }
    let r = "  ".repeat(djup) + rad;
    if (r.length > XML_TECKEN_RAD) {
      r = `${r.slice(0, XML_TECKEN_RAD)}…`;
      avkortad = true;
    }
    rader.push(r);
  };
  /** @param {Xmlnod} e */
  const oppna = (e) => `<${e.q}${[...e.xmlns, ...e.attr].map((a) => ` ${a.q}="${skyddaAttribut(a.varde)}"`).join("")}`;
  /** @param {string} t */
  const text = (t) => skyddaText(t.replace(/\s+/g, " ").trim());
  // UTAN REKURSION, som `xmlAlla`. Djupet är redan begränsat av `XML_DJUP_MAX`, men stacken bär noden och om dess sluttagg ska skrivas.
  /** @type {Array<{ nod: Xmlnod | string, djup: number, slut?: boolean }>} */
  const stack = [{ nod: rot, djup: 0 }];
  while (stack.length && !avkortad) {
    const { nod, djup, slut } = /** @type {{ nod: Xmlnod | string, djup: number, slut?: boolean }} */ (stack.pop());
    if (typeof nod === "string") {
      lagg(djup, text(nod));
      continue;
    }
    if (slut) {
      lagg(djup, `</${nod.q}>`);
      continue;
    }
    const barn = nod.barn.filter((b) => typeof b !== "string" || /\S/.test(b));
    if (barn.length === 0) lagg(djup, `${oppna(nod)}/>`);
    else if (barn.every((b) => typeof b === "string")) lagg(djup, `${oppna(nod)}>${text(barn.join(""))}</${nod.q}>`);
    else {
      lagg(djup, `${oppna(nod)}>`);
      stack.push({ nod, djup, slut: true });
      for (let i = barn.length - 1; i >= 0; i -= 1) stack.push({ nod: barn[i], djup: djup + 1 });
    }
  }
  if (stack.length) avkortad = true;
  return { rader, avkortad };
}

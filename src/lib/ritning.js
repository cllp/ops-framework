/**
 * En ritning i Biblioteket: en spec i skissramverkets form, sparad som en JSON-fil med ändelsen `.skiss.json` (cllp/lifehub.app#989, steg 2).
 *
 * ══ VARFÖR EN FIL OCH INGEN NY POSTTYP ════════════════════════════════════════════════════════════════════════════
 *
 * Beslutet i #989 är att originalet är text och att bilden alltid ritas ur texten. Det som gör en fil till en ritning är ändelsen, som skissramverket
 * använder för sina specar. Ingen gissning på innehållet: en vanlig JSON-fil med fältet `pages` är inte en ritning förrän den heter så.
 *
 * ══ EN EGEN TYP, OCH DÄRMED VERSIONER (steg 3) ════════════════════════════════════════════════════════════════════
 *
 * Beslutet i #989, punkt 1: en ritning är ett dokument med versioner, precis som ett HTML-dokument. Varje sparning är en ny version med historik och
 * återställning. Därför får en `.skiss.json` typen `RITNING_MIME` när den laddas upp (`mimeForFil` i `bibliotek.js`), och typen är det som reglerna,
 * versionstjänsten och versionsvyn känner igen (`VERSIONERADMIME`). En ritning som laddades upp före steg 3 har `application/json` och känns fortfarande
 * igen här på namnet, så att den ritas, men den har inga versioner: reglerna ger versioner efter typen, och typen står på posten.
 *
 * ══ STILEN BYTS BARA I VISNINGEN ═════════════════════════════════════════════════════════════════════════════════════
 *
 * CP 2026-11-30: "SKissramverket används som stil, men det finns olika stil-profiler. Det kan människan välja direkt i en dropdown så ändras det
 * direkt." Stilen i specen är förvalet. Den man väljer i visningen ändrar inte filen, så två personer kan läsa samma ritning i var sin stil.
 *
 * REN LOGIK UTAN BEROENDEN UTÖVER FILTYPERNA (`filtyper.js`, där typen och ändelsen har sitt hem), så att samma tolkning går att använda i API:t och av en agent.
 */

import { RITNING_ANDELSE, RITNING_MIME } from "./filtyper.js";

export { RITNING_ANDELSE };

/** Högst så stor ritning läses. En spec är text; större än så är något annat. */
export const RITNING_BYTE = 2 * 1024 * 1024;

/** Stilarna man kan välja i visningen, i skissramverkets profiler och ytor. */
export const RITNINGSSTILAR = Object.freeze([
  Object.freeze({ id: "redaktionell", profil: "redaktionell", yta: null }),
  Object.freeze({ id: "lifehub-mork", profil: "lifehub", yta: "mork" }),
  Object.freeze({ id: "lifehub-ljus", profil: "lifehub", yta: "ljus" }),
]);

/**
 * Är posten en ritning? En fil med typen `RITNING_MIME` (steg 3), eller en äldre uppladdning med ändelsen `.skiss.json` och typen JSON eller ingen typ alls.
 * @param {{ typ?: unknown, fil?: { namn?: unknown, mime?: unknown } | null }} post
 */
export function arRitning(post) {
  if (!post || post.typ !== "fil" || !post.fil) return false;
  const namn = typeof post.fil.namn === "string" ? post.fil.namn.toLowerCase() : "";
  const mime = typeof post.fil.mime === "string" ? post.fil.mime.split(";")[0].trim().toLowerCase() : "";
  if (mime === RITNING_MIME) return true;
  return namn.endsWith(RITNING_ANDELSE) && (mime === "" || mime === "application/json");
}

/**
 * Specen ur filens text, eller ett nej med skälet. Prövar bara formen skissramverket kräver för att börja rita: ett objekt med minst en sida.
 * Allt annat (komponenter, toner, ikoner) prövar skissramverket själv, och dess fel visas.
 * @param {string} text
 * @returns {{ ok: true, spec: Record<string, any> } | { ok: false, skal: "json" | "form" }}
 */
export function tolkaRitning(text) {
  let spec;
  try {
    spec = JSON.parse(String(text ?? ""));
  } catch {
    return { ok: false, skal: "json" };
  }
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) return { ok: false, skal: "form" };
  if (!Array.isArray(spec.pages) || spec.pages.length === 0 || !spec.pages.every((/** @type {unknown} */ p) => p && typeof p === "object" && !Array.isArray(p))) return { ok: false, skal: "form" };
  return { ok: true, spec };
}

/**
 * Stilen specen själv säger, som en av `RITNINGSSTILAR`. Okänd eller saknad profil ger Redaktionell, skissramverkets förval.
 * @param {Record<string, any>} spec
 */
export function ritningensStil(spec) {
  if (spec?.profil === "lifehub") return spec.yta === "ljus" ? "lifehub-ljus" : "lifehub-mork";
  return "redaktionell";
}

/**
 * En kopia av specen i den valda stilen. Profilen och ytan sätts på dokumentet. En sidas egen yta tas bort: i Redaktionell är en yta ett fel i
 * skissramverket, och i LifeHub hade den annars slagit över valet.
 * @param {Record<string, any>} spec @param {string} stilId
 */
export function medStil(spec, stilId) {
  const stil = RITNINGSSTILAR.find((s) => s.id === stilId) ?? RITNINGSSTILAR[0];
  const { yta: _bort, ...utanYta } = spec;
  const sidor = (spec.pages ?? []).map((/** @type {Record<string, any>} */ p) => {
    const { yta: _sidansYta, ...sida } = p;
    return sida;
  });
  return { ...utanYta, profil: stil.profil, ...(stil.yta ? { yta: stil.yta } : {}), pages: sidor };
}

/** Meddelandet ritningens dokument skickar med skissramverkets QA, när det ritats klart i rutan. */
export const SKISS_QA_MEDDELANDE = "ops-skiss-qa";

/**
 * QA-rapporten ur ett meddelande från rutan, eller `null`. Meddelandet kommer från dokumentet, och specen kan vara skriven av vem som helst i
 * gruppen: formen prövas fält för fält och allt kapas. Det värsta ett förfalskat meddelande kan göra är att visa fel QA för sin egen ritning.
 * @param {unknown} data
 * @returns {{ sida: number, fel: string[] }[] | null}
 */
export function tolkaSkissRapport(data) {
  const d = /** @type {any} */ (data);
  if (!d || typeof d !== "object" || d.typ !== SKISS_QA_MEDDELANDE || !Array.isArray(d.rapport)) return null;
  return d.rapport.slice(0, 100).map((/** @type {any} */ r, /** @type {number} */ i) => ({
    sida: Number.isInteger(r?.sida) && r.sida > 0 ? r.sida : i + 1,
    fel: Array.isArray(r?.fel) ? r.fel.filter((/** @type {unknown} */ f) => typeof f === "string").slice(0, 20).map((/** @type {string} */ f) => f.slice(0, 300)) : [],
  }));
}

/**
 * Skriptet som läggs sist i ritningens dokument: när typsnitten är lästa ritar det accenterna och kör QA:n (`skissRender`, som renderaren gör före
 * PNG och PDF) och skickar rapporten till fönstret som ritar rutan. "*" är det enda mål som går: rutan har ett anonymt ursprung.
 *
 * MÄTT VID ZOOM 1 (mätt i Chromium 2026-11-30): rutans zoom (`document.documentElement.style.zoom`, `HTML_ZOOMSKRIPT`) stod på 53 procent när
 * accenterna ritades. Pilarna hamnade då förskjutna, och QA:n sade "Utanför marginalen" om allt. Zoomen sätts därför till 1 och tillbaka i samma uppgift,
 * som rutans eget mått gör, så att ingenting ritas däremellan. Accenterna ligger i sidan och zoomas sedan med den.
 */
export const SKISS_QA_SKRIPT = `<script>addEventListener("load",function(){(document.fonts?document.fonts.ready:Promise.resolve()).then(function(){var h=document.documentElement,z=h.style.zoom,r=[];h.style.zoom="1";try{r=window.skissRender(7)||[]}catch(e){r=[{page:1,errors:["QA kunde inte köras: "+(e&&e.message||e)]}]}h.style.zoom=z;parent.postMessage({typ:"${SKISS_QA_MEDDELANDE}",rapport:r.map(function(x){return{sida:x.page,fel:x.errors||[]}})},"*")})});</script>`;

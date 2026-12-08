/**
 * Listor i Biblioteket: att läsa en lista mot platsens poster, och att ändra dess ordning och innehåll (0.128.0, cllp/lifehub.app#378).
 *
 * ══ ⛔ VAD CP BESLÖT (2026-10-19 och 2026-10-20) ═══════════════════════════════════════════════════════════════════════════
 *
 * "En lista rymmer bara poster från samma plats: gruppens bibliotek eller Mitt bibliotek. En lista rymmer allt som finns i Biblioteket: filer, anteckningar och länkar.
 * Det ska vara lätt att i efterhand ändra ordningen, lägga till och ta bort." Listan PEKAR på poster och kopierar dem inte. "En borttagen post står kvar i listan med texten
 * 'borttagen'", och sedan 2026-10-20: "ingen ny app och ingen ny låttyp", alltså en post i Biblioteket som pekar på andra poster. Ingen zip, inga avsnitt, inga anteckningar per rad.
 *
 * ══ ⛔ BARA FRÅN SAMMA PLATS GÄLLER GENOM HUR LISTAN LÄSES ════════════════════════════════════════════════════════════════
 *
 * `losLista` slår upp varje id bland de poster vyn redan har, och vyn har bara platsens egna (frågan är `where groupId == plats`). Ett id från en annan plats finns inte där och blir en rad
 * som säger "Finns inte längre". Den läser aldrig en post från en annan plats, hur listan än skrivits. Reglerna kan inte pröva detsamma vid skrivning (högst tio uppslag per skrivning,
 * och en lista har upp till 200 id), så läsningen är spärren och regeln låser bara formen (`opsBibliotekPoster`).
 *
 * ⛔ EN BORTTAGEN POST SYNS, OCH ÄR INTE BORTFILTRERAD (regel 5). En lista som tyst tappade en rad hade sett ut som att personen själv tagit bort den, och en lista vars längd
 * ändras av att någon annan raderar en post är en lista ingen kan lita på. Raden står kvar med sitt id och ett skäl, och den som får ändra listan kan ta bort den.
 *
 * Filen är ren: inget Firebase, ingen React.
 */

import { MAX_LISTPOSTER, POSTIDFORM } from "./bibliotek.js";
import { ordet } from "./ord.js";

/**
 * Orden på en lista som inte går att visa som en post, och på menyraderna som är avstängda för en lista, på svenska och engelska (0.128.0, 0.133.0; engelskan cllp/ops-framework#639).
 *
 * ⛔ EN DEFINITION för medlemmens listvy, mottagarens publika lista och menyn (regel 2): CP 2026-10-20 sade att en delad lista ska ritas som medlemmen ser den, så texterna får inte finnas
 * i två kopior som glider isär. Före #639 stod bara svenskan här, och engelskan skrevs på två andra ställen (`deladord.js` och `OpsBibliotek.jsx`), medan medlemmens egen listvy
 * (`BibliotekLista.jsx`) visade "Finns inte längre" också med engelska valt. Nu bor båda språken här, och de andra läser ordposterna härifrån.
 * @type {import("./ord.js").Ordbok}
 */
export const ORD_LISTRAD = {
  saknas: { sv: "Finns inte längre", en: "No longer exists" },
  lista: { sv: "Listor kan inte ligga i en lista.", en: "A list cannot be inside a list." },
  // Förklaringen på den avstängda raden "Lägg i lista" i menyn för en lista (0.133.0).
  listaILista: { sv: "En lista kan inte ligga i en lista.", en: "A list cannot be inside a list." },
  // Förklaringen på den avstängda raden "Flytta eller kopiera" i menyn för en lista (0.133.0).
  listaFlytt: { sv: "En lista pekar på poster i den här gruppen och flyttas inte.", en: "A list points to items in this group and is not moved." },
  // Listan har nått `MAX_LISTPOSTER`: raden i listvyn och felet från `laggTillPost` är samma ord (#691, regel 2).
  full: { sv: "Listan är full: högst {max} poster.", en: "The list is full: at most {max} items." },
};

/**
 * Texten för en full lista på ett språk, med taket ifyllt (#691). Listvyn visar den under listan, och `laggTillPost` kastar den.
 * @param {string} [sprak] Förval svenska.
 * @returns {string}
 */
export function listaFullText(sprak = "sv") {
  return ordet(ORD_LISTRAD, "full", sprak).replace("{max}", String(MAX_LISTPOSTER));
}

/**
 * Den svenska texten för en rad som inte går att visa. Står kvar för appar som läste den före #639: värdena är samma strängar som förut, nu hämtade ur `ORD_LISTRAD`.
 * En vy som ritar raden läser `ORD_LISTRAD` på sitt språk.
 */
export const LISTRADTEXT = /** @type {const} */ ({
  saknas: ORD_LISTRAD.saknas.sv,
  lista: ORD_LISTRAD.lista.sv,
});

/** Den svenska förklaringen på den avstängda raden "Lägg i lista" (0.133.0). Samma sträng som förut, ur `ORD_LISTRAD`. */
export const LISTA_I_LISTA_TEXT = ORD_LISTRAD.listaILista.sv;

/** Den svenska förklaringen på den avstängda raden "Flytta eller kopiera" (0.133.0). Samma sträng som förut, ur `ORD_LISTRAD`. */
export const LISTA_FLYTT_TEXT = ORD_LISTRAD.listaFlytt.sv;

/**
 * @typedef {object} Listrad
 * @property {string} id Postens id, som det står i listan.
 * @property {(import("./bibliotek.js").Bibliotekspost & { id: string }) | null} post Posten, eller `null` när den inte går att visa.
 * @property {"saknas" | "lista" | null} skal Varför `post` är `null`: `saknas` (posten finns inte på platsen, borttagen eller från en annan plats) eller `lista` (en lista kan inte ligga i en lista). `null` när posten visas.
 */

/**
 * Listans rader i listans ordning, mot platsens poster.
 *
 * ⛔ ALLA ID KOMMER MED. Antalet rader är alltid listans längd, vilka poster som än finns kvar: `losLista(l, p).length === l.poster.length`. Det är provet som skiljer den här funktionen
 * från en som filtrerar (regel 5).
 *
 * @param {{ poster?: unknown } | null | undefined} lista
 * @param {ReadonlyArray<import("./bibliotek.js").Bibliotekspost & { id: string }>} platsensPoster
 * @returns {Listrad[]}
 */
export function losLista(lista, platsensPoster) {
  const ids = Array.isArray(lista?.poster) ? /** @type {unknown[]} */ (lista.poster).filter((x) => typeof x === "string") : [];
  const perId = new Map(platsensPoster.map((p) => [p.id, p]));
  return ids.map((id) => {
    const post = perId.get(/** @type {string} */ (id)) ?? null;
    if (!post) return { id: /** @type {string} */ (id), post: null, skal: /** @type {const} */ ("saknas") };
    // En lista i en lista hade kunnat peka på sig själv, och ingen vy ritar träd. Raden står kvar med ett skäl och kan tas bort.
    if (post.typ === "lista") return { id: /** @type {string} */ (id), post: null, skal: /** @type {const} */ ("lista") };
    return { id: /** @type {string} */ (id), post, skal: null };
  });
}

/**
 * Listorna en post kan läggas i: de som personen får ändra och som inte är fulla. Posten i sig kan inte vara en lista.
 *
 * @template {import("./bibliotek.js").Bibliotekspost & { id: string }} T
 * @param {ReadonlyArray<T>} platsensPoster
 * @param {(post: T) => boolean} farAndra Svar på `farAndra(post, jag)`: författaren, en admin eller en ägare.
 * @returns {T[]}
 */
export function listorAttLaggaI(platsensPoster, farAndra) {
  return platsensPoster
    .filter((p) => p.typ === "lista" && farAndra(p) && (p.poster?.length ?? 0) < MAX_LISTPOSTER)
    .sort((a, b) => b.andrad - a.andrad || a.rubrik.localeCompare(b.rubrik, "sv"));
}

/**
 * Posterna som går att lägga till i en lista: platsens poster utom listor och utom dem som redan ligger i den. En fil som ännu laddas upp räknas med: listan pekar på posten,
 * och posten blir klar eller inte oberoende av listan.
 *
 * @template {import("./bibliotek.js").Bibliotekspost & { id: string }} T
 * @param {{ poster?: readonly string[] } | null | undefined} lista
 * @param {ReadonlyArray<T>} platsensPoster
 * @returns {T[]}
 */
export function kandidaterForLista(lista, platsensPoster) {
  const finns = new Set(lista?.poster ?? []);
  return platsensPoster.filter((p) => p.typ !== "lista" && !finns.has(p.id));
}

/**
 * Listans poster med ett id till sist. Ligger id:t redan i listan lämnas listan som den är (`andrad: false`): samma post två gånger är inget val en person gör, och regeln nekar dubbletter.
 * Är listan full (`MAX_LISTPOSTER`) kastas ett fel med skälet, det klipps inte tyst.
 *
 * ⛔ FELET OM EN FULL LISTA VISAS FÖR PERSONEN (cllp/ops-framework#691): listvyn sätter `e.message` i vyn. Därför står det på `sprak`.
 *
 * @param {readonly string[]} poster
 * @param {string} id
 * @param {string} [sprak] Språket för felet om en full lista. Förval svenska.
 * @returns {{ poster: string[], andrad: boolean }}
 */
export function laggTillPost(poster, id, sprak = "sv") {
  // Ett id som inte är ett postid kommer ur koden, aldrig ur något en person skrivit: felet är riktat till en utvecklare och märkt med funktionens namn.
  if (typeof id !== "string" || !POSTIDFORM.test(id)) throw new Error(`laggTillPost: "${String(id)}" är inte ett postid.`);
  if (poster.includes(id)) return { poster: [...poster], andrad: false };
  if (poster.length >= MAX_LISTPOSTER) throw new Error(listaFullText(sprak));
  return { poster: [...poster, id], andrad: true };
}

/**
 * Listans poster utan ett id. Ett id som inte finns lämnar listan som den är.
 *
 * @param {readonly string[]} poster
 * @param {string} id
 * @returns {string[]}
 */
export function taBortPost(poster, id) {
  return poster.filter((x) => x !== id);
}

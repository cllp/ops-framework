/**
 * Modellerna en agent kan svara med (0.90.2).
 *
 * CP: han ska kunna välja och byta modell. Ingen förteckning fanns, varken i
 * ramverket eller i funktionerna. Lifehub hade en enda konstant (`MODELL`),
 * och Identity tar en leverantör (`vertex`, `google`,
 * `openai`, `anthropic`) utan modellnamn. Den här listan är den lilla
 * förteckningen, en modell per leverantör som kan chatta: `vertex`, `google`,
 * `openai`, `anthropic` och `xai`. Grok kräver att `xai` står i `kopplade`.
 *
 * ⛔ CURSOR FINNS INTE HÄR. Identity har en cursor-nyckel, men den chattar inte.
 * En rad som inte går att svara med hade varit en död kontroll.
 *
 * ⛔ FUNKTIONERNA LÄSER INTE FÄLTET ÄN. `modellFor` i lifehub anropar alltid
 * konstanten, och `sparaAgent` avvisar en okänd åtgärd. Vyn sparar
 * `{ id, leverantor }`. Bygget som ska läsa det är ett funktionspass, och det
 * måste deployas innan ett val ändrar vad agenten svarar med.
 *
 * ⛔ DÄRFÖR ÄR VALET AVSTÄNGT SOM FÖRVAL (0.93.0). Vyn sparade ett val som appen
 * avvisade eller som inget läste, och skrev ändå "Sparat." Ett fält som inte
 * sparades ska aldrig kvittera att det sparades. `OpsAgenter` ritar väljaren
 * märkt "Kommer", utan Spara, tills appen skickar `modellvalAktivt`. Appen gör
 * det först när funktionerna läser fältet.
 */

/** @typedef {{ id: string, leverantor: string, nyckel: boolean, namn: { sv: string, en: string }, beskrivning: { sv: string, en: string } }} AgentModell */

/** @type {readonly AgentModell[]} */
export const AGENTMODELLER = Object.freeze([
  Object.freeze({
    id: "gemini-3.5-flash-lite",
    leverantor: "vertex",
    nyckel: false,
    namn: { sv: "Gemini Flash Lite", en: "Gemini Flash Lite" },
    beskrivning: { sv: "Snabb och kort. Körs i gruppens moln, utan egen nyckel.", en: "Fast and short. Runs in the group's cloud, without your own key." },
  }),
  Object.freeze({
    id: "gemini-3.5-flash",
    leverantor: "google",
    nyckel: true,
    namn: { sv: "Gemini Flash", en: "Gemini Flash" },
    beskrivning: { sv: "Mer utrymme än Flash Lite. Kräver en Google-nyckel.", en: "More room than Flash Lite. Needs a Google key." },
  }),
  Object.freeze({
    id: "gpt-4.1-mini",
    leverantor: "openai",
    nyckel: true,
    namn: { sv: "GPT-4.1 mini", en: "GPT-4.1 mini" },
    beskrivning: { sv: "OpenAI:s snabba modell. Kräver en OpenAI-nyckel.", en: "OpenAI's fast model. Needs an OpenAI key." },
  }),
  Object.freeze({
    id: "claude-sonnet-5-5",
    leverantor: "anthropic",
    nyckel: true,
    namn: { sv: "Claude Sonnet", en: "Claude Sonnet" },
    beskrivning: { sv: "Anthropic. Kräver en Anthropic-nyckel.", en: "Anthropic. Needs an Anthropic key." },
  }),
  Object.freeze({
    id: "grok-4.7",
    leverantor: "xai",
    nyckel: true,
    namn: { sv: "Grok", en: "Grok" },
    beskrivning: { sv: "xAI. Kräver en xAI-nyckel.", en: "xAI. Needs an xAI key." },
  }),
]);

const utanNyckel = AGENTMODELLER.filter((m) => m.nyckel === false);
if (utanNyckel.length !== 1) {
  throw new Error("AGENTMODELLER: exakt en modell ska gå att välja utan nyckel. Annars vet varken vyn eller funktionen vad som är förvalet.");
}

/** Modellen som svarar när ingen nyckel är kopplad. Appens egen konstant för projektets modell (lifehubs `MODELL`) ska bära samma id. */
export const FORVALD_AGENTMODELL = utanNyckel[0];

/**
 * Pensionerade id:n och modellen som ersatt dem (0.218.1, cllp/lifehub.app#786).
 *
 * ⛔ HÄNDELSEN: Google stängde `gemini-2.5-flash` och `gemini-2.5-flash-lite` för nya projekt när
 * modellerna pensionerades 2026-10-20. SessionStudio-instansens projekt skapades 2026-11-10 och fick
 * 404 på varje anrop, så agenten svarade inte alls. Mätt 2026-11-12 från båda projekten: 3.5-modellerna
 * svarar, 2.5 bara i projektet som skapades före brytdagen.
 *
 * ⛔ ETT SPARAT VAL MED ETT GAMMALT ID ÄR FORTFARANDE ETT VAL. En grupps agent bär `{ id, leverantor }`
 * i sitt dokument, och ett id som inte längre står i listan hade tyst blivit förvalet. Därför slås det
 * gamla id:t upp här, och svaret är modellen som ersatt det.
 */
export const ERSATTA_AGENTMODELLER = Object.freeze({
  "gemini-2.5-flash-lite": "gemini-3.5-flash-lite",
  "gemini-2.5-flash": "gemini-3.5-flash",
  // ⛔ Anthropic pensionerade Claude Sonnet 4.5 2026-11-30, och anropen svarar not_found_error (0.313.1). Sonnet 5.5 tar
  // samma anrop i Identitys `chattaAnthropic` oförändrat: inget `thinking`, inget tvingat `tool_choice`, `effort` stöds.
  "claude-sonnet-4-5": "claude-sonnet-5-5",
});

/**
 * Modellen med det id:t, eller med samma visningsnamn. Tom sträng och ett okänt
 * id är `null`: det är ett svar, inte ett kast, och id:t ritas inte.
 *
 * @param {unknown} id
 * @returns {AgentModell | null}
 */
export function modellUrId(id) {
  if (typeof id !== "string") return null;
  const s = id.trim();
  if (!s) return null;
  const nu = Object.hasOwn(ERSATTA_AGENTMODELLER, s) ? ERSATTA_AGENTMODELLER[/** @type {keyof typeof ERSATTA_AGENTMODELLER} */ (s)] : s;
  return AGENTMODELLER.find((m) => m.id === nu || m.namn.sv === s || m.namn.en === s) ?? null;
}

/**
 * En modell utan nyckel går alltid att välja. En med nyckel bara när leverantören
 * står i `kopplade`. Utan lista är svaret nej: en utelämnad nyckel är inte en
 * kopplad nyckel.
 *
 * @param {AgentModell | null | undefined} modell
 * @param {readonly string[] | null | undefined} kopplade
 */
export function modellKanValjas(modell, kopplade) {
  if (!modell) return false;
  if (modell.nyckel !== true) return true;
  if (!Array.isArray(kopplade)) return false;
  return kopplade.includes(modell.leverantor);
}

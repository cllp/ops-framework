import { useState } from "react";
import { OpsButton } from "./OpsButton.jsx";
import { OpsField, OpsTextarea } from "./OpsField.jsx";
import { OpsMarkdown } from "./OpsMarkdown.jsx";
import { OpsVantar } from "./OpsVantar.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { forvalda } from "../lib/ord.js";

/**
 * Promptruta: en fråga in, ett svar ut.
 *
 * ── ⛔ VAD SOM ÄR RAMVERKETS OCH VAD SOM ÄR APPENS ──────────────────────
 *
 * Ramverket äger rutan, väntetillståndet, felplatsen och hur svaret ritas.
 * Appen äger vad som frågas, vilken modell som svarar och vad som får skickas
 * med. Gränsen går vid `createPromptSource` (se `lib/prompt.js`), och den här
 * komponenten vet inte vilken leverantör som ligger bakom.
 *
 * ── ⛔ SVARET RENDERAS SOM MARKDOWN, INTE SOM TEXT ─────────────────────
 *
 * En modell svarar i markdown, alltid, om man inte ber den låta bli. Renderas
 * det som ren text får läsaren `## Title` och `- punkt` rakt av, vilket är
 * precis det fel bolag-ops #249 finns för. `OpsMarkdown` gör ingen HTML av en
 * sträng och länkar bara http och https, så ett svar kan inte köra kod.
 *
 * ── ⛔ FEL VISAS DÄR MAN KAN GÖRA NÅGOT ÅT DEM ─────────────────────────
 *
 * Ett fel som "frågan är för lång" hör till fältet, och det är `OpsField`s
 * jobb. Ett fel som "anropet gick sönder" hör till svarsytan, eftersom det är
 * där man väntade på något. Blandas de två får man en banner som säger "något
 * gick fel" och en användare som får gissa vilket.
 *
 * ── ⛔ FÖRRA SVARET LIGGER KVAR TILLS ETT NYTT KOMMER ──────────────────
 *
 * Tömdes ytan när man trycker skicka skulle skärmen blinka till tomhet, och en
 * sida som töms ser ut att ha tappat bort sig. Svaret byts ut när det nya är
 * framme, och under tiden står en snurra bredvid knappen.
 *
 * ⛔ Går anropet sönder står förra svaret KVAR under felet. Det som stod där
 * var sant innan, och att kasta bort det straffar användaren för ett fel som
 * inte var hens.
 */

/** Förvalen på båda språken (cllp/lifehub.app#1769). Appens egen text vinner alltid. */
const ORD_OPSPROMPT = {
  sendLabel: { sv: "Fråga", en: "Ask" },
  waitingLabel: { sv: "Väntar på svar", en: "Waiting for an answer" },
};

/**
 * @param {object} props
 * @param {import("../lib/prompt.js").PromptSource} props.source Från `createPromptSource`.
 * @param {string} props.label Vad rutan frågar om. ⛔ Krävs: ett fält utan etikett är
 *   osynligt för skärmläsaren, och en promptruta utan ämne är en tom uppmaning.
 * @param {string} [props.hint] En rad om vad rutan kan svara på.
 * @param {string} [props.placeholder]
 * @param {any} [props.context] Skickas med varje fråga, ogenomskinligt för ramverket.
 * @param {string} [props.sendLabel]
 * @param {string} [props.waitingLabel] Vad snurran säger. Läses upp, syns inte.
 * @param {string[]} [props.suggestions] Färdiga frågor att trycka på. ⛔ De SKRIVS IN i fältet
 *   och skickas inte direkt: ett förslag som skickar sig självt gör ett klick till ett anrop
 *   man inte hann läsa, och man kan inte längre ändra ett ord innan man frågar.
 * @param {(answer: import("../lib/prompt.js").PromptAnswer) => void} [props.onAnswer] Anropas när ett
 *   svar kommit. Appen kan logga tokens där, ramverket gör det aldrig.
 */
export function OpsPrompt({
  source,
  label,
  hint,
  placeholder,
  context,
  sendLabel: sendLabelVal,
  waitingLabel: waitingLabelVal,
  suggestions = [],
  onAnswer,
}) {
  const o = forvalda(ORD_OPSPROMPT, useOpsSprak());
  const sendLabel = sendLabelVal === undefined ? o.sendLabel : sendLabelVal;
  const waitingLabel = waitingLabelVal === undefined ? o.waitingLabel : waitingLabelVal;
  if (!source || typeof source.ask !== "function") {
    throw new Error(
      "OpsPrompt: source måste komma från createPromptSource. Utan den vet rutan inte var frågan ska skickas, och det syns först när någon trycker.",
    );
  }
  if (!label) {
    throw new Error("OpsPrompt: label krävs. Ett fält utan etikett är osynligt för skärmläsaren.");
  }

  const [text, setText] = useState("");
  const [waiting, setVantar] = useState(false);
  const [answer, setAnswer] = useState(/** @type {import("../lib/prompt.js").PromptAnswer | null} */ (null));
  const [fieldError, setFieldError] = useState("");
  const [answerError, setAnswerError] = useState("");

  const ask = async () => {
    // ⛔ Dubbeltryck ignoreras här och inte bara genom en avstängd knapp:
    // Enter i fältet går förbi knappen, och två anrop för samma fråga är två
    // fakturor för ett svar.
    if (waiting) return;

    setFieldError("");
    setAnswerError("");
    setVantar(true);
    try {
      const nytt = await source.ask({ prompt: text, context });
      setAnswer(nytt);
      onAnswer?.(nytt);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      // ⛔ Längdfel och tomhet hör till FÄLTET, resten till svarsytan. Källan
      // kastar båda sorterna, och skillnaden är om användaren kan rätta det
      // själv där hen står.
      /*
       * ⛔ ORDEN I DET HÄR UTTRYCKET ÄR SVENSKA TEXTFRAGMENT UR FELMEDDELANDET,
       * inte identifierare. Vid namnbytet till engelska byttes "tecken" till
       * "chars" här, eftersom en reguljäruttrycksliteral ser ut som kod för ett
       * verktyg som letar ord. Då slutade längdfelet hamna VID FÄLTET och
       * hamnade bara i svarsytan, alltså tappade fältet sin aria-invalid.
       *
       * Provet blev rött, men först på andra raden: findByText hittade felet i
       * svarsytan och gick vidare. Det är värt att minnas nästa gång ett prov
       * går rött "en rad för sent".
       */
      if (/Skriv en fråga|tecken/.test(message)) setFieldError(message);
      else setAnswerError(message);
    } finally {
      setVantar(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <OpsField label={label} hint={hint} error={fieldError || undefined}>
        <OpsTextarea
          value={text}
          onChange={setText}
          /*
           * ⛔ GENVÄGEN GÅR FÖRBI KNAPPEN, och det är skälet till att `ask`
           * har en egen vakt mot dubbelkörning. Mutationsprovet visade att
           * vakten var ONÅBAR innan genvägen fanns: kommentaren påstod att
           * Enter gick förbi knappen, men ingen tangenthanterare existerade.
           * En vakt som inte går att nå är inte en vakt, den är en kommentar.
           */
          onSend={ask}
          placeholder={placeholder}
          rows={3}
          disabled={waiting}
          maxLength={source.maxChars}
        />
      </OpsField>

      {suggestions.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((f) => (
            <OpsButton key={f} variant="secondary" size="sm" onClick={() => setText(f)} disabled={waiting}>
              {f}
            </OpsButton>
          ))}
        </div>
      ) : null}

      <div className="flex items-center gap-3">
        <OpsButton onClick={ask} disabled={waiting || text.trim().length === 0}>
          {sendLabel}
        </OpsButton>
        {/* ⛔ Väntan står BREDVID knappen och inte i den. En knapp som byter
            innehåll till en väntrad ändrar bredd, och raden under hoppar. */}
        {waiting ? <OpsVantar storlek="sm" text={waitingLabel} /> : null}
      </div>

      {answerError ? (
        <p className="m-0 rounded-md bg-danger-bg px-3 py-2 text-etikett text-danger" role="alert">
          {answerError}
        </p>
      ) : null}

      {answer ? (
        <div aria-busy={waiting || undefined} aria-live="polite">
          <OpsMarkdown text={answer.text} />
        </div>
      ) : null}
    </div>
  );
}

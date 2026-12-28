import { useContext, useEffect, useRef, useState } from "react";
import { Image as BildIkon } from "lucide-react";
import { appadress } from "../lib/applank.js";
import { cx } from "../lib/cx.js";
import { splitMarkdown } from "../lib/markdown.js";
import { ordet } from "../lib/ord.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { OpsVantar } from "./OpsVantar.jsx";
import { AppNavigeringKontext } from "./appNavigering.js";

/**
 * Markdown som riktiga element.
 *
 * ── ⛔ VARFÖR DEN BOR I RAMVERKET ───────────────────────────────────────
 *
 * CP (bolag-ops #249): "Mycket av kortets chrome hör hemma i ops-framework."
 * Det gäller den här mest av allt. Varje app som renderar en issue-text
 * kommer annars välja sina egna rubrikstorlekar, sin egen listindragning och
 * sin egen länkfärg, och två plattformar visar samma text på två sätt. Det är
 * precis den drift ramverket finns för att stoppa.
 *
 * ── ⛔ INGEN HTML PASSERAR NÅGONSIN EN STRÄNG ───────────────────────────
 *
 * `dangerouslySetInnerHTML` finns inte här, och ska aldrig göra det. Parsern
 * (`lib/markdown.js`) ger block, komponenten ger element. Texten kommer från
 * GitHub och Firestore, alltså från oss, och det är just det antagandet som
 * gör en injektion möjlig den dagen en källa till läggs.
 *
 * ── ⛔ RUBRIKERNA BLIR ALDRIG h1 ────────────────────────────────────────
 *
 * En issue-text börjar på `##` eller `###` och vet ingenting om sidan den
 * hamnar i. Renderades `#` som `<h1>` skulle ett utfällt kort ha en rubrik
 * över sidans egen, och en skärmläsares dokumentöversikt blir då obrukbar.
 * Nivåerna klampas till h4 till h6 med `level` som bara styr STORLEKEN, som
 * `OpsCard` gör med sina rubriker.
 *
 * ── ⛔ DEN KAPAR INTE, DEN VISAR ALLT SOM SKICKAS IN ────────────────────
 *
 * Frestelsen är en `maxLangd` här. Den hör hemma i datalagret: komponenten vet
 * inte vad som är viktigt i texten, och en kapning i renderingen ser för
 * läsaren ut som att resten inte finns. Appen bestämmer hur mycket den hämtar.
 *
 * ── ⛔ EN BILD FRÅGAR APPEN EFTER SIN ADRESS (cllp/lifehub.app#696) ──────
 *
 * Texten bär bara filnamnet (`![alt](namn)`, se `lib/markdown.js`). Komponenten vet inte var postens mapp ligger eller
 * vem som får läsa den, så den frågar `bildAdress(namn)`, och appen svarar med en adress eller ett löfte om en. Utan
 * `bildAdress` (en delad sida, gästens vy, ett utdrag) står en rad med alt-texten och "Bilden visas inte här än", aldrig
 * ingenting: en bild som tyst försvinner ur en text ser ut som att den aldrig fanns (regel 5). Samma sak när adressen inte
 * gick att få eller bilden inte laddades: en rad som säger det.
 *
 * ⛔ EN ADRESS SOM GÅTT UT (0.207.0, #696 skiva 2). På en delad sida och i gästens vy är adressen signerad och gäller i 15 minuter, så en bild som inte laddas har nästan alltid
 * en adress som gått ut. Med `onBildFel` frågar bilden vyn: svarar den sant hämtar vyn ett nytt svar (`onNyUrl`) med nya adresser, och raden "Hämtar bilden." står tills `bildAdress`
 * byts; svarar den falskt står "Ladda om sidan för att se bilden." i stället för det allmänna felet, eftersom det är det som hjälper. Utan `onBildFel` är det "Bilden kunde inte visas." som förut.
 */

/**
 * Orden runt en bild i texten (#696), på båda språken.
 * @type {import("../lib/ord.js").Ordbok}
 */
const ORD_MARKDOWN = {
  gjort: { sv: "Gjort:", en: "Done:" },
  ogjort: { sv: "Ogjort:", en: "Not done:" },
  bildVisasInte: { sv: "Bilden visas inte här än.", en: "The image is not shown here yet." },
  bildHamtas: { sv: "Hämtar bilden.", en: "Loading the image." },
  bildFel: { sv: "Bilden kunde inte visas.", en: "The image could not be shown." },
  bildLaddaOm: { sv: "Ladda om sidan för att se bilden.", en: "Reload the page to see the image." },
  bildMedAlt: { sv: "Bild: {alt}.", en: "Image: {alt}." },
};

/**
 * En bild i texten (#696). Se filens huvud.
 *
 * @param {{ alt: string, namn: string, bildAdress?: (namn: string) => string | Promise<string>, onBildFel?: (namn: string) => boolean | Promise<boolean>, sprak: string }} props
 */
function MarkdownBild({ alt, namn, bildAdress, onBildFel, sprak }) {
  // ⛔ LÄGET BÄR NAMNET DET HÖR TILL. Effekten nollställer läget först efter att den nya texten ritats, så en annan bild på samma plats
  // hade annars ritats en gång med förra bildens adress. Ett läge för ett annat namn läses som "hämtar", redan i samma rendering.
  const [sparat, setLage] = useState(/** @type {{ lage: "hamtar" | "klar" | "fel" | "ladda-om", url: string, namn: string }} */ ({ lage: "hamtar", url: "", namn }));
  const monterad = useRef(true);
  useEffect(() => {
    monterad.current = true;
    return () => {
      monterad.current = false;
    };
  }, []);
  const lage = sparat.namn === namn ? sparat : { lage: "hamtar", url: "", namn };
  useEffect(() => {
    if (typeof bildAdress !== "function") return undefined;
    let levande = true;
    setLage({ lage: "hamtar", url: "", namn });
    /** @param {unknown} url */
    const klar = (url) => {
      if (!levande) return;
      setLage(typeof url === "string" && url !== "" ? { lage: "klar", url, namn } : { lage: "fel", url: "", namn });
    };
    const fel = () => {
      if (levande) setLage({ lage: "fel", url: "", namn });
    };
    try {
      Promise.resolve(bildAdress(namn)).then(klar, fel);
    } catch {
      fel();
    }
    return () => {
      levande = false;
    };
  }, [namn, bildAdress]);

  const o = (/** @type {keyof typeof ORD_MARKDOWN} */ k) => ordet(ORD_MARKDOWN, k, sprak);
  const rad = (/** @type {string} */ data, /** @type {string} */ text) => (
    <span data-ops-markdown-bild={data} className="flex items-center gap-2 text-meta text-ink-muted">
      <BildIkon size={16} aria-hidden="true" className="shrink-0" />
      <span className="min-w-0">{alt ? `${o("bildMedAlt").replace("{alt}", alt)} ${text}` : text}</span>
    </span>
  );
  if (typeof bildAdress !== "function") return rad("visas-inte", o("bildVisasInte"));
  if (lage.lage === "fel") return <span role="alert">{rad("fel", o("bildFel"))}</span>;
  if (lage.lage === "ladda-om") return <span role="alert">{rad("ladda-om", o("bildLaddaOm"))}</span>;
  if (lage.lage === "hamtar") {
    return (
      <span data-ops-markdown-bild="hamtar" className="flex items-center gap-2 text-meta text-ink-muted">
        <BildIkon size={16} aria-hidden="true" className="shrink-0" />
        <OpsVantar storlek="sm" text={alt ? `${o("bildMedAlt").replace("{alt}", alt)} ${o("bildHamtas")}` : o("bildHamtas")} />
      </span>
    );
  }
  return (
    <img
      data-ops-markdown-bild="klar"
      src={lage.url}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => {
        if (typeof onBildFel !== "function") {
          setLage({ lage: "fel", url: "", namn });
          return;
        }
        // Medan vyn hämtar ett nytt svar står "Hämtar bilden.". En ny `bildAdress` startar effekten om, med den nya adressen.
        setLage({ lage: "hamtar", url: "", namn });
        const nej = () => {
          if (monterad.current) setLage({ lage: "ladda-om", url: "", namn });
        };
        try {
          Promise.resolve(onBildFel(namn)).then((ok) => {
            if (ok !== true) nej();
          }, nej);
        } catch {
          nej();
        }
      }}
      className="block h-auto max-w-full rounded-md"
    />
  );
}

/**
 * En länk i texten (0.234.0, cllp/lifehub.app#860, L3).
 *
 * ⛔ HÄNDELSEN: CP 2026-11-16 ville att agenten ska "kunna skapa genvägar och länkar direkt till kanske att spela upp en låt eller visa en
 * fil". Varje länk öppnades i en ny flik, också en till appen själv, så en genväg i agentens svar lämnade appen. Nu:
 *   - en länk till appen (relativ, eller samma ursprung) navigerar i appen med skalets navigering (`AppNavigeringKontext`), utan omladdning,
 *     som `HandelseLank`: ett vanligt tryck navigerar, Ctrl, Cmd, Skift, Alt och mittknappen lämnas åt webbläsaren. Utanför skalet är det
 *     en vanlig länk i samma flik;
 *   - en extern länk öppnas i en ny flik, som förut.
 *
 * @param {{ url: string, arv: boolean, children: import("react").ReactNode }} props
 */
function MarkdownLank({ url, arv, children }) {
  const navigera = useContext(AppNavigeringKontext);
  const ursprung = typeof window !== "undefined" ? window.location.origin : null;
  const iAppen = appadress(url, ursprung);
  const klass = cx(
    "rounded-sm underline underline-offset-2 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2",
    arv ? "text-current focus-visible:outline-current" : "text-accent focus-visible:outline-accent",
  );
  if (iAppen === null) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className={klass}>
        {children}
      </a>
    );
  }
  return (
    <a
      href={iAppen}
      data-applank=""
      onClick={(e) => {
        if (!navigera || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navigera(iAppen, e);
      }}
      className={klass}
    >
      {children}
    </a>
  );
}

/**
 * @param {import("../lib/markdown.js").Bit[]} pieces
 * @param {string} blockKey
 * @param {boolean} [arv] Chattens bubbla (#273): färgen ärvs. Den egna bubblan är accentfärgad, och en länk i `text-accent` eller
 *   fet text i `text-ink` hade varit osynlig eller fel ton på den.
 * @param {{ bildAdress?: (namn: string) => string | Promise<string>, onBildFel?: (namn: string) => boolean | Promise<boolean>, sprak: string }} [bild] (#696) Var en bild hämtas, vad som händer när den inte laddas, och språket för raden om den.
 * @param {ReadonlyArray<string> | null} [omnamnanden] (0.213.0, lifehub.app#751) Namnen som markeras som omnämnanden i ren text, längst först. Bara i chatten.
 */
function inline(pieces, blockKey, arv = false, bild = { sprak: "sv" }, omnamnanden = /** @type {ReadonlyArray<string> | null} */ (null)) {
  return pieces.map((b, i) => {
    const k = `${blockKey}-${i}`;
    if (b.kind === "break") return <br key={k} />;
    // ⛔ Namnet ingår i nyckeln: en annan bild på samma plats är en ny bild, med eget läge, och ärver aldrig förra bildens adress.
    if (b.kind === "image" && b.namn) return <MarkdownBild key={`${k}-${b.namn}`} alt={b.value} namn={b.namn} bildAdress={bild.bildAdress} onBildFel={bild.onBildFel} sprak={bild.sprak} />;
    if (b.kind === "italic") return <em key={k}>{b.value}</em>;
    if (b.kind === "link") {
      return (
        <MarkdownLank key={k} url={b.url ?? ""} arv={arv}>
          {b.value}
        </MarkdownLank>
      );
    }
    if (b.kind === "code") {
      return (
        <code key={k} className={cx("rounded-sm px-1 py-0.5 font-mono text-meta", arv ? "bg-current/10" : "bg-sunken text-ink")}>
          {b.value}
        </code>
      );
    }
    if (b.kind === "bold") {
      return (
        <strong key={k} className={cx("font-semibold", arv ? "" : "text-ink")}>
          {b.value}
        </strong>
      );
    }
    /*
     * ⛔ REN TEXT BLIR EN TEXTNOD, INTE ETT `span`. Första versionen slog ett
     * `span` om varje textbit "för nyckelns skull", och det syntes i provet:
     * en rubrik blev `<h4><span>Context</span></h4>`, alltså en extra nivå att
     * ta sig igenom för den som söker i DOM:en. React behöver ingen nyckel för
     * en sträng i en lista.
     */
    return omnamnanden ? medOmnamnanden(b.value, omnamnanden, k) : b.value;
  });
}

/** En bokstav, en siffra eller ett understreck: det som gör att "@Anna" i "@Annabel" inte är ett omnämnande av Anna. */
const ORDTECKEN = /[\p{L}\p{N}_]/u;

/**
 * Ren text med de nämnda namnen markerade (0.213.0, cllp/lifehub.app#751). `namn` är de som meddelandet faktiskt nämner (`namner`), som de heter nu. Bara
 * `@Namn` som står fritt (inget ordtecken före snabel-a:t eller efter namnet) blir ett omnämnande, och det längsta namnet vinner, så "@Anna Ek" går före "@Anna".
 * Ett namn som inte står i texten (någon har bytt namn sedan) lämnar texten som den är.
 *
 * @param {string} text @param {ReadonlyArray<string>} namn @param {string} nyckel
 * @returns {import("react").ReactNode}
 */
function medOmnamnanden(text, namn, nyckel) {
  if (!text.includes("@")) return text;
  /** @type {import("react").ReactNode[]} */
  const ut = [];
  let fran = 0;
  for (let i = text.indexOf("@"); i !== -1; i = text.indexOf("@", i + 1)) {
    if (i < fran || (i > 0 && ORDTECKEN.test(text[i - 1]))) continue;
    const traff = namn.find((n) => text.startsWith(n, i + 1) && !ORDTECKEN.test(text[i + 1 + n.length] ?? ""));
    if (!traff) continue;
    if (i > fran) ut.push(text.slice(fran, i));
    ut.push(
      <span key={`${nyckel}-o${i}`} data-omnamnande-i-text="" className="rounded-sm bg-current/10 px-0.5 font-medium">
        @{traff}
      </span>,
    );
    fran = i + 1 + traff.length;
  }
  if (ut.length === 0) return text;
  if (fran < text.length) ut.push(text.slice(fran));
  return ut;
}

// ⛔ Uppslagstabell och inte `text-${...}`. Tailwind läser källkoden som text,
// så ett interpolerat klassnamn genererar ingen CSS alls.
/** @type {Record<number, string>} */
const TITLE_SIZE = {
  1: "text-brod font-semibold",
  2: "text-brod font-semibold",
  3: "text-etikett font-semibold",
  4: "text-etikett font-semibold",
  5: "text-etikett font-semibold",
  6: "text-etikett font-semibold",
};

/**
 * @param {object} props
 * @param {string | null | undefined} props.text Markdown. Tom text ger ingenting alls.
 * @param {boolean} [props.chatt] (#273) Chattens delmängd (`splitMarkdown(text, { chatt: true })`): radbrytningar står kvar,
 *   rubriker, tabeller, citat och kodblock tolkas inte, och färgen ärvs från bubblan.
 * @param {boolean} [props.dokument] Läsning av ett dokument: brödtext (`text-brod`) i stället för kortets etikettstorlek.
 *   Issue-kortet behåller den täta storleken. En anteckning som läses är en text, inte ett kort.
 * @param {(namn: string) => string | Promise<string>} [props.bildAdress] (cllp/lifehub.app#696) Adressen till en bild i texten (`![alt](namn)`),
 *   ur filnamnet. Bilden ritas med alt-texten, högst sin behållares bredd och lazy-laddad. Ett avvisat löfte, en tom adress eller en bild
 *   som inte laddas ger raden "Bilden kunde inte visas." Utan propen står "Bilden visas inte här än." med alt-texten. Ingen betydelse i chatten,
 *   där bilder inte tolkas. Ge en funktion med stabil identitet: en ny funktion vid varje rendering frågar efter adressen igen.
 * @param {(namn: string) => boolean | Promise<boolean>} [props.onBildFel] (0.207.0, #696 skiva 2) En bild med en adress laddades inte, troligen för att en signerad adress gått ut.
 *   Sant (eller ett löfte om sant): vyn hämtar nya adresser och ger en ny `bildAdress`, och under tiden står "Hämtar bilden.". Falskt, ett avvisat löfte eller ett kast: raden
 *   "Ladda om sidan för att se bilden.". Utan propen: "Bilden kunde inte visas." som förut. Fel för en adress som aldrig fanns (tom eller avvisad `bildAdress`) frågar aldrig.
 * @param {ReadonlyArray<string>} [props.omnamnanden] (0.213.0, cllp/lifehub.app#751) Bara med `chatt`: namnen meddelandet nämner, utan snabel-a. Varje fritt `@Namn` i
 *   ren text ritas som ett omnämnande (`data-omnamnande-i-text`, halvfet text (500, som ett piller) på en ton av bubblans färg). Utan propen är texten som förut.
 * @param {boolean} [props.lankarSomText] (cllp/lifehub.app#1837) Bara i chatten: ingen adress blir en länk. Raden står som den skrevs, så att `[ord](adress)` visar adressen.
 */
export function OpsMarkdown({ text, chatt = false, dokument = false, bildAdress, onBildFel, omnamnanden, lankarSomText = false }) {
  const sprak = useOpsSprak();
  const bild = { bildAdress, onBildFel, sprak };
  // De längsta först, så att "@Anna Ek" vinner över "@Anna". Tomma och dubbletter bort.
  const omn = chatt && Array.isArray(omnamnanden) && omnamnanden.length
    ? [...new Set(omnamnanden.filter((n) => typeof n === "string" && n.trim()))].sort((a, b) => b.length - a.length)
    : null;
  const block = splitMarkdown(text, { chatt });
  // ⛔ Länkbitarna blir text innan något ritas: ingen `<a>` finns alls, och omnämnandena markeras som förut.
  const somText = (/** @type {import("../lib/markdown.js").Bit[]} */ bitar) =>
    lankarSomText ? bitar.map((b) => (b.kind === "link" ? { kind: /** @type {const} */ ("text"), value: b.value === b.url ? b.value : `[${b.value}](${b.url})` } : b)) : bitar;
  if (block.length === 0) return null;
  if (chatt) {
    // ⛔ Ingen egen textfärg och ingen egen storlek: bubblan bestämmer, och den egna bubblan är accentfärgad (#273).
    // ⛔ `wrap-anywhere`, inte `break-words` (0.212.1, cllp/lifehub.app#734): en adress eller ett ord utan mellanrum får inte göra bubblans minsta bredd
    // bredare än chatten. `break-words` bryter först när raden är full och lät loggen rulla 323 px i sidled vid 390 px.
    return (
      <div data-ops-markdown="chatt" className="flex flex-col gap-1.5 wrap-anywhere">
        {block.map((b, i) => {
          const k = `b${i}`;
          if (b.kind === "paragraph") return <p key={k} className="m-0">{inline(somText(b.inline), k, true, undefined, omn)}</p>;
          // ⛔ Kan inte hända: chattens delmängd ger bara stycken och listor. Skulle den ändå ge något annat sägs det, i stället
          // för att texten tyst försvinner ur bubblan (regel 5).
          if (b.kind !== "list") throw new Error(`OpsMarkdown: chattens delmängd gav blocket "${b.kind}", som den inte ska kunna ge.`);
          const List = b.ordered ? "ol" : "ul";
          return (
            <List key={k} className="m-0 flex list-none flex-col gap-0.5 p-0">
              {b.entries.map((entry, pi) => (
                <li key={`${k}-p${pi}`} className="flex gap-2">
                  <span aria-hidden="true" className="shrink-0 opacity-70">
                    {entry.cross === null ? (b.ordered ? `${pi + 1}.` : "•") : entry.cross ? "☑" : "☐"}
                  </span>
                  {entry.cross === null ? null : <span className="sr-only">{ordet(ORD_MARKDOWN, entry.cross ? "gjort" : "ogjort", sprak)}</span>}
                  <span className="min-w-0 flex-1">{inline(somText(entry.inline), `${k}-p${pi}`, true, undefined, omn)}</span>
                </li>
              ))}
            </List>
          );
        })}
      </div>
    );
  }

  return (
    /* ⛔ `break-words`: issue-texter bär URL:er och tabellrader utan
       mellanslag, och utan den skjuter de ut behållarens högerkant och tar med
       sig hela sidan på en telefon. Mätt i bolag-ops Idag.
       `dokument` är läsning: brödtext och mer luft. Kortet behåller etikettstorleken. */
    <div data-ops-markdown={dokument ? "dokument" : "text"} className={dokument ? "flex flex-col gap-4 break-words text-brod text-ink" : "flex flex-col gap-2 break-words text-etikett text-ink-secondary"}>
      {block.map((b, i) => {
        const k = `b${i}`;
        if (b.kind === "heading") {
          // Nivå 1 och 2 i texten blir h4, resten h5 och h6: se filens huvud.
          const Title = b.level <= 2 ? "h4" : b.level === 3 ? "h5" : "h6";
          const rubrikKlass = dokument
            ? (b.level <= 2 ? "m-0 text-titel text-ink" : "m-0 text-rubrik text-ink")
            : cx("m-0 text-ink", TITLE_SIZE[b.level]);
          return (
            <Title key={k} className={rubrikKlass}>
              {inline(b.inline, k, false, bild)}
            </Title>
          );
        }
        if (b.kind === "paragraph") return <p key={k} className="m-0">{inline(b.inline, k, false, bild)}</p>;
        if (b.kind === "quote") {
          return (
            <blockquote key={k} className="m-0 border-l-2 border-line-strong pl-3 text-ink-muted" /* streck-ok: Citatets markering säger att texten är någon annans ord. */>
              {inline(b.inline, k, false, bild)}
            </blockquote>
          );
        }
        if (b.kind === "code") {
          return (
            <pre key={k} className="m-0 overflow-x-auto rounded-md bg-sunken p-3 font-mono text-meta text-ink">
              {b.text}
            </pre>
          );
        }
        if (b.kind === "rule") return <hr key={k} className="m-0 border-0 border-t border-line" />; // streck-ok: Författarens egen linje (---) i texten, innehåll och inte vår form.
        if (b.kind === "table") {
          return (
            /* ⛔ Egen enkel tabell och inte `OpsTable`. Den primitiven tar
               kolumner med nycklar och riktar tal, alltså ett schema, och en
               markdowntabell har inget schema: den har celler. Att trycka in
               den ena i den andra hade krävt ett påhittat id per rad. */
            <div key={k} className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-etikett">
                <thead>
                  <tr>
                    {b.header.map((cell, ci) => (
                      <th key={`${k}-h${ci}`} className="px-2 py-1 font-semibold text-ink">
                        {inline(cell, `${k}-h${ci}`, false, bild)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {b.rows.map((row, ri) => (
                    <tr key={`${k}-r${ri}`} className="odd:bg-hover">
                      {row.map((cell, ci) => (
                        <td key={`${k}-r${ri}c${ci}`} className="px-2 py-1 align-top">
                          {inline(cell, `${k}-r${ri}c${ci}`, false, bild)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        const List = b.ordered ? "ol" : "ul";
        return (
          <List
            key={k}
            className="m-0 flex list-none flex-col gap-1 p-0"
          >
            {b.entries.map((entry, pi) => (
              <li key={`${k}-p${pi}`} className="flex gap-2">
                {/* ⛔ Kryssrutan är en RUTA, inte en inaktiverad `OpsCheckbox`.
                    Den speglar vad som står i ärendet på GitHub och går inte
                    att ändra här: en avstängd kontroll hade sett ut som något
                    man skulle kunna trycka på om man bara vore inloggad.

                    Tecknet är hårdkodat text, och ordet ligger i `sr-only`
                    bredvid: en bock är osynlig för en skärmläsare. */}
                {entry.cross === null ? (
                  <span aria-hidden="true" className="shrink-0 text-ink-muted">
                    {b.ordered ? `${pi + 1}.` : "•"}
                  </span>
                ) : (
                  <span className="shrink-0">
                    <span aria-hidden="true" className={entry.cross ? "text-success" : "text-ink-muted"}>
                      {entry.cross ? "☑" : "☐"}
                    </span>
                    <span className="sr-only">{ordet(ORD_MARKDOWN, entry.cross ? "gjort" : "ogjort", sprak)}</span>
                  </span>
                )}
                <span className="min-w-0 flex-1">{inline(entry.inline, `${k}-p${pi}`, false, bild)}</span>
              </li>
            ))}
          </List>
        );
      })}
    </div>
  );
}

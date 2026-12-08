import { useEffect, useRef, useState } from "react";
import { IKON_FOR } from "./ikonlexikon.js";
import { MAX_BIBLIOTEKRUBRIK, MAX_LISTPOSTER, filtreraBibliotek, inmatningsfel, ljudRubrik, arLjudpost, trimSomRegeln } from "../lib/bibliotek.js";
import { ORD_LISTRAD, kandidaterForLista, laggTillPost, listaFullText, losLista, taBortPost } from "../lib/biblioteklista.js";
import { flyttSida, flyttaFore, flyttaId } from "../lib/apparark.js";
import { cx } from "../lib/cx.js";
import { ordet } from "../lib/ord.js";
import { LankMark, TypIkon, oppnasDirekt, plattKlass, typEtikett } from "./BibliotekPostvisning.jsx";
import { OpsButton } from "./OpsButton.jsx";
import { OpsField, OpsInput } from "./OpsField.jsx";
import { OpsModal } from "./OpsModal.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";

/*
 * Listor i Biblioteket: vyn av en lista, "Lägg till" inifrån listan och "Lägg i lista" ur en posts meny (0.128.0, cllp/lifehub.app#378).
 *
 * ⛔ DESIGNEN ÄR CP:S BESLUT 2026-10-20: "Listor är en post i Biblioteket som pekar på andra poster från samma bibliotek i en bestämd ordning. Poster läggs till med långtryck
 * eller inifrån listan, ordningen ändras genom att dra och posterna tas bort lika lätt." Modellen och skälen står i `lib/biblioteklista.js` och `lib/bibliotek.js` (`listaFel`).
 *
 * ⛔ VARJE ÄNDRING SPARAS DIREKT. Dra, flytta med piltangenterna, ta bort och lägg till är fyra tryck som var och en är en skrivning av listans `poster`, utan ett Spara. Ordningen
 * ritas om på en gång (optimistiskt) och rullas tillbaka med felet synligt om skrivningen faller (regel 5): en ordning som såg sparad ut och inte var det är värre än ett fel. Skrivningarna
 * går i tur och ordning (en kedja), så att två snabba ändringar inte kommer fram i omvänd ordning.
 *
 * ⛔ DRA OCH TANGENTBORD ÄR SAMMA ÅTGÄRD. Greppet är en knapp: pekardrag (`flyttaFore`, som app-arkets ordning) och upp-/nedpil (`flyttaId`) ger samma lista. Fokus följer med den flyttade raden.
 *
 * ⛔ LINJEN SÄGER VAR POSTEN HAMNAR (0.204.0, cllp/lifehub.app#697, CP 2026-11-08: "Svårt att byta ordning i Lista i biblioteket ... det är oklart var den hamnar"). Före 0.204.0
 * färgades bara målraden, fast `flyttaFore` lägger posten EFTER målet när den dras nedåt och FÖRE när den dras uppåt. Nu står en linje i mellanrummet på den sidan, och sidan
 * kommer ur `flyttSida`, som läser samma index som `flyttaFore` flyttar med. Raderna flyttar sig inte under draget: linjen är absolut placerad och tar ingen plats, så ingen rad hoppar.
 */

/**
 * Listvyns ord på svenska och engelska (cllp/ops-framework#639).
 *
 * ⛔ HÄNDELSEN: efter #612 följde `OpsBibliotek.jsx` språket, men grannfilen med listorna gjorde det inte. Med engelska valt stod "Lägg till", "Listan är tom.", "Lägg i lista"-dialogen
 * och raden "Finns inte längre" på svenska, 34 texter i den här filen och 4 i `lib/biblioteklista.js`, mätt med `check-bibliotek-text`, som då bara läste `OpsBibliotek.jsx`.
 * Nu läser vakten alla tre filerna. Raderna som inte går att visa har sina ord i `ORD_LISTRAD`, eftersom den delade listan visar samma rader (regel 2).
 * @type {import("../lib/ord.js").Ordbok}
 */
const ORD_LISTVY = {
  post: { sv: "Post", en: "Item" },
  enLista: { sv: "En lista", en: "A list" },
  listan: { sv: "listan", en: "the list" },
  ejSparad: { sv: "Listan kunde inte sparas.", en: "The list could not be saved." },
  // `sparaOchVanta` utan `onSpara`: appen har inte kopplat sparandet, och personen som tryckte ska få veta att ingenting ändrades (#691).
  ejKopplad: { sv: "Sparandet är inte kopplat. Ingenting ändrades.", en: "Saving is not connected. Nothing was changed." },
  laggTill: { sv: "Lägg till", en: "Add" },
  laggTillNamn: { sv: "Lägg till {namn}", en: "Add {namn}" },
  tom: { sv: "Listan är tom.", en: "The list is empty." },
  // Står direkt efter "Listan är tom." för den som får ändra listan, därav mellanslaget först.
  tomHint: { sv: " Lägg till poster med knappen ovan, eller ur menyn på en post.", en: " Add items with the button above, or from the menu on an item." },
  posterI: { sv: "Posterna i {namn}", en: "The items in {namn}" },
  flyttaGrepp: { sv: "Flytta {namn}, plats {plats} av {antal}. Upp- och nedpil ändrar ordningen.", en: "Move {namn}, position {plats} of {antal}. The up and down arrows change the order." },
  taBortNamn: { sv: "Ta bort {namn} ur listan", en: "Remove {namn} from the list" },
  taBortRaden: { sv: "Ta bort raden ur listan", en: "Remove the row from the list" },
  taBortSaknad: { sv: "Ta bort raden som inte finns längre ur listan", en: "Remove the row that no longer exists from the list" },
  laggTillIListan: { sv: "Lägg till i listan", en: "Add to the list" },
  klar: { sv: "Klar", en: "Done" },
  sokPoster: { sv: "Sök bland posterna", en: "Search the items" },
  sokPlats: { sv: "Sök...", en: "Search..." },
  ingetMer: { sv: "Det finns inget mer att lägga till. Alla poster på den här platsen ligger redan i listan.", en: "There is nothing more to add. All items in this place are already in the list." },
  ingetMatchar: { sv: "Inget matchar \"{sok}\".", en: "Nothing matches \"{sok}\"." },
  oppnaNamn: { sv: "Öppna {namn}", en: "Open {namn}" },
  // "Lägg i lista" ur en posts meny.
  liggerRedan: { sv: "{namn} ligger redan i listan {lista}.", en: "{namn} is already in the list {lista}." },
  lagdI: { sv: "{namn} är lagd i listan {lista}.", en: "{namn} is added to the list {lista}." },
  listanGjord: { sv: "Listan {lista} är gjord, med {namn} i.", en: "The list {lista} is created, with {namn} in it." },
  valjLista: { sv: "Välj en lista för {namn}, eller gör en ny.", en: "Choose a list for {namn}, or create a new one." },
  ingaListor: { sv: "Det finns inga listor du kan lägga till i än.", en: "There are no lists you can add to yet." },
  laggI: { sv: "Lägg i {lista}", en: "Add to {lista}" },
  enPost: { sv: "1 post", en: "1 item" },
  flerPoster: { sv: "{n} poster", en: "{n} items" },
  nyLista: { sv: "Ny lista", en: "New list" },
  namnPaListan: { sv: "Namn på listan", en: "List name" },
  skapaLista: { sv: "Skapa lista", en: "Create list" },
  // Samma ord som när en post byter namn utan rubrik (`namnSaknas` i `OpsBibliotek.jsx`), och samma svenska som `inmatningsfel` gav här förut.
  namnSaknas: { sv: "Rubriken saknas.", en: "The title is missing." },
};

/**
 * Ett ord ur `ORD_LISTVY` på vyns språk, med platshållarna (`{namn}`) ifyllda. Platshållarna fylls i ett svep, så att ett namn som självt innehåller "{lista}" står kvar som det skrevs.
 * @param {keyof typeof ORD_LISTVY} nyckel
 * @param {string} sprak
 * @param {Record<string, string | number>} [vard]
 */
function lo(nyckel, sprak, vard = {}) {
  return ordet(ORD_LISTVY, nyckel, sprak).replace(/\{(\w+)\}/g, (/** @type {string} */ hel, /** @type {string} */ n) => (Object.hasOwn(vard, n) ? String(vard[n]) : hel));
}

/**
 * Antalet poster i en lista, med rätt böjning: "1 post" eller "{n} poster".
 * @param {number} n
 * @param {string} sprak
 */
const antalPoster = (n, sprak) => (n === 1 ? lo("enPost", sprak) : lo("flerPoster", sprak, { n }));

/**
 * Kör appens `onSpara` och gör om dess tre sätt att säga nej (kastar, svarar `false`, avvisat löfte) till ETT kast med en text.
 *
 * ⛔ FELET VISAS (cllp/ops-framework#691). Den som anropar sätter `e.message` i vyn, så texten när `onSpara` saknas står på vyns språk. Före #691
 * stod den bara på svenska, och vakten `check-bibliotek-text` räknade den inte eftersom den stod i ett `throw`.
 *
 * @param {((inmatning: any) => void | boolean | Promise<void | boolean>) | undefined} onSpara
 * @param {Record<string, unknown>} inmatning
 * @param {string} felText Texten när appen svarar `false`.
 * @param {string} [sprak] Språket för texten när `onSpara` saknas. Förval svenska.
 * @returns {Promise<void>}
 */
export async function sparaOchVanta(onSpara, inmatning, felText, sprak = "sv") {
  if (typeof onSpara !== "function") throw new Error(lo("ejKopplad", sprak));
  const svar = await onSpara(inmatning);
  if (svar === false) throw new Error(felText);
}

/** @param {unknown} e */
const felText = (e) => (e instanceof Error && e.message ? e.message : String(e));

/**
 * Postens namn i en lista: ljudets rubrik (med datum när den saknas), annars rubriken, annars "Post" på vyns språk.
 * @param {import("../lib/bibliotek.js").Bibliotekspost} post
 * @param {string} sprak
 */
const postNamn = (post, sprak) => (arLjudpost(post) ? ljudRubrik(post, sprak) : trimSomRegeln(post.rubrik) || lo("post", sprak));

/**
 * Postens märke i en lista: länkens omslag och källa, annars typens ikon på sin platta.
 * @param {{ post: import("../lib/bibliotek.js").Bibliotekspost }} props
 */
function RadMark({ post }) {
  if (post.typ === "lank") return <LankMark post={post} />;
  return (
    <span aria-hidden="true" className={cx("flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full", plattKlass(post))}>
      <TypIkon post={post} />
    </span>
  );
}

/**
 * En lista: posterna i ordning, med dra, upp-/nedpil, ta bort och Lägg till för den som får ändra den.
 *
 * ⛔ ALLA ID I LISTAN SYNS (`losLista`): en post som tagits bort, eller som aldrig fanns på platsen, står kvar som en rad med "Finns inte längre" och en knapp att ta bort raden. En tom lista säger att den är tom.
 *
 * @param {object} props
 * @param {import("../lib/bibliotek.js").Bibliotekspost & { id: string }} props.lista
 * @param {ReadonlyArray<import("../lib/bibliotek.js").Bibliotekspost & { id: string }>} props.poster Platsens poster, de enda en lista läses mot.
 * @param {boolean} props.kanAndra Personen får ändra listan (`farAndra`).
 * @param {(inmatning: { id: string, typ: "lista", rubrik: string, poster: string[] }) => void | boolean | Promise<void | boolean>} [props.onSpara]
 * @param {(post: import("../lib/bibliotek.js").Bibliotekspost & { id: string }) => void} props.onOppnaPost
 */
export function ListaVisning({ lista, poster, kanAndra, onSpara, onOppnaPost }) {
  const sprak = useOpsSprak();
  const [lokal, setLokal] = useState(/** @type {string[] | null} */ (null));
  const [fel, setFel] = useState("");
  const [lagger, setLagger] = useState(false);
  const [sok, setSok] = useState("");
  const [dragId, setDragId] = useState(/** @type {string | null} */ (null));
  const [malId, setMalId] = useState(/** @type {string | null} */ (null));
  const dras = useRef(/** @type {string | null} */ (null));
  const kedja = useRef(/** @type {Promise<void>} */ (Promise.resolve()));
  const levande = useRef(true);
  const fokusEfter = useRef(/** @type {string | null} */ (null));
  const listRef = useRef(/** @type {HTMLOListElement | null} */ (null));

  const fran = Array.isArray(lista.poster) ? lista.poster : [];
  const idn = lokal ?? fran;
  const nyckel = fran.join(",");
  useEffect(() => {
    levande.current = true;
    return () => {
      levande.current = false;
    };
  }, []);
  // Värdens version av listan har kommit: den vinner över den optimistiska ordningen.
  useEffect(() => {
    setLokal(null);
  }, [nyckel]);
  useEffect(() => {
    const id = fokusEfter.current;
    if (!id) return;
    fokusEfter.current = null;
    const grepp = Array.from(listRef.current?.querySelectorAll("[data-lista-grepp]") ?? []).find((n) => n.getAttribute("data-lista-grepp") === id);
    if (grepp instanceof HTMLElement) grepp.focus();
  });

  const rader = losLista({ poster: idn }, poster);

  /**
   * Skriver en ny ordning eller ett nytt innehåll. Ritas om direkt; faller skrivningen rullas listan tillbaka och felet står kvar.
   * @param {string[]} nasta
   */
  function spara(nasta) {
    setFel("");
    setLokal(nasta);
    const jobb = kedja.current.then(async () => {
      try {
        await sparaOchVanta(onSpara, { id: lista.id, typ: "lista", rubrik: lista.rubrik, poster: nasta }, lo("ejSparad", sprak), sprak);
      } catch (e) {
        if (levande.current) {
          setLokal(null);
          setFel(felText(e));
        }
      }
    });
    kedja.current = jobb;
    return jobb;
  }

  /** @param {string} id @param {number} steg */
  function flytta(id, steg) {
    const nasta = flyttaId(idn, id, steg);
    if (nasta.join(",") === idn.join(",")) return;
    fokusEfter.current = id;
    void spara(nasta);
  }

  /** @param {EventTarget | null} nod */
  const radUr = (nod) => (nod instanceof Element ? nod.closest("[data-lista-rad]")?.getAttribute("data-lista-rad") ?? null : null);
  /**
   * Raden under pekaren. Med pekarfångst är händelsens mål listan, och då är punkten under fingret sanningen; utan (och i jsdom) är det målet.
   * @param {{ clientX: number, clientY: number, target: EventTarget | null }} e
   */
  const radUnder = (e) => {
    const viaPunkt = typeof document.elementFromPoint === "function" ? radUr(document.elementFromPoint(e.clientX, e.clientY)) : null;
    return viaPunkt ?? radUr(e.target);
  };
  const slutaDra = () => {
    dras.current = null;
    setDragId(null);
    setMalId(null);
  };

  // Sidan där posten landar, ur samma index som släppet sparar med (`flyttaFore`). `null` betyder att släppet inte flyttar något, och då ritas ingen linje.
  const malSida = dragId && malId ? flyttSida(idn, dragId, malId) : null;

  const kandidater = kandidaterForLista({ poster: idn }, poster);
  const sokta = filtreraBibliotek(kandidater, { sok });

  return (
    <div data-bibliotek-lista="" data-bibliotek-listvy="" className="flex min-w-0 flex-col gap-3">
      {kanAndra ? (
        <div className="flex flex-wrap items-center gap-2">
          <OpsButton variant="secondary" size="sm" onClick={() => { setSok(""); setLagger(true); }} disabled={idn.length >= MAX_LISTPOSTER}>
            <IKON_FOR.skapa size={16} aria-hidden="true" />
            {lo("laggTill", sprak)}
          </OpsButton>
          {idn.length >= MAX_LISTPOSTER ? <span className="text-meta text-ink-muted">{listaFullText(sprak)}</span> : null}
        </div>
      ) : null}
      {fel ? <p role="alert" data-bibliotek-lista-fel="" className="m-0 text-etikett text-danger wrap-anywhere">{fel}</p> : null}
      {rader.length === 0 ? (
        <p data-bibliotek-lista-tom="" className="m-0 text-etikett text-ink-secondary">
          {lo("tom", sprak)}{kanAndra ? lo("tomHint", sprak) : ""}
        </p>
      ) : (
        <ol
          ref={listRef}
          aria-label={lo("posterI", sprak, { namn: trimSomRegeln(lista.rubrik) || lo("listan", sprak) })}
          data-bibliotek-lista-rader=""
          className="m-0 flex list-none flex-col gap-2 p-0"
          onPointerDown={(e) => {
            if (!kanAndra || (e.button ?? 0) !== 0) return;
            const grepp = e.target instanceof Element ? e.target.closest("[data-lista-grepp]") : null;
            const id = grepp?.getAttribute("data-lista-grepp");
            if (!id) return;
            dras.current = id;
            setDragId(id);
            setMalId(null);
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // jsdom har ingen aktiv pekare. Proven skickar händelserna direkt till raderna.
            }
          }}
          onPointerMove={(e) => {
            if (!dras.current) return;
            const id = radUnder(e);
            setMalId(id && id !== dras.current ? id : null);
          }}
          onPointerUp={(e) => {
            const franId = dras.current;
            const tillId = radUnder(e) ?? malId;
            slutaDra();
            if (!franId || !tillId || franId === tillId) return;
            const nasta = flyttaFore(idn, franId, tillId);
            if (nasta.join(",") === idn.join(",")) return;
            fokusEfter.current = franId;
            void spara(nasta);
          }}
          onPointerCancel={slutaDra}
        >
          {rader.map((r, i) => {
            const namn = r.post ? postNamn(r.post, sprak) : r.skal === "lista" ? lo("enLista", sprak) : ordet(ORD_LISTRAD, "saknas", sprak);
            const sida = malId === r.id ? malSida : null;
            return (
              <li
                key={r.id}
                data-lista-rad={r.id}
                data-lista-saknas={r.post ? undefined : r.skal}
                data-lista-drar={dragId === r.id ? "" : undefined}
                data-lista-mal={malId === r.id ? "" : undefined}
                data-lista-mal-sida={sida ?? undefined}
                className={cx("relative flex min-w-0 items-center gap-2 rounded-lg border border-line bg-surface p-2", dragId === r.id && "opacity-60")}
              >
                {sida ? (
                  /* Linjen står mitt i mellanrummet (`gap-2`, 8 px) på den sida posten landar: 4 px hög, 6 px utanför raden. Absolut, så den tar ingen plats. */
                  <span
                    aria-hidden="true"
                    data-lista-linje={sida}
                    className={cx("pointer-events-none absolute inset-x-0 h-1 rounded-full bg-accent", sida === "fore" ? "-top-1.5" : "-bottom-1.5")}
                  />
                ) : null}
                {kanAndra ? (
                  <button
                    type="button"
                    data-lista-grepp={r.id}
                    aria-label={lo("flyttaGrepp", sprak, { namn, plats: i + 1, antal: rader.length })}
                    aria-keyshortcuts="ArrowUp ArrowDown"
                    onKeyDown={(e) => {
                      if (e.key === "ArrowUp") {
                        e.preventDefault();
                        flytta(r.id, -1);
                      } else if (e.key === "ArrowDown") {
                        e.preventDefault();
                        flytta(r.id, 1);
                      }
                    }}
                    className="flex size-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-md border-0 bg-transparent text-ink-muted hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <IKON_FOR.grepp size={18} aria-hidden="true" />
                  </button>
                ) : null}
                {r.post ? <Raden post={r.post} namn={namn} onOppnaPost={onOppnaPost} /> : (
                  <span data-lista-saknas-text="" className="min-w-0 flex-1 text-etikett text-ink-muted wrap-anywhere">
                    {ordet(ORD_LISTRAD, r.skal === "lista" ? "lista" : "saknas", sprak)}
                  </span>
                )}
                {kanAndra ? (
                  /* vantar-ej: listan ritas om direkt (setLokal) och rullas tillbaka med ett fel om skrivningen faller, se spara() */
                  <button
                    type="button"
                    data-lista-bort={r.id}
                    aria-label={r.post ? lo("taBortNamn", sprak, { namn }) : lo(r.skal === "lista" ? "taBortRaden" : "taBortSaknad", sprak)}
                    onClick={() => void spara(taBortPost(idn, r.id))}
                    className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-ink-muted hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <IKON_FOR.stang size={18} aria-hidden="true" />
                  </button>
                ) : null}
              </li>
            );
          })}
        </ol>
      )}

      <OpsModal
        open={lagger}
        onOpenChange={setLagger}
        title={lo("laggTillIListan", sprak)}
        size="sm"
        footer={<OpsButton variant="primary" onClick={() => setLagger(false)}>{lo("klar", sprak)}</OpsButton>}
      >
        <div data-bibliotek-lista-lagg="" className="flex min-w-0 flex-col gap-3">
          <OpsInput value={sok} onChange={setSok} type="search" ariaLabel={lo("sokPoster", sprak)} placeholder={lo("sokPlats", sprak)} />
          {kandidater.length === 0 ? (
            <p data-bibliotek-lista-inget="" className="m-0 text-etikett text-ink-secondary">{lo("ingetMer", sprak)}</p>
          ) : sokta.length === 0 ? (
            <p className="m-0 text-etikett text-ink-secondary">{lo("ingetMatchar", sprak, { sok })}</p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {sokta.map((p) => (
                <li key={p.id} className="flex min-w-0 items-center gap-2" data-lista-kandidat={p.id}>
                  <RadMark post={p} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-etikett text-ink">{postNamn(p, sprak)}</span>
                    <span className="text-meta tracking-wide text-ink-muted uppercase">{typEtikett(p, sprak)}</span>
                  </span>
                  {/* vantar-ej: posten läggs i listan direkt (setLokal) och rullas tillbaka med ett fel om skrivningen faller, se spara() */}
                  <OpsButton
                    variant="secondary"
                    size="sm"
                    ariaLabel={lo("laggTillNamn", sprak, { namn: postNamn(p, sprak) })}
                    onClick={() => {
                      try {
                        const { poster: nasta, andrad } = laggTillPost(idn, p.id, sprak);
                        if (andrad) void spara(nasta);
                      } catch (e) {
                        setFel(felText(e));
                      }
                    }}
                  >
                    {lo("laggTill", sprak)}
                  </OpsButton>
                </li>
              ))}
            </ul>
          )}
        </div>
      </OpsModal>
    </div>
  );
}

/**
 * Innehållet i en rad som finns: märke, namn och typ. En musiklänk är en länk som öppnar låten direkt, allt annat öppnar posten.
 *
 * @param {{ post: import("../lib/bibliotek.js").Bibliotekspost & { id: string }, namn: string, onOppnaPost: (post: any) => void }} props
 */
function Raden({ post, namn, onOppnaPost }) {
  const sprak = useOpsSprak();
  const innehall = (
    <>
      <RadMark post={post} />
      <span className="flex min-w-0 flex-1 flex-col text-left">
        <span className="truncate text-etikett font-medium text-ink">{namn}</span>
        <span data-bibliotek-typ="" className="text-meta tracking-wide text-ink-muted uppercase">{typEtikett(post, sprak)}</span>
      </span>
    </>
  );
  const klass = "flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-md border-0 bg-transparent p-0 text-left no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
  if (oppnasDirekt(post)) {
    return (
      <a href={post.url} target="_blank" rel="noopener noreferrer" data-lista-oppna="lank" aria-label={lo("oppnaNamn", sprak, { namn })} className={klass}>
        {innehall}
      </a>
    );
  }
  return (
    <button type="button" data-lista-oppna="post" aria-label={lo("oppnaNamn", sprak, { namn })} onClick={() => onOppnaPost(post)} className={klass}>
      {innehall}
    </button>
  );
}

/**
 * "Lägg i lista" ur en posts meny: välj en av listorna personen får ändra, eller gör en ny med posten i.
 *
 * ⛔ SVARET SYNS. Lyckat ger en rad ("Lagd i …", "Ligger redan i …", "Listan … är gjord"), misslyckat står orsaken kvar i rutan och ingenting är hälften gjort. Ligger posten redan i listan skrivs inget.
 *
 * @param {object} props
 * @param {import("../lib/bibliotek.js").Bibliotekspost & { id: string }} props.post Posten som ska läggas i en lista.
 * @param {ReadonlyArray<import("../lib/bibliotek.js").Bibliotekspost & { id: string }>} props.listor Listorna personen får ändra (`listorAttLaggaI`).
 * @param {(inmatning: Record<string, unknown>) => void | boolean | Promise<void | boolean>} [props.onSpara]
 * @param {(text: string) => void} props.onKlar
 */
export function LaggILista({ post, listor, onSpara, onKlar }) {
  const sprak = useOpsSprak();
  const [namn, setNamn] = useState("");
  const [pagar, setPagar] = useState(false);
  const [fel, setFel] = useState("");
  const upptagen = useRef(false);
  const levande = useRef(true);
  useEffect(() => {
    levande.current = true;
    return () => {
      levande.current = false;
    };
  }, []);

  /**
   * @param {Record<string, unknown>} inmatning
   * @param {string} klartext
   */
  async function kor(inmatning, klartext) {
    if (upptagen.current) return;
    upptagen.current = true;
    setFel("");
    setPagar(true);
    try {
      await sparaOchVanta(onSpara, inmatning, lo("ejSparad", sprak), sprak);
      if (levande.current) onKlar(klartext);
    } catch (e) {
      if (levande.current) setFel(felText(e));
    } finally {
      upptagen.current = false;
      if (levande.current) setPagar(false);
    }
  }

  /** @param {import("../lib/bibliotek.js").Bibliotekspost & { id: string }} lista */
  function laggI(lista) {
    let svar;
    try {
      svar = laggTillPost(Array.isArray(lista.poster) ? lista.poster : [], post.id, sprak);
    } catch (e) {
      setFel(felText(e));
      return;
    }
    if (!svar.andrad) {
      onKlar(lo("liggerRedan", sprak, { namn: postNamn(post, sprak), lista: lista.rubrik }));
      return;
    }
    // ⛔ Löftet lämnas tillbaka (0.129.0, cllp/lifehub.app#217), så att knappen "Lägg i <lista>" som tryckts visar snurra medan listan sparas.
    return kor({ id: lista.id, typ: "lista", rubrik: lista.rubrik, poster: svar.poster }, lo("lagdI", sprak, { namn: postNamn(post, sprak), lista: lista.rubrik }));
  }

  function skapaNy() {
    const rubrik = trimSomRegeln(namn);
    // Ett tomt namn är det enda fel en person kan göra här (fältet tar inte fler tecken än taket), och det får ordet på vyns språk. Resten av `inmatningsfel` är svensk och riktad till appen.
    if (!rubrik) {
      setFel(lo("namnSaknas", sprak));
      return;
    }
    const inm = { typ: "lista", rubrik, poster: [post.id] };
    const f = inmatningsfel(inm);
    if (f) {
      setFel(f);
      return;
    }
    void kor(inm, lo("listanGjord", sprak, { lista: rubrik, namn: postNamn(post, sprak) }));
  }

  return (
    <div data-bibliotek-laggilista="" className="flex min-w-0 flex-col gap-4">
      <p className="m-0 text-etikett text-ink-secondary">{lo("valjLista", sprak, { namn: postNamn(post, sprak) })}</p>
      {listor.length === 0 ? (
        <p data-bibliotek-laggilista-inga="" className="m-0 text-etikett text-ink-muted">{lo("ingaListor", sprak)}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {listor.map((l) => (
            <li key={l.id}>
              <OpsButton variant="secondary" disabled={pagar} ariaLabel={lo("laggI", sprak, { lista: l.rubrik })} onClick={() => laggI(l)}>
                {l.rubrik}
                {" · "}
                {antalPoster(l.poster?.length ?? 0, sprak)}
              </OpsButton>
            </li>
          ))}
        </ul>
      )}
      <OpsField label={lo("nyLista", sprak)} error={fel || undefined}>
        <div className="flex min-w-0 items-start gap-2">
          <div className="min-w-0 flex-1">
            <OpsInput value={namn} onChange={setNamn} maxLength={MAX_BIBLIOTEKRUBRIK} tal={false} placeholder={lo("namnPaListan", sprak)} />
          </div>
          <OpsButton variant="primary" busy={pagar} onClick={skapaNy}>{lo("skapaLista", sprak)}</OpsButton>
        </div>
      </OpsField>
    </div>
  );
}

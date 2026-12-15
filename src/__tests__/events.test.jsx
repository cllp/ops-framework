import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { urgency, splitTodayUpcoming } from "../lib/events.js";
import { OpsEventList } from "../components/OpsEventList.jsx";

const h = (id, daysLeft, extra = {}) => ({ id, title: id, daysLeft, ...extra });

describe("bradska", () => {
  it("skiljer försenat, nu, framåt och odaterat", () => {
    expect(urgency(h("a", -2))).toBe("forsenat");
    expect(urgency(h("b", 0))).toBe("pagar");
    expect(urgency(h("c", 3))).toBe("framat");
    expect(urgency(h("d", null))).toBe("odaterat");
  });

  /**
   * ⛔ Felet den här raden finns för, och det är ett vi redan haft i bolag-ops:
   * ett intervall man står mitt i (dag 15-20, och det är den 16:e) räknades mot
   * sin första dag och blev "passerat". Raden sade att något skulle gjorts igår
   * när det i själva verket var dags nu.
   */
  it("räknar ett pågående intervall som nu, inte som passerat", () => {
    expect(urgency(h("lon", -1, { pagar: true }))).toBe("pagar");
  });

  it("tål att sakna fält utan att kasta", () => {
    expect(urgency(/** @type {any} */ (null))).toBe("odaterat");
    expect(urgency(/** @type {any} */ ({ id: "x", title: "x" }))).toBe("odaterat");
  });
});

describe("delaIdagKommande", () => {
  it("lägger försenat i Idag och odaterat i Kommande", () => {
    const { today, upcoming, forsenat } = splitTodayUpcoming([h("sent", -3), h("nu", 0), h("snart", 2), h("nagon-gang", null)]);

    // ⛔ Försenat ligger i Idag, inte i en egen tredje hink: det kräver dig just
    // nu, och en egen flik hade gömt det bakom ett klick.
    expect(today.map((x) => x.id)).toEqual(["sent", "nu"]);

    // ⛔ Odaterat i Kommande: det kräver dig inte idag, och lägger man det i
    // Idag slutar den siffran svara på "hur mycket måste jag göra nu".
    expect(upcoming.map((x) => x.id)).toEqual(["snart", "nagon-gang"]);

    expect(forsenat).toBe(1);
  });

  it("klarar tom och saknad lista", () => {
    expect(splitTodayUpcoming([])).toEqual({ today: [], upcoming: [], forsenat: 0 });
    expect(splitTodayUpcoming(/** @type {any} */ (undefined)).today).toEqual([]);
  });
});

describe("OpsEventList", () => {
  it("skriver ut ordet för försenat, inte bara färgen", () => {
    // ⛔ En färg går inte att läsa upp och är osynlig för var tjugonde man.
    // ⛔ 0.323.0 (lifehub.app#1346): ordet står för skärmläsaren före hur sent, i meta-raden, och delen är röd. Inget märke.
    render(<OpsEventList events={[h("moms", -2, { when: "För 2 dagar sedan" })]} />);
    const ord = screen.getByText("Försenat:");
    expect(ord).toHaveClass("sr-only");
    expect(ord.closest("[data-meta]")).toHaveClass("text-danger");
    expect(ord.closest("[data-meta]")?.textContent).toBe("Försenat: För 2 dagar sedan");
  });

  it("låter appen skriva sitt eget språk men inte ta bort ordet", () => {
    render(<OpsEventList events={[h("moms", -2)]} labels={{ forsenat: "Overdue" }} />);
    expect(screen.getByText("Overdue")).toBeInTheDocument();
  });

  it("ger varje länk ett eget namn för skärmläsare", () => {
    // ⛔ "Öppna" tio gånger i rad säger ingenting uppläst.
    render(<OpsEventList events={[h("ett", 1, { url: "/a" }), h("tva", 2, { url: "/b" })]} />);
    expect(screen.getByRole("link", { name: "Öppna ett" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Öppna tva" })).toBeInTheDocument();
  });

  it("visar urlLabel och uppdaterad i headern i stället för Öppna", () => {
    render(
      <OpsEventList
        events={[h("fix", 1, { url: "/x/183", urlLabel: "#183", updatedAt: "2026-09-18" })]}
      />,
    );
    const lank = screen.getByRole("link", { name: "#183 fix" });
    expect(lank).toHaveTextContent("#183");
    expect(screen.getByText("2026-09-18")).toBeInTheDocument();
    expect(screen.queryByText("Öppna")).toBeNull();
  });

  it("låter titeln stå för sig, inte i samma rad som detaljerna", () => {
    /*
     * ⛔ Regression, och den upptäcktes bara för att CP skickade en skärmbild.
     *
     * Titeln låg i samma flexrad som rollbadge, brådskemärke och datum, med
     * `flex-1`. Mätt i Chromium vid 390 px fick den 178 till 196 px, alltså under
     * halva skärmen, och "Attest större leverantörsfakturor" bröts i tre rader à
     * två ord medan halva raden stod tom.
     *
     * jsdom kör ingen CSS och kan inte mäta bredder, så provet kan inte se felet.
     * Det kan däremot se STRUKTUREN som orsakade det: ligger titeln i samma
     * element som datumet konkurrerar de om bredden igen. Beviset för bredden är
     * mätningen i mätbygget; det här är golvet som gör att strukturen inte kan
     * falla tillbaka obemärkt.
     */
    render(<OpsEventList events={[h("lang", 3, { when: "Om 2 veckor (2026-09-30)", role: <span>Du</span> })]} />);
    const title = screen.getByText("lang");
    const when = screen.getByText("Om 2 veckor (2026-09-30)");

    // ⛔ Detaljraden hittas via `closest("div")` från datumet och inte som
    // `li`:s första barn. Provet sade förut `title.parentElement === li`, vilket
    // var sant ända till chevronkolumnen lade en kolumn mellan dem: det gick
    // rött av en ren strukturändring medan felet det bevakar var oförändrat.
    // Ett prov som är rött av fel anledning slutar man läsa.
    // ⛔ 0.323.0 (lifehub.app#1346): detaljerna är radens meta-rad (`OpsListrad`), och titeln står på raden ovanför.
    const metaRow = /** @type {HTMLElement} */ (when.closest("[data-listrad-meta]"));

    // Titeln får inte ligga i detaljraden, för då konkurrerar de om bredden igen.
    expect(metaRow.contains(title)).toBe(false);
    // Och de ska vara syskon, alltså två rader i samma kolumn. Låg titeln någon
    // annanstans i trädet vore provet grönt utan att layouten var rätt.
    expect(title.closest("[data-titel]")?.parentElement).toBe(metaRow.parentElement);
  });

  it("visar slaget bredvid rollen, som två olika upplysningar", () => {
    // ⛔ Rollen säger VEM, slaget säger VAD FÖR SORTS SAK. Bär raden bara det
    // ena går det att filtrera på typ utan att kunna se vilken typ en rad har,
    // alltså utan att kunna kontrollera sitt eget filter.
    render(<OpsEventList events={[h("moms", 3, { role: <span>Förfaller</span>, kind: "Pengar" })]} />);
    expect(screen.getByText("Förfaller")).toBeInTheDocument();
    expect(screen.getByText("Pengar")).toBeInTheDocument();
  });

  it("ritar slaget som text och inte som ett tredje färgat märke", () => {
    // ⛔ Raden bär redan en rollbadge och ibland ett brådskemärke. Ett tredje
    // piller gör den till ett klistermärkesalbum, och då vet ögat inte längre
    // vilket märke som betyder mest. Brådskan är det enda som får larma.
    // ⛔ 0.323.0 (lifehub.app#1346): inte heller brådskan är ett märke längre. Den står i rött i meta-raden, med ordet.
    const { container } = render(<OpsEventList events={[h("moms", -2, { kind: "Pengar" })]} />);
    const kind = screen.getByText("Pengar");
    expect(kind.className).not.toMatch(/rounded-full/);
    expect(screen.getByText("Försenat").className).not.toMatch(/rounded-full/);
    expect(screen.getByText("Försenat")).toHaveClass("text-danger");
    expect(container.querySelector("[data-listrad] .rounded-full:not([data-listrad-kant])")).toBeNull();
  });

  it("fäller ut detaljer på den rad som har dem", () => {
    render(
      <OpsEventList
        events={[h("moms", 3, { details: <p>Redovisas via e-tjänsten</p> })]}
      />,
    );

    const button = screen.getByRole("button", { name: "Visa detaljer för moms" });
    expect(button.getAttribute("aria-expanded")).toBe("false");

    // ⛔ Panelen finns i DOM:en hela tiden och styrs med `hidden`. Därför räcker
    // det inte att leta efter texten: den hittas även hopfälld. Provet läser
    // `hidden` på det element `aria-controls` pekar på, alltså samma väg som en
    // skärmläsare tar.
    const panel = () => document.getElementById(/** @type {string} */ (button.getAttribute("aria-controls")));
    expect(panel()?.hidden).toBe(true);

    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(panel()?.hidden).toBe(false);
    expect(screen.getByText("Redovisas via e-tjänsten")).toBeInTheDocument();
  });

  it("ger ingen chevron till en rad utan detaljer", () => {
    // ⛔ En pil som inte öppnar något är ett löfte som inte infrias, och den som
    // tryckt en gång utan att något hände slutar lita på de andra pilarna.
    render(<OpsEventList events={[h("ett", 1, { details: <p>d</p> }), h("tva", 2)]} />);
    expect(screen.getByRole("button", { name: "Visa detaljer för ett" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Visa detaljer för tva" })).toBeNull();
  });

  it("ritar varje händelse som en egen rad, utan avdelare och utan kort runt varje", () => {
    // ⛔ Inkorg-mönstret: gap-3 mellan OpsCard. En ul.divide-y i ett ytterkort
    // var felet på bolag-ops Idag ("kräver dig nu").
    // ⛔ 0.323.0 (lifehub.app#1346): raderna står i EN yta (`OpsListradLista`) med luft och utan streck, en `OpsListrad` per händelse.
    // Inget streck mellan dem, och inget kort runt varje.
    const { container } = render(<OpsEventList events={[h("a", 1, { when: "Idag" }), h("b", 2, { when: "I morgon" })]} />);
    const list = container.querySelector("ul");
    expect(list?.className).toMatch(/gap-0\.5/);
    expect(list?.className).not.toMatch(/divide-y/);
    expect(container.querySelectorAll("ul > li[data-listrad]")).toHaveLength(2);
  });

  it("släpper igenom slagets vänsterkant till kortet", () => {
    /*
     * ⛔ CP 2026-09-22: "Matt vänsterkant per slag (Uppgift / Påminnelse /
     * Faktum) som SS left accent."
     *
     * ⛔ KANTEN BYGGS INTE HÄR, DEN SLÄPPS IGENOM. `OpsCard` har haft den hela
     * tiden. Listan gjorde den bara inte nåbar, så varje yta som ville visa
     * slaget som en kant hade fått rita sin egen, och då hade tre ytor haft tre
     * kanter som nästan var lika.
     */
    const { container } = render(
      <OpsEventList events={[h("a", 1, { when: "Idag", edge: 2, edgeLabel: "Påminnelse" })]} />,
    );
    // ⛔ 0.323.0 (lifehub.app#1346): kanten är en smal list i raden (`OpsListrad`), inte en ram på ett kort.
    const kanten = container.querySelector("ul > li [data-listrad-kant]");
    expect(kanten).toHaveClass("bg-identity-2", "w-0.75");
    // ⛔ Och ordet följer med. En färg utan ord säger ingenting till den som
    // inte lärt sig koden, och `OpsCard` kastar hellre än att rita den.
    expect(screen.getByText("Påminnelse")).toBeInTheDocument();
  });

  it("kastar när kanten saknar sitt ord", () => {
    /*
     * ⛔ REGELN BOR I `OpsCard` OCH PROVAS HÄR ÄNDÅ, för det är genom listan
     * appen faktiskt når den. Ett prov bara på kortet hade lämnat vägen hit
     * obevakad, och det är vägen som används.
     */
    const tyst = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect(() => render(<OpsEventList events={[h("a", 1, { when: "Idag", edge: 2 })]} />)).toThrow(/edgeLabel/);
    } finally {
      tyst.mockRestore();
    }
  });

  it("reserverar ingen chevronkolumn, inte ens när en rad kan fällas ut (0.32.1)", () => {
    // ⛔ Kolumnen var 44 px av en 390 px bred telefon och togs från titeln: 251 px mot SS 301
    // (CP 2026-09-30 08:04, "Matchar inte det vi har i SessionStudio"). Före 0.32.1 fanns den
    // när någon rad hade detaljer. Nu är knappen absolut och tar ingen bredd. Bredden i sig
    // mäts i en riktig webbläsare (check-skalyta avsnitt 25); här provas bara formen.
    // ⛔ 0.323.0 (lifehub.app#1346): pilen står i radens högra kluster igen, i en rad och inte i ett kort. Titeln kortas med en ellips, så
    // pilen tar ingen rad från den.
    const { container } = render(<OpsEventList events={[h("ett", 1), h("tva", 2)]} />);
    expect(container.querySelectorAll(".w-11")).toHaveLength(0);
    expect(container.querySelector("[data-listrad-pil]")).toBeNull();

    const { container: withDetails } = render(<OpsEventList events={[h("tre", 1, { details: <p>d</p> })]} />);
    expect(withDetails.querySelectorAll(".w-11")).toHaveLength(0);
    const knapp = withDetails.querySelector("button[aria-expanded]");
    expect(knapp).not.toBeNull();
    expect(knapp?.hasAttribute("data-listrad-pil")).toBe(true);
    expect(withDetails.querySelector("[data-titel] .truncate")).not.toBeNull();
  });

  it("skriver deadline som eget faktum, inte som en del av brådskan", () => {
    // ⛔ CP: "Om det finns en deadline på aktiviteten så skriv det."
    //
    // `when` säger hur långt bort något är, `deadline` vilken dag. Två olika
    // fakta, och båda behövs: det ena svarar på "måste jag nu", det andra på
    // "vad skriver jag in i kalendern".
    render(<OpsEventList events={[h("moms", 14, { when: "Om 2 veckor", deadline: "Förfaller 2026-09-30" })]} />);
    expect(screen.getByText("Om 2 veckor")).toBeInTheDocument();
    expect(screen.getByText("Förfaller 2026-09-30")).toBeInTheDocument();
  });

  it("håller när och deadline i samma element så de inte wrappar isär", () => {
    // ⛔ Som syskon direkt i flexraden kan datumet hamna på egen rad under
    // rollbadgen, där det läses som ett tredje obesläktat fält i stället för
    // som samma upplysning ur ett annat håll.
    render(
      <OpsEventList events={[h("moms", 14, { role: <span>Förfaller</span>, when: "Om 2 veckor", deadline: "2026-09-30" })]} />,
    );
    // ⛔ 0.323.0 (lifehub.app#1346): när och deadline är två delar i radens meta-rad, i den ordningen, och raden bryter aldrig.
    const when = screen.getByText("Om 2 veckor");
    const deadline = screen.getByText("2026-09-30");
    const raden = /** @type {HTMLElement} */ (when.closest("[data-listrad-meta]"));
    expect(raden.contains(deadline)).toBe(true);
    expect(when.compareDocumentPosition(deadline) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(raden).toHaveClass("truncate");
    const klustret = /** @type {HTMLElement} */ (when.closest("[data-meta]"));

    // ⛔ DEN HÄR RADEN ÄR HELA PROVET, och första versionen saknade den.
    //
    // Den nöjde sig med att de två har samma förälder, och det är sant både när
    // de sitter i ett eget kluster och när de ligger platt i detaljraden: då är
    // den gemensamma föräldern bara detaljraden i stället. Planterade jag felet
    // blev provet grönt.
    //
    // Klustret måste alltså vara ETT ELEMENT SNÄVARE än raden, och det syns på
    // att rollbadgen ligger utanför det.
    expect(klustret.contains(screen.getByText("Förfaller"))).toBe(false);
    expect(klustret.contains(deadline)).toBe(false);
  });

  it("ritar appens åtgärd på raden och förklaringen en gång för listan", () => {
    // ⛔ Ramverket RITAR åtgärden och tolkar den aldrig. Provet skickar in en
    // knapp och kontrollerar att den kommer fram och fungerar, inte vad den gör.
    const rows = [];
    render(
      <OpsEventList
        events={[h("lon", 3, { atgard: <button onClick={() => rows.push("lon")}>Bocka av</button> }), h("faktura", 5)]}
        actionHint="Bara påminnelser går att bocka av."
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Bocka av" }));
    expect(rows).toEqual(["lon"]);

    // ⛔ EN gång, inte en gång per rad utan knapp. Tre identiska meningar under
    // varandra mättes fram som en tredjedel längre lista i bolag-ops Idag, och
    // en rad som säger samma sak som raden ovanför slutar läsas.
    expect(screen.getAllByText("Bara påminnelser går att bocka av.")).toHaveLength(1);
  });

  it("lämnar en lista utan åtgärder precis som förut", () => {
    /*
     * ⛔ Platsen ritas bara när raden har något att lägga där. Annars betalar
     * varje befintlig lista marginal för en gest som inte finns, och det felet
     * har komponenten redan gjort en gång med titeln som fick 178 px.
     *
     * ⛔ FÖRSTA VERSIONEN AV DET HÄR PROVET MÄTTE FEL SAK. Den räknade knappar,
     * och en tom `div` innehåller inga knappar: planterade jag felet, alltså
     * lät platsen ritas alltid, stod provet grönt. Nu letar det efter TOMMA
     * element, vilket är precis vad den onödiga platsen är.
     */
    // ⛔ `when` på båda raderna med flit: utan den är detaljraden tom av egna
    // skäl, och då hade provet fällt på något det inte handlar om.
    const { container } = render(<OpsEventList events={[h("a", 1, { when: "I morgon" }), h("b", 2, { when: "Om 2 dagar" })]} />);
    const empty = [...container.querySelectorAll("li *")].filter((e) => !e.children.length && !e.textContent.trim());
    expect(empty).toHaveLength(0);
  });

  it("kastar när några rader går att göra något åt och listan inte säger vilka", () => {
    /*
     * ⛔ DET HÄR ÄR LÖFTET, INTE EN ARTIGHET.
     *
     * En lista där vissa rader går att göra något åt och andra ser likadana ut
     * lär användaren att trycka på måfå, och den som tryckt förgäves en gång
     * slutar lita på hela listan, också de rader där knappen fanns.
     */
    const tyst = () => render(<OpsEventList events={[h("lon", 3, { atgard: <button>Bocka av</button> }), h("stum", 5)]} />);
    expect(tyst).toThrow(/actionHint/);
  });

  it("kräver ingen förklaring när ALLA rader har en åtgärd", () => {
    // ⛔ Då finns ingen tyst rad att undra över, och ett krav som larmar utan
    // att det finns något att larma på lär man sig att kringgå.
    const all = () =>
      render(
        <OpsEventList
          events={[h("a", 1, { atgard: <button>Ett</button> }), h("b", 2, { atgard: <button>Två</button> })]}
        />,
      );
    expect(all).not.toThrow();
  });

  it("visar det tomma läget i stället för en tom lista", () => {
    // ⛔ Tom lista och "allt är gjort" ser likadana ut i markup och betyder
    // motsatta saker.
    render(<OpsEventList events={[]} empty={<p>Inget brinner</p>} />);
    expect(screen.getByText("Inget brinner")).toBeInTheDocument();
  });
});

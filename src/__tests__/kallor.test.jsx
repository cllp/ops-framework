import { describe, it, expect, vi } from "vitest";
import { render, renderHook, screen, waitFor } from "@testing-library/react";
import { skapaKallregister, NOTISPRIO } from "../lib/kallor.js";
import { useKallor } from "../data/useKallor.jsx";
import { defineModule } from "../lib/modul.js";
import { OpsModulHandelser } from "../components/OpsModulHandelser.jsx";
import { OpsModulHjalp } from "../components/OpsModulHjalp.jsx";
import { OpsModulKataloger, anvandsIModuler } from "../components/OpsModulKataloger.jsx";
import { OpsInstallningar } from "../components/OpsInstallningar.jsx";

/**
 * Fas 3: källkontraktet och registret (#129).
 *
 * ⛔ FORMEN PRÖVAS VID ANROPET, inte vid uppstart, och proven speglar det.
 * Vad en källa RETURNERAR går inte att veta förrän den anropats, och ett prov
 * som låtsades annat hade mätt ett skydd som inte finns.
 */

const GRUPP = { groupId: "bolaget" };

/** @param {Record<string, Function>} kallor @param {string} [id] */
const modul = (kallor, id = "liv") =>
  defineModule({ id, namn: { sv: "Liv" }, nav: [], routes: [], samlingar: [], kallor, skapar: [], hubb: null });

describe("registret byggs bara av byggda moduler", () => {
  it("avvisar ett rått manifest, eftersom det inte gått genom valideringen", () => {
    expect(() => skapaKallregister([/** @type {any} */ ({ id: "liv", kallor: {} })])).not.toThrow();
    expect(() => skapaKallregister([/** @type {any} */ ({ namn: "Liv" })])).toThrow(/inte en byggd modul/);
  });

  it("avvisar något som inte är en lista, och säger vad en app utan moduler skickar", () => {
    expect(() => skapaKallregister(/** @type {any} */ (null))).toThrow(/tomhet är ett svar/);
  });

  it("en app utan moduler ger ett register med tomma ytor", async () => {
    const r = skapaKallregister([]);
    expect(await r.handelser(GRUPP)).toEqual([]);
    expect(r.modulerFor("handelser")).toEqual([]);
  });
});

describe("varje anrop bär exakt en grupp", () => {
  const r = () => skapaKallregister([modul({ handelser: async () => [] })]);

  it("avvisar en fråga utan groupId, i körtid och inte bara i typen", async () => {
    await expect(r().handelser(/** @type {any} */ ({}))).rejects.toThrow(/groupId krävs/);
  });

  it("skickar frågan vidare oförändrad till modulen", async () => {
    const handelser = vi.fn(async () => []);
    await skapaKallregister([modul({ handelser })]).handelser({ groupId: "bolaget", sedan: "2026-01-01" });
    expect(handelser).toHaveBeenCalledWith({ groupId: "bolaget", sedan: "2026-01-01" });
  });

  /*
   * ⛔ 0.35.0 (#190): EN MODUL SOM SVARAR MED EN ANNAN GRUPPS RAD HAR LÄST FÖRBI
   * DEN AKTIVA. Frågan gällde en grupp, och en rad som säger sig tillhöra en
   * annan visas inte. Provet visar först att raden går igenom när gruppen
   * stämmer, så att det röda utfallet inte är ett formfel av annat slag.
   */
  it("⛔ en rad som bär en annan grupp än frågans kastar, och felet namnger modulen", async () => {
    const rad = (/** @type {string} */ groupId) => ({ id: "h1", title: "Attest", daysLeft: 1, groupId });
    const ratt = await skapaKallregister([modul({ handelser: async () => [rad("bolaget")] })]).handelser(GRUPP);
    expect(ratt.map((x) => x.id)).toEqual(["h1"]);
    await expect(skapaKallregister([modul({ handelser: async () => [rad("privat")] })]).handelser(GRUPP)).rejects.toThrow(/modulen "liv".*groupId "privat"/);
  });
});

describe("raderna granskas när de kommer, och felet namnger modulen", () => {
  /** @param {string} yta @param {any} rad */
  const svar = (yta, rad) => skapaKallregister([modul({ [yta]: async () => [rad] })])[yta](GRUPP);

  it("en händelse utan id fälls", async () => {
    await expect(svar("handelser", { title: "Utan id", daysLeft: 0 })).rejects.toThrow(/saknar id/);
  });

  it("en händelse utan daysLeft fälls, med skillnaden mot null utskriven", async () => {
    await expect(svar("handelser", { id: "a", title: "T" })).rejects.toThrow(/Skriv null för odaterat/);
  });

  it("en sökträff utan titel fälls", async () => {
    await expect(svar("sok", { id: "a" })).rejects.toThrow(/saknar titel/);
  });

  it("en hjälptext som är en sträng fälls", async () => {
    await expect(svar("hjalp", { titel: "Rubrik", text: "Text" })).rejects.toThrow(/hjalp/);
  });

  it("en notis med påhittad prio fälls, med de giltiga uppräknade", async () => {
    await expect(svar("notiser", { id: "a", titel: "T", prio: "panik" })).rejects.toThrow(/Giltiga: hog, normal, lag/);
  });

  it("en widget utan vy fälls", async () => {
    await expect(svar("widgets", { id: "a", titel: { sv: "Kort" } })).rejects.toThrow(/saknar vy/);
  });

  it("en katalog med trasiga kategorier fälls av katalogmotorn, inte av en kopia här", async () => {
    await expect(svar("kataloger", { id: "sorter", namn: { sv: "Sorter" }, kategorier: [{ id: "x" }] })).rejects.toThrow(/kategorier/);
  });

  it("felet säger vilken modul det gäller", async () => {
    const r = skapaKallregister([modul({ sok: async () => [{ id: "a" }] }, "ekonomi")]);
    await expect(r.sok(GRUPP)).rejects.toThrow(/"ekonomi"/);
  });

  it("en notis utan prio får normal, i stället för att fällas", async () => {
    const rader = await svar("notiser", { id: "a", titel: "T" });
    expect(rader[0].prio).toBe("normal");
    expect(NOTISPRIO).toContain("normal");
  });
});

describe("en utebliven retur är ett fel, inte tomhet", () => {
  it("undefined fälls med skillnaden utskriven", async () => {
    const r = skapaKallregister([modul({ handelser: async () => undefined })]);
    await expect(r.handelser(GRUPP)).rejects.toThrow(/Noll rader skrivs som \[\]/);
  });

  it("en tom lista är ett giltigt svar", async () => {
    const r = skapaKallregister([modul({ handelser: async () => [] })]);
    expect(await r.handelser(GRUPP)).toEqual([]);
  });
});

describe("registret stämplar modulen på raden", () => {
  it("sätter modulId, och tar det inte från raden", async () => {
    const r = skapaKallregister([modul({ sok: async () => [{ id: "a", titel: "T", modulId: "nagon-annan" }] }, "ekonomi")]);
    expect((await r.sok(GRUPP))[0].modulId).toBe("ekonomi");
  });

  it("frågar modulerna i registreringsordning", async () => {
    const r = skapaKallregister([
      modul({ sok: async () => [{ id: "1", titel: "Ett" }] }, "ekonomi"),
      modul({ sok: async () => [{ id: "2", titel: "Tva" }] }, "liv"),
    ]);
    expect((await r.sok(GRUPP)).map((x) => x.modulId)).toEqual(["ekonomi", "liv"]);
  });

  it("hoppar över moduler som inte fyller ytan, utan att fälla dem", async () => {
    const r = skapaKallregister([modul({}, "tyst"), modul({ sok: async () => [{ id: "1", titel: "Ett" }] }, "ekonomi")]);
    expect(r.modulerFor("sok")).toEqual(["ekonomi"]);
    expect((await r.sok(GRUPP)).length).toBe(1);
  });
});

describe("useKallor skiljer på de tre tillstånden", () => {
  /*
   * ⛔ DET HÄR PROVET SAKNADES, OCH SVEPET VISADE DET. `tomt` utan sin
   * laddar-kontroll överlevde, eftersom komponenterna ritar spinnern på
   * `laddar` och aldrig hinner läsa `tomt` under tiden. En app som läser
   * `tomt` utan att först läsa `laddar` hade skrivit "allt är gjort" medan
   * hämtningen pågick, och det är exakt det fältet finns för att förhindra.
   */
  it("tomt är falskt medan hämtningen pågår, inte sant för att listan är tom", async () => {
    const r = skapaKallregister([modul({ handelser: async () => [] })]);
    const { result } = renderHook(() => useKallor(r, "handelser", GRUPP));
    expect(result.current.laddar).toBe(true);
    expect(result.current.tomt).toBe(false);
    await waitFor(() => expect(result.current.laddar).toBe(false));
    expect(result.current.tomt).toBe(true);
  });

  it("tomt är falskt när källan felade, eftersom ett fel inte är tomhet", async () => {
    const r = skapaKallregister([modul({ handelser: async () => [{ title: "Utan id", daysLeft: 0 }] })]);
    const { result } = renderHook(() => useKallor(r, "handelser", GRUPP));
    await waitFor(() => expect(result.current.fel).toBeTruthy());
    expect(result.current.tomt).toBe(false);
  });

  it("utan register laddar den, i stället för att påstå tomhet", () => {
    const { result } = renderHook(() => useKallor(null, "handelser", GRUPP));
    expect(result.current.laddar).toBe(true);
    expect(result.current.tomt).toBe(false);
    expect(result.current.fyller).toEqual([]);
  });
});

describe("Händelseytan läser ur registret", () => {
  it("ritar modulens rader", async () => {
    const r = skapaKallregister([modul({ handelser: async () => [{ id: "a", title: "Deklaration", daysLeft: 3 }] })]);
    render(<OpsModulHandelser register={r} fraga={GRUPP} />);
    await waitFor(() => expect(screen.getByText("Deklaration")).toBeTruthy());
  });

  /*
   * ⛔ TVÅ TOMHETER, TVÅ TEXTER. Det är hela skälet att `fyller` finns.
   */
  it("säger att ingen modul fyller ytan när ingen gör det", async () => {
    render(<OpsModulHandelser register={skapaKallregister([])} fraga={GRUPP} />);
    await waitFor(() => expect(screen.getByText(/Inget verktyg lämnar händelser/)).toBeTruthy());
  });

  it("säger att det är tomt när modulen svarade utan rader", async () => {
    const r = skapaKallregister([modul({ handelser: async () => [] })]);
    render(<OpsModulHandelser register={r} fraga={GRUPP} />);
    await waitFor(() => expect(screen.getByText("Inget inplanerat.")).toBeTruthy());
  });

  it("ritar felet i stället för att svälja det till en tom lista", async () => {
    const r = skapaKallregister([modul({ handelser: async () => [{ title: "Utan id", daysLeft: 0 }] })]);
    render(<OpsModulHandelser register={r} fraga={GRUPP} />);
    await waitFor(() => expect(screen.getByText(/saknar id/)).toBeTruthy());
  });
});

describe("Hjälpytan läser ur registret", () => {
  it("ritar modulens hjälptext för routen", async () => {
    const hjalp = vi.fn(async () => [{ titel: { sv: "Om Liv" }, text: { sv: "Så funkar det." } }]);
    render(<OpsModulHjalp register={skapaKallregister([modul({ hjalp })])} fraga={{ groupId: "bolaget", route: "/liv" }} />);
    await waitFor(() => expect(screen.getByText("Om Liv")).toBeTruthy());
    expect(hjalp).toHaveBeenCalledWith({ groupId: "bolaget", route: "/liv" });
  });

  it("ritar ingenting alls när ingen modul har hjälp, inte en tom ruta", async () => {
    const { container } = render(<OpsModulHjalp register={skapaKallregister([])} fraga={{ groupId: "bolaget", route: "/liv" }} />);
    await waitFor(() => expect(container.textContent).toBe(""));
  });
});

describe("Katalogerna i inställningsvyn läser ur registret", () => {
  const katalog = {
    id: "sorter",
    namn: { sv: "Modulens sorter" },
    kategorier: [{ id: "uppgift", namn: { sv: "Uppgift" }, ikon: "gem", farg: 1, fas: "aktiv" }],
  };

  /*
   * ⛔ RUBRIKEN MÄTS PÅ SITT NAMN OCH INTE SOM SYNLIG TEXT. `OpsKatalogInstallning`
   * använder `rubrik` som listans skärmläsarnamn, inte som en rad på skärmen,
   * och ett prov som letat efter texten hade mätt något vyn aldrig lovat.
   */
  it("ritar en inställningsvy per katalog, med katalogens namn på listan", async () => {
    const r = skapaKallregister([modul({ kataloger: async () => [katalog] })]);
    render(<OpsModulKataloger register={r} fraga={GRUPP} ikoner={["gem"]} onSpara={() => {}} onArkivera={() => {}} />);
    await waitFor(() => expect(screen.getByRole("list", { name: "Modulens sorter" })).toBeTruthy());
    expect(screen.getByText("Uppgift")).toBeTruthy();
  });

  it("ritar två vyer när modulen har två kataloger, inte en sammanslagen lista", async () => {
    const annan = { ...katalog, id: "platser", namn: { sv: "Platser" }, kategorier: [{ id: "hemma", namn: { sv: "Hemma" }, ikon: "gem", farg: 2, fas: "aktiv" }] };
    const r = skapaKallregister([modul({ kataloger: async () => [katalog, annan] })]);
    render(<OpsModulKataloger register={r} fraga={GRUPP} ikoner={["gem"]} onSpara={() => {}} onArkivera={() => {}} />);
    await waitFor(() => expect(screen.getByRole("list", { name: "Platser" })).toBeTruthy());
    expect(screen.getByRole("list", { name: "Modulens sorter" })).toBeTruthy();
  });

  it("säger ifrån när ingen modul har kataloger", async () => {
    render(<OpsModulKataloger register={skapaKallregister([])} fraga={GRUPP} ikoner={["gem"]} onSpara={() => {}} onArkivera={() => {}} />);
    await waitFor(() => expect(screen.getByText(/Inget verktyg i den här gruppen/)).toBeTruthy());
  });

  /*
   * ⛔ #164: "Används i" härleds ur registret, aldrig handskrivet. Två moduler
   * som råkar registrera SAMMA katalog-id ska visa BÅDA sina namn på raden,
   * inte bara den ena.
   */
  it("⛔ en katalog två moduler deklarerar visar båda namnen i Används i (#164)", async () => {
    const delad = { id: "prioritet", namn: { sv: "Prioritet" }, kategorier: [{ id: "hog", namn: { sv: "Hög" }, ikon: "gem", farg: 1, fas: "aktiv" }] };
    const handelser = defineModule({ id: "handelser", namn: { sv: "Händelser" }, nav: [], routes: [], samlingar: [], kallor: { kataloger: async () => [delad] }, skapar: [], hubb: null });
    const inkorg = defineModule({ id: "inkorg", namn: { sv: "Inkorg" }, nav: [], routes: [], samlingar: [], kallor: { kataloger: async () => [delad] }, skapar: [], hubb: null });
    const r = skapaKallregister([handelser, inkorg]);
    render(<OpsModulKataloger register={r} fraga={GRUPP} ikoner={["gem"]} onSpara={() => {}} onArkivera={() => {}} />);
    await waitFor(() => expect(screen.getAllByText(/Används i:/)).toHaveLength(2));
    // Båda raderna säger samma sak: de delar katalogen, och BÅDA namnen syns,
    // inte bara den egna modulens.
    for (const rad of screen.getAllByText(/Används i:/)) {
      expect(rad.textContent).toBe("Används i: Händelser, Inkorg");
    }
  });

  /*
   * ⛔ Rubriken ovanför sektionen är modulens NAMN, inte dess maskin-id. Ett
   * prov som bara läst id:t hade blivit grönt även om `modulNamn` aldrig
   * kopplades in, eftersom id och namn råkar se snarlika ut i testfixturen
   * ovan om man inte skiljer på dem.
   */
  it("skriver modulens namn ovanför katalogen, inte modulens id", async () => {
    const katalog = { id: "sorter", namn: { sv: "Sorter" }, kategorier: [{ id: "a", namn: { sv: "A" }, ikon: "gem", farg: 1, fas: "aktiv" }] };
    const r = skapaKallregister([defineModule({ id: "ekonomi-modulen", namn: { sv: "Ekonomi" }, nav: [], routes: [], samlingar: [], kallor: { kataloger: async () => [katalog] }, skapar: [], hubb: null })]);
    render(<OpsModulKataloger register={r} fraga={GRUPP} ikoner={["gem"]} onSpara={() => {}} onArkivera={() => {}} />);
    await waitFor(() => expect(screen.getByText("Ekonomi")).toBeTruthy());
    expect(screen.queryByText("ekonomi-modulen")).toBeNull();
  });
});

describe("anvandsIModuler: en ren funktion, provad utan att montera något (#164)", () => {
  const rader = [
    { id: "prioritet", modulId: "handelser" },
    { id: "prioritet", modulId: "inkorg" },
    { id: "sorter", modulId: "ekonomi" },
  ];
  /** @type {(modulId: string) => import("../lib/sprak.js").Namn | null} */
  const namn = (modulId) => ({ handelser: { sv: "Händelser" }, inkorg: { sv: "Inkorg" }, ekonomi: { sv: "Ekonomi" } })[modulId] ?? null;

  it("listar modulernas namn i den ordning de först syns, utan dubbletter", () => {
    expect(anvandsIModuler(rader, "prioritet", namn, "sv")).toEqual(["Händelser", "Inkorg"]);
  });

  it("en katalog utan någon rad ger en tom lista, inte ett kastat fel", () => {
    // ⛔ Detta är läget vyn möter tomtext för (arbetsreglernas punkt 5): en
    // katalog vars id inte finns bland raderna längre, t.ex. en modul som
    // plockats bort mellan två hämtningar.
    expect(anvandsIModuler(rader, "finns-inte", namn, "sv")).toEqual([]);
  });

  it("en modul utan resolverbart namn faller tillbaka på sitt id, inte på tomhet", () => {
    expect(anvandsIModuler(rader, "sorter", () => null, "sv")).toEqual(["ekonomi"]);
  });
});

/*
 * ⛔ MODULNAMNET FÖLJER RUBRIKNIVA (0.73.1, #287). Det var en fast `<h3>`: i en panel med `rubrikniva={3}` på samma nivå som panelens
 * rubrik, och katalogen under modulnamnet hamnade på samma nivå som modulnamnet. Mätt utan panel och vid nivå 2, 3 och 5, och när
 * modulen heter som panelen (då ritas namnet inte en gång till och katalogen ligger direkt under panelen).
 */
describe("OpsModulKataloger: modulnamnet och katalogen följer rubrikniva (#287)", () => {
  const katalog = { id: "sorter", namn: { sv: "Modulens sorter" }, kategorier: [{ id: "uppgift", namn: { sv: "Uppgift" }, ikon: "gem", farg: 1, fas: "aktiv" }] };
  const niva = (/** @type {HTMLElement} */ el) => Number(el.getAttribute("aria-level") || el.tagName.slice(1));
  /** @param {number | null} panelniva @param {string} panelrubrik */
  const rita = (panelniva, panelrubrik = "Kataloger") => {
    const vy = <OpsModulKataloger register={skapaKallregister([modul({ kataloger: async () => [katalog] })])} fraga={GRUPP} ikoner={["gem"]} onSpara={() => {}} onArkivera={() => {}} />;
    render(panelniva === null ? vy : <OpsInstallningar rubrikniva={panelniva} sektioner={[{ id: "k", rubrik: panelrubrik, innehall: vy }]} vald="k" onValj={() => {}} />);
  };
  // [läge, rubrikniva (null utan panel), panelens rubrik, modulnamnets nivå (null: ritas inte), katalogens nivå]
  const LAGEN = /** @type {const} */ ([
    ["utan panel", null, "Kataloger", 2, 3],
    ["nivå 2", 2, "Kataloger", 3, 4],
    ["nivå 3", 3, "Kataloger", 4, 5],
    ["nivå 5 (aria-level 7 på en h6)", 5, "Kataloger", 6, 7],
    ["nivå 3, modulen heter som panelen", 3, "Liv", null, 4],
  ]);
  for (const [lage, panelniva, panelrubrik, modulniva, katalogniva] of LAGEN) {
    it(`${lage}: modulnamnet ${modulniva === null ? "ritas inte" : `är nivå ${modulniva}`}, katalogen nivå ${katalogniva}`, async () => {
      rita(panelniva, panelrubrik);
      const katalogens = await screen.findByRole("heading", { name: "Modulens sorter" });
      expect(niva(katalogens)).toBe(katalogniva);
      expect(katalogens.tagName).toBe(`H${Math.min(katalogniva, 6)}`);
      if (modulniva === null) {
        expect(screen.getAllByRole("heading", { name: "Liv" })).toHaveLength(1);
      } else {
        const modulens = screen.getByRole("heading", { name: "Liv" });
        expect(niva(modulens)).toBe(modulniva);
        expect(modulens.tagName).toBe(`H${Math.min(modulniva, 6)}`);
        expect(modulens.closest("section")?.getAttribute("aria-labelledby")).toBe(modulens.id);
      }
    });
  }
});

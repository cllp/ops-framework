// cllp/lifehub.app#1856: appen kan utelämna sådant som ramverket annars ritar. Förvalet är alltid som förut, och det provas bredvid varje prop.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { OpsApparArk } from "../components/OpsApparArk.jsx";
import { OpsBottomNav } from "../components/OpsBottomNav.jsx";
import { OpsEventList } from "../components/OpsEventList.jsx";
import { OpsGruppHubb } from "../components/OpsHub.jsx";
import { OpsProcess } from "../components/OpsProcess.jsx";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const modul = (/** @type {string} */ id, /** @type {string} */ namn) =>
  /** @type {any} */ ({ id, namn: { sv: namn, en: namn }, tillagg: [], hubb: { rutt: `/${id}`, ikon: <svg />, namn: { sv: namn, en: namn }, delar: [] } });

describe("OpsEventList utanTidsrubrik", () => {
  const rad = (/** @type {string} */ id, /** @type {number} */ daysLeft) => ({ id, title: `Rad ${id}`, daysLeft });
  const rita = (/** @type {any} */ extra) => render(<OpsEventList tidsrubriker ariaLabel="Kräver dig nu" events={[rad("a", -2), rad("b", 0), rad("c", 1)]} {...extra} />);
  const rubriker = () => screen.getAllByRole("heading").map((h) => h.textContent);

  it("utan propen står varje rubrik", () => {
    rita({});
    expect(rubriker()).toEqual(["Försenat", "Idag", "I morgon"]);
  });

  it("⛔ rubriken är borta, raderna och ordningen står kvar, och skärmläsaren hör listans namn en gång", () => {
    const { container } = rita({ utanTidsrubrik: ["idag"] });
    expect(rubriker()).toEqual(["Försenat", "I morgon"]);
    expect(screen.queryByText("Idag")).toBeNull();
    expect([...container.querySelectorAll("[data-tidsgrupp]")].map((g) => g.getAttribute("data-tidsgrupp"))).toEqual(["forsenat", "idag", "imorgon"]);
    expect(within(screen.getByRole("list", { name: "Idag" })).getByText("Rad b")).toBeTruthy();
  });

  it("⛔ heter hela listan redan Idag får den inre listan inte samma namn en gång till", () => {
    rita({ utanTidsrubrik: ["idag"], ariaLabel: "Idag" });
    expect(screen.getByRole("group", { name: "Idag" })).toBeTruthy();
    expect(screen.queryByRole("list", { name: "Idag" })).toBeNull();
    expect(screen.getByText("Rad b")).toBeTruthy();
  });

  it("en okänd rubrik kastar", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => rita({ utanTidsrubrik: ["i dag"] })).toThrow(/utanTidsrubrik/);
  });
});

describe("menyn", () => {
  const meny = (/** @type {any} */ extra = {}) => ({
    onLoggaUt: () => {},
    sektioner: [[
      { key: "aktivitet", etikett: "Aktivitet", undervy: <p>listan</p> },
      { key: "rapport", etikett: "Rapportera", undervy: <p>formuläret</p>, undervyHojd: "innehall" },
      { key: "hjalp", etikett: "Hjälp" },
    ]],
    ...extra,
  });
  const skal = (/** @type {any} */ extra) => render(<OpsAppShell fasta={{ idag: { href: "/" }, kalender: { href: "/kalender" }, hub: { href: "/hub" } }} moduler={[]} activeHref="/" meny={meny(extra)}><p>sidan</p></OpsAppShell>);
  const nav = (/** @type {any} */ extra) => render(<OpsBottomNav nav={[{ href: "/", label: "Idag" }]} activeHref="/" meny={meny(extra)} />);
  const ytor = /** @type {const} */ ([
    ["huvudets meny", skal, () => fireEvent.click(screen.getByRole("button", { name: /Meny, fler/ }))],
    ["menyarket på telefonen", nav, () => fireEvent.click(screen.getByRole("button", { name: "Meny" }))],
  ]);

  describe.each(ytor)("%s", (_namn, rita, oppna) => {
    it("utan propen står ramverkets version, som förut", () => {
      rita({});
      oppna();
      expect(screen.getByText(/^ops-framework v/)).toBeTruthy();
    });

    it("⛔ utanRamverksversion tar bort raden, och avdelningen med den", () => {
      rita({ utanRamverksversion: true });
      oppna();
      expect(screen.queryByText(/ops-framework/)).toBeNull();
      expect(document.querySelector('[data-meny-avdelning="versioner"]')).toBeNull();
      expect(screen.getByRole("button", { name: "Logga ut" })).toBeTruthy();
    });

    it("appens egen version står kvar när appen skickar den", () => {
      rita({ utanRamverksversion: true, appVersion: "appen v1" });
      oppna();
      expect(screen.getByText("appen v1")).toBeTruthy();
      expect(screen.queryByText(/ops-framework/)).toBeNull();
    });

    // jsdom har ingen layout: höjden på riktigt mäts i `check-skalyta` avsnitt 19d.
    it("⛔ rotens höjd är innehållets, och en undervy låses vid den höjden så att menyn inte hoppar", () => {
      vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(306);
      rita({});
      oppna();
      const yta = () => screen.getByRole("dialog");
      expect(yta().className).not.toMatch(/(^|\s)h-\[/);
      expect(yta().className).toMatch(/(^|\s)max-h-\[min\(/);
      expect(yta().style.height).toBe("");
      fireEvent.click(screen.getByRole("button", { name: /Aktivitet/ }));
      expect(yta().style.height).toBe("306px");
      fireEvent.click(screen.getByRole("button", { name: "Tillbaka till menyn" }));
      expect(yta().style.height).toBe("");
      fireEvent.click(screen.getByRole("button", { name: /Rapportera/ }));
      expect(yta().style.height).toBe("");
      expect(yta().className).toMatch(/(^|\s)max-h-\[min\(/);
    });
  });

  it("fel typ kastar", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => skal({ utanRamverksversion: "ja" })).toThrow(/utanRamverksversion/);
  });
});

describe("OpsGruppHubb", () => {
  const MODULER = [modul("ekonomi", "Ekonomi"), modul("bibliotek", "Bibliotek"), modul("bokning", "Bokning"), modul("kartor", "Kartor"), modul("projekt", "Projekt")];
  const FYRA = ["ekonomi", "bokning", "kartor", "projekt"];
  const rita = (/** @type {any} */ extra = {}, moduler = ["ekonomi"]) =>
    render(<OpsGruppHubb grupp={{ id: "g1", namn: "Familjen", moduler }} moduler={MODULER} rutmeny={{}} installera={{ onInstallera: () => {} }} {...extra} />);
  const tips = () => document.querySelector("[data-grupphubb-langtryck]");

  it("utan propar står meningen, (i) på varje verktyg och listan över verktyg att lägga till öppen", () => {
    rita();
    expect(tips()?.textContent).toBe("Håll in ett verktyg för fler val.");
    expect(screen.getByRole("button", { name: "Om Ekonomi" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Lägg till Bibliotek" })).toBeTruthy();
    expect(document.querySelector("details")).toBeNull();
  });

  it("⛔ utanLangtryckstips tar bort meningen, och långtrycket finns kvar", async () => {
    rita({ utanLangtryckstips: true });
    expect(tips()).toBeNull();
    fireEvent.contextMenu(screen.getByRole("link", { name: "Ekonomi" }), { clientX: 1, clientY: 1 });
    expect((await screen.findAllByRole("menuitem")).length).toBeGreaterThan(0);
  });

  it("⛔ utanInfo tar bort (i) på det som finns i gruppen, och inte där man väljer nytt", () => {
    rita({ utanInfo: true });
    expect(screen.queryByRole("button", { name: "Om Ekonomi" })).toBeNull();
    expect(screen.getByRole("button", { name: "Om Bibliotek" })).toBeTruthy();
  });

  it("⛔ valbaraHopfallda lägger listan bakom en rad, som fäller ut den", () => {
    rita({ valbaraHopfallda: true }, FYRA);
    const rad = /** @type {HTMLDetailsElement} */ (document.querySelector('details[data-ops-disclosure="rad"]'));
    expect(rad.open).toBe(false);
    expect(within(rad).getByRole("heading", { name: "Verktyg som kan läggas till" })).toBeTruthy();
    expect(document.querySelector("[data-valbar-ruta]")).toBeNull();
    rad.open = true;
    fireEvent(rad, new Event("toggle"));
    expect(screen.getByRole("button", { name: "Lägg till Bibliotek" })).toBeTruthy();
    // Rubriken står en gång: på raden.
    expect(screen.getAllByText("Verktyg som kan läggas till")).toHaveLength(1);
  });

  it.each([[[]], [["ekonomi"]], [["ekonomi", "bokning", "kartor"]]])("⛔ en grupp med högst tre verktyg får listan utfälld (%j): den som är ny hittar inte bakom raden", (moduler) => {
    rita({ valbaraHopfallda: true }, moduler);
    expect(/** @type {HTMLDetailsElement} */ (document.querySelector("details")).open).toBe(true);
    expect(screen.getByRole("button", { name: "Lägg till Bibliotek" })).toBeTruthy();
  });
});

describe("OpsApparArk utanLankar", () => {
  const poster = ["inkorg", "sok", "ekonomi"].map((id) => ({ href: `/${id}`, label: id }));
  const personliga = { omfattning: "p", valda: ["/inkorg"], ordning: ["/inkorg", "/sok", "/ekonomi"], poster, onSpara: async () => {} };
  const rita = (/** @type {any} */ extra = {}) =>
    render(<OpsApparArk oppen onOppen={() => {}} moduler={[modul("ekonomi", "ekonomi"), modul("resor", "resor")]} grupp={{ moduler: ["ekonomi", "resor"] }} farAndra allaHref="/verktyg" onNavigate={() => {}} {...extra} />);
  const lankar = () => screen.getAllByRole("link").map((l) => l.getAttribute("href"));

  it("utan propen står alla", () => {
    rita({ personligaVerktyg: personliga });
    expect(lankar()).toEqual(["/inkorg", "/sok", "/ekonomi", "/verktyg"]);
  });

  it("⛔ länkarna är borta ur bladet men står kvar i Anpassa", () => {
    rita({ personligaVerktyg: personliga, utanLankar: ["/inkorg", "/sok"] });
    expect(lankar()).toEqual(["/ekonomi", "/verktyg"]);
    fireEvent.click(screen.getByRole("button", { name: "Anpassa" }));
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
    expect(screen.getByRole("checkbox", { name: "inkorg" })).toBeTruthy();
  });

  it("⛔ är allt utelämnat säger bladet inte att gruppen saknar verktyg", () => {
    rita({ personligaVerktyg: personliga, utanLankar: poster.map((p) => p.href) });
    expect(lankar()).toEqual(["/verktyg"]);
    expect(document.querySelector("[data-appar-ark-tom]")).toBeNull();
  });

  it("⛔ Byt ordning tappar inte det utelämnade ur gruppens lista", () => {
    const onOrdning = vi.fn();
    render(<OpsApparArk oppen onOppen={() => {}} moduler={[modul("a", "A"), modul("b", "B"), modul("c", "C")]} grupp={{ moduler: ["a", "b", "c"] }} farAndra allaHref="/verktyg" onOrdning={onOrdning} utanLankar={["/b"]} />);
    fireEvent.click(screen.getByRole("button", { name: "Byt ordning" }));
    fireEvent.click(screen.getByRole("button", { name: "Flytta höger, A" }));
    fireEvent.click(screen.getByRole("button", { name: "Klar" }));
    expect(onOrdning).toHaveBeenCalledWith(["c", "b", "a"]);
  });

  it("skalet skickar listan vidare och kastar på fel typ", () => {
    const skal = (/** @type {any} */ utanLankar) => (
      <OpsAppShell fasta={{ idag: { href: "/" }, kalender: { href: "/kalender" }, hub: { href: "/hub" } }} moduler={[]} activeHref="/" apparArk={{ moduler: [modul("ekonomi", "Ekonomi"), modul("resor", "Resor")], grupp: { moduler: ["ekonomi", "resor"] }, farAndra: false, utanLankar }}>
        <p>sidan</p>
      </OpsAppShell>
    );
    render(skal(["/resor"]));
    fireEvent.click(within(screen.getByRole("navigation", { name: "Snabbnavigering" })).getByRole("button", { name: "Verktyg" }));
    const ark = within(screen.getByRole("dialog"));
    expect(ark.getByRole("link", { name: "Ekonomi" })).toBeTruthy();
    expect(ark.queryByRole("link", { name: "Resor" })).toBeNull();
    cleanup();
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(skal("/resor"))).toThrow(/utanLankar/);
  });
});

describe("OpsProcess utanMellanplus", () => {
  const steg = [{ id: "a", namn: "Första" }, { id: "b", namn: "Andra" }];
  const rita = (/** @type {any} */ extra = {}) => {
    const onLaggTill = vi.fn();
    render(<OpsProcess ariaLabel="Processen" steg={steg} andra={{ onOrdning: () => {}, onTaBort: () => {}, onLaggTill, ...extra }} />);
    return onLaggTill;
  };
  const plus = () => screen.getAllByRole("button", { name: /^Lägg till ett steg/ }).map((b) => b.textContent);

  it("utan propen finns ett plus mellan stegen, som förut", () => {
    rita();
    expect(plus()).toHaveLength(2);
  });

  it("⛔ bara Lägg till ett steg sist står kvar, och det lägger sist", () => {
    const onLaggTill = rita({ utanMellanplus: true });
    expect(plus()).toEqual(["Lägg till ett steg"]);
    fireEvent.click(screen.getByRole("button", { name: "Lägg till ett steg" }));
    expect(onLaggTill).toHaveBeenCalledWith(2);
  });
});

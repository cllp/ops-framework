import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { OpsAgentDetalj } from "../components/OpsMedlemsdetalj.jsx";
import { OpsKatalogInstallning } from "../components/OpsKatalogInstallning.jsx";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
import { beskrivKonfigandring } from "../lib/konfiglogg.js";
import { validateKatalog } from "../lib/katalog.js";

/*
 * Orden som stod fast på svenska i en engelsk app (cllp/lifehub.app#1712, punkt 8 och 9). Kategoriernas namn och appens egna texter är data.
 */

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

const IKONER = ["check", "bell"];
const KATEGORIER = validateKatalog(
  [
    { id: "a", namn: { sv: "Möte", en: "Meeting" }, farg: 1, ikon: "check", fas: "aktiv", ordning: 0 },
    { id: "b", namn: { sv: "Gammal", en: "Old" }, farg: 2, ikon: "bell", fas: "klar", ordning: 1, arkiverad: true },
  ],
  { ikoner: IKONER, grupp: false },
);
const vy = (/** @type {any} */ extra = {}) => (
  <OpsKatalogInstallning
    kategorier={KATEGORIER}
    ikoner={IKONER}
    ikonRitare={(n) => <span data-ikon={n} />}
    kanAndra
    onSpara={() => {}}
    onArkivera={() => {}}
    groupId="g1"
    textnycklar={[{ nyckel: "lofte", etikett: { sv: "Löfte", en: "Promise" } }]}
    {...extra}
  />
);
const medSprak = (/** @type {string} */ sprak, /** @type {import("react").ReactNode} */ barn) => render(<OpsSprakProvider sprak={sprak}>{barn}</OpsSprakProvider>);
const SVENSKA = /[åäöÅÄÖ]|Arkiv|Ändra|Lägg|Spara|Avbryt|Namn|Ikon|Fas|Ta fram|Senaste/;

describe("katalogens inställningar på engelska (#1712)", () => {
  it("listan, arkiverade, knappar, loggen och förval", () => {
    const logg = [{ id: "a", nar: "2026-10-14T10:00:00Z", handelse: "arkiverad", fore: { namn: { sv: "Möte", en: "Meeting" } } }];
    medSprak("en", vy({ logg }));
    for (const ord of ["Categories", "Archived", "Latest changes"]) expect(screen.getAllByText(ord).length).toBeGreaterThan(0);
    expect(screen.getByRole("list", { name: "Archived categories" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Change" })).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Archive" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Restore" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add category" })).toBeInTheDocument();
    expect(screen.getByText("Meeting was archived")).toBeInTheDocument();
    expect(screen.getByText("active")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(SVENSKA);
  });

  it("formuläret, felet och läsläget", () => {
    const { container } = medSprak("en", vy());
    fireEvent.click(screen.getByRole("button", { name: "Add category" }));
    fireEvent.click(screen.getByText("More texts (optional)"));
    for (const namn of [/^Name in Swedish/, /^Name in English/, /^Promise, Swedish/, /^Promise, English/]) expect(screen.getByRole("textbox", { name: namn })).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Search icons" })).toBeInTheDocument();
    for (const ord of ["Colour", "Icon", "Phase", "This is how it will look", "No name"]) expect(screen.getAllByText(ord).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("alert").textContent).toContain("Write a name in Swedish.");
    expect(screen.getByRole("alert").textContent).toContain("Could not save");
    expect(container.textContent).not.toMatch(/Spara|Avbryt|Ikon|Fler texter|Så här|Utan namn/);
    cleanup();
    medSprak("en", vy({ kanAndra: false }));
    expect(screen.getByText("You can read the catalogue, not change it")).toBeInTheDocument();
  });

  it("appens rubrik går först, och svenska är oförändrad", () => {
    medSprak("en", vy({ rubrik: "Event types" }));
    expect(screen.getByRole("heading", { name: "Event types" })).toBeInTheDocument();
    cleanup();
    medSprak("sv", vy());
    expect(screen.getByRole("heading", { name: "Kategorier" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lägg till kategori" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ta fram" })).toBeInTheDocument();
    expect(screen.getByText("aktiv")).toBeInTheDocument();
  });

  it("loggens meningar på båda språken", () => {
    const rad = (/** @type {string} */ handelse, /** @type {any} */ extra = {}) =>
      /** @type {any} */ ({ handelse, fore: { namn: { sv: "Möte", en: "Meeting" } }, efter: { namn: { sv: "Resa", en: "Trip" } }, ...extra });
    expect(beskrivKonfigandring(rad("tillagd"), "en")).toBe("Trip was added");
    expect(beskrivKonfigandring(rad("framtagen"), "en")).toBe("Trip was restored from the archive");
    expect(beskrivKonfigandring(rad("andrad"), "en")).toBe("Meeting was renamed to Trip");
    expect(beskrivKonfigandring(rad("andrad", { efter: rad("andrad").fore }), "en")).toBe("Meeting was changed");
    expect(beskrivKonfigandring(rad("framtagen"))).toBe("Resa togs fram ur arkivet");
  });
});

describe("skalet utan språk från appen (#1712)", () => {
  function Form(/** @type {any} */ p) {
    return <form id={p.formId} />;
  }
  const kataloger = [{ id: "handelsetyper", kategorier: [{ id: "mote", namn: { sv: "Möte", en: "Meeting" }, ikon: "x", ordning: 0 }] }];
  const skal = () => (
    <OpsAppShell
      brand="Ops"
      nav={[{ href: "/", label: "Start" }]}
      activeHref="/"
      grupper={{ lista: [{ id: "g1", namn: "Alfa AB", roll: "agare" }], aktiv: "g1", onValj: () => {}, oversikt: { onValj: () => {} } }}
      skapa={{ lage: "g1", kataloger, handelse: { form: Form } }}
    >
      <p>x</p>
    </OpsAppShell>
  );

  it("?skapa=handelse: rubriken och typvalet följer språket när det kommer efteråt", async () => {
    window.history.replaceState(null, "", "/?skapa=handelse");
    const ritat = render(<OpsSprakProvider sprak="sv">{skal()}</OpsSprakProvider>);
    expect(await screen.findByRole("region", { name: "Ny händelse" })).toBeInTheDocument();
    ritat.rerender(<OpsSprakProvider sprak="en">{skal()}</OpsSprakProvider>);
    const panel = screen.getByRole("region", { name: "New event" });
    const typ = within(panel).getByRole("combobox", { name: "Type, New event" });
    expect(typ.textContent).toContain("Meeting");
    expect(typ.textContent).not.toContain("Möte");
  });

  it("hemknappen säger Overview på engelska utan grupper.sprak", () => {
    medSprak("en", skal());
    expect(screen.getAllByRole("button", { name: "Overview" }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Översikt" })).toBeNull();
  });

  it("agentens detaljvy: senastAktiv null ritar ingen rad, utelämnad ger tomhetstexten", () => {
    const vy = (/** @type {{ senastAktiv?: null }} */ p) => <OpsAgentDetalj namn="Claude" id="agent_claude" agareNamn="Kim" roll="medlem" onTillbaka={() => {}} {...p} />;
    const { container, rerender } = render(vy({}));
    expect(container.querySelector('[data-medlemsdetalj-falt="senast-aktiv"]')).not.toBeNull();
    rerender(vy({ senastAktiv: null }));
    expect(container.querySelector('[data-medlemsdetalj-falt="senast-aktiv"]')).toBeNull();
  });
});

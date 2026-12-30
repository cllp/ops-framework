import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { OpsHandelsePanel } from "../components/OpsHandelsePanel.jsx";

/**
 * Händelsens egna val i samma meny som appens rader, och svaren direkt efter när och var (cllp/lifehub.app#1866).
 * Rött utan ändringen: Flytta, Kopiera och Dela står alltid som knappar på sidan, och Delade länkar säger "Inga länkar" när inget är delat.
 */
beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.scrollIntoView ??= () => {};
  globalThis.ResizeObserver ??= /** @type {any} */ (class { observe() {} unobserve() {} disconnect() {} });
});
afterEach(cleanup);

const HANDELSE = { id: "h1", titel: "Bio med Selma", grupp: "Resor", datum: "2026-10-24", tid: "19:00", plats: "Salong 3", kravSvar: true, fakta: [{ etikett: "Deltagare", varde: "Selma" }] };
const EGNA = () => ({
  flyttmal: [{ id: "k2", namn: "Familjen", farg: 2, atgard: "byt", groupId: "g", gruppnamn: "Gruppen" }],
  onFlytta: vi.fn(async () => {}),
  kopieraTill: [{ id: "k3", namn: "Jobbet" }],
  onKopiera: vi.fn(async () => {}),
  delningar: [],
  onDela: vi.fn(async () => ({ id: "l1", url: "https://exempel.se/g/x", giltigTill: null, harKod: false })),
  onAterkalla: vi.fn(async () => {}),
});
/** @param {Record<string, any>} [props] */
const rita = (props = {}) => {
  const egna = EGNA();
  const { container } = render(<OpsHandelsePanel handelse={/** @type {any} */ (HANDELSE)} onTillbaka={() => {}} svar={<p>Svaren</p>} {.../** @type {any} */ (egna)} {...props} />);
  return { egna, container };
};
const oppnaMenyn = () => {
  fireEvent.click(screen.getByRole("button", { name: "Åtgärder för Bio med Selma" }));
  return screen.getByRole("menu");
};
const rader = () => within(oppnaMenyn()).getAllByRole("menuitem").map((r) => r.textContent);
/** @param {string} namn */
const valj = (namn) => fireEvent.click(within(oppnaMenyn()).getByRole("menuitem", { name: namn }));
/** @param {Element} container @param {string[]} sel */
const iOrdning = (container, sel) => {
  const el = sel.map((s) => /** @type {Element} */ (container.querySelector(s)));
  for (let i = 1; i < el.length; i++) expect(el[i - 1].compareDocumentPosition(el[i]) & Node.DOCUMENT_POSITION_FOLLOWING, `${sel[i - 1]} före ${sel[i]}`).toBeTruthy();
};

describe("utan `meny` är panelen som förut", () => {
  it("Flytta, Kopiera och Dela är knappar på sidan, och Delade länkar säger att det inte finns några", () => {
    rita();
    for (const n of ["Flytta till kalender", "Kopiera till…", "Dela"]) expect(screen.getByRole("button", { name: n })).toBeInTheDocument();
    expect(screen.getByText("Inga länkar. Den här händelsen är inte delad.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Åtgärder för/ })).toBeNull();
  });
  it("svaren står efter faktan och delningen", () => {
    const { container } = rita();
    iOrdning(container, ["[data-handelseinfo]", "[data-handelsefakta]", "[data-handelsedelning]", "[data-handelsesvar]"]);
  });
});

describe("med `meny`", () => {
  const bort = vi.fn();
  const MENY = [
    { id: "arende", etikett: "Skapa ärende", onValj: () => {} },
    { id: "bort", etikett: "Ta bort", fara: true, onValj: bort },
  ];
  it("appens rader först, sedan panelens egna, och den farliga sist", () => {
    rita({ meny: MENY });
    expect(rader()).toEqual(["Skapa ärende", "Flytta till kalender", "Kopiera till…", "Dela", "Ta bort"]);
  });
  it("inga knappar och ingen tom lista på sidan", () => {
    const { container } = rita({ meny: MENY });
    for (const n of ["Flytta till kalender", "Kopiera till…", "Dela"]) expect(screen.queryByRole("button", { name: n })).toBeNull();
    expect(screen.queryByText("Delade länkar")).toBeNull();
    expect(container.querySelector("[data-handelsekopierad]")).toBeNull();
  });
  it("raderna öppnar panelens egna rutor, och valet når appen", async () => {
    const { egna } = rita({ meny: MENY });
    valj("Flytta till kalender");
    fireEvent.click(await screen.findByRole("button", { name: "Familjen" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(egna.onFlytta).toHaveBeenCalledWith(expect.objectContaining({ id: "k2" }));
    valj("Kopiera till…");
    fireEvent.click(await screen.findByRole("button", { name: "Jobbet" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(egna.onKopiera).toHaveBeenCalledWith({ handelse: HANDELSE, malKalenderId: "k3" });
  });
  it("Dela skapar en länk i samma ruta, och listan kommer med den första länken", async () => {
    const { egna } = rita({ meny: MENY });
    valj("Dela");
    const dialog = await screen.findByRole("dialog", { name: "Dela händelsen" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Skapa länk" }));
    await within(dialog).findByText(/Länken är skapad/);
    expect(egna.onDela).toHaveBeenCalledTimes(1);
    expect(document.body.contains(dialog), "rutan monterades om").toBe(true);
    fireEvent.click(within(dialog).getByRole("button", { name: "Klar" }));
    expect(await screen.findByRole("heading", { name: "Delade länkar" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Dela" }), "vägen till en ny länk är menyn").toBeNull();
  });
  it("en länk och en kopia som finns står på sidan", () => {
    rita({ meny: MENY, delningar: [{ id: "l0", url: "https://exempel.se/g/y", giltigTill: null, harKod: false }], kopierad: [{ kalenderId: "k3", namn: "Jobbet" }] });
    expect(screen.getByRole("heading", { name: "Delade länkar" })).toBeInTheDocument();
    expect(screen.getByText("Redan kopierad till Jobbet")).toBeInTheDocument();
  });
  it("en tom lista ger panelens egna rader, och utan dem ingen knapp alls", () => {
    rita({ meny: [] });
    expect(rader()).toEqual(["Flytta till kalender", "Kopiera till…", "Dela"]);
    cleanup();
    render(<OpsHandelsePanel handelse={/** @type {any} */ ({ ...HANDELSE, kravSvar: false })} onTillbaka={() => {}} meny={[]} />);
    expect(screen.queryByRole("button", { name: /^Åtgärder för/ })).toBeNull();
  });
  it("på engelska", () => {
    rita({ meny: [], sprak: "en" });
    fireEvent.click(screen.getByRole("button", { name: /Bio med Selma/ }));
    expect(screen.getAllByRole("menuitem").map((r) => r.textContent)).toEqual(["Move to calendar", "Copy to…", "Share"]);
  });
  it("något annat än en lista kastar", () => {
    const tyst = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => rita({ meny: {} })).toThrow(/meny måste vara en lista/);
    tyst.mockRestore();
  });
});

describe("`svarForst`", () => {
  it("svaren och deltagandet står direkt efter när och var", () => {
    const { container } = rita({ svarForst: true, deltagande: <p>Var med</p>, filer: <p>Filerna</p> });
    iOrdning(container, ["[data-handelseinfo]", "[data-handelsesvar]", "[data-handelsedeltagande]", "[data-handelsefakta]", "[data-handelsefiler-slot]"]);
    expect(container.querySelectorAll("[data-handelsesvar]")).toHaveLength(1);
  });
});

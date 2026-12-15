import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { OpsIconLink } from "../components/OpsIconLink.jsx";
import { OpsGruppHubb } from "../components/OpsHub.jsx";
import { PersonligaVerktygForm } from "../components/PersonligaVerktyg.jsx";
import { byggFasta, validateFasta } from "../components/fasta.jsx";
import { LANGTRYCK_MS } from "../lib/apparark.js";
import { LANGTRYCK_SYNS } from "../components/useLangtryck.js";

/**
 * cllp/lifehub.app#1349, CP 2026-12-15: verktygen i toppen sparas på kontot, Anpassa syns, långtryck på ett verktyg öppnar dess "Ny …", och
 * räknaren står på verktyget på varje yta. Ramverkets del: långtrycket och räknaren på ytorna, Anpassa på sidan Verktyg och bottenradens tal.
 */

const tid = (/** @type {number} */ ms) => act(() => void vi.advanceTimersByTime(ms));
const IKON = <svg aria-hidden="true" />;
const FASTA = { idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } };

/** Håller ytan i hålltiden och släpper. */
function hallIn(/** @type {Element} */ yta) {
  fireEvent.pointerDown(yta, { button: 0, pointerType: "touch", clientX: 5, clientY: 5 });
  tid(LANGTRYCK_MS + 20);
  fireEvent.pointerUp(document, { clientX: 5, clientY: 5 });
}

describe("långtrycket på ett verktyg", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("en ikonlänk med appens långtryck öppnar det, sväljer klicket och dämpas medan den hålls", () => {
    const ny = vi.fn();
    const navigera = vi.fn();
    render(<OpsIconLink href="/bibliotek" label="Bibliotek" icon={IKON} onNavigate={navigera} langtryck={{ etikett: "Ny anteckning", onLangtryck: ny }} />);
    const lank = screen.getByRole("link", { name: "Bibliotek" });
    expect(lank).toHaveAttribute("data-langtryck");
    expect(lank).toHaveAttribute("aria-keyshortcuts", "Shift+F10");
    expect(lank.className).toContain(LANGTRYCK_SYNS);
    hallIn(lank);
    fireEvent.click(lank);
    expect(ny).toHaveBeenCalledTimes(1);
    expect(navigera).not.toHaveBeenCalled();
  });

  it("⛔ en ikonlänk utan något att skapa går inte att hålla in", () => {
    render(<OpsIconLink href="/sok" label="Sök" icon={IKON} />);
    const lank = screen.getByRole("link", { name: "Sök" });
    expect(lank).not.toHaveAttribute("data-langtryck");
    expect(lank).not.toHaveAttribute("aria-keyshortcuts");
    expect(lank.className).not.toContain(LANGTRYCK_SYNS);
  });

  it("⛔ skapa och langtryck på samma ikon kastar: en ikon har ett långtryck", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<OpsIconLink href="/inkorg" label="Inkorg" icon={IKON} skapa="arende" langtryck={{ etikett: "Ny", onLangtryck: () => {} }} />)).toThrow(/både skapa och langtryck/);
  });
});

describe("verktygsbladet med personens verktyg", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("visar räknaren på verktyget, öppnar verktygets Ny med ett långtryck och har inget långtryck utan något att skapa", async () => {
    const ny = vi.fn();
    const navigera = vi.fn((_h, e) => e?.preventDefault?.());
    const poster = [
      { href: "/inkorg", label: "Inkorg", icon: IKON, badge: 3 },
      { href: "/bibliotek", label: "Bibliotek", icon: IKON, langtryck: { etikett: "Ny anteckning", onLangtryck: ny } },
      { href: "/sok", label: "Sök", icon: IKON },
    ];
    render(<OpsAppShell flytandeNavigering snabbmenyer profilInnehall={<span>CP</span>} profilNamn="Claes Philip" onProfil={vi.fn()} personligaVerktyg={{ omfattning: "u1|g1", poster, valda: [], ordning: [], onSpara: vi.fn() }} brand="LifeHub" fasta={FASTA} moduler={[]} activeHref="/idag" onNavigate={navigera} apparArk={{ moduler: [], grupp: { moduler: [] }, farAndra: false }} meny={{ sektioner: [], onLoggaUt: vi.fn() }}><p>Innehåll</p></OpsAppShell>);
    fireEvent.click(within(screen.getByRole("navigation", { name: "Snabbnavigering" })).getByRole("button", { name: "Verktyg", exact: true }));
    await act(async () => {});
    const blad = screen.getByRole("dialog", { name: "Verktyg" });
    const inkorg = within(blad).getByRole("link", { name: /^Inkorg/ });
    expect(inkorg).toHaveAccessibleName("Inkorg 3 nya");
    expect(inkorg.querySelector("[data-verktyg-marke]")).not.toBeNull();
    const bibliotek = within(blad).getByRole("link", { name: "Bibliotek" });
    expect(bibliotek).toHaveAttribute("data-langtryck");
    hallIn(bibliotek);
    fireEvent.click(bibliotek);
    expect(ny).toHaveBeenCalledTimes(1);
    expect(navigera).not.toHaveBeenCalledWith("/bibliotek", expect.anything());
    const sok = within(blad).getByRole("link", { name: "Sök" });
    expect(sok).not.toHaveAttribute("data-langtryck");
    expect(sok).not.toHaveAttribute("aria-keyshortcuts");
  });

  it("verktyget i bubblan bär postens långtryck och räknare", () => {
    const ny = vi.fn();
    const poster = [{ href: "/bibliotek", label: "Bibliotek", icon: IKON, badge: 2, langtryck: { etikett: "Ny anteckning", onLangtryck: ny } }];
    render(<OpsAppShell flytandeNavigering profilInnehall={<span>CP</span>} profilNamn="Claes Philip" onProfil={vi.fn()} personligaVerktyg={{ omfattning: "u1|g1", poster, valda: ["/bibliotek"], ordning: [], onSpara: vi.fn() }} brand="LifeHub" fasta={FASTA} moduler={[]} activeHref="/idag" meny={{ sektioner: [], onLoggaUt: vi.fn() }}><p>Innehåll</p></OpsAppShell>);
    const lank = within(document.querySelector("[data-ops-toppkapsel]")).getByRole("link", { name: "Bibliotek" });
    expect(lank.querySelector("[data-ops-count-badge]")).not.toBeNull();
    hallIn(lank);
    expect(ny).toHaveBeenCalledTimes(1);
  });
});

describe("sidan Verktyg", () => {
  const MODULER = [
    { id: "bibliotek", namn: { sv: "Bibliotek", en: "Library" }, nav: [], routes: [], samlingar: [], kallor: {}, skapar: [], hubb: { ikon: IKON, rutt: "/bibliotek", delar: [{ id: "lista", namn: { sv: "Bibliotek" }, ikon: IKON, rutt: "/bibliotek/lista" }] } },
    { id: "projekt", namn: { sv: "Projekt", en: "Projects" }, nav: [], routes: [], samlingar: [], kallor: {}, skapar: [], hubb: { ikon: IKON, rutt: "/projekt", delar: [{ id: "lista", namn: { sv: "Projekt" }, ikon: IKON, rutt: "/projekt/lista" }] } },
  ];
  const GRUPP = { id: "g1", namn: "Travel", moduler: ["bibliotek", "projekt"] };
  const val = (/** @type {any} */ extra = {}) => ({ omfattning: "u1|g1", poster: [{ href: "/bibliotek", label: "Bibliotek" }, { href: "/projekt", label: "Projekt" }], valda: [], ordning: [], onSpara: vi.fn(), ...extra });

  it("visar Anpassa i huvudet, och öppen står formuläret för verktygen i toppen på sidan", () => {
    const onOppen = vi.fn();
    const { rerender } = render(<OpsGruppHubb grupp={GRUPP} moduler={MODULER} ram={false} anpassa={{ val: val(), oppen: false, onOppen }} />);
    const knapp = screen.getByRole("button", { name: "Anpassa verktygen i toppen" });
    expect(knapp).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(knapp);
    expect(onOppen).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("region", { name: "Verktyg i toppen" })).toBeNull();
    rerender(<OpsGruppHubb grupp={GRUPP} moduler={MODULER} ram={false} anpassa={{ val: val({ sparasPa: "konto" }), oppen: true, onOppen }} />);
    const del = screen.getByRole("region", { name: "Verktyg i toppen" });
    expect(within(del).getByText(/sparas på ditt konto för den här gruppen/)).toBeInTheDocument();
    fireEvent.click(within(del).getByRole("button", { name: "Avbryt" }));
    expect(onOppen).toHaveBeenLastCalledWith(false);
  });

  it("räknaren och långtrycket per verktyg, och en rad som säger att verktygen går att hålla in", () => {
    vi.useFakeTimers();
    try {
      const ny = vi.fn();
      render(<OpsGruppHubb grupp={GRUPP} moduler={MODULER} ram={false} badge={{ bibliotek: 4 }} genvagar={{ bibliotek: { langtryck: { etikett: "Ny anteckning", onLangtryck: ny } } }} />);
      const bibliotek = screen.getByRole("link", { name: "Bibliotek 4 nya" });
      expect(bibliotek).toHaveAttribute("data-langtryck");
      hallIn(bibliotek);
      expect(ny).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("link", { name: "Projekt" })).not.toHaveAttribute("data-langtryck");
      expect(document.querySelector("[data-grupphubb-langtryck]")).not.toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("⛔ utan genvägar står ingen rad om att hålla in, och utan anpassa ingen knapp", () => {
    render(<OpsGruppHubb grupp={GRUPP} moduler={MODULER} ram={false} />);
    expect(document.querySelector("[data-grupphubb-langtryck]")).toBeNull();
    expect(screen.queryByRole("button", { name: "Anpassa verktygen i toppen" })).toBeNull();
  });
});

describe("bottenradens räknare och formulärets ord", () => {
  it("posten Verktyg bär appens tal, och ett tal i fel form kastar", () => {
    const [, , hub] = byggFasta({ ...FASTA, hub: { href: "/verktyg", badge: 5 } }, [], "sv");
    expect(hub.badge).toBe(5);
    expect(byggFasta({ ...FASTA, hub: { href: "/verktyg", badge: 0 } }, [], "sv")[2]).not.toHaveProperty("badge");
    expect(() => validateFasta({ ...FASTA, hub: { href: "/verktyg", badge: -1 } }, "prov")).toThrow(/badge/);
    expect(() => validateFasta({ ...FASTA, hub: { href: "/verktyg", badge: 1.5 } }, "prov")).toThrow(/badge/);
  });

  it("formuläret säger enheten som förval och kontot när appen sparar där", () => {
    const val = { omfattning: "u|g", poster: [{ href: "/a", label: "A" }], valda: [], ordning: [], onSpara: vi.fn() };
    const { rerender } = render(<PersonligaVerktygForm val={val} sprak="sv" onKlar={vi.fn()} />);
    expect(screen.getByText(/gäller den här enheten/)).toBeInTheDocument();
    rerender(<PersonligaVerktygForm val={{ ...val, sparasPa: "konto" }} sprak="en" onKlar={vi.fn()} />);
    expect(screen.getByText(/saved to your account for this group/)).toBeInTheDocument();
  });
});

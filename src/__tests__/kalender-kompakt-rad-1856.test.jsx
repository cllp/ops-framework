import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OpsCalendar, VECKONUMMER_NYCKEL } from "../components/OpsCalendar.jsx";
import { OpsSprakProvider, OpsVeckonummerVal } from "../index.js";

/**
 * Kalenderns rad på telefon enligt beslutet i cllp/lifehub.app#1856 (avsnitt 1.5): väljaren med sitt ord, och resten i dess lista. jsdom räknar ingen CSS, så proven läser klassen
 * som döljer (`max-md:hidden`, `md:hidden`); måtten i 390 och 1280 px tas i appens webbläsarprov. Rött utan ändringen: fem ikoner utan ord, och "Alla kalendrar" bara för skärmläsaren.
 */
afterEach(cleanup);
const KALENDRAR = [
  { id: "styrelse", namn: "Styrelsen", farg: /** @type {4} */ (4), grupp: true, forvald: true },
  { id: "privat", namn: "Privat", farg: /** @type {5} */ (5) },
];
/** @param {Record<string, any>} [p] */
const kal = (p = {}) => (
  <OpsCalendar
    ariaLabel="Kalender"
    entries={[{ id: "m", date: "2026-10-12", title: "Möte", typ: "mote", status: "oppet" }]}
    today={new Date(2026, 9, 5, 12)}
    monthsBack={0}
    monthsForward={0}
    kalendrar={KALENDRAR}
    typer={[{ id: "mote", namn: "Möte" }]}
    statusWords={{ oppet: "Öppet", klart: "Klart" }}
    lagring={{ getItem: () => null, setItem: () => {} }}
    onSkapa={() => {}}
    tillganglighet={{ pa: false, onByt: () => {} }}
    verktygsradSlut={<button type="button">Inställningar</button>}
    {...p}
  />
);
const raden = () => screen.getByRole("toolbar", { name: "Kalenderverktyg" });
const knappar = () => within(raden()).getAllByRole("button").map((k) => k.getAttribute("aria-label") ?? k.textContent);
/** Knapparna som syns på telefon. */
const paTelefon = () => within(raden()).getAllByRole("button").filter((k) => !k.className.split(" ").includes("max-md:hidden")).map((k) => k.getAttribute("aria-label") ?? k.textContent);
const ALLA = ["Kalendrar: Alla kalendrar", "Tillgänglighet", "Visa året", "Veckonummer", "Typ och status", "Sök i kalendern", "Skapa", "Inställningar"];
const lista = () => {
  if (!screen.queryByRole("dialog", { name: "Kalendrar" })) fireEvent.click(screen.getByRole("button", { name: /^Kalendrar: / }));
  return /** @type {HTMLElement} */ (screen.getByRole("dialog", { name: "Kalendrar" }).querySelector("[data-kalenderval-verktyg]"));
};

describe("utan `kompaktRad` och `utanVerktyg`", () => {
  it("är raden och listan som förut", () => {
    render(kal());
    expect(knappar()).toEqual(ALLA);
    expect(paTelefon()).toEqual(ALLA.filter((n) => n !== "Skapa"));
    expect(within(raden()).getByText("Alla kalendrar").className).toContain("max-md:sr-only");
    fireEvent.click(screen.getByRole("button", { name: "Kalendrar: Alla kalendrar" }));
    expect(document.querySelector("[data-kalenderval-verktyg]")).toBeNull();
  });
});

describe("`kompaktRad`", () => {
  it("på telefon bara väljaren med sitt ord och appens kontroll, och från 768 px alla knappar", () => {
    render(kal({ kompaktRad: true }));
    expect(paTelefon()).toEqual(["Kalendrar: Alla kalendrar", "Inställningar"]);
    expect(within(raden()).getByText("Alla kalendrar").className).not.toContain("sr-only");
    expect(knappar()).toEqual(ALLA);
  });
  it("⛔ ingen funktion är borta: sök, tillgänglighet, året, typ och status står i listan, typ och status sist", () => {
    render(kal({ kompaktRad: true }));
    const l = lista();
    expect(l.className).toContain("md:hidden");
    expect(within(l).getAllByRole("button").map((k) => k.textContent)).toEqual(["Sök i kalendern", "Tillgänglighet", "Visa året", "Alla typer", "Möte", "Alla statusar", "Öppet", "Klart"]);
  });
  it("tillgänglighet växlar, och ett filter står på knappen", () => {
    const onByt = vi.fn();
    render(kal({ kompaktRad: true, tillganglighet: { pa: false, onByt } }));
    fireEvent.click(within(lista()).getByRole("button", { name: "Tillgänglighet" }));
    expect(onByt).toHaveBeenCalledWith(true);
    fireEvent.click(within(lista()).getByRole("button", { name: "Klart" }));
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    expect(document.querySelector("[data-kalenderval]")).toHaveAccessibleName("Kalendrar: Alla kalendrar, filtrerat");
    expect(document.querySelector("[data-kalenderval-filtrerat]")).toHaveTextContent("filtrerat");
  });
  it("sök stänger listan och ger fokus till sökfältet, och samma rad stänger det", async () => {
    render(kal({ kompaktRad: true }));
    fireEvent.click(within(lista()).getByRole("button", { name: "Sök i kalendern" }));
    const falt = await screen.findByRole("searchbox", { name: "Sök i kalendern" });
    await vi.waitFor(() => expect(document.querySelector("[data-kalenderval-verktyg]")).toBeNull());
    await new Promise((r) => setTimeout(r, 20));
    expect(falt).toHaveFocus();
    fireEvent.click(within(lista()).getByRole("button", { name: "Sök i kalendern" }));
    expect(screen.queryByRole("searchbox")).toBeNull();
  });
  it("utan kalendrar finns ingen lista, och raden är som förut", () => {
    render(kal({ kompaktRad: true, kalendrar: undefined }));
    expect(paTelefon()).toEqual(["Tillgänglighet", "Visa året", "Veckonummer", "Typ och status", "Sök i kalendern", "Inställningar"]);
  });
});

describe("`utanVerktyg`", () => {
  it("tar bort sök och plusset i raden, också ur listan, och dagpanelens Skapa står kvar", () => {
    render(kal({ kompaktRad: true, utanVerktyg: ["sok", "skapa"] }));
    expect(knappar()).toEqual(ALLA.filter((n) => n !== "Sök i kalendern" && n !== "Skapa"));
    expect(within(lista()).queryByRole("button", { name: "Sök i kalendern" })).toBeNull();
  });
  it("bara plusset", () => {
    render(kal({ utanVerktyg: ["skapa"] }));
    expect(knappar()).toEqual(ALLA.filter((n) => n !== "Skapa"));
  });
});

describe("OpsVeckonummerVal", () => {
  it("är samma val som knappen i raden: kalendern läser det när den visas", () => {
    /** @type {Record<string, string>} */
    const minne = {};
    const lagring = { getItem: (/** @type {string} */ n) => minne[n] ?? null, setItem: (/** @type {string} */ n, /** @type {string} */ v) => void (minne[n] = v) };
    render(<OpsVeckonummerVal lagring={lagring} />);
    const reglage = screen.getByRole("switch", { name: /Veckonummer/ });
    expect(reglage).not.toBeChecked();
    fireEvent.click(reglage);
    expect(reglage).toBeChecked();
    expect(minne[VECKONUMMER_NYCKEL]).toBe("1");
    cleanup();
    render(kal({ kompaktRad: true, lagring }));
    expect(document.querySelector("[data-veckonummer]")).not.toBeNull();
    cleanup();
    render(<OpsSprakProvider sprak="en"><OpsVeckonummerVal lagring={lagring} /></OpsSprakProvider>);
    expect(screen.getByRole("switch", { name: /Week numbers/ })).toBeChecked();
  });
});

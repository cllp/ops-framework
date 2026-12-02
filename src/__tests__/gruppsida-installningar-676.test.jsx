import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { OpsGruppSida } from "../components/OpsGruppSida.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";

/*
 * Gruppens kugghjul bredvid pennan (0.286.0, cllp/ops-framework#676).
 *
 * lifehub.app PR 1061 (cllp/lifehub.app#1053, skiva 1) gav gruppens sida ett kugghjul till gruppens inställningar. `OpsGruppSida` hade ingen plats
 * för det, så appen ritade sidans övre rad själv och kopierade ramverkets kolumnmått. Med `installningarHref` ritar sidan kugghjulet i
 * rubrikraden, bredvid pennan, med samma mönster som verktygens kugghjul (`ModulLageKnapp`). ⛔ Utan propen är raden som förut.
 */

const agare = { id: "g1", namn: { sv: "Alfa AB" }, roll: /** @type {const} */ ("agare") };
const medlem = { ...agare, roll: /** @type {const} */ ("medlem") };
const HREF = "/grupp/g1?lage=installningar";
const rubrik = () => /** @type {HTMLElement} */ (document.querySelector("[data-gruppsida-rubrik]"));

describe("OpsGruppSida installningarHref, utan propen", () => {
  it("⛔ inget kugghjul, och rubrikraden är märket, namnet och pennan som förut", () => {
    render(<OpsGruppSida grupp={agare} onRedigera={() => {}} />);
    expect(document.querySelector("[data-gruppsida-installningar]")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("link", { name: "Gruppens inställningar" })).toBeNull();
    // Raden: märket, namnblocket och pennan direkt i raden, ingen behållare runt pennan.
    const barn = [...rubrik().children];
    expect(barn).toHaveLength(3);
    expect(barn[2].tagName).toBe("BUTTON");
    expect(barn[2].getAttribute("aria-label")).toBe("Redigera grupp");
  });

  it("en medlem utan propen får varken penna eller kugghjul", () => {
    render(<OpsGruppSida grupp={medlem} onRedigera={() => {}} />);
    expect(rubrik().children).toHaveLength(2);
    expect(within(rubrik()).queryByRole("button")).toBeNull();
    expect(within(rubrik()).queryByRole("link")).toBeNull();
  });
});

describe("OpsGruppSida installningarHref, med propen", () => {
  it("⛔ kugghjulet står i samma rad som pennan, heter Gruppens inställningar och pekar på adressen", () => {
    render(<OpsGruppSida grupp={agare} onRedigera={() => {}} installningarHref={HREF} />);
    const lank = screen.getByRole("link", { name: "Gruppens inställningar" });
    expect(lank.getAttribute("href")).toBe(HREF);
    expect(lank.hasAttribute("data-gruppsida-installningar")).toBe(true);
    const penna = screen.getByRole("button", { name: "Redigera grupp" });
    // Samma rad, samma behållare, kugghjulet efter pennan.
    expect(rubrik().contains(lank)).toBe(true);
    expect(penna.parentElement).toBe(lank.parentElement);
    expect(Boolean(penna.compareDocumentPosition(lank) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    // Verktygens kugghjul: ikonen 22 px, dold för skärmläsaren, inget synligt ord.
    const ikon = /** @type {SVGElement} */ (lank.querySelector("svg"));
    expect(ikon.getAttribute("aria-hidden")).toBe("true");
    expect(ikon.getAttribute("width")).toBe("22");
    expect(lank.textContent).toBe("");
  });

  it("⛔ en medlem utan penna ser ändå kugghjulet, i rubrikraden", () => {
    render(<OpsGruppSida grupp={medlem} onRedigera={() => {}} installningarHref={HREF} />);
    expect(within(rubrik()).queryByRole("button")).toBeNull();
    expect(within(rubrik()).getByRole("link", { name: "Gruppens inställningar" }).getAttribute("href")).toBe(HREF);
  });

  it("ett tryck går genom onNavigate med adressen, som pennans och agentlänkens väg i appen", () => {
    const onNavigate = vi.fn((/** @type {string} */ _href, /** @type {any} */ e) => e.preventDefault());
    render(<OpsGruppSida grupp={agare} installningarHref={HREF} onNavigate={onNavigate} />);
    fireEvent.click(screen.getByRole("link", { name: "Gruppens inställningar" }));
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(onNavigate.mock.calls[0][0]).toBe(HREF);
  });

  it("på engelska heter det Group settings, ur sprak eller ur appens språk", () => {
    const { unmount } = render(<OpsGruppSida grupp={agare} sprak="en" installningarHref={HREF} />);
    expect(screen.getByRole("link", { name: "Group settings" })).toBeTruthy();
    unmount();
    render(
      <OpsSprakProvider sprak="en">
        <OpsGruppSida grupp={agare} installningarHref={HREF} />
      </OpsSprakProvider>,
    );
    expect(screen.getByRole("link", { name: "Group settings" })).toBeTruthy();
  });

  it("installningarEtikett byter namnet", () => {
    render(<OpsGruppSida grupp={agare} installningarHref={HREF} installningarEtikett="Inställningar för Alfa" />);
    expect(screen.getByRole("link", { name: "Inställningar för Alfa" })).toBeTruthy();
  });

  it("⛔ en tom adress eller ett tomt namn kastar, i stället för ett kugghjul som inte leder någonstans", () => {
    const fel = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<OpsGruppSida grupp={agare} installningarHref="" />)).toThrow(/installningarHref/);
    expect(() => render(<OpsGruppSida grupp={agare} installningarHref={HREF} installningarEtikett=" " />)).toThrow(/installningarEtikett/);
    fel.mockRestore();
  });
});

import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { OpsEventList } from "../components/OpsEventList.jsx";
import { OpsProvenance } from "../components/OpsProvenance.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";

/**
 * Proveniensens ord följer språket (cllp/lifehub.app#1090, testsvepet). Svepet såg "Människa: Created by …" i en engelsk händelselista:
 * ordet för skärmläsaren och märkets eget ord stod på svenska i komponenten.
 */
const skapad = new Date(Date.UTC(2026, 8, 29, 7, 12)).toISOString();

describe("OpsProvenance på personens språk (#1090)", () => {
  it("⛔ märkets ord på engelska under en engelsk app", () => {
    const { container } = render(
      <OpsSprakProvider sprak="en">
        <OpsProvenance kind="human" />
        <OpsProvenance kind="agent" />
        <OpsProvenance kind="auto" />
      </OpsSprakProvider>,
    );
    expect(container.textContent).toBe("HumanAgentAutomation");
  });
  it("⛔ skärmläsarens förled i händelselistan på engelska", () => {
    render(<OpsEventList sprak="en" events={[{ id: "h1", title: "Board meeting", daysLeft: 3, skapadAv: { namn: "Claes Philip", typ: "manniska" }, skapad }]} />);
    const rad = /** @type {HTMLElement} */ (document.querySelector("[data-ursprungsrad]"));
    expect(rad.textContent).toMatch(/^Human: Created by Claes Philip, /);
  });
  it("svenska utan språk, som förut", () => {
    const { container } = render(<OpsProvenance kind="human" label="Skapad av Kim" />);
    expect(container.textContent).toBe("Människa: Skapad av Kim");
  });
});

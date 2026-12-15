import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { OpsHandelsePanel } from "../components/OpsHandelsePanel.jsx";

// ⛔ lifehub.app#1337 (CP:s inspelning 2026-12-15 av Inkorgens detalj): knappraden ska stå fast i panelens botten. Den är `sticky bottom-0`,
// och ett sticky element rör sig bara inom sin förälder. Låg raden i en egen ruta lika hög som den själv grep `sticky` aldrig, och knappen
// hamnade sist i flödet. jsdom räknar ingen layout, så provet läser föräldern: raden ska ligga direkt i panelens kolumn.
describe("Knappraden i detaljpanelen (lifehub.app#1337)", () => {
  it("ligger direkt i panelens kolumn, så att sticky bottom-0 kan gripa", () => {
    render(<OpsHandelsePanel handelse={{ id: "h1", titel: "Meddelande till inkorgen" }} onTillbaka={() => {}} knapprad={{ atgarder: [{ id: "oppna", etikett: "Öppna i Inkorgen", href: "/inkorg?post=1" }] }} />);
    const rad = /** @type {HTMLElement} */ (document.querySelector("[data-knapprad]"));
    expect(rad).not.toBeNull();
    expect(rad.className.split(/\s+/)).toEqual(expect.arrayContaining(["sticky", "bottom-0"]));
    // lifehub.app#1351: med den flytande raden fortsätter radens yta ned genom panelens luft till skärmens kant (0 utan den raden).
    expect(rad.className.split(/\s+/)).toEqual(expect.arrayContaining(["after:top-full", "after:h-[var(--panel-lyft,0px)]", "after:bg-canvas"]));
    expect(rad.parentElement?.hasAttribute("data-handelsepanel")).toBe(true);
  });
});

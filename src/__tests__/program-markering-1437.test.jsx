import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OpsKommentarer } from "../components/OpsKommentarer.jsx";
import { OpsOmrostning, OpsOmrostningAnsikten } from "../components/OpsOmrostning.jsx";

/*
 * En API-nyckel är ett program och aldrig en medlem (cllp/lifehub.app#1437): den ritas med sin bild (nyckeln), aldrig med en AI-agents antenn
 * och aldrig med en människas initialer. Appen säger det genom `agentFor(uid)`: `{ program: true, bild }`.
 */

const BILD = "data:image/svg+xml,nyckel";
const program = { uid: "key_1", namn: "Byggnyckeln", typ: "agent" };
const kommentar = { id: "k1", text: "Deploy klar", skapad: "2026-12-24T10:00:00.000Z", skapadAv: program };
const antennen = () => document.querySelector("[data-agentantenn], [data-agentmarke]");

describe("OpsKommentarer och ett program", () => {
  const rita = (/** @type {any} */ agentFor, av = program) => render(<OpsKommentarer kommentarer={[{ ...kommentar, skapadAv: av }]} uid="anna" onSkriv={() => {}} agentFor={agentFor} />);

  it("{ program: true, bild } ritar bilden utan antenn, också när kommentaren säger agent", () => {
    const { container } = rita(() => ({ program: true, bild: BILD }));
    expect(antennen()).toBeNull();
    expect(container.querySelector("img")?.getAttribute("src")).toBe(BILD);
  });

  it("utan bild ritas en nyckel, aldrig initialer", () => {
    const { container } = rita(() => ({ program: true }));
    expect(antennen()).toBeNull();
    const marke = /** @type {HTMLElement} */ (container.querySelector('[role="img"][aria-label="Byggnyckeln"]'));
    expect(marke.textContent).toBe("");
    expect(marke.querySelector(".lucide-key-round")).toBeTruthy();
  });

  it("en agent är som förut: antenn, också med bild", () => {
    rita(() => ({ bild: BILD }), { ...program, typ: "manniska" });
    expect(antennen()).toBeTruthy();
  });
});

describe("Omröstningens ansikten och ett program", () => {
  it("bilden ur agentFor ritas utan antenn", () => {
    const { container } = render(<OpsOmrostningAnsikten roster={["key_1"]} namnFor={() => "Byggnyckeln"} agentFor={() => ({ program: true, bild: BILD })} />);
    expect(antennen()).toBeNull();
    expect(container.querySelector("img")?.getAttribute("src")).toBe(BILD);
  });

  it("utan bild i svaret gäller bildFor, och utan båda ritas nyckeln", () => {
    const { container, rerender } = render(<OpsOmrostningAnsikten roster={["key_1"]} namnFor={() => "Byggnyckeln"} bildFor={() => BILD} agentFor={() => ({ program: true })} />);
    expect(antennen()).toBeNull();
    expect(container.querySelector("img")?.getAttribute("src")).toBe(BILD);
    rerender(<OpsOmrostningAnsikten roster={["key_1"]} namnFor={() => "Byggnyckeln"} agentFor={() => ({ program: true })} />);
    expect(container.querySelector(".lucide-key-round")).toBeTruthy();
  });

  it("OpsOmrostning skickar svaret vidare", () => {
    const { container } = render(<OpsOmrostning id="o" fraga="Nu?" alternativ={[{ id: "a", text: "Ja", antal: 1, roster: ["key_1"] }]} antalRostande={1} namnFor={() => "Byggnyckeln"} agentFor={() => ({ program: true, bild: BILD })} />);
    expect(antennen()).toBeNull();
    expect(container.querySelector("img")?.getAttribute("src")).toBe(BILD);
  });
});

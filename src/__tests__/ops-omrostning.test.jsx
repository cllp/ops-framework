import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { OpsOmrostning } from "../components/OpsOmrostning.jsx";

/**
 * Det delade omröstningskortet (cllp/lifehub.app#438). Chatten och datumomröstningen ska rita samma yta.
 * 390 px mäts i `check:skalyta` avsnitt 64 mot den byggda ytan. Här mäts att fältet bär `basis-full`, alltså tar raden.
 */

const namnFor = (/** @type {string} */ uid) => ({ anna: "Anna", bo: "Bo", cia: "Cia", dan: "Dan", eva: "Eva" })[uid] ?? uid;

const FEM = ["anna", "bo", "cia", "dan", "eva"];

describe("OpsOmrostning", () => {
  it("ritar frågan, ansikten och +N, och en tryckning röstar", async () => {
    const onRosta = vi.fn();
    render(
      <OpsOmrostning
        id="m1"
        fraga="Vilken dag?"
        antalRostande={5}
        namnFor={namnFor}
        onRosta={onRosta}
        alternativ={[
          { id: "a", text: "Fredag", antal: 5, egen: false, roster: FEM },
          { id: "b", text: "Lördag", antal: 0, egen: false, roster: [] },
        ]}
      />,
    );
    expect(screen.getByText("Vilken dag?")).toBeTruthy();
    const fre = screen.getByRole("button", { name: "Fredag, 5 röster" });
    const ansikten = /** @type {HTMLElement} */ (fre.querySelector("[data-ansikten]"));
    expect(ansikten.querySelector("[data-fler-ansikten]")?.textContent).toBe("+2");
    fireEvent.click(screen.getByRole("button", { name: "Lördag, 0 röster" }));
    expect(onRosta).toHaveBeenCalledWith("b");
  });

  it("⛔ fältet Nytt alternativ tar raden: basis-full, så det inte blir en smal remsa vid 390 px", async () => {
    const onLaggTill = vi.fn(async () => {});
    render(
      <OpsOmrostning
        id="m1"
        fraga="Vilken dag?"
        antalRostande={0}
        namnFor={namnFor}
        kanLaggaTill
        onLaggTill={onLaggTill}
        alternativ={[
          { id: "a", text: "Fredag", antal: 0, roster: [] },
          { id: "b", text: "Lördag", antal: 0, roster: [] },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Lägg till alternativ" }));
    const falt = screen.getByLabelText("Nytt alternativ");
    expect(falt.className).toMatch(/\bbasis-full\b/);
    fireEvent.change(falt, { target: { value: "Söndag" } });
    fireEvent.submit(falt.closest("form") ?? falt);
    await waitFor(() => expect(onLaggTill).toHaveBeenCalledWith("Söndag", ["Fredag", "Lördag"]));
  });

  it("utan onRosta är raden visning, och extra ritas under alternativet", () => {
    render(
      <OpsOmrostning
        id="h1"
        fraga="Vilket datum passar?"
        antalRostande={2}
        namnFor={namnFor}
        visaBock={false}
        bred
        alternativ={[{ id: "f1", text: "Torsdag 5 november", antal: 2, roster: ["anna", "bo"], extra: <p>Ja, Kanske, Nej</p>, dataForslag: true, bast: true }]}
      />,
    );
    expect(screen.queryByRole("button", { name: /Torsdag 5 november/ })).toBeNull();
    expect(document.querySelector("[data-forslag='f1']")).toBeTruthy();
    expect(screen.getByText("Ja, Kanske, Nej")).toBeTruthy();
    expect(document.querySelector("[data-ansikten]")).toBeTruthy();
  });
});

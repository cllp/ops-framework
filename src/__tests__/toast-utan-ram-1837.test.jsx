import { describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { OpsToastProvider, useOpsToast } from "../components/OpsToast.jsx";

/** cllp/lifehub.app#1837 punkt 1: den kompakta rutans knapp utan egen ram, så att det blir en ruta och inte två. */
function Visa({ toast }) {
  const { show } = useOpsToast();
  return <button onClick={() => show(toast)}>Visa</button>;
}

async function visa(toast) {
  render(<OpsToastProvider><Visa toast={toast} /></OpsToastProvider>);
  await act(async () => fireEvent.click(screen.getByText("Visa")));
  return screen.findByRole("button", { name: "Försök igen" });
}

const toast = (atgard = {}, kompakt = true) => ({ title: "Kalendrar saknas", kompakt, atgard: { etikett: "Försök igen", onKlick: () => {}, ...atgard } });

describe("toastens knapp utan ram", () => {
  it("med utanRam har knappen ingen ram och ingen fylld yta", async () => {
    const knapp = await visa(toast({ utanRam: true }));
    expect(knapp.className).toContain("border-transparent");
    expect(knapp.className).not.toContain("border-line-strong");
    expect(knapp.className).not.toContain("bg-raised");
  });

  it("utan utanRam är knappen som förut", async () => {
    const knapp = await visa(toast());
    expect(knapp.className).toContain("border-line-strong");
    expect(knapp.className).toContain("bg-raised");
  });

  it("utanRam hör till den kompakta rutan och kastar annars", () => {
    const tyst = vi.spyOn(console, "error").mockImplementation(() => {});
    let show;
    const Las = () => {
      show = useOpsToast().show;
      return null;
    };
    render(<OpsToastProvider><Las /></OpsToastProvider>);
    expect(() => show(toast({ utanRam: true }, false))).toThrow(/utanRam/);
    tyst.mockRestore();
  });
});

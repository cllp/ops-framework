import { describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { OpsModal } from "../components/OpsModal.jsx";
import { OpsToastProvider, useOpsToast } from "../components/OpsToast.jsx";

/*
 * ⛔ EN VARNING SOM LAGTS MEDAN EN DIALOG VAR ÖPPEN GICK INTE ATT STÄNGA OCH STÄNGDE DIALOGEN (cllp/lifehub.app#1218). En modal gör resten av sidan
 * otryckbar, och toastens viewport saknade `pointer-events-auto` och märket `OVANFOR_PANEL`: krysset var död på en riktig skärm, och ett tryck där
 * räknades som ett tryck utanför. Provet läser märkena (jsdom räknar inte pointer-events) och att ett tryck på krysset inte stänger dialogen.
 */
function Visa({ stang }) {
  const { show } = useOpsToast();
  return (
    <OpsModal open onOpenChange={(o) => { if (!o) stang(); }} title="Dialog">
      <button onClick={() => show({ title: "Något saknas", tone: "info", kvar: true })}>Visa</button>
    </OpsModal>
  );
}
describe("toast över en öppen dialog, #1218", () => {
  it("viewporten är otryckbar-säker och ligger ovanför panelen, och krysset stänger varningen men inte dialogen", async () => {
    const stang = vi.fn();
    render(<OpsToastProvider><Visa stang={stang} /></OpsToastProvider>);
    await act(async () => fireEvent.click(screen.getByText("Visa")));
    const viewport = document.querySelector("[data-ops-ovanfor-panel]");
    expect(viewport).not.toBeNull();
    expect(viewport.className).not.toContain("pointer-events-auto");
    expect(document.querySelector("[data-toast-kvar]").className).toContain("pointer-events-auto");
    const kryss = /** @type {HTMLElement} */ (document.querySelector("[data-toast-kvar] button[aria-label='Stäng']"));
    await act(async () => { fireEvent.pointerDown(kryss); fireEvent.click(kryss); });
    expect(document.querySelector("[data-toast-kvar]")).toBeNull();
    expect(stang).not.toHaveBeenCalled();
  });
});

describe("tom viewport, #1218", () => {
  it("ger inte pointer-events-auto, så att tryck på det som ligger under går igenom", () => {
    const klick = vi.fn();
    render(<OpsToastProvider><button onClick={klick}>Under</button></OpsToastProvider>);
    const viewport = /** @type {HTMLElement} */ (document.querySelector("[data-ops-ovanfor-panel]"));
    expect(viewport.className).not.toMatch(/pointer-events-auto/);
    expect(viewport.querySelector("[data-toast-kvar]")).toBeNull();
    fireEvent.click(screen.getByText("Under"));
    expect(klick).toHaveBeenCalledOnce();
  });
});

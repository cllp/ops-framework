import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { OpsGruppanelGlas } from "../components/OpsGruppanelGlas.jsx";

/**
 * ⛔ HÄNDELSEN (cllp/lifehub.app#1442). På telefonen fanns ingen väg till hemgruppens inställningar: gruppanelens rader var bara ikon och namn,
 * och hemgruppens start (översikten) har inget kugghjul. CP 2026-12-17: "Kugghjul i panelen".
 *
 * ⛔ RÖTT UTAN ÄNDRINGEN: panelen ritade inget kugghjul och tog inte emot `onRedigera`.
 */

const GRUPPER = [
  { id: "hem", namn: "Claes", roll: /** @type {const} */ ("agare") },
  { id: "dev", namn: "Dev", roll: /** @type {const} */ ("admin") },
  { id: "kul", namn: "Kulturrum", roll: /** @type {const} */ ("medlem") },
];

function smalSkarm() {
  window.matchMedia = /** @type {any} */ ((/** @type {string} */ q) => ({
    matches: q.includes("47.99rem"),
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
  }));
}

const vanta = (/** @type {number} */ ms) => act(() => new Promise((r) => setTimeout(r, ms)));

afterEach(() => {
  cleanup();
  // @ts-ignore
  delete window.matchMedia;
});

/** @param {{ aktiv: string, onRedigera?: (id: string) => void, onOppen?: (o: boolean) => void }} p */
function rita({ aktiv, onRedigera, onOppen = () => {} }) {
  smalSkarm();
  render(<OpsGruppanelGlas oppen onOppen={onOppen} grupper={GRUPPER} aktiv={aktiv} onValj={() => {}} onRedigera={onRedigera} />);
  return /** @type {HTMLElement} */ (document.querySelector("[data-gruppanel-glas]"));
}

describe("kugghjulet i gruppanelen (#1442)", () => {
  it("⛔ hemgruppen man står i har ett kugghjul, och bara den raden", async () => {
    const p = rita({ aktiv: "hem", onRedigera: () => {} });
    await vanta(0);
    const kugg = within(p).getAllByRole("button", { name: /^Inställningar för/ });
    expect(kugg.map((k) => k.getAttribute("aria-label"))).toEqual(["Inställningar för Claes"]);
  });

  it("⛔ ett tryck stänger panelen och leder till gruppens inställningar", async () => {
    const onRedigera = vi.fn();
    const onOppen = vi.fn();
    const p = rita({ aktiv: "dev", onRedigera, onOppen });
    await vanta(0);
    fireEvent.click(within(p).getByRole("button", { name: "Inställningar för Dev" }));
    await vanta(50);
    expect(onOppen).toHaveBeenCalledWith(false);
    expect(onRedigera).toHaveBeenCalledWith("dev");
  });

  it("en medlem utan rätt att ändra får inget kugghjul, och inte heller utan onRedigera", async () => {
    let p = rita({ aktiv: "kul", onRedigera: () => {} });
    await vanta(0);
    expect(within(p).queryByRole("button", { name: /^Inställningar för/ })).toBeNull();
    cleanup();
    p = rita({ aktiv: "hem" });
    await vanta(0);
    expect(within(p).queryByRole("button", { name: /^Inställningar för/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Claes" })).toBeTruthy();
  });
});

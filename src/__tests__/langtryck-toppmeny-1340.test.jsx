import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { LANGTRYCK_MS } from "../lib/apparark.js";

/*
 * cllp/lifehub.app#1340: den flytande Meny-knappen i toppen har samma långtryck som bottenradens Meny, gruppanelen. Ett tryck öppnar
 * menyn som förut.
 */

/** @param {boolean} smal Telefonen: `md` svarar smal, allt annat nej. */
function skarm(smal) {
  window.matchMedia = /** @type {any} */ ((/** @type {string} */ q) => ({ matches: smal && q.includes("47.99rem"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
}
let fore;
beforeEach(() => {
  fore = window.matchMedia;
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  window.matchMedia = fore;
});

const rita = () =>
  render(
    <OpsAppShell
      flytandeNavigering
      profilInnehall={<span>CP</span>}
      profilNamn="Claes Philip"
      onProfil={() => {}}
      brand="Ops"
      fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }}
      moduler={[]}
      activeHref="/idag"
      grupper={{ lista: [{ id: "g1", namn: "Claes", roll: "agare" }, { id: "g2", namn: "Dev", roll: "medlem" }], aktiv: "g1", onValj: () => {} }}
      meny={{ sektioner: [[{ key: "aktivitet", etikett: "Aktivitet", onClick: () => {} }]], onLoggaUt: () => {} }}
    >
      <p>innehåll</p>
    </OpsAppShell>,
  );

const meny = () => screen.getByRole("button", { name: "Meny", exact: true });
/** @param {string} typ */
const peka = (typ) => {
  const ev = new MouseEvent(typ, { bubbles: true, cancelable: true, clientX: 10, clientY: 10, button: 0 });
  Object.defineProperty(ev, "pointerType", { value: "touch" });
  act(() => {
    meny().dispatchEvent(ev);
  });
};
const hall = () => {
  vi.useFakeTimers();
  peka("pointerdown");
  act(() => {
    vi.advanceTimersByTime(LANGTRYCK_MS + 10);
  });
  peka("pointerup");
  vi.useRealTimers();
};

describe("långtryck på den flytande Meny-knappen i toppen", () => {
  it("öppnar gruppanelen på telefon, och klicket vid släppet öppnar inte menyn", async () => {
    skarm(true);
    rita();
    hall();
    fireEvent.click(meny());
    expect(await screen.findByRole("dialog", { name: "Byt grupp" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Aktivitet" })).toBeNull();
    expect(screen.queryByRole("dialog", { name: "Meny" })).toBeNull();
  });

  it("Shift+F10 öppnar samma panel, och kortkommandot står på knappen", async () => {
    skarm(true);
    rita();
    expect(meny().getAttribute("aria-keyshortcuts")).toBe("Shift+F10");
    fireEvent.keyDown(meny(), { key: "F10", shiftKey: true });
    expect(await screen.findByRole("dialog", { name: "Byt grupp" })).toBeInTheDocument();
  });

  it("ett vanligt tryck öppnar menyn som förut", async () => {
    skarm(true);
    rita();
    fireEvent.click(meny());
    await waitFor(() => expect(screen.getByRole("dialog", { name: "Meny" })).toBeInTheDocument());
  });

  it("⛔ på bred skärm finns ingen panel att öppna, så knappen har inget långtryck", () => {
    skarm(false);
    rita();
    expect(meny().getAttribute("aria-keyshortcuts")).toBeNull();
  });
});

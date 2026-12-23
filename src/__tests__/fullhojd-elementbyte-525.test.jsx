import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { useRef } from "react";

import { useFullHeight } from "../lib/fullHeight.js";

/*
 * cllp/ops-framework#525: `useFullHeight(ref)` körde sin effekt bara när ref-objektet byttes, aldrig när `ref.current` byttes.
 * Granskningen av PR 524 (0.190.0): gästens telefonsida blev 965 px hög i 844 när ljud spelade, eftersom ett `key` bytte elementet under hooken och
 * mätningen satt kvar på det gamla, urkopplade elementet. Rättat då i komponenten; det här provet vaktar hooken själv.
 * ⛔ RÖTT MOT DEN GAMLA HOOKEN: efter bytet mäts fortfarande det gamla elementets topp (100), inte det nyas (300).
 */

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** @param {{ nyckel: string }} props */
function Yta({ nyckel }) {
  const ref = useRef(/** @type {HTMLDivElement | null} */ (null));
  const stil = useFullHeight(ref);
  return <div key={nyckel} ref={ref} data-yta={nyckel} data-topp={/** @type {any} */ (stil)["--fullhojd-topp"]} data-botten={/** @type {any} */ (stil)["--fullhojd-botten"]} data-under={/** @type {any} */ (stil)["--fullhojd-under"]} />;
}

describe("useFullHeight följer elementet, inte bara ref-objektet (#525)", () => {
  it("⛔ när elementet under hooken byts mäts det nya elementet", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function () {
      const topp = this.getAttribute("data-yta") === "b" ? 300 : 100;
      return /** @type {DOMRect} */ ({ top: topp, bottom: topp + 10, left: 0, right: 0, width: 0, height: 10, x: 0, y: topp, toJSON() {} });
    });
    const { rerender, container } = render(<Yta nyckel="a" />);
    expect(container.querySelector("[data-yta]")?.getAttribute("data-topp")).toBe("100px");
    act(() => rerender(<Yta nyckel="b" />));
    const yta = container.querySelector("[data-yta]");
    expect(yta?.getAttribute("data-yta")).toBe("b");
    expect(yta?.getAttribute("data-topp")).toBe("300px");
  });
});

describe("ytan följer raderna som glider undan (cllp/lifehub.app#1472)", () => {
  /** @param {Record<string, number>} topp Läget per testnod, ändras under provet. */
  const ritaLagen = (topp) =>
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function () {
      const t = this.matches("nav") ? topp.nav : topp.yta;
      return /** @type {DOMRect} */ ({ top: t, bottom: t + 10, left: 0, right: 0, width: 20, height: 10, x: 0, y: t, toJSON() {} });
    });
  const las = (/** @type {Element} */ container) => /** @type {HTMLElement} */ (container.querySelector("[data-yta]")).getAttribute("data-topp");

  it("mäter om vid skalets besked och när övergången är slut, fast ingen yta bytt storlek", async () => {
    const topp = { yta: 100, nav: 700 };
    ritaLagen(topp);
    const { container } = render(<><header data-ops-topprad="" /><Yta nyckel="a" /></>);
    expect(las(container)).toBe("100px");
    topp.yta = 40;
    act(() => void window.dispatchEvent(new Event("ops-layout")));
    expect(las(container)).toBe("40px");
    topp.yta = 10;
    fireEvent.transitionEnd(/** @type {Element} */ (container.querySelector("header")), { propertyName: "margin-bottom" });
    await waitFor(() => expect(las(container)).toBe("10px"));
  });

  it("⛔ en bottenrad som glidit undan räknas på sin plats, och ytan går till fönstrets kant", () => {
    ritaLagen({ yta: 100, nav: 700 });
    vi.stubGlobal("innerHeight", 800);
    try {
      const { container } = render(
        <div data-ops-skroll-dold="">
          <Yta nyckel="a" />
          <nav data-ops-bottenrad="" style={{ visibility: "hidden" }} />
        </div>,
      );
      const yta = /** @type {HTMLElement} */ (container.querySelector("[data-yta]"));
      expect([yta.getAttribute("data-botten"), yta.getAttribute("data-under")]).toEqual(["700px", "100px"]);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

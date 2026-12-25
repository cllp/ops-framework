import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

/*
 * cllp/lifehub.app#1340: en meny som öppnas med Shift+F10 öppnas vid raden. Menyn (`OpsAtgardsblad`) byts mot en som bara skriver ner
 * var den ombads öppnas, eftersom jsdom inte har någon layout att läsa av.
 */
const sett = vi.hoisted(() => /** @type {any} */ ({}));
vi.mock("../components/OpsAtgardsblad.jsx", () => ({
  OpsAtgardsblad: (/** @type {any} */ props) => {
    Object.assign(sett, { vid: props.oppnadVid, aterFokus: props.aterFokus?.current ?? null });
    return props.oppnadVid ? <div role="menu" /> : null;
  },
}));

const { RadGester } = await import("../components/RadGester.jsx");

describe("OpsRadGester vid tangentbordet", () => {
  it("⛔ Shift+F10 utan något pekartryck öppnar menyn vid raden, inte i skärmens hörn, och fokus går tillbaka dit", () => {
    const { container } = render(
      <RadGester namn="Faktura" poster={[{ id: "a", etikett: "Arkivera", onValj: () => {} }]}>
        <button type="button">Faktura</button>
      </RadGester>,
    );
    const rad = /** @type {HTMLElement} */ (container.querySelector("[data-ops-radgester]"));
    const knapp = screen.getByRole("button", { name: "Faktura" });
    vi.spyOn(rad, "getBoundingClientRect").mockReturnValue(/** @type {DOMRect} */ ({ left: 20, top: 300, right: 220, bottom: 340, width: 200, height: 40 }));
    vi.spyOn(knapp, "getBoundingClientRect").mockReturnValue(/** @type {DOMRect} */ ({ left: 28, top: 302, right: 200, bottom: 338, width: 172, height: 36 }));
    knapp.focus();
    fireEvent.keyDown(knapp, { key: "F10", shiftKey: true });
    expect(sett.vid).toEqual({ x: 28, y: 340, rad });
    expect(sett.aterFokus).toBe(knapp);
  });

  it("⛔ ett tidigare tryck på en annan plats gäller inte ett senare Shift+F10", () => {
    const { container } = render(
      <RadGester namn="Faktura" poster={[{ id: "a", etikett: "Arkivera", onValj: () => {} }]}>
        <button type="button">Faktura</button>
      </RadGester>,
    );
    const rad = /** @type {HTMLElement} */ (container.querySelector("[data-ops-radgester]"));
    const knapp = screen.getByRole("button", { name: "Faktura" });
    const ev = new MouseEvent("pointerdown", { bubbles: true, clientX: 190, clientY: 900 });
    Object.defineProperty(ev, "pointerType", { value: "mouse" });
    fireEvent(knapp, ev);
    vi.spyOn(rad, "getBoundingClientRect").mockReturnValue(/** @type {DOMRect} */ ({ left: 20, top: 100, right: 220, bottom: 140, width: 200, height: 40 }));
    vi.spyOn(knapp, "getBoundingClientRect").mockReturnValue(/** @type {DOMRect} */ ({ left: 20, top: 100, right: 220, bottom: 140, width: 200, height: 40 }));
    fireEvent.keyDown(knapp, { key: "ContextMenu" });
    expect(sett.vid).toEqual({ x: 20, y: 140, rad });
  });
});

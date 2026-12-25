import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LANGTRYCK_MS } from "../lib/apparark.js";
import { PlatsInstallningar } from "../components/BibliotekPlatser.jsx";
import { OpsBibliotek } from "../components/OpsBibliotek.jsx";

/*
 * cllp/lifehub.app#1340: håll in en plats och få samma val som ⋮ (väljaren och panelen) eller som knapparna på raden (kugghjulet).
 */

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** @param {Element} el @param {string} typ */
function peka(el, typ) {
  const ev = new MouseEvent(typ, { bubbles: true, cancelable: true, clientX: 30, clientY: 40, button: 0 });
  Object.defineProperty(ev, "pointerType", { value: "touch" });
  act(() => {
    el.dispatchEvent(ev);
  });
}
function hall(el) {
  vi.useFakeTimers();
  peka(el, "pointerdown");
  act(() => {
    vi.advanceTimersByTime(LANGTRYCK_MS + 10);
  });
  peka(el, "pointerup");
  vi.useRealTimers();
}
const val = async () => (await screen.findAllByRole("menuitem")).map((m) => m.textContent);

const jag = { uid: "u1", roll: "agare" };
const egna = {
  platser: [{ id: "p1", plats: "plats~g1~p1", namn: "Demos", skapadAv: { uid: "u1" } }],
  onByttNamn: () => {},
  onArkivera: () => {},
};

const rita = () =>
  render(
    <OpsBibliotek
      poster={[]}
      jag={jag}
      platser={[{ id: "g1", namn: "Gruppen" }, { id: "plats~g1~p1", namn: "Demos" }]}
      plats="g1"
      onPlats={() => {}}
      egnaPlatser={egna}
      hubHref="/hub"
      onOppna={() => {}}
      onStang={() => {}}
      onSkapa={() => {}}
    />,
  );

describe("långtryck på en plats", () => {
  it("i väljaren ger samma val som ⋮, och Byt namn öppnar dialogen", async () => {
    rita();
    fireEvent.click(screen.getByRole("button", { name: /Vilket bibliotek/ }));
    const rad = await screen.findByRole("menuitemradio", { name: "Demos" });
    hall(rad);
    fireEvent.click(rad);
    expect(await val()).toEqual(["Byt namn", "Arkivera"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Byt namn" }));
    expect(await screen.findByRole("dialog", { name: "Byt namn" })).toBeInTheDocument();
  });

  it("⛔ gruppens egen plats har inget långtryck", async () => {
    rita();
    fireEvent.click(screen.getByRole("button", { name: /Vilket bibliotek/ }));
    const rad = await screen.findByRole("menuitemradio", { name: "Gruppen" });
    expect(rad.getAttribute("aria-keyshortcuts")).toBeNull();
    hall(rad);
    expect(screen.queryByRole("menuitem")).toBeNull();
  });

  it("under kugghjulet ger raden samma val som knapparna på den", async () => {
    render(<PlatsInstallningar egna={egna} jag={jag} sprak="sv" />);
    hall(screen.getByText("Demos"));
    expect(await val()).toEqual(["Byt namn", "Arkivera"]);
  });
});

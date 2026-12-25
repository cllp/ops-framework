import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OpsAppShell } from "../components/OpsAppShell.jsx";

/*
 * cllp/lifehub.app#1340: gruppikonens genväg (Ny grupp) nås också med högerklick. Att ett finger håller in den på en pekskärm mättes i
 * Chromium och fungerade redan.
 */

afterEach(() => cleanup());

describe("gruppikonens genväg", () => {
  it("högerklick öppnar Ny grupp, en gång", () => {
    const onSkapa = vi.fn();
    render(
      <OpsAppShell brand="Ops" fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }} activeHref="/idag" meny={{ sektioner: [], onLoggaUt: () => {} }} grupper={{ lista: [{ id: "g1", namn: "Claes", roll: "agare" }], aktiv: "g1", onValj: () => {}, onSkapa }}>
        <p>x</p>
      </OpsAppShell>,
    );
    const ram = /** @type {HTMLElement} */ (document.querySelector('[data-skapa-genvag="grupp"]'));
    act(() => {
      fireEvent.contextMenu(ram.querySelector("button"));
    });
    expect(onSkapa).toHaveBeenCalledTimes(1);
  });
});

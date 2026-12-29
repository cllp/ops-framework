import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LANGTRYCK_MS } from "../lib/apparark.js";
import { OpsAtgardsblad } from "../components/OpsAtgardsblad.jsx";
import { OpsButton } from "../components/OpsButton.jsx";
import { OpsListrad, OpsListradLista } from "../components/OpsListrad.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
import { RadGester } from "../components/RadGester.jsx";

/*
 * cllp/lifehub.app#1840: beloppet och knappen till höger på listraden. Ekonomi och Webbplats ritade egna rader för det, eftersom raden saknade platsen.
 * Bredderna (320 och 390 px, ett långt namn mot ett belopp, 44 px) mäts i en webbläsare (`scripts/listrad-hoger-matt.mjs`), här provas beteendet.
 */
const NAMN = "Netflix International B.V. Amsterdam, familjeabonnemang";
const rita = (/** @type {Partial<Parameters<typeof OpsListrad>[0]>} */ p = {}, sprak = "sv") =>
  render(
    <OpsSprakProvider sprak={sprak}>
      <OpsListradLista ariaLabel="Prov">
        <OpsListrad namn={NAMN} titel={NAMN} {...p} />
      </OpsListradLista>
    </OpsSprakProvider>,
  );
const raden = () => /** @type {HTMLElement} */ (document.querySelector("[data-listrad]"));
const meny = (/** @type {() => void} */ onValj = () => {}) => <OpsAtgardsblad baraKnapp namn={NAMN} poster={[{ id: "bort", etikett: "Ta bort", onValj }]} />;
const ordning = () => [...raden().querySelectorAll("[data-titel], [data-listrad-varde], [data-listrad-hoger], [data-listrad-pil]")].map((e) => Object.keys(/** @type {HTMLElement} */ (e).dataset)[0]);

describe("värdet till höger", () => {
  it("står efter namnet med siffror i samma bredd, och bryts eller kortas inte", () => {
    rita({ varde: "249 kr" });
    const varde = /** @type {HTMLElement} */ (raden().querySelector("[data-listrad-varde]"));
    expect(varde).toHaveTextContent("249 kr");
    expect(varde).toHaveClass("tabular-nums", "text-right", "whitespace-nowrap");
    expect(varde.className).not.toMatch(/truncate|min-w-0/);
    expect(varde.parentElement).toHaveClass("shrink-0", "pointer-events-none");
    expect(ordning()).toEqual(["titel", "listradVarde"]);
  });

  it("ett tryck på värdet är ett tryck på raden", () => {
    rita({ varde: "249 kr", utfallning: "Dragningarna" });
    fireEvent.click(screen.getByText("249 kr"));
    expect(raden().hasAttribute("data-oppen")).toBe(true);
  });

  it("noll är ett värde, tomt är inget", () => {
    const { unmount } = rita({ varde: 0 });
    expect(raden().querySelector("[data-listrad-varde]")).toHaveTextContent("0");
    unmount();
    rita({ varde: "" });
    expect(raden().querySelector("[data-listrad-varde]")).toBeNull();
  });
});

describe("knappen till höger", () => {
  it("värdet, knappen och pilen sist, och pilen har kvar sin yta", () => {
    rita({ varde: "249 kr", hoger: <OpsButton size="sm">Ändra</OpsButton>, utfallning: "Text" });
    expect(ordning()).toEqual(["titel", "listradVarde", "listradHoger", "listradPil"]);
    expect(raden().querySelector("[data-listrad-pil]")).toHaveClass("size-11");
  });

  it("⛔ ett tryck på knappen gör sin egen sak och fäller inte ut raden", () => {
    const andra = vi.fn();
    const vaxla = vi.fn();
    rita({ hoger: <OpsButton size="sm" ariaLabel={`Ändra ${NAMN}`} onClick={andra}>Ändra</OpsButton>, utfallning: "Text", onVaxla: vaxla });
    fireEvent.click(screen.getByRole("button", { name: `Ändra ${NAMN}` }));
    expect(andra).toHaveBeenCalledTimes(1);
    // Luften bredvid knappen, inom dess plats, är inte heller raden.
    fireEvent.click(/** @type {HTMLElement} */ (raden().querySelector("[data-listrad-hoger]")));
    expect(vaxla).not.toHaveBeenCalled();
    expect(raden().hasAttribute("data-oppen")).toBe(false);
  });

  it("⛔ menyn bakom ⋮ ligger i en portal: varken ett val eller ett tryck på menyns yta fäller ut raden", async () => {
    const bort = vi.fn();
    const vaxla = vi.fn();
    rita({ hoger: meny(bort), utfallning: "Text", onVaxla: vaxla });
    await userEvent.click(screen.getByRole("button", { name: `Åtgärder för ${NAMN}` }));
    fireEvent.click(screen.getByRole("menu"));
    await userEvent.click(screen.getByRole("menuitem", { name: "Ta bort" }));
    expect(bort).toHaveBeenCalledTimes(1);
    expect(vaxla).not.toHaveBeenCalled();
  });

  it("utan pil finns bara knappen, och raden tar inget tryck", () => {
    rita({ hoger: meny() });
    expect(ordning()).toEqual(["titel", "listradHoger"]);
    expect(raden().querySelector(".cursor-pointer:not(button)")).toBeNull();
  });

  it("tangentbordet når titeln, knappen och pilen i den ordningen, och Enter på knappen öppnar inte raden", async () => {
    const andra = vi.fn();
    const vaxla = vi.fn();
    rita({ titel: <button type="button">{NAMN}</button>, varde: "249 kr", hoger: <OpsButton size="sm" onClick={andra}>Ändra</OpsButton>, utfallning: "Text", onVaxla: vaxla });
    const namn = [];
    for (let i = 0; i < 3; i += 1) {
      await userEvent.tab();
      namn.push(document.activeElement?.textContent);
      if (i === 1) await userEvent.keyboard("{Enter}");
    }
    expect(namn).toEqual([NAMN, "Ändra", `Visa detaljer för ${NAMN}`]);
    expect(andra).toHaveBeenCalledTimes(1);
    expect(vaxla).not.toHaveBeenCalled();
  });

  it("på engelska heter ⋮ och pilen sitt på engelska", () => {
    rita({ varde: "SEK 249", hoger: meny(), utfallning: "Text" }, "en");
    expect(screen.getByRole("button", { name: `Actions for ${NAMN}` })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: `Show details for ${NAMN}` })).toBeInTheDocument();
  });
});

describe("knappen till höger i en rad med långtryck (RadGester)", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("⛔ ett finger som hålls på knappen öppnar inte radens meny, men på titeln gör det det", () => {
    rita({
      hoger: <OpsButton size="sm">Ändra</OpsButton>,
      omslag: (inre) => <RadGester namn={NAMN} poster={[{ id: "oppna", etikett: "Öppna", onValj: () => {} }]}>{inre}</RadGester>,
    });
    const hall = (/** @type {Element} */ mal) => {
      fireEvent.pointerDown(mal, { button: 0, clientX: 5, clientY: 5 });
      act(() => void vi.advanceTimersByTime(LANGTRYCK_MS + 50));
      fireEvent.pointerUp(document);
    };
    hall(screen.getByRole("button", { name: "Ändra" }));
    expect(screen.queryByRole("menu")).toBeNull();
    hall(screen.getByText(NAMN));
    expect(document.querySelector("[role='menu']")).not.toBeNull();
  });
});

describe("namnet på knapparna för nästa steg", () => {
  it("ariaLabel säger vilken rad knappen gäller, och utan den är det knappens ord som förut", () => {
    rita({ forvaltOppen: true, knappar: [{ id: "bekrafta", etikett: "Bekräfta", ariaLabel: `Bekräfta ${NAMN}`, onClick: () => {} }, { id: "senare", etikett: "Senare", onClick: () => {} }] });
    const grupp = within(screen.getByRole("group", { name: "Nästa steg" }));
    expect(grupp.getByRole("button", { name: `Bekräfta ${NAMN}` })).toHaveTextContent("Bekräfta");
    expect(grupp.getByRole("button", { name: "Senare" }).hasAttribute("aria-label")).toBe(false);
  });
});

it("en rad utan de nya propparna ritas utan något nytt", () => {
  rita({ tid: "09.00", etikett: "Ny", utfallning: "Text" });
  expect(raden().querySelector("[data-listrad-varde], [data-listrad-hoger]")).toBeNull();
});

import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OpsMeddelanden } from "../components/OpsMeddelanden.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";

/**
 * `tillTillagg` (0.310.0, cllp/lifehub.app#946 skiva 4): appens innehåll överst under Till i läget "nytt".
 *
 * CP 2026-11-23, med skärmbild av Meddelanden på sin egen yta: "Då kan man söka efter personer i LIFE HUB här." Platsen bestämdes till ett
 * sökfält överst i listan under Till. Sökningen är appens (den frågar Identity), ramverket ger platsen.
 *
 * jsdom mäter var raden står i ordningen och att den bara står i läget "nytt". Hur den ser ut i pixlar mäts inte här.
 */

const medlemmar = [
  { userId: "anna", namn: "Anna", typ: "person", status: "aktiv" },
  { userId: "bo", namn: "Bo", typ: "person", status: "aktiv" },
];

const rita = (/** @type {Record<string, any>} */ props) =>
  render(
    <OpsMeddelanden
      kalla={createSamtalskalla({ kalla: createMemorySource({}) })}
      uid="anna"
      groupId="g"
      gruppNamn="Alfa"
      medlemmar={medlemmar}
      {...props}
    />,
  );

describe("tillTillagg", () => {
  it("står under Till och före listan med Hela gruppen och medlemmarna", () => {
    rita({ nytt: true, tillTillagg: <label>Sök person<input /></label> });
    const nytt = /** @type {HTMLElement} */ (document.querySelector("[data-ops-nytt]"));
    const falt = within(nytt).getByLabelText("Sök person");
    const till = within(nytt).getByText("Till", { selector: "span" });
    const helaGruppen = within(nytt).getByText("Hela gruppen");
    expect(till.compareDocumentPosition(falt) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(falt.compareDocumentPosition(helaGruppen) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(falt.closest("[data-ops-till-tillagg]")).not.toBeNull();
  });

  it("står inte utanför läget nytt, och utan den är läget som förut", () => {
    const { unmount } = rita({ tillTillagg: <span>Sök person</span> });
    expect(screen.queryByText("Sök person")).toBeNull();
    unmount();
    rita({ nytt: true });
    expect(document.querySelector("[data-ops-nytt]")).not.toBeNull();
    expect(document.querySelector("[data-ops-till-tillagg]")).toBeNull();
  });
});

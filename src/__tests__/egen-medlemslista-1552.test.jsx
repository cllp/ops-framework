import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { OpsGruppSida } from "../components/OpsGruppSida.jsx";
import { OpsMedlemslista } from "../components/OpsMedlemslista.jsx";

/**
 * Appens egen medlemslista på gruppens sida (cllp/lifehub.app#1552 skiva 2). Proven är röda utan ändringen: sidan ritade sin egen lista
 * bredvid appens, listan tog ingen online-prick till bilden, och en agent utan känd status fick en grå punkt.
 */

const GRUPP = { id: "g", namn: "Gruppen" };

describe("OpsGruppSida med en egen medlemslista", () => {
  it("ritar appens lista och inte sin egen", () => {
    render(
      <OpsGruppSida
        grupp={GRUPP}
        medlemmar={[{ id: "kim", namn: "Kim", roll: "agare" }]}
        medlemslista={<div data-appens-lista="">Appens lista</div>}
      />,
    );
    expect(screen.getByText("Appens lista")).toBeTruthy();
    expect(document.querySelector("[data-gruppsida-medlemmar]")).toBeNull();
    expect(document.querySelector("#gruppsida-medlemmar")).toBeNull();
    expect(screen.queryByText("Inga medlemmar")).toBeNull();
    expect(screen.queryByText("Kim")).toBeNull();
  });

  it("listan står där den egna stod: efter `fore`, före `children`", () => {
    render(
      <OpsGruppSida grupp={GRUPP} fore={<span>Läget</span>} medlemslista={<span>Listan</span>}>
        <span>Efter</span>
      </OpsGruppSida>,
    );
    const text = document.querySelector("[data-gruppsida]")?.textContent ?? "";
    expect(text.indexOf("Läget")).toBeLessThan(text.indexOf("Listan"));
    expect(text.indexOf("Listan")).toBeLessThan(text.indexOf("Efter"));
  });
});

describe("OpsMedlemslista avatarTillagg", () => {
  it("lägger tillägget på bilden, för personen och agenten, och inte på statusraden", () => {
    render(
      <OpsMedlemslista
        personer={[{ id: "kim", namn: "Kim", roll: "agare", avatarTillagg: <span data-prick="kim" /> }]}
        agenter={[{ id: "agent_c", namn: "Claude", avatarTillagg: <span data-prick="c" /> }]}
      />,
    );
    for (const id of ["kim", "c"]) {
      const prick = document.querySelector(`[data-prick="${id}"]`);
      expect(prick?.closest("[data-medlem-avatar]")).toBeTruthy();
      expect(prick?.closest("[data-medlemsrad-under]")).toBeNull();
    }
  });
});

describe("agentens punkt", () => {
  it.each([
    ["utan status", undefined],
    ["gammal status", { lage: "tanker", sedan: Date.now() - 10 * 60_000 }],
  ])("%s: ingen punkt och ingen tom rad", (_namn, agentDok) => {
    render(<OpsMedlemslista agenter={[{ id: "agent_c", namn: "Claude", agentDok }]} />);
    expect(document.querySelector("[data-agent-vaken-punkt]")).toBeNull();
    expect(document.querySelector("[data-medlemsrad-under]")).toBeNull();
  });

  it("en känd status ger punkten", () => {
    render(<OpsMedlemslista agenter={[{ id: "agent_c", namn: "Claude", agentDok: { lage: "tanker", sedan: Date.now() } }]} />);
    expect(document.querySelector('[data-agent-vaken-punkt="arbetar"]')).toBeTruthy();
  });
});

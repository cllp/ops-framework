import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { OpsGruppSida } from "../components/OpsGruppSida.jsx";
import { OpsMedlemsrad } from "../components/OpsMedlemsrad.jsx";
import { personnamn } from "../lib/personnamn.js";

const grupp = { id: "g1", namn: "Gruppen" };
const sida = (/** @type {any} */ p) => render(<OpsGruppSida grupp={grupp} {...p} />);
const rad = (/** @type {string} */ id) => document.querySelector(`[data-medlemsrad="${id}"]`);

describe("medlemsraden har en form (lifehub.app#1456)", () => {
  it("agent: pillret AI, runt märke, och undertexten", () => {
    sida({ agenter: [{ id: "a1", namn: "Hemliga Bosse", status: "aktiv", undertext: "Din agent" }] });
    const r = document.querySelector('[data-agentrad="aktiv"]');
    expect(within(/** @type {HTMLElement} */ (r)).getByText("AI")).toBeTruthy();
    expect(within(/** @type {HTMLElement} */ (r)).getByText("Din agent")).toBeTruthy();
  });

  it("ägare och admin får pill, medlem får inget, gäst får Gäst", () => {
    sida({
      medlemmar: [
        { id: "u1", namn: "Anna", bild: "", roll: "agare" },
        { id: "u2", namn: "Bo", bild: "", roll: "admin" },
        { id: "u3", namn: "Cia", bild: "", roll: "medlem" },
        { id: "u4", namn: "Dag", bild: "", roll: "gast", undertext: "Gäst via länk" },
      ],
    });
    expect(rad("u1")?.querySelector('[data-pill="agare"]')?.textContent).toBe("Ägare");
    expect(rad("u2")?.querySelector('[data-pill="admin"]')?.textContent).toBe("Admin");
    expect(rad("u3")?.querySelector("[data-pill]")).toBeNull();
    expect(rad("u4")?.querySelector('[data-pill="gast"]')?.textContent).toBe("Gäst");
    expect(within(/** @type {HTMLElement} */ (rad("u4"))).getByText("Gäst via länk")).toBeTruthy();
  });

  it("rollen är inte längre lös versaltext", () => {
    sida({ medlemmar: [{ id: "u1", namn: "Anna", bild: "", roll: "agare", epost: "a@x.se" }] });
    expect(document.querySelector(".uppercase.tracking-wide")).toBeNull();
  });

  it("OpsMedlemsrad utan undertext ritar ingen undertext", () => {
    render(<OpsMedlemsrad name="Eva" seed="e" />);
    expect(document.querySelector("[data-medlemsrad-under]")).toBeNull();
    expect(document.querySelector("[data-pill]")).toBeNull();
  });
});

describe("namnreserven är adressen, sedan Ny medlem (#1456, #1357)", () => {
  it("namn, annars adress, annars Ny medlem", () => {
    expect(personnamn("Anna", { epost: "a@x.se" }).text).toBe("Anna");
    expect(personnamn("", { epost: "a@x.se" })).toEqual({ text: "a@x.se", saknas: false });
    expect(personnamn("", { epost: "" }).text).toBe("Ny medlem");
    expect(personnamn("", {}).saknas).toBe(true);
  });

  it("raden visar adressen som namn och inte en gång till under", () => {
    sida({ medlemmar: [{ id: "u9", namn: "", bild: "", roll: "medlem", epost: "ny@x.se" }], visaAdress: true });
    const r = /** @type {HTMLElement} */ (rad("u9"));
    expect(within(r).getAllByText("ny@x.se")).toHaveLength(1);
    expect(screen.queryByText("Ny medlem")).toBeNull();
  });
});

describe("agent med konto", () => {
  it("AI och Konto som piller, sedan rollen, och raden under", () => {
    sida({ agenter: [{ id: "a2", namn: "Maja AI", status: "aktiv", konto: true, roll: "admin", undertext: "Majas AI · maja@x.se" }] });
    const r = /** @type {HTMLElement} */ (document.querySelector("[data-agentrad]"));
    expect([...r.querySelectorAll("[data-pill]")].map((e) => e.textContent)).toEqual(["AI", "Konto", "Admin"]);
    expect(within(r).getByText("Majas AI · maja@x.se")).toBeTruthy();
  });
});

describe("pillren följer språket (lifehub.app#1457)", () => {
  it("engelska ger Owner och Guest", () => {
    render(<OpsGruppSida grupp={grupp} sprak="en" medlemmar={[{ id: "u1", namn: "Anna", bild: "", roll: "agare" }, { id: "u2", namn: "Bo", bild: "", roll: "gast" }]} />);
    expect(rad("u1")?.querySelector('[data-pill="agare"]')?.textContent).toBe("Owner");
    expect(rad("u2")?.querySelector('[data-pill="gast"]')?.textContent).toBe("Guest");
  });
  it("appens etikett vinner", () => {
    render(<OpsMedlemsrad name="X" seed="x" roll="admin" sprak="en" etiketter={{ admin: "Admin!" }} />);
    expect(screen.getByText("Admin!")).toBeTruthy();
  });
});

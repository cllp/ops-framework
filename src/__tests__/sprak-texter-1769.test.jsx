// @vitest-environment jsdom
/**
 * Texterna komponenterna ritar själva följer språket (cllp/lifehub.app#1769), och vakten ser en ny text utan ordbok.
 */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { texterUtanOrdbok } from "../../scripts/check-sprak.mjs";
import { traffarIFil } from "../../scripts/lib-sprak-texter.mjs";
import { OpsActivityDetail } from "../components/OpsActivity.jsx";
import { OpsFact } from "../components/OpsFact.jsx";
import { OpsGruppSida } from "../components/OpsGruppSida.jsx";
import { OpsLjudspelare } from "../components/OpsLjudspelare.jsx";
import { OpsModulTyper } from "../components/OpsModulTyper.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
import { OpsTag } from "../components/OpsTag.jsx";
import { hastighetText, startFelText } from "../lib/ljudspelare.js";

afterEach(cleanup);

const pa = (/** @type {string} */ sprak, /** @type {import("react").ReactNode} */ barn) => render(<OpsSprakProvider sprak={sprak}>{barn}</OpsSprakProvider>);
const rot = process.cwd();

describe("komponenternas egna ord på engelska och svenska (#1769)", () => {
  for (const [sprak, ord] of [
    ["en", ["When", "Outcome", "Succeeded", "Measured", "Remove x", "Members", "No members", "The file has no address."]],
    ["sv", ["När", "Utfall", "Gick igenom", "Uppmätt", "Ta bort x", "Medlemmar", "Inga medlemmar", "Filen har ingen adress."]],
  ]) {
    it(`${sprak}: aktivitetens detalj, märket, etiketten, gruppens sida och spelaren`, () => {
      pa(
        /** @type {string} */ (sprak),
        <>
          <OpsActivityDetail handelse={{ nar: "2026-10-01T10:00:00Z", resultat: "ok" }} slagord="" />
          <OpsFact kind="uppmatt" />
          <OpsTag label="x" onRemove={() => {}} />
          <OpsGruppSida grupp={{ id: "g", namn: "G" }} />
          <OpsLjudspelare />
        </>,
      );
      const [nar, utfall, gick, fakta, taBort, medlemmar, inga, adress] = /** @type {string[]} */ (ord);
      expect(screen.getByText(nar)).toBeTruthy();
      expect(screen.getByText(utfall)).toBeTruthy();
      expect(screen.getByText(gick)).toBeTruthy();
      expect(screen.getByText(fakta)).toBeTruthy();
      expect(screen.getByRole("button", { name: taBort })).toBeTruthy();
      expect(screen.getByRole("heading", { name: new RegExp(`^${medlemmar}`) })).toBeTruthy();
      expect(screen.getByText(inga)).toBeTruthy();
      expect(screen.getByText(adress)).toBeTruthy();
    });
  }

  it("modultyperna: tomt läge och läsläge på engelska", () => {
    pa("en", <OpsModulTyper bidrag={[]} yta="inkorg" />);
    expect(screen.getByText("No tool in this group contributes types right now.")).toBeTruthy();
    expect(screen.getByText("You can read the list, not change it")).toBeTruthy();
  });

  it("ljudets felbesked och hastighet", () => {
    expect(startFelText({ name: "X" }, "en")).toBe("The audio could not be played.");
    expect(startFelText({ name: "X" })).toBe("Ljudet gick inte att spela.");
    expect(hastighetText(1.5, "en")).toBe("1.5×");
    expect(hastighetText(1.5)).toBe("1,5×");
  });
});

describe("check-sprak: ingen text utanför en ordbok (#1769)", () => {
  it("ramverket har noll, och varje skäl behövs", () => {
    const { filer, kvar, overflodiga } = texterUtanOrdbok(rot);
    expect(filer).toBeGreaterThan(200);
    expect(kvar).toEqual([]);
    expect(overflodiga).toEqual([]);
  });

  it("ser en ny text på en synlig plats, också utan å, ä och ö", () => {
    expect(traffarIFil("const a = () => <p>Spara allt</p>;")).toHaveLength(1);
    expect(traffarIFil('const a = (x) => <p title={x ? "Spela" : "Pausa"} />;')).toHaveLength(2);
    expect(traffarIFil('const f = (s) => s("Gick fel");')).toHaveLength(1);
    expect(traffarIFil('const ORD = { a: { sv: "Spara", en: "Save" } }; const c = <p className="text-meta">{ORD.a.sv}</p>;')).toHaveLength(0);
    expect(traffarIFil('function f(x) { if (!x) throw new Error("X: x krävs."); }')).toHaveLength(0);
  });
});

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ListaVisning, sparaOchVanta } from "../components/BibliotekLista.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
import { byggPost, ljudDatum, ljudRubrik } from "../lib/bibliotek.js";
import { laggTillPost, listaFullText } from "../lib/biblioteklista.js";

/*
 * cllp/ops-framework#691, fortsättning på #639. Tre svenska texter nådde användaren med engelska valt, och vakten `check-bibliotek-text` räknade dem
 * inte, eftersom två stod i ett `throw` och den tredje i en hjälpfunktion utan språk:
 *
 * 1. `laggTillPost` kastade "Listan är full: högst N poster." och listvyn visar `e.message`.
 * 2. `sparaOchVanta` kastade "Sparandet är inte kopplat. Ingenting ändrades." och vyn visar `e.message`.
 * 3. `ljudRubrik` gav "Röstinspelning 4 dec. 2026" för ett ljud utan rubrik, i listan, i detaljen och i spelaren.
 *
 * ⛔ RÖTT UTAN ÄNDRINGEN (regel 4): med `biblioteklista.js`, `BibliotekLista.jsx` och `bibliotek.js` som de stod före #691 faller de engelska proven
 * nedan (svensk text där engelsk väntas), och de svenska går igenom. Med ändringen går båda igenom.
 */

const tid = 1_764_806_400_000;
const skapare = { uid: "uidKim", namn: "Kim", typ: "manniska", kalla: "bibliotek" };
const full = Array.from({ length: 200 }, (_, i) => `p${i}`);

describe("laggTillPost: felet om en full lista står på språket (#691)", () => {
  it("engelska", () => {
    expect(() => laggTillPost(full, "ny", "en")).toThrow("The list is full: at most 200 items.");
  });

  it("svenska, också utan språk (som förut)", () => {
    expect(() => laggTillPost(full, "ny", "sv")).toThrow("Listan är full: högst 200 poster.");
    expect(() => laggTillPost(full, "ny")).toThrow("Listan är full: högst 200 poster.");
  });

  it("listvyns rad och felet är samma ord (regel 2)", () => {
    expect(() => laggTillPost(full, "ny", "en")).toThrow(listaFullText("en"));
  });

  it("ett id som inte är ett postid är ett utvecklarfel och bär funktionens namn", () => {
    expect(() => laggTillPost([], "a/b", "en")).toThrow(/^laggTillPost: "a\/b" är inte ett postid\.$/);
  });
});

describe("sparaOchVanta: felet när sparandet inte är kopplat står på språket (#691)", () => {
  it("engelska", async () => {
    await expect(sparaOchVanta(undefined, {}, "x", "en")).rejects.toThrow("Saving is not connected. Nothing was changed.");
  });

  it("svenska, också utan språk (som förut)", async () => {
    await expect(sparaOchVanta(undefined, {}, "x")).rejects.toThrow("Sparandet är inte kopplat. Ingenting ändrades.");
  });

  it("appens svar false ger fortfarande den text vyn skickade", async () => {
    await expect(sparaOchVanta(() => false, {}, "The list could not be saved.", "en")).rejects.toThrow("The list could not be saved.");
  });
});

describe("ljudRubrik: ett ljud utan rubrik heter på språket (#691)", () => {
  it("engelska: ordet och månaden", () => {
    expect(ljudRubrik({ rubrik: "", skapad: tid }, "en")).toBe(`Voice recording ${ljudDatum(tid, "en")}`);
    expect(ljudRubrik({ rubrik: "", skapad: "igår" }, "en")).toBe("Voice recording");
  });

  it("svenska, också utan språk (som förut, och som servern anropar)", () => {
    expect(ljudRubrik({ rubrik: "", skapad: tid }, "sv")).toBe(`Röstinspelning ${ljudDatum(tid)}`);
    expect(ljudRubrik({ rubrik: "", skapad: tid })).toBe(`Röstinspelning ${ljudDatum(tid)}`);
  });

  it("en sparad rubrik vinner på båda språken", () => {
    expect(ljudRubrik({ rubrik: "Hyllan", skapad: tid }, "en")).toBe("Hyllan");
  });

  it("listvyn med engelska valt visar ljudet som Voice recording", () => {
    const ljud = {
      ...byggPost({ groupId: "cps-ab", typ: "fil", rubrik: "Idé", fil: { sokvag: "grupper/cps-ab/bibliotek/j1/ide.webm", namn: "ide.webm", mime: "audio/webm", byte: 3 }, skapadAv: skapare, skapad: tid, andrad: tid }),
      rubrik: "",
      id: "j1",
    };
    const lista = { ...byggPost({ groupId: "cps-ab", typ: "lista", rubrik: "Spellista", poster: ["j1"], skapadAv: skapare, skapad: tid, andrad: tid }), id: "l1" };
    render(
      <OpsSprakProvider sprak="en">
        <ListaVisning lista={lista} poster={[ljud]} kanAndra onSpara={vi.fn()} onOppnaPost={vi.fn()} />
      </OpsSprakProvider>,
    );
    expect(screen.getAllByText(new RegExp(`Voice recording ${ljudDatum(tid, "en")}`)).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/Röstinspelning/);
  });
});

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ListaVisning, sparaOchVanta } from "../components/BibliotekLista.jsx";
import { OpsBibliotek } from "../components/OpsBibliotek.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
import { byggPost, filInmatningsfel, inmatningsfel, ljudDatum, ljudRubrik, postFel } from "../lib/bibliotek.js";
import { laggTillPost, listaFullText } from "../lib/biblioteklista.js";

/*
 * cllp/ops-framework#691, fortsättning på #639. Fyra svenska texter nådde användaren med engelska valt, och vakten `check-bibliotek-text` räknade dem
 * inte, eftersom två stod i ett `throw` och de andra i hjälpfunktioner utan språk:
 *
 * 1. `laggTillPost` kastade "Listan är full: högst N poster." och listvyn visar `e.message`.
 * 2. `sparaOchVanta` kastade "Sparandet är inte kopplat. Ingenting ändrades." och vyn visar `e.message`.
 * 3. `ljudRubrik` gav "Röstinspelning 4 dec. 2026" för ett ljud utan rubrik, i listan, i detaljen och i spelaren.
 * 4. `inmatningsfel` fanns bara på svenska och visades tre gånger i `OpsBibliotek.jsx`.
 *
 * ⛔ RÖTT UTAN ÄNDRINGEN (regel 4): med källfilerna som de stod före respektive skiva faller de engelska proven nedan (svensk text där engelsk väntas),
 * och de svenska går igenom. Med ändringen går båda igenom.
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

describe("inmatningsfel: formulärets fel står på språket (#691 punkt 4)", () => {
  it("engelska: saknad rubrik, saknad text och en adress som inte håller", () => {
    expect(inmatningsfel({ typ: "lista", rubrik: "   " }, "en")).toBe("The title is missing.");
    expect(inmatningsfel({ typ: "anteckning", rubrik: "Plan", text: "" }, "en")).toBe("The note is missing text.");
    expect(inmatningsfel({ typ: "lank", rubrik: "X", url: "https://exa mple.se" }, "en")).toBe("The address cannot be read. It must start with http:// or https:// and contain no spaces.");
    expect(inmatningsfel({ typ: "lank", rubrik: "X", url: "javascript:alert(1)" }, "en")).toBe("Adressen ska börja med http eller https.");
  });

  it("svenska, också utan språk (som förut, och som servern anropar)", () => {
    expect(inmatningsfel({ typ: "lista", rubrik: "   " }, "sv")).toBe("Rubriken saknas.");
    expect(inmatningsfel({ typ: "lista", rubrik: "   " })).toBe("Rubriken saknas.");
    expect(inmatningsfel({ typ: "anteckning", rubrik: "Plan", text: "" })).toBe("Anteckningen saknar text.");
  });

  it("postFel är svenska, som servern och API:et anropar den", () => {
    const rad = { groupId: "cps-ab", typ: "anteckning", rubrik: "", text: "x", skapadAv: skapare, skapad: tid, andrad: tid };
    expect(postFel(rad)).toBe("Rubriken saknas.");
  });

  it("ett utvecklarfel står kvar på svenska också med engelska", () => {
    expect(postFel({ groupId: "cps-ab", typ: "anteckning", rubrik: "A", text: "x", skapadAv: skapare, skapad: tid, andrad: tid - 1 })).toBe("andrad ligger före skapad.");
  });

  it("filInmatningsfel på engelska när filen är tom", () => {
    expect(filInmatningsfel({ namn: "a.pdf", mime: "application/pdf", byte: 0 }, "en")).toBe("The file is empty.");
    expect(filInmatningsfel({ namn: "a.pdf", mime: "application/pdf", byte: 0 })).toBe("Filen är tom.");
  });

  it("Biblioteket med engelska valt visar The title is missing när en lista sparas utan rubrik", async () => {
    const user = userEvent.setup();
    function Vy() {
      const [skapar, setSkapar] = useState(/** @type {string | null} */ (null));
      return (
        <OpsBibliotek
          poster={[]}
          jag={{ uid: "uidKim", roll: "medlem" }}
          vald={null}
          skapar={skapar}
          onOppna={() => {}}
          onStang={() => setSkapar(null)}
          onSkapa={(typ) => setSkapar(typ)}
          onSpara={vi.fn()}
          hubHref="/hub"
        />
      );
    }
    render(
      <OpsSprakProvider sprak="en">
        <Vy />
      </OpsSprakProvider>,
    );
    await user.click(screen.getByRole("button", { name: "New item" }));
    await user.click(screen.getByRole("menuitem", { name: "List" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("alert")).toHaveTextContent("The title is missing.");
    expect(document.body.textContent).not.toMatch(/Rubriken saknas/);
  });
});

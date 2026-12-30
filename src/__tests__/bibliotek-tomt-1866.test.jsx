import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OpsBibliotek } from "../components/OpsBibliotek.jsx";
import { byggPost } from "../lib/bibliotek.js";

/** Ett bibliotek utan något alls har bara den tomma rutan med Ny, och Ny tar appens rader (cllp/lifehub.app#1866). Rött utan ändringen: sök, Taggar och sex flikar över en tom ruta. */
afterEach(cleanup);
const tid = 1_700_000_000_000;
const post = /** @type {any} */ ({ ...byggPost({ groupId: "g", typ: "anteckning", rubrik: "Protokoll", text: "Vi beslutade.", taggar: ["mote"], skapadAv: { uid: "u", namn: "Kim", typ: "manniska", kalla: "bibliotek" }, skapad: tid, andrad: tid }), id: "a" });
/** @param {Record<string, any>} [p] */
const vy = (p = {}) => <OpsBibliotek poster={[]} jag={{ uid: "u", roll: "medlem" }} onOppna={() => {}} onStang={() => {}} onSkapa={() => {}} onSpara={() => {}} hubHref="/hub" {...p} />;
const huvudet = () => ({ sok: screen.queryByRole("searchbox"), taggar: screen.queryByRole("button", { name: /^Taggar/ }), flikar: screen.queryAllByRole("tab").length });
const rader = () => {
  fireEvent.click(screen.getByRole("button", { name: "Ny post" }));
  return within(screen.getByRole("menu", { name: "Ny post" })).getAllByRole("menuitem");
};

describe("ett bibliotek utan något alls", () => {
  it("bara den tomma rutan med en enda Ny, och den skapar", () => {
    const onSkapa = vi.fn();
    render(vy({ onSkapa }));
    expect(huvudet()).toEqual({ sok: null, taggar: null, flikar: 0 });
    expect(screen.getAllByRole("button", { name: "Ny post" })).toHaveLength(1);
    expect(within(/** @type {HTMLElement} */ (screen.getByText("Biblioteket är tomt.").closest("[role='status']"))).getByRole("button", { name: "Ny post" })).toBeInTheDocument();
    const r = rader();
    expect(r.map((x) => x.textContent)).toEqual(["Anteckning", "Länk", "Fil", "Lista", "Spela in ljud"]);
    fireEvent.click(r[0]);
    expect(onSkapa).toHaveBeenCalledWith("anteckning");
  });
  it("appens egen rad `huvudRad` står kvar", () => {
    render(vy({ huvudRad: <span>Bara du</span> }));
    expect(screen.getByText("Bara du")).toBeInTheDocument();
  });
  for (const [namn, p] of /** @type {const} */ ([
    ["en hämtning", { laddar: true }],
    ["ett fel", { fel: "Gick inte att läsa." }],
    ["en trasig post", { trasiga: [{ id: "x", fel: "typ saknas", groupId: "g" }] }],
  ])) {
    it(`${namn} är inte tomt: huvudet står kvar`, () => {
      render(vy(p));
      expect(huvudet().sok).not.toBeNull();
      expect(huvudet().flikar).toBeGreaterThan(0);
    });
  }
});

describe("så fort något finns är allt som förut", () => {
  it("sök, taggar och flikar, och de står kvar när en sökning eller en flik är tom", () => {
    const { rerender } = render(vy({ poster: [post] }));
    expect(huvudet().sok).not.toBeNull();
    expect(huvudet().taggar).not.toBeNull();
    expect(huvudet().flikar).toBeGreaterThan(1);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "finns inte" } });
    expect(screen.getByText("Inga träffar.")).toBeInTheDocument();
    expect(huvudet().sok).not.toBeNull();
    // Sista posten försvinner medan sökordet står kvar: sökfältet måste gå att tömma.
    rerender(vy({ poster: [] }));
    expect(huvudet().sok).not.toBeNull();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
    expect(huvudet()).toEqual({ sok: null, taggar: null, flikar: 0 });
  });
  it("första posten ger huvudet tillbaka, och Ny är åter knappen i raden", () => {
    const { rerender } = render(vy());
    rerender(vy({ poster: [post] }));
    expect(huvudet().sok).not.toBeNull();
    expect(screen.getAllByRole("button", { name: "Ny post" })).toHaveLength(1);
    expect(rader().map((x) => x.textContent)).toEqual(["Anteckning", "Länk", "Fil", "Lista", "Spela in ljud"]);
  });
});

describe("`nyRader`", () => {
  it("appens rader står sist i menyn, i det tomma biblioteket och i det fyllda", () => {
    const onValj = vi.fn();
    const nyRader = [{ id: "klistra", etikett: "Klistra in", onValj }];
    const { rerender } = render(vy({ nyRader }));
    let r = rader();
    expect(r.at(-1)?.textContent).toBe("Klistra in");
    fireEvent.click(/** @type {HTMLElement} */ (r.at(-1)));
    expect(screen.queryByRole("menu")).toBeNull();
    rerender(vy({ nyRader, poster: [post] }));
    r = rader();
    expect(r.map((x) => x.textContent)).toEqual(["Anteckning", "Länk", "Fil", "Lista", "Spela in ljud", "Klistra in"]);
    fireEvent.click(/** @type {HTMLElement} */ (r.at(-1)));
    expect(onValj).toHaveBeenCalledTimes(2);
  });
  it("en rad utan etikett eller mottagare kastar", () => {
    const tyst = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(vy({ nyRader: [{ id: "x", etikett: "X" }] }))).toThrow(/nyRader ska vara en lista/);
    tyst.mockRestore();
  });
});

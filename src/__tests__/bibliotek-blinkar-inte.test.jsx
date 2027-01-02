import { useLayoutEffect } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { OpsBibliotek } from "../components/OpsBibliotek.jsx";

/**
 * Biblioteket säger aldrig att det är tomt innan källan har svarat (cllp/lifehub.app#1898). Appen ger `poster: []` med `laddar` tills medlemskapet är känt, och sedan `kalla`. Varvet däremellan bar läget från
 * före källan, så "Biblioteket är tomt." syntes ett ögonblick och huvudet med sök och Ny försvann.
 */
const JAG = { uid: "u1", roll: "agare", groupId: "g1" };
const BAS = { jag: JAG, hubHref: "/hub", onOppna: () => {}, onStang: () => {}, onSkapa: () => {}, onSpara: async () => {}, onRadera: async () => {} };
const POST = { id: "p1", groupId: "g1", typ: "anteckning", rubrik: "Min post", text: "Text.", taggar: [], skapad: 1_700_000_000_000, andrad: 1_700_000_000_000, skapadAv: { uid: "u1", namn: "Kim", typ: "manniska", kalla: "bibliotek" } };
const svar = (/** @type {any[]} */ poster) => ({ poster, kalla: "klar", fel: null, trasiga: [] });

/** Det som står på sidan varje gång den ritats, före effekterna. ⛔ EN `MutationObserver` SER DET INTE HÄR: `render` kör effekterna innan den hinner titta. */
function Ritad({ sedda, children }) {
  useLayoutEffect(() => {
    sedda.push(document.body.textContent ?? "");
  });
  return children;
}

describe("⛔ biblioteket blinkar inte till som tomt", () => {
  it("när källan kommer efter att vyn ritats", async () => {
    const sedda = /** @type {string[]} */ ([]);
    const { rerender } = render(<Ritad sedda={sedda}><OpsBibliotek {...BAS} poster={[]} laddar /></Ritad>);
    rerender(<Ritad sedda={sedda}><OpsBibliotek {...BAS} kalla={{ las: async () => svar([POST]) }} /></Ritad>);
    await screen.findByText("Min post");
    expect(sedda).toHaveLength(2);
    expect(sedda.map((t) => t.replace(/^.*Ljud0/, ""))).toEqual(["Hämtar", "Hämtar"]);
  });

  it("men säger det när källan har svarat med en tom lista", async () => {
    const { rerender } = render(<OpsBibliotek {...BAS} poster={[]} laddar />);
    rerender(<OpsBibliotek {...BAS} kalla={{ las: async () => svar([]) }} />);
    expect(await screen.findByText("Biblioteket är tomt.")).toBeInTheDocument();
  });
});

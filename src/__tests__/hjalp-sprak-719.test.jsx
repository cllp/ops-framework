import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OpsHjalpSida } from "../components/OpsHjalpSida.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
import { GENERELL_HJALP, GENERELL_OMRADEN } from "../hjalp/generell.js";
import { agenterManifest } from "../lib/agenterManifest.js";
import * as hjalpLib from "../lib/modilhjalp.js";
import { defineModule } from "../lib/modul.js";

/**
 * Hjälpsidan på personens språk (0.307.0, #719, del av cllp/lifehub.app#1111).
 *
 * ⛔ HÄNDELSEN: Groks prov 2026-12-09 med engelska valt. Appens avsnitt rättades i lifehub.app PR 1253, men det som var ramverkets
 * stod kvar på svenska: sökfältets etikett "Sök i hjälpen", "N träffar", tomtexten, bannern "Inga verktyg i hjälpen ännu",
 * grundfunktionerna och Agenters avsnitt.
 *
 * ⛔ RÖTT MOT 0.306.1: sidans ord är fastskrivna på svenska, `GENERELL_OMRADEN` och Agenters `hjalp` är svenska strängar utan `en`,
 * och `saknadeHjalpsprak` och `hjalpPaSprak` finns inte. Importen av `modilhjalp.js` görs som namnrymd, så att provfilen laddar mot
 * den gamla versionen och varje prov faller på sitt eget skäl.
 */

const agenter = () => defineModule(agenterManifest());

/** Alla källans avsnitt, grundfunktionerna och Agenter, med sökvägen för felmeddelandet. */
function allaAvsnitt() {
  const grund = GENERELL_OMRADEN.flatMap((o) => o.avsnitt.map((a) => ({ vag: `grund.${o.id}.${a.id}`, a: /** @type {any} */ (a) })));
  const ag = /** @type {any} */ (agenterManifest().hjalp).avsnitt.map((/** @type {any} */ a) => ({ vag: `agenter.${a.id}`, a }));
  return [...grund, ...ag];
}

/**
 * @param {string} sprak
 * @param {Partial<import("react").ComponentProps<typeof OpsHjalpSida>>} [over]
 */
function visa(sprak, over = {}) {
  return render(
    <OpsSprakProvider sprak={sprak}>
      <OpsHjalpSida moduler={[agenter()]} grupp={{ moduler: [] }} {...over} />
    </OpsSprakProvider>,
  );
}

describe("⛔ hjälpsidan med engelska valt står helt på engelska (#719)", () => {
  it("rubriken, beskrivningen, sökfältet och sektionerna är engelska", () => {
    visa("en");
    expect(screen.getByRole("heading", { name: "Help", level: 1 })).toBeInTheDocument();
    expect(screen.getByText("How the app works. Search the basics and the tools installed in the group.")).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Search help" })).toBeInTheDocument();
    expect(screen.getByText("For example calendar, group, inbox or the name of a tool.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Basics", level: 2 })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Agents", level: 2 })).toBeInTheDocument();
    for (const namn of ["Getting started", "Calendar", "Cases and inbox", "Groups and members", "Settings and account"]) {
      expect(screen.getByRole("heading", { name: namn, level: 3 }), namn).toBeInTheDocument();
    }
    expect(screen.queryByRole("searchbox", { name: "Sök i hjälpen" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Grundfunktioner" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Agenter" })).toBeNull();
  });

  it("varje fråga i grundfunktionerna och Agenter står på engelska, och ingen på svenska", () => {
    visa("en");
    let antal = 0;
    for (const { vag, a } of allaAvsnitt()) {
      expect(typeof a.fraga, vag).toBe("object");
      expect(screen.getAllByText(a.fraga.en).length, vag).toBeGreaterThan(0);
      expect(screen.queryAllByText(a.fraga.sv), vag).toEqual([]);
      antal += 1;
    }
    // Golv: tolv grundavsnitt och Agenters tre, så att ett tomt underlag inte blir grönt.
    expect(antal).toBeGreaterThanOrEqual(15);
    expect(screen.getByText("What is an agent?")).toBeInTheDocument();
  });

  it("ingen bokstav å, ä eller ö någonstans på sidan, inte heller i svaren", () => {
    const { container } = visa("en");
    // Svaren ligger i hopfällningar. De öppnas så att texten säkert finns i trädet.
    for (const knapp of container.querySelectorAll("summary")) fireEvent.click(knapp);
    expect(container.textContent?.length ?? 0).toBeGreaterThan(2000);
    expect(container.textContent).not.toMatch(/[åäöÅÄÖ]/);
  });

  it("sökningen letar i den engelska texten och säger antalet på engelska", () => {
    visa("en");
    const falt = screen.getByRole("searchbox", { name: "Search help" });
    fireEvent.change(falt, { target: { value: "vault" } });
    expect(screen.getByText(/^\d+ results$/)).toBeInTheDocument();
    expect(screen.getAllByText("AI keys").length).toBeGreaterThan(0);
    expect(screen.getByText("Do the keys belong to me or to the group?")).toBeInTheDocument();
    expect(screen.queryByText(/träff/)).toBeNull();

    fireEvent.change(falt, { target: { value: "sign out" } });
    expect(screen.getByText("1 result")).toBeInTheDocument();
    expect(screen.getByText("My account")).toBeInTheDocument();

    // Det svenska ordet finns inte i den engelska texten.
    fireEvent.change(falt, { target: { value: "valv" } });
    expect(screen.getByText('No results for "valv"')).toBeInTheDocument();
    expect(
      screen.getByText("Try a shorter word. The search looks in questions, answers and keywords, but it does not match other forms of a word."),
    ).toBeInTheDocument();
  });

  it("bannern utan verktyg är engelsk", () => {
    render(
      <OpsSprakProvider sprak="en">
        <OpsHjalpSida moduler={[]} grupp={{ moduler: [] }} />
      </OpsSprakProvider>,
    );
    expect(screen.getByText("No tools in help yet")).toBeInTheDocument();
    expect(screen.getByText("Install a tool in the group to see its help here. The basics above always apply.")).toBeInTheDocument();
    expect(screen.queryByText("Inga verktyg i hjälpen ännu")).toBeNull();
  });

  it("ett sprak från appen gäller också utan OpsSprakProvider", () => {
    render(<OpsHjalpSida moduler={[agenter()]} grupp={{ moduler: [] }} sprak="en" />);
    expect(screen.getByRole("heading", { name: "Help", level: 1 })).toBeInTheDocument();
    expect(screen.getByText("What is an agent?")).toBeInTheDocument();
  });

  it("appens rubrik, beskrivning och sökhjälp går före ordboken", () => {
    visa("en", { title: "Support", description: "The app's own text.", sokHint: "Try calendar." });
    expect(screen.getByRole("heading", { name: "Support", level: 1 })).toBeInTheDocument();
    expect(screen.getByText("The app's own text.")).toBeInTheDocument();
    expect(screen.getByText("Try calendar.")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Help", level: 1 })).toBeNull();
  });
});

describe("⛔ på svenska står allt som förut (#719)", () => {
  it("sidans ord, sektionerna och frågorna är svenska", () => {
    visa("sv");
    expect(screen.getByRole("heading", { name: "Hjälp", level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Sök i hjälpen" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Grundfunktioner", level: 2 })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Agenter", level: 2 })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Kom igång", level: 3 })).toBeInTheDocument();
    for (const { vag, a } of allaAvsnitt()) {
      expect(screen.getAllByText(a.fraga.sv).length, vag).toBeGreaterThan(0);
      expect(screen.queryAllByText(a.fraga.en), vag).toEqual([]);
    }
  });

  it("sökningen och antalet är svenska", () => {
    visa("sv");
    const falt = screen.getByRole("searchbox", { name: "Sök i hjälpen" });
    fireEvent.change(falt, { target: { value: "valv" } });
    expect(screen.getByText(/^\d+ träffar$/)).toBeInTheDocument();
    expect(screen.getAllByText("AI-nycklar").length).toBeGreaterThan(0);
    fireEvent.change(falt, { target: { value: "vault" } });
    expect(screen.getByText('Inga träffar för "vault"')).toBeInTheDocument();
  });

  it("utan språk alls är sidan svensk", () => {
    render(<OpsHjalpSida moduler={[]} grupp={{ moduler: [] }} />);
    expect(screen.getByRole("heading", { name: "Hjälp", level: 1 })).toBeInTheDocument();
    expect(screen.getByText("Inga verktyg i hjälpen ännu")).toBeInTheDocument();
  });
});

describe("⛔ manifest i den utlagda formen fungerar som förut (#719)", () => {
  it("en app som lagt ut sin hjälp på ett språk får den ritad som den är", () => {
    const ekonomi = defineModule({
      id: "ekonomi",
      namn: { sv: "Ekonomi", en: "Finance" },
      nav: [],
      routes: [],
      samlingar: [],
      kallor: {},
      skapar: [],
      hubb: null,
      hjalp: { rubrik: "Finance", avsnitt: [{ id: "kvitto", fraga: "How do I book a receipt?", svar: "Under Costs.", sokord: ["vat"] }] },
    });
    const { container } = visa("en", { moduler: [ekonomi, agenter()] });
    const sektion = /** @type {HTMLElement} */ (container.querySelector('[data-hjalp-sektion="ekonomi"]'));
    expect(within(sektion).getByRole("heading", { name: "Finance", level: 2 })).toBeInTheDocument();
    expect(within(sektion).getByText("How do I book a receipt?")).toBeInTheDocument();
  });
});

describe("⛔ ingen tyst reserv: ett fält utan ett språk är ett fel med sökvägen (#719)", () => {
  const tvasprakig = (/** @type {any} */ hjalp) =>
    defineModule({ id: "prov", namn: { sv: "Prov", en: "Test" }, nav: [], routes: [], samlingar: [], kallor: {}, skapar: [], hubb: null, hjalp });
  const avsnitt = { id: "a", fraga: { sv: "Fråga", en: "Question" }, svar: { sv: "Svar.", en: "Answer." }, sokord: { sv: [], en: [] } };

  it("manifestet kastar med fältet och språket som saknas", () => {
    expect(() => tvasprakig({ rubrik: { sv: "Prov", en: "Test" }, avsnitt: [avsnitt] })).not.toThrow();
    expect(() => tvasprakig({ rubrik: { sv: "Prov" }, avsnitt: [avsnitt] })).toThrow(/hjalp\.rubrik\.en/);
    expect(() => tvasprakig({ rubrik: { sv: "Prov", en: "Test" }, avsnitt: [{ ...avsnitt, fraga: { sv: "Fråga" } }] })).toThrow(
      /hjalp\.avsnitt\[0\]\.fraga\.en.*saknas/,
    );
    expect(() => tvasprakig({ rubrik: { sv: "Prov", en: "Test" }, avsnitt: [{ ...avsnitt, svar: { sv: "Svar.", en: " " } }] })).toThrow(
      /hjalp\.avsnitt\[0\]\.svar\.en/,
    );
    expect(() => tvasprakig({ rubrik: { sv: "Prov", en: "Test" }, avsnitt: [{ ...avsnitt, sokord: { sv: ["ord"] } }] })).toThrow(
      /hjalp\.avsnitt\[0\]\.sokord\.en/,
    );
    // En sträng bredvid två språk hade visats på svenska för den som valt engelska.
    expect(() => tvasprakig({ rubrik: { sv: "Prov", en: "Test" }, avsnitt: [{ ...avsnitt, fraga: "Bara svenska" }] })).toThrow(
      /hjalp\.avsnitt\[0\]\.fraga/,
    );
    expect(() => tvasprakig({ rubrik: "Prov", avsnitt: [avsnitt] })).toThrow(
      /hjalp\.avsnitt\[0\]\.fraga.*rubriken är en sträng/,
    );
  });

  it("utläggningen kastar med sökvägen i stället för att visa svenska", () => {
    const { hjalpPaSprak } = hjalpLib;
    const kalla = { rubrik: { sv: "Prov", en: "Test" }, avsnitt: [{ ...avsnitt, svar: { sv: "Svar." } }] };
    expect(() => hjalpPaSprak(kalla, "en", "prov")).toThrow(/prov\.avsnitt\.a\.svar\.en saknas/);
    expect(hjalpPaSprak(kalla, "sv", "prov").avsnitt[0].svar).toBe("Svar.");
  });

  it("vakten: grundfunktionerna och Agenter saknar inget språk", () => {
    const { saknadeHjalpsprak } = hjalpLib;
    expect(saknadeHjalpsprak(GENERELL_HJALP, "grund")).toEqual([]);
    expect(saknadeHjalpsprak(agenterManifest().hjalp, "agenter")).toEqual([]);
    // Golv: vakten läste fem områden och femton avsnitt.
    expect(GENERELL_HJALP.omraden.length).toBeGreaterThanOrEqual(5);
    expect(allaAvsnitt().length).toBeGreaterThanOrEqual(15);
  });

  it("vakten biter: ett avsnitt utan engelska, i gammal form eller med ett tomt sökord, pekas ut", () => {
    const { saknadeHjalpsprak } = hjalpLib;
    const a = /** @type {any} */ (GENERELL_OMRADEN[0].avsnitt[0]);
    const planterad = {
      rubrik: { sv: "Grund", en: "Basics" },
      omraden: [
        {
          id: "kom",
          rubrik: { sv: "Kom igång" },
          avsnitt: [
            { ...a, fraga: { sv: a.fraga.sv } },
            { id: "gammal", fraga: "Bara svenska", svar: "Bara svenska.", sokord: ["ord"] },
            { ...a, id: "tomt-ord", sokord: { sv: ["ord"], en: [""] } },
          ],
        },
      ],
    };
    expect(saknadeHjalpsprak(planterad, "g")).toEqual([
      "g.omraden.kom.rubrik.en",
      `g.omraden.kom.avsnitt.${a.id}.fraga.en`,
      "g.omraden.kom.avsnitt.gammal.fraga.sv",
      "g.omraden.kom.avsnitt.gammal.svar.sv",
      "g.omraden.kom.avsnitt.gammal.sokord.sv",
      "g.omraden.kom.avsnitt.gammal.fraga.en",
      "g.omraden.kom.avsnitt.gammal.svar.en",
      "g.omraden.kom.avsnitt.gammal.sokord.en",
      "g.omraden.kom.avsnitt.tomt-ord.sokord.en",
    ]);
  });

  it("det validerade Agenter-manifestet behåller båda språken", () => {
    const m = /** @type {any} */ (agenter());
    expect(m.hjalp.rubrik).toEqual({ sv: "Agenter", en: "Agents" });
    expect(m.hjalp.avsnitt[0].fraga).toEqual({ sv: "Vad är en agent?", en: "What is an agent?" });
    expect(m.hjalp.avsnitt[0].sokord.en).toContain("assistant");
  });
});

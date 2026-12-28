import { describe, expect, it } from "vitest";

import { FASTA_ORD, formatCurrency, formatNar, formatNarHandelse, formatOmDagar, formatTime, NUMBER_SPACE, ordet } from "../index.js";

/** cllp/lifehub.app#1840: ett hem för de fasta orden, klockslaget och "när". */
const nbsp = (/** @type {string} */ s) => s.replace(NUMBER_SPACE, " ");

describe("de fasta orden", () => {
  it("har båda språken för de nio knapporden", () => {
    const sv = Object.fromEntries(Object.keys(FASTA_ORD).map((n) => [n, ordet(FASTA_ORD, n, "sv")]));
    const en = Object.fromEntries(Object.keys(FASTA_ORD).map((n) => [n, ordet(FASTA_ORD, n, "en")]));
    expect(sv).toEqual({ laggTill: "Lägg till", taBort: "Ta bort", spara: "Spara", klar: "Klar", andra: "Ändra", avbryt: "Avbryt", stang: "Stäng", tillbaka: "Tillbaka", kopierat: "Kopierat" });
    expect(en).toEqual({ laggTill: "Add", taBort: "Remove", spara: "Save", klar: "Done", andra: "Edit", avbryt: "Cancel", stang: "Close", tillbaka: "Back", kopierat: "Copied" });
  });
});

describe("klockslag och när", () => {
  const nu = new Date(2026, 11, 28, 15, 0);
  it("formatTime tar en tidszon, med kolon", () => {
    expect(formatTime("2026-07-01T12:05:00Z", { tidszon: "Europe/Stockholm" })).toBe("14:05");
  });
  it("säger i dag, i går och annars dagen", () => {
    expect(formatNar(new Date(2026, 11, 28, 14, 5), { nu })).toBe("i dag 14:05");
    expect(formatNar(new Date(2026, 11, 27, 21, 30), { nu })).toBe("i går 21:30");
    expect(formatNar(new Date(2026, 10, 8, 9, 10), { nu })).toBe("8 nov 09:10");
    expect(formatNar(new Date(2026, 11, 27, 21, 30), { nu, sprak: "en" })).toBe("yesterday 21:30");
    expect(formatNar(new Date(2026, 10, 8, 9, 10), { nu, sprak: "en" })).toBe("8 Nov 09:10");
  });
  it("utan ordet för i dag står bara klockslaget", () => {
    expect(formatNar(new Date(2026, 11, 28, 3, 17), { nu, utanIdag: true })).toBe("03:17");
    expect(formatNar(null)).toBe("-");
  });
});

describe("när en händelse är", () => {
  it("skriver dag och tid som appens Inkorg och datumomröstning gör i dag", () => {
    expect(formatNarHandelse({ datum: "2026-10-12", tid: "18:00", slutTid: "21:00" })).toBe("Måndag 12 oktober, 18:00-21:00");
    expect(formatNarHandelse({ datum: "2026-10-12", heldag: true })).toBe("Måndag 12 oktober, Heldag");
    expect(formatNarHandelse({ datum: "2026-10-12", slutDatum: "2026-10-13", heldag: true }, { sprak: "en" })).toBe("Monday 12 October to Tuesday 13 October, All day");
    expect(formatNarHandelse({ datum: "2026-10-12", slutDatum: "2026-10-13" })).toBe("Måndag 12 oktober till tisdag 13 oktober");
    expect(formatNarHandelse({})).toBe("");
  });
  it("säger Idag och årtalet bara när appen ger dagens datum", () => {
    expect(formatNarHandelse({ datum: "2026-12-28", tid: "08:00" }, { idag: "2026-12-28" })).toBe("Idag, 08:00");
    expect(formatNarHandelse({ datum: "2027-01-02" }, { idag: "2026-12-28" })).toBe("Lördag 2 januari 2027");
    expect(formatNarHandelse({ datum: "2026-12-28", slutDatum: "2026-12-30" }, { idag: "2026-12-28" })).toBe("Idag till onsdag 30 december");
  });
});

describe("om hur många dagar, orden ur appens Hem", () => {
  it("är ordagrant appens", () => {
    expect([0, 1, -1, -3, 4, 8, 14].map((n) => formatOmDagar(n))).toEqual(["Idag", "I morgon", "I går", "För 3 dagar sedan", "Om 4 dagar", "Om 1 vecka", "Om 2 veckor"]);
    expect(formatOmDagar(null)).toBe("");
    expect(formatOmDagar(3, { pagar: true, tillagg: "12" })).toBe("Pågår (12)");
    expect(formatOmDagar(1, { sprak: "en" })).toBe("Tomorrow");
  });
});

describe("belopp", () => {
  it("auto visar ören bara när de finns", () => {
    expect(nbsp(formatCurrency(249, { decimals: "auto" }))).toBe("249 kr");
    expect(nbsp(formatCurrency(249.5, { decimals: "auto" }))).toBe("249,50 kr");
  });
});

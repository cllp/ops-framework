/**
 * Sammanställningen och filen (0.288.0, cllp/lifehub.app#1067 skiva 5): `sammanstall` och `sammanstallningCsv` i `lib/sammanstallning.js`.
 */
import { describe, expect, it } from "vitest";
import { csvCell, sammanstall, sammanstallningCsv } from "../lib/sammanstallning.js";
import * as ramverket from "../index.js";

const GAST = `g_${"a".repeat(40)}`;
const fragar = (/** @type {any} */ h) => h.typ === "traff";
const UTFALL = (/** @type {string} */ d, /** @type {string} */ s, /** @type {string} */ e) => ({
  start: `${d}T${s}`,
  slut: `${d}T${e}`,
  sattAv: { uid: "led", namn: "Lena", typ: "manniska", kalla: "prov" },
  satt: "2026-10-01T20:00:00.000Z",
});

const HANDELSER = [
  // Rapporterad, planerad 120, faktisk 105.
  { id: "h1", groupId: "g1", typ: "traff", rubrik: "Ackord", datum: "2026-09-10", tid: "18:00", slutTid: "20:00", utfall: UTFALL("2026-09-10", "18:00", "19:45") },
  // Slut men inte rapporterad.
  { id: "h2", groupId: "g1", typ: "traff", rubrik: "Skalor", datum: "2026-09-17", tid: "18:00", slutTid: "20:00" },
  // Heldag, rapporterad: ingen planerad tid.
  { id: "h3", groupId: "g1", typ: "traff", rubrik: "Läger", datum: "2026-09-20", heldag: true, utfall: UTFALL("2026-09-20", "10:00", "16:00") },
  // Utan sluttid, rapporterad.
  { id: "h4", groupId: "g1", typ: "traff", rubrik: "Jam", datum: "2026-09-24", tid: "19:00", utfall: UTFALL("2026-09-24", "19:00", "21:30") },
  // Inte slut än (nu är 2026-10-01 12:00).
  { id: "h5", groupId: "g1", typ: "traff", rubrik: "Konsert", datum: "2026-10-01", tid: "18:00", slutTid: "20:00" },
  // Frågar inte, arkiverad, utanför perioden.
  { id: "m1", groupId: "g1", typ: "mote", rubrik: "Styrelse", datum: "2026-09-11", tid: "18:00", slutTid: "19:00", utfall: UTFALL("2026-09-11", "18:00", "19:00") },
  { id: "a1", groupId: "g1", typ: "traff", rubrik: "Struken", datum: "2026-09-12", tid: "18:00", slutTid: "19:00", arkiverad: true, utfall: UTFALL("2026-09-12", "18:00", "19:00") },
  { id: "x1", groupId: "g1", typ: "traff", rubrik: "Våren", datum: "2026-05-01", tid: "18:00", slutTid: "19:00", utfall: UTFALL("2026-05-01", "18:00", "19:00") },
];

const RADER = {
  h1: [{ id: "anna", deltog: true }, { id: "bo", deltog: false }, { id: GAST, deltog: true }, { id: "gammal", deltog: true }],
  h3: [{ id: "anna", deltog: true }, { id: "bo", deltog: true }],
  h4: [{ id: "anna", deltog: false }, { id: "bo", deltog: false }],
  m1: [{ id: "anna", deltog: true }],
};
const PERSONER = [{ id: "anna", namn: "Anna" }, { id: "bo", namn: "Bo" }, { id: GAST, namn: "Gästen Gun", gast: true }];
const NU = "2026-10-01T12:00";
const ARG = { handelser: HANDELSER, rader: RADER, personer: PERSONER, fran: "2026-09-01", till: "2026-12-31", nu: NU, fragar };

/** @param {string} csv */
const tabell = (csv) => {
  expect(csv.startsWith("\uFEFF")).toBe(true);
  expect(csv.endsWith("\r\n")).toBe(true);
  return csv.slice(1, -2).split("\r\n").map((r) => r.split(";"));
};

describe("sammanstall", () => {
  const s = sammanstall(ARG);

  it("en rad per händelse som frågar, i perioden, inte arkiverad, äldst först", () => {
    expect(s.handelser.map((h) => h.id)).toEqual(["h1", "h2", "h3", "h4", "h5"]);
    expect(s.grupp).toBe("g1");
    expect(s.fran).toBe("2026-09-01");
    // Ordningen kommer ur datum och tid, inte ur listan som kom in.
    expect(sammanstall({ ...ARG, handelser: [...HANDELSER].reverse() }).handelser.map((h) => h.id)).toEqual(["h1", "h2", "h3", "h4", "h5"]);
  });

  it("planerad och faktisk tid i minuter", () => {
    const h1 = s.handelser[0];
    expect(h1).toMatchObject({ status: "rapporterad", planeradeMinuter: 120, faktiskaMinuter: 105, antalMed: 3, antalUtan: 1 });
    expect(h1.faktisk).toEqual({ start: "2026-09-10T18:00", slut: "2026-09-10T19:45" });
  });

  it("ej rapporterad räknas inte som noll", () => {
    const h2 = s.handelser[1];
    expect(h2).toMatchObject({ status: "ejRapporterad", planeradeMinuter: 120, faktiskaMinuter: null, antalMed: null, antalUtan: null, med: [], utan: [] });
    expect(s.summa.ejRapporterade).toBe(1);
  });

  it("en händelse som inte är slut än är inte ej rapporterad", () => {
    expect(s.handelser[4].status).toBe("ejSlut");
    expect(s.summa.ejSlut).toBe(1);
    expect(sammanstall({ ...ARG, nu: "2026-10-01T20:00" }).handelser[4].status).toBe("ejRapporterad");
  });

  it("heldag och saknad sluttid: ingen planerad tid, men den faktiska räknas", () => {
    expect(s.handelser[2]).toMatchObject({ planeradeMinuter: null, faktiskaMinuter: 360, antalMed: 2, antalUtan: 0 });
    expect(s.handelser[3]).toMatchObject({ planeradeMinuter: null, faktiskaMinuter: 150, antalMed: 0, antalUtan: 2 });
  });

  it("gäster och personer som lämnat gruppen står kvar", () => {
    const med = s.handelser[0].med;
    expect(med).toEqual([
      { id: "anna", namn: "Anna", gast: false },
      { id: GAST, namn: "Gästen Gun", gast: true },
      { id: "gammal", namn: null, gast: false },
    ]);
    // Ett g_-id utan plats i personer är ändå en gäst.
    const utanNamn = sammanstall({ ...ARG, personer: [] });
    expect(utanNamn.handelser[0].med.find((p) => p.id === GAST)).toEqual({ id: GAST, namn: null, gast: true });
  });

  it("summan: unika deltagare, deltagartillfällen och minuter ur de rapporterade", () => {
    expect(s.summa).toEqual({ handelser: 5, rapporterade: 3, ejRapporterade: 1, ejSlut: 1, unikaDeltagare: 4, deltagartillfallen: 5, faktiskaMinuter: 105 + 360 + 150 });
    expect(s.deltagare.map((p) => [p.id, p.tillfallen])).toEqual([["anna", 2], ["bo", 1], [GAST, 1], ["gammal", 1]]);
    expect(s.personer.map((p) => p.id)).toEqual(["anna", "bo", GAST, "gammal"]);
  });

  it("tom period är ett svar med nollor, inte ett fel", () => {
    const tom = sammanstall({ ...ARG, fran: "2027-01-01", till: "2027-06-30" });
    expect(tom.handelser).toEqual([]);
    expect(tom.summa).toEqual({ handelser: 0, rapporterade: 0, ejRapporterade: 0, ejSlut: 0, unikaDeltagare: 0, deltagartillfallen: 0, faktiskaMinuter: 0 });
    expect(tom.grupp).toBeNull();
  });

  it("felen: fragar, perioden, nu och fler än en grupp", () => {
    expect(() => sammanstall({ ...ARG, fragar: /** @type {any} */ (undefined) })).toThrow(/fragar krävs/);
    expect(() => sammanstall({ ...ARG, fran: "2026-02-30" })).toThrow(/fran/);
    expect(() => sammanstall({ ...ARG, till: "2026-08-01" })).toThrow(/före fran/);
    expect(() => sammanstall({ ...ARG, nu: "idag" })).toThrow(/väggklockan/);
    expect(() => sammanstall({ ...ARG, handelser: [...HANDELSER, { ...HANDELSER[1], id: "z", groupId: "g2" }] })).toThrow(/2 grupper/);
  });

  it("raderna kan komma som Map", () => {
    expect(sammanstall({ ...ARG, rader: new Map(Object.entries(RADER)) }).summa).toEqual(s.summa);
  });
});

describe("sammanstallningCsv", () => {
  const s = sammanstall(ARG);

  it("förvalet: semikolon, BOM, CRLF, en rad per händelse, minuter och personblock", () => {
    const t = tabell(sammanstallningCsv(s));
    expect(t[0]).toEqual(["Datum", "Rubrik", "Status", "Planerad tid (min)", "Faktisk tid (min)", "Var med", "Var inte med", "Anna", "Bo", "Gästen Gun (gäst)", "Namn saknas (gammal)"]);
    expect(t[1]).toEqual(["2026-09-10", "Ackord", "Genomförd", "120", "105", "3", "1", "1", "0", "1", "1"]);
    // Ej rapporterad: tomma tal och tomt personblock, och status säger varför.
    expect(t[2]).toEqual(["2026-09-17", "Skalor", "Ej rapporterad", "120", "", "", "", "", "", "", ""]);
    expect(t[3]).toEqual(["2026-09-20", "Läger", "Genomförd", "", "360", "2", "0", "1", "1", "", ""]);
    expect(t[5][2]).toBe("Inte slut än");
    expect(t).toHaveLength(6);
  });

  it("engelska", () => {
    const t = tabell(sammanstallningCsv(s, { sprak: "en" }));
    expect(t[0].slice(0, 7)).toEqual(["Date", "Title", "Status", "Planned time (min)", "Actual time (min)", "Took part", "Did not take part"]);
    expect(t[0][9]).toBe("Gästen Gun (guest)");
    expect(t[2][2]).toBe("Not reported");
  });

  it("omräkningen: hubbens enhet, minuterna kvar bredvid, decimalkomma på svenska", () => {
    const t = tabell(sammanstallningCsv(s, { minuterPer: 45, enhet: "studietimmar" }));
    expect(t[0].slice(3, 7)).toEqual(["Planerad tid (min)", "Faktisk tid (min)", "Planerad tid (studietimmar)", "Faktisk tid (studietimmar)"]);
    expect(t[1].slice(3, 7)).toEqual(["120", "105", "2,67", "2,33"]);
    expect(t[3].slice(3, 7)).toEqual(["", "360", "", "8"]);
    expect(tabell(sammanstallningCsv(s, { minuterPer: 45, sprak: "en" }))[1][5]).toBe("2.67");
    expect(tabell(sammanstallningCsv(s, { minuterPer: 60 }))[0][5]).toBe("Planerad tid (enheter om 60 min)");
    // Utan minuterPer finns ingen enhet.
    expect(tabell(sammanstallningCsv(s))[0]).not.toContain("Planerad tid (studietimmar)");
  });

  it("kolumnerna: ordning, egna namn, id och vilka", () => {
    const t = tabell(sammanstallningCsv(s, { kolumner: [{ nyckel: "rubrik", rubrik: "Tillfälle" }, "id", "faktiskStart", "faktiskSlut", "deltagare"] }));
    expect(t[0]).toEqual(["Tillfälle", "Id", "Började", "Slutade", "Vilka var med"]);
    expect(t[1]).toEqual(["Ackord", "h1", "2026-09-10 18:00", "2026-09-10 19:45", "Anna, Gästen Gun (gäst), Namn saknas (gammal)"]);
    expect(t[2]).toEqual(["Skalor", "h2", "", "", ""]);
  });

  it("escaping: semikolon, citattecken, radbrytning och formler", () => {
    expect(csvCell('Gitarr; "nybörjare"')).toBe('"Gitarr; ""nybörjare"""');
    expect(csvCell("rad ett\nrad två")).toBe('"rad ett\nrad två"');
    expect(csvCell("a,b")).toBe("a,b");
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell("@a")).toBe("'@a");
    expect(csvCell(-5, { tal: true })).toBe("-5");
    expect(csvCell(null)).toBe("");
    const lurig = sammanstall({ ...ARG, handelser: [{ ...HANDELSER[0], rubrik: 'Ett; "två"\nTre' }], personer: [{ id: "anna", namn: "=Anna" }] });
    const csv = sammanstallningCsv(lurig, { kolumner: ["rubrik", "personer"] });
    expect(csv).toBe(`\uFEFFRubrik;'=Anna;Namn saknas (bo);Namn saknas (${GAST}) (gäst);Namn saknas (gammal)\r\n"Ett; ""två""\nTre";1;0;1;1\r\n`);
  });

  it("två med samma namn får skilda rubriker", () => {
    const t = tabell(sammanstallningCsv(sammanstall({ ...ARG, personer: [{ id: "anna", namn: "Anna" }, { id: "bo", namn: "Anna" }] }), { kolumner: ["personer"] }));
    expect(t[0].slice(0, 2)).toEqual(["Anna", "Anna (2)"]);
  });

  it("tom period: bara rubrikraden", () => {
    const t = tabell(sammanstallningCsv(sammanstall({ ...ARG, fran: "2027-01-01", till: "2027-06-30" })));
    expect(t).toEqual([["Datum", "Rubrik", "Status", "Planerad tid (min)", "Faktisk tid (min)", "Var med", "Var inte med"]]);
  });

  it("felen", () => {
    expect(() => sammanstallningCsv(s, { kolumner: ["datum", "okand"] })).toThrow(/okänd kolumn/);
    expect(() => sammanstallningCsv(s, { kolumner: ["datum", "datum"] })).toThrow(/två gånger/);
    expect(() => sammanstallningCsv(s, { kolumner: ["faktiskEnheter"] })).toThrow(/kräver minuterPer/);
    expect(() => sammanstallningCsv(s, { kolumner: [] })).toThrow(/tom/);
    expect(() => sammanstallningCsv(s, { minuterPer: 0 })).toThrow(/minuterPer/);
    expect(() => sammanstallningCsv(s, { enhet: "studietimmar" })).toThrow(/enhet utan minuterPer/);
    expect(() => sammanstallningCsv(s, { kolumner: [{ nyckel: "personer", rubrik: "X" }] })).toThrow(/ingen egen rubrik/);
  });

  it("exporteras från ramverket", () => {
    expect(ramverket.sammanstall).toBe(sammanstall);
    expect(ramverket.sammanstallningCsv).toBe(sammanstallningCsv);
  });
});

/*
 * Filen går att lägga i Biblioteket (0.288.0): `text/csv` står i `FILMIME`, `byggPost` tar emot den, och `.csv` ger typen. Röd före: `byggPost` sade
 * "Formatet text/csv går inte att lägga in" (mätt av appens skiva 5).
 */
describe("CSV i Biblioteket", () => {
  it("text/csv är en tillåten typ, och .csv ger den", async () => {
    const b = await import("../lib/bibliotek.js");
    expect(b.FILMIME).toContain("text/csv");
    expect(b.CSV_MIME).toBe("text/csv");
    expect(b.mimeUrFilnamn("deltagande-cirkeln-2026-09-01-till-2026-12-01.csv")).toBe("text/csv");
    expect(new RegExp(b.filMimeMonster()).test("text/csv")).toBe(true);
  });
});

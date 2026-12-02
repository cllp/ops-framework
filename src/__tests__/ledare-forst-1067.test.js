/**
 * Grupper du leder först, och vad som väntar på dig (0.287.0, cllp/lifehub.app#1067 skiva 4).
 *
 * `ledandeForst` (ordningen på startsidans gruppkort), `arLedare` (vem som leder), `farRapportera` (klientens form av regeln
 * `opsFarRapportera`), `vantarPaDeltagande` (raden "2 sammankomster väntar på vilka som var med") och `vantarText`.
 */
import { describe, expect, it } from "vitest";
import { arLedare, LEDARROLLER } from "../lib/ledare.js";
import { ledandeForst, minaGrupper, aktivGrupp } from "../lib/grupplage.js";
import { farRapportera, vantarPaDeltagande, vantarText } from "../lib/deltagande.js";
import * as index from "../index.js";

/** @param {string} id @param {string} roll @param {object} [extra] */
const rad = (id, roll, extra = {}) => ({ id, roll, ...extra });

describe("grupper man leder står först", () => {
  it("ägare och admin först, sedan medlem", () => {
    const ut = ledandeForst([rad("a", "medlem"), rad("b", "admin"), rad("c", "medlem"), rad("d", "agare")]);
    expect(ut.map((g) => g.id)).toEqual(["b", "d", "a", "c"]);
  });

  it("inom varje del är ordningen den som kom in, ingen ny sortering", () => {
    // Medvetet inte i bokstavsordning: en funktion som sorterar om på id eller namn blir röd här.
    const ut = ledandeForst([rad("z", "medlem"), rad("y", "agare"), rad("m", "medlem"), rad("x", "admin"), rad("b", "medlem"), rad("a", "admin")]);
    expect(ut.map((g) => g.id)).toEqual(["y", "x", "a", "z", "m", "b"]);
  });

  it("utan roll, med en okänd roll eller som gäst går gruppen inte först", () => {
    const ut = ledandeForst([rad("a", "medlem"), { id: "b" }, rad("c", ""), rad("d", "gast"), rad("e", "admin")]);
    expect(ut.map((g) => g.id)).toEqual(["e", "a", "b", "c", "d"]);
  });

  it("en vilande roll går inte först: avslutad eller avstängd admin och ägare", () => {
    const ut = ledandeForst([
      rad("a", "medlem"),
      rad("b", "admin", { status: "avslutad" }),
      rad("c", "agare", { status: "avstangd" }),
      rad("d", "admin", { status: "aktiv" }),
    ]);
    expect(ut.map((g) => g.id)).toEqual(["d", "a", "b", "c"]);
  });

  it("listan som kom in ändras inte, och tomt ger tomt", () => {
    const in_ = Object.freeze([rad("a", "medlem"), rad("b", "admin")]);
    expect(ledandeForst(in_).map((g) => g.id)).toEqual(["b", "a"]);
    expect(in_.map((g) => g.id)).toEqual(["a", "b"]);
    expect(ledandeForst(null)).toEqual([]);
    expect(ledandeForst([])).toEqual([]);
  });

  it("minaGrupper och den förvalda gruppen är orörda: namnordningen står kvar", () => {
    const medlem = (/** @type {string} */ groupId, /** @type {string} */ roll) => ({ userId: "u", groupId, roll, status: "aktiv" });
    const grupp = (/** @type {string} */ id, /** @type {string} */ namn) => ({ id, namn: { sv: namn }, arkiverad: false });
    const mina = minaGrupper([medlem("o", "admin"), medlem("a", "medlem")], [grupp("o", "Örnen"), grupp("a", "Almen")]);
    expect(mina.map((g) => g.id)).toEqual(["a", "o"]);
    expect(aktivGrupp(null, mina)).toBe("a");
  });

  it("arLedare: ägare och admin med aktivt medlemskap, saknad status läses som aktiv", () => {
    expect(LEDARROLLER).toEqual(["agare", "admin"]);
    expect(arLedare({ roll: "agare" })).toBe(true);
    expect(arLedare({ roll: "admin", status: "aktiv" })).toBe(true);
    expect(arLedare({ roll: "medlem" })).toBe(false);
    expect(arLedare({ roll: "admin", status: "avslutad" })).toBe(false);
    expect(arLedare(null)).toBe(false);
  });

  it("finns i den publika ytan", () => {
    for (const namn of ["ledandeForst", "arLedare", "LEDARROLLER", "farRapportera", "vantarPaDeltagande", "vantarText"]) {
      expect(typeof (/** @type {any} */ (index)[namn])).not.toBe("undefined");
    }
  });
});

const LEDARE = "uid-ledare";
const ANNAN = "uid-annan";
const skapadAv = (/** @type {string} */ uid) => ({ uid, namn: "N", typ: "manniska", kalla: "prov" });
/** @param {string} id @param {object} [extra] */
const traff = (id, extra = {}) => ({ id, typ: "sammankomst", datum: "2026-12-01", tid: "18:00", slutTid: "20:00", skapadAv: skapadAv(ANNAN), ...extra });
const fragar = (/** @type {{ typ?: string }} */ h) => h.typ === "sammankomst";
const ADMIN = { roll: "admin", status: "aktiv" };
const MEDLEM = { roll: "medlem", status: "aktiv" };
const NU = "2026-12-01T21:00";

describe("vem som får rapportera", () => {
  it("admin och ägare, men inte en vanlig medlem", () => {
    expect(farRapportera(traff("h"), LEDARE, ADMIN)).toBe(true);
    expect(farRapportera(traff("h"), LEDARE, { roll: "agare", status: "aktiv" })).toBe(true);
    expect(farRapportera(traff("h"), LEDARE, MEDLEM)).toBe(false);
  });

  it("den som skapade händelsen, också som vanlig medlem, men bara med skaparen som karta", () => {
    expect(farRapportera(traff("h", { skapadAv: skapadAv(LEDARE) }), LEDARE, MEDLEM)).toBe(true);
    expect(farRapportera(traff("h", { skapadAv: LEDARE }), LEDARE, MEDLEM)).toBe(false);
  });

  it("aldrig utan aktivt medlemskap eller utan inloggning", () => {
    expect(farRapportera(traff("h", { skapadAv: skapadAv(LEDARE) }), LEDARE, { roll: "medlem", status: "avslutad" })).toBe(false);
    expect(farRapportera(traff("h"), LEDARE, { roll: "admin", status: "avstangd" })).toBe(false);
    expect(farRapportera(traff("h"), LEDARE, null)).toBe(false);
    expect(farRapportera(traff("h"), "", ADMIN)).toBe(false);
  });
});

describe("vad som väntar på vilka som var med", () => {
  const vantar = (/** @type {any[]} */ handelser, extra = {}) =>
    vantarPaDeltagande({ handelser, uid: LEDARE, medlemskap: ADMIN, nu: NU, fragar, ...extra }).map((h) => h.id);

  it("en sammankomst som är slut och saknar utfall väntar", () => {
    expect(vantar([traff("h1")])).toEqual(["h1"]);
  });

  it("före slutet väntar den inte, och efter slutet samma kväll gör den det", () => {
    expect(vantar([traff("h1")], { nu: "2026-12-01T19:59" })).toEqual([]);
    expect(vantar([traff("h1")], { nu: "2026-12-01T20:00" })).toEqual(["h1"]);
  });

  it("med utfall väntar den inte längre", () => {
    const utfall = { start: "2026-12-01T18:00", slut: "2026-12-01T20:00", sattAv: skapadAv(LEDARE), satt: "2026-12-01T20:05:00.000Z" };
    expect(vantar([traff("h1", { utfall }), traff("h2")])).toEqual(["h2"]);
  });

  it("en typ som inte frågar väntar inte", () => {
    expect(vantar([traff("h1", { typ: "mote" }), traff("h2")])).toEqual(["h2"]);
  });

  it("en arkiverad händelse och en utan datum väntar inte", () => {
    expect(vantar([traff("h1", { arkiverad: true }), traff("h2", { datum: undefined, tid: undefined, slutTid: undefined }), traff("h3")])).toEqual(["h3"]);
  });

  it("för en vanlig medlem väntar bara det hen själv skapat", () => {
    const egen = traff("egen", { skapadAv: skapadAv(LEDARE) });
    expect(vantar([traff("annans"), egen], { medlemskap: MEDLEM })).toEqual(["egen"]);
    expect(vantar([traff("annans"), egen], { medlemskap: null })).toEqual([]);
    expect(vantar([traff("annans"), egen], { medlemskap: { roll: "admin", status: "avslutad" } })).toEqual([]);
  });

  it("fran är gränsen bakåt, räknad på händelsens första dag", () => {
    const gammal = traff("gammal", { datum: "2026-10-01" });
    expect(vantar([gammal, traff("ny")], { fran: "2026-11-01" })).toEqual(["ny"]);
    expect(vantar([gammal, traff("ny")], { fran: "2026-10-01" })).toEqual(["gammal", "ny"]);
    expect(vantar([gammal, traff("ny")])).toEqual(["gammal", "ny"]);
  });

  it("äldst först", () => {
    const sen = traff("sen", { datum: "2026-11-20", tid: "19:00", slutTid: "21:00" });
    const tidig = traff("tidig", { datum: "2026-11-20", tid: "10:00", slutTid: "12:00" });
    expect(vantar([traff("idag"), sen, tidig])).toEqual(["tidig", "sen", "idag"]);
  });

  it("kastar utan fragar, med fel nu eller fel fran", () => {
    expect(() => vantarPaDeltagande(/** @type {any} */ ({ handelser: [], uid: LEDARE, medlemskap: ADMIN, nu: NU }))).toThrow(/fragar krävs/);
    expect(() => vantarPaDeltagande({ handelser: [], uid: LEDARE, medlemskap: ADMIN, nu: "2026-12-01", fragar })).toThrow(/nu/);
    expect(() => vantarPaDeltagande({ handelser: [], uid: LEDARE, medlemskap: ADMIN, nu: NU, fragar, fran: "2026-02-30" })).toThrow(/fran/);
  });
});

describe("raden", () => {
  it("svenska och engelska, ett och flera", () => {
    expect(vantarText(1)).toBe("1 händelse väntar på vilka som var med");
    expect(vantarText(2)).toBe("2 händelser väntar på vilka som var med");
    expect(vantarText(2, { sprak: "en" })).toBe("2 events waiting for who took part");
  });

  it("appens eget ord", () => {
    const en = { sv: "sammankomst", en: "session" };
    const flera = { sv: "sammankomster", en: "sessions" };
    expect(vantarText(2, { en, flera })).toBe("2 sammankomster väntar på vilka som var med");
    expect(vantarText(1, { en, flera })).toBe("1 sammankomst väntar på vilka som var med");
    expect(vantarText(1, { en, flera, sprak: "en" })).toBe("1 session waiting for who took part");
  });

  it("kastar på ett antal som inte är ett heltal från 0", () => {
    expect(() => vantarText(-1)).toThrow(/antal/);
    expect(() => vantarText(1.5)).toThrow(/antal/);
  });
});

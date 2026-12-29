import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { lasGeojson, kartansLager, KARTA_PALETT } from "../lib/karta.js";
import { GRUPPER, IKONER, KARTLAGER, SLAG, SLAGFARG, STATUS, TAK, VADERLAGER, beskrivningTillSamling, httpsLank, provaKarta, provaVarden } from "../lib/kartbeskrivning.js";

/**
 * ⛔ HÄNDELSEN (cllp/lifehub.app#1842). Beskrivningen och prövningen flyttades hit ur Kartors motor (`format.mjs`). En flytt som råkar ändra en regel gör en sparad
 * karta ogiltig, och ingen ser det förrän någon öppnar den. Facit är motorns egna svar, tagna ur motorn 2026-12-29: tillsammans går fallen genom varje
 * mening motorn kan säga (69 av 69, räknat med en märkt kopia av motorn). Taket på 500 platser prövas för sig, så att filen inte bär 501 platser.
 */
const facit = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "kartbeskrivning-facit.json"), "utf8"));

const plats = (/** @type {object} */ mer = {}) => ({ id: "a", namn: "Ringmuren", slag: "historia", lon: 18.29, lat: 57.64, text: "Muren runt staden.", kalla: "Egen", ...mer });
const karta = (/** @type {object[]} */ platser, /** @type {object} */ mer = {}) => ({ titel: "Gotland", platser, ...mer });

describe("⛔ prövningen är motorns, ord för ord", () => {
  it("varje fall i facit ger samma fel, samma tips och samma karta", () => {
    expect(facit.fall.length).toBeGreaterThan(40);
    for (const fall of facit.fall) expect(provaKarta(fall.in)).toEqual(fall.ut);
  });

  it("taket är 500 platser, och de överskjutande tas bort med besked", () => {
    const svar = provaKarta(karta(Array.from({ length: 501 }, (_, i) => plats({ id: `p${i}` }))));
    expect(svar.fel).toEqual(["Det finns 501 platser, högst 500 får plats."]);
    expect(svar.karta.platser).toHaveLength(500);
    expect(TAK).toEqual({ platser: 500, perBesked: 200, namn: 120, text: 600, kalla: 160, id: 80, plan: 100, nar: 40 });
  });

  it("slagen, ikonerna och lagren är de motorn hade", () => {
    expect(Object.keys(SLAG)).toEqual(["historia", "natur", "strand", "by", "museum", "fyr", "hamn", "motesplats", "familj", "kyrka", "boende", "mat", "plats"]);
    expect(IKONER).toHaveLength(40);
    expect(Object.keys(KARTLAGER)).toHaveLength(25);
    expect(Object.keys(VADERLAGER)).toEqual(["vind", "effekter", "ljus"]);
    expect(Object.keys(GRUPPER)).toEqual(["platser", "natur", "infrastruktur", "samhalle", "vader"]);
  });
});

describe("⛔ status på en plats", () => {
  it("klar, oppen och stangd följer med, och utan fältet finns det inte", () => {
    const svar = provaKarta(karta(STATUS.map((status, i) => plats({ id: String(i), status })).concat(plats({ id: "utan" }))));
    expect(svar.fel).toEqual([]);
    expect(svar.karta.platser.map((p) => p.status)).toEqual(["klar", "oppen", "stangd", undefined]);
    expect("status" in svar.karta.platser[3]).toBe(false);
  });

  it("en okänd status är ett fel som säger vad som går, och platsen står kvar utan status", () => {
    const svar = provaKarta(karta([plats({ status: "kanske" })]));
    expect(svar.fel).toEqual(["Plats 1 (Ringmuren): status ska vara klar, oppen eller stangd."]);
    expect(svar.karta.platser[0].status).toBeUndefined();
  });
});

describe("⛔ beskrivningen blir samma samling som en GeoJSON-fil", () => {
  const prov = provaKarta(
    karta([plats({ lank: "https://exempel.se/", hamtad: "2026-12-27", status: "klar" }), plats({ id: "b", namn: "Hoburgen", slag: "natur", text: "", lon: 18.13, lat: 56.92 }), plats({ id: "c", namn: "Kiosken", slag: "kiosk" })], {
      underrubrik: "24 platser",
      egnaslag: { kiosk: { namn: "Kiosk", farg: "#b58ac0", ikon: "mat" } },
      oversikt: { center: [18.4, 57.4], zoom: 8 },
    }),
  );

  it("platserna är punkter med namn, text, länk, källa, datum och status", () => {
    expect(prov.fel).toEqual([]);
    const samling = beskrivningTillSamling(prov.karta);
    expect(samling.features[0]).toEqual({
      type: "Feature",
      geometry: { type: "Point", coordinates: [18.29, 57.64] },
      properties: { id: "a", namn: "Ringmuren", typ: "historia", beskrivning: "Muren runt staden.", lank: "https://exempel.se/", kalla: "Egen", hamtad: "2026-12-27", status: "klar" },
    });
    expect(samling.karta?.titel).toBe("Gotland");
    expect(samling.vyer).toEqual({ oversikt: { center: [18.4, 57.4], zoom: 8 } });
    // Samma läsning som en fil: inget objekt faller bort.
    const last = lasGeojson({ type: "FeatureCollection", features: samling.features });
    expect(last.ok && last.samling.features).toHaveLength(3);
  });

  it("lagren får slagets namn i flertal, ikon och en färg ur paletten, och ett eget slag sin prövade färg", () => {
    const lager = kartansLager(beskrivningTillSamling(prov.karta));
    expect(lager.map((l) => [l.typ, l.etikett, l.enskild, l.farg, l.ikon, l.antal])).toEqual([
      ["historia", "Historia", "Historia", "terrakotta", "historia", 1],
      ["natur", "Natur", "Natur", "salvia", "natur", 1],
      ["kiosk", "Kiosk", "Kiosk", "#b58ac0", "mat", 1],
    ]);
    expect(kartansLager(beskrivningTillSamling(prov.karta, "en"))[0].etikett).toBe("History");
  });

  it("varje färdigt slag har en färg ur temats palett, aldrig ett eget tal", () => {
    expect(Object.keys(SLAGFARG)).toEqual(Object.keys(SLAG));
    for (const farg of Object.values(SLAGFARG)) expect(KARTA_PALETT).toContain(farg);
  });
});

describe("⛔ det som kommer utifrån", () => {
  it("bara https utan inloggning blir en länk", () => {
    expect(httpsLank("https://exempel.se/a")).toBe("https://exempel.se/a");
    for (const fel of ["http://exempel.se", "javascript:alert(1)", "data:text/html,x", "https://anna:hemligt@exempel.se", "//exempel.se", "", null, 4]) expect(httpsLank(fel)).toBeNull();
  });

  it("ett mätvärde utan rätt form hoppas över, och de andra ritas", () => {
    const bra = { id: "a", varde: "4,2 °C", rader: [{ namn: "Temperatur", text: "4,2 °C" }], nar: "kl. 14.05" };
    const svar = provaVarden([bra, { id: "b" }, { id: "c", varde: "x".repeat(41), rader: [] }, { id: "d", rader: [{ namn: "a", text: 4 }] }, null]);
    expect([...svar.keys()]).toEqual(["a"]);
    expect(provaVarden(undefined).size).toBe(0);
  });
});

describe("planen (#1842, steg 3)", () => {
  const prova = (/** @type {any} */ plan) => provaKarta(karta([plats()], { plan }));
  it("⛔ en karta utan plan sparas precis som förut, utan ett nytt fält", () => {
    expect("plan" in provaKarta(karta([plats()])).karta).toBe(false);
    expect(beskrivningTillSamling(provaKarta(karta([plats()])).karta, "sv").mer.plan).toEqual([]);
  });

  it("raderna behåller sin ordning, och platsen är ett id ur kartan", () => {
    const svar = prova([{ nar: "22 jan", rubrik: "Avresa" }, { nar: "23 jan", rubrik: "Muren", text: "Vi går runt.", plats: "a", status: "klar" }]);
    expect(svar.fel).toEqual([]);
    expect(svar.karta.plan).toEqual([{ rubrik: "Avresa", nar: "22 jan" }, { rubrik: "Muren", nar: "23 jan", text: "Vi går runt.", plats: "a", status: "klar" }]);
  });

  it("felen säger vilken rad och vad som ska göras", () => {
    expect(prova("i januari").fel).toEqual(["plan ska vara en lista."]);
    expect(prova([{ nar: "22 jan" }, { rubrik: "Båt", plats: "bryggan", status: "kanske" }, 7]).fel).toEqual([
      "Planens rad 1: rubriken saknas.",
      'Planens rad 2 (Båt): platsen "bryggan" finns inte.',
      "Planens rad 2 (Båt): status ska vara klar, oppen eller stangd.",
      "Planens rad 3: är inte ett objekt.",
    ]);
    expect(prova(Array.from({ length: 101 }, () => ({ rubrik: "Rad" }))).fel).toEqual(["Planen har 101 rader, högst 100 får plats."]);
  });

  it("rundturens stopp får platsens läge, namn och text", () => {
    const k = provaKarta(karta([plats()], { rundtur: [{ plats: "a", zoom: 15 }] })).karta;
    expect(beskrivningTillSamling(k, "sv").mer.rundtur).toMatchObject([{ plats: "a", center: [18.29, 57.64], namn: "Ringmuren", text: "Muren runt staden.", zoom: 15 }]);
  });
});

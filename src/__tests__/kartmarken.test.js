import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { MARKESSKYDD, berika, byggStil, skyddData, utanUppgifter } from "../lib/karta.js";
import { GRUPPAVSTAND, glesa, kontrast, lappRuta, markenUr, nalFarg, objektUr, sokform, statusAv, statusFarg, visas } from "../lib/kartmarken.js";

/**
 * Kartans märken som ren räkning (cllp/lifehub.app#1842). ⛔ HÄNDELSEN: på kartan CP pekade på låg lapparna på varandra, så att namnen inte gick att läsa.
 */

const FARGER = { papper: "#faf7f1", creme: "#f3eee4", vatten: "#d9e4e7", linje: "#cfc6b6", lera: "#8a8073", text: "#2e2a24", salvia: "#4e7558", ockra: "#bf9522", terrakotta: "#c0683a", djuphav: "#1c4e63", oliv: "#8a9454", accent: "#4e7558", ort: "serif", etikett: "sans-serif" };
/** @param {string} id @param {any} [mer] */
const punkt = (id, mer = {}, c = [18, 57]) => ({ type: "Feature", properties: { id, namn: id, ...mer }, geometry: { type: "Point", coordinates: c } });
/** @param {string} nyckel @param {number} x @param {number} y @param {any} [mer] */
const post = (nyckel, x, y, { bredd = 90, status = "", storlek = 28 } = {}) => ({ marke: /** @type {any} */ ({ nyckel, status, storlek }), x, y, bredd });
const krockar = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/** Räknar krockarna i ett svar, mot andra lappar, andras nålar och det upptagna. */
function allaKrockar(/** @type {any[]} */ lista, /** @type {any[]} */ svar, /** @type {number[][]} */ upptaget = []) {
  const per = new Map(lista.map((p) => [p.marke.nyckel, p]));
  const nal = (/** @type {any} */ p) => [p.x - 14, p.y - 14, p.x + 14, p.y + 14];
  const lappar = svar.filter((s) => s.sida).map((s) => ({ n: s.nyckel, r: lappRuta(s.sida, per.get(s.nyckel).x, per.get(s.nyckel).y, 28, per.get(s.nyckel).bredd) }));
  let antal = 0;
  lappar.forEach((l, i) => {
    for (const o of lappar.slice(i + 1)) if (krockar(l.r, o.r)) antal += 1;
    for (const s of svar) if (s.nyckel !== l.n && krockar(l.r, nal(per.get(s.nyckel)))) antal += 1;
    for (const u of upptaget) if (krockar(l.r, u)) antal += 1;
  });
  return { antal, lappar: lappar.length };
}

/** Samma slump varje gång, så att ett fall som faller går att köra om. */
function slump(/** @type {number} */ fro) {
  let s = fro;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

describe("⛔ lapparna ligger aldrig på varandra", () => {
  it("tvåhundra kartor med fyrtio platser var: ingen lapp på en annan lapp, en nål, en knapp eller utanför kanten", () => {
    let lappar = 0;
    for (let k = 1; k <= 200; k += 1) {
      const r = slump(k);
      const lista = Array.from({ length: 40 }, (_, i) => post(`p${i}`, r() * 390, r() * 700, { bredd: 40 + r() * 160 }));
      const upptaget = /** @type {any} */ ([[320, 0, 390, 420], [0, 640, 390, 700]]);
      const svar = glesa(lista, { bredd: 390, hojd: 700, upptaget });
      const m = allaKrockar(lista, svar, upptaget);
      expect(m.antal, `karta ${k}`).toBe(0);
      for (const s of svar.filter((x) => x.sida)) {
        const p = /** @type {any} */ (lista.find((x) => x.marke.nyckel === s.nyckel));
        const ruta = lappRuta(/** @type {any} */ (s.sida), p.x, p.y, 28, p.bredd);
        expect(ruta[0] >= 0 && ruta[1] >= 0 && ruta[2] <= 390 && ruta[3] <= 700).toBe(true);
      }
      lappar += m.lappar;
    }
    // Och de ritas: ett svar utan en enda lapp hade också varit utan krockar.
    expect(lappar / 200).toBeGreaterThan(5);
  });

  it("en lapp byter sida när den första är upptagen, och ritas inte alls när ingen är fri", () => {
    const [a, b] = glesa([post("a", 100, 100), post("b", 140, 100)], { bredd: 0, hojd: 0 });
    expect(a.sida).toBe("vanster");
    expect(b.sida).toBe("hoger");
    const [ensam] = glesa([post("a", 100, 100)], { bredd: 0, hojd: 0, upptaget: [[0, 0, 200, 200]] });
    expect(ensam).toEqual({ nyckel: "a", grupp: ["a"], sida: null });
  });

  it("sidan står kvar när den går, så att lappen inte hoppar medan kartan flyttas", () => {
    expect(glesa([post("a", 100, 100)], { bredd: 0, hojd: 0, forra: new Map([["a", "under"]]) })[0].sida).toBe("under");
    expect(glesa([post("a", 100, 100)], { bredd: 0, hojd: 0, forra: new Map([["a", null]]) })[0].sida).toBe("hoger");
  });
});

describe("nålar på samma ställe", () => {
  it("blir en nål med alla i, och den valda eller den som är klar ligger överst", () => {
    const lista = [post("stangd", 100, 100, { status: "stangd" }), post("klar", 105, 100, { status: "klar" }), post("langt-bort", 300, 100)];
    expect(glesa(lista, { bredd: 0, hojd: 0 }).map((s) => s.grupp)).toEqual([["klar", "stangd"], ["langt-bort"]]);
    expect(glesa(lista, { bredd: 0, hojd: 0, vald: "stangd" })[0].grupp).toEqual(["stangd", "klar"]);
    expect(glesa([post("a", 0, 0), post("b", GRUPPAVSTAND + 1, 0)], { bredd: 0, hojd: 0 }).length).toBe(2);
  });

  it("femtusen punkter räknas på under en halv sekund, och ingen plats försvinner", () => {
    const r = slump(7);
    const lista = Array.from({ length: 5000 }, (_, i) => post(`p${i}`, r() * 1280, r() * 800));
    const t = performance.now();
    const svar = glesa(lista, { bredd: 1280, hojd: 800 });
    expect(performance.now() - t).toBeLessThan(500);
    expect(svar.flatMap((s) => s.grupp).length).toBe(5000);
    expect(allaKrockar(lista, svar).antal).toBe(0);
  });
});

describe("⛔ färgerna kommer ur temat, och ikonen syns på nålen", () => {
  const css = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../tokens/tokens.css"), "utf8");

  it("varje status och varje palettfärg har minst 3,5:1 mot papperet, med temats riktiga tal", () => {
    const hex = (/** @type {string} */ n) => /** @type {RegExpMatchArray} */ (css.match(new RegExp(`--color-karta-${n}:\\s*(#[0-9a-fA-F]{6})`)))[1];
    const tema = Object.fromEntries(["papper", "text", "salvia", "ockra", "terrakotta", "djuphav", "oliv", "lera"].map((n) => [n, hex(n)]));
    const ut = ["klar", "oppen", "stangd"].map((s) => statusFarg(/** @type {any} */ (s), tema));
    expect(new Set(ut).size).toBe(3);
    for (const f of [...ut, ...Object.values(tema).slice(2).map((f) => nalFarg(f, tema)), nalFarg("#ffff00", tema)]) expect(kontrast(f, tema.papper), f).toBeGreaterThanOrEqual(3.5);
  });
});

describe("märken och objekt ur en samling", () => {
  it("varje punkt blir ett märke, en MultiPoint ett per punkt, och en linje står i listan utan märke", () => {
    const samling = berika(/** @type {any} */ ({ type: "FeatureCollection", features: [punkt("a", { status: "klar" }), punkt("a", { status: "borta" }), { type: "Feature", properties: { namn: "Två" }, geometry: { type: "MultiPoint", coordinates: [[1, 2], [3, 4]] } }, { type: "Feature", properties: { namn: "Leden" }, geometry: { type: "LineString", coordinates: [[1, 2], [3, 4]] } }] }), FARGER);
    const m = markenUr(/** @type {any} */ (samling.features), FARGER);
    expect(m.map((x) => x.nyckel)).toEqual(["a", "a/1", "2/0", "2/1"]);
    expect(m.map((x) => x.status)).toEqual(["klar", "", "", ""]);
    const o = objektUr(/** @type {any} */ (samling.features), m, FARGER);
    expect(o.map((x) => [x.namn, x.lngLat])).toEqual([["a", [18, 57]], ["a", [18, 57]], ["Två", [1, 2]], ["Leden", null]]);
  });

  it("en okänd status är ingen status, och sökningen bryr sig inte om accenter", () => {
    expect(statusAv(/** @type {any} */ (punkt("a", { status: "<b>" })))).toBe("");
    expect(sokform(" Kō Yao ")).toBe("ko yao");
  });

  it("filtret: ingen vald status är alla, en vald visar bara den, och en linje följer bara sitt lager", () => {
    const p = { typ: "boende", status: "oppen", lngLat: [1, 2] };
    expect(visas(p, [], [])).toBe(true);
    expect(visas(p, [], ["klar"])).toBe(false);
    expect(visas(p, ["boende"], ["oppen"])).toBe(false);
    expect(visas({ typ: "rutt", status: "", lngLat: null }, [], ["klar"])).toBe(true);
  });
});

describe("⛔ kartans hämtningar och ortnamn", () => {
  it("varje hämtning går utan kakor och utan adressen man kom från", () => {
    expect(utanUppgifter("https://tiles.openfreemap.org/planet")).toEqual({ url: "https://tiles.openfreemap.org/planet", credentials: "omit", referrerPolicy: "no-referrer" });
  });

  it("märkena har ett osynligt skydd överst i stilen, så att kartans ortnamn viker undan för dem", () => {
    const stil = byggStil(FARGER, /** @type {any} */ ({ type: "FeatureCollection", features: [] }));
    const lager = /** @type {any} */ (stil.layers.at(-1));
    expect(lager.source).toBe(MARKESSKYDD);
    expect(lager.layout["text-allow-overlap"]).toBe(true);
    expect(lager.paint["text-opacity"]).toBe(0);
    const data = skyddData([{ lngLat: [18, 57], sida: "hoger", bredd: 106, storlek: 28 }, { lngLat: [19, 58], sida: "", bredd: 0, storlek: 42 }]);
    expect(data.features.map((f) => [f.properties.t.length, f.properties.a, f.properties.s])).toEqual([[1, "center", 28], [10, "left", 12], [1, "center", 42]]);
  });
});

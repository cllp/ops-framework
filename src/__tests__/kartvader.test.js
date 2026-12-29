import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { basPensel } from "../lib/karta.js";
import { kameran, djup, tillSkarm, mercX, mercY, avstand, vaderstreck } from "../lib/kartkamera.js";
import { klockan, ljuset, solen, tolka, vadertext, vidTid, vindfalt, vindnat, vindtext, gradtext } from "../lib/kartvader.js";
import { glomVadret, lasPrognos, VADERKALLA } from "../lib/kartvaderkalla.js";
import { ORD_KARTVY } from "../lib/kartord.js";
import { forvalda } from "../lib/ord.js";

/** Kartans väder (cllp/lifehub.app#1842, steg 2): räkningen och källan. Det som ritas prövas i `karta-lager.test.jsx` och i webbläsaren (`karta-montage.mjs`). */

const FARGER = { papper: "#faf7f1", creme: "#f3eee4", vatten: "#d9e4e7", linje: "#cfc6b6", lera: "#8a8073", text: "#2e2a24", salvia: "#4e7558", ockra: "#bf9522", terrakotta: "#c0683a", djuphav: "#1c4e63", oliv: "#8a9454", accent: "#4e7558" };
const T = forvalda(ORD_KARTVY, "sv");
const VISBY = /** @type {[number, number]} */ ([18.2965, 57.641]);
const ljushet = (/** @type {string} */ h) => parseInt(h.slice(1, 3), 16) * 0.3 + parseInt(h.slice(3, 5), 16) * 0.59 + parseInt(h.slice(5, 7), 16) * 0.11;
const steg = (/** @type {any} */ mer = {}) => ({ t: 0, u: 0, v: 0, c: 5, mm: 0, sikt: 30, kod: 1, ...mer });

describe("solen och ljuset", () => {
  it("solen står rätt på himlen: midsommar och jul i Visby, och Phuket mitt på dagen", () => {
    expect(solen(Date.UTC(2026, 5, 21, 10, 50), VISBY).hojd).toBeCloseTo(55.8, 0);
    expect(solen(Date.UTC(2026, 11, 24, 10, 50), VISBY).hojd).toBeCloseTo(8.9, 0);
    expect(solen(Date.UTC(2026, 11, 24, 22, 50), VISBY).hojd).toBeLessThan(-50);
    expect(solen(Date.UTC(2027, 0, 25, 5, 30), [98.6, 8.1]).hojd).toBeGreaterThan(60);
    expect(solen(Date.UTC(2026, 5, 21, 10, 50), VISBY).rikt).toBeCloseTo(180, -1);
  });

  it("⛔ dagens karta är exakt temats, och natten samma penslar med mörka färger och ljus text", () => {
    const dag = ljuset(FARGER, 30);
    expect(basPensel(dag.farger)).toEqual(basPensel(FARGER));
    expect(dag.natt).toBe(0);
    const natt = ljuset(FARGER, -20);
    expect(natt.natt).toBe(1);
    expect(ljushet(natt.farger.papper)).toBeLessThan(90);
    expect(ljushet(natt.farger.vatten)).toBeLessThan(ljushet(natt.farger.papper));
    expect(ljushet(natt.farger.text)).toBeGreaterThan(220);
    expect(basPensel(natt.farger).map((x) => x.slice(0, 2))).toEqual(basPensel(FARGER).map((x) => x.slice(0, 2)));
  });

  it("texten går att läsa i varje steg mellan dag och natt", () => {
    for (let h = -14; h <= 12; h += 0.5) {
      const f = ljuset(FARGER, h).farger;
      expect(Math.abs(ljushet(f.text) - ljushet(f.papper)), `solhöjd ${h}`).toBeGreaterThan(85);
    }
  });
});

describe("prognosen", () => {
  it("SMHI:s svar blir vind åt rätt håll, och saknade värden blir inte 9999", () => {
    const [p] = lasPrognos({ timeSeries: [{ time: "2026-12-29T12:00:00Z", data: { wind_speed: 10, wind_from_direction: 270, air_temperature: 9999, symbol_code: 18, precipitation_amount_mean: 0.4, visibility_in_air: 12 } }] });
    expect(p.u).toBeCloseTo(10);
    expect(p.v).toBeCloseTo(0);
    expect(p.c).toBeNaN();
    expect(gradtext(p.c)).toBe("");
    expect(() => lasPrognos({ timeSeries: [] })).toThrow("tom");
    expect(() => lasPrognos(null)).toThrow("tom");
  });

  it("mellan två timmar räknas värdet fram, och symbolen byter vid halva", () => {
    const serie = [steg({ t: 0, c: 0, u: 2, kod: 1 }), steg({ t: 60, c: 10, u: 4, kod: 18 })];
    expect(vidTid(serie, 15)).toMatchObject({ c: 2.5, u: 2.5, kod: 1 });
    expect(vidTid(serie, 45)).toMatchObject({ c: 7.5, kod: 18 });
    expect(vidTid(serie, 900)).toMatchObject({ c: 10 });
  });

  it("orden: regn, snö, snöblandat, dimma och torrt", () => {
    const ord = (/** @type {any} */ mer, senare = false) => vadertext(tolka(steg(mer)), T, senare);
    expect(ord({ kod: 18, mm: 0.2 })).toBe("Lätt regn");
    expect(ord({ kod: 20, mm: 6 })).toBe("Kraftigt regn");
    expect(ord({ kod: 26, mm: 1, c: -3 })).toBe("Snöfall");
    expect(ord({ kod: 23, mm: 1, c: 1 })).toBe("Snöblandat regn");
    expect(ord({ kod: 7 })).toBe("Dimma");
    expect(ord({ kod: 18, mm: 1, sikt: 0.4 })).toBe("Regn, dimma");
    expect(ord({})).toBe("Inget regn, snö eller dimma just nu");
    expect(ord({}, true)).toBe("Inget regn, snö eller dimma då");
  });

  it("vinden heter efter det håll den kommer ifrån, och minus är ett minustecken", () => {
    expect(vindtext({ u: 5, v: 5 }, T)).toBe("Sydvästlig 7 m/s");
    expect(vindtext({ u: 0, v: -4 }, T)).toBe("Nordlig 4 m/s");
    expect(vindtext({ u: 0.1, v: 0 }, T)).toBe("Vindstilla");
    expect([gradtext(-3.4), gradtext(-0.2), gradtext(4.6)]).toEqual(["\u22123°", "0°", "5°"]);
  });

  it("vindfältet räknas mellan punkterna, och finns inte när för få svarat", () => {
    const nat = vindnat([[18, 57], [19, 58]]);
    expect(nat.noder.length).toBeLessThanOrEqual(20);
    const alla = nat.noder.map(([lon]) => [steg({ t: 0, u: lon })]);
    const falt = vindfalt(nat, alla);
    falt?.satt(0);
    expect(falt?.prov(mercX(18.5), mercY(57.5)).u).toBeCloseTo(18.5, 1);
    expect(vindfalt(nat, alla.map((s, i) => (i < 3 ? s : null)))).toBeNull();
    const nagra = vindfalt(nat, alla.map((s, i) => (i % 2 ? s : null)));
    nagra?.satt(0);
    expect(nagra?.prov(mercX(18.5), mercY(57.5)).u).toBeGreaterThan(17);
  });

  it("klockan är platsens, inte besökarens", () => {
    const t = Date.UTC(2026, 11, 29, 20, 5);
    expect(klockan("Europe/Stockholm", "sv").tid(t)).toBe("21:05");
    expect(klockan("Asia/Bangkok", "sv").tid(t)).toBe("03:05");
    expect(klockan("Asia/Bangkok", "sv").minut(t)).toBe(185);
    expect(klockan("Asia/Bangkok", "sv").dag(t, true)).toBe("ons");
  });
});

describe("⛔ källan: ett ställe, bara där den gäller, och utan spår", () => {
  beforeEach(() => glomVadret());
  afterEach(() => vi.unstubAllGlobals());

  it("täcker Norden och inget annat", () => {
    for (const p of [VISBY, [18.07, 59.33], [24.94, 60.17], [10.75, 59.91], [20.23, 67.86], [12.57, 55.68]]) expect(VADERKALLA.tacker(/** @type {any} */ (p)), String(p)).toBe(true);
    for (const p of [[98.6, 8.1], [9.19, 45.46], [2.35, 48.86], [-74, 40.7], [-22, 64.1]]) expect(VADERKALLA.tacker(/** @type {any} */ (p)), String(p)).toBe(false);
  });

  it("frågar med avrundat läge, utan kakor och utan adressen man kom ifrån, och bara en gång", async () => {
    const hamta = vi.fn(async () => ({ ok: true, json: async () => ({ timeSeries: [{ time: "2026-12-29T12:00:00Z", data: { wind_speed: 1, wind_from_direction: 0 } }] }) }));
    vi.stubGlobal("fetch", hamta);
    await Promise.all([VADERKALLA.prognos([18.29651234, 57.6410987]), VADERKALLA.prognos([18.29651234, 57.6410987])]);
    expect(hamta).toHaveBeenCalledTimes(1);
    const [url, val] = /** @type {any} */ (hamta.mock.calls[0]);
    expect(url).toMatch(/^https:\/\/opendata-download-metfcst\.smhi\.se\/.*\/lon\/18\.297\/lat\/57\.641\/data\.json/);
    expect(val).toMatchObject({ credentials: "omit", referrerPolicy: "no-referrer" });
  });

  it("ett svar som föll glöms, så att nästa försök frågar igen", async () => {
    const hamta = vi.fn(async () => ({ ok: false, status: 503 }));
    vi.stubGlobal("fetch", hamta);
    await expect(VADERKALLA.prognos(VISBY)).rejects.toThrow("503");
    await expect(VADERKALLA.prognos(VISBY)).rejects.toThrow("503");
    expect(hamta).toHaveBeenCalledTimes(2);
  });
});

describe("kameran", () => {
  /** @param {any} mer */
  const karta = (mer) => ({ getContainer: () => ({ clientHeight: 800, clientWidth: 1200 }), getCenter: () => ({ lng: 18, lat: 57 }), getZoom: () => 12, getBearing: () => 0, getPitch: () => 0, getVerticalFieldOfView: () => 36.87, project: () => ({ x: 600, y: 400 }), ...mer });
  it("platt och rak: öster är höger, norr är upp, och tillbaka är samma punkt", () => {
    const k = kameran(karta({}));
    if (!k) throw new Error("ingen kamera");
    const [x, y] = tillSkarm(k, mercX(18.01), mercY(57));
    expect(x).toBeCloseTo(600 + (0.01 / 360) * k.S, 3);
    expect(y).toBeCloseTo(400, 3);
    expect(tillSkarm(k, mercX(18), mercY(57.01))[1]).toBeLessThan(400);
    expect(djup(k, [18.2, 57])).toBeCloseTo(1);
  });

  it("vriden och lutad: H och Hi är varandras motsats, och det som är längst bort har störst djup", () => {
    const k = kameran(karta({ getPitch: () => 60, getBearing: () => 40 }));
    if (!k) throw new Error("ingen kamera");
    const [sx, sy] = tillSkarm(k, mercX(18.02), mercY(57.01));
    const v = k.Hi[6] * sx + k.Hi[7] * sy + k.Hi[8];
    expect((k.Hi[0] * sx + k.Hi[1] * sy + k.Hi[2]) / v / k.S + k.cx).toBeCloseTo(mercX(18.02), 9);
    // Kartan är vriden 40 grader, så nordost är framåt och sydväst bakåt.
    expect(djup(k, [18.05, 57.03])).toBeGreaterThan(1);
    expect(djup(k, [17.95, 56.97])).toBeLessThan(1);
  });

  it("avståndet och väderstrecket från en plats till en annan", () => {
    expect(avstand(VISBY, [18.0686, 59.3293])).toBeCloseTo(188, -1);
    expect(vaderstreck(VISBY, [18.0686, 59.3293])).toBe(0);
    expect(vaderstreck(VISBY, [18.8, 57.86])).toBe(1);
    expect(vaderstreck(VISBY, [17, 57.64])).toBe(6);
  });
});

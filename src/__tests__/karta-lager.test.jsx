import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OpsKarta } from "../components/OpsKarta.jsx";
import { KARTLAGER } from "../lib/kartbeskrivning.js";
import { LANDMARKESFARG, lagergrupper, landmarkeslager } from "../lib/kartlager.js";
import { glomVadret } from "../data/kartvader.js";
import { startaKartmock } from "./hjalp/kartmock.js";

/**
 * KARTANS LAGER, VÄDER, PLAN, RUNDTUR OCH 3D (cllp/lifehub.app#1842, steg 2 och 3). ⛔ Allt motorn i Kartor kunde ska finnas här, annars går den inte att ta bort:
 * CP 2026-12-29: "Jag vill ha det bästa av de båda och för helvete inte två uppsättningar."
 */

vi.mock("maplibre-gl", async () => (await import("./hjalp/kartmock.js")).maplibre());

const KARTA = {
  titel: "Gotland",
  tidszon: "Europe/Stockholm",
  vaderplats: { namn: "Visby", lon: 18, lat: 57 },
  platser: [
    { id: "muren", namn: "Ringmuren", slag: "historia", lon: 18, lat: 57, text: "Runt staden." },
    { id: "hamnen", namn: "Slite hamn", slag: "hamn", lon: 18.5, lat: 57.5, text: "Fartyg och kalk." },
    { id: "fyren", namn: "Fårö fyr", slag: "fyr", lon: 19, lat: 58, text: "Längst i nordost." },
  ],
  plan: [
    { nar: "1 juli", rubrik: "Båten går" },
    { nar: "2 juli", rubrik: "Till hamnen", text: "Lunch vid kajen.", plats: "hamnen", status: "oppen" },
    { nar: "3 juli", rubrik: "Fyren", plats: "fyren", status: "klar" },
  ],
};
const PROGNOS = { timeSeries: Array.from({ length: 30 }, (_, i) => ({ time: new Date(Date.now() - 36e5 + i * 36e5).toISOString(), data: { wind_speed: 8, wind_from_direction: 225, air_temperature: 4, symbol_code: 18, precipitation_amount_mean: 0.3, visibility_in_air: 20 } })) };

const el = (/** @type {string} */ sel) => /** @type {HTMLElement} */ (document.querySelector(sel));
const karta = () => /** @type {any} */ (globalThis).__kartor.at(-1);
const tryck = async (/** @type {string | HTMLElement} */ vad) => {
  await act(async () => {
    fireEvent.click(typeof vad === "string" ? el(vad) : vad);
  });
};
const reglage = (/** @type {string} */ id) => /** @type {HTMLElement} */ (el(`[data-karta-lagerrad="${id}"]`).querySelector('[role="switch"]'));
async function rita(/** @type {any} */ data = KARTA, /** @type {any} */ props = {}) {
  const r = render(<OpsKarta data={data} fyll {...props} />);
  await waitFor(() => expect(karta()?.klar).toBe(true), { timeout: 8000 });
  await waitFor(() => expect(document.querySelectorAll("[data-karta-marke]").length).toBeGreaterThan(0));
  return { ...r, om: (/** @type {any} */ nya, /** @type {any} */ p = {}) => act(async () => r.rerender(<OpsKarta data={nya} fyll {...props} {...p} />)) };
}
/** @type {any} */
let hamta;
beforeEach(() => {
  startaKartmock();
  // jsdom säger att sidan är gömd, och då står rundturen och klockan stilla.
  Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
  globalThis.localStorage?.clear();
  glomVadret();
  hamta = vi.fn(async (/** @type {string} */ url) => ({ ok: true, json: async () => (url.includes("metobs") ? { station: [{ name: "Visby Flygplats", latitude: 57.01, longitude: 18.02, value: [{ date: Date.now(), value: "7" }] }] } : PROGNOS) }));
  vi.stubGlobal("fetch", hamta);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("landmärkena ur kartans rutor", () => {
  it("varje lager i formatet går att rita, i en färg ur temat", () => {
    const farger = Object.fromEntries(["papper", "creme", "vatten", "linje", "lera", "text", "salvia", "ockra", "terrakotta", "djuphav", "oliv"].map((n) => [n, "#556677"]));
    for (const id of Object.keys(KARTLAGER)) {
      expect(farger[LANDMARKESFARG[id]], id).toBeTruthy();
      expect(landmarkeslager(id, farger, "sv").length, id).toBeGreaterThan(0);
    }
  });

  it("⛔ ett lager läggs till först när det slås på, under kartans egna nålar, och försvinner när det slås av", async () => {
    await rita();
    expect(karta().lager.has("landmarke-buss-punkt")).toBe(false);
    await tryck('[data-karta-panelknapp="lager"]');
    await tryck(screen.getByRole("button", { name: "Öppna infrastruktur" }));
    await tryck(reglage("buss"));
    expect(karta().lagda["landmarke-buss-punkt"]).toMatchObject({ source: "openmaptiles", "source-layer": "poi", fore: "markesskydd" });
    await tryck(reglage("buss"));
    expect(karta().lager.has("landmarke-buss-punkt")).toBe(false);
    expect(hamta).not.toHaveBeenCalled();
  });

  it("räknaren säger hur många som syns, att inget finns, och att man behöver zooma in", async () => {
    await rita({ ...KARTA, lager: { buss: true } });
    await tryck('[data-karta-panelknapp="lager"]');
    await tryck(screen.getByRole("button", { name: "Öppna infrastruktur" }));
    const rad = () => el('[data-karta-lagerrad="buss"]').textContent;
    expect(rad()).toContain("Syns när du zoomar in");
    karta().zoom = 15;
    await act(async () => karta().sand("idle"));
    expect(rad()).toContain("Inga här");
    const hallplats = (/** @type {number} */ lon, /** @type {string} */ name) => ({ sourceLayer: "poi", klass: "bus", geometry: { type: "Point", coordinates: [lon, 57] }, properties: { name, class: "bus" } });
    // Samma hållplats i två rutor räknas en gång, och den utanför bilden inte alls.
    karta().rutdata = [hallplats(18.1, "Torget"), hallplats(18.1, "Torget"), hallplats(18.2, "Kajen"), hallplats(29, "Långt bort")];
    await act(async () => karta().sand("idle"));
    expect(rad()).toContain("2 här");
  });

  it("gruppens reglage slår av allt och minns valen, och järnvägen syns bara där den finns", async () => {
    await rita({ ...KARTA, lager: { apotek: true, polis: true } });
    await tryck('[data-karta-panelknapp="lager"]');
    const grupp = () => el('[data-karta-lagergrupp="samhalle"]');
    const vaxel = () => within(grupp()).getAllByRole("switch")[0];
    expect(grupp().textContent).toContain("9 lager, 2 på");
    await tryck(vaxel());
    expect(grupp().textContent).toContain("9 lager, 0 på");
    await tryck(vaxel());
    expect(grupp().textContent).toContain("9 lager, 2 på");
    expect(karta().lager.has("landmarke-apotek-punkt")).toBe(true);
    await tryck(screen.getByRole("button", { name: "Öppna infrastruktur" }));
    expect(el('[data-karta-lagerrad="jarnvag"]')).toBeNull();
    karta().rutdata = [{ sourceLayer: "transportation", klass: "rail", geometry: { type: "LineString", coordinates: [] }, properties: {} }];
    await act(async () => karta().sand("idle"));
    expect(el('[data-karta-lagerrad="jarnvag"]')).toBeTruthy();
  });

  it("ett tryck på ett landmärke öppnar ett kort med slaget och källan, också utan rätt att ändra", async () => {
    await rita({ ...KARTA, lager: { apotek: true } });
    karta().traff = [{ layer: { id: "landmarke-apotek-punkt" }, geometry: { type: "Point", coordinates: [18.3, 57.2] }, properties: { name: "Apoteket Svanen", class: "pharmacy" } }];
    await act(async () => karta().sand("click", { point: { x: 1, y: 1 }, lngLat: { lng: 18.3, lat: 57.2 } }));
    expect(el("[data-karta-info-handtag]").textContent).toBe("Apoteket Svanen");
    expect(el("[data-karta-kort]").textContent).toContain("Apotek");
    expect(el("[data-karta-kort]").textContent).toContain("OpenStreetMap");
    expect(screen.queryByRole("button", { name: "Lägg till som plats" })).toBeNull();
  });

  it("den som får ändra kartan kan lägga till ett matställe direkt ur kartan", async () => {
    const onPlats = vi.fn();
    await rita(KARTA, { andra: true, onPlats });
    expect(karta().lager.has("andra-poi")).toBe(true);
    karta().traff = [{ layer: { id: "andra-poi" }, geometry: { type: "Point", coordinates: [18.3, 57.2] }, properties: { name: "Rosas", class: "cafe" } }];
    await act(async () => karta().sand("click", { point: { x: 1, y: 1 }, lngLat: { lng: 18.3, lat: 57.2 } }));
    await tryck(screen.getByRole("button", { name: "Lägg till som plats" }));
    expect(onPlats).toHaveBeenCalledWith({ slag: "nyplats", lon: 18.3, lat: 57.2, namn: "Rosas", platsslag: "mat", osm: true });
  });

  it("egna grupper: flera slag under ett namn, och slag som ingen grupp nämner hamnar i Platser", () => {
    const lager = /** @type {any[]} */ ([{ typ: "historia", etikett: "Historia", farg: "terrakotta", antal: 1 }, { typ: "museum", etikett: "Museer", farg: "oliv", antal: 1 }, { typ: "hamn", etikett: "Hamnar", farg: "djuphav", antal: 1 }]);
    const ut = lagergrupper([{ id: "samlat", namn: "Se och göra", lager: [{ id: "sevart", namn: "Sevärt", slag: ["historia", "museum"] }, "utsikt"] }, "vader"], lager, "sv");
    expect(ut.map((g) => [g.namn, g.rader.map((r) => r.namn)])).toEqual([
      ["Se och göra", ["Sevärt", "Utsiktsplatser"]],
      ["Väder", ["Vind", "Regn, snö och dimma", "Ljus efter klockan"]],
      ["Platser", ["Hamnar"]],
    ]);
    expect(ut[0].rader[0].typer).toEqual(["historia", "museum"]);
  });

  it("beskrivningens lager säger vad som är på från början", async () => {
    await rita({ ...KARTA, lager: { hamn: false, ortnamn: false, reservat: true } });
    expect([...document.querySelectorAll("[data-karta-marke]")].map((e) => e.getAttribute("data-karta-marke"))).not.toContain("hamnen");
    expect(karta().synlighet["ort-by"]).toBe("none");
    expect(karta().lager.has("landmarke-reservat-yta")).toBe(true);
  });
});

describe("vädret", () => {
  const vader = async () => {
    await tryck("[data-karta-vader-knapp]");
    await waitFor(() => expect(el("[data-karta-grader]")).toBeTruthy(), { timeout: 8000 });
  };

  it("⛔ inget hämtas förrän någon slår på vädret", async () => {
    await rita();
    expect(hamta).not.toHaveBeenCalled();
    expect(el("[data-karta-tidsrad]")).toBeNull();
    await vader();
    expect(hamta).toHaveBeenCalled();
  });

  it("tidsraden säger gradtalet, vinden, platsen och klockan, och källan står i kartans kredit", async () => {
    await rita();
    await vader();
    const rad = el("[data-karta-vader]");
    expect(rad.textContent).toContain("4°");
    expect(rad.textContent).toContain("Sydvästlig 8 m/s i Visby, lätt regn");
    expect(el("[data-karta-klocka]").textContent).toMatch(/\d\d:\d\d$/);
    await waitFor(() => expect(karta().kallor["vader-kredit"]?.attribution).toContain("SMHI"));
    await tryck("[data-karta-vader-knapp]");
    expect(el("[data-karta-tidsrad]")).toBeNull();
    expect(karta().kallor["vader-kredit"]).toBeUndefined();
    expect(karta().lager.has("vader-kredit")).toBe(false);
  });

  it("⛔ tiden går att dra ett dygn framåt, kartan blir mörk på natten och ljus igen när vädret slås av", async () => {
    await rita();
    await vader();
    const reglaget = /** @type {HTMLInputElement} */ (el("[data-karta-tid]"));
    expect([reglaget.min, reglaget.max]).toEqual(["0", "1440"]);
    const nu = el("[data-karta-klocka]").textContent;
    const [h, m] = /** @type {string} */ (nu).slice(-5).split(":").map(Number);
    await act(async () => fireEvent.change(reglaget, { target: { value: String((23 * 60 + 1440 - h * 60 - m) % 1440) } }));
    expect(el("[data-karta-klocka]").textContent).toMatch(/2[23]:\d\d$/);
    const vatten = () => parseInt(karta().malat["vatten fill-color"].slice(1, 3), 16);
    await waitFor(() => expect(vatten()).toBeLessThan(60));
    expect(karta().lager.has("natt-gator")).toBe(true);
    await tryck("[data-karta-nu] button");
    await tryck("[data-karta-vader-knapp]");
    await waitFor(() => expect(vatten()).toBeGreaterThan(200));
    expect(karta().lager.has("natt-gator")).toBe(false);
  });

  it("⛔ utanför Norden frågas ingen, och kartan säger det rakt ut", async () => {
    await rita({ titel: "Koh Yao", platser: [{ id: "yoga", namn: "Yoga", slag: "boende", lon: 98.6, lat: 8.1, text: "Bokat." }, { id: "pir", namn: "Piren", slag: "hamn", lon: 98.5, lat: 8.0, text: "Båten." }] });
    await tryck("[data-karta-vader-knapp]");
    await waitFor(() => expect(el('[data-karta-vaderlage="utanfor"]')).toBeTruthy(), { timeout: 8000 });
    expect(el("[data-karta-vader]").textContent).toContain("Kartan har väder i Norden än så länge, från SMHI.");
    expect(hamta).not.toHaveBeenCalled();
    await tryck('[data-karta-panelknapp="lager"]');
    await tryck(screen.getByRole("button", { name: "Öppna väder" }));
    expect(el('[data-karta-lagerrad="vind"]').textContent).toContain("Väder finns i Norden än så länge");
    expect(/** @type {HTMLButtonElement} */ (reglage("vind")).disabled).toBe(true);
    expect(/** @type {HTMLButtonElement} */ (reglage("ljus")).disabled).toBe(false);
  });

  it("vädret som inte gick att hämta säger det", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("nät"); }));
    await rita();
    await tryck("[data-karta-vader-knapp]");
    await waitFor(() => expect(el('[data-karta-vaderlage="fel"]')?.textContent).toBe("Vädret gick inte att hämta. Försöker igen."), { timeout: 8000 });
  });

  it("⛔ tidsraden står kvar när panelerna döljs, och panelen Lager visar mätningen och vindens färger", async () => {
    await rita();
    await vader();
    const plats = () => el("[data-karta-tidsrad]").getAttribute("style");
    const fore = plats();
    await tryck('[data-karta-panelknapp="lager"]');
    await tryck(screen.getByRole("button", { name: "Öppna väder" }));
    await waitFor(() => expect(el('[data-karta-lagerrad="vind"]').textContent).toMatch(/Prognos från SMHI\. Uppmätt vid Visby flygplats kl\. \d\d:\d\d: 7 m\/s/), { timeout: 4000 });
    expect(el("[data-karta-vindskala]").getAttribute("aria-label")).toContain("0, 3, 6, 8, 11, 15");
    await tryck("[data-karta-info-dolj] button");
    expect(plats()).toBe(fore);
    expect(el("[data-karta-info]")).toBeNull();
    expect(el("[data-karta-vader]")).toBeTruthy();
  });

  it("den som valt mindre rörelse får vädret som text och ingen fallande duk", async () => {
    window.matchMedia = /** @type {any} */ ((/** @type {string} */ q) => ({ matches: q.includes("768") || q.includes("reduced-motion"), media: q, addEventListener() {}, removeEventListener() {} }));
    await rita();
    await vader();
    expect(el("[data-karta-nederbord]")).toBeNull();
    expect(el("[data-karta-vader]").textContent).toContain("lätt regn");
  });

  it("kortet säger avståndet från väderplatsen och vinden där", async () => {
    await rita();
    await vader();
    await tryck('[data-karta-marke="hamnen"]');
    const rader = () => [...document.querySelectorAll("[data-karta-lagesrad]")].map((e) => e.textContent);
    expect(rader()[0]).toBe("63 km nordost om Visby");
    await waitFor(() => expect(rader()[1]).toBe("Sydvästlig 8 m/s"), { timeout: 4000 });
  });
});

describe("planen bredvid kartan", () => {
  it("⛔ en rad flyttar kartan och markerar platsen, och planen står kvar", async () => {
    await rita();
    expect([...document.querySelectorAll("[data-karta-planrad]")].map((e) => e.textContent)).toEqual(["1 juliBåten går", "2 juli?Till hamnenÖppetLunch vid kajen.", "3 juliFyrenKlart"]);
    await tryck('[data-karta-planrad="1"]');
    expect(karta().flyttar.at(-1).center).toEqual([18.5, 57.5]);
    expect(el('[data-karta-marke="hamnen"]').getAttribute("aria-pressed")).toBe("true");
    expect(el("[data-karta-plan]")).toBeTruthy();
    // En rad utan plats går inte att trycka på.
    expect(el('[data-karta-planrad="0"]').closest("button")).toBeNull();
  });

  it("raden visar sin plats också när ett filter gömt den", async () => {
    await rita({ ...KARTA, lager: { hamn: false } });
    expect(el('[data-karta-marke="hamnen"]')).toBeNull();
    await tryck('[data-karta-planrad="1"]');
    expect(el('[data-karta-marke="hamnen"]')).toBeTruthy();
  });

  it("en karta utan plan har ingen väljare, och Platser visar listan", async () => {
    const { om } = await rita();
    await tryck(screen.getByRole("tab", { name: "Platser" }));
    expect(el("[data-karta-platslista]")).toBeTruthy();
    await om({ ...KARTA, plan: undefined });
    expect(screen.queryByRole("tab", { name: "Plan" })).toBeNull();
  });
});

describe("rundturen", () => {
  it("går genom planens platser, och paneler och knappar är borta under tiden", async () => {
    await rita();
    await tryck("[data-karta-tur-starta] button");
    await waitFor(() => expect(el("[data-karta-rundtur]")).toBeTruthy(), { timeout: 8000 });
    expect(el("[data-karta-info]")).toBeNull();
    expect(el("[data-karta-kontroller]")).toBeNull();
    expect(el("[data-karta-rundtur]").textContent).toContain("Slite hamn2 juli: Lunch vid kajen.");
    expect(karta().flyttar.at(-1)).toMatchObject({ flyg: true, center: [18.5, 57.5] });
    await tryck('[data-karta-tur-knapp="nasta"] button');
    expect(el("[data-karta-tur-steg]").getAttribute("aria-label")).toBe("2 av 2");
    expect(el('[data-karta-marke="fyren"]').getAttribute("aria-pressed")).toBe("true");
    const passningar = karta().passningar.length;
    await tryck('[data-karta-tur-knapp="nasta"] button');
    // Klar: hela kartan igen, och panelerna är tillbaka.
    expect(el("[data-karta-rundtur]")).toBeNull();
    expect(karta().passningar.length).toBe(passningar + 1);
    expect(el("[data-karta-info]")).toBeTruthy();
  });

  it("⛔ Escape och ett drag i kartan avslutar turen, och kartan står kvar", async () => {
    await rita();
    for (const avbryt of [() => fireEvent.keyDown(window, { key: "Escape" }), () => karta().sand("dragstart", { originalEvent: {} })]) {
      await tryck("[data-karta-tur-starta] button");
      await waitFor(() => expect(el("[data-karta-rundtur]")).toBeTruthy(), { timeout: 8000 });
      const fore = karta().passningar.length;
      await act(async () => avbryt());
      expect(el("[data-karta-rundtur]")).toBeNull();
      expect(karta().passningar.length).toBe(fore);
    }
  });

  it("går vidare av sig själv, och paus håller den kvar", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      await rita();
      await tryck("[data-karta-tur-starta] button");
      await waitFor(() => expect(el("[data-karta-rundtur]")).toBeTruthy(), { timeout: 8000 });
      const steget = () => el("[data-karta-tur-steg]")?.getAttribute("data-karta-tur-steg");
      await tryck('[data-karta-tur-knapp="paus"] button');
      await act(async () => vi.advanceTimersByTimeAsync(20000));
      expect(steget()).toBe("1");
      await tryck('[data-karta-tur-knapp="paus"] button');
      await act(async () => vi.advanceTimersByTimeAsync(11000));
      expect(steget()).toBe("2");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("3D", () => {
  it("⛔ kartan är platt tills någon väljer 3D, och platt igen utan höjder och hus efteråt", async () => {
    await rita();
    expect(karta().opts.maxPitch).toBe(0);
    await tryck(screen.getByRole("button", { name: "Visa i 3D" }));
    await waitFor(() => expect(karta().terrang).toBeTruthy(), { timeout: 8000 });
    expect(karta().lager.has("hus-3d")).toBe(true);
    expect(karta().hogst).toBe(72);
    expect(karta().flyttar.at(-1).pitch).toBe(58);
    await tryck(screen.getByRole("button", { name: "Visa platt" }));
    await waitFor(() => expect(karta().terrang).toBeNull(), { timeout: 3000 });
    expect(karta().lager.has("hus-3d")).toBe(false);
    expect(karta().hogst).toBe(0);
  });

  it("en karta som sparats i 3D öppnas så, med sin lutning, och Norr uppåt finns när den är vriden", async () => {
    await rita({ ...KARTA, vy: "3d", start: { center: [18, 57], zoom: 15, pitch: 64, bearing: 200 } });
    await waitFor(() => expect(karta().flyttar.some((/** @type {any} */ f) => f.pitch === 64 && f.bearing === 200)).toBe(true), { timeout: 8000 });
    await act(async () => karta().sand("rotate", {}));
    await tryck(screen.getByRole("button", { name: "Återställ riktningen" }));
    expect(karta().flyttar.at(-1)).toMatchObject({ bearing: 0 });
  });
});

describe("det karta 2 hade och den här saknade", () => {
  it("söket hittar i texten också, men namnen står först", async () => {
    await rita({ ...KARTA, plan: undefined, platser: [...KARTA.platser, { id: "bod", namn: "Boden", slag: "mat", lon: 18.2, lat: 57.2, text: "Vid muren, innanför porten." }] });
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "mur" } });
    await waitFor(() => expect([...document.querySelectorAll("[data-karta-rad]")].map((e) => e.getAttribute("data-karta-rad"))).toEqual(["muren", "bod"]));
  });

  it("söket hittar orter i kartan själv, och ett val åker dit", async () => {
    await rita();
    karta().rutdata = [{ sourceLayer: "place", geometry: { type: "Point", coordinates: [18.4, 57.3] }, properties: { name: "Roma", class: "village" } }, { sourceLayer: "place", geometry: { type: "Point", coordinates: [18, 57] }, properties: { name: "Ringmuren", class: "village" } }];
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "rom" } });
    await waitFor(() => expect(el("[data-karta-ortsnamn]")).toBeTruthy());
    await tryck(within(el("[data-karta-ortsnamn]")).getByRole("button", { name: "Roma" }));
    expect(karta().flyttar.at(-1).center).toEqual([18.4, 57.3]);
    expect(el("[data-karta-info-handtag]").textContent).toBe("Roma");
  });

  it("Zooma in i kortet går närmare", async () => {
    await rita();
    await tryck('[data-karta-marke="hamnen"]');
    await tryck("[data-karta-zooma-hit] button");
    expect(karta().flyttar.at(-1)).toMatchObject({ center: [18.5, 57.5], zoom: 15 });
  });

  it("piltangenterna går mellan raderna", async () => {
    await rita({ ...KARTA, plan: undefined });
    const rader = [...el("[data-karta-platslista]").querySelectorAll("button")];
    rader[0].focus();
    fireEvent.keyDown(rader[0], { key: "ArrowDown" });
    expect(document.activeElement).toBe(rader[1]);
    fireEvent.keyDown(rader[1], { key: "ArrowUp" });
    expect(document.activeElement).toBe(rader[0]);
  });

  it("⛔ nypning över panelen zoomar aldrig sidan", async () => {
    await rita();
    const hjul = (/** @type {boolean} */ ctrlKey) => {
      const e = new WheelEvent("wheel", { bubbles: true, cancelable: true, ctrlKey });
      el("[data-karta-info]").dispatchEvent(e);
      return e.defaultPrevented;
    };
    expect([hjul(true), hjul(false)]).toEqual([true, false]);
  });

  it("⛔ telefon med listan uppe: fyra knappar i en kolumn, resten när listan är nere", async () => {
    startaKartmock({ dator: false });
    await rita();
    const antal = () => el("[data-karta-kontroller]").querySelectorAll("button").length;
    expect(antal()).toBeGreaterThan(8);
    await tryck("[data-karta-info-handtag]");
    expect([...el("[data-karta-kontroller]").querySelectorAll("button")].map((b) => b.getAttribute("aria-label"))).toEqual(["Hela kartan", "Visa vädret", "Lager", "Dölj panelerna"]);
  });

  it("⛔ telefon med vädret på: den valda platsen flyttas ovanför tidsraden, också innan raden hunnit flytta med arket", async () => {
    startaKartmock({ dator: false });
    const rutor = { "data-karta-info": [540, 800], "data-karta-tidsrad": [700, 780] };
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function () {
      const [top, bottom] = Object.entries(rutor).find(([a]) => /** @type {HTMLElement} */ (this).hasAttribute(a))?.[1] ?? [0, 800];
      return /** @type {any} */ ({ top, bottom, left: 0, right: 390, width: 390, height: bottom - top, x: 0, y: top });
    });
    try {
      await rita();
      await tryck("[data-karta-vader-knapp]");
      await waitFor(() => expect(el("[data-karta-tidsrad]")).toBeTruthy(), { timeout: 8000 });
      await tryck(screen.getByRole("button", { name: "Hela kartan" }));
      const luft = (karta().passningar.at(-1).val ?? karta().passningar.at(-1)).padding;
      // Arket börjar vid 540 och tidsraden är 80 hög, så den fria ytan slutar ovanför 460.
      expect(800 - luft.bottom).toBeLessThan(460);
      expect(800 - luft.top - luft.bottom).toBeGreaterThan(200);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("⛔ en vald knapp är fylld med accenten, och bär inte två bottnar", async () => {
    await rita();
    await tryck("[data-karta-vader-knapp]");
    const klasser = el("[data-karta-vader-knapp]").className.split(" ").filter((k) => /^(bg|text)-/.test(k));
    expect(klasser).toEqual(["bg-accent", "text-accent-contrast"]);
  });
});

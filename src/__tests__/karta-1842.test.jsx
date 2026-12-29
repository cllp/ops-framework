import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OpsKarta } from "../components/OpsKarta.jsx";
import { startaKartmock } from "./hjalp/kartmock.js";

/**
 * EN KARTA I LIFE HUB (cllp/lifehub.app#1842). ⛔ HÄNDELSEN: CP 2026-12-29: "Vi skall använda Life hubs kartmotor ... men för helvete inte två uppsättningar." Kartor hade
 * en egen motor i en ram, Biblioteket och assistenten hade `OpsKarta`. Här prövas att `OpsKarta` bär allt Kartor gör: beskrivningen, märkena, filtren, listan,
 * kortet, mätvärdena, ändringarna, frågan, och att panelerna går att dölja.
 */

vi.mock("maplibre-gl", async () => (await import("./hjalp/kartmock.js")).maplibre());

const KARTA = {
  titel: "Koh Yao",
  underrubrik: "Boenden och bryggor",
  platser: [
    { id: "yoga", namn: "Island Yoga", slag: "boende", lon: 18, lat: 57, text: "Bokat i januari.", status: "klar", lank: "https://example.com/yoga", kalla: "Bokningen", hamtad: "2026-12-27" },
    { id: "resort", namn: "Kōyao Resort", slag: "boende", lon: 19, lat: 57, status: "oppen" },
    { id: "villa", namn: "Samsam Villa", slag: "boende", lon: 18, lat: 58, status: "stangd" },
    { id: "pier", namn: "Manoh Pier", slag: "hamn", lon: 19, lat: 58 },
  ],
};

const el = (/** @type {string} */ sel) => /** @type {HTMLElement} */ (document.querySelector(sel));
const marken = () => [...document.querySelectorAll("[data-karta-marke]")].map((e) => e.getAttribute("data-karta-marke"));
const rader = () => [...document.querySelectorAll("[data-karta-rad]")].map((e) => e.getAttribute("data-karta-rad"));
const karta = () => /** @type {any} */ (globalThis).__kartor.at(-1);
const lage = () => el("[data-karta-info]")?.getAttribute("data-karta-info-lage") ?? null;
const tryck = async (/** @type {string | HTMLElement} */ vad) => {
  await act(async () => {
    fireEvent.click(typeof vad === "string" ? el(vad) : vad);
  });
};
const dra = async (/** @type {HTMLElement} */ handtag, /** @type {any} */ fran, /** @type {any} */ till) => {
  await act(async () => {
    fireEvent.pointerDown(handtag, fran);
    fireEvent.pointerUp(handtag, till);
  });
};
async function rita(/** @type {any} */ props = {}) {
  const r = render(<OpsKarta data={KARTA} fyll {...props} />);
  await waitFor(() => expect(karta()?.klar).toBe(true), { timeout: 8000 });
  await waitFor(() => expect(marken().length).toBeGreaterThan(0));
  return { ...r, om: (/** @type {any} */ nya) => act(async () => r.rerender(<OpsKarta data={KARTA} fyll {...props} {...nya} />)) };
}

beforeEach(() => startaKartmock());
afterEach(cleanup);

describe("en beskrivning ur Kartor och en GeoJSON-fil har samma ritare", () => {
  it("beskrivningen ritas med märken, statusar, titel och slagens namn, också som text", async () => {
    await rita({ data: JSON.stringify(KARTA) });
    expect(marken().sort()).toEqual(["pier", "resort", "villa", "yoga"]);
    const nal = (/** @type {string} */ id) => el(`[data-karta-marke="${id}"] [data-karta-nal]`).getAttribute("data-karta-nal");
    expect([nal("yoga"), nal("resort"), nal("villa"), nal("pier")]).toEqual(["klar", "oppen", "stangd", "tyst"]);
    expect(nal("yoga") && el('[data-karta-marke="yoga"] svg')).toBeTruthy();
    expect(el('[data-karta-marke="resort"]').textContent).toBe("?");
    expect(el('[data-karta-marke="yoga"]').getAttribute("aria-label")).toBe("Island Yoga, Boende, Klart");
    expect(el("[data-karta-info-handtag]").textContent).toBe("Koh Yao");
  });

  it("en ort som står på en lapp skrivs inte en gång till av kartan, och bara så länge lappen syns", async () => {
    await rita();
    const namnen = () => karta().filter["ort-by"]?.[2]?.[1]?.[2]?.[1] ?? null;
    await waitFor(() => expect(namnen()).toContain("manoh pier"));
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: /^Klart/ })); });
    await waitFor(() => expect(namnen()).toEqual(["island yoga"]));
  });

  it("⛔ en ändrad karta ritas också medan kartrutor hämtas", async () => {
    const { om } = await rita();
    karta().klar = false;
    await om({ data: { ...KARTA, platser: [...KARTA.platser, { id: "bat", namn: "Båten", slag: "hamn", lon: 18.5, lat: 57.5 }] } });
    expect(marken()).toContain("bat");
    expect(JSON.stringify(karta().data.objekt)).toContain("Båten");
  });

  it("agentens GeoJSON får samma märken och statusar", async () => {
    await rita({ data: { type: "FeatureCollection", features: [{ type: "Feature", properties: { namn: "Boka", status: "oppen" }, geometry: { type: "Point", coordinates: [18, 57] } }] } });
    expect(el("[data-karta-marke]").getAttribute("data-karta-status")).toBe("oppen");
    expect(el("[data-karta-lapp]").textContent).toBe("Boka");
  });

  it("⛔ en beskrivning som inte håller ritas aldrig, inte ens till en del", async () => {
    render(<OpsKarta data={{ ...KARTA, platser: [...KARTA.platser, { id: "x", namn: "X", slag: "boende", lon: 900, lat: 1 }] }} fyll />);
    expect((await screen.findByRole("alert")).textContent).toBe("Kartfilen går inte att läsa.");
    expect(/** @type {any} */ (globalThis).__kartor.length).toBe(0);
  });

  it("terrängen är förval, och hämtningarna går genom utanUppgifter", async () => {
    await rita();
    expect(karta().kallor.terrang.url).toContain("mapterhorn");
    expect(karta().opts.transformRequest("https://x.se/a")).toMatchObject({ credentials: "omit" });
  });
});

describe("filter, lista och sök", () => {
  it("en status och ett slag filtrerar märkena och listan, och en bricka till visar båda", async () => {
    await rita();
    const status = within(el('[data-karta-brickor="status"]'));
    expect(status.getAllByRole("button").map((b) => b.textContent)).toEqual(["Klart 1", "?Öppet 1", "Stängt 1"]);
    await tryck(status.getAllByRole("button")[1]);
    expect(marken()).toEqual(["resort"]);
    expect(rader()).toEqual(["resort"]);
    await tryck(status.getAllByRole("button")[0]);
    expect(marken().sort()).toEqual(["resort", "yoga"]);
    const slag = within(el('[data-karta-brickor="slag"]'));
    await tryck(slag.getByRole("button", { name: /Hamnar/ }));
    expect(marken()).toEqual([]);
    // ⛔ En tom karta säger varför, och har en väg tillbaka.
    expect(el("[data-karta-allt-dolt]").textContent).toContain("Filtret döljer alla platser.");
    await tryck(screen.getByRole("button", { name: "Visa alla" }));
    expect(marken().length).toBe(4);
  });

  it("sökningen hittar utan accenter, på slag också, och en träff öppnar kortet och åker dit", async () => {
    await rita();
    const falt = screen.getByRole("searchbox", { name: "Sök på kartan" });
    fireEvent.change(falt, { target: { value: "koyao" } });
    await waitFor(() => expect(rader()).toEqual(["resort"]));
    fireEvent.change(falt, { target: { value: "hamn" } });
    await waitFor(() => expect(rader()).toEqual(["pier"]));
    fireEvent.change(falt, { target: { value: "zzz" } });
    await waitFor(() => expect(rader()).toEqual([]));
    expect(screen.getByText('Inga platser för "zzz".')).toBeTruthy();
    fireEvent.change(falt, { target: { value: "" } });
    await waitFor(() => expect(rader().length).toBe(4));
    await tryck('[data-karta-rad="yoga"]');
    expect(el("[data-karta-kort]")).toBeTruthy();
    expect(karta().flyttar.at(-1)).toMatchObject({ center: [18, 57], zoom: 13 });
  });

  it("frågan till assistenten finns bara när appen kan svara", async () => {
    const { om } = await rita();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Var bor vi?" } });
    expect(el("[data-karta-fraga]")).toBeNull();
    const onFraga = vi.fn();
    const onDela = vi.fn();
    await om({ onFraga, onDela });
    await tryck("[data-karta-fraga]");
    expect(onFraga).toHaveBeenCalledWith("Var bor vi?");
    await tryck(screen.getByRole("button", { name: "Dela" }));
    expect(onDela).toHaveBeenCalledTimes(1);
  });
});

describe("kortet", () => {
  it("visar slag, status, text, länk, källa och dag", async () => {
    await rita();
    await tryck('[data-karta-marke="yoga"]');
    const kort = el("[data-karta-kort]");
    expect(kort.textContent).toContain("Boende, Klart");
    expect(kort.textContent).toContain("Bokat i januari.");
    const lank = el('[data-karta-lank="egen"]');
    expect([lank.getAttribute("href"), lank.getAttribute("target"), lank.getAttribute("rel")]).toEqual(["https://example.com/yoga", "_blank", "noopener noreferrer"]);
    expect(el("[data-karta-kalla]").textContent).toBe("Källa: Bokningen, hämtad 27 december 2026");
    await tryck('[data-karta-marke="pier"]');
    expect(el("[data-karta-kalla]").textContent).toBe("Källan är inte angiven.");
  });

  it("⛔ en länk ur en fil som inte är https, eller som bär uppgifter, ritas aldrig som länk", async () => {
    for (const lank of ["javascript:alert(1)", "http://example.com", "https://anna:hemligt@example.com", "data:text/html,x"]) {
      startaKartmock();
      await rita({ data: { type: "FeatureCollection", features: [{ type: "Feature", id: "a", properties: { namn: "A", beskrivning: "b", lank }, geometry: { type: "Point", coordinates: [18, 57] } }] } });
      await tryck("[data-karta-marke]");
      expect(el("[data-karta-kort]")).toBeTruthy();
      expect(el('[data-karta-lank="egen"]'), lank).toBeNull();
      cleanup();
    }
  });

  it("mätvärdena står på lappen, i listan och i kortet, och följer med när appen skickar nya", async () => {
    const varden = (/** @type {string} */ v, /** @type {any} */ mer = {}) => [{ id: "yoga", varde: v, rader: [{ namn: "Temperatur", text: v }], nar: "Mätt kl. 10.42", ...mer }, { id: "resort", varde: 4 }];
    const { om } = await rita({ varden: varden("4,2 °C") });
    const lapp = () => el('[data-karta-marke="yoga"]').parentElement?.querySelector("[data-karta-lapp]")?.textContent;
    expect(lapp()).toBe("Island Yoga4,2 °C");
    expect(el('[data-karta-rad="yoga"]').textContent).toContain("4,2 °C");
    await tryck('[data-karta-marke="yoga"]');
    expect(el("[data-karta-varden]").textContent).toBe("Temperatur4,2 °CMätt kl. 10.42");
    await om({ varden: varden("4,3 °C", { tyst: "2 tim" }) });
    expect(el("[data-karta-varden]").textContent).toContain("4,3 °C");
    expect(lapp()).toBe("Island Yoga4,3 °C 2 tim");
    // Ett trasigt värde stoppar inte kartan.
    expect(el('[data-karta-marke="resort"]')).toBeTruthy();
  });
});

describe("att ändra kartan (`andra`, `onPlats`)", () => {
  it("knapparna finns bara när man får ändra, och beskeden har samma form som i Kartor", async () => {
    const onPlats = vi.fn();
    const { om } = await rita({ onPlats });
    await tryck('[data-karta-marke="yoga"]');
    expect(screen.queryByRole("button", { name: "Ändra platsen" })).toBeNull();
    await om({ andra: true });
    await tryck(screen.getByRole("button", { name: "Ändra platsen" }));
    await tryck(screen.getByRole("button", { name: "Ta bort platsen" }));
    expect(onPlats.mock.calls).toEqual([[{ slag: "andraplats", id: "yoga" }], [{ slag: "tabortplats", id: "yoga" }]]);
  });

  it("håll in eller högerklicka ger en nål att lägga till, och nålen byts mot platsen när den kommit", async () => {
    const onPlats = vi.fn();
    const { om } = await rita({ andra: true, onPlats });
    await act(async () => karta().sand("contextmenu", { point: { x: 1, y: 1 }, lngLat: { lng: 18.5, lat: 57.51234567 } }));
    expect(el("[data-karta-info-handtag]").textContent).toBe("Markerad plats");
    await tryck(screen.getByRole("button", { name: "Lägg till som plats" }));
    expect(onPlats).toHaveBeenCalledWith({ slag: "nyplats", lon: 18.5, lat: 57.512346, namn: "", platsslag: "plats", osm: false });
    const passningar = karta().passningar.length;
    await om({ data: { ...KARTA, platser: [...KARTA.platser, { id: "ny", namn: "Ny", slag: "plats", lon: 18.5, lat: 57.51234567 }] } });
    expect(marken().sort()).toEqual(["ny", "pier", "resort", "villa", "yoga"]);
    // ⛔ Den som lagt till en plats tappar inte bort sig: samma karta passas inte om.
    expect(karta().passningar.length).toBe(passningar);
  });

  it("ett finger som hålls stilla en halv sekund markerar, ett som flyttar sig gör det inte", async () => {
    await rita({ andra: true, onPlats: vi.fn() });
    vi.useFakeTimers();
    try {
      const e = { point: { x: 50, y: 50 }, points: [1], lngLat: { lng: 18.5, lat: 57.5 } };
      await act(async () => {
        karta().sand("touchstart", e);
        karta().sand("touchmove", { ...e, point: { x: 90, y: 50 } });
        vi.advanceTimersByTime(900);
      });
      expect(marken().length).toBe(4);
      await act(async () => {
        karta().sand("touchstart", e);
        vi.advanceTimersByTime(900);
      });
      expect(marken().length).toBe(5);
    } finally {
      vi.useRealTimers();
    }
  });

  it("ett tryck på kartans eget ortnamn ger orten att lägga till, och utan `andra` händer ingenting", async () => {
    const onPlats = vi.fn();
    const { om } = await rita({ onPlats });
    karta().traff = [{ layer: { id: "ort-by" }, properties: { name: "Burgsvik", class: "village" }, geometry: { type: "Point", coordinates: [18.27, 57.03] } }];
    const klick = { point: { x: 5, y: 5 }, lngLat: { lng: 1, lat: 1 } };
    await act(async () => karta().sand("click", klick));
    expect(el("[data-karta-kort]")).toBeNull();
    await om({ andra: true });
    await act(async () => karta().sand("click", klick));
    await tryck(screen.getByRole("button", { name: "Lägg till som plats" }));
    expect(onPlats).toHaveBeenCalledWith({ slag: "nyplats", lon: 18.27, lat: 57.03, namn: "Burgsvik", platsslag: "by", osm: true });
  });
});

describe("⛔ panelerna går att dölja, och bara kartan, knapparna och krediten syns", () => {
  it("dator: Dölj i panelen, Visa i knappkolumnen, och ett drag åt vänster", async () => {
    const onPanel = vi.fn();
    await rita({ onPanel });
    expect(lage()).toBe("uppe");
    await tryck("[data-karta-info-dolj] button");
    expect(el("[data-karta-info]")).toBeNull();
    expect(el("[data-karta-info-flik]")).toBeNull();
    expect(el("[data-karta-paneler-dolda]")).toBeTruthy();
    await tryck(screen.getByRole("button", { name: "Visa panelerna" }));
    expect(lage()).toBe("uppe");
    await dra(el("[data-karta-info-handtag]"), { clientX: 300, clientY: 20 }, { clientX: 120, clientY: 20 });
    expect(el("[data-karta-info]")).toBeNull();
    expect(onPanel.mock.calls).toEqual([[true], [false], [true]]);
  });

  it("telefon: ett steg per drag, ända ned till dold och upp till hel, och samma sak med tryck", async () => {
    startaKartmock({ dator: false });
    await rita();
    expect(lage()).toBe("nere");
    const upp = [{ clientY: 700 }, { clientY: 500 }];
    const ned = [{ clientY: 500 }, { clientY: 700 }];
    await dra(el("[data-karta-info-handtag]"), upp[0], upp[1]);
    expect(lage()).toBe("uppe");
    await dra(el("[data-karta-info-handtag]"), upp[0], upp[1]);
    expect(lage()).toBe("hel");
    for (const vantat of ["uppe", "nere", null]) {
      await dra(el("[data-karta-info-handtag]"), ned[0], ned[1]);
      expect(lage()).toBe(vantat);
    }
    // Fliken finns kvar att dra i.
    await dra(el("[data-karta-info-flik]"), upp[0], upp[1]);
    expect(lage()).toBe("nere");
    await tryck(screen.getByRole("button", { name: "Dölj panelerna" }));
    expect(lage()).toBeNull();
    // Ett tryck börjar med att fingret sätts ned, och räknas direkt efter ett drag.
    await act(async () => {
      fireEvent.pointerDown(el("[data-karta-info-flik]"), upp[0]);
      fireEvent.pointerUp(el("[data-karta-info-flik]"), upp[0]);
    });
    await tryck("[data-karta-info-flik]");
    expect(lage()).toBe("nere");
  });

  it("ett dolt läge stänger kortet och arket, och Lager tar fram panelerna igen", async () => {
    startaKartmock({ dator: false });
    await rita();
    await tryck('[data-karta-marke="yoga"]');
    await tryck("[data-karta-dolj-paneler]");
    expect(el("[data-karta-kort]")).toBeNull();
    await tryck("[data-karta-info-flik]");
    expect(el("[data-karta-info-handtag]").textContent).toBe("Koh Yao");
    await tryck("[data-karta-dolj-paneler]");
    await tryck(screen.getByRole("button", { name: "Lager" }));
    expect(lage()).toBe("nere");
    expect(el("[data-karta-ark]")).toBeTruthy();
  });

  it("krysset i kortet lämnar panelen som den stod, och översikten visar listan", async () => {
    startaKartmock({ dator: false });
    await rita();
    await tryck('[data-karta-marke="yoga"]');
    expect(lage()).toBe("uppe");
    await tryck("[data-karta-kort-stang] button");
    expect(lage()).toBe("nere");
    await tryck('[data-karta-marke="yoga"]');
    await tryck("[data-karta-info-oversikt] button");
    expect(lage()).toBe("uppe");
    expect(rader().length).toBe(4);
  });

  it("⛔ tidsradens plats är densamma med och utan paneler, och finns inte i den lilla rutan", async () => {
    await rita({ tidsrad: <p>Klockan</p> });
    const plats = () => el("[data-karta-tidsrad]").getAttribute("style");
    const fore = plats();
    expect(fore).toContain("23.5rem");
    await tryck("[data-karta-info-dolj] button");
    expect(plats()).toBe(fore);
    cleanup();
    startaKartmock();
    await rita({ fyll: false, tidsrad: <p>Klockan</p> });
    expect(el("[data-karta-tidsrad]")).toBeNull();
  });
});

describe("Hela kartan", () => {
  it("panelen som fälls ut eller göms passar in kartan igen, tills man flyttat den själv", async () => {
    startaKartmock({ dator: false });
    await rita();
    const antal = () => karta().passningar.length;
    const forst = antal();
    // MapLibre säger att stilen inte är färdig så länge en enda ruta hämtas. Panelen fälls ofta ut just då.
    karta().klar = false;
    await tryck("[data-karta-info-handtag]");
    expect(antal()).toBe(forst + 1);
    await tryck("[data-karta-dolj-paneler]");
    expect(antal()).toBe(forst + 2);
    await act(async () => karta().sand("dragstart", { originalEvent: {} }));
    await tryck("[data-karta-info-flik]");
    expect(antal()).toBe(forst + 2);
  });

  it("visar alla platser, eller kartans egen översikt, också efter att man flyttat kartan", async () => {
    const { unmount } = await rita();
    const forst = karta().passningar.length;
    await tryck(screen.getByRole("button", { name: "Hela kartan" }));
    expect(karta().passningar.length).toBe(forst + 1);
    expect(karta().passningar.at(-1).ruta).toEqual([[18, 57], [19, 58]]);
    unmount();
    startaKartmock();
    await rita({ data: { ...KARTA, start: { center: [18.1, 57.1], zoom: 11 }, oversikt: { center: [18.6, 57.6], zoom: 7 } } });
    expect(karta().passningar.at(-1)).toMatchObject({ center: [18.1, 57.1], zoom: 11 });
    await tryck(screen.getByRole("button", { name: "Hela kartan" }));
    expect(karta().flyttar.at(-1)).toMatchObject({ center: [18.6, 57.6], zoom: 7 });
  });
});

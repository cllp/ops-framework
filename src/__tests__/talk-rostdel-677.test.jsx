import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

/*
 * TALK:s röstdel hämtas först vid trycket (cllp/ops-framework#677). Ramverket 0.281.0 gjorde lifehub.apps startbunt 856 byte större (gzip),
 * eftersom skalet importerar `useTalk` och den filen bar ytan och allt i `talkrost.js` statiskt. Nu hämtas de med `import()` (`laddaRostdelen`).
 *
 * ⛔ SIDAN SOM DEN ÄR INNAN NÅGON TRYCKT. `setup.js` hämtar röstdelen före varje provfil, så att ytans prov kan trycka och läsa i samma varv.
 * Här börjar modulerna om (`vi.resetModules`), och röstdelen ersätts med en som provet styr (`vi.doMock`): den räknar hur många gånger den
 * hämtats, kan vänta tills provet släpper den, och kan falla. Det som mäts är vad skalet gör och visar, aldrig att en funktion finns (regel 4).
 *
 * Det som byggs mäts av `check:delbarhet`: en startfil som importerar `OpsAppShell` bär inte `OpsInspelning`, `OpsTalkYta` eller slutorden.
 */

function falskInspelare() {
  return {
    starta: vi.fn(() => Promise.resolve()),
    stoppa: vi.fn(() => Promise.resolve({ blob: new Blob(["ljud"], { type: "audio/webm" }), mimeType: "audio/webm", sekunder: 2 })),
    kasta: vi.fn(),
    niva: () => 0.5,
  };
}

const fasta = { idag: { href: "/" }, kalender: { href: "/kalender" }, hub: { href: "/hub" } };
const flush = () => act(async () => {});
const huvudMikrofon = () => /** @type {HTMLElement} */ (document.querySelector("[data-talk-huvud]"));
const ytan = () => screen.queryByRole("dialog", { name: "TALK" });
const vantan = () => document.querySelector('[data-talk-rostdel="laddar"]');
const felet = () => document.querySelector('[data-talk-rostdel="fel"]');

/**
 * Röstdelen som provet styr. `hamtningar` räknar hur många gånger appens bundler hade hämtat biten.
 * @param {{ vanta?: boolean, falla?: boolean }} [val]
 */
function styrdRostdel({ vanta = false, falla = false } = {}) {
  const styr = { hamtningar: 0, falla, /** @type {() => void} */ slapp: () => {} };
  /** @type {Promise<void>} */
  const slappt = vanta ? new Promise((losa) => { styr.slapp = () => losa(undefined); }) : Promise.resolve();
  vi.doMock("../components/OpsTalkRostdel.jsx", async () => {
    styr.hamtningar += 1;
    await slappt;
    if (styr.falla) throw new TypeError("Failed to fetch dynamically imported module: /assets/OpsTalkRostdel-gammal.js");
    return vi.importActual("../components/OpsTalkRostdel.jsx");
  });
  return styr;
}

/** Skalet med TALK, ur modulerna som de är efter `vi.resetModules`. */
async function skal() {
  const { OpsAppShell } = await import("../components/OpsAppShell.jsx");
  const insp = falskInspelare();
  render(
    <OpsAppShell brand="Ops" fasta={fasta} moduler={[]} activeHref="/" talk={{ onTalk: vi.fn(async () => {}), inspelare: insp }}>
      <p>innehåll</p>
    </OpsAppShell>,
  );
  await flush();
  return insp;
}

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  cleanup();
  vi.doUnmock("../components/OpsTalkRostdel.jsx");
  vi.restoreAllMocks();
});

describe("TALK:s röstdel hämtas vid trycket (cllp/ops-framework#677)", () => {
  it("⛔ före trycket hämtas ingenting: skalet med mikrofonen ritas utan röstdelen, och ingen yta står", async () => {
    const styr = styrdRostdel();
    await skal();
    expect(huvudMikrofon()).toBeTruthy();
    expect(huvudMikrofon().getAttribute("aria-busy")).toBeNull();
    expect(styr.hamtningar).toBe(0);
    expect(document.querySelector("[data-ops-talk]")).toBeNull();
  });

  it("⛔ trycket hämtar röstdelen en gång, mikrofonen öppnas utan att vänta, och knappen och ytan väntar tills den kommit", async () => {
    const styr = styrdRostdel({ vanta: true });
    const insp = await skal();
    fireEvent.click(huvudMikrofon());
    await flush();
    expect(styr.hamtningar).toBe(1);
    // Inspelningen väntar inte på röstdelen: WebKit släpper mikrofonen bara i gesten.
    expect(insp.starta).toHaveBeenCalledTimes(1);
    // Knappen: snurran, aria-busy och verbet.
    expect(huvudMikrofon().getAttribute("aria-busy")).toBe("true");
    expect(huvudMikrofon().getAttribute("aria-label")).toBe("TALK, startar");
    expect(huvudMikrofon().querySelector('svg[aria-hidden="true"].animate-spin')).toBeTruthy();
    // Där ytan ska stå: väntan som rör sig, med samma ord.
    const v = vantan();
    expect(v).toBeTruthy();
    expect(/** @type {Element} */ (v).querySelector('[role="status"]')?.textContent).toContain("TALK, startar");
    expect(ytan()).toBeNull();
    await act(async () => {
      styr.slapp();
    });
    // Hämtningen av den riktiga modulen tar några varv i händelseslingan: vänta på ytan, inte på ett antal varv.
    await waitFor(() => expect(ytan()).toBeTruthy());
    expect(screen.getByRole("button", { name: /Klar|spara/i })).toBeTruthy();
    expect(vantan()).toBeNull();
    expect(huvudMikrofon().getAttribute("aria-busy")).toBeNull();
    expect(huvudMikrofon().getAttribute("aria-label")).toBe("TALK, lyssnar");
    expect(styr.hamtningar).toBe(1);
  });

  it("⛔ en hämtning som faller visas och rapporteras, Försök igen hämtar på nytt, och Avbryt avslutar inspelningen", async () => {
    const styr = styrdRostdel({ falla: true });
    const { registreraFelmottagare } = await import("../lib/felrapport.js");
    const fanga = vi.fn();
    const av = registreraFelmottagare({ fanga, satt: () => {} });
    const konsol = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const insp = await skal();
      fireEvent.click(huvudMikrofon());
      await waitFor(() => expect(felet()).toBeTruthy());
      const f = felet();
      expect(/** @type {Element} */ (f).querySelector('[role="alert"]')?.textContent).toBe("TALK gick inte att läsa in. Kontrollera nätet och försök igen.");
      expect(vantan()).toBeNull();
      expect(ytan()).toBeNull();
      // Knappen väntar inte längre: felet står där ytan skulle ha stått.
      expect(huvudMikrofon().getAttribute("aria-busy")).toBeNull();
      expect(fanga).toHaveBeenCalled();
      expect(fanga.mock.calls.some(([, s]) => s?.steg === "rostdel")).toBe(true);
      // Försök igen: en ny hämtning, den här gången hel, och ytan kommer.
      styr.falla = false;
      fireEvent.click(screen.getByRole("button", { name: "Försök igen" }));
      // Felet går till väntan i samma tryck, och ytan kommer när hämtningen är klar.
      expect(felet()).toBeNull();
      expect(vantan()).toBeTruthy();
      await waitFor(() => expect(ytan()).toBeTruthy());
      expect(styr.hamtningar).toBe(2);
      expect(insp.kasta).not.toHaveBeenCalled();
    } finally {
      av();
      konsol.mockRestore();
    }
  });

  it("⛔ Avbryt på felet kastar inspelningen och stänger: en mikrofon som spelar in utan yta får aldrig bli kvar", async () => {
    styrdRostdel({ falla: true });
    const konsol = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const insp = await skal();
      fireEvent.click(huvudMikrofon());
      await waitFor(() => expect(felet()).toBeTruthy());
      fireEvent.click(screen.getByRole("button", { name: "Avbryt" }));
      await flush();
      expect(insp.kasta).toHaveBeenCalled();
      expect(document.querySelector("[data-ops-talk]")).toBeNull();
    } finally {
      konsol.mockRestore();
    }
  });
});

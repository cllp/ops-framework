import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { barTystnad, webblasarensInspelare } from "../lib/talk.js";

/*
 * Klar före nivåmätarens första mätning (cllp/ops-framework#701, hittat i cllp/lifehub.app#1168).
 *
 * Mätaren kopplas in när `getUserMedia` svarat, och den första mätningen kommer 100 ms senare. `toppNiva` började på 0, så Klar
 * under den tiden gav `barTystnad(0)`, och fältet sade "Inget tal hördes" om en inspelning som aldrig hade mätts.
 *
 * ⛔ Provet håller isär två saker: inget mätt (`null`, aldrig tystnad) och mätt tystnad (0, tystnad). Den andra kontrollen ser till
 * att rättelsen inte bara stängt av tystnadsvakten.
 */

/** En ström med ett levande ljudspår. */
function strom() {
  const t = { kind: "audio", readyState: "live", muted: false, enabled: true, stop() {}, addEventListener() {}, removeEventListener() {} };
  return /** @type {any} */ ({ getTracks: () => [t], getAudioTracks: () => [t] });
}

/**
 * En ljudkontext vars analysator lämnar `nivaByte` som varje sampel. 128 är nolläget, alltså tystnad, och 128 + 64 är full nivå.
 * @param {() => number} nivaByte
 */
function ljudkontext(nivaByte) {
  return class AC {
    constructor() {
      this.state = "running";
    }
    createMediaStreamSource() {
      return { connect() {} };
    }
    createAnalyser() {
      return {
        fftSize: 0,
        frequencyBinCount: 8,
        /** @param {Uint8Array} data */
        getByteTimeDomainData(data) {
          data.fill(nivaByte());
        },
      };
    }
    close() {
      this.state = "closed";
      return Promise.resolve();
    }
  };
}

class MR {
  constructor() {
    this.state = "inactive";
    this.mimeType = "audio/webm";
    /** @type {any} */ this.ondataavailable = null;
    /** @type {any} */ this.onstop = null;
  }
  start() {
    this.state = "recording";
  }
  stop() {
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob(["ljud"]) });
    queueMicrotask(() => this.onstop?.());
  }
}
/** @type {any} */ (MR).isTypeSupported = () => true;

/** @param {() => number} nivaByte */
function inspelare(nivaByte) {
  return webblasarensInspelare({
    mediaDevices: /** @type {any} */ ({ getUserMedia: async () => strom() }),
    MediaRecorder: /** @type {any} */ (MR),
    AudioContext: /** @type {any} */ (ljudkontext(nivaByte)),
    userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  });
}

describe("Klar före nivåmätarens första mätning (#701)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("⛔ Klar innan mätaren mätt ger toppNiva null, och det är inte tystnad", async () => {
    const insp = inspelare(() => 128);
    await insp.starta();
    await vi.advanceTimersByTimeAsync(50);
    const ut = await insp.stoppa();
    // Röd före rättelsen: toppNiva var 0, och barTystnad(0) är sann. Fältet sade "Inget tal hördes" utan att något mätts.
    expect(ut.diagnos?.toppNiva).toBeNull();
    expect(barTystnad(ut.diagnos?.toppNiva)).toBe(false);
  });

  it("mätt tystnad är fortfarande tystnad", async () => {
    const insp = inspelare(() => 128);
    await insp.starta();
    await vi.advanceTimersByTimeAsync(350);
    const ut = await insp.stoppa();
    expect(ut.diagnos?.toppNiva).toBe(0);
    expect(barTystnad(ut.diagnos?.toppNiva)).toBe(true);
  });

  it("mätt tal är inte tystnad, och toppen är den högsta mätningen", async () => {
    let byte = 128 + 16;
    const insp = inspelare(() => byte);
    await insp.starta();
    await vi.advanceTimersByTimeAsync(150);
    byte = 128 + 48;
    await vi.advanceTimersByTimeAsync(100);
    byte = 128;
    await vi.advanceTimersByTimeAsync(100);
    const ut = await insp.stoppa();
    expect(ut.diagnos?.toppNiva).toBe(48 / 64);
    expect(barTystnad(ut.diagnos?.toppNiva)).toBe(false);
  });
});

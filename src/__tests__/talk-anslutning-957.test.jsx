import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { Skrivfalt, texterPa } from "../components/OpsMeddelanden.jsx";
import { ORD_TALK, TALK_ANSLUTNING_TAPPAD, kanSpelaInIgen, talkOrd, talkTextPa } from "../lib/talk.js";

/*
 * Igenkänningens anslutning syns i TALK (0.307.0, cllp/lifehub.app#957).
 *
 * ⛔ HÄNDELSEN: TALK med Soniox ansluter igen när nätet blinkar (`auto_reconnect` i appens `sonioxRost.js`, PR 991), men personen såg ingenting.
 * GPT 2026-12-06: "reconnecting loggas men når ingen synlig Ansluter igen-text. Igenkänningens nuvarande kontrakt har ingen anslutningsstatus
 * till TALK." Nu har `Igenkanning.starta` en valfri `onAnslutning`: "Ansluter igen…" medan igenkänningen försöker, raden går när strömmen är
 * tillbaka, och ger den upp säger TALK att det man sa inte kom fram, med "Spela in igen". Aldrig ett tyst stopp.
 *
 * ⛔ PROVEN GÅR GENOM SKALET (`OpsAppShell talk={...}`), med appens igenkänning som ett objekt, som Soniox i appen. Det som provas är ramverkets
 * väg från `onAnslutning` till ytan, inte Sonioxs nät. WebKit simuleras med user agent-strängen, som i `talk-webkit.test.jsx`.
 */

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

const fasta = { idag: { href: "/" }, kalender: { href: "/kalender" }, hub: { href: "/hub" } };
const flush = () =>
  act(async () => {
    for (let i = 0; i < 12; i += 1) await Promise.resolve();
  });
const falt = () => /** @type {HTMLElement | null} */ (screen.queryByRole("dialog", { name: "TALK" }));
const huvudMikrofon = () => /** @type {HTMLElement} */ (document.querySelector("[data-talk-huvud]"));
const anslutningsrad = () => document.querySelector("[data-talk-anslutning]");
const textfel = () => document.querySelector("[data-talk-textfel]");

function falskInspelare() {
  return {
    starta: vi.fn(() => Promise.resolve()),
    stoppa: vi.fn(() => Promise.resolve({ blob: new Blob(["ljud"], { type: "audio/webm" }), mimeType: "audio/webm", sekunder: 2 })),
    kasta: vi.fn(),
    niva: () => 0.5,
  };
}

/** Appens igenkänning över nätet, som Soniox. */
function natIgenkanning() {
  return { starta: vi.fn(), stoppa: vi.fn(async () => ""), kasta: vi.fn() };
}

/** @param {any} igenkanning @param {Record<string, unknown>} [extra] */
function Skal(igenkanning, extra = {}) {
  const t = { onTalk: vi.fn(async () => {}), inspelare: falskInspelare(), igenkanning, ...extra };
  render(
    <OpsAppShell brand="Ops" fasta={fasta} moduler={[]} activeHref="/" talk={t}>
      <p>innehåll</p>
    </OpsAppShell>,
  );
  return t;
}

/** Valen igenkänningen fick i omgång `n` (0-baserat). @param {ReturnType<typeof natIgenkanning>} igk @param {number} [n] */
const valen = (igk, n = 0) => /** @type {any} */ (igk.starta.mock.calls[n])[0];

/** @param {import("vitest").MockInstance} konsol @param {string} steg */
const rapporter = (konsol, steg) => konsol.mock.calls.filter((c) => c[2] && typeof c[2] === "object" && c[2].steg === steg).map((c) => c[2]);

describe("igenkänningen ansluter igen: en kort rad medan den försöker", () => {
  /** @type {import("vitest").MockInstance} */
  let konsol;
  beforeEach(() => {
    vi.useFakeTimers();
    konsol = vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    konsol.mockRestore();
    cleanup();
  });

  it("⛔ ansluter-igen ger \"Ansluter igen…\" i statusraden, texten står kvar, och ansluten tar bort raden", async () => {
    const igk = natIgenkanning();
    Skal(igk);
    fireEvent.click(huvudMikrofon());
    await flush();
    expect(falt()?.getAttribute("data-lage")).toBe("lyssnar");
    expect(typeof valen(igk).onAnslutning).toBe("function");
    act(() => valen(igk).onText("Boka rep"));
    expect(anslutningsrad()).toBeNull();

    act(() => valen(igk).onAnslutning("ansluter-igen"));
    const rad = /** @type {HTMLElement} */ (anslutningsrad());
    expect(rad).not.toBeNull();
    expect(rad.textContent).toBe("Ansluter igen…");
    // I den statusregion som står kvar i ytan, så att raden läses upp.
    expect(rad.closest('[role="status"]')?.getAttribute("data-talk-status")).toBe("anslutning");
    expect(document.querySelector("[data-talk-text]")?.textContent).toBe("Boka rep");
    // Ingen felrad: att ansluta igen är väntan, inte ett fel.
    expect(textfel()).toBeNull();
    expect(within(/** @type {HTMLElement} */ (falt())).queryByRole("alert")).toBeNull();

    act(() => valen(igk).onAnslutning("ansluten"));
    expect(anslutningsrad()).toBeNull();
    expect(falt()?.getAttribute("data-lage")).toBe("lyssnar");
    act(() => valen(igk).onText("Boka rep på torsdag"));
    expect(document.querySelector("[data-talk-text]")?.textContent).toBe("Boka rep på torsdag");
  });

  it("raden står inte kvar när omgången slutar mitt i ett försök, och nästa omgång börjar utan den", async () => {
    const igk = natIgenkanning();
    Skal(igk);
    fireEvent.click(huvudMikrofon());
    await flush();
    act(() => valen(igk).onAnslutning("ansluter-igen"));
    expect(anslutningsrad()).not.toBeNull();
    fireEvent.click(within(/** @type {HTMLElement} */ (falt())).getByRole("button", { name: /^Avbryt/ }));
    await flush();
    expect(anslutningsrad()).toBeNull();
    // Ett sent besked från den kastade omgången ritar ingenting.
    act(() => valen(igk).onAnslutning("ansluter-igen"));
    expect(anslutningsrad()).toBeNull();
    fireEvent.click(huvudMikrofon());
    await flush();
    expect(falt()?.getAttribute("data-lage")).toBe("lyssnar");
    expect(anslutningsrad()).toBeNull();
  });

  it("ett okänt läge gör ingenting", async () => {
    const igk = natIgenkanning();
    Skal(igk);
    fireEvent.click(huvudMikrofon());
    await flush();
    act(() => valen(igk).onAnslutning("halvvags"));
    expect(anslutningsrad()).toBeNull();
    expect(textfel()).toBeNull();
    expect(falt()?.getAttribute("data-lage")).toBe("lyssnar");
  });

  it("med inspelare: tappad ger textraden som vid onFel, och ljudet spelas in ändå", async () => {
    const igk = natIgenkanning();
    const t = Skal(igk);
    fireEvent.click(huvudMikrofon());
    await flush();
    expect(t.inspelare.starta).toHaveBeenCalledTimes(1);
    act(() => valen(igk).onAnslutning("ansluter-igen"));
    act(() => valen(igk).onAnslutning("tappad"));
    expect(anslutningsrad()).toBeNull();
    expect(textfel()?.textContent).toBe(ORD_TALK.textFel.sv);
    expect(falt()?.getAttribute("data-lage")).toBe("lyssnar");
  });
});

describe("⛔ anslutningen gav upp utan inspelare (TALK med valen på WebKit): rösten tappades, och man kan trycka igen", () => {
  /** @type {import("vitest").MockInstance} */
  let ua;
  /** @type {import("vitest").MockInstance} */
  let konsol;
  beforeEach(() => {
    vi.useFakeTimers();
    ua = vi.spyOn(navigator, "userAgent", "get").mockReturnValue(IPHONE);
    konsol = vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    ua.mockRestore();
    konsol.mockRestore();
    cleanup();
  });

  it("⛔ tappad och sedan onFel: läget fel med raden om anslutningen, Spela in igen och inte Spela in i stället", async () => {
    const igk = natIgenkanning();
    const t = Skal(igk, { onAgent: vi.fn(async () => {}) });
    fireEvent.click(huvudMikrofon());
    await flush();
    expect(t.inspelare.starta).not.toHaveBeenCalled();
    act(() => valen(igk).onAnslutning("ansluter-igen"));
    expect(anslutningsrad()).not.toBeNull();
    act(() => valen(igk).onAnslutning("tappad"));
    // Igenkänningen anropar gärna också `onFel`: det andra felet i omgången ändrar ingenting.
    act(() => valen(igk).onFel("ConnectionError"));
    await flush();
    const yta = /** @type {HTMLElement} */ (falt());
    expect(yta.getAttribute("data-lage")).toBe("fel");
    expect(within(yta).getByRole("alert").textContent).toBe(TALK_ANSLUTNING_TAPPAD);
    expect(anslutningsrad()).toBeNull();
    expect(within(yta).queryByRole("button", { name: "Spela in i stället" })).toBeNull();
    // Rapporten från ramverket (appens igenkänning rapporterar inte själv): en, med anslutningen.
    const rapport = rapporter(konsol, "igenkanning");
    expect(rapport).toHaveLength(1);
    expect(rapport[0]).toMatchObject({ yta: "OpsTalk", kod: "anslutning-tappad", anslutning: "tappad", egenIgenkanning: true });

    // Spela in igen startar en ny omgång med igenkänningen.
    fireEvent.click(within(yta).getByRole("button", { name: "Spela in igen" }));
    await flush();
    expect(falt()?.getAttribute("data-lage")).toBe("lyssnar");
    expect(igk.starta).toHaveBeenCalledTimes(2);
    expect(anslutningsrad()).toBeNull();
  });

  it("ett vanligt fel utan tappad är som förut: Spela in i stället", async () => {
    const igk = natIgenkanning();
    Skal(igk, { onAgent: vi.fn(async () => {}) });
    fireEvent.click(huvudMikrofon());
    await flush();
    act(() => valen(igk).onFel("network"));
    await flush();
    const yta = /** @type {HTMLElement} */ (falt());
    expect(within(yta).getByRole("alert").textContent).toBe(ORD_TALK.felIgenkanning.sv);
    expect(within(yta).getByRole("button", { name: "Spela in i stället" })).toBeTruthy();
  });
});

describe("det sagda i chattens fält (talIFaltet): samma rad under fältet", () => {
  afterEach(() => cleanup());

  function Chatt() {
    const [text, setText] = useState("");
    return <Skrivfalt text={text} setText={setText} skickar={false} onSkicka={() => {}} texter={texterPa("sv", {})} platstext="Fråga agenten" talIFaltet />;
  }

  it("⛔ ansluter-igen ger raden under fältet och fältets statusregion säger det, ansluten tar bort den", async () => {
    const igk = natIgenkanning();
    const t = { onTalk: vi.fn(async () => {}), onAgent: vi.fn(async () => {}), inspelare: falskInspelare(), igenkanning: igk };
    render(
      <OpsAppShell brand="Ops" fasta={fasta} moduler={[]} activeHref="/" talk={t}>
        <Chatt />
      </OpsAppShell>,
    );
    fireEvent.click(/** @type {HTMLElement} */ (document.querySelector("[data-falt-talk]")));
    await flush();
    expect(document.querySelector("[data-diktering]")?.getAttribute("data-diktering")).toBe("lyssnar");
    expect(document.querySelector("[data-diktering-anslutning]")).toBeNull();

    act(() => valen(igk).onAnslutning("ansluter-igen"));
    expect(document.querySelector("[data-diktering-anslutning]")?.textContent).toBe("Ansluter igen…");
    expect(screen.getByRole("status").textContent).toBe("Ansluter igen…");

    act(() => valen(igk).onAnslutning("ansluten"));
    expect(document.querySelector("[data-diktering-anslutning]")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe(talkOrd("iFaltetLyssnar", "sv"));
  });
});

describe("orden på båda språken", () => {
  it("raden och felet finns på svenska och engelska, och felet ger Spela in igen", () => {
    expect(talkOrd("ansluterIgen", "sv")).toBe("Ansluter igen…");
    expect(talkOrd("ansluterIgen", "en")).toBe("Reconnecting…");
    expect(talkTextPa(TALK_ANSLUTNING_TAPPAD, "en")).toBe(ORD_TALK.felAnslutning.en);
    expect(kanSpelaInIgen(TALK_ANSLUTNING_TAPPAD)).toBe(true);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, renderHook } from "@testing-library/react";
import { useState } from "react";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { OpsField, OpsInput } from "../components/OpsField.jsx";
import { useTalk } from "../components/OpsTalk.jsx";
import { TalkfaltKontext } from "../components/useTalkfalt.js";
import { registreraFelmottagare } from "../lib/felrapport.js";
import { registreraTalkfalt } from "../lib/talkfalt.js";

/*
 * ⛔ ETT TRYCK PÅ FÄLTETS MIKROFON SOM INTE STARTAR NÅGON OMGÅNG RAPPORTERAS (cllp/lifehub.app#1218, fel 2). CP 2026-12-08 i iOS-appen:
 * mikrofonen i fältet Rubrik i påminnelsens dialog gjorde ingenting. I jsdom och i Chrome startar omgången och det sagda hamnar i fältet,
 * så felet går inte att återskapa här, och på telefonen kan vi inte mäta. Trycket som inte startar något var tyst: `tala(el)` svarade
 * `false` och knappen gjorde ingenting, utan ett spår. Nu går skälet till felrapporten, så att nästa försök på telefonen ger en mätning.
 *
 * Rapporten bär skälet, TALK:s läge, fältets etikett och id, aldrig fältets text (det kan vara vad som helst personen skrivit).
 */

const fasta = { idag: { href: "/" }, kalender: { href: "/kalender" }, hub: { href: "/hub" } };
const flush = () => act(async () => {});
const faltMik = () => /** @type {HTMLElement} */ (document.querySelector("[data-falt-talk]"));
const TEXT = "Lunch med Anna Svensson";

/** @type {ReturnType<typeof vi.fn>} */
let fanga;
/** @type {() => void} */
let avregistrera;
beforeEach(() => {
  fanga = vi.fn();
  avregistrera = registreraFelmottagare({ fanga, satt: vi.fn() });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  avregistrera();
  cleanup();
  vi.restoreAllMocks();
});

/** Rapporterna från fältets mikrofon: `[fel, sammanhang]`. */
const rapporter = () => fanga.mock.calls.filter((c) => c[1]?.yta === "useTalkfalt");

/** Rapporten får aldrig bära fältets text. @param {unknown[]} r */
function utanText(r) {
  expect(JSON.stringify(r[1])).not.toContain("Anna");
  expect(String(/** @type {any} */ (r[0])?.message ?? "")).not.toContain("Anna");
}

function Rubrik() {
  const [v, setV] = useState(TEXT);
  return (
    <OpsField label="Rubrik">
      <OpsInput value={v} onChange={setV} />
    </OpsField>
  );
}

function falskTalk() {
  const stoppa = vi.fn();
  stoppa.mockResolvedValue("Ring Anna");
  return {
    onTalk: vi.fn(async () => {}),
    onAgent: vi.fn(async () => {}),
    inspelare: { starta: vi.fn(() => Promise.resolve()), stoppa: vi.fn(() => Promise.resolve({ blob: new Blob(["l"]), mimeType: "audio/webm", sekunder: 1 })), kasta: vi.fn(), niva: () => 0.5 },
    igenkanning: { starta: vi.fn(), stoppa, kasta: vi.fn() },
  };
}

/** Fältet under en egen `TalkfaltKontext`, för de skäl skalet inte går att få i jsdom. @param {any} kontext */
function medKontext(kontext) {
  return render(
    <TalkfaltKontext.Provider value={{ upptagen: false, ...kontext }}>
      <Rubrik />
    </TalkfaltKontext.Provider>,
  );
}

describe("fältets mikrofon säger till när trycket inte startar någon omgång (#1218)", () => {
  it("ett lyckat tryck rapporterar ingenting", async () => {
    render(
      <OpsAppShell brand="Ops" fasta={fasta} moduler={[]} activeHref="/" talk={falskTalk()}>
        <Rubrik />
      </OpsAppShell>,
    );
    fireEvent.click(faltMik());
    await flush();
    expect(document.querySelector("[data-ops-talk-mal]")).not.toBeNull();
    expect(rapporter()).toEqual([]);
  });

  it("en omgång pågår redan: skälet upptagen, med TALK:s läge", async () => {
    render(
      <OpsAppShell brand="Ops" fasta={fasta} moduler={[]} activeHref="/" talk={falskTalk()}>
        <Rubrik />
      </OpsAppShell>,
    );
    fireEvent.click(faltMik());
    await flush();
    expect(rapporter()).toEqual([]);
    fireEvent.click(faltMik());
    await flush();
    expect(rapporter()).toHaveLength(1);
    const [fel, sammanhang] = rapporter()[0];
    expect(fel).toBeInstanceOf(Error);
    expect(sammanhang).toMatchObject({ yta: "useTalkfalt", steg: "mik", skal: "upptagen", lage: "lyssnar", upptagenIRitningen: true, falt: "Rubrik", slag: "input" });
    expect(typeof sammanhang.faltId).toBe("string");
    utanText(rapporter()[0]);
  });

  it("valen saknas: skälet valen-saknas, och diagnosen är TALK:s egen", () => {
    const { result } = renderHook(() => useTalk({ onTalk: vi.fn() }));
    const el = document.createElement("input");
    const ta = registreraTalkfalt(el, { slag: "input", namn: () => "Rubrik", las: () => ({ varde: "", onChange: () => {}, disabled: false, readOnly: false }) });
    expect(result.current.tillFalt(el)).toBe(false);
    expect(result.current.varforInteFalt(el)).toEqual({ skal: "valen-saknas", lage: "vila" });
    ta();
    medKontext({ tala: () => false, varforInte: () => result.current.varforInteFalt(el) });
    fireEvent.click(faltMik());
    expect(rapporter()).toHaveLength(1);
    expect(rapporter()[0][1]).toMatchObject({ skal: "valen-saknas", lage: "vila", falt: "Rubrik" });
    utanText(rapporter()[0]);
  });

  it("fältet är inte registrerat: skälet inte-registrerat, och diagnosen är TALK:s egen", () => {
    const { result } = renderHook(() => useTalk({ onTalk: vi.fn(), onAgent: vi.fn() }));
    const el = document.createElement("input");
    expect(result.current.tillFalt(el)).toBe(false);
    expect(result.current.varforInteFalt(el)).toEqual({ skal: "inte-registrerat", lage: "vila" });
    medKontext({ tala: () => false, varforInte: () => result.current.varforInteFalt(el) });
    fireEvent.click(faltMik());
    expect(rapporter()).toHaveLength(1);
    expect(rapporter()[0][1]).toMatchObject({ skal: "inte-registrerat", lage: "vila", falt: "Rubrik" });
    utanText(rapporter()[0]);
  });

  it("tillFalt sa nej utan ett känt skäl: skälet nej", () => {
    medKontext({ tala: () => false });
    fireEvent.click(faltMik());
    expect(rapporter()).toHaveLength(1);
    expect(rapporter()[0][1]).toMatchObject({ yta: "useTalkfalt", steg: "mik", skal: "nej", falt: "Rubrik" });
    expect(rapporter()[0][1]).not.toHaveProperty("lage");
    utanText(rapporter()[0]);
  });

  it("starten kastade: skälet kastade, med felet självt, och trycket kastar inte vidare", () => {
    const startfel = new Error("NotAllowedError");
    medKontext({
      tala: () => {
        throw startfel;
      },
    });
    expect(() => fireEvent.click(faltMik())).not.toThrow();
    expect(rapporter()).toHaveLength(1);
    expect(rapporter()[0][0]).toBe(startfel);
    expect(rapporter()[0][1]).toMatchObject({ skal: "kastade", falt: "Rubrik" });
    utanText(rapporter()[0]);
  });
});

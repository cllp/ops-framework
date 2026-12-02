/**
 * Deltagandet: "Vilka var med, och hur länge" (0.285.0, cllp/lifehub.app#1067 skiva 1).
 *
 * Modellen (`lib/deltagande.js`), källan (`createDeltagandekalla`), regelfragmentets text (`handelseregelfragment({ deltagande })`) och panelen
 * (`OpsDeltagande`, och platsen i `OpsHandelsePanel`). Reglernas beteende mäts i emulatorn: `rules/__tests__/deltagande.test.mjs`.
 */
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { OpsDeltagande } from "../components/OpsDeltagande.jsx";
import { OpsHandelsePanel } from "../components/OpsHandelsePanel.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createDeltagandekalla } from "../data/kalenderkalla.js";
import {
  byggDeltagande,
  byggUtfall,
  forvalDeltagande,
  harSlutat,
  langdText,
  minuterMellan,
  planeradTid,
  sammanstallDeltagande,
  utfallFel,
} from "../lib/deltagande.js";
import { handelseregelfragment } from "../lib/regler.js";

const SKAPARE = { uid: "uid-ledare", namn: "Lena", typ: "manniska", kalla: "prov" };
const NU = () => "2026-12-01T21:00:00.000Z";
const TRAFF = { datum: "2026-12-01", tid: "18:00", slutTid: "20:00" };

describe("modellen", () => {
  it("planerad tid ur Från och Till, och ingen utan båda", () => {
    expect(planeradTid(TRAFF)).toEqual({ start: "2026-12-01T18:00", slut: "2026-12-01T20:00" });
    expect(planeradTid({ ...TRAFF, slutDatum: "2026-12-02", tid: "22:00", slutTid: "01:00" })).toEqual({ start: "2026-12-01T22:00", slut: "2026-12-02T01:00" });
    expect(planeradTid({ datum: "2026-12-01", tid: "18:00" })).toBeNull();
    expect(planeradTid({ datum: "2026-12-01", heldag: true })).toBeNull();
    expect(planeradTid({})).toBeNull();
  });

  it("slutet och inte dagen: samma kväll efter Till, dagen efter för en heldag, aldrig utan datum", () => {
    expect(harSlutat(TRAFF, "2026-12-01T19:59")).toBe(false);
    expect(harSlutat(TRAFF, "2026-12-01T20:00")).toBe(true);
    expect(harSlutat({ datum: "2026-12-01", heldag: true }, "2026-12-01T23:59")).toBe(false);
    expect(harSlutat({ datum: "2026-12-01", heldag: true }, "2026-12-02T00:00")).toBe(true);
    expect(harSlutat({ datum: "2026-12-01", tid: "18:00" }, "2026-12-01T18:00")).toBe(true);
    expect(harSlutat({}, "2030-01-01T00:00")).toBe(false);
    expect(() => harSlutat(TRAFF, "igår")).toThrow(/YYYY-MM-DDTHH:MM/);
  });

  it("längden i minuter och som text", () => {
    expect(minuterMellan("2026-12-01T18:00", "2026-12-01T20:00")).toBe(120);
    expect(minuterMellan("2026-12-01T22:00", "2026-12-02T01:30")).toBe(210);
    expect(langdText(120)).toBe("2 tim");
    expect(langdText(90)).toBe("1 tim 30 min");
    expect(langdText(45)).toBe("45 min");
    expect(langdText(120, "en")).toBe("2 h");
  });

  it("utfallet: exakt fältlista, tidpunkter, slut efter start, ingen via från en klient", () => {
    const u = byggUtfall({ start: "2026-12-01T18:00", slut: "2026-12-01T20:00", skapare: SKAPARE, nu: NU });
    expect(Object.keys(u).sort()).toEqual(["satt", "sattAv", "slut", "start"]);
    expect(utfallFel(u)).toEqual([]);
    expect(utfallFel({ ...u, slut: u.start })).toEqual(["Slutet måste vara efter början"]);
    expect(utfallFel({ ...u, start: "2026-02-30T18:00" })).toContain("Början ska vara en tidpunkt, YYYY-MM-DDTHH:MM");
    expect(utfallFel({ ...u, genomford: true })).toContain("Utfallet bär fälten genomford, som inte hör dit");
    expect(utfallFel({ ...u, sattAv: { ...u.sattAv, via: { nyckelId: "k", namn: "n" } } })).toContain("En klient skriver aldrig via på utfallets stämpel");
    expect(utfallFel({ ...u, satt: "igår" })).toContain("När utfallet sattes ska vara en ISO-tid");
    expect(() => byggUtfall({ start: "2026-12-01T20:00", slut: "2026-12-01T18:00", skapare: SKAPARE })).toThrow(/Slutet måste vara efter början/);
    expect(() => byggDeltagande("ja")).toThrow(/sant eller falskt/);
  });

  it("förvalet: de som svarat Kommer, eller det som redan sparats, och en rad utan plats i listan följer med", () => {
    const personer = [{ id: "a" }, { id: "b" }, { id: "c" }];
    const svar = [{ id: "a", svar: "kommer" }, { id: "b", svar: "kanske" }, { id: "c", svar: "kommerInte" }];
    expect([...forvalDeltagande({ personer, svar })]).toEqual([["a", true], ["b", false], ["c", false]]);
    const rader = [{ id: "a", deltog: false }, { id: "x", deltog: true }];
    expect([...forvalDeltagande({ personer, svar, rader })]).toEqual([["a", false], ["b", false], ["c", false], ["x", true]]);
  });

  it("sammanställningen: genomförd är att utfallet finns, och tomt är ett svar", () => {
    const rader = [...Array(7).fill(true), false, false].map((d, i) => ({ id: `p${i}`, deltog: d }));
    expect(sammanstallDeltagande({ rader, utfall: { start: "2026-12-01T18:00", slut: "2026-12-01T20:00" } }).text).toBe("Genomförd, 7 av 9, 2 tim");
    expect(sammanstallDeltagande({ rader, utfall: { start: "2026-12-01T18:00", slut: "2026-12-01T20:00" }, sprak: "en" }).text).toBe("Done, 7 of 9, 2 h");
    const utan = sammanstallDeltagande({ rader, utfall: null });
    expect(utan.genomford).toBe(false);
    expect(utan.text).toBe("Ingen har fyllt i vilka som var med än");
  });
});

describe("källan", () => {
  it("spara skriver raderna och utfallet i en batch, och lista läser tillbaka", async () => {
    const kalla = createMemorySource({ handelser: [{ id: "h1", groupId: "g", ...TRAFF }] });
    const batch = vi.spyOn(kalla, "batch");
    const k = createDeltagandekalla({ kalla, deltagande: "deltagande" });
    const u = await k.spara("h1", { deltog: new Map([["uid-a", true], ["g_" + "a".repeat(40), false]]), start: "2026-12-01T18:00", slut: "2026-12-01T20:00", skapare: SKAPARE, nu: NU });
    expect(batch).toHaveBeenCalledTimes(1);
    expect(await k.lista("h1")).toEqual([{ id: "g_" + "a".repeat(40), deltog: false }, { id: "uid-a", deltog: true }]);
    expect((await kalla.read("handelser", "h1")).utfall).toEqual(u);
  });

  it("⛔ kastar utan namn, utan batch, med en tom lista och med ett fel id, och skriver då ingenting", async () => {
    const kalla = createMemorySource({ handelser: [{ id: "h1", groupId: "g", ...TRAFF }] });
    expect(() => createDeltagandekalla({ kalla })).toThrow(/deltagande krävs/);
    const k = createDeltagandekalla({ kalla, deltagande: "deltagande" });
    const arg = { start: "2026-12-01T18:00", slut: "2026-12-01T20:00", skapare: SKAPARE, nu: NU };
    await expect(k.spara("h1", { ...arg, deltog: {} })).rejects.toThrow(/tom/);
    await expect(k.spara("h1", { ...arg, deltog: { "a/b": true } })).rejects.toThrow(/inte ett uid/);
    await expect(k.spara("h1", { ...arg, slut: arg.start, deltog: { a: true } })).rejects.toThrow(/efter början/);
    const utanBatch = createDeltagandekalla({ kalla: { ...kalla, batch: undefined }, deltagande: "deltagande" });
    await expect(utanBatch.spara("h1", { ...arg, deltog: { a: true } })).rejects.toThrow(/ingen batch/);
    expect(await k.lista("h1")).toEqual([]);
    expect((await kalla.read("handelser", "h1")).utfall).toBeUndefined();
  });
});

describe("regelfragmentets text", () => {
  it("utan deltagande: inget block och inget villkor på utfallet", () => {
    const r = handelseregelfragment();
    expect(r).not.toContain("deltagande");
    expect(r).not.toContain("opsUtfallGiltigt");
  });
  it("med deltagande: blocket, och opsHandelsefaltGiltiga prövar utfallet", () => {
    const r = handelseregelfragment({ deltagande: "deltagande" });
    expect(r).toContain("match /handelser/{hid}/deltagande/{pid}");
    expect(r).toMatch(/opsStampelUtanNyttVia\(d, 'skapadAv', fore\)\n {8}&& opsUtfallGiltigt\(d, fore\);/);
    expect(r).toContain('request.resource.data.keys().hasOnly(["deltog"])');
    expect(r).toContain('d.utfall.keys().hasOnly(["start", "slut", "sattAv", "satt"])');
  });
  it("⛔ deltagande får inte heta som en annan undersamling", () => {
    expect(() => handelseregelfragment({ deltagande: "svar" })).toThrow(/samma namn/);
    expect(() => handelseregelfragment({ deltagande: "a/b" })).toThrow(/samlingsnamn/);
  });
});

const PERSONER = [
  { id: "uid-a", namn: "Anna" },
  { id: "uid-b", namn: "Bo" },
  { id: "uid-c", namn: "Cecilia" },
  { id: "g_" + "b".repeat(40), namn: "Omar", gast: true },
];
const SVAR = [{ id: "uid-a", svar: "kommer" }, { id: "uid-b", svar: "kommer" }, { id: "uid-c", svar: "kommerInte" }];

describe("OpsDeltagande", () => {
  it("före slutet syns ingenting", () => {
    const { container } = render(<OpsDeltagande handelse={TRAFF} personer={PERSONER} rader={[]} svar={SVAR} kanRapportera onSpara={async () => {}} nu="2026-12-01T19:00" />);
    expect(container.innerHTML).toBe("");
  });

  it("efter slutet: en knapp för ledaren och inget öppet formulär på sidan", () => {
    render(<OpsDeltagande handelse={TRAFF} personer={PERSONER} rader={[]} svar={SVAR} kanRapportera onSpara={async () => {}} nu="2026-12-01T20:30" />);
    expect(screen.getByRole("button", { name: "Vilka var med?" })).toBeTruthy();
    expect(document.querySelector("[data-deltagande-lista]")).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("⛔ en medlem utan rätt ser ingen knapp, och tomt står utskrivet", () => {
    render(<OpsDeltagande handelse={TRAFF} personer={PERSONER} rader={[]} svar={SVAR} nu="2026-12-01T20:30" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("Ingen har fyllt i vilka som var med än")).toBeTruthy();
  });

  it("förvalet är de som svarat Kommer, ett tryck byter en person, tiden är den planerade, och Spara skickar det", async () => {
    const onSpara = vi.fn(async () => {});
    render(<OpsDeltagande handelse={TRAFF} personer={PERSONER} rader={[]} svar={SVAR} kanRapportera onSpara={onSpara} nu="2026-12-01T20:30" />);
    fireEvent.click(screen.getByRole("button", { name: "Vilka var med?" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("18:00 till 20:00, 2 tim")).toBeTruthy();
    expect(dialog.querySelector("[data-deltagande-tidval]")).toBeNull();
    const rad = (/** @type {string} */ id) => /** @type {HTMLElement} */ (dialog.querySelector(`[data-deltagande-rad="${id}"]`));
    expect(rad("uid-a").getAttribute("aria-pressed")).toBe("true");
    expect(rad("uid-c").getAttribute("aria-pressed")).toBe("false");
    expect(within(dialog).getByText("2 av 4 var med")).toBeTruthy();
    fireEvent.click(rad("uid-b"));
    expect(rad("uid-b").getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(within(dialog).getByRole("button", { name: "Spara" }));
    await waitFor(() => expect(onSpara).toHaveBeenCalledTimes(1));
    const val = /** @type {any} */ (onSpara.mock.calls[0])[0];
    expect([...val.deltog]).toEqual([["uid-a", true], ["uid-b", false], ["uid-c", false], ["g_" + "b".repeat(40), false]]);
    expect(val.start).toBe("2026-12-01T18:00");
    expect(val.slut).toBe("2026-12-01T20:00");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("Spara väntar med verb, och ett fel står kvar i dialogen", async () => {
    /** @type {(e: Error) => void} */
    let avvisa = () => {};
    const onSpara = vi.fn(() => new Promise((_, rej) => { avvisa = rej; }));
    render(<OpsDeltagande handelse={TRAFF} personer={PERSONER} rader={[]} svar={SVAR} kanRapportera onSpara={onSpara} nu="2026-12-01T20:30" />);
    fireEvent.click(screen.getByRole("button", { name: "Vilka var med?" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Spara" }));
    await waitFor(() => expect(screen.getByText("Sparar…")).toBeTruthy());
    avvisa(new Error("Missing or insufficient permissions."));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Det sparades inte: Missing or insufficient permissions."));
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("utan planerad längd står tidväljarna öppna, och Spara utan tid säger vad som saknas", async () => {
    const onSpara = vi.fn(async () => {});
    render(<OpsDeltagande handelse={{ datum: "2026-12-01", heldag: true }} personer={PERSONER} rader={[]} svar={SVAR} kanRapportera onSpara={onSpara} nu="2026-12-02T08:00" />);
    fireEvent.click(screen.getByRole("button", { name: "Vilka var med?" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog.querySelector("[data-deltagande-tidval]")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Spara" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Välj när det började och slutade."));
    expect(onSpara).not.toHaveBeenCalled();
  });

  it("med utfall: Genomförd, 7 av 9, 2 tim, och Ändra öppnar det som sparats", () => {
    const rader = [...Array(7).fill(true), false, false].map((d, i) => ({ id: `uid-${i}`, deltog: d }));
    const handelse = { ...TRAFF, utfall: { start: "2026-12-01T18:00", slut: "2026-12-01T20:00" } };
    render(<OpsDeltagande handelse={handelse} personer={[]} rader={rader} kanRapportera onSpara={async () => {}} nu="2026-12-03T10:00" />);
    expect(document.querySelector("[data-deltagande-sammanstallning]")?.textContent).toBe("Genomförd, 7 av 9, 2 tim");
    fireEvent.click(screen.getByRole("button", { name: "Ändra" }));
    expect(within(screen.getByRole("dialog")).getByText("7 av 9 var med")).toBeTruthy();
  });

  it("⛔ kanRapportera utan onSpara kastar", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<OpsDeltagande handelse={TRAFF} personer={PERSONER} rader={[]} kanRapportera nu="2026-12-01T20:30" />)).toThrow(/onSpara/);
  });

  it("panelen ritar deltagandet på sin plats, efter svaren och före kommentarerna", () => {
    render(
      <OpsHandelsePanel
        handelse={{ id: "h1", titel: "Gitarr nybörjare", ...TRAFF }}
        onTillbaka={() => {}}
        deltagande={<span data-prov="deltagande">D</span>}
        kommentarer={<span data-prov="kommentarer">K</span>}
      />,
    );
    const d = /** @type {Element} */ (document.querySelector("[data-handelsedeltagande]"));
    const k = /** @type {Element} */ (document.querySelector("[data-handelsekommentarer]"));
    expect(d.textContent).toBe("D");
    expect(d.compareDocumentPosition(k) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

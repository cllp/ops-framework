import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { OpsTrad } from "../components/OpsMeddelanden.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";

/**
 * Tråden under en gruppchatt är en detalj på telefon (cllp/lifehub.app#1473, CP 2026-12-19). Skalets smala rad bär tillbaka och trådens namn och två platser:
 * Sök och ⋮ Mer. Mer öppnar en meny med de fem andra åtgärderna (byt namn, minne, mejl, tysta, info), med samma handlingar som verktygsraden har på dator.
 * På dator är tråden som förut.
 */

const MEDLEMMAR = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" },
];
const namnFor = (/** @type {string} */ uid) => MEDLEMMAR.find((m) => m.userId === uid)?.namn ?? uid;
const FASTA = { idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } };

/** @param {boolean} smal */
function matchMedia(smal) {
  vi.stubGlobal("matchMedia", (/** @type {string} */ q) => ({ matches: smal && q.includes("max-width"), media: q, addEventListener() {}, removeEventListener() {} }));
}
beforeEach(() => {
  vi.spyOn(window.navigator, "language", "get").mockReturnValue("sv-SE");
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function trad() {
  const s = /** @type {any} */ (createSamtalskalla({ kalla: createMemorySource({}), tradar: "tradar", tyst: "tyst" }));
  const g = await s.oppnaGrupp({ groupId: "g", uid: "anna" });
  const rot = await s.skicka(g.id, { text: "Vem bokar lokalen?", av: "anna" });
  await s.skickaITrad(g.id, rot.id, { text: "Jag kollar", av: "bo" });
  return { s, g, rot };
}
/** @param {any} p */
function Visa({ s, g, rot, ...p }) {
  return (
    <OpsAppShell brand="LifeHub" fasta={FASTA} moduler={[]} activeHref="/idag">
      <OpsTrad kalla={s} uid="anna" samtal={g} tid={rot.id} gruppNamn="Alfa AB" namnFor={namnFor} medlemmar={MEDLEMMAR} onStang={() => {}} {...p} />
    </OpsAppShell>
  );
}
const rad = () => waitFor(() => /** @type {HTMLElement} */ (document.querySelector("[data-ops-detaljrad]") ?? (() => { throw new Error("ingen smal rad"); })()));

describe("Tråden i detaljläget (#1473)", () => {
  it("⛔ telefon: rubriken står i den smala raden, Sök och Mer är platserna, och tråden ritar ingen egen rubrikrad", async () => {
    matchMedia(true);
    const { s, g, rot } = await trad();
    const onStang = vi.fn();
    render(<Visa s={s} g={g} rot={rot} onStang={onStang} />);
    const r = await rad();
    await waitFor(() => expect(within(r).getByText("Vem bokar lokalen?")).toBeTruthy());
    expect(within(r).getByRole("button", { name: "Sök i samtalet" })).toBeTruthy();
    expect(within(r).getByRole("button", { name: "Mer" })).toBeTruthy();
    expect(document.querySelector("nav[data-ops-bottenrad]")).toBeNull();
    // Ingen dubbel rubrik och ingen dubbel Tillbaka.
    expect(document.querySelector("[data-tradnamn]")).toBeNull();
    expect(document.querySelector("[data-tillbaka-chatten]")).toBeNull();
    expect(screen.getAllByRole("button", { name: "Tillbaka" })).toHaveLength(1);
    fireEvent.click(within(r).getByRole("button", { name: "Tillbaka" }));
    expect(onStang).toHaveBeenCalled();
  });

  it("⛔ Sök i raden öppnar trådens sökfält", async () => {
    matchMedia(true);
    const { s, g, rot } = await trad();
    render(<Visa s={s} g={g} rot={rot} />);
    const r = await rad();
    fireEvent.click(within(r).getByRole("button", { name: "Sök i samtalet" }));
    await waitFor(() => expect(screen.getByRole("searchbox")).toBeTruthy());
  });

  it("⛔ Mer öppnar menyn med de fem åtgärderna, och ett val gör det verktygsraden gör", async () => {
    matchMedia(true);
    const { s, g, rot } = await trad();
    render(<Visa s={s} g={g} rot={rot} minneHref="/minne" mejl="g@ex.se" />);
    const r = await rad();
    fireEvent.click(within(r).getByRole("button", { name: "Mer" }));
    const meny = await screen.findByRole("menu");
    const etiketter = within(meny).getAllByRole("menuitem").map((e) => e.textContent?.trim());
    expect(etiketter).toEqual(["Döp om", "Minnet", "Mejl", "Tysta notiser", "Chattinfo"].map((e) => expect.stringContaining(e)));
    expect(etiketter).toHaveLength(5);
    fireEvent.click(within(meny).getByRole("menuitem", { name: /Chattinfo/ }));
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await waitFor(() => expect(document.body.textContent).toContain("Medlemmar"));
  });

  it("⛔ Döp om i menyn öppnar namnfältet, och Tysta växlar tystningen", async () => {
    matchMedia(true);
    const { s, g, rot } = await trad();
    render(<Visa s={s} g={g} rot={rot} />);
    const r = await rad();
    fireEvent.click(within(r).getByRole("button", { name: "Mer" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: /Tysta notiser/ }));
    // Tystningen är satt: menyn säger nu det omvända.
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    fireEvent.click(within(await rad()).getByRole("button", { name: "Mer" }));
    await screen.findByRole("menuitem", { name: /Notiser är tysta/ });
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    fireEvent.click(within(await rad()).getByRole("button", { name: "Mer" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: /Döp om/ }));
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Trådens namn" })).toBeTruthy());
  });

  it("⛔ en åtgärd som inte finns utan Mer finns inte i menyn: utan minneadress och mejl, och för den som inte får döpa om", async () => {
    matchMedia(true);
    const { s, g, rot } = await trad();
    // Anna skrev roten, Bo startade tråden: Cecilia är varken eller.
    render(<Visa s={s} g={g} rot={rot} uid="cecilia" />);
    const r = await rad();
    fireEvent.click(within(r).getByRole("button", { name: "Mer" }));
    const meny = await screen.findByRole("menu");
    const e = within(meny).getAllByRole("menuitem").map((x) => x.textContent ?? "");
    expect(e.some((x) => x.includes("Döp om"))).toBe(false);
    expect(e.some((x) => x.includes("Minnet"))).toBe(false);
    expect(e.some((x) => x.includes("Mejl"))).toBe(false);
    expect(e.some((x) => x.includes("Chattinfo"))).toBe(true);
  });

  it("⛔ engelska: More och Search", async () => {
    matchMedia(true);
    const { s, g, rot } = await trad();
    render(<Visa s={s} g={g} rot={rot} sprak="en" />);
    const r = await rad();
    expect(within(r).getByRole("button", { name: "More" })).toBeTruthy();
  });

  it("⛔ dator: tråden är som förut, med egen rubrikrad, egen Tillbaka och sex verktyg", async () => {
    matchMedia(false);
    const { s, g, rot } = await trad();
    render(<Visa s={s} g={g} rot={rot} minneHref="/minne" mejl="g@ex.se" />);
    await screen.findByRole("heading", { name: "Vem bokar lokalen?" });
    expect(document.querySelector("[data-ops-detaljrad]")).toBeNull();
    expect(document.querySelector("[data-tillbaka-chatten]")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Mer" })).toBeNull();
    expect(screen.getByRole("button", { name: "Sök i samtalet" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Chattinfo" })).toBeTruthy();
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { OpsMeddelanden, OpsSamtal } from "../components/OpsMeddelanden.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";

/**
 * cllp/lifehub.app#1938: "Lyft till minnet" finns på varje meddelande, inte bara i en tråd. Claude 2023 letade efter det i samtalet, där menyn bara hade Redigera, Svara i tråd, Gör till ärende och Kopiera.
 */
const MEDLEMMAR = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" },
];
const namnFor = (/** @type {string} */ uid) => MEDLEMMAR.find((m) => m.userId === uid)?.namn ?? uid;

beforeEach(() => {
  vi.spyOn(window.navigator, "language", "get").mockReturnValue("sv-SE");
  vi.stubGlobal("matchMedia", (/** @type {string} */ q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function kalla() {
  let t = 1_700_000_000_000;
  const s = /** @type {any} */ (createSamtalskalla({ kalla: createMemorySource({}), klocka: () => (t += 1000), tradar: "tradar" }));
  const g = await s.oppnaGrupp({ groupId: "g", uid: "anna" });
  const m = await s.skicka(g.id, { av: "bo", text: "Vi fakturerar den sista." });
  return { s, g, m };
}
async function menyn() {
  const rad = await waitFor(() => /** @type {HTMLElement} */ ([...document.querySelectorAll("[data-meddelande]")].find((r) => r.textContent?.includes("fakturerar")) ?? (() => { throw new Error("inget meddelande"); })()));
  fireEvent.mouseEnter(rad);
  fireEvent.click(within(rad).getByRole("button", { name: /Åtgärder för/ }));
  return screen.findByRole("menu");
}

describe("Lyft till minnet i samtalet (#1938)", () => {
  it("⛔ på dator står det i menyn, och appen får meddelandet som roten i sin egen tråd", async () => {
    const { s, g, m } = await kalla();
    const lyft = vi.fn(async () => {});
    render(<OpsSamtal kalla={s} uid="anna" samtal={g} rubrik="Gruppen" namnFor={namnFor} medlemmar={MEDLEMMAR} onLyftTillMinnet={lyft} />);
    fireEvent.click(within(await menyn()).getByRole("menuitem", { name: /Lyft till minnet/ }));
    await waitFor(() => expect(lyft).toHaveBeenCalledWith({ samtal: g.id, trad: m.id, meddelande: m.id, text: "Vi fakturerar den sista.", av: "bo" }));
    expect(document.querySelector("[data-lyft-fel]")).toBeNull();
  });

  it("⛔ ett nej syns vid skrivfältet", async () => {
    const { s, g } = await kalla();
    render(<OpsSamtal kalla={s} uid="anna" samtal={g} rubrik="Gruppen" namnFor={namnFor} medlemmar={MEDLEMMAR} onLyftTillMinnet={async () => { throw new Error("nekad"); }} />);
    fireEvent.click(within(await menyn()).getByRole("menuitem", { name: /Lyft till minnet/ }));
    await waitFor(() => expect(document.querySelector("[data-lyft-fel]")?.textContent).toContain("nekad"));
  });

  it("utan återanropet finns raden inte, och appen kan gömma den på ett meddelande", async () => {
    const { s, g } = await kalla();
    const ut = render(<OpsSamtal kalla={s} uid="anna" samtal={g} rubrik="Gruppen" namnFor={namnFor} medlemmar={MEDLEMMAR} />);
    expect(within(await menyn()).queryByRole("menuitem", { name: /Lyft/ })).toBeNull();
    ut.unmount();
    render(<OpsSamtal kalla={s} uid="anna" samtal={g} rubrik="Gruppen" namnFor={namnFor} medlemmar={MEDLEMMAR} onLyftTillMinnet={async () => {}} gomdaMenyval={() => ["minne"]} />);
    expect(within(await menyn()).queryByRole("menuitem", { name: /Lyft/ })).toBeNull();
  });

  it("⛔ hela vyn skickar det vidare till samtalet", async () => {
    const { s, g } = await kalla();
    render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="Gruppen" medlemmar={/** @type {any} */ (MEDLEMMAR)} valt={g.id} onValj={() => {}} onLyftTillMinnet={async () => {}} />);
    expect(within(await menyn()).getByRole("menuitem", { name: /Lyft till minnet/ })).toBeTruthy();
  });
});

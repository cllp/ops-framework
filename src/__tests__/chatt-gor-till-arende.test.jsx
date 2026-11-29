import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { OpsSamtal } from "../components/OpsMeddelanden.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";

/**
 * "Gör till ärende" i meddelandets meny (lifehub.app#1000, punkt 4, CP 2026-11-28: "agenter hittar allting oavsett vad det är man gör i chatt, i ärenden").
 * Ramverket skapar inget ärende: raden finns bara när appen skickar in `onGorTillArende`, och ett tryck ger appen samtalet, meddelandet, texten och vem som skrev.
 *
 * ⛔ RÖTT UTAN ÄNDRINGEN (regel 4): utan `onGorTillArende` i OpsSamtal fanns ingen sådan rad, och provet hittade den inte.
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

async function samtalMedMeddelande() {
  let t = 1_700_000_000_000;
  const s = /** @type {any} */ (createSamtalskalla({ kalla: createMemorySource({}), klocka: () => (t += 1000) }));
  const p = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: "bo" });
  await s.skicka(p.id, { av: "bo", text: "Kan någon boka lokalen till fredag?" });
  return { s, p };
}

async function oppnaMeny(/** @type {string} */ text) {
  const rad = /** @type {HTMLElement} */ ((await screen.findByText(text, { selector: "[data-bubbla] *" })).closest("[data-meddelande]"));
  fireEvent.mouseEnter(rad);
  fireEvent.click(within(rad).getByRole("button", { name: /Åtgärder för/ }));
  return screen.findByRole("menu");
}

describe("Gör till ärende i meddelandets meny", () => {
  it("⛔ med onGorTillArende står raden i menyn, och ett tryck ger appen samtalet, meddelandet, texten och vem som skrev", async () => {
    const { s, p } = await samtalMedMeddelande();
    const gor = vi.fn();
    render(<OpsSamtal kalla={s} uid="anna" samtal={p} rubrik="Bo" namnFor={namnFor} medlemmar={MEDLEMMAR} onGorTillArende={gor} />);
    const meny = await oppnaMeny("Kan någon boka lokalen till fredag?");
    fireEvent.click(within(meny).getByRole("menuitem", { name: "Gör till ärende" }));
    await waitFor(() => expect(gor).toHaveBeenCalledTimes(1));
    const rad = gor.mock.calls[0][0];
    expect(rad).toMatchObject({ samtal: p.id, trad: "", text: "Kan någon boka lokalen till fredag?", av: "bo" });
    expect(typeof rad.meddelande).toBe("string");
    expect(rad.meddelande.length).toBeGreaterThan(0);
  });

  it("utan onGorTillArende finns inte raden", async () => {
    const { s, p } = await samtalMedMeddelande();
    render(<OpsSamtal kalla={s} uid="anna" samtal={p} rubrik="Bo" namnFor={namnFor} medlemmar={MEDLEMMAR} />);
    const meny = await oppnaMeny("Kan någon boka lokalen till fredag?");
    expect(within(meny).queryByRole("menuitem", { name: "Gör till ärende" })).toBeNull();
  });
});

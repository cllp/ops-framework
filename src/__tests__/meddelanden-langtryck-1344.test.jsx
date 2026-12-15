import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { OpsMeddelanden } from "../components/OpsMeddelanden.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";
import { LANGTRYCK_MS } from "../lib/apparark.js";

/**
 * Långtryck på en samtalsrad i Meddelanden ger en meny (cllp/lifehub.app#1344, CP 2026-12-15: "Kör på förslaget").
 *
 * Rött utan ändringen: raderna var rena knappar utan `useLangtryck`, och ett långt tryck gav ingen meny. Menyn har Öppna, som gör det raden gör vid ett tryck.
 * ⛔ "Markera oläst" finns inte: ingen funktion för det finns i källan (`markeraLast` sätter bara ett läsmärke framåt, och vyn skickar aldrig en äldre tid).
 */
const MEDLEMMAR = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" },
  { userId: "ops", namn: "Hugo", typ: "agent", status: "aktiv" },
];

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

async function rita() {
  const kalla = createMemorySource({});
  let t = new Date(2026, 9, 14, 9, 0).getTime();
  const s = /** @type {any} */ (createSamtalskalla({ kalla, amnen: true, klocka: () => (t += 60000) }));
  const g = await s.oppnaGrupp({ groupId: "g", uid: "anna" });
  await s.skicka(g.id, { text: "Hej gruppen", av: "bo" });
  const forsta = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: "ops", slag: "agent" });
  await s.skicka(forsta.id, { text: "Vilka fakturor är obetalda?", av: "anna" });
  const p = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: "bo" });
  await s.skicka(p.id, { text: "Lunch?", av: "bo" });
  const onValj = vi.fn();
  render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="Gruppen" medlemmar={MEDLEMMAR} onValj={onValj} />);
  await screen.findByText("Gruppen");
  return { onValj, forsta, p, g };
}

/** Ett långt tryck med fingret, och sedan väntan förbi släppskyddet (400 ms) så att ett val i menyn räknas. @param {Element} el */
async function langtryck(el) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  fireEvent.pointerDown(el, { pointerType: "touch", button: 0, clientX: 10, clientY: 10 });
  act(() => vi.advanceTimersByTime(LANGTRYCK_MS + 50));
  fireEvent.pointerUp(el, { pointerType: "touch", button: 0 });
  vi.useRealTimers();
  await new Promise((r) => setTimeout(r, 500));
}
const rad = async (/** @type {string} */ valjare) => /** @type {HTMLElement} */ (await waitFor(() => { const el = document.querySelector(valjare); if (!el) throw new Error(`${valjare} saknas`); return el; }));

describe("⛔ samtalsraderna i Meddelanden: långtryck ger en meny (#1344)", () => {
  it("en samtalsrad ger menyn Öppna, och Öppna gör det ett tryck gör", async () => {
    const { onValj, p } = await rita();
    const knapp = await rad(`[data-samtalsrad='personer']`);
    await langtryck(/** @type {HTMLElement} */ (knapp.closest("[data-ops-radgester]")));
    const poster = await screen.findAllByRole("menuitem");
    expect(poster.map((m) => m.textContent)).toEqual(["Öppna"]);
    fireEvent.click(poster[0]);
    expect(onValj).toHaveBeenLastCalledWith(p.id, undefined);
  });

  it("agentens rad ger Öppna, som öppnar agentens samtal", async () => {
    const { onValj } = await rita();
    const knapp = await rad(`[data-agentrad='ops']`);
    await langtryck(/** @type {HTMLElement} */ (knapp.closest("[data-ops-radgester]")));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Öppna" }));
    expect(onValj).toHaveBeenLastCalledWith(null, { agent: "ops" });
  });

  it("ett samtal i agentens lista ger Öppna, som öppnar samtalet", async () => {
    const { onValj, forsta } = await rita();
    fireEvent.click(await rad(`[data-agentrad='ops']`));
    const knapp = await rad(`[data-amnesrad='${forsta.id}']`);
    onValj.mockClear();
    await langtryck(/** @type {HTMLElement} */ (knapp.closest("[data-ops-radgester]")));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Öppna" }));
    expect(onValj).toHaveBeenLastCalledWith(forsta.id, undefined);
  });

  it("ett vanligt tryck öppnar fortfarande samtalet utan någon meny", async () => {
    const { onValj, p } = await rita();
    fireEvent.click(await rad(`[data-samtalsrad='personer']`));
    expect(onValj).toHaveBeenLastCalledWith(p.id, undefined);
    expect(screen.queryByRole("menuitem")).toBeNull();
  });
});

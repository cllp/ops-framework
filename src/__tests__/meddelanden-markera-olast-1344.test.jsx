import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { OpsMeddelanden } from "../components/OpsMeddelanden.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";
import { LANGTRYCK_MS } from "../lib/apparark.js";

/**
 * "Markera oläst" i menyn på en samtalsrad i Meddelanden (cllp/lifehub.app#1344, CP 2026-12-15: "Kör på förslaget").
 *
 * Rött utan ändringen: `markeraOlast` fanns inte i källan, och menyn hade bara Öppna. Posten flyttar personens EGET läsmärke bakåt till strax före det
 * senaste meddelandet från någon annan, så att räknaren, radens fetstil och filtret Olästa visar samtalet som oläst igen.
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

/** Ett läst samtal med Bo (hans meddelande är det senaste), ett läst med agenten, och ett där Anna skrev sist. */
async function bygg() {
  const kalla = createMemorySource({});
  let t = new Date(2026, 9, 14, 9, 0).getTime();
  const s = /** @type {any} */ (createSamtalskalla({ kalla, amnen: true, klocka: () => (t += 60000) }));
  await s.oppnaGrupp({ groupId: "g", uid: "anna" });
  const p = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: "bo" });
  await s.skicka(p.id, { text: "Lunch?", av: "bo" });
  const a = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: "ops", slag: "agent" });
  await s.skicka(a.id, { text: "Vilka fakturor?", av: "anna" });
  await s.skicka(a.id, { text: "Tre stycken.", av: "ops" });
  return { s, p, a };
}
const lasAllt = async (/** @type {any} */ s, /** @type {string} */ sid) => {
  const ms = await s.meddelanden(sid);
  await s.markeraLast(sid, "anna", ms[ms.length - 1].tid);
};

async function rita(/** @type {any} */ s, extra = {}) {
  const onValj = vi.fn();
  render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="Gruppen" medlemmar={MEDLEMMAR} onValj={onValj} {...extra} />);
  await screen.findByText("Gruppen");
  return onValj;
}
async function langtryck(/** @type {Element} */ el) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  fireEvent.pointerDown(el, { pointerType: "touch", button: 0, clientX: 10, clientY: 10 });
  act(() => vi.advanceTimersByTime(LANGTRYCK_MS + 50));
  fireEvent.pointerUp(el, { pointerType: "touch", button: 0 });
  vi.useRealTimers();
  await new Promise((r) => setTimeout(r, 500));
}
const rad = async (/** @type {string} */ valjare) => /** @type {HTMLElement} */ (await waitFor(() => { const el = document.querySelector(valjare); if (!el) throw new Error(`${valjare} saknas`); return el; }));
const gester = (/** @type {HTMLElement} */ k) => /** @type {HTMLElement} */ (k.closest("[data-ops-radgester]"));

describe("⛔ källan: markeraOlast flyttar det egna läsmärket före det senaste meddelandet från någon annan (#1344)", () => {
  it("ett läst samtal blir ett oläst, och öppnat igen läses det om", async () => {
    const { s, p } = await bygg();
    await lasAllt(s, p.id);
    expect((await s.oversikt({ groupId: "g", uid: "anna" })).find((r) => r.samtal.id === p.id).olasta).toBe(0);
    expect(await s.markeraOlast(p.id, "anna")).toBe(true);
    const rad = (await s.oversikt({ groupId: "g", uid: "anna" })).find((r) => r.samtal.id === p.id);
    expect(rad.olasta).toBe(1);
    // Märket är det egna: Bo ser sitt eget samtal som det var.
    expect(await s.lastTill(p.id, "bo")).toBe(0);
    await lasAllt(s, p.id);
    expect((await s.oversikt({ groupId: "g", uid: "anna" })).find((r) => r.samtal.id === p.id).olasta).toBe(0);
  });

  it("bara det senaste meddelandet från någon annan blir oläst, inte allt", async () => {
    const { s, p } = await bygg();
    await s.skicka(p.id, { text: "Eller 12?", av: "bo" });
    await lasAllt(s, p.id);
    await s.markeraOlast(p.id, "anna");
    expect((await s.oversikt({ groupId: "g", uid: "anna" })).find((r) => r.samtal.id === p.id).olasta).toBe(1);
  });

  it("har ingen annan skrivit finns inget att göra oläst, och märket rörs inte", async () => {
    const kalla = createMemorySource({});
    const s = /** @type {any} */ (createSamtalskalla({ kalla }));
    const g = await s.oppnaGrupp({ groupId: "g", uid: "anna" });
    await s.skicka(g.id, { text: "Jag själv", av: "anna" });
    const fore = await s.lastTill(g.id, "anna");
    expect(await s.markeraOlast(g.id, "anna")).toBe(false);
    expect(await s.lastTill(g.id, "anna")).toBe(fore);
  });

  it("kräver en person", async () => {
    const { s, p } = await bygg();
    await expect(s.markeraOlast(p.id, "")).rejects.toThrow(/uid krävs/);
  });
});

describe("⛔ menyn på en samtalsrad: Markera oläst (#1344)", () => {
  it("ett läst samtal ger Öppna och Markera oläst, och valet gör raden oläst igen", async () => {
    const { s, p, a } = await bygg();
    await lasAllt(s, p.id);
    await lasAllt(s, a.id);
    await rita(s);
    const knapp = await rad(`[data-samtalsrad='personer']`);
    expect(knapp.querySelector("[data-ops-count-badge]")).toBeNull();
    await langtryck(gester(knapp));
    expect((await screen.findAllByRole("menuitem")).map((m) => m.textContent)).toEqual(["Öppna", "Markera oläst"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Markera oläst" }));
    await waitFor(async () => expect((await s.oversikt({ groupId: "g", uid: "anna" })).find((r) => r.samtal.id === p.id).olasta).toBe(1));
    // Räknaren i filtret Olästa räknar det.
    await waitFor(() => expect(screen.getByRole("button", { name: /Olästa/ }).textContent).toMatch(/1/));
  });

  it("ett samtal som redan är oläst ger bara Öppna", async () => {
    const { s } = await bygg();
    await rita(s);
    await langtryck(gester(await rad(`[data-samtalsrad='personer']`)));
    expect((await screen.findAllByRole("menuitem")).map((m) => m.textContent)).toEqual(["Öppna"]);
  });

  it("ett samtal där du skrev sist ger bara Öppna: inget från någon annan kan bli oläst", async () => {
    const { s, p } = await bygg();
    await s.skicka(p.id, { text: "Kl 12", av: "anna" });
    await lasAllt(s, p.id);
    await rita(s);
    await langtryck(gester(await rad(`[data-samtalsrad='personer']`)));
    expect((await screen.findAllByRole("menuitem")).map((m) => m.textContent)).toEqual(["Öppna"]);
  });

  it("agentens rad ger Markera oläst när allt är läst, och då blir agentens senaste samtal oläst", async () => {
    const { s, a } = await bygg();
    await lasAllt(s, a.id);
    await rita(s);
    await langtryck(gester(await rad(`[data-agentrad='ops']`)));
    expect((await screen.findAllByRole("menuitem")).map((m) => m.textContent)).toEqual(["Öppna", "Markera oläst"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Markera oläst" }));
    await waitFor(async () => expect((await s.oversikt({ groupId: "g", uid: "anna" })).find((r) => r.samtal.id === a.id).olasta).toBe(1));
  });

  it("ett samtal i agentens lista ger Markera oläst", async () => {
    const { s, a } = await bygg();
    await lasAllt(s, a.id);
    await rita(s);
    fireEvent.click(await rad(`[data-agentrad='ops']`));
    await langtryck(gester(await rad(`[data-amnesrad='${a.id}']`)));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Markera oläst" }));
    await waitFor(async () => expect((await s.oversikt({ groupId: "g", uid: "anna" })).find((r) => r.samtal.id === a.id).olasta).toBe(1));
  });

  it("ett nej från källan står i listan och sväljs inte", async () => {
    const { s, p } = await bygg();
    await lasAllt(s, p.id);
    const kalla = { ...s, markeraOlast: vi.fn().mockRejectedValue(new Error("nej")) };
    await rita(kalla);
    await langtryck(gester(await rad(`[data-samtalsrad='personer']`)));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Markera oläst" }));
    expect(await screen.findByText("Det gick inte att markera som oläst.")).toBeTruthy();
  });

  it("en källa utan markeraOlast ger ingen post som lovar något den inte kan", async () => {
    const { s, p } = await bygg();
    await lasAllt(s, p.id);
    const { markeraOlast, ...utan } = s;
    await rita(utan);
    await langtryck(gester(await rad(`[data-samtalsrad='personer']`)));
    expect((await screen.findAllByRole("menuitem")).map((m) => m.textContent)).toEqual(["Öppna"]);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { OpsMeddelanden } from "../components/OpsMeddelanden.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";

/**
 * Tysta notiser och mejl nås på telefon i varje samtal (cllp/lifehub.app#1742). Skalets smala rad har Sök och ⋮ Mer, som tråden (#1473) och ett samtal med
 * flera (#1492), och menyn bär det som samtalets egen rubrikrad har på dator. På dator är raden som förut.
 */

const MEDLEMMAR = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" },
  { userId: "ops", namn: "Hugo", typ: "agent", status: "aktiv" },
];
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

/** @param {Record<string, any>} [val] */
async function underlag(val = { tyst: "tyst" }) {
  let tid = Date.now() - 600000;
  const s = /** @type {any} */ (createSamtalskalla({ kalla: createMemorySource({}), klocka: () => (tid += 1000), ...val }));
  const g = await s.oppnaGrupp({ groupId: "g", uid: "anna" });
  await s.skicka(g.id, { text: "Hej gruppen", av: "bo" });
  const p = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: "bo" });
  await s.skicka(p.id, { text: "Lunch?", av: "bo" });
  return { s, g, p };
}
/** @param {any} s @param {Record<string, any>} p */
const chatt = (s, p) => (
  <OpsAppShell brand="LifeHub" fasta={FASTA} moduler={[]} activeHref="/idag">
    <OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="Alfa AB" medlemmar={MEDLEMMAR} onValj={() => {}} {...p} />
  </OpsAppShell>
);
const raden = () =>
  waitFor(() => {
    const r = /** @type {HTMLElement | null} */ (document.querySelector("[data-ops-detaljrad]"));
    if (!r) throw new Error("ingen smal rad");
    return r;
  });
const platser = (/** @type {HTMLElement} */ rad) => [...rad.querySelectorAll("[data-ops-detalj-atgard]")].map((k) => k.getAttribute("aria-label"));
const menyn = async () => within(await screen.findByRole("menu")).getAllByRole("menuitem").map((e) => e.textContent?.trim());

describe("⋮ Mer i varje samtal på telefon (#1742)", () => {
  for (const [namn, vilket] of /** @type {const} */ ([["gruppchatten", "g"], ["ett samtal med en person", "p"]])) {
    it(`⛔ ${namn}: raden är Sök och Mer, och menyn har mejl, tysta notiser och information i trådens ordning`, async () => {
      matchMedia(true);
      const u = await underlag();
      render(chatt(u.s, { valt: u[vilket].id, mejl: "samtal@ex.se" }));
      const rad = await raden();
      expect(platser(rad)).toEqual(["Sök i samtalet", "Mer"]);
      fireEvent.click(within(rad).getByRole("button", { name: "Mer" }));
      expect(await menyn()).toEqual(["Mejl", "Tysta notiser", "Chattinfo"]);
      expect(within(rad).getByRole("button", { name: "Mer" })).toHaveAttribute("aria-expanded", "true");
    });

    it(`⛔ ${namn}: Tysta notiser i menyn tystar just det samtalet, och menyn säger sedan läget`, async () => {
      matchMedia(true);
      const u = await underlag();
      render(chatt(u.s, { valt: u[vilket].id }));
      fireEvent.click(within(await raden()).getByRole("button", { name: "Mer" }));
      fireEvent.click(await screen.findByRole("menuitem", { name: "Tysta notiser" }));
      await waitFor(async () => expect(await u.s.tystFor(u[vilket].id, "anna")).toBe(true));
      expect(await u.s.tystFor(u[vilket === "g" ? "p" : "g"].id, "anna")).toBe(false);
      await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
      fireEvent.click(within(await raden()).getByRole("button", { name: "Mer" }));
      expect(await screen.findByRole("menuitem", { name: "Notiser är tysta" })).toBeTruthy();
    });
  }

  it("⛔ Chattinfo i menyn öppnar panelen", async () => {
    matchMedia(true);
    const { s, g } = await underlag();
    render(chatt(s, { valt: g.id }));
    fireEvent.click(within(await raden()).getByRole("button", { name: "Mer" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Chattinfo" }));
    expect(await screen.findByRole("heading", { name: "Chattinfo" })).toBeTruthy();
  });

  it("⛔ tangentbordet: Enter öppnar, pilarna går i menyn, Escape stänger och fokus är tillbaka på Mer", async () => {
    matchMedia(true);
    const { s, g } = await underlag();
    render(chatt(s, { valt: g.id }));
    const user = userEvent.setup();
    const mer = within(await raden()).getByRole("button", { name: "Mer" });
    mer.focus();
    await user.keyboard("{Enter}");
    await screen.findByRole("menu", { name: "Alfa AB" });
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Tysta notiser" })).toHaveFocus());
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Chattinfo" })).toHaveFocus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await waitFor(() => expect(within(/** @type {HTMLElement} */ (document.querySelector("[data-ops-detaljrad]"))).getByRole("button", { name: "Mer" })).toHaveFocus());
  });

  it("⛔ ingen meny med bara information: utan mejl och tystning står Chattinfo direkt i raden", async () => {
    matchMedia(true);
    const { s, p } = await underlag({});
    render(chatt(s, { valt: p.id }));
    const rad = await raden();
    expect(platser(rad)).toEqual(["Sök i samtalet", "Chattinfo"]);
    fireEvent.click(within(rad).getByRole("button", { name: "Chattinfo" }));
    expect(await screen.findByRole("heading", { name: "Chattinfo" })).toBeTruthy();
  });

  it("⛔ ett ämne med agenten: Sök och Mer, med Arkivera först, och Arkivera går till agentens lista", async () => {
    matchMedia(true);
    const { s } = await underlag({ tyst: "tyst", amnen: true });
    const amne = await s.oppnaAmne({ groupId: "g", uid: "anna", agent: "ops", text: "Hur ligger momsen till?" });
    const onValj = vi.fn();
    render(chatt(s, { valt: amne.samtal.id, valtAgent: "ops", mejl: "samtal@ex.se", onValj }));
    // Raden bär först agentens lista medan inkorgen läses.
    await waitFor(async () => expect(platser(await raden())).toEqual(["Sök i samtalet", "Mer"]));
    fireEvent.click(within(await raden()).getByRole("button", { name: "Mer" }));
    expect(await menyn()).toEqual(["Arkivera", "Mejl", "Tysta notiser", "Chattinfo"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Arkivera" }));
    await waitFor(() => expect(onValj).toHaveBeenLastCalledWith(null, { agent: "ops" }));
  });

  it("⛔ ett samtal med agenten utan ämnen: inställningarna, som namnet öppnar på dator, står i menyn", async () => {
    matchMedia(true);
    const { s } = await underlag();
    const a = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: "ops", slag: "agent" });
    await s.skicka(a.id, { text: "Hej", av: "ops" });
    const onVisaAgent = vi.fn();
    render(chatt(s, { valt: a.id, onVisaAgent }));
    fireEvent.click(within(await raden()).getByRole("button", { name: "Mer" }));
    expect(await menyn()).toEqual(["Öppna inställningar", "Tysta notiser", "Chattinfo"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Öppna inställningar" }));
    expect(onVisaAgent).toHaveBeenCalledWith({ id: "ops", namn: "Hugo" });
  });

  it("ett nytt samtal med agenten, som inte finns än, har bara Sök", async () => {
    matchMedia(true);
    const { s } = await underlag({ tyst: "tyst", amnen: true });
    render(chatt(s, { nytt: "agent", valtAgent: "ops", mejl: "samtal@ex.se" }));
    expect(platser(await raden())).toEqual(["Sök i samtalet"]);
  });

  it("engelska: More, Mute notifications", async () => {
    matchMedia(true);
    const { s, g } = await underlag();
    render(chatt(s, { valt: g.id, sprak: "en" }));
    fireEvent.click(within(await raden()).getByRole("button", { name: "More" }));
    expect((await menyn())[0]).toMatch(/^Mute/);
  });

  it("⛔ dator: raden är som förut, Mejl, Tysta notiser, Sök och Chattinfo, och ingen Mer", async () => {
    matchMedia(false);
    const { s, g } = await underlag();
    render(chatt(s, { valt: g.id, mejl: "samtal@ex.se" }));
    await screen.findByRole("textbox", { name: "Skriv ett meddelande" });
    expect(document.querySelector("[data-ops-detaljrad]")).toBeNull();
    expect([...document.querySelectorAll("[data-ops-samtal] header [data-chattverktyg]")].map((e) => e.getAttribute("data-chattverktyg"))).toEqual(["mejl", "tyst", "sok", "info"]);
    expect(screen.queryByRole("button", { name: "Mer" })).toBeNull();
  });
});

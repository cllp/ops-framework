import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { OpsMeddelanden } from "../components/OpsMeddelanden.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";

/**
 * Agentens rad i inkorgen räknar samtalen (cllp/lifehub.app#1090, testsvepet). Svepet såg "1 conversations": ordet hade bara en
 * form, och på svenska syns felet inte eftersom "samtal" är samma ord i ental och flertal.
 */

const MEDLEMMAR = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "ops", namn: "Hugo", typ: "agent", status: "aktiv" },
];

/** @param {number} antal @param {string} sprak */
async function agentrad(antal, sprak) {
  const kalla = createMemorySource({});
  let t = new Date(2026, 9, 14, 9, 0).getTime();
  const s = /** @type {any} */ (createSamtalskalla({ kalla, amnen: true, klocka: () => (t += 60000) }));
  await s.oppnaGrupp({ groupId: "g", uid: "anna" });
  const forsta = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: "ops", slag: "agent" });
  await s.skicka(forsta.id, { text: "Vilka fakturor är obetalda?", av: "anna" });
  if (antal > 1) await s.oppnaAmne({ groupId: "g", uid: "anna", agent: "ops", text: "Hur ligger momsen till?" });
  render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="Gruppen" medlemmar={MEDLEMMAR} sprak={sprak} />);
  await screen.findByText("Gruppen");
  return /** @type {HTMLElement} */ (await waitFor(() => {
    const el = document.querySelector("[data-agentrad='ops'] [data-agentrad-antal]");
    if (!el) throw new Error("agentraden saknas");
    return el;
  }));
}

describe("antalet samtal på agentens rad (#1090)", () => {
  it("⛔ ett samtal på engelska är ental", async () => {
    expect((await agentrad(1, "en")).textContent).toMatch(/^1 conversation, latest /);
  });
  it("två samtal på engelska är flertal", async () => {
    expect((await agentrad(2, "en")).textContent).toMatch(/^2 conversations, latest /);
  });
  it("på svenska är det samma ord: 1 samtal och 2 samtal", async () => {
    expect((await agentrad(1, "sv")).textContent).toMatch(/^1 samtal, senast /);
  });
  it("2 samtal på svenska", async () => {
    expect((await agentrad(2, "sv")).textContent).toMatch(/^2 samtal, senast /);
  });
});

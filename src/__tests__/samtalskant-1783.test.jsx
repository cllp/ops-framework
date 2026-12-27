import { describe, expect, it } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { OpsMeddelanden } from "../components/OpsMeddelanden.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";

/**
 * cllp/lifehub.app#1783 (CP 2026-12-27, med bild från telefonen): "Kan man få bort den mörka randen längst ner?" Under skrivfältet lämnar skalet
 * telefonens säkra yta fri, och där syntes appens bakgrund. jsdom mäter att ytan finns i rätt lägen, inte hur den ser ut.
 */
const MEDLEMMAR = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" },
];
const RAM = { modul: { id: "meddelanden", etikett: "Meddelanden", href: "/meddelanden" }, activeHref: "/meddelanden", tillbaka: { hubHref: "/", hubEtikett: "Hem", onNavigate: () => {} } };

async function rita(/** @type {Record<string, any>} */ props) {
  const samtal = createSamtalskalla({ kalla: createMemorySource({}) });
  const g = await samtal.oppnaGrupp({ groupId: "g", uid: "bo" });
  await samtal.skicka(g.id, { text: "Hej", av: "bo" });
  const ut = render(<OpsMeddelanden kalla={samtal} uid="anna" groupId="g" gruppNamn="Alfa AB" medlemmar={MEDLEMMAR} {...props} {...(props.oppen ? { valt: g.id } : {})} />);
  await waitFor(() => expect(ut.container.querySelector("[data-ops-meddelanden]")).toBeTruthy());
  return ut.container;
}
const kant = (/** @type {Element} */ c) => c.querySelector("[data-samtalskant]");

describe("samtalets färg under skrivfältet (#1783)", () => {
  it("⛔ ett öppet samtal i modulramen målar telefonens säkra yta i samtalets färg", async () => {
    const c = await rita({ ...RAM, oppen: true });
    await waitFor(() => expect(kant(c)).toBeTruthy());
    expect(kant(c)?.className).toMatch(/fixed.*bottom-0.*h-\(--safe-bottom\).*bg-surface.*md:hidden/);
    expect(kant(c)?.getAttribute("aria-hidden")).toBe("true");
  });
  it("listan utan öppet samtal målar inget: där står bottenraden", async () => {
    expect(kant(await rita(RAM))).toBeNull();
  });
  it("utan modulramen målas inget: skalets bottenrad är kvar", async () => {
    expect(kant(await rita({ oppen: true }))).toBeNull();
  });
});

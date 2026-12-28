import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { OpsMeddelanden, OpsSamtal, OpsTrad, Meddelanderader } from "../components/OpsMeddelanden.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";

/**
 * cllp/lifehub.app#1837 punkt 3 och 4: eget innehåll under ett meddelande, ett meddelande utan länkar, och menyval som göms för ett enskilt meddelande.
 */
const MEDLEMMAR = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" },
];
const namnFor = (/** @type {string} */ uid) => MEDLEMMAR.find((m) => m.userId === uid)?.namn ?? uid;
const MEJL = "Se https://ond.exempel/x och [här](https://ond.exempel/y)";
const VANLIG = "Vanlig rad https://bra.exempel/z";
const arMejl = (/** @type {any} */ m) => String(m.text).includes("ond.exempel");
const gom = (/** @type {any} */ m) => (arMejl(m) ? ["arende", "minne"] : []);
const under = (/** @type {any} */ m) => (arMejl(m) ? <div data-kort="">Utkast att skicka</div> : null);
const postkort = { slaUpp: vi.fn(async () => ({ titel: "Kort" })) };

beforeEach(() => {
  vi.spyOn(window.navigator, "language", "get").mockReturnValue("sv-SE");
  vi.stubGlobal("matchMedia", (/** @type {string} */ q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }));
  postkort.slaUpp.mockClear();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const radMed = (/** @type {string} */ bit) => /** @type {HTMLElement} */ ([...document.querySelectorAll("[data-meddelande]")].find((r) => r.textContent?.includes(bit)));

async function kalla() {
  let t = 1_700_000_000_000;
  const s = /** @type {any} */ (createSamtalskalla({ kalla: createMemorySource({}), klocka: () => (t += 1000), tradar: "tradar" }));
  const p = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: "bo" });
  const g = await s.oppnaGrupp({ groupId: "g", uid: "anna" });
  return { s, p, g };
}

async function oppnaMeny(/** @type {string} */ bit) {
  const rad = radMed(bit);
  fireEvent.mouseEnter(rad);
  fireEvent.click(within(rad).getByRole("button", { name: /Åtgärder för/ }));
  return screen.findByRole("menu");
}

const rader = (extra = {}) => (
  <Meddelanderader
    meddelanden={[{ id: "1", av: "bo", tid: 1_700_000_000_000, text: MEJL }, { id: "2", av: "bo", tid: 1_700_000_001_000, text: VANLIG }]}
    uid="anna"
    namnFor={namnFor}
    medlemmar={MEDLEMMAR}
    locale="sv-SE"
    visaNamn
    {...extra}
  />
);

describe("Meddelanderader: under meddelandet och utan länkar", () => {
  it("underMeddelande ritas under just det meddelandet, och ingenting för null", () => {
    render(rader({ underMeddelande: under }));
    expect(radMed("ond.exempel").querySelector("[data-under-meddelande] [data-kort]")).not.toBeNull();
    expect(radMed("bra.exempel").querySelector("[data-under-meddelande]")).toBeNull();
  });

  it("lankarSomText: adresserna står som text, utan länk och utan kort, och andra meddelanden är som förut", async () => {
    render(rader({ lankarSomText: arMejl, postkort }));
    await waitFor(() => expect(radMed("Vanlig rad").querySelector("a[data-postkort]")).not.toBeNull());
    const rad = radMed("ond.exempel");
    expect(rad.querySelector("a")).toBeNull();
    expect(rad.querySelector("[data-bubbla]").textContent).toContain(MEJL);
    expect(postkort.slaUpp.mock.calls.flat().join(" ")).not.toContain("ond.exempel");
  });

  it("utan egenskaperna är länkarna länkar och inget ritas under", () => {
    render(rader());
    expect(radMed("ond.exempel").querySelectorAll("a")).toHaveLength(2);
    expect(document.querySelector("[data-under-meddelande]")).toBeNull();
  });
});

async function samtal(extra) {
  const { s, p } = await kalla();
  await s.skicka(p.id, { av: "bo", text: MEJL });
  await s.skicka(p.id, { av: "bo", text: VANLIG });
  render(<OpsSamtal kalla={s} uid="anna" samtal={p} rubrik="Bo" namnFor={namnFor} medlemmar={MEDLEMMAR} {...extra} />);
  await waitFor(() => expect(radMed("bra.exempel")).toBeTruthy());
}

describe("OpsSamtal", () => {
  it("för vidare underMeddelande och lankarSomText, och chattinfo listar inte länkarna", async () => {
    await samtal({ underMeddelande: under, lankarSomText: arMejl });
    expect(radMed("ond.exempel").querySelector("[data-kort]")).not.toBeNull();
    expect(radMed("ond.exempel").querySelector("a")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /info/i }));
    await waitFor(() => expect(document.querySelector('a[href="https://bra.exempel/z"]')).not.toBeNull());
    expect([...document.querySelectorAll("a")].filter((a) => a.href.includes("ond.exempel"))).toHaveLength(0);
  });

  it("gomdaMenyval gömmer Gör till ärende för det meddelandet och inte för de andra", async () => {
    await samtal({ onGorTillArende: () => {}, gomdaMenyval: gom });
    let meny = await oppnaMeny("ond.exempel");
    expect(within(meny).queryByRole("menuitem", { name: "Gör till ärende" })).toBeNull();
    fireEvent.keyDown(meny, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    meny = await oppnaMeny("bra.exempel");
    expect(within(meny).getByRole("menuitem", { name: "Gör till ärende" })).toBeTruthy();
  });
});

describe("OpsTrad", () => {
  it("gömmer båda valen, också knappen under meddelandet, och för vidare de andra två till rot och svar", async () => {
    const { s, g } = await kalla();
    const rot = await s.skicka(g.id, { av: "bo", text: MEJL });
    await s.oppnaTrad({ sid: g.id, rot: rot.id, uid: "anna" });
    await s.skickaITrad(g.id, rot.id, { av: "bo", text: VANLIG });
    await s.skickaITrad(g.id, rot.id, { av: "bo", text: "Svar https://ond.exempel/s" });
    render(<OpsTrad kalla={s} uid="anna" samtal={g} tid={rot.id} namnFor={namnFor} medlemmar={MEDLEMMAR} onLyftTillMinnet={() => {}} onGorTillArende={() => {}} gomdaMenyval={gom} underMeddelande={under} lankarSomText={arMejl} />);
    await waitFor(() => expect(radMed("ond.exempel/s")).toBeTruthy());
    await waitFor(() => expect(radMed("ond.exempel/x")).toBeTruthy());
    for (const bit of ["ond.exempel/x", "ond.exempel/s"]) {
      const rad = radMed(bit);
      expect(rad.querySelector("[data-lyft-minne]"), bit).toBeNull();
      expect(rad.querySelector("[data-kort]"), bit).not.toBeNull();
      expect(rad.querySelector("a"), bit).toBeNull();
    }
    expect(radMed("bra.exempel").querySelector("[data-lyft-minne]")).not.toBeNull();
    const meny = await oppnaMeny("ond.exempel/s");
    expect(within(meny).queryByRole("menuitem", { name: "Gör till ärende" })).toBeNull();
  });
});

describe("OpsMeddelanden", () => {
  it("för vidare alla tre till samtalet", async () => {
    const { s, g } = await kalla();
    await s.skicka(g.id, { av: "bo", text: MEJL });
    render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="G" medlemmar={MEDLEMMAR} valt={g.id} onValj={() => {}} onOlasta={() => {}} onGorTillArende={() => {}} gomdaMenyval={gom} underMeddelande={under} lankarSomText={arMejl} />);
    await waitFor(() => expect(radMed("ond.exempel")?.querySelector("[data-kort]")).toBeTruthy());
    expect(radMed("ond.exempel").querySelector("a")).toBeNull();
    const meny = await oppnaMeny("ond.exempel");
    expect(within(meny).getByRole("menuitem", { name: "Kopiera" })).toBeTruthy();
    expect(within(meny).queryByRole("menuitem", { name: "Gör till ärende" })).toBeNull();
  });

  it("kastar när gomdaMenyval inte är en funktion", async () => {
    const tyst = vi.spyOn(console, "error").mockImplementation(() => {});
    const { s } = await kalla();
    expect(() => render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="G" medlemmar={MEDLEMMAR} onValj={() => {}} gomdaMenyval={["arende"]} />)).toThrow(/gomdaMenyval/);
    tyst.mockRestore();
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Meddelanderader, OpsMeddelanden, OpsSamtal, OpsTrad, texterPa } from "../components/OpsMeddelanden.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";
import { MAX_MEDDELANDE, REDIGERINGSFONSTER, kanRedigeras } from "../lib/samtal.js";
import * as nod from "../node/index.js";

/**
 * Trådens namn och att redigera ett eget meddelande (cllp/lifehub.app#1156, B13 och A03, ur QA-svepet #801).
 *
 * ⛔ B13: pennan som döper om en tråd stod för alla i gruppen, och reglerna släppte in alla. CP 2026-12-08, svaret på fråga 4: bara den som
 * startade tråden, den som skrev rotmeddelandet och gruppens admin. Reglerna mäts i `rules/__tests__/tradar.test.mjs`; här mäts att pennan
 * står för samma tre och inte för någon annan.
 *
 * ⛔ A03: ett meddelande gick inte att redigera. CP, svaren på fråga 1 till 3: inom 15 minuter, med "(redigerat)", originalet sparat bara för
 * servern, och admin redigerar inte andras. Ramverket skriver ingenting (meddelandets regel står kvar på `update: if false`): menyraden,
 * fältet och markeringen finns här, och appens server skriver.
 *
 * ⛔ RÖTT UTAN ÄNDRINGEN (regel 4): pennan stod för en vanlig medlem, menyn hade ingen rad Redigera, `kanRedigeras` fanns inte och ett
 * meddelande med `redigerad` såg ut som vilket meddelande som helst.
 */

const MEDLEMMAR = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" },
  { userId: "cecilia", namn: "Cecilia Berg", typ: "person", status: "aktiv" },
  { userId: "david", namn: "David Holm", typ: "person", status: "aktiv" },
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

/** En källa vars klocka går nu, så att meddelandena ligger inom redigeringsfönstret. `fran` flyttar starten bakåt. */
function kalla(fran = 0) {
  let t = Date.now() - fran;
  return /** @type {any} */ (createSamtalskalla({ kalla: createMemorySource({}), tradar: "tradar", klocka: () => (t += 1000) }));
}

/** @param {string} text */
async function oppnaMeny(text) {
  const rad = /** @type {HTMLElement} */ ((await screen.findByText(text, { selector: "[data-bubbla] *" })).closest("[data-meddelande]"));
  fireEvent.mouseEnter(rad);
  fireEvent.click(within(rad).getByRole("button", { name: /Åtgärder för|Actions for/ }));
  return screen.findByRole("menu");
}

/** Ett löfte som provet själv släpper. */
function vantande() {
  /** @type {(v?: unknown) => void} */
  let ja = () => {};
  /** @type {(e: unknown) => void} */
  let nej = () => {};
  const p = new Promise((a, b) => {
    ja = a;
    nej = b;
  });
  return { p, ja, nej };
}

describe("kanRedigeras: eget textmeddelande inom 15 minuter (A03)", () => {
  const nu = 1_800_000_000_000;
  const m = { text: "Hej", av: "anna", tid: nu - 60_000 };
  it("⛔ bara avsändaren, och bara inom fönstret", () => {
    expect(REDIGERINGSFONSTER).toBe(15 * 60 * 1000);
    expect(kanRedigeras(m, "anna", nu)).toBe(true);
    expect(kanRedigeras(m, "bo", nu)).toBe(false);
    expect(kanRedigeras(m, "", nu)).toBe(false);
    expect(kanRedigeras({ ...m, tid: nu - REDIGERINGSFONSTER + 1 }, "anna", nu)).toBe(true);
    expect(kanRedigeras({ ...m, tid: nu - REDIGERINGSFONSTER }, "anna", nu)).toBe(false);
    expect(kanRedigeras(null, "anna", nu)).toBe(false);
  });
  it("⛔ inte ett meddelande med bilaga, en omröstning eller utan text", () => {
    expect(kanRedigeras({ ...m, bilaga: { namn: "a.png", typ: "image/png" } }, "anna", nu)).toBe(false);
    expect(kanRedigeras({ ...m, omrostning: true }, "anna", nu)).toBe(false);
    expect(kanRedigeras({ ...m, text: "  " }, "anna", nu)).toBe(false);
  });
  it("⛔ samma regel på nodsidan, så att appens server prövar det lagrade meddelandet med den", () => {
    expect(typeof nod.kanRedigeras).toBe("function");
    expect(nod.kanRedigeras).toBe(kanRedigeras);
    expect(nod.REDIGERINGSFONSTER).toBe(REDIGERINGSFONSTER);
  });
});

describe("Redigera i meddelandets meny (A03)", () => {
  it("⛔ eget meddelande: Redigera öppnar fältet med samma tak som skrivfältet, Spara väntar på appen, och den nya texten står med (redigerat)", async () => {
    const s = kalla();
    const p = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: "bo" });
    const skickat = await s.skicka(p.id, { av: "anna", text: "Vi ses klockan 10" });
    const svar = vantande();
    const onRedigera = vi.fn(() => svar.p);
    render(<OpsSamtal kalla={s} uid="anna" samtal={p} rubrik="Bo" namnFor={namnFor} medlemmar={MEDLEMMAR} onRedigera={onRedigera} />);
    const meny = await oppnaMeny("Vi ses klockan 10");
    fireEvent.click(within(meny).getByRole("menuitem", { name: "Redigera" }));
    const falt = /** @type {HTMLTextAreaElement} */ (await screen.findByRole("textbox", { name: "Redigera meddelandet" }));
    expect(falt.value).toBe("Vi ses klockan 10");
    expect(falt.maxLength).toBe(MAX_MEDDELANDE);
    fireEvent.change(falt, { target: { value: "Vi ses klockan 11" } });
    fireEvent.click(screen.getByRole("button", { name: "Spara" }));
    await waitFor(() => expect(onRedigera).toHaveBeenCalledTimes(1));
    expect(onRedigera).toHaveBeenCalledWith({ samtal: p.id, trad: "", meddelande: skickat.id, text: "Vi ses klockan 11" });
    // Medan appen svarar: Spara väntar och säger det, och Avbryt går inte att trycka.
    const spara = screen.getByRole("button", { name: /Spara|Sparar…/ });
    expect(spara).toHaveAttribute("aria-busy", "true");
    expect(spara).toHaveTextContent("Sparar…");
    expect(screen.getByRole("button", { name: "Avbryt" })).toBeDisabled();
    svar.ja();
    await waitFor(() => expect(screen.queryByRole("textbox", { name: "Redigera meddelandet" })).toBeNull());
    expect(screen.getByText("Vi ses klockan 11", { selector: "[data-bubbla] *" })).toBeInTheDocument();
    expect(screen.getByText("(redigerat)")).toBeInTheDocument();
  });

  it("⛔ ett nej sväljs inte: fältet står kvar med texten, och raden säger varför", async () => {
    const s = kalla();
    const p = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: "bo" });
    await s.skicka(p.id, { av: "anna", text: "Lunch i dag?" });
    const onRedigera = vi.fn(() => Promise.reject(new Error("För sent att redigera")));
    render(<OpsSamtal kalla={s} uid="anna" samtal={p} rubrik="Bo" namnFor={namnFor} medlemmar={MEDLEMMAR} onRedigera={onRedigera} />);
    fireEvent.click(within(await oppnaMeny("Lunch i dag?")).getByRole("menuitem", { name: "Redigera" }));
    fireEvent.change(await screen.findByRole("textbox", { name: "Redigera meddelandet" }), { target: { value: "Lunch i morgon?" } });
    fireEvent.click(screen.getByRole("button", { name: "Spara" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Meddelandet ändrades inte: För sent att redigera");
    expect(screen.getByRole("textbox", { name: "Redigera meddelandet" })).toHaveValue("Lunch i morgon?");
    expect(screen.queryByText("(redigerat)")).toBeNull();
  });

  it("Avbryt och Escape stänger fältet utan att anropa appen", async () => {
    const s = kalla();
    const p = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: "bo" });
    await s.skicka(p.id, { av: "anna", text: "Klart" });
    const onRedigera = vi.fn(async () => {});
    render(<OpsSamtal kalla={s} uid="anna" samtal={p} rubrik="Bo" namnFor={namnFor} medlemmar={MEDLEMMAR} onRedigera={onRedigera} />);
    fireEvent.click(within(await oppnaMeny("Klart")).getByRole("menuitem", { name: "Redigera" }));
    fireEvent.click(await screen.findByRole("button", { name: "Avbryt" }));
    expect(screen.queryByRole("textbox", { name: "Redigera meddelandet" })).toBeNull();
    fireEvent.click(within(await oppnaMeny("Klart")).getByRole("menuitem", { name: "Redigera" }));
    fireEvent.keyDown(await screen.findByRole("textbox", { name: "Redigera meddelandet" }), { key: "Escape" });
    expect(screen.queryByRole("textbox", { name: "Redigera meddelandet" })).toBeNull();
    expect(onRedigera).not.toHaveBeenCalled();
  });

  it("⛔ inte på någon annans meddelande, inte efter 15 minuter och inte utan onRedigera", async () => {
    const s = kalla(20 * 60 * 1000);
    const p = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: "bo" });
    await s.skicka(p.id, { av: "anna", text: "Gammalt eget" });
    // Klockan hoppar fram till nu: nästa meddelande ligger inom fönstret.
    const s2 = kalla();
    const p2 = await s2.oppnaPrivat({ groupId: "g", uid: "anna", annan: "bo" });
    await s2.skicka(p2.id, { av: "bo", text: "Nytt från Bo" });
    await s2.skicka(p2.id, { av: "anna", text: "Nytt eget" });
    const { unmount } = render(<OpsSamtal kalla={s} uid="anna" samtal={p} rubrik="Bo" namnFor={namnFor} medlemmar={MEDLEMMAR} onRedigera={async () => {}} />);
    expect(within(await oppnaMeny("Gammalt eget")).queryByRole("menuitem", { name: "Redigera" })).toBeNull();
    unmount();
    const { unmount: u2 } = render(<OpsSamtal kalla={s2} uid="anna" samtal={p2} rubrik="Bo" namnFor={namnFor} medlemmar={MEDLEMMAR} onRedigera={async () => {}} />);
    expect(within(await oppnaMeny("Nytt från Bo")).queryByRole("menuitem", { name: "Redigera" })).toBeNull();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    u2();
    render(<OpsSamtal kalla={s2} uid="anna" samtal={p2} rubrik="Bo" namnFor={namnFor} medlemmar={MEDLEMMAR} />);
    expect(within(await oppnaMeny("Nytt eget")).queryByRole("menuitem", { name: "Redigera" })).toBeNull();
  });

  it("⛔ i en tråd: roten bär trad tom, ett svar trådens id", async () => {
    const s = kalla();
    const g = await s.oppnaGrupp({ groupId: "g", uid: "anna" });
    const rot = await s.skicka(g.id, { text: "Vem tar protokollet?", av: "anna" });
    const svar = await s.skickaITrad(g.id, rot.id, { text: "Jag kan", av: "anna" });
    const onRedigera = vi.fn(async () => {});
    render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="Alfa AB" medlemmar={MEDLEMMAR} valt={g.id} valtTrad={rot.id} onRedigera={onRedigera} />);
    fireEvent.click(within(await oppnaMeny("Jag kan")).getByRole("menuitem", { name: "Redigera" }));
    fireEvent.change(await screen.findByRole("textbox", { name: "Redigera meddelandet" }), { target: { value: "Jag tar det" } });
    fireEvent.click(screen.getByRole("button", { name: "Spara" }));
    await waitFor(() => expect(onRedigera).toHaveBeenCalledWith({ samtal: g.id, trad: rot.id, meddelande: svar.id, text: "Jag tar det" }));
    await screen.findByText("Jag tar det", { selector: "[data-bubbla] *" });
    fireEvent.click(within(await oppnaMeny("Vem tar protokollet?")).getByRole("menuitem", { name: "Redigera" }));
    fireEvent.change(await screen.findByRole("textbox", { name: "Redigera meddelandet" }), { target: { value: "Vem tar protokollet i dag?" } });
    fireEvent.click(screen.getByRole("button", { name: "Spara" }));
    await waitFor(() => expect(onRedigera).toHaveBeenLastCalledWith({ samtal: g.id, trad: "", meddelande: rot.id, text: "Vem tar protokollet i dag?" }));
  });

  it("⛔ (redigerat) och (edited) under ett meddelande som bär redigerad, för den som läser", () => {
    const nu = Date.now();
    const rader = [
      { id: "m1", text: "Ändrad text", av: "bo", tid: nu - 60_000, redigerad: nu },
      { id: "m2", text: "Orörd text", av: "bo", tid: nu - 50_000 },
    ];
    const { unmount } = render(<Meddelanderader meddelanden={rader} uid="anna" namnFor={namnFor} locale="sv-SE" visaNamn texter={texterPa("sv", {})} />);
    expect(screen.getAllByText("(redigerat)")).toHaveLength(1);
    unmount();
    render(<Meddelanderader meddelanden={rader} uid="anna" namnFor={namnFor} locale="en-GB" visaNamn texter={texterPa("en", {})} />);
    expect(screen.getAllByText("(edited)")).toHaveLength(1);
  });
});

describe("Trådens penna: den som startade tråden, den som skrev roten och admin (B13)", () => {
  /** Roten skriven av Bo, tråden startad av Cecilia (det första svaret). */
  async function trad() {
    const s = kalla();
    const g = await s.oppnaGrupp({ groupId: "g", uid: "anna" });
    const rot = await s.skicka(g.id, { text: "Vem bokar lokalen?", av: "bo" });
    await s.skickaITrad(g.id, rot.id, { text: "Jag kollar", av: "cecilia" });
    return { s, g, rot };
  }
  /** @param {any} props */
  const Trad = (props) => <OpsTrad gruppNamn="Alfa AB" namnFor={namnFor} medlemmar={MEDLEMMAR} onStang={() => {}} {...props} />;

  it("⛔ den som startade tråden, den som skrev roten och admin ser Döp om", async () => {
    const { s, g, rot } = await trad();
    for (const [uid, arAdmin] of /** @type {const} */ ([["cecilia", false], ["bo", false], ["david", true]])) {
      const { unmount } = render(<Trad kalla={s} uid={uid} samtal={g} tid={rot.id} arAdmin={arAdmin} />);
      await screen.findByRole("button", { name: "Döp om" });
      unmount();
    }
  });

  it("⛔ en vanlig medlem som varken startade tråden eller skrev roten ser ingen penna", async () => {
    const { s, g, rot } = await trad();
    render(<Trad kalla={s} uid="anna" samtal={g} tid={rot.id} />);
    await screen.findByText("Jag kollar", { selector: "[data-bubbla] *" });
    await screen.findByRole("heading", { name: "Vem bokar lokalen?" });
    // Tråden är läst (svaret står där), och pennan står ändå inte.
    await waitFor(() => expect(screen.getByText("Vem bokar lokalen?", { selector: "[data-bubbla] *" })).toBeInTheDocument());
    expect(screen.queryByRole("button", { name: "Döp om" })).toBeNull();
  });

  it("⛔ OpsMeddelanden skickar arAdmin vidare till tråden", async () => {
    const { s, g, rot } = await trad();
    const { unmount } = render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="Alfa AB" medlemmar={MEDLEMMAR} valt={g.id} valtTrad={rot.id} arAdmin />);
    await screen.findByRole("button", { name: "Döp om" });
    unmount();
    render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="Alfa AB" medlemmar={MEDLEMMAR} valt={g.id} valtTrad={rot.id} />);
    await screen.findByText("Jag kollar", { selector: "[data-bubbla] *" });
    expect(screen.queryByRole("button", { name: "Döp om" })).toBeNull();
  });
});

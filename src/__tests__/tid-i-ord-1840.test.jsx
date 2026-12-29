import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OpsActivityDetail } from "../components/OpsActivity.jsx";
import { OpsHtmlDokument } from "../components/OpsHtmlDokument.jsx";
import { OpsKommentarer } from "../components/OpsKommentarer.jsx";
import { OpsMeddelanden } from "../components/OpsMeddelanden.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
import { Ursprungsrad } from "../components/Ursprungsrad.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";
import { formatNar } from "../lib/format.js";

/*
 * cllp/lifehub.app#1840, fel 6 och 7 i genomgången av hela appen: "2026-09-30 11:02" på en rad som en människa läser, och tekniken ovanför ett öppnat dokument.
 * ⛔ Klockan är ställd: i dag, i går och i år beror på den, och ett prov med riktig klocka hade blivit rött vid nästa årsskifte.
 */
const NU = Date.UTC(2026, 11, 29, 11, 0);
const MASKINTID = /\d{4}-\d{2}-\d{2}/;
const pa = (/** @type {string} */ sprak, /** @type {any} */ barn) => render(<OpsSprakProvider sprak={sprak}>{barn}</OpsSprakProvider>);

beforeEach(() => void vi.useFakeTimers({ now: NU, toFake: ["Date"] }));
afterEach(() => void vi.useRealTimers());

describe("formatNar med stampel", () => {
  const s = (/** @type {any} */ v, /** @type {any} */ val = {}) => formatNar(v, { stampel: true, ...val });

  it("i dag, i går och dagen, med klockslaget, på båda språken", () => {
    expect(s(Date.UTC(2026, 11, 29, 8, 5))).toBe("i dag 09:05");
    expect(s(Date.UTC(2026, 11, 28, 8, 5))).toBe("i går 09:05");
    expect(s(Date.UTC(2026, 10, 6, 12, 42))).toBe("6 nov 13:42");
    expect(s(Date.UTC(2026, 11, 28, 8, 5), { sprak: "en" })).toBe("yesterday 09:05");
    expect(s(Date.UTC(2026, 10, 6, 12, 42), { sprak: "en" })).toBe("6 Nov 13:42");
    expect(s(Date.UTC(2026, 11, 29, 8, 5), { utanIdag: true })).toBe("09:05");
  });

  it("årtalet står när det inte är i år", () => {
    expect(s(Date.UTC(2025, 10, 6, 12, 42))).toBe("6 nov 2025 13:42");
    expect(s(Date.UTC(2025, 10, 6, 12, 42), { sprak: "en" })).toBe("6 Nov 2025 13:42");
    // Nyårsafton sedd på nyårsdagen är i går, inte förra året.
    expect(s(Date.UTC(2026, 11, 31, 20, 0), { nu: Date.UTC(2027, 0, 1, 9, 0) })).toBe("i går 21:00");
  });

  it("dagen och klockslaget är svensk tid, vilken zon enheten än har", () => {
    expect(s(Date.UTC(2026, 11, 28, 23, 5))).toBe("i dag 00:05");
    expect(s(Date.UTC(2026, 6, 1, 12, 42))).toBe("1 juli 14:42");
    expect(s(Date.UTC(2026, 11, 28, 23, 5), { tidszon: "UTC" })).toBe("i går 23:05");
  });

  it("ett rent datum får inget klockslag, och en saknad tid är ingen nolla", () => {
    expect(s("2026-11-06")).toBe("6 nov");
    expect(s("2026-12-29")).toBe("i dag");
    expect(s(null)).toBe("-");
    expect(s({ toMillis: () => Date.UTC(2026, 10, 6, 12, 42) })).toBe("6 nov 13:42");
  });
});

describe("meddelandelistan", () => {
  const MEDLEMMAR = [
    { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
    { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" },
  ];
  /** Listan med ett samtal vars senaste meddelande har tiden `tid`. */
  const listan = async (/** @type {string} */ sprak, /** @type {number} */ tid) => {
    const kalla = /** @type {any} */ (createSamtalskalla({ kalla: createMemorySource({}), klocka: () => tid }));
    const g = await kalla.oppnaGrupp({ groupId: "g", uid: "anna" });
    await kalla.skicka(g.id, { text: "Ses vi?", av: "bo" });
    pa(sprak, <OpsMeddelanden kalla={kalla} uid="anna" groupId="g" gruppNamn="Gruppen" medlemmar={/** @type {any} */ (MEDLEMMAR)} />);
    await waitFor(() => expect(document.querySelector("[data-tid]")).not.toBeNull());
    return /** @type {HTMLElement} */ (document.querySelector("[data-tid]"));
  };

  it("säger samma sak som avdelaren inne i samtalet, inte 2026-09-30 11:02", async () => {
    expect(await listan("sv", Date.UTC(2026, 8, 30, 9, 2))).toHaveTextContent(/^För 3 månader sedan$/);
  });
  it("på engelska", async () => {
    expect(await listan("en", Date.UTC(2026, 8, 30, 9, 2))).toHaveTextContent(/^3 months ago$/);
  });
  it("i dag är det klockslaget, som förut", async () => {
    expect((await listan("sv", Date.UTC(2026, 11, 29, 8, 5))).textContent).toMatch(/^\d{2}:\d{2}$/);
  });
});

describe("andra rader som säger när något hände", () => {
  const skapad = "2026-09-10T08:00:00Z";
  const av = { uid: "u", namn: "Kim", typ: "manniska" };
  it("vem som skapade en post", () => {
    pa("sv", <Ursprungsrad skapadAv={av} skapad={skapad} skapadAvEtikett="Skapad av" iModulEtikett="i" franModulEtikett="Från" sprak="sv" komponent="Prov" />);
    expect(screen.getByText(/Skapad av/)).toHaveTextContent("Skapad av Kim, 10 sep 10:00");
    expect(document.body.textContent).not.toMatch(MASKINTID);
  });
  it("en kommentar, på engelska", () => {
    pa("en", <OpsKommentarer kommentarer={[{ id: "k", text: "Hej", skapad: "2026-12-28T08:00:00Z", skapadAv: av }]} onSkriv={() => {}} />);
    expect(screen.getByText("yesterday 09:00")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(MASKINTID);
  });
  it("en händelse i aktiviteten", () => {
    pa("sv", <OpsActivityDetail handelse={{ id: "1", nar: "2026-12-28T08:00:00Z", rubrik: "Hämtade" }} slagord="Jobb" />);
    expect(screen.getByText("i går 09:00")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(MASKINTID);
  });
});

describe("raden ovanför ett öppnat dokument", () => {
  const raden = (/** @type {string} */ sprak, /** @type {any} */ p = {}) => {
    pa(sprak, <OpsHtmlDokument html="<p>Hej</p>" namn="karta.html" {...p} />);
    return /** @type {HTMLElement} */ (document.querySelector("[data-html-dokument-markning]"));
  };
  it("är kort och utan teknik, och varningen om lösenordet står kvar synlig", () => {
    const p = raden("sv", { skapadAv: { uid: "u", namn: "Kim", typ: "manniska" } });
    expect(p.textContent).toBe("Du läser filen karta.html från Kim. Skriv aldrig in ditt lösenord här.");
    expect(p).toBeVisible();
    expect(p.className).not.toMatch(/sr-only|hidden|truncate/);
  });
  it("utan uppladdare, och på engelska", () => {
    expect(raden("en").textContent).toBe("You are viewing the file karta.html. Never enter your password here.");
  });
  it("⛔ avskärmningen är orörd", () => {
    raden("sv");
    expect(document.querySelector("iframe")?.getAttribute("sandbox")).toBe("allow-scripts allow-modals");
  });
});

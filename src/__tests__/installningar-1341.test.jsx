import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { OpsInstallningar, OpsInstallningslankar } from "../components/OpsInstallningar.jsx";

/**
 * Gruppens inställningar som en kort lista med en sida per del (0.323.0, cllp/lifehub.app#1341, CP 2026-12-15: "Bygg båda").
 *
 * ⛔ PROVEN MÄTER BETEENDET SOM BESLUTET KRÄVER: raden säger läget och panelen förklarar (två olika texter, inte samma två gånger), Bjud in står vid
 * panelens rubrik, de farliga åtgärderna står under listan och väntar på sitt löfte, och Verktyg är riktiga länkar. Utseendet (luft, inga streck)
 * mäts i appens webbläsarprov, eftersom jsdom inte kör CSS.
 */

function forvantaKrasch(kor, meddelande) {
  const tyst = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    expect(kor).toThrow(meddelande);
  } finally {
    tyst.mockRestore();
  }
}

const SEKTIONER = [
  { id: "gruppen", rubrik: "Gruppen", sammanfattning: "Namn, ikon och färg", innehall: <p>Formuläret</p> },
  {
    id: "medlemmar",
    rubrik: "Medlemmar",
    sammanfattning: "1 medlem · Bjud in",
    beskrivning: "Roller och ägarskap.",
    atgard: <button type="button">Bjud in</button>,
    innehall: <p>Listan</p>,
  },
];

describe("OpsInstallningar, 0.323.0", () => {
  it("raden visar sammanfattningen, panelen beskrivningen, och de står inte på varandras plats", () => {
    const { rerender } = render(<OpsInstallningar sektioner={SEKTIONER} vald={null} onValj={() => {}} />);
    const rad = screen.getByRole("button", { name: /^Medlemmar/ });
    expect(rad.textContent).toContain("1 medlem · Bjud in");
    expect(rad.textContent).not.toContain("Roller och ägarskap.");
    rerender(<OpsInstallningar sektioner={SEKTIONER} vald="medlemmar" onValj={() => {}} />);
    const panel = document.querySelector("[data-installningspanel='medlemmar']");
    expect(panel?.textContent).toContain("Roller och ägarskap.");
    expect(panel?.textContent).not.toContain("1 medlem · Bjud in");
  });

  it("utan sammanfattning står beskrivningen i raden, som före 0.323.0", () => {
    render(<OpsInstallningar sektioner={[{ id: "a", rubrik: "A", beskrivning: "Förklaringen", innehall: <p>x</p> }]} vald={null} onValj={() => {}} />);
    expect(screen.getByRole("button", { name: /^A/ }).textContent).toContain("Förklaringen");
  });

  it("åtgärden står i panelens rubrikrad och bara när delen är öppen", () => {
    const { rerender } = render(<OpsInstallningar sektioner={SEKTIONER} vald={null} onValj={() => {}} />);
    expect(screen.queryByRole("button", { name: "Bjud in" })).toBeNull();
    rerender(<OpsInstallningar sektioner={SEKTIONER} vald="medlemmar" onValj={() => {}} />);
    const knapp = screen.getByRole("button", { name: "Bjud in" });
    expect(knapp.closest("header")).toBeTruthy();
    expect(knapp.closest("[data-panelatgard]")).toBeTruthy();
  });

  it("tillbakaTill står ovanför sidans rubrik och anropas", () => {
    const tillbaka = vi.fn();
    render(<OpsInstallningar sektioner={SEKTIONER} vald={null} onValj={() => {}} tillbakaTill={{ etikett: "Kulturrum", onClick: tillbaka }} />);
    fireEvent.click(screen.getByRole("button", { name: "Kulturrum" }));
    expect(tillbaka).toHaveBeenCalledTimes(1);
  });

  it("de farliga åtgärderna står under listan, utanför den, och ett tryck anropar dem", () => {
    const lamna = vi.fn();
    render(<OpsInstallningar sektioner={SEKTIONER} vald={null} onValj={() => {}} farliga={[{ id: "lamna", etikett: "Lämna gruppen", onValj: lamna }]} />);
    const knapp = screen.getByRole("button", { name: "Lämna gruppen" });
    // ⛔ Inte en av sektionerna: den öppnar ingen panel, och den står inte i listans navigering.
    expect(knapp.closest("nav")).toBeNull();
    expect(knapp.closest("[data-installningar-farliga]")).toBeTruthy();
    fireEvent.click(knapp);
    expect(lamna).toHaveBeenCalledTimes(1);
  });

  it("ett löfte ur onValj gör raden upptagen tills det är klart, och ett avslag släpper den", async () => {
    let avsla = () => {};
    const onValj = vi.fn(
      () =>
        new Promise((_, nej) => {
          avsla = nej;
        }),
    );
    render(<OpsInstallningar sektioner={SEKTIONER} vald={null} onValj={() => {}} farliga={[{ id: "radera", etikett: "Fortsätt radera", onValj }]} />);
    const knapp = screen.getByRole("button", { name: "Fortsätt radera" });
    fireEvent.click(knapp);
    expect(knapp.getAttribute("aria-busy")).toBe("true");
    // Dubbeltryck medan den väntar gör ingenting.
    fireEvent.click(knapp);
    expect(onValj).toHaveBeenCalledTimes(1);
    await act(async () => {
      avsla(new Error("nej"));
      await Promise.resolve();
    });
    expect(knapp.getAttribute("aria-busy")).toBeNull();
  });

  it("en avstängd farlig åtgärd säger varför och gör ingenting", () => {
    render(<OpsInstallningar sektioner={SEKTIONER} vald={null} onValj={() => {}} farliga={[{ id: "radera", etikett: "Radera gruppen", avstangd: true, beskrivning: "Hemgruppen kan inte raderas." }]} />);
    const knapp = screen.getByRole("button", { name: "Radera gruppen" });
    expect(knapp.getAttribute("aria-disabled")).toBe("true");
    expect(document.getElementById(/** @type {string} */ (knapp.getAttribute("aria-describedby")))?.textContent).toBe("Hemgruppen kan inte raderas.");
  });

  it("vägrar en farlig åtgärd utan onValj, och en avstängd utan skäl", () => {
    forvantaKrasch(() => render(<OpsInstallningar sektioner={SEKTIONER} vald={null} onValj={() => {}} farliga={[{ id: "x", etikett: "X" }]} />), /saknar onValj/);
    forvantaKrasch(() => render(<OpsInstallningar sektioner={SEKTIONER} vald={null} onValj={() => {}} farliga={[{ id: "x", etikett: "X", avstangd: true }]} />), /utan beskrivning/);
  });
});

describe("OpsInstallningslankar", () => {
  const RADER = [
    { id: "ekonomi", rubrik: "Ekonomi", beskrivning: "Hämta banken varje dag 06:15", href: "/ekonomi?lage=installningar" },
    { id: "inkorg", rubrik: "Inkorg", href: "/inkorg?lage=installningar" },
  ];

  it("varje rad är en länk till sin sida, med sammanfattningen i länken", () => {
    render(<OpsInstallningslankar rader={RADER} ariaLabel="Verktygen" />);
    const lank = screen.getByRole("link", { name: /^Ekonomi/ });
    expect(lank.getAttribute("href")).toBe("/ekonomi?lage=installningar");
    expect(lank.textContent).toContain("Hämta banken varje dag 06:15");
    expect(screen.getByRole("navigation", { name: "Verktygen" })).toBeTruthy();
  });

  it("onNavigate får adressen och händelsen, så att appen kan byta sida utan omladdning", () => {
    const navigera = vi.fn((_, e) => e.preventDefault());
    render(<OpsInstallningslankar rader={RADER} ariaLabel="Verktygen" onNavigate={navigera} />);
    fireEvent.click(screen.getByRole("link", { name: /^Inkorg/ }));
    expect(navigera).toHaveBeenCalledWith("/inkorg?lage=installningar", expect.anything());
  });

  it("en tom lista säger det, och utan tom vägras den", () => {
    render(<OpsInstallningslankar rader={[]} ariaLabel="Verktygen" tom="Inga verktyg är påslagna." />);
    expect(screen.getByText("Inga verktyg är påslagna.")).toBeTruthy();
    forvantaKrasch(() => render(<OpsInstallningslankar rader={[]} ariaLabel="Verktygen" />), /tom saknas/);
  });

  it("vägrar en rad utan mål", () => {
    forvantaKrasch(() => render(<OpsInstallningslankar rader={[{ id: "a", rubrik: "A" }]} ariaLabel="Verktygen" />), /id, rubrik och href/);
  });
});

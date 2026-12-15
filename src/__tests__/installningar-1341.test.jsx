import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, act, waitFor, within } from "@testing-library/react";
import { OpsInstallningar, OpsInstallningslankar } from "../components/OpsInstallningar.jsx";

/**
 * Gruppens inställningar som en kort lista med en sida per del (0.326.0, cllp/lifehub.app#1341, CP 2026-12-15: "Bygg båda").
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

describe("OpsInstallningar, 0.326.0", () => {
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

  it("utan sammanfattning står beskrivningen i raden, som före 0.326.0", () => {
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
    // ⛔ Rubriken är ett direkt barn till header även med en åtgärd bredvid: skalets mätning läser nivån med `header > h*`.
    const header = /** @type {HTMLElement} */ (knapp.closest("header"));
    expect(header.querySelector(":scope > :is(h1, h2, h3, h4, h5, h6)")?.textContent).toBe("Medlemmar");
  });

  it("tillbakaTill står före sidans rubrik i dokumentet, och ett tryck anropar den", () => {
    const tillbaka = vi.fn();
    render(<OpsInstallningar sektioner={SEKTIONER} vald={null} onValj={() => {}} tillbakaTill={{ etikett: "Kulturrum", onClick: tillbaka }} />);
    const knapp = screen.getByRole("button", { name: "Kulturrum" });
    const rubrik = screen.getByRole("heading", { name: "Inställningar" });
    // ⛔ Ordningen: pilen står ovanför rubriken, inte efter listan.
    expect(knapp.compareDocumentPosition(rubrik) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(knapp);
    expect(tillbaka).toHaveBeenCalledTimes(1);
  });

  it("en tom sammanfattning faller tillbaka på beskrivningen", () => {
    render(<OpsInstallningar sektioner={[{ id: "a", rubrik: "A", sammanfattning: "", beskrivning: "Förklaringen", innehall: <p>x</p> }]} vald={null} onValj={() => {}} />);
    expect(screen.getByRole("button", { name: /^A/ }).textContent).toContain("Förklaringen");
  });

  it("de farliga åtgärderna står under listan, utanför den, och oppnarBekraftelse anropar appens egen bekräftelse", () => {
    const lamna = vi.fn();
    render(<OpsInstallningar sektioner={SEKTIONER} vald={null} onValj={() => {}} farliga={[{ id: "lamna", etikett: "Lämna gruppen", oppnarBekraftelse: true, onValj: lamna }]} />);
    const knapp = screen.getByRole("button", { name: "Lämna gruppen" });
    // ⛔ Inte en av sektionerna: den öppnar ingen panel, och den står inte i listans navigering.
    expect(knapp.closest("nav")).toBeNull();
    expect(knapp.closest("[data-installningar-farliga]")).toBeTruthy();
    expect(knapp.getAttribute("aria-haspopup")).toBe("dialog");
    fireEvent.click(knapp);
    expect(lamna).toHaveBeenCalledTimes(1);
  });

  /** En farlig åtgärd med ramverkets bekräftelse, och ett löfte provet styr. */
  const medBekraftelse = () => {
    /** @type {{ ja: (v?: unknown) => void, nej: (e: unknown) => void }} */
    const svar = { ja: () => {}, nej: () => {} };
    const onValj = vi.fn(
      () =>
        new Promise((ja, nej) => {
          svar.ja = ja;
          svar.nej = nej;
        }),
    );
    render(
      <OpsInstallningar
        sektioner={SEKTIONER}
        vald={null}
        onValj={() => {}}
        farliga={[{ id: "radera", etikett: "Fortsätt radera", onValj, bekrafta: { titel: "Fortsätt radera gruppen", text: "Raderingen tar vid där den slutade.", knapp: "Fortsätt", vantar: "Raderar…" } }]}
      />,
    );
    return { onValj, svar };
  };

  it("⛔ en farlig åtgärd körs aldrig på ett tryck: raden öppnar bekräftelsen, och onValj körs först från dess knapp", async () => {
    const { onValj } = medBekraftelse();
    fireEvent.click(screen.getByRole("button", { name: "Fortsätt radera" }));
    expect(onValj).not.toHaveBeenCalled();
    const dialog = await screen.findByRole("dialog", { name: "Fortsätt radera gruppen" });
    expect(within(dialog).getByText("Raderingen tar vid där den slutade.")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Fortsätt" }));
    expect(onValj).toHaveBeenCalledTimes(1);
  });

  it("⛔ två tryck i samma tick kör åtgärden en gång (spärren är OpsButtons, i en ref)", async () => {
    const { onValj } = medBekraftelse();
    fireEvent.click(screen.getByRole("button", { name: "Fortsätt radera" }));
    const knapp = within(await screen.findByRole("dialog")).getByRole("button", { name: "Fortsätt" });
    act(() => {
      fireEvent.click(knapp);
      fireEvent.click(knapp);
    });
    expect(onValj).toHaveBeenCalledTimes(1);
  });

  it("medan den väntar säger knappen vad som pågår, också för en skärmläsare, och dialogen stängs när löftet uppfylls", async () => {
    const { svar } = medBekraftelse();
    fireEvent.click(screen.getByRole("button", { name: "Fortsätt radera" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Fortsätt" }));
    const vantande = await within(dialog).findByRole("button", { busy: true });
    expect(vantande.getAttribute("aria-busy")).toBe("true");
    expect(vantande.textContent).toContain("Raderar…");
    // Dialogen går inte att stänga medan den väntar.
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeTruthy();
    await act(async () => {
      svar.ja();
      await Promise.resolve();
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("ett avslag står i dialogen och knappen blir ledig igen", async () => {
    const { svar, onValj } = medBekraftelse();
    fireEvent.click(screen.getByRole("button", { name: "Fortsätt radera" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Fortsätt" }));
    await act(async () => {
      svar.nej(new Error("Servern sa nej."));
      await Promise.resolve();
    });
    expect((await within(dialog).findByRole("alert")).textContent).toBe("Servern sa nej.");
    await waitFor(() => expect(within(dialog).getByRole("button", { name: "Fortsätt" }).getAttribute("aria-busy")).toBeNull());
    fireEvent.click(within(dialog).getByRole("button", { name: "Fortsätt" }));
    expect(onValj).toHaveBeenCalledTimes(2);
  });

  it("en avstängd farlig åtgärd säger varför och anropar inte onValj vid tryck", () => {
    const onValj = vi.fn();
    render(<OpsInstallningar sektioner={SEKTIONER} vald={null} onValj={() => {}} farliga={[{ id: "radera", etikett: "Radera gruppen", avstangd: true, beskrivning: "Hemgruppen kan inte raderas.", onValj }]} />);
    const knapp = screen.getByRole("button", { name: "Radera gruppen" });
    expect(knapp.getAttribute("aria-disabled")).toBe("true");
    expect(document.getElementById(/** @type {string} */ (knapp.getAttribute("aria-describedby")))?.textContent).toBe("Hemgruppen kan inte raderas.");
    fireEvent.click(knapp);
    expect(onValj).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("vägrar en farlig åtgärd utan onValj, utan bekräftelse, med båda sorterna, med ofullständig bekrafta, avstängd utan skäl och dubbla id", () => {
    const rita = (/** @type {any[]} */ farliga) => () => render(<OpsInstallningar sektioner={SEKTIONER} vald={null} onValj={() => {}} farliga={farliga} />);
    const b = { titel: "T", text: "X", knapp: "K", vantar: "V…" };
    forvantaKrasch(rita([{ id: "x", etikett: "X", oppnarBekraftelse: true }]), /saknar onValj/);
    forvantaKrasch(rita([{ id: "x", etikett: "X", onValj: () => {} }]), /körs aldrig på ett tryck/);
    forvantaKrasch(rita([{ id: "x", etikett: "X", onValj: () => {}, oppnarBekraftelse: true, bekrafta: b }]), /körs aldrig på ett tryck/);
    forvantaKrasch(rita([{ id: "x", etikett: "X", onValj: () => {}, bekrafta: { titel: "T", text: "X", knapp: "K" } }]), /vantar/);
    forvantaKrasch(rita([{ id: "x", etikett: "X", avstangd: true }]), /utan beskrivning/);
    forvantaKrasch(rita([{ id: "x", etikett: "X", oppnarBekraftelse: true, onValj: () => {} }, { id: "x", etikett: "Y", oppnarBekraftelse: true, onValj: () => {} }]), /två farliga åtgärder/);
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

  it("vägrar en rad utan mål, och två rader med samma id", () => {
    forvantaKrasch(() => render(<OpsInstallningslankar rader={[{ id: "a", rubrik: "A" }]} ariaLabel="Verktygen" />), /id, rubrik och href/);
    forvantaKrasch(() => render(<OpsInstallningslankar rader={[RADER[0], { ...RADER[1], id: "ekonomi" }]} ariaLabel="Verktygen" />), /samma id/);
  });

  it("i en panel ritas inget eget kort, utanför en panel är listan ett kort", () => {
    const { unmount } = render(<OpsInstallningslankar rader={RADER} ariaLabel="Verktygen" />);
    const utanfor = /** @type {HTMLElement} */ (document.querySelector("[data-installningslankar]"));
    expect(utanfor.className).toContain("bg-surface");
    unmount();
    render(<OpsInstallningar sektioner={[{ id: "verktyg", rubrik: "Verktyg", innehall: <OpsInstallningslankar rader={RADER} ariaLabel="Verktygen" /> }]} vald="verktyg" onValj={() => {}} />);
    const inuti = /** @type {HTMLElement} */ (document.querySelector("[data-installningslankar]"));
    expect(inuti.className).not.toContain("bg-surface");
  });
});

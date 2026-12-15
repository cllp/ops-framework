import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { OpsBottomNav } from "../components/OpsBottomNav.jsx";
import { OpsAppShell } from "../components/OpsAppShell.jsx";

const NAV = [
  { href: "/idag", label: "Idag", icon: <svg aria-hidden="true" /> },
  { href: "/kalender", label: "Kalender", icon: <svg aria-hidden="true" /> },
  { href: "/verktyg", label: "Verktyg", icon: <svg aria-hidden="true" /> },
];

describe("flytande bottenkapsel, CP:s beslut i #1313", () => {
  it("behåller tre destinationer i kapseln och samma mikrofon som en separat knapp", () => {
    const navigera = vi.fn((href, event) => event.preventDefault());
    const tala = vi.fn();
    render(<OpsBottomNav flytande utanMeny nav={NAV} activeHref="/kalender" onNavigate={navigera} primaryAction={{ label: "Fråga agenten", onClick: tala, icon: <svg aria-hidden="true" />, talk: { lage: "vila" } }} />);
    const rad = screen.getByRole("navigation", { name: "Snabbnavigering" });
    const kapsel = rad.querySelector("[data-flytande-kapsel]");
    expect(kapsel).not.toBeNull();
    expect(within(kapsel).getAllByRole("link").map((el) => el.getAttribute("href"))).toEqual(NAV.map((el) => el.href));
    expect(within(kapsel).getByRole("link", { name: "Kalender" })).toHaveAttribute("aria-current", "page");
    const mikrofon = within(rad).getByRole("button", { name: "Fråga agenten" });
    expect(kapsel.contains(mikrofon)).toBe(false);
    fireEvent.click(mikrofon);
    expect(tala).toHaveBeenCalledTimes(1);
    fireEvent.click(within(kapsel).getByRole("link", { name: "Idag" }));
    expect(navigera.mock.calls[0][0]).toBe("/idag");
    expect(within(rad).queryByRole("button", { name: "Meny" })).toBeNull();
  });

  it("behåller befintlig rad och Meny när flytande läge inte valts", () => {
    render(<OpsBottomNav nav={NAV} activeHref="/idag" />);
    expect(screen.getByRole("button", { name: "Meny" })).toBeInTheDocument();
    expect(document.querySelector("[data-flytande-kapsel]")).toBeNull();
  });
});


describe("Meny-ikonen och profilraden, cllp/lifehub.app#1343", () => {
  it("toppkapseln har Meny-ikonen och inte profilbilden, och samma meny öppnas utan en andra Meny-knapp i botten", async () => {
    const aktivitet = vi.fn();
    render(<OpsAppShell flytandeNavigering profilInnehall={<span>CP</span>} profilNamn="Claes Philip" onProfil={vi.fn()} brand="LifeHub" fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }} moduler={[]} activeHref="/idag" meny={{ sektioner: [[{ key: "aktivitet", etikett: "Aktivitet", onClick: aktivitet }]], onLoggaUt: vi.fn() }}><p>Innehåll</p></OpsAppShell>);
    const knapp = screen.getByRole("button", { name: "Meny", exact: true });
    const kapsel = document.querySelector("[data-ops-toppkapsel]");
    expect(kapsel).not.toBeNull();
    expect(kapsel.contains(knapp)).toBe(true);
    // Ikonen, inte profilbilden: inget märke i knappen, och den sitter sist i kapseln.
    expect(within(knapp).queryByText("CP")).toBeNull();
    expect(knapp.querySelector("svg.lucide-menu")).not.toBeNull();
    expect(kapsel.querySelector("button:last-of-type")).toBe(knapp);
    // Samma klass på alla bredder: ingen `hidden` som gömmer den på telefonen eller datorn.
    expect(knapp.className).not.toMatch(/(^|\s)hidden(\s|$)/);
    expect(screen.getAllByRole("button", { name: "Meny", exact: true })).toHaveLength(1);
    expect(document.querySelector("[data-flytande-kapsel]")).not.toBeNull();
    fireEvent.click(knapp);
    const meny = await screen.findByRole("dialog", { name: "Meny" });
    fireEvent.click(within(meny).getByText("Aktivitet"));
    await waitFor(() => expect(aktivitet).toHaveBeenCalledTimes(1));
  });

  it("överst i menyn står profilbilden och namnet, och ett tryck stänger menyn och öppnar profilen", async () => {
    const profil = vi.fn();
    render(<OpsAppShell flytandeNavigering profilInnehall={<span data-testid="marke">CP</span>} profilNamn="Claes Philip" onProfil={profil} fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }} moduler={[]} activeHref="/idag" meny={{ sektioner: [[{ key: "aktivitet", etikett: "Aktivitet", onClick: vi.fn() }]], onLoggaUt: vi.fn() }}><p>Innehåll</p></OpsAppShell>);
    fireEvent.click(screen.getByRole("button", { name: "Meny", exact: true }));
    const meny = await screen.findByRole("dialog", { name: "Meny" });
    const rad = within(meny).getByRole("button", { name: "Claes Philip, Min profil" });
    expect(rad).toHaveAttribute("data-ops-profilrad");
    expect(within(rad).getByTestId("marke")).toBeInTheDocument();
    expect(within(rad).getByText("Claes Philip")).toBeInTheDocument();
    // Raden står först, före appens rader, och rubriken "Meny" står inte ovanför den.
    const knappar = within(meny).getAllByRole("button");
    expect(knappar[0]).toBe(rad);
    expect(within(meny).queryByRole("heading", { name: "Meny" })).toBeNull();
    expect(within(meny).queryByText("Min profil")).toBeNull();
    fireEvent.click(rad);
    await waitFor(() => expect(profil).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Meny" })).toBeNull());
  });

  it("raden och panelen heter Menu och My profile på engelska", async () => {
    render(<OpsAppShell sprak="en" flytandeNavigering profilInnehall={<span>CP</span>} profilNamn="Claes Philip" onProfil={vi.fn()} fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }} moduler={[]} activeHref="/idag" meny={{ sektioner: [], onLoggaUt: vi.fn() }}><p>Content</p></OpsAppShell>);
    fireEvent.click(screen.getByRole("button", { name: "Menu", exact: true }));
    const meny = await screen.findByRole("dialog", { name: "Menu" });
    expect(within(meny).getByRole("button", { name: "Claes Philip, My profile" })).toBeInTheDocument();
  });

  it("i en undervy står rubrikraden med tillbakapilen i stället för profilraden", async () => {
    render(<OpsAppShell flytandeNavigering profilInnehall={<span>CP</span>} profilNamn="Claes Philip" onProfil={vi.fn()} fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }} moduler={[]} activeHref="/idag" meny={{ sektioner: [[{ key: "utseende", etikett: "Utseende", undervy: <p>Välj läge</p> }]], onLoggaUt: vi.fn() }}><p>Innehåll</p></OpsAppShell>);
    fireEvent.click(screen.getByRole("button", { name: "Meny", exact: true }));
    const meny = await screen.findByRole("dialog", { name: "Meny" });
    fireEvent.click(within(meny).getByText("Utseende"));
    expect(await within(meny).findByText("Välj läge")).toBeInTheDocument();
    expect(within(meny).getByRole("heading", { name: "Utseende" })).toBeInTheDocument();
    expect(within(meny).queryByRole("button", { name: /Min profil/ })).toBeNull();
  });

  it("vägrar flytande läge utan profilNamn eller onProfil, så att profilen inte blir en död rad", () => {
    const fel = vi.spyOn(console, "error").mockImplementation(() => {});
    const bas = { flytandeNavigering: true, profilInnehall: <span>CP</span>, fasta: { idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }, moduler: [], activeHref: "/idag", meny: { sektioner: [], onLoggaUt: vi.fn() } };
    expect(() => render(<OpsAppShell {...bas} profilNamn="Claes Philip"><p /></OpsAppShell>)).toThrow(/onProfil/);
    expect(() => render(<OpsAppShell {...bas} profilNamn="  " onProfil={vi.fn()}><p /></OpsAppShell>)).toThrow(/profilNamn/);
    fel.mockRestore();
  });
});


describe("Verktyg i det flytande skalet", () => {
  it("öppnar samma verktygsblad även när Skapa använder snabbmenyn", async () => {
    const navigera = vi.fn((_href, event) => event?.preventDefault?.());
    render(<OpsAppShell flytandeNavigering snabbmenyer profilInnehall={<span>CP</span>} profilNamn="Claes Philip" onProfil={vi.fn()} brand="LifeHub" fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }} moduler={[]} activeHref="/idag" onNavigate={navigera} apparArk={{ moduler: [], grupp: { moduler: [] }, farAndra: false }} meny={{ sektioner: [], onLoggaUt: vi.fn() }}><p>Innehåll</p></OpsAppShell>);
    const botten = screen.getByRole("navigation", { name: "Snabbnavigering" });
    fireEvent.click(within(botten).getByRole("button", { name: "Verktyg", exact: true }));
    const blad = await screen.findByRole("dialog", { name: "Verktyg" });
    expect(blad).toHaveAttribute("data-appar-ark");
    expect(navigera).not.toHaveBeenCalled();
  });
});

describe("personens fästa verktyg", () => {
  it("låter en medlem anpassa sitt eget val utan att skriva gruppens installationer", async () => {
    const spara = vi.fn();
    const gruppOrdning = vi.fn();
    const poster = Array.from({ length: 7 }, (_, i) => ({ href: `/verktyg-${i}`, label: `Verktyg ${i}`, icon: <svg aria-hidden="true" /> }));
    render(<OpsAppShell flytandeNavigering snabbmenyer profilInnehall={<span>CP</span>} profilNamn="Claes Philip" onProfil={vi.fn()} personligaVerktyg={{ omfattning: "u1|g1", poster, valda: [poster[0].href], ordning: [], onSpara: spara }} brand="LifeHub" fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }} moduler={[]} activeHref="/idag" apparArk={{ moduler: [], grupp: { moduler: [] }, farAndra: false, onOrdning: gruppOrdning }} meny={{ sektioner: [], onLoggaUt: vi.fn() }}><p>Innehåll</p></OpsAppShell>);
    expect(within(document.querySelector("[data-ops-toppkapsel]")).getByRole("link", { name: "Verktyg 0" })).toBeInTheDocument();
    const botten = screen.getByRole("navigation", { name: "Snabbnavigering" });
    fireEvent.click(within(botten).getByRole("button", { name: "Verktyg", exact: true }));
    const blad = await screen.findByRole("dialog", { name: "Verktyg" });
    fireEvent.click(within(blad).getByRole("button", { name: "Anpassa", exact: true }));
    expect(within(blad).queryByRole("button", { name: "Byt ordning" })).toBeNull();
    for (let i = 1; i < 6; i += 1) fireEvent.click(within(blad).getByRole("checkbox", { name: `Verktyg ${i}` }));
    expect(within(blad).getByRole("checkbox", { name: "Verktyg 6" })).toBeDisabled();
    fireEvent.click(within(blad).getByRole("button", { name: "Flytta upp: Verktyg 1" }));
    fireEvent.click(within(blad).getByRole("button", { name: "Spara", exact: true }));
    await waitFor(() => expect(spara).toHaveBeenCalledWith({ valda: ["/verktyg-1", "/verktyg-0", "/verktyg-2", "/verktyg-3", "/verktyg-4", "/verktyg-5"], ordning: ["/verktyg-1", "/verktyg-0", "/verktyg-2", "/verktyg-3", "/verktyg-4", "/verktyg-5", "/verktyg-6"] }));
    expect(gruppOrdning).not.toHaveBeenCalled();
  });
});

describe("rader utan kortyta", () => {
  it("behåller läsning och försenatord när den rundade kortytan tas bort", async () => {
    const { OpsEventList } = await import("../components/OpsEventList.jsx");
    render(<OpsEventList rader events={[{ id: "prov", title: "Betala fakturan", daysLeft: -1, details: <p>Underlaget finns här</p> }]} />);
    expect(screen.getByText("Försenat")).toBeInTheDocument();
    // ⛔ 0.327.0 (lifehub.app#1346): raden är en `OpsListrad`, utan kortyta runt sig, och pilen fäller ut detaljerna på plats.
    const rad = screen.getByText("Betala fakturan").closest("li");
    expect(rad).toHaveAttribute("data-listrad");
    expect(rad.className).not.toMatch(/radius-card|bg-raised/);
    fireEvent.click(within(rad).getByRole("button", { name: "Visa detaljer för Betala fakturan" }));
    expect(screen.getByText("Underlaget finns här")).toBeInTheDocument();
  });
});

it("byter från Verktyg till profilmenyn utan att lämna två blad öppna", async () => {
  render(<OpsAppShell flytandeNavigering snabbmenyer profilInnehall={<span>CP</span>} profilNamn="Claes Philip" onProfil={vi.fn()} fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }} moduler={[]} activeHref="/idag" apparArk={{ moduler: [], grupp: { moduler: [] }, farAndra: false }} meny={{ sektioner: [], onLoggaUt: vi.fn() }}><p>Innehåll</p></OpsAppShell>);
  fireEvent.click(within(screen.getByRole("navigation", { name: "Snabbnavigering" })).getByRole("button", { name: "Verktyg", exact: true }));
  await screen.findByRole("dialog", { name: "Verktyg" });
  fireEvent.click(document.querySelector('[data-ops-toppkapsel] button[aria-label="Meny"]'));
  await waitFor(() => expect(document.querySelector("[data-appar-ark]")).toBeNull());
  expect(await screen.findByRole("button", { name: "Logga ut", exact: true })).toBeInTheDocument();
});

it("stänger Skapa-snabbmenyn när profilen öppnas", async () => {
  const inspelare = { starta: vi.fn(async () => {}), stoppa: vi.fn(async () => ({ blob: new Blob(["a"], { type: "audio/webm" }), mimeType: "audio/webm", sekunder: 1 })), kasta: vi.fn(), niva: () => 0 };
  render(<OpsAppShell flytandeNavigering snabbmenyer profilInnehall={<span>CP</span>} profilNamn="Claes Philip" onProfil={vi.fn()} fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }} moduler={[]} activeHref="/idag" flytandeSkapa={["/idag"]} talk={{ onTalk: vi.fn(), inspelare }} skapa={{ arende: () => null, lage: "g" }} meny={{ sektioner: [], onLoggaUt: vi.fn() }}><p>Innehåll</p></OpsAppShell>);
  fireEvent.click(document.querySelector("[data-ops-flytande-skapa]"));
  await screen.findByRole("dialog", { name: "Skapa", exact: true });
  fireEvent.click(document.querySelector('[data-ops-toppkapsel] button[aria-label="Meny"]'));
  await waitFor(() => expect(document.querySelector('[data-ops-snabbmeny="skapa"]')).toBeNull());
  expect(await screen.findByRole("button", { name: "Logga ut", exact: true })).toBeInTheDocument();
});

describe("plusset står i toppkapseln från 768 px på varje sida, cllp/lifehub.app#1343", () => {
  const inspelare = () => ({ starta: vi.fn(async () => {}), stoppa: vi.fn(async () => ({ blob: new Blob(["a"], { type: "audio/webm" }), mimeType: "audio/webm", sekunder: 1 })), kasta: vi.fn(), niva: () => 0 });
  /** @param {{ activeHref: string, snabbmenyer?: boolean }} p */
  const rita = ({ activeHref, snabbmenyer = false }) => render(<OpsAppShell flytandeNavigering snabbmenyer={snabbmenyer} profilInnehall={<span>CP</span>} profilNamn="Claes Philip" onProfil={vi.fn()} fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }} moduler={[]} activeHref={activeHref} flytandeSkapa={["/idag"]} talk={{ onTalk: vi.fn(), inspelare: inspelare() }} skapa={{ arende: () => null, lage: "g" }} meny={{ sektioner: [], onLoggaUt: vi.fn() }}><p>Innehåll</p></OpsAppShell>);
  const toppensPlus = () => /** @type {HTMLElement} */ (document.querySelector("[data-ops-toppkapsel] [data-ops-skapa-knapp], [data-ops-toppkapsel] button[aria-label='Skapa']"));

  for (const snabbmenyer of [false, true]) {
    it(`på en sida med den flytande knappen: plusset står i toppen från md och den flytande knappen bara på telefonen (snabbmenyer ${snabbmenyer})`, () => {
      rita({ activeHref: "/idag", snabbmenyer });
      const topp = toppensPlus();
      expect(topp).not.toBeNull();
      // Under md göms toppens plus (den flytande står i dess ställe), från md syns det.
      expect(topp.className).toMatch(/(^|\s)hidden(\s|$)/);
      expect(topp.className).toContain("md:inline-flex");
      const flytande = /** @type {HTMLElement} */ (document.querySelector("[data-ops-flytande-skapa]"));
      expect(flytande).not.toBeNull();
      // Telefonens: aldrig på dator, och ingen egen placering från md.
      expect(flytande.className).toContain("md:hidden");
      expect(flytande.className).not.toMatch(/md:bottom-/);
    });
  }

  it("på en sida utan den flytande knappen står plusset i toppen från md, på samma plats", () => {
    rita({ activeHref: "/kalender" });
    const topp = toppensPlus();
    expect(topp).not.toBeNull();
    expect(topp.className).toContain("md:inline-flex");
    expect(document.querySelector("[data-ops-flytande-skapa]")).toBeNull();
  });

  it("mikrofonen nere till höger finns kvar på dator", () => {
    rita({ activeHref: "/idag" });
    const mikrofon = document.querySelector("[data-ops-flytande-talk]");
    expect(mikrofon).not.toBeNull();
    expect(mikrofon.className).toContain("md:block");
  });
});

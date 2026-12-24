import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OpsAppShell, useOppnaSkapa } from "../components/OpsAppShell.jsx";
import { OpsCalendar } from "../components/OpsCalendar.jsx";
import { OpsKalendrar } from "../components/OpsKalendrar.jsx";
import { OpsSkapaI } from "../components/OpsSkapaI.jsx";
import { OpsSkapaPanel } from "../components/OpsSkapaPanel.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
import { byggGruppkalender, byggMinKalender } from "../lib/kalendrar.js";

/*
 * Svenska som stod fast på engelska (cllp/lifehub.app#1457), och agentens ikon som krympte till en prick (cllp/lifehub.app#1703).
 * Gruppens och kalendrarnas namn är data och översätts inte.
 */

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

const G = "g1";
const gk = (/** @type {string} */ id, /** @type {any} */ extra = {}) => byggGruppkalender({ id: id.toLowerCase(), namn: { sv: id, en: id }, farg: 4, ikon: "kalender", groupId: G, ...extra });
const mk = (/** @type {string} */ id) => byggMinKalender({ id: id.toLowerCase(), namn: id, farg: 2, ikon: "hjarta" });
const medSprak = (/** @type {string} */ sprak, /** @type {import("react").ReactNode} */ barn) => render(<OpsSprakProvider sprak={sprak}>{barn}</OpsSprakProvider>);

describe("kalendern på det valda språket (#1457)", () => {
  const poster = [{ id: "a", title: "Meeting", date: "2026-10-14", allDay: true }];
  const kalender = (/** @type {any} */ extra = {}) => <OpsCalendar entries={poster} ariaLabel="Calendar" today={new Date("2026-10-14T12:00:00Z")} {...extra} />;
  const dag = () => /** @type {HTMLElement} */ (document.querySelector('[data-cal-day="2026-10-14"]'));

  it.each([
    ["språket ur provider", "en", {}],
    ["engelsk locale utan provider", "sv", { locale: "en-GB" }],
  ])("tipset i sidokolumnen och dagpanelen är engelska (%s)", (_n, sprak, extra) => {
    medSprak(sprak, kalender(extra));
    expect(screen.getByText("Tap a day to see what is there. Tap more days, or drag across them, to collect them.")).toBeInTheDocument();
    fireEvent.click(dag());
    const panel = /** @type {HTMLElement} */ (document.querySelector("[data-dagpanel]"));
    expect(panel.getAttribute("aria-label")).toMatch(/^Entries on /);
    expect(within(panel).getByText("All day")).toBeInTheDocument();
    expect(within(panel).getByText("entry")).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: /^Close / })).toBeInTheDocument();
    expect(panel.textContent).not.toMatch(/Heldag|Inga|Stäng|Skapa/);
  });

  it("svenska är oförändrad", () => {
    medSprak("sv", kalender());
    expect(screen.getByText("Tryck på en dag för att se vad som ligger där. Tryck på fler, eller dra över dem, för att samla dem.")).toBeInTheDocument();
    fireEvent.click(dag());
    const panel = /** @type {HTMLElement} */ (document.querySelector("[data-dagpanel]"));
    expect(panel.getAttribute("aria-label")).toMatch(/^Poster den /);
    expect(within(panel).getByText("Heldag")).toBeInTheDocument();
    expect(within(panel).getByText("post")).toBeInTheDocument();
  });
});

describe("Hantera kalendrar på engelska (#1457)", () => {
  const vy = (/** @type {any} */ extra = {}) => (
    <OpsKalendrar
      groupId={G}
      gruppNamn="Alfa AB"
      gruppens={[gk("Board", { forvald: true }), gk("Old", { arkiverad: true })]}
      mina={[]}
      kanAndraGruppens
      onSparaGruppens={() => {}}
      onSparaMina={() => {}}
      {...extra}
    />
  );
  const SVENSKA = /kalender|Gruppens|Mina|Arkiver|Förvald|Ny |Redigera|Flytta|Spara|Avbryt|Namn|Färg|Du har|Bara/;

  it("rubriker, hjälp, knappar och etiketter, med gruppens namn orört", () => {
    medSprak("en", vy());
    const grupp = screen.getByRole("region", { name: "Alfa AB: calendars" });
    const mina = screen.getByRole("region", { name: "My calendars" });
    expect(within(mina).getByText("You have no calendars of your own yet.")).toBeInTheDocument();
    for (const namn of ["Move Board up", "Move Board down", "Edit Board", "Archive Board"]) expect(within(grupp).getByRole("button", { name: namn })).toBeInTheDocument();
    expect(within(grupp).getByText("Archived (1)")).toBeInTheDocument();
    expect(within(grupp).getByRole("button", { name: "Restore Old", hidden: true })).toBeInTheDocument();
    fireEvent.click(within(grupp).getByRole("button", { name: "New calendar" }));
    for (const ord of ["Name", "Colour", "Default"]) expect(within(grupp).getAllByText(ord).length).toBeGreaterThan(0);
    expect(within(grupp).getByPlaceholderText("For example Board")).toBeInTheDocument();
    expect(within(grupp).getByRole("button", { name: "Create calendar" })).toBeInTheDocument();
    expect(within(grupp).getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(grupp.textContent).not.toMatch(SVENSKA);
    expect(mina.textContent).not.toMatch(SVENSKA);
  });

  it("utan rätt att ändra, och språket ur propen", () => {
    render(vy({ kanAndraGruppens: false, gruppNamn: undefined, sprak: "en" }));
    const grupp = screen.getByRole("region", { name: "Group calendars" });
    expect(within(grupp).getByText("Only the group's owners and admins change the group calendars.")).toBeInTheDocument();
  });

  it("svenska är oförändrad", () => {
    medSprak("sv", vy());
    const grupp = screen.getByRole("region", { name: "Alfa AB: kalendrar" });
    expect(within(grupp).getByText("Gruppens kalendrar syns för alla i gruppen. En händelse hamnar i den förvalda om inget annat väljs.")).toBeInTheDocument();
    expect(within(grupp).getByRole("button", { name: "Flytta upp Board" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Mina kalendrar" })).toBeInTheDocument();
  });
});

describe("skalets kalenderrad och väljare (#1457)", () => {
  function Form(/** @type {any} */ p) {
    return <form id={p.formId} />;
  }
  function Knapp() {
    const oppna = useOppnaSkapa();
    return <button type="button" onClick={() => oppna("handelse")}>open</button>;
  }
  const skal = () => (
    <OpsAppShell
      brand="Ops"
      nav={[{ href: "/", label: "Start" }]}
      activeHref="/"
      grupper={{ lista: [{ id: G, namn: "Alfa AB", roll: "agare" }], aktiv: G, onValj: () => {} }}
      skapa={{ lage: G, handelse: { form: Form, katalog: null, kalendrar: { gruppens: [gk("Board", { forvald: true })], mina: [mk("Private")] } } }}
    >
      <Knapp />
    </OpsAppShell>
  );

  it.each([
    ["en", "New event", "Calendar", "Alfa AB: calendars", "My calendars"],
    ["sv", "Ny händelse", "Kalender", "Alfa AB: kalendrar", "Mina kalendrar"],
  ])("på %s", async (sprak, panelnamn, ord, gruppsektion, minasektion) => {
    const user = userEvent.setup();
    medSprak(sprak, skal());
    await user.click(screen.getByRole("button", { name: "open" }));
    const panel = await screen.findByRole("region", { name: panelnamn });
    await user.click(within(panel).getByRole("button", { name: `${ord}: Board` }));
    const valjare = await screen.findByRole("dialog", { name: ord });
    expect(within(valjare).getByRole("region", { name: gruppsektion })).toBeInTheDocument();
    expect(within(valjare).getByRole("region", { name: minasektion })).toBeInTheDocument();
  });
});

describe("TALK: agentens ikon krymper inte (#1703)", () => {
  it("ikonen på agentknappen och på Fortsätt med ligger i ett element med shrink-0, och ett långt namn står helt (cllp/lifehub.app#1549)", async () => {
    const skal = (
      <OpsAppShell
        brand="Ops"
        fasta={{ idag: { href: "/" }, kalender: { href: "/kalender" }, hub: { href: "/hub" } }}
        moduler={[]}
        activeHref="/"
        talk={{
          onTalk: vi.fn(async () => {}),
          onAgent: vi.fn(async () => {}),
          agenter: [{ id: "a", namn: "Ekonomiassistenten för hela koncernen" }, { id: "b", namn: "Grok" }],
          inspelare: { starta: () => Promise.resolve(), stoppa: () => Promise.resolve({ blob: new Blob(["x"]), mimeType: "audio/webm", sekunder: 2 }), kasta: () => {}, niva: () => 0.5 },
          igenkanning: { starta: () => {}, stoppa: async () => "Boka rep.", kasta: () => {} },
        }}
      >
        <p>x</p>
      </OpsAppShell>
    );
    render(skal);
    fireEvent.click(/** @type {HTMLElement} */ (document.querySelector("[data-talk-huvud]")));
    await act(async () => {});
    fireEvent.click(screen.getByRole("button", { name: /^Klar/ }));
    await act(async () => {});
    const knapp = screen.getByRole("button", { name: "Ekonomiassistenten för hela koncernen" });
    expect(knapp.querySelector("[data-talk-valikon]")?.classList.contains("shrink-0")).toBe(true);
    // #1549: namnet kapas inte längre. Högst tre hela rader i den minsta textrollen.
    const namn = /** @type {HTMLElement} */ (knapp.querySelector("[data-talk-agentnamn]"));
    expect(namn?.textContent).toBe("Ekonomiassistenten för hela koncernen");
    expect(namn.classList.contains("truncate")).toBe(false);
    for (const klass of ["min-w-0", "whitespace-normal", "break-words", "line-clamp-3", "text-liten"]) expect(namn.classList.contains(klass)).toBe(true);
  });
});

describe("Skapa-panelen och Skapa i på det valda språket (#1457)", () => {
  const panel = (/** @type {any} */ extra = {}) => (
    <OpsSkapaPanel titel="T" onTillbaka={vi.fn()} skapasI="Alfa AB" onByt={vi.fn()} {...extra}>
      <p>x</p>
    </OpsSkapaPanel>
  );
  const valjare = (/** @type {any} */ extra = {}) => <OpsSkapaI open onOpenChange={vi.fn()} onValj={vi.fn()} {...extra} />;

  it.each([
    ["sv", "Skapas i: Alfa AB", "Skapa i", "Avbryt", "Inga destinationer tillgängliga."],
    ["en", "Created in: Alfa AB", "Create in", "Cancel", "No destinations available."],
  ])("%s", (sprak, rad, rubrik, avbryt, tom) => {
    medSprak(sprak, panel());
    expect(screen.getByRole("button", { name: rad })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: avbryt })).toBeInTheDocument();
    cleanup();
    medSprak(sprak, valjare());
    expect(screen.getByRole("heading", { name: rubrik })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: avbryt })).toBeInTheDocument();
    expect(screen.getByText(tom)).toBeInTheDocument();
  });

  it("appens egna ord går före", () => {
    medSprak("en", panel({ skapasIEtikett: "Hos", avbrytEtikett: "Nej" }));
    expect(screen.getByRole("button", { name: "Hos: Alfa AB" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nej" })).toBeInTheDocument();
    cleanup();
    medSprak("en", valjare({ rubrik: "Välj", avbrytEtikett: "Nej", tomText: "Tomt" }));
    expect(screen.getByRole("heading", { name: "Välj" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nej" })).toBeInTheDocument();
    expect(screen.getByText("Tomt")).toBeInTheDocument();
  });
});

describe("felen ur kalenderbyggarna (#1457)", () => {
  const g = { id: "board", namn: { sv: "Styrelsen" }, farg: 1, ikon: "kalender", ordning: 0, groupId: "g", arkiverad: false, texter: {}, forvald: false, iFlodet: false };
  const m = { id: "eget", namn: "Eget", farg: 1, ikon: "kalender", ordning: 0, forvald: false, iFlodet: false, arkiverad: false };
  const fel = (/** @type {() => unknown} */ f) => {
    try {
      f();
    } catch (e) {
      return /** @type {Error} */ (e).message;
    }
    return null;
  };
  const fall = [
    () => [byggGruppkalender, { ...g, farg: 99 }],
    () => [byggGruppkalender, { ...g, namn: { en: "a" } }],
    () => [byggGruppkalender, { ...g, ikon: "" }],
    () => [byggMinKalender, { ...m, namn: "" }],
    () => [byggMinKalender, { ...m, namn: "a".repeat(500) }],
    () => [byggMinKalender, { ...m, forvald: "ja" }],
  ].map((f) => /** @type {[(d: any, sprak?: string) => unknown, any]} */ (f()));

  it("utan språk och på svenska är de ordagrant som förut", () => {
    const forr = [
      "gruppkalendrar: farg för \"board\" måste vara en palettplats (1, 2, 3, 4, 5, 6) eller en kulör, kulor:0 till kulor:359, inte 99. En hex i konfigurationen följer inte med när mörkt läge eller en ny identitet kommer.",
      "gruppkalendrar: namn för \"board\" sv krävs. Svenska är reserven för alla andra språk, så ett namn utan svenska har ingenting att falla tillbaka på.",
      "gruppkalendrar: ikon för \"board\" krävs. En kategori utan ikon ritas som ett hål i en rad som har ikoner överallt annars.",
      "minaKalendrar: namn för \"eget\" krävs. En kalender utan namn går inte att välja i filtret.",
      "minaKalendrar: namn för \"eget\" är 500 tecken, taket är 80.",
      "minaKalendrar: forvald för \"eget\" måste vara true eller false, inte \"ja\"."
];
    expect(fall.map(([bygg, d]) => fel(() => bygg(d)))).toEqual(forr);
    expect(fall.map(([bygg, d]) => fel(() => bygg(d, "sv")))).toEqual(forr);
  });

  it("på engelska finns ingen svensk mening kvar", () => {
    for (const [bygg, d] of fall) expect(fel(() => bygg(d, "en"))).not.toMatch(/ för | krävs|måste|tecken|Det är|En kalender/);
  });

  it("Hantera kalendrar visar felet på engelska", async () => {
    const user = userEvent.setup();
    const onSpara = vi.fn();
    medSprak(
      "en",
      <OpsKalendrar groupId={G} gruppNamn="Alfa AB" kanAndraGruppens gruppens={[{ ...gk("Board"), ikon: "nope" }]} mina={[]} onSparaGruppens={onSpara} onSparaMina={vi.fn()} />,
    );
    await user.click(screen.getByRole("button", { name: "Edit Board" }));
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(screen.getByRole("alert")).toHaveTextContent('ikon "nope" for "board" is not in the list of allowed icons');
    expect(onSpara).not.toHaveBeenCalled();
  });

  it.each([
    ["en", "New calendar", "Name", "Create calendar", { sv: "Board" }],
    ["sv", "Ny kalender", "Namn", "Skapa kalender", { sv: "Board" }],
  ])("en ny gruppkalender går att skapa (%s): svenskan är reserven", async (sprak, ny, namn, skapa, forvantat) => {
    const user = userEvent.setup();
    const onSpara = vi.fn();
    medSprak(sprak, <OpsKalendrar groupId={G} gruppNamn="Alfa AB" kanAndraGruppens gruppens={[]} mina={[]} onSparaGruppens={onSpara} onSparaMina={vi.fn()} />);
    await user.click(screen.getAllByRole("button", { name: ny })[0]);
    await user.type(screen.getByRole("textbox", { name: namn }), "Board");
    await user.click(screen.getByRole("button", { name: skapa }));
    expect(onSpara.mock.calls[0]?.[0][0].namn).toEqual(forvantat);
  });
});

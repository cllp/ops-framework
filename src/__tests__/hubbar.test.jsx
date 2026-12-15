import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OpsGruppvaxlare } from "../components/OpsGruppanel.jsx";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { OpsHubblista } from "../components/OpsHubbar.jsx";
import { OpsProfil } from "../components/OpsProfil.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";

/**
 * Hubbarna (0.52.0, cllp/lifehub.app#27), och var de står sedan 0.289.0 (cllp/lifehub.native#30).
 *
 * CP 2026-12-04: "Byta grupp gör man ofta. Byta hubb sällan, om alls. ... byta hubb under sin profil?" Mätt före ändringen
 * stod hubbarna överst i Byt grupp och bakom en chevron vid märket, också med EN hubb: rubriken HUBBAR, ett chip "MY HUB",
 * "Alla hubbar" och "GRUPPER I MY HUB" ovanför en enda grupp. Det som mäts: att arket bara är grupper och att märket inte är
 * en meny, också med två hubbar; att profilen visar "Dina hubbar" med två men inte med en; att den aktiva hubben inte är en
 * länk och de andra är det; att "Alla hubbar" bara står med `allaHref`; och att en lista som säger fel om var man är stoppas.
 */

const NAV = [{ href: "/", label: "Hem" }];
const GRUPPER = [
  { id: "phst", namn: { sv: "PHST" }, roll: "agare" },
  { id: "mitt", namn: { sv: "Mitt projekt" } },
];
const HUBBAR = {
  aktiv: "my",
  lista: [
    { id: "my", namn: "MY HUB" },
    { id: "music", namn: "MUSIC HUB", href: "https://id.example/?open=music" },
  ],
  allaHref: "https://id.example/",
};
const EN_HUBB = { aktiv: "my", lista: [{ id: "my", namn: "MY HUB" }], allaHref: "https://id.example/" };
const MINA_GRUPPER = [
  { grupp: { id: "phst", namn: { sv: "PHST" } }, roll: "agare" },
  { grupp: { id: "mitt", namn: { sv: "Mitt projekt" } }, roll: "medlem" },
];
const ANV = {
  id: "uid-1",
  namn: "Claes Philip",
  epost: "cp@example.se",
  bild: "",
  sprak: "sv",
  tema: /** @type {const} */ ("system"),
  telefon: "",
  stad: "",
  presentation: "",
  lankar: /** @type {{ plattform: string, url: string }[]} */ ([]),
  bildSokvag: "",
};

/** Profilen inne i skalet, som en app ritar den: `hubbar` ges bara till skalet. @param {any} hubbar */
function profilISkalet(hubbar, profilProps = {}) {
  return render(
    <OpsAppShell nav={NAV} activeHref="/" hubbar={hubbar} grupper={{ lista: GRUPPER, aktiv: "phst", onValj: () => {} }}>
      <OpsProfil anvandare={ANV} onSpara={vi.fn(async () => {})} {...profilProps} />
    </OpsAppShell>,
  );
}

describe("OpsHubblista", () => {
  it("den aktiva hubben är markerad och ingen länk, en annan är en länk till sin href", () => {
    render(<OpsHubblista hubbar={HUBBAR} />);
    const aktiv = screen.getByText("MY HUB").closest("[aria-current]");
    expect(aktiv).not.toBeNull();
    expect(screen.queryByRole("link", { name: "MY HUB" })).toBeNull();
    // 0.330.0: rutan är en knapp. Länken till den andra hubben står i kikningen (se avsnittet om kikningen längst ned).
    expect(screen.getByRole("button", { name: "MUSIC HUB" })).not.toHaveAttribute("href");
    expect(screen.getByRole("link", { name: /Alla hubbar/ })).toHaveAttribute("href", "https://id.example/");
  });

  it("⛔ en lista utan den aktiva hubben, en tom lista och en hubb utan href stoppas med skälet", () => {
    const tyst = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect(() => render(<OpsHubblista hubbar={{ ...HUBBAR, aktiv: "annan" }} />)).toThrow(/står inte i listan/);
      expect(() => render(<OpsHubblista hubbar={{ aktiv: "my", lista: [] }} />)).toThrow(/lista är tom/);
      expect(() => render(<OpsHubblista hubbar={{ aktiv: "my", lista: [{ id: "my", namn: "MY HUB" }, { id: "x", namn: "X" }] }} />)).toThrow(/saknar href/);
    } finally {
      tyst.mockRestore();
    }
  });
});

describe("⛔ 0.289.0: Byt grupp är bara grupper, också med två hubbar", () => {
  it("växlaren direkt: inga hubbar och ingen rubrik Grupper i, fast `hubbar` har två", async () => {
    render(<OpsGruppvaxlare grupper={GRUPPER} aktiv="phst" onValj={() => {}} hubbar={HUBBAR} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Byt grupp, nu: PHST" }));
    expect(screen.getByRole("button", { name: "Mitt projekt" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Hubbar" })).toBeNull();
    expect(screen.queryByRole("region", { name: /Grupper i/ })).toBeNull();
    expect(screen.queryByRole("link", { name: "MUSIC HUB" })).toBeNull();
    expect(screen.queryByText(/Alla hubbar/)).toBeNull();
  });

  it("i skalet: arket har inga hubbar, och märket är ingen meny", async () => {
    profilISkalet(HUBBAR);
    // Märket heter fortfarande den aktiva hubben.
    expect(screen.getAllByText("MY").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: /Byt hubb/ })).toBeNull();
    await userEvent.setup().click(screen.getByRole("button", { name: "Byt grupp, nu: PHST" }));
    const ark = screen.getByRole("dialog", { name: "Byt grupp" });
    expect(within(ark).getByRole("button", { name: "Mitt projekt" })).toBeInTheDocument();
    expect(within(ark).queryByRole("link", { name: "MUSIC HUB" })).toBeNull();
    expect(within(ark).queryByText(/Grupper i/)).toBeNull();
  });

  it("utan grupper stod menyn vid märket på alla bredder: nu finns den inte där heller", () => {
    render(
      <OpsAppShell nav={NAV} activeHref="/" hubbar={HUBBAR}>
        <p>innehåll</p>
      </OpsAppShell>,
    );
    expect(screen.queryByRole("button", { name: /Byt hubb/ })).toBeNull();
    expect(screen.queryByRole("link", { name: "MUSIC HUB" })).toBeNull();
  });
});

describe("⛔ 0.289.0: Dina hubbar står i profilen, och bara med två eller fler", () => {
  it("två hubbar: avsnittet står, den aktiva är markerad och ingen länk, den andra och Alla hubbar är länkar", () => {
    profilISkalet(HUBBAR);
    const avsnitt = screen.getByRole("region", { name: "Dina hubbar" });
    const aktiv = within(avsnitt).getByText("MY HUB").closest("[aria-current]");
    expect(aktiv).not.toBeNull();
    expect(within(avsnitt).queryByRole("link", { name: "MY HUB" })).toBeNull();
    expect(within(avsnitt).getByRole("button", { name: "MUSIC HUB" })).not.toHaveAttribute("href");
    const alla = within(avsnitt).getByRole("link", { name: /Alla hubbar/ });
    expect(alla).toHaveAttribute("href", "https://id.example/");
    // Alla hubbar sist.
    const lankar = within(avsnitt).getAllByRole("link");
    expect(lankar[lankar.length - 1]).toBe(alla);
  });

  it("en hubb: inget om hubbar i profilen, varken rubrik, chip eller Alla hubbar", () => {
    profilISkalet(EN_HUBB);
    expect(screen.queryByRole("region", { name: "Dina hubbar" })).toBeNull();
    expect(screen.queryByText("Dina hubbar")).toBeNull();
    expect(screen.queryByText(/Alla hubbar/)).toBeNull();
  });

  it("utan allaHref: ingen rad Alla hubbar", () => {
    const { allaHref: _bort, ...utanAlla } = HUBBAR;
    profilISkalet(utanAlla);
    const avsnitt = screen.getByRole("region", { name: "Dina hubbar" });
    expect(within(avsnitt).queryByText(/Alla hubbar/)).toBeNull();
    expect(within(avsnitt).queryAllByRole("link")).toHaveLength(0);
    expect(within(avsnitt).getAllByRole("button")).toHaveLength(2);
  });

  it("utan skal och utan hubbar: profilen som förut", () => {
    render(<OpsProfil anvandare={ANV} onSpara={vi.fn(async () => {})} />);
    expect(screen.queryByRole("region", { name: "Dina hubbar" })).toBeNull();
  });

  it("utan skal tar profilen `hubbar` själv", () => {
    render(<OpsProfil anvandare={ANV} onSpara={vi.fn(async () => {})} hubbar={HUBBAR} />);
    expect(within(screen.getByRole("region", { name: "Dina hubbar" })).getByRole("button", { name: "MUSIC HUB" })).toBeInTheDocument();
  });

  it("kontoläget (lifehub.app): avsnittet står före I den här hubben", () => {
    profilISkalet(HUBBAR, { grupper: MINA_GRUPPER, falt: ["sprak"], kontoUrl: "https://konto.example/konto", raderaKontoUrl: "https://konto.example/konto#radera" });
    const avsnitt = screen.getByRole("region", { name: "Dina hubbar" });
    // 0.330.0 (cllp/lifehub.app#1101): med två hubbar står grupperna i den aktiva hubbens kikning, inte som en lista på profilen.
    expect(screen.queryByText("I den här hubben")).toBeNull();
    expect(screen.queryByText("Mina grupper")).toBeNull();
    expect(avsnitt).toBeInTheDocument();
  });

  it("kontoläget med EN hubb: ingen ruta att trycka på, så listan I den här hubben står kvar", () => {
    profilISkalet(EN_HUBB, { grupper: MINA_GRUPPER, falt: ["sprak"], kontoUrl: "https://konto.example/konto", raderaKontoUrl: "https://konto.example/konto#radera" });
    expect(screen.getByText("I den här hubben")).toBeInTheDocument();
    expect(screen.getByText("I den här hubben").nextElementSibling).toHaveTextContent("Mitt projekt");
  });

  it("på engelska: Your hubs och All hubs", () => {
    render(
      <OpsSprakProvider sprak="en">
        <OpsProfil anvandare={ANV} onSpara={vi.fn(async () => {})} hubbar={HUBBAR} />
      </OpsSprakProvider>,
    );
    const avsnitt = screen.getByRole("region", { name: "Your hubs" });
    expect(within(avsnitt).getByRole("link", { name: /All hubs/ })).toBeInTheDocument();
  });

  it("⛔ en lista som säger fel om var man är stoppas också i profilen, och också när den är kort", () => {
    const tyst = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect(() => render(<OpsProfil anvandare={ANV} onSpara={vi.fn(async () => {})} hubbar={{ aktiv: "annan", lista: [{ id: "my", namn: "MY HUB" }] }} />)).toThrow(/står inte i listan/);
    } finally {
      tyst.mockRestore();
    }
  });
});

describe("⛔ 0.296.0: varje hubb med sin ikon (cllp/lifehub.app#1101)", () => {
  const MED_IKON = {
    aktiv: "my",
    lista: [
      { id: "my", namn: "MY HUB", ikon: "/favicon-192.png" },
      { id: "music", namn: "MUSIC HUB", href: "https://id.example/?open=music", ikon: "https://music.example/favicon-192.png" },
      { id: "demo", namn: "DEMO HUB", href: "https://id.example/?open=demo", ikon: "javascript:alert(1)" },
    ],
  };

  it("ikonen står före namnet i profilen, för den aktiva och för en annan hubb, och namnet är fortfarande knappens namn", () => {
    const { container } = profilISkalet(MED_IKON);
    const ikoner = container.querySelectorAll("[data-hubbikon]");
    expect(ikoner).toHaveLength(2);
    expect(ikoner[0]).toHaveAttribute("src", "/favicon-192.png");
    expect(ikoner[0]).toHaveAttribute("alt", "");
    expect(screen.getByRole("button", { name: "MUSIC HUB" }).querySelector("[data-hubbikon]")).toHaveAttribute("src", "https://music.example/favicon-192.png");
    expect(screen.getByText("MY HUB").closest("[aria-current]")?.querySelector("[data-hubbikon]")).not.toBeNull();
  });

  it("⛔ en adress som inte är https eller den egna webbplatsen ritas inte, och reservrutan står i stället", () => {
    profilISkalet(MED_IKON);
    expect(screen.getByRole("button", { name: "DEMO HUB" }).querySelector("img")).toBeNull();
  });

  it("⛔ en ikon som inte går att ladda byts mot reservrutan, och namnet står kvar som knapp", () => {
    profilISkalet(MED_IKON);
    const lank = screen.getByRole("button", { name: "MUSIC HUB" });
    const bild = lank.querySelector("[data-hubbikon]");
    expect(bild).not.toBeNull();
    fireEvent.error(/** @type {Element} */ (bild));
    expect(lank.querySelector("[data-hubbikon]")).toBeNull();
    expect(lank.querySelector("[data-hubbikon-reserv]")).toHaveTextContent("M");
    expect(screen.getByRole("button", { name: "MUSIC HUB" })).toBeInTheDocument();
  });

  it("utan ikon och utan allaHref: reservrutor med bokstaven, och ingen rad Alla hubbar", () => {
    const { container } = profilISkalet({ aktiv: "my", lista: [{ id: "my", namn: "MY HUB" }, { id: "music", namn: "MUSIC HUB", href: "https://id.example/?open=music" }] });
    expect(container.querySelectorAll("[data-hubbikon]")).toHaveLength(0);
    expect(screen.queryByRole("link", { name: /Alla hubbar/ })).toBeNull();
  });
});

/*
 * 0.301.0 (CP 2026-12-08): av fyra exempel valde CP D, ikonen 56 px och namnet under, som på en hemskärm. Provet läser formen ur den ritade
 * listan: rutan har ikonen före namnet, ikonen är 56 px, namnet står i en egen rad under, och en hubb utan ikon får en reservruta med bokstaven
 * i samma storlek i stället för bara namnet. Rött mot 0.300.0, där varje hubb var ett piller med en ikon på 20 px och ingen reserv.
 */
describe("⛔ 0.301.0: varje hubb är en ruta med ikonen 56 px och namnet under", () => {
  const TRE = {
    aktiv: "my",
    lista: [
      { id: "my", namn: "LifeHub", ikon: "/favicon-192.png" },
      { id: "sessionstudio", namn: "SessionStudio", href: "https://id.example/?open=sessionstudio", ikon: "https://sessionstudio.example/favicon-192.png" },
      { id: "demo", namn: "DemoHub", href: "https://id.example/?open=demo" },
    ],
  };

  it("ikonen är 56 px och står först, och namnet står i en egen rad under den", () => {
    profilISkalet(TRE);
    const lank = screen.getByRole("button", { name: "SessionStudio" });
    const [forsta, andra] = Array.from(lank.children);
    expect(forsta).toHaveAttribute("data-hubbikon");
    expect(forsta).toHaveAttribute("width", "56");
    expect(forsta).toHaveClass("size-14");
    expect(andra).toHaveAttribute("data-hubbnamn");
    expect(andra).toHaveTextContent("SessionStudio");
    expect(lank).toHaveClass("flex-col");
  });

  it("den hubb man står i är markerad och ingen länk, med samma ruta", () => {
    const { container } = profilISkalet(TRE);
    const aktiv = Array.from(container.querySelectorAll("[data-hubbnamn]")).find((n) => n.textContent === "LifeHub")?.closest("[aria-current]");
    expect(aktiv).not.toBeNull();
    expect(aktiv?.tagName).toBe("BUTTON");
    // 0.307.0: diskret, en neutral linje och en svag yta, inte accentfärgen (CP 2026-12-09).
    expect(aktiv).toHaveClass("flex-col", "border-line", "bg-sunken");
    expect(aktiv).not.toHaveClass("border-accent");
    expect(aktiv?.querySelector("[data-hubbikon]")).toHaveAttribute("width", "56");
  });

  it("⛔ en hubb utan ikon får en ruta med bokstaven i samma storlek, aldrig bara namnet", () => {
    profilISkalet(TRE);
    const lank = screen.getByRole("button", { name: "DemoHub" });
    const reserv = lank.querySelector("[data-hubbikon-reserv]");
    expect(reserv).toHaveTextContent("D");
    expect(reserv).toHaveClass("size-14");
    expect(reserv).toHaveAttribute("aria-hidden", "true");
  });
});

/*
 * 0.330.0 (cllp/lifehub.app#1101, kikningen, CP 2026-12-08): ett tryck på en hubb öppnar en sammanfattning, och en knapp byter hubb. Tryck, inte
 * långtryck. Rött mot 0.329.0: där var en annan hubb en länk som bytte direkt, och den aktiva hubbens ruta gjorde ingenting.
 */
describe("⛔ 0.330.0: ett tryck på en hubb öppnar en kikning, och en knapp byter hubb", () => {
  const MED_TAL = {
    aktiv: "my",
    lista: [
      { id: "my", namn: "LifeHub", ikon: "/favicon-192.png", roll: "Ägare", tal: { grupper: 3, olasta: 4, vantar: 2 } },
      { id: "sessionstudio", namn: "SessionStudio", href: "https://id.example/?open=sessionstudio", ikon: "https://sessionstudio.example/favicon-192.png", roll: "Medlem" },
    ],
  };

  it("en annan hubb: rutan byter inte hubb, den öppnar en kikning med en knapp Öppna SessionStudio som är länken", async () => {
    profilISkalet(MED_TAL);
    const u = userEvent.setup();
    expect(screen.queryByRole("link", { name: /SessionStudio/ })).toBeNull();
    await u.click(screen.getByRole("button", { name: "SessionStudio" }));
    const kik = screen.getByRole("dialog", { name: "SessionStudio" });
    expect(within(kik).getByRole("link", { name: "Öppna SessionStudio" })).toHaveAttribute("href", "https://id.example/?open=sessionstudio");
    // Inte en bekräftelsefråga.
    expect(within(kik).queryByText(/Växla hubb/)).toBeNull();
    expect(within(kik).getByText("Medlem")).toBeInTheDocument();
    // Utan tal ritas inga rader: ett påhittat 0 vore en lögn.
    expect(kik.querySelector("[data-hubbtal]")).toBeNull();
  });

  it("stäng med Escape byter inte hubb och lämnar rutan kvar", async () => {
    profilISkalet(MED_TAL);
    const u = userEvent.setup();
    await u.click(screen.getByRole("button", { name: "SessionStudio" }));
    await u.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "SessionStudio" })).toBeInTheDocument();
  });

  it("den aktiva hubben: samma kikning utan knapp, med talen och grupperna med roller", async () => {
    profilISkalet(MED_TAL, { grupper: MINA_GRUPPER });
    expect(screen.queryByText("Mina grupper")).toBeNull();
    const u = userEvent.setup();
    await u.click(screen.getByRole("button", { name: "LifeHub" }));
    const kik = screen.getByRole("dialog", { name: "LifeHub" });
    expect(within(kik).queryByRole("link")).toBeNull();
    // Rollen i hubben (raden under ikonen) och rollen i gruppen PHST (pillen) heter båda Ägare.
    expect(within(kik).getAllByText("Ägare")).toHaveLength(2);
    const tal = /** @type {HTMLElement} */ (kik.querySelector("[data-hubbtal]"));
    expect(within(tal).getByText("Grupper").nextSibling).toHaveTextContent("3");
    expect(within(tal).getByText("Olästa meddelanden").nextSibling).toHaveTextContent("4");
    expect(within(tal).getByText("Ärenden som väntar på dig").nextSibling).toHaveTextContent("2");
    // Grupperna som stod i listan I den här hubben står nu här, med sina roller.
    const grupper = within(kik).getByRole("list", { name: "Mina grupper" });
    expect(within(kik).getByText("Mina grupper")).toBeInTheDocument();
    expect(within(grupper).getByText("PHST")).toBeInTheDocument();
    expect(within(grupper).getByText("Ägare")).toBeInTheDocument();
    expect(within(grupper).getByText("Mitt projekt")).toBeInTheDocument();
    expect(within(grupper).getByText("Medlem")).toBeInTheDocument();
  });

  it("ett tal som saknas får ingen rad, och 0 är ett tal som visas", async () => {
    profilISkalet({ ...MED_TAL, lista: [{ ...MED_TAL.lista[0], tal: { olasta: 0 } }, MED_TAL.lista[1]] });
    await userEvent.setup().click(screen.getByRole("button", { name: "LifeHub" }));
    const tal = /** @type {HTMLElement} */ (screen.getByRole("dialog").querySelector("[data-hubbtal]"));
    expect(tal.querySelectorAll("[data-hubbtal-rad]")).toHaveLength(1);
    expect(within(tal).getByText("Olästa meddelanden").nextSibling).toHaveTextContent("0");
  });

  it("på engelska", async () => {
    render(
      <OpsSprakProvider sprak="en">
        <OpsProfil anvandare={{ ...ANV, sprak: "en" }} onSpara={vi.fn(async () => {})} hubbar={MED_TAL} />
      </OpsSprakProvider>,
    );
    await userEvent.setup().click(screen.getByRole("button", { name: "SessionStudio" }));
    expect(within(screen.getByRole("dialog")).getByRole("link", { name: "Open SessionStudio" })).toBeInTheDocument();
  });
});

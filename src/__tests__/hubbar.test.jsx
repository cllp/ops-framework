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
    expect(screen.getByRole("link", { name: "MUSIC HUB" })).toHaveAttribute("href", "https://id.example/?open=music");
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
    expect(within(avsnitt).getByRole("link", { name: "MUSIC HUB" })).toHaveAttribute("href", "https://id.example/?open=music");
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
    expect(within(avsnitt).getAllByRole("link")).toHaveLength(1);
  });

  it("utan skal och utan hubbar: profilen som förut", () => {
    render(<OpsProfil anvandare={ANV} onSpara={vi.fn(async () => {})} />);
    expect(screen.queryByRole("region", { name: "Dina hubbar" })).toBeNull();
  });

  it("utan skal tar profilen `hubbar` själv", () => {
    render(<OpsProfil anvandare={ANV} onSpara={vi.fn(async () => {})} hubbar={HUBBAR} />);
    expect(within(screen.getByRole("region", { name: "Dina hubbar" })).getByRole("link", { name: "MUSIC HUB" })).toBeInTheDocument();
  });

  it("kontoläget (lifehub.app): avsnittet står före I den här hubben", () => {
    profilISkalet(HUBBAR, { falt: ["sprak"], kontoUrl: "https://konto.example/konto", raderaKontoUrl: "https://konto.example/konto#radera" });
    const avsnitt = screen.getByRole("region", { name: "Dina hubbar" });
    const grupper = screen.getByText("I den här hubben");
    expect(avsnitt.compareDocumentPosition(grupper) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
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

  it("ikonen står före namnet i profilen, för den aktiva och för en länk, och namnet är fortfarande länkens namn", () => {
    const { container } = profilISkalet(MED_IKON);
    const ikoner = container.querySelectorAll("[data-hubbikon]");
    expect(ikoner).toHaveLength(2);
    expect(ikoner[0]).toHaveAttribute("src", "/favicon-192.png");
    expect(ikoner[0]).toHaveAttribute("alt", "");
    expect(screen.getByRole("link", { name: "MUSIC HUB" }).querySelector("[data-hubbikon]")).toHaveAttribute("src", "https://music.example/favicon-192.png");
    expect(screen.getByText("MY HUB").closest("[aria-current]")?.querySelector("[data-hubbikon]")).not.toBeNull();
  });

  it("⛔ en adress som inte är https eller den egna webbplatsen ritas inte, och reservrutan står i stället", () => {
    profilISkalet(MED_IKON);
    expect(screen.getByRole("link", { name: "DEMO HUB" }).querySelector("img")).toBeNull();
  });

  it("⛔ en ikon som inte går att ladda byts mot reservrutan, och namnet står kvar som länk", () => {
    profilISkalet(MED_IKON);
    const lank = screen.getByRole("link", { name: "MUSIC HUB" });
    const bild = lank.querySelector("[data-hubbikon]");
    expect(bild).not.toBeNull();
    fireEvent.error(/** @type {Element} */ (bild));
    expect(lank.querySelector("[data-hubbikon]")).toBeNull();
    expect(lank.querySelector("[data-hubbikon-reserv]")).toHaveTextContent("M");
    expect(screen.getByRole("link", { name: "MUSIC HUB" })).toBeInTheDocument();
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
    const lank = screen.getByRole("link", { name: "SessionStudio" });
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
    expect(aktiv?.tagName).toBe("SPAN");
    // 0.307.0: diskret, en neutral linje och en svag yta, inte accentfärgen (CP 2026-12-09).
    expect(aktiv).toHaveClass("flex-col", "border-line", "bg-sunken");
    expect(aktiv).not.toHaveClass("border-accent");
    expect(aktiv?.querySelector("[data-hubbikon]")).toHaveAttribute("width", "56");
  });

  it("⛔ en hubb utan ikon får en ruta med bokstaven i samma storlek, aldrig bara namnet", () => {
    profilISkalet(TRE);
    const lank = screen.getByRole("link", { name: "DemoHub" });
    const reserv = lank.querySelector("[data-hubbikon-reserv]");
    expect(reserv).toHaveTextContent("D");
    expect(reserv).toHaveClass("size-14");
    expect(reserv).toHaveAttribute("aria-hidden", "true");
  });
});

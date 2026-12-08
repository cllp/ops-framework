import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { OpsGruppanel, OpsGruppvaxlare } from "../components/OpsGruppanel.jsx";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { OpsBrand } from "../components/OpsBrand.jsx";

/**
 * Grupp-panelen och gruppväxlaren (#161).
 *
 * ⛔ VAD SOM MÄTS: att raden "Alla mina grupper" INTE finns (0.35.0, #190: det
 * finns alltid exakt en aktiv grupp), att en grupp med
 * medlemsantal/roll ritar dem och en utan inte gissar en siffra, att kollaps
 * bär om från kort till märken och tillbaka (styrt OCH ostyrt), att kortet
 * aldrig lägger en knapp inuti en annan (glob/info/penna, bibliotek/chatt
 * ligger vid sidan av valknappen, inte inuti den), och att `OpsAppShell`
 * kopplar panelens läge till brandets ikon/ordmärke-val.
 */

const NAV = [{ href: "/", label: "Hem" }];

const GRUPPER = [
  { id: "bolaget", namn: { sv: "Bolaget" }, medlemsantal: 3, roll: "agare" },
  { id: "klubben", namn: { sv: "Klubben" } },
];

describe("OpsGruppanel", () => {
  it("kräver onValj", () => {
    expect(() => render(<OpsGruppanel grupper={GRUPPER} aktiv="bolaget" onValj={undefined} />)).toThrow(/onValj krävs/);
  });

  it("⛔ ritar en rad per grupp och ingen rad Alla mina grupper, i panelen OCH i remsan (0.35.0, #190)", () => {
    const { rerender } = render(<OpsGruppanel grupper={GRUPPER} aktiv="bolaget" onValj={() => {}} />);
    expect(screen.getByText("Bolaget")).toBeInTheDocument();
    expect(screen.getByText("Klubben")).toBeInTheDocument();
    expect(screen.queryByText(/Alla mina grupper/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Alla/ })).not.toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Mina grupper" }).querySelectorAll(":scope > li")).toHaveLength(GRUPPER.length);
    rerender(<OpsGruppanel grupper={GRUPPER} aktiv="bolaget" onValj={() => {}} infalld />);
    expect(screen.queryByRole("button", { name: /Alla/ })).not.toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Mina grupper" }).querySelectorAll(":scope > li")).toHaveLength(GRUPPER.length);
  });

  it("⛔ medlemsantal ritas bara när det finns, ingen gissad nolla", () => {
    render(<OpsGruppanel grupper={GRUPPER} aktiv="bolaget" onValj={() => {}} />);
    expect(screen.getByText("3")).toBeInTheDocument();
    // Klubben saknar medlemsantal: ingen rad med "0" för den gruppen.
    const klubbenKort = screen.getByText("Klubben").closest("li");
    expect(within(klubbenKort).queryByText(/^\d+$/)).not.toBeInTheDocument();
  });

  it("rollpillen ritas bara när roll finns", () => {
    render(<OpsGruppanel grupper={GRUPPER} aktiv="bolaget" onValj={() => {}} />);
    expect(screen.getByText("Ägare")).toBeInTheDocument();
  });

  it("aria-current på den valda gruppen, ingen annanstans", () => {
    render(<OpsGruppanel grupper={GRUPPER} aktiv="bolaget" onValj={() => {}} />);
    const val = screen.getByRole("button", { name: "Bolaget" });
    expect(val).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: "Klubben" })).not.toHaveAttribute("aria-current");
  });

  it("⛔ vald grupp: accentram plus en svag accent-tonad bakgrund, på KORTET SJÄLVT (#161, rättad 2026-09-28)", () => {
    render(<OpsGruppanel grupper={GRUPPER} aktiv="bolaget" onValj={() => {}} />);
    // ⛔ Kortet ÄR `role="button"` (se filhuvudet: SessionStudios `<div
    // onClick>`, ingen nästlad `OpsCard`), så markeringen sitter direkt på
    // den, inte på ett separat överlägg.
    // ⛔ #521: valet är en knapp i kortet, och markeringen sitter på kortet (`li`) runt den.
    const kort = /** @type {HTMLElement} */ (screen.getByRole("button", { name: "Bolaget" }).closest("[data-gruppkort]"));
    expect(kort.className).toMatch(/border-accent/);
    expect(kort.className).toMatch(/bg-accent\/10/);
    // ⛔ Ingen sådan klass på en OVALD grupp.
    const ovaldKort = /** @type {HTMLElement} */ (screen.getByRole("button", { name: "Klubben" }).closest("[data-gruppkort]"));
    expect(ovaldKort.className).not.toMatch(/border-accent/);
  });

  it("⛔ #521: kortet är ingen knapp med knappar i", () => {
    render(<OpsGruppanel grupper={GRUPPER} aktiv="bolaget" onValj={() => {}} onInfo={() => {}} onRedigera={() => {}} />);
    for (const k of screen.getAllByRole("button")) expect(k.querySelector("button")).toBe(null);
    for (const li of document.querySelectorAll("[data-gruppkort]")) expect(li.getAttribute("role")).toBe(null);
  });

  it("tryck på en grupp anropar onValj med dess id", async () => {
    const onValj = vi.fn();
    render(<OpsGruppanel grupper={GRUPPER} aktiv="bolaget" onValj={onValj} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Bolaget" }));
    expect(onValj).toHaveBeenCalledWith("bolaget");
  });

  it("⛔ det finns inget val utanför grupperna: exakt en rad bär aria-current", () => {
    render(<OpsGruppanel grupper={GRUPPER} aktiv="klubben" onValj={() => {}} />);
    expect(screen.getAllByRole("button").filter((b) => b.getAttribute("aria-current") === "true").map((b) => b.getAttribute("aria-label") ?? b.textContent)).toEqual(["Klubben"]);
  });

  it("tomText ritas när listan är tom", () => {
    render(<OpsGruppanel grupper={[]} aktiv="bolaget" onValj={() => {}} tomText="Inga grupper än." />);
    expect(screen.getByText("Inga grupper än.")).toBeInTheDocument();
  });

  it("ingen Skapa grupp-knapp utan onSkapa", () => {
    render(<OpsGruppanel grupper={GRUPPER} aktiv="bolaget" onValj={() => {}} />);
    expect(screen.queryByRole("button", { name: "Skapa grupp" })).not.toBeInTheDocument();
  });

  it("med onSkapa: en Skapa grupp-knapp som anropar den", async () => {
    const onSkapa = vi.fn();
    render(<OpsGruppanel grupper={GRUPPER} aktiv="bolaget" onValj={() => {}} onSkapa={onSkapa} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Skapa grupp" }));
    expect(onSkapa).toHaveBeenCalledOnce();
  });

  describe("kollaps: ostyrt", () => {
    it("från start är kortvyn synlig (namnet syns)", () => {
      render(<OpsGruppanel grupper={GRUPPER} aktiv="bolaget" onValj={() => {}} />);
      expect(screen.getByText("Bolaget")).toBeInTheDocument();
    });

    it("⛔ ett tryck på chevronen byter till märken, namnet försvinner ur DOM", async () => {
      render(<OpsGruppanel grupper={GRUPPER} aktiv="bolaget" onValj={() => {}} />);
      await userEvent.setup().click(screen.getByRole("button", { name: "Fäll ihop grupplistan" }));
      expect(screen.queryByText("Bolaget")).not.toBeInTheDocument();
      // Märket finns kvar, som en knapp med gruppens namn som aria-label.
      expect(screen.getByRole("button", { name: "Bolaget" })).toBeInTheDocument();
    });

    it("ett andra tryck fäller ut igen", async () => {
      render(<OpsGruppanel grupper={GRUPPER} aktiv="bolaget" onValj={() => {}} />);
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Fäll ihop grupplistan" }));
      await user.click(screen.getByRole("button", { name: "Fäll ut grupplistan" }));
      expect(screen.getByText("Bolaget")).toBeInTheDocument();
    });
  });

  it("⛔ #838: utfälld får bara pilens ruta hovringens bakgrund, aldrig hela panelens bredd", () => {
    // CP såg en tom ruta med hovringsram ovanför märket i Mac-appen. Den enda breda, nästan tomma ytan med hovring där var
    // chevronens knapp: full bredd (180 x 26 px) med en pil på 14 px. Knappen behåller måttet, men bakgrunden ritas runt pilen.
    render(<OpsGruppanel grupper={GRUPPER} aktiv="bolaget" onValj={() => {}} />);
    const knapp = screen.getByRole("button", { name: "Fäll ihop grupplistan" });
    expect(knapp.className).not.toMatch(/(^|\s)hover:bg-/);
    const ruta = knapp.querySelector("[data-pilruta]");
    expect(ruta).not.toBeNull();
    expect(ruta.className).toMatch(/group-hover:bg-sunken/);
  });

  describe("kollaps: styrt", () => {
    it("infalld=true ritar märkesremsan direkt, utan eget klick", () => {
      render(<OpsGruppanel grupper={GRUPPER} aktiv="bolaget" onValj={() => {}} infalld />);
      expect(screen.queryByText("Bolaget")).not.toBeInTheDocument();
    });

    it("⛔ ett klick på chevronen ÄNDRAR INTE läget själv, bara onInfalld anropas", async () => {
      const onInfalld = vi.fn();
      render(<OpsGruppanel grupper={GRUPPER} aktiv="bolaget" onValj={() => {}} infalld={false} onInfalld={onInfalld} />);
      await userEvent.setup().click(screen.getByRole("button", { name: "Fäll ihop grupplistan" }));
      expect(onInfalld).toHaveBeenCalledWith(true);
      // Fortfarande utfälld: appen bestämmer, inte klicket.
      expect(screen.getByText("Bolaget")).toBeInTheDocument();
    });
  });

  describe("atgarder, knappar och avatarer: appens, aldrig gissade", () => {
    it("ingen av delarna ritas utan att appen skickar dem", () => {
      render(<OpsGruppanel grupper={GRUPPER} aktiv="bolaget" onValj={() => {}} />);
      expect(screen.queryByRole("button", { name: "Publik sida" })).not.toBeInTheDocument();
    });

    it("⛔ en åtgärd och valet är SYSKON, ingen knapp ligger inuti den andra", async () => {
      const onValj = vi.fn();
      const onAtgard = vi.fn();
      const grupper = [{ ...GRUPPER[0], atgarder: [{ icon: <span />, label: "Publik sida", onClick: onAtgard }] }];
      render(<OpsGruppanel grupper={grupper} aktiv="bolaget" onValj={onValj} />);
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Publik sida" }));
      expect(onAtgard).toHaveBeenCalledOnce();
      expect(onValj).not.toHaveBeenCalled();
      await user.click(screen.getByRole("button", { name: "Bolaget" }));
      expect(onValj).toHaveBeenCalledWith("bolaget");
    });

    it("en knapp med räknare ritar badgen", () => {
      const grupper = [{ ...GRUPPER[0], knappar: [{ icon: <span />, label: "Bibliotek", badge: 18, onClick: () => {} }] }];
      render(<OpsGruppanel grupper={grupper} aktiv="bolaget" onValj={() => {}} />);
      expect(screen.getByText("18")).toBeInTheDocument();
    });

    it("avatarer kapas vid fyra, resten blir +N", () => {
      const avatarer = ["A", "B", "C", "D", "E"].map((n) => ({ id: n, namn: n }));
      const grupper = [{ ...GRUPPER[0], avatarer }];
      render(<OpsGruppanel grupper={grupper} aktiv="bolaget" onValj={() => {}} />);
      expect(screen.getByText("+1")).toBeInTheDocument();
    });
  });
});

describe("OpsGruppvaxlare", () => {
  it("kräver onValj", () => {
    expect(() => render(<OpsGruppvaxlare grupper={GRUPPER} aktiv="bolaget" onValj={undefined} />)).toThrow(/onValj krävs/);
  });

  it("triggern visar den aktiva gruppens namn", () => {
    render(<OpsGruppvaxlare grupper={GRUPPER} aktiv="bolaget" onValj={() => {}} />);
    expect(screen.getByRole("button", { name: "Byt grupp, nu: Bolaget" })).toHaveTextContent("Bolaget");
  });

  it("utan grupp (personen är inte med i någon) säger triggern Ingen grupp, aldrig Alla mina grupper", () => {
    render(<OpsGruppvaxlare grupper={[]} aktiv="" onValj={() => {}} />);
    expect(screen.getByRole("button", { name: "Byt grupp, nu: Ingen grupp" })).toHaveTextContent("Ingen grupp");
    expect(screen.queryByText(/Alla mina grupper/)).not.toBeInTheDocument();
  });

  it("⛔ ett tryck öppnar arket med raderna, i enkel form, och utan rad för alla", async () => {
    render(<OpsGruppvaxlare grupper={GRUPPER} aktiv="bolaget" onValj={() => {}} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Byt grupp, nu: Bolaget" }));
    expect(screen.getByRole("button", { name: "Klubben" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Alla mina grupper/ })).not.toBeInTheDocument();
  });

  it("ett val i arket anropar onValj OCH stänger arket", async () => {
    const onValj = vi.fn();
    render(<OpsGruppvaxlare grupper={GRUPPER} aktiv="bolaget" onValj={onValj} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Byt grupp, nu: Bolaget" }));
    await user.click(screen.getByRole("button", { name: "Klubben" }));
    expect(onValj).toHaveBeenCalledWith("klubben");
    expect(screen.queryByRole("button", { name: "Klubben" })).not.toBeInTheDocument();
  });

  it("⛔ pennan i arket bara för ägare och admin, och den väljer inte gruppen", async () => {
    const onValj = vi.fn();
    const onRedigera = vi.fn();
    const grupper = [
      { id: "bolaget", namn: { sv: "Bolaget" }, roll: "agare" },
      { id: "styrelsen", namn: { sv: "Styrelsen" }, roll: "admin" },
      { id: "klubben", namn: { sv: "Klubben" }, roll: "medlem" },
      { id: "tom", namn: { sv: "Tom" } },
    ];
    render(<OpsGruppvaxlare grupper={grupper} aktiv="bolaget" onValj={onValj} onRedigera={onRedigera} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Byt grupp, nu: Bolaget" }));
    const ark = screen.getByRole("dialog");
    expect(within(ark).getByRole("button", { name: "Redigera grupp, Bolaget" })).toBeInTheDocument();
    expect(within(ark).getByRole("button", { name: "Redigera grupp, Styrelsen" })).toBeInTheDocument();
    expect(within(ark).queryByRole("button", { name: "Redigera grupp, Klubben" })).toBeNull();
    expect(within(ark).queryByRole("button", { name: "Redigera grupp, Tom" })).toBeNull();
    expect(within(ark).queryByRole("button", { name: "Skapa grupp" })).toBeNull();
    await user.click(within(ark).getByRole("button", { name: "Redigera grupp, Bolaget" }));
    expect(onRedigera).toHaveBeenCalledWith("bolaget");
    expect(onValj).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("utan onRedigera ritas ingen penna i arket", async () => {
    render(<OpsGruppvaxlare grupper={GRUPPER} aktiv="bolaget" onValj={() => {}} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Byt grupp, nu: Bolaget" }));
    expect(within(screen.getByRole("dialog")).queryByRole("button", { name: /Redigera grupp/ })).toBeNull();
  });
});

describe("OpsAppShell: grupper-propen (#161)", () => {
  it("utan grupper: ingen panel, skalet oförändrat", () => {
    render(
      <OpsAppShell nav={NAV} activeHref="/">
        <p>Innehåll</p>
      </OpsAppShell>,
    );
    expect(screen.queryByLabelText("Mina grupper")).not.toBeInTheDocument();
  });

  it("med grupper: panelen OCH växlaren finns i DOM (bredden avgörs av CSS, inte av vad som monteras)", () => {
    render(
      <OpsAppShell nav={NAV} activeHref="/" grupper={{ lista: GRUPPER, aktiv: "bolaget", onValj: () => {} }}>
        <p>Innehåll</p>
      </OpsAppShell>,
    );
    // Panelen (nav) och växlarens ark delar namnet "Mina grupper" eftersom båda listar samma rader; minst en instans.
    expect(screen.getAllByRole("navigation", { name: "Mina grupper" }).length).toBeGreaterThan(0);
    // ⛔ 0.35.0: skalet visar ingen rad "Alla mina grupper", i någon form.
    expect(screen.queryByText(/Alla mina grupper/)).not.toBeInTheDocument();
  });

  it("ett eget OpsBrand-element klonas med panelInfalld (båda formerna monterade, crossfade, inte ett bortplockat)", () => {
    const { container } = render(
      <OpsAppShell
        nav={NAV}
        activeHref="/"
        brand={<OpsBrand namn="OPS HUB" />}
        grupper={{ lista: GRUPPER, aktiv: "bolaget", onValj: () => {}, infalld: true }}
      >
        <p>Innehåll</p>
      </OpsAppShell>,
    );
    // ⛔ SessionStudios `AppHeader.jsx` monterar BÅDA formerna alltid och crossfadar med opacity
    // (rad 174-193), aldrig mount/unmount av en av dem. Sedan 0.31.0 är formerna text, inte bilder.
    expect(container.querySelectorAll('header [data-marke="ordmarke"]').length).toBe(1);
    expect(container.querySelectorAll('header [data-marke="monogram"]').length).toBe(1);
    expect(container.querySelectorAll("header img").length).toBe(0);
  });
});

describe("⛔ panelens och logotypens bredd, mätta ur SessionStudio, inte gissade (#161)", () => {
  /*
   * ⛔ RÄTTAD 2026-09-28: panelens bredd (288/72) OCH avataren (32px) var en
   * uppskattning, inte en mätning. De riktiga talen kommer ur
   * sessions-platform/apps/web/src/components/AppSidebar.jsx (panelen) och
   * .../AppHeader.jsx (logorutan), och de är INTE samma tal som varandra:
   * panelen är 184/44, logorutan är 180/40. Två olika rutor, två olika
   * skäl (asidet har `px-0.5`, logorutan har det inte), alltså TVÅ tokenpar,
   * inte ett gemensamt.
   *
   * ⛔ INTE ETT NÄRVAROGREP. Provet mäter inte "står ordet någonstans", det
   * extraherar VILKA `w-(--namn)`-klasser varje fil faktiskt använder och
   * kräver att rätt fil äger rätt par. En fil som byter till en egen
   * literal (`w-72`) tappar sin post ur mängden och gör provet rött.
   */
  const har = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
  const gruppanelKalla = har("../components/OpsGruppanel.jsx");
  const brandKalla = har("../components/OpsBrand.jsx");
  const tokensKalla = har("../../tokens/tokens.css");

  /** @param {string} kalla @param {string} namn @returns {Set<string>} */
  const tokennamn = (kalla, namn) => new Set([...kalla.matchAll(new RegExp(`w-\\(--${namn}(-infalld)?\\)`, "g"))].map((m) => m[0]));

  it("OpsGruppanel äger --panel-bredd/-infalld, som en riktig Tailwind-klass", () => {
    expect([...tokennamn(gruppanelKalla, "panel-bredd")].sort()).toEqual(["w-(--panel-bredd)", "w-(--panel-bredd-infalld)"]);
  });

  it("OpsBrand äger --logo-bredd/-infalld, som en riktig Tailwind-klass", () => {
    expect([...tokennamn(brandKalla, "logo-bredd")].sort()).toEqual(["w-(--logo-bredd)", "w-(--logo-bredd-infalld)"]);
  });

  it("alla fyra token är deklarerade i tokens.css, med de uppmätta talen", () => {
    expect(tokensKalla).toMatch(/--panel-bredd:\s*184px/);
    expect(tokensKalla).toMatch(/--panel-bredd-infalld:\s*44px/);
    expect(tokensKalla).toMatch(/--logo-bredd:\s*180px/);
    expect(tokensKalla).toMatch(/--logo-bredd-infalld:\s*40px/);
  });

  it("panelen bär sin klass i DOM, per läge", () => {
    const utfalld = render(
      <OpsAppShell nav={NAV} activeHref="/" grupper={{ lista: GRUPPER, aktiv: "bolaget", onValj: () => {}, infalld: false }}>
        <p>Innehåll</p>
      </OpsAppShell>,
    );
    expect(utfalld.container.querySelector(".w-\\(--panel-bredd\\)")).toBeTruthy();
    expect(utfalld.container.querySelector(".w-\\(--panel-bredd-infalld\\)")).toBeFalsy();
    utfalld.unmount();

    const infalld = render(
      <OpsAppShell nav={NAV} activeHref="/" grupper={{ lista: GRUPPER, aktiv: "bolaget", onValj: () => {}, infalld: true }}>
        <p>Innehåll</p>
      </OpsAppShell>,
    );
    expect(infalld.container.querySelector(".w-\\(--panel-bredd-infalld\\)")).toBeTruthy();
    infalld.unmount();
  });

  it("logotyprutan bär sin klass i DOM, per läge, med båda formerna alltid monterade", () => {
    const utfalld = render(
      <OpsAppShell nav={NAV} activeHref="/" brand="Bolag Ops" grupper={{ lista: GRUPPER, aktiv: "bolaget", onValj: () => {}, infalld: false }}>
        <p>Innehåll</p>
      </OpsAppShell>,
    );
    expect(utfalld.container.querySelector("header [class*=\"md:w-(--logo-bredd)\"]")).toBeTruthy();
    expect(utfalld.container.querySelectorAll("header [data-marke]").length).toBeGreaterThanOrEqual(2);
    utfalld.unmount();

    const infalld = render(
      <OpsAppShell nav={NAV} activeHref="/" brand="Bolag Ops" grupper={{ lista: GRUPPER, aktiv: "bolaget", onValj: () => {}, infalld: true }}>
        <p>Innehåll</p>
      </OpsAppShell>,
    );
    expect(infalld.container.querySelector("header .w-\\(--logo-bredd-infalld\\)")).toBeTruthy();
    expect(infalld.container.querySelectorAll("header [data-marke]").length).toBeGreaterThanOrEqual(2);
    infalld.unmount();
  });
});

import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { OpsBrand } from "../components/OpsBrand.jsx";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import gammal from "./__fixturer__/marke-utan-bild-0305.json";

/**
 * 0.306.0 (cllp/lifehub.app#1239, CP 2026-12-09): märket kan vara en bild. Loggan i den utfällda formen, ikonen i den
 * infällda och på telefon, med strecket och gruppens namn bredvid. Utan `bild` är märket text, exakt som förut.
 *
 * Det som mäts här är vad som ritas och med vilka klasser (jsdom kör ingen CSS). "Exakt som förut" mäts mot en fixtur:
 * `__fixturer__/marke-utan-bild-0305.json` är HTML:en som `OpsBrand` ur origin/main (0.305.0) ritade för samma tre fall,
 * genererad ur den versionens källa och inte ur den här. Ett prov som jämför den nya koden mot sig själv hade varit grönt
 * vad den än gjorde (arbetsreglernas punkt 4, tautologisk lista).
 */

const BILD = {
  logga: { ljus: "/brand/logga-ljus.png", mork: "/brand/logga-mork.png" },
  ikon: { ljus: "/brand/ikon-ljus.png", mork: "/brand/ikon-mork.png" },
};

/** @param {() => void} kor @param {RegExp} message */
function forvantaKrasch(kor, message) {
  const tyst = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    expect(kor).toThrow(message);
  } finally {
    tyst.mockRestore();
  }
}

/** @param {Element | null | undefined} el */
const bilderI = (el) => [...(el?.querySelectorAll("img") ?? [])];

describe("utan bild: samma utdata som 0.305.0", () => {
  it("infälld, utfälld och utan panel ritar samma HTML som origin/main", () => {
    const fall = {
      infalld: <OpsBrand panelInfalld undertext="Travel" />,
      utfalld: <OpsBrand panelInfalld={false} undertext="Travel" />,
      utanPanel: <OpsBrand undertext="Bolag Ops" />,
    };
    // Golv: fixturen har alla tre fallen, annars jämför provet mot ingenting.
    expect(Object.keys(gammal).sort()).toEqual(Object.keys(fall).sort());
    for (const [namn, el] of Object.entries(fall)) {
      const { container, unmount } = render(el);
      expect(container.innerHTML, namn).toBe(/** @type {Record<string, string>} */ (gammal)[namn]);
      unmount();
    }
  });

  it("i skalet utan bild är länken dold under lg, som i 0.87.0, också med en vald grupp", () => {
    const { container } = render(
      <OpsAppShell brand={<OpsBrand namn="LIFE HUB" />} nav={[{ href: "/", label: "Idag" }]} activeHref="/" grupper={{ lista: [{ id: "g1", namn: "Travel" }], aktiv: "g1", onValj: () => {} }}>
        <p>x</p>
      </OpsAppShell>,
    );
    const klass = container.querySelector('header a[href="/"]')?.className ?? "";
    expect(klass).toMatch(/(^| )hidden( |$)/);
    expect(klass).toContain("lg:flex");
    expect(bilderI(container.querySelector("header"))).toHaveLength(0);
  });
});

describe("bild.logga: loggan i ordmärkets ruta", () => {
  it("två bilder, en per tema, i stället för raderna; monogrammet står kvar som text", () => {
    const { container } = render(<OpsBrand namn="LIFE HUB" panelInfalld={false} undertext="Travel" bild={{ logga: BILD.logga }} />);
    const ordmarke = container.querySelector('[data-marke="ordmarke"]');
    const bilder = bilderI(ordmarke);
    expect(bilder).toHaveLength(2);
    expect(bilder.map((b) => b.getAttribute("src"))).toEqual([BILD.logga.ljus, BILD.logga.mork]);
    expect(bilder[0].className).toContain("ops-ordmarke-ljus");
    expect(bilder[1].className).toContain("ops-ordmarke-mork");
    for (const b of bilder) {
      expect(b.getAttribute("alt")).toBe("");
      expect(b.className).toContain("object-contain");
    }
    expect(ordmarke?.querySelector('[data-marke="rad1"]')).toBeNull();
    expect(ordmarke?.querySelector('[data-marke="rad2"]')).toBeNull();
    expect(container.querySelector('[data-marke="ruta"]')?.textContent).toBe("LH");
  });

  it("utan panel (ingen grupp): loggan i en ruta på 180 x 40 px från md", () => {
    const { container } = render(<OpsBrand namn="LIFE HUB" bild={{ logga: BILD.logga }} />);
    const ordmarke = container.querySelector('[data-marke="ordmarke"]');
    expect(bilderI(ordmarke)).toHaveLength(2);
    expect(ordmarke?.querySelector(".w-\\(--logo-bredd\\)")?.className).toContain("h-10");
    expect(ordmarke?.querySelector('[data-marke="rad1"]')).toBeNull();
  });

  it("namnet står kvar en gång för skärmläsare, och formerna är dolda för den", () => {
    const { container } = render(<OpsBrand namn="LIFE HUB" panelInfalld undertext="Travel" bild={BILD} />);
    expect(container.querySelector(".sr-only")?.textContent).toBe("LIFE HUB, Travel");
    expect(container.querySelector('[data-marke="ordmarke"]')?.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector('[data-marke="monogram"]')?.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("bild.ikon: ikonen i stället för monogrammet", () => {
  it("två bilder i rutans mått, ingen bokstav och ingen kant", () => {
    const { container } = render(<OpsBrand namn="LIFE HUB" panelInfalld undertext="Travel" bild={{ ikon: BILD.ikon }} />);
    const ruta = container.querySelector('[data-marke="ruta"]');
    const bilder = bilderI(ruta);
    expect(bilder.map((b) => b.getAttribute("src"))).toEqual([BILD.ikon.ljus, BILD.ikon.mork]);
    expect(bilder[0].className).toContain("ops-ordmarke-ljus");
    expect(bilder[1].className).toContain("ops-ordmarke-mork");
    expect(ruta?.textContent).toBe("");
    expect(ruta?.className).toContain("size-10");
    expect(ruta?.className).not.toMatch(/(^| )border( |$)/);
    // Ordmärket är text när bara ikonen är given.
    expect(container.querySelector('[data-marke="rad1"]')?.textContent).toBe("LIFE HUB");
  });

  it("gruppens namn och strecket visas under md (telefon), både med panelen infälld och utfälld i state", () => {
    for (const panelInfalld of [true, false]) {
      const { container, unmount } = render(<OpsBrand namn="LIFE HUB" panelInfalld={panelInfalld} undertext="Travel" bild={BILD} />);
      const namn = container.querySelector('[data-marke="gruppnamn"]');
      expect(namn?.textContent).toBe("Travel");
      expect(namn?.className).toContain("max-md:flex");
      expect(namn?.querySelector(".w-px")).not.toBeNull();
      unmount();
    }
  });

  it("utan ikon visas gruppens namn inte under md (bara loggan ändrar inte telefonen)", () => {
    const { container } = render(<OpsBrand namn="LIFE HUB" panelInfalld undertext="Travel" bild={{ logga: BILD.logga }} />);
    expect(container.querySelector('[data-marke="gruppnamn"]')?.className).not.toContain("max-md:flex");
  });
});

describe("i skalet: bild följer med klonen, och telefonen visar ikon, streck och grupp", () => {
  const GRUPPER = [{ id: "g1", namn: "Travel" }];
  /** @param {any} brand @param {any} grupper */
  const skal = (brand, grupper) =>
    render(
      <OpsAppShell brand={brand} nav={[{ href: "/", label: "Idag" }]} activeHref="/" grupper={grupper}>
        <p>x</p>
      </OpsAppShell>,
    );

  it("infälld: ikonen i rutan, gruppens namn bredvid, loggan i ordmärket", () => {
    const { container } = skal(<OpsBrand namn="LIFE HUB" bild={BILD} />, { lista: GRUPPER, aktiv: "g1", onValj: () => {}, infalld: true, onInfalld: () => {} });
    const lank = container.querySelector('header a[href="/"]');
    expect(bilderI(lank?.querySelector('[data-marke="ruta"]')).map((b) => b.getAttribute("src"))).toEqual([BILD.ikon.ljus, BILD.ikon.mork]);
    expect(bilderI(lank?.querySelector('[data-marke="ordmarke"]')).map((b) => b.getAttribute("src"))).toEqual([BILD.logga.ljus, BILD.logga.mork]);
    expect(lank?.querySelector('[data-marke="gruppnamn"]')?.textContent).toBe("TRAVEL");
  });

  it("med ikon och vald grupp är länken synlig under md, dold mellan md och lg och synlig från lg", () => {
    const { container } = skal(<OpsBrand namn="LIFE HUB" bild={BILD} />, { lista: GRUPPER, aktiv: "g1", onValj: () => {} });
    const klass = container.querySelector('header a[href="/"]')?.className ?? "";
    expect(klass).not.toMatch(/(^| )hidden( |$)/);
    expect(klass).toMatch(/(^| )flex( |$)/);
    expect(klass).toContain("md:hidden");
    expect(klass).toContain("lg:flex");
    expect(klass).toContain("max-md:min-h-11");
    expect(container.querySelector('header [data-marke="gruppnamn"]')?.className).toContain("max-md:flex");
  });

  it("utan vald grupp, i översikten och utan ikon står länken dold under lg som förut", () => {
    const fall = [
      skal(<OpsBrand namn="LIFE HUB" bild={BILD} />, { lista: [], aktiv: "", onValj: () => {} }),
      skal(<OpsBrand namn="LIFE HUB" bild={BILD} />, { lista: GRUPPER, aktiv: "g1", onValj: () => {}, oversikt: { aktiv: true, onValj: () => {} } }),
      skal(<OpsBrand namn="LIFE HUB" bild={{ logga: BILD.logga }} />, { lista: GRUPPER, aktiv: "g1", onValj: () => {} }),
    ];
    for (const { container, unmount } of fall) {
      const klass = container.querySelector('header a[href="/"]')?.className ?? "";
      expect(klass).toMatch(/(^| )hidden( |$)/);
      expect(klass).not.toContain("md:hidden");
      unmount();
    }
  });
});

describe("bild prövas", () => {
  it("vägrar ett halvt par, en okänd nyckel och fel typ", () => {
    // @ts-expect-error avsiktligt halvt par
    forvantaKrasch(() => render(<OpsBrand bild={{ logga: { ljus: "/a.png" } }} />), /bild\.logga är \{ ljus, mork \}/);
    // @ts-expect-error avsiktligt okänd nyckel
    forvantaKrasch(() => render(<OpsBrand bild={{ favicon: BILD.ikon }} />), /okänd nyckel "favicon"/);
    // @ts-expect-error avsiktligt fel typ
    forvantaKrasch(() => render(<OpsBrand bild="/logga.png" />), /bild är \{ logga\?/);
  });
});

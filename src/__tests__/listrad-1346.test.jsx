import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LANGTRYCK_MS } from "../lib/apparark.js";
import { OpsListrad, OpsListradLista } from "../components/OpsListrad.jsx";
import { RadGester as OpsRadGester } from "../components/RadGester.jsx";
import { OpsEventList } from "../components/OpsEventList.jsx";
import { OpsHandelsePanel } from "../components/OpsHandelsePanel.jsx";
import { idagradTillHandelse } from "../components/OpsRadPanel.jsx";

/*
 * cllp/lifehub.app#1346 (CP 2026-12-15): en listrad för allt som listas och kan fällas ut, och detaljpanelen utan rutor och streck.
 * Skissen: skiss-lista/rita.py och skiss-detalj/rita.py. Måtten mäts i en webbläsare (`check-skalyta`), här provas formen.
 */

const STATUS = { akut: "Akut", klart: "Klar", oppet: "Ny" };

describe("OpsListrad", () => {
  const rita = (/** @type {Partial<Parameters<typeof OpsListrad>[0]>} */ p = {}) =>
    render(
      <OpsListradLista ariaLabel="Prov">
        <OpsListrad namn="Godkänn faktura 1001" titel="Godkänn faktura 1001" slag={1} slagLabel="Uppgift" ikon={<svg data-ikon="" />} {...p} />
      </OpsListradLista>,
    );

  it("ritar kanten som en smal list med ordet först, ikonen och titeln på en rad", () => {
    const { container } = rita();
    const rad = /** @type {HTMLElement} */ (container.querySelector("[data-listrad]"));
    const kant = /** @type {HTMLElement} */ (rad.querySelector("[data-listrad-kant]"));
    expect(kant).toHaveClass("w-0.75", "rounded-full", "bg-slag-1", "my-1");
    expect(kant.className).not.toMatch(/border-l/);
    expect(rad.textContent?.startsWith("Uppgift")).toBe(true);
    expect(rad.querySelector("[data-listrad-ikon] [data-ikon]")).not.toBeNull();
    expect(rad.querySelector("[data-titel] .truncate")).not.toBeNull();
    // Ingen pil när inget kan fällas ut.
    expect(rad.querySelector("[data-listrad-pil]")).toBeNull();
    // ⛔ CP 2026-12-15: "Listningen skulle ju inte vara i en egen ruta". Ingen bakgrund, rundning eller kant runt listan.
    expect(container.querySelector("[data-listradlista]")?.className).not.toMatch(/bg-|rounded|border/);
  });

  it("akut är en röd prick före titeln med ordet för skärmläsaren, och hur sent något är står i rött i meta-raden", () => {
    const { container } = rita({
      akut: "Akut",
      meta: [
        { id: "nar", fara: true, innehall: "27 dagar sen" },
        { id: "slag", innehall: "Uppgift" },
        { id: "nr", innehall: "#635" },
      ],
    });
    const rad = /** @type {HTMLElement} */ (container.querySelector("[data-listrad]"));
    expect(rad.querySelector("[data-listrad-akut]")).toHaveClass("bg-danger");
    expect(within(rad).getByText("Akut:")).toHaveClass("sr-only");
    const meta = /** @type {HTMLElement} */ (rad.querySelector("[data-listrad-meta]"));
    expect(meta.textContent).toBe("27 dagar sen·Uppgift·#635");
    expect(meta.querySelector('[data-meta="nar"]')).toHaveClass("text-danger");
    expect(meta.querySelector('[data-meta="slag"]')).not.toHaveClass("text-danger");
  });

  it("säger till när raden fälls ut och ihop", () => {
    const vaxla = vi.fn();
    rita({ utfallning: "Text", onVaxla: vaxla });
    const pil = screen.getByRole("button", { name: "Visa detaljer för Godkänn faktura 1001" });
    fireEvent.click(pil);
    fireEvent.click(pil);
    expect(vaxla.mock.calls).toEqual([[true], [false]]);
  });

  it("⛔ ett tryck på raden fäller ut den, men ett tryck på en länk i raden gör bara sin egen sak (cllp/lifehub.app#1346)", () => {
    const vaxla = vi.fn();
    const { container } = rita({ utfallning: "Text", onVaxla: vaxla, meta: [{ id: "nr", innehall: <a href="#99">#99</a> }] });
    const rad = /** @type {HTMLElement} */ (container.querySelector("[data-listrad]"));
    fireEvent.click(screen.getByRole("link", { name: "#99" }));
    expect(rad.hasAttribute("data-oppen")).toBe(false);
    fireEvent.click(screen.getByText("Godkänn faktura 1001"));
    expect(rad.hasAttribute("data-oppen")).toBe(true);
    expect(screen.getByRole("button", { name: "Visa detaljer för Godkänn faktura 1001" }).getAttribute("aria-expanded")).toBe("true");
    // Pilen fäller ihop, och trycket räknas en gång (det bubblar till raden men tas inte två gånger).
    fireEvent.click(screen.getByRole("button", { name: "Visa detaljer för Godkänn faktura 1001" }));
    expect(rad.hasAttribute("data-oppen")).toBe(false);
    expect(vaxla.mock.calls).toEqual([[true], [false]]);
  });

  it("en rad utan något att fälla ut tar inget tryck", () => {
    const { container } = rita({});
    fireEvent.click(screen.getByText("Godkänn faktura 1001"));
    expect(container.querySelector("[data-listrad]")?.hasAttribute("data-oppen")).toBe(false);
    expect(container.querySelector("[data-listrad] .cursor-pointer")).toBeNull();
  });

  it("har högst en etikett och tiden till höger", () => {
    const { container } = rita({ etikett: "Ny", tid: "09.00" });
    expect(container.querySelectorAll("[data-listrad-etikett]")).toHaveLength(1);
    expect(container.querySelector("[data-listrad-tid]")?.textContent).toBe("09.00");
  });

  it("fäller ut på plats med text, bilagor och knappar, den första ifylld och de andra tysta", () => {
    const godkann = vi.fn();
    const { container } = rita({
      utfallning: "Fakturan på 12 400 kr väntar.",
      bilagor: <a href="#bilaga">LIFE HUB SMALL.png</a>,
      knappar: [
        { id: "godkann", etikett: "Godkänn", onClick: godkann },
        { id: "oppna", etikett: "Öppna", onClick: () => {} },
        { id: "senare", etikett: "Senare", onClick: () => {} },
      ],
    });
    const pil = screen.getByRole("button", { name: "Visa detaljer för Godkänn faktura 1001" });
    const utfallning = /** @type {HTMLElement} */ (container.querySelector("[data-listrad-utfallning]"));
    expect(pil).toHaveAttribute("aria-expanded", "false");
    expect(utfallning).not.toBeVisible();
    fireEvent.click(pil);
    expect(pil).toHaveAttribute("aria-expanded", "true");
    expect(utfallning).toBeVisible();
    expect(container.querySelector("[data-listrad]")).toHaveAttribute("data-oppen");
    const knappar = within(/** @type {HTMLElement} */ (utfallning.querySelector("[data-listrad-knappar]"))).getAllByRole("button");
    expect(knappar.map((k) => k.textContent)).toEqual(["Godkänn", "Öppna", "Senare"]);
    expect(knappar[0]).toHaveClass("bg-accent");
    expect(knappar[1]).not.toHaveClass("bg-accent");
    fireEvent.click(knappar[0]);
    expect(godkann).toHaveBeenCalled();
    expect(within(utfallning).getByRole("link", { name: "LIFE HUB SMALL.png" })).toBeInTheDocument();
  });

  it("kastar på en knapp utan åtgärd, en färg utan ord och ett märke som inte är data-", () => {
    const fel = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => rita({ knappar: [{ id: "x", etikett: "Död" }] })).toThrow(/död knapp/);
    expect(() => rita({ slagLabel: undefined })).toThrow(/slagLabel/);
    expect(() => rita({ markor: { className: "x" } })).toThrow(/data-märken/);
    fel.mockRestore();
  });

  it("ritas som div när anroparen redan ritar listans li", () => {
    const { container } = render(
      <ul>
        <li data-omslag="">
          <OpsListrad som="div" namn="Rad" titel="Rad" />
        </li>
      </ul>,
    );
    expect(container.querySelector("[data-omslag] > div[data-listrad]")).not.toBeNull();
    expect(container.querySelectorAll("li")).toHaveLength(1);
  });

  it("en preliminär post har en streckad kant", () => {
    const { container } = rita({ preliminar: true });
    expect(container.querySelector("[data-listrad-kant]")).toHaveClass("border-dashed", "border-l-3", "border-l-slag-1");
  });
});

describe("OpsRadGester, långtrycket på en egen listrad", () => {
  it("lägger gesterna runt raden utan ⋮, och ett svep utan ord kastar", () => {
    const { container } = render(
      <OpsListrad namn="Ärende 7" titel="Ärende 7" utfallning="Text" omslag={(inre) => <OpsRadGester namn="Ärende 7" poster={[{ id: "nal", etikett: "Nåla överst", onValj: () => {} }]}>{inre}</OpsRadGester>} />,
    );
    expect(container.querySelector("[data-ops-radgester] [data-titel]")).not.toBeNull();
    expect(screen.queryByRole("button", { name: /Åtgärder/ })).toBeNull();
    expect(() => render(<OpsRadGester namn="x" poster={[]} bockaAv={() => {}}>rad</OpsRadGester>)).toThrow(/bockaAvEtikett/);
  });
});

describe("en post utan rubrik fäller inte listan", () => {
  it("⛔ Idag och kalenderns dagpanel ritar \"Utan rubrik\" i stället för att kasta, och pilen bär samma namn", () => {
    render(<OpsEventList rader events={[{ id: "tom", title: "", daysLeft: 1, when: "Om 1 dag", details: <p>Text.</p> }]} />);
    expect(screen.getByText("Utan rubrik")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Visa detaljer för Utan rubrik" })).toBeInTheDocument();
  });
});

describe("OpsEventList ritar OpsListrad (Idag och Kommande)", () => {
  const RAD = {
    id: "uppgift:635",
    title: "Godkänn och skicka faktura 1001 till Provkunden",
    daysLeft: -27,
    when: "27 dagar sen",
    deadline: "Senast 18 nov",
    kind: "Uppgift",
    kindIcon: <svg data-ikon="" />,
    slag: /** @type {1} */ (1),
    slagLabel: "Uppgift",
    role: "Agent",
    status: /** @type {"akut"} */ ("akut"),
    url: "https://example.test/635",
    urlLabel: "#635",
    details: <p>Fakturan på 12 400 kr ligger i bokföringen.</p>,
  };

  it("har ingen märkesrad ovanför titeln: brådskan, rollen och typen står i meta-raden", () => {
    const { container } = render(<OpsEventList rader events={[RAD]} statusWords={STATUS} />);
    const rad = /** @type {HTMLElement} */ (container.querySelector("[data-listrad]"));
    const meta = /** @type {HTMLElement} */ (rad.querySelector("[data-listrad-meta]"));
    expect(meta.querySelector('[data-meta="nar"]')).toHaveClass("text-danger");
    expect(meta.querySelector('[data-meta="nar"]')?.textContent).toBe("Försenat: 27 dagar sen");
    expect(within(meta).getByText("Försenat:", { exact: false })).toHaveClass("sr-only");
    expect(meta.textContent).toContain("Uppgift");
    expect(meta.textContent).toContain("Agent");
    expect(meta.textContent).toContain("#635");
    // ⛔ Deadlinen står på raden efter tiden (CP i lifehub.app: "Om det finns en deadline på aktiviteten så skriv det."), en gång.
    expect(meta.querySelector('[data-meta="deadline"]')?.textContent).toBe("Senast 18 nov");
    expect(meta.textContent?.split("Senast 18 nov")).toHaveLength(2);
    // Akut är en prick, inte ett märke, och inga piller står på raden.
    expect(rad.querySelector("[data-listrad-akut]")).not.toBeNull();
    expect(rad.querySelector("[data-listrad-etikett]")).toBeNull();
    expect(rad.querySelector("[data-datumrad]")).toBeNull();
  });

  it("den utfällda raden bär källans första knapp ifylld, Öppna och källans övriga", () => {
    const godkann = vi.fn();
    const radkallor = {
      uppgift: {
        etikett: "Uppgifter",
        atgarder: () => [
          { id: "godkann", etikett: "Godkänn", onClick: godkann },
          { id: "senare", etikett: "Senare", onClick: () => {} },
        ],
      },
    };
    const { container } = render(<OpsEventList rader radkallor={radkallor} events={[RAD]} statusWords={STATUS} />);
    fireEvent.click(screen.getByRole("button", { name: `Visa detaljer för ${RAD.title}` }));
    const knappar = within(/** @type {HTMLElement} */ (container.querySelector("[data-listrad-knappar]"))).getAllByRole("button");
    expect(knappar.map((k) => k.textContent)).toEqual(["Godkänn", "Öppna", "Senare"]);
    expect(knappar[0]).toHaveClass("bg-accent");
    expect(within(/** @type {HTMLElement} */ (container.querySelector("[data-listrad-utfallning]"))).getByText("Fakturan på 12 400 kr ligger i bokföringen.")).toBeVisible();
  });

  it("en status som inte är akut är radens enda etikett, och Försenat står i rött som rubrik", () => {
    const { container } = render(<OpsEventList rader tidsrubriker events={[{ ...RAD, status: /** @type {"klart"} */ ("klart") }]} statusWords={STATUS} />);
    expect(container.querySelector("[data-listrad-etikett]")?.textContent).toBe("Klar");
    expect(screen.getByRole("heading", { name: "Försenat" })).toHaveClass("text-danger");
  });
});

describe("anteckningen som radens korta text", () => {
  it("en rad utan details fäller ut sin anteckning", () => {
    render(<OpsEventList events={[{ id: "a", title: "Faktum", daysLeft: 2, anteckning: "Betalningsdatum saknas." }]} />);
    fireEvent.click(screen.getByRole("button", { name: "Visa detaljer för Faktum" }));
    expect(screen.getByText("Betalningsdatum saknas.")).toBeVisible();
  });
});

describe("Detaljpanelen utan rutor och streck", () => {
  const RAD = {
    id: "ekonomi:forsakring",
    title: "Gruppförsäkring (AB) förfaller",
    daysLeft: -76,
    when: "76 dagar sen",
    deadline: "Förföll 30 sep",
    kind: "Faktum",
    slag: /** @type {3} */ (3),
    slagLabel: "Faktum",
    fakta: [
      { etikett: "Belopp", varde: "7 470 kr" },
      { etikett: "Försäkringsgivare", varde: "Provförsäkring AB", under: "000000-0001" },
    ],
    anteckning: "Markerad som hanterad 11 sep. Betalningsdatum saknas.",
    hjalp: "Försvinner när underlaget ändras.",
  };

  it("datumet är en rad i rött, faktan etikett och värde, anteckningen i en mjuk ruta och systemtexten bakom frågetecknet", () => {
    const handelse = idagradTillHandelse(RAD, "Ekonomi", "Från", {});
    expect(handelse).toMatchObject({ nar: "Förföll 30 sep", narTillagg: "76 dagar sen", forsenad: true });
    const { container } = render(
      <OpsHandelsePanel
        handelse={handelse}
        onTillbaka={() => {}}
        knapprad={{ atgarder: [{ id: "oppna", etikett: "Öppna i Ekonomi", href: "/ekonomi" }], dela: { skal: "Försäkringar delas inte härifrån.", istallet: "Skriv en händelse." } }}
      />,
    );
    const info = /** @type {HTMLElement} */ (container.querySelector("[data-handelseinfo]"));
    expect(info.className).not.toMatch(/\bborder\b|bg-raised/);
    expect(info.firstElementChild).toHaveClass("text-danger");
    expect(info.querySelector("[data-handelsedatum]")?.textContent).toBe("Förföll 30 sep· 76 dagar sen");
    expect(container.querySelector("[data-handelsemeta]")?.textContent).toBe("Faktum·Från Ekonomi");
    expect(container.querySelector("[data-handelsekant]")).toHaveClass("bg-slag-3", "w-0.75");
    const fakta = /** @type {HTMLElement} */ (container.querySelector("[data-handelsefakta]"));
    expect(within(fakta).getByText("000000-0001")).toHaveClass("text-ink-muted");
    expect(fakta.className).not.toMatch(/divide|border/);
    const anteckning = /** @type {HTMLElement} */ (container.querySelector("[data-handelseanteckning]"));
    expect(anteckning).toHaveClass("bg-hover");
    expect(anteckning.className).not.toMatch(/\bborder\b/);
    // Systemtexten och skälet till att den inte delas står bakom frågetecknet, inte i panelen.
    const hjalp = /** @type {HTMLElement} */ (container.querySelector("[data-handelsehjalp] details"));
    expect(hjalp).not.toHaveAttribute("open");
    expect(within(hjalp).getByText("Försvinner när underlaget ändras.")).toBeInTheDocument();
    expect(hjalp.querySelector("[data-knapprad-skal]")).not.toBeNull();
    // Längst ned bara huvudknappen, ifylld, utan streck.
    const knapprad = /** @type {HTMLElement} */ (container.querySelector("[data-knapprad]"));
    expect(knapprad.className).not.toMatch(/border-t/);
    // Knapparna står i faktans kolumn, efter typens kant, som i skissen.
    expect(knapprad).toHaveClass("pl-7.75");
    expect(knapprad.querySelector("[data-knapprad-skal]")).toBeNull();
    const knappar = within(knapprad).getAllByRole("link");
    expect(knappar.map((k) => k.textContent)).toEqual(["Öppna i Ekonomi"]);
    expect(knappar[0]).toHaveClass("bg-accent");
  });
});

describe("OpsListrad: oppna (cllp/lifehub.app#1489)", () => {
  const rita = (/** @type {() => void} */ onOppna) =>
    render(
      <OpsListradLista ariaLabel="Prov">
        <OpsRadGester namn="Rad" poster={[{ id: "a", etikett: "Åtgärd", onValj: () => {} }]}>
          <OpsListrad som="div" namn="Rad" titel="Rad" utfallning="Text" oppna={{ etikett: "Öppna", onOppna }} />
        </OpsRadGester>
      </OpsListradLista>,
    );

  it("knappen syns bara när raden är utfälld, med 44 px träffyta, och anropar onOppna", () => {
    const onOppna = vi.fn();
    const { container } = rita(onOppna);
    expect(container.querySelector("[data-listrad-oppna]")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Visa detaljer för Rad" }));
    const knapp = screen.getByRole("button", { name: "Öppna" });
    expect(knapp).toHaveClass("size-11", "focus-visible:outline-accent");
    fireEvent.click(knapp);
    expect(onOppna).toHaveBeenCalledTimes(1);
    // Raden är fortfarande utfälld: ett tryck på knappen fäller inte ihop den.
    expect(container.querySelector("[data-listrad]")?.hasAttribute("data-oppen")).toBe(true);
  });

  it("ett tryck på knappen startar inget långtryck, men ett tryck på raden gör det", async () => {
    rita(() => {});
    fireEvent.click(screen.getByRole("button", { name: "Visa detaljer för Rad" }));
    const langt = (/** @type {Element} */ mal) => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
      fireEvent.pointerDown(mal, { pointerType: "touch", button: 0, clientX: 5, clientY: 5 });
      act(() => vi.advanceTimersByTime(LANGTRYCK_MS + 50));
      vi.useRealTimers();
    };
    langt(screen.getByRole("button", { name: "Öppna" }));
    expect(screen.queryByRole("menuitem")).toBeNull();
    langt(screen.getByText("Text"));
    expect(await screen.findByRole("menuitem", { name: "Åtgärd" })).toBeTruthy();
  });

  it("utan propen finns ingen knapp", () => {
    const { container } = render(
      <OpsListradLista ariaLabel="Prov">
        <OpsListrad namn="Rad" titel="Rad" utfallning="Text" forvaltOppen />
      </OpsListradLista>,
    );
    expect(container.querySelector("[data-listrad-oppna]")).toBeNull();
  });
});

import { createElement } from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OpsGruppanel } from "../components/OpsGruppanel.jsx";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { validateModuler } from "../lib/modul.js";

/**
 * Appens egna rader i gruppanelen och pluset (0.304.0, cllp/lifehub.app#1232 skiva 0). Appen behövde "+ Min privata yta" för den som
 * saknar ett hem, efter "Skapa grupp" i sidomenyn och efter "Ny grupp" i pluset, och hade bara en låtsasmodul att bära den i pluset.
 *
 * ⛔ SETT FALLA (regel 4): rött mot 0.303.0 (`extraRader` och `skapa.rader` finns inte, ingen rad ritas), grönt med grenen.
 */

const GRUPPER = [{ id: "a", namn: { sv: "Alfa" } }];
const ikon = (id = "hem") => createElement("svg", { "data-ikon": id });

/** @param {Record<string, any>} [over] */
const EXTRA = (over = {}) => ({ id: "privat", etikett: { sv: "Min privata yta", en: "My private space" }, onValj: () => {}, ...over });

describe("OpsGruppanel extraRader", () => {
  it("ritas efter Skapa grupp i samma streckade form, utfälld och i den infällda remsan", () => {
    const { rerender, container } = render(<OpsGruppanel grupper={GRUPPER} aktiv="a" onValj={() => {}} onSkapa={() => {}} extraRader={[EXTRA()]} />);
    const rad = screen.getByRole("button", { name: "Min privata yta" });
    const skapa = screen.getByRole("button", { name: "Skapa grupp" });
    expect(rad.getAttribute("data-extra-rad")).toBe("privat");
    // Samma streckade form som Skapa grupp.
    expect(rad.className).toContain("border-dashed");
    // Efter Skapa grupp i dokumentordning.
    expect(skapa.compareDocumentPosition(rad) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    rerender(<OpsGruppanel grupper={GRUPPER} aktiv="a" onValj={() => {}} onSkapa={() => {}} extraRader={[EXTRA()]} infalld />);
    const infalld = /** @type {HTMLElement} */ (container.querySelector('[data-extra-rad="privat"]'));
    expect(infalld.getAttribute("aria-label")).toBe("Min privata yta");
    expect(infalld.getAttribute("title")).toBe("Min privata yta");
    expect(infalld.className).toContain("size-10");
  });

  it("etiketten följer språket, och hjälpen står bakom ett frågetecken", () => {
    render(<OpsGruppanel grupper={GRUPPER} aktiv="a" onValj={() => {}} sprak="en" extraRader={[EXTRA({ hjalp: { sv: "En yta bara för dig.", en: "A space just for you." } })]} />);
    expect(screen.getByRole("button", { name: "My private space" })).toBeTruthy();
    expect(screen.getByText("A space just for you.").closest("details")).not.toBeNull();
    expect(screen.getByText("Show explanation: My private space")).toBeTruthy();
  });

  it("⛔ väntar med verbet medan onValj ger ett löfte, spärrar ett andra tryck och blir tryckbar igen", async () => {
    /** @type {(v?: unknown) => void} */
    let klar = () => {};
    const onValj = vi.fn(() => new Promise((r) => { klar = r; }));
    render(<OpsGruppanel grupper={GRUPPER} aktiv="a" onValj={() => {}} extraRader={[EXTRA({ onValj, busyLabel: "Skapar din yta…" })]} />);
    const rad = screen.getByRole("button", { name: "Min privata yta" });
    fireEvent.click(rad);
    expect(rad.getAttribute("aria-busy")).toBe("true");
    expect(rad.textContent).toContain("Skapar din yta…");
    fireEvent.click(rad);
    expect(onValj).toHaveBeenCalledTimes(1);
    await act(async () => klar());
    expect(rad.getAttribute("aria-busy")).toBeNull();
    expect(rad.textContent).not.toContain("Skapar din yta…");
    fireEvent.click(rad);
    expect(onValj).toHaveBeenCalledTimes(2);
  });

  it("⛔ ett avvisat löfte ger ett fel vid raden, och raden går att trycka igen", async () => {
    const onValj = vi.fn(() => Promise.reject(new Error("nej")));
    render(<OpsGruppanel grupper={GRUPPER} aktiv="a" onValj={() => {}} extraRader={[EXTRA({ onValj })]} />);
    const rad = screen.getByRole("button", { name: "Min privata yta" });
    fireEvent.click(rad);
    expect(rad.textContent).toContain("Skapar…");
    expect(await screen.findByRole("alert")).toHaveTextContent("Det gick inte. Försök igen.");
    expect(rad.getAttribute("aria-busy")).toBeNull();
    fireEvent.click(rad);
    expect(onValj).toHaveBeenCalledTimes(2);
  });

  it("⛔ en rad utan onValj, utan etikett, med samma id två gånger eller en okänd nyckel avvisas", () => {
    const panel = (/** @type {any} */ rader) => render(<OpsGruppanel grupper={GRUPPER} aktiv="a" onValj={() => {}} extraRader={rader} />);
    expect(() => panel([EXTRA({ onValj: undefined })])).toThrow(/extraRader\[0\]\.onValj för "privat" ska vara en funktion/);
    expect(() => panel([EXTRA({ etikett: "" })])).toThrow(/extraRader\[0\]\.etikett/);
    expect(() => panel([EXTRA(), EXTRA()])).toThrow(/id "privat" står två gånger/);
    expect(() => panel([EXTRA({ ikon: ikon() })])).toThrow(/okända nycklar: ikon/);
    expect(() => panel("privat")).toThrow(/ska vara en lista/);
  });
});

describe("OpsAppShell grupper.extraRader", () => {
  it("skalet skickar raderna till gruppanelen", () => {
    const onValj = vi.fn();
    render(
      <OpsAppShell brand="Ops" nav={[{ href: "/", label: "Hem" }]} activeHref="/" grupper={{ lista: GRUPPER, aktiv: "a", onValj: () => {}, extraRader: [EXTRA({ onValj })] }}>
        <p>innehåll</p>
      </OpsAppShell>,
    );
    const nav = screen.getByRole("navigation", { name: "Mina grupper" });
    fireEvent.click(within(nav).getByRole("button", { name: "Min privata yta" }));
    expect(onValj).toHaveBeenCalledTimes(1);
  });
});

/** @param {Record<string, any>} [over] */
const RAD = (over = {}) => ({ id: "privat", etikett: { sv: "Min privata yta", en: "My private space" }, ikon: ikon(), onSkapa: () => {}, ...over });
/** @param {string} id @param {any[]} tillagg */
const MODUL = (id, tillagg) => ({ id, namn: { sv: id, en: id }, nav: [], routes: [], samlingar: [], kallor: {}, skapar: [], hubb: null, tillagg });
const MODULRAD = { plats: "skapa.rad", id: "ny-anteckning", etikett: { sv: "Ny anteckning", en: "New note" }, ikon: ikon("anteckning"), onSkapa: () => {} };

const inspelare = () => ({
  starta: vi.fn(() => Promise.resolve()),
  stoppa: vi.fn(() => Promise.resolve({ blob: new Blob(["a"], { type: "audio/webm" }), mimeType: "audio/webm", sekunder: 1 })),
  kasta: vi.fn(),
  niva: () => 0,
});

describe("OpsAppShell skapa.rader", () => {
  const nav = [{ href: "/", label: "Start" }];

  it("står i pluset efter Ny grupp och före modulernas rader, med appens ikon, och onSkapa får den aktiva gruppen", async () => {
    const onSkapa = vi.fn();
    const grupp = { id: "g", moduler: ["bibliotek"] };
    render(
      <OpsAppShell brand="Ops" nav={nav} activeHref="/" skapa={{ handelse: <p>f</p>, grupp: () => <p>g</p>, lage: "g", moduler: validateModuler([MODUL("bibliotek", [MODULRAD])]), aktivGrupp: grupp, rader: [RAD({ onSkapa })] }}>
        <p>innehåll</p>
      </OpsAppShell>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Skapa" }));
    const knappar = screen.getAllByRole("button").map((b) => b.textContent?.trim());
    expect(knappar.indexOf("Min privata yta")).toBe(knappar.indexOf("Ny grupp") + 1);
    expect(knappar.indexOf("Ny anteckning")).toBe(knappar.indexOf("Min privata yta") + 1);
    const rad = screen.getByRole("button", { name: "Min privata yta" });
    expect(rad.querySelector('[data-ikon="hem"]')).not.toBeNull();
    fireEvent.click(rad);
    await waitFor(() => expect(onSkapa).toHaveBeenCalledTimes(1));
    expect(onSkapa).toHaveBeenCalledWith({ grupp });
  });

  it("ensam räcker raden för att pluset ska synas", () => {
    render(
      <OpsAppShell brand="Ops" nav={nav} activeHref="/" skapa={{ lage: null, rader: [RAD()] }}>
        <p>innehåll</p>
      </OpsAppShell>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Skapa" }));
    expect(screen.getByRole("button", { name: "Min privata yta" })).toBeTruthy();
  });

  it("står i snabbmenyn efter de fasta raderna och före modulernas, och ett val kör onSkapa en gång", async () => {
    const onSkapa = vi.fn();
    const grupp = { id: "g", moduler: ["bibliotek"] };
    render(
      <OpsAppShell
        brand="Ops"
        fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/hub" } }}
        moduler={[]}
        activeHref="/idag"
        snabbmenyer
        talk={{ onTalk: vi.fn(), inspelare: inspelare() }}
        flytandeSkapa={["/idag"]}
        skapa={{ handelse: () => null, arende: () => null, nyttMeddelande: () => {}, grupp: () => null, lage: "g", moduler: validateModuler([MODUL("bibliotek", [MODULRAD])]), aktivGrupp: grupp, rader: [RAD({ onSkapa })] }}
      >
        <p>innehåll</p>
      </OpsAppShell>,
    );
    fireEvent.click(/** @type {HTMLElement} */ (document.querySelector("[data-ops-flytande-skapa]")));
    const dialog = await screen.findByRole("dialog", { name: "Skapa" });
    expect([...dialog.querySelectorAll("button")].map((k) => k.textContent)).toEqual(["Ny händelse", "Nytt ärende", "Nytt meddelande", "Ny grupp", "Min privata yta", "Ny anteckning"]);
    expect(dialog.querySelector('[data-ikon="hem"]')).not.toBeNull();
    fireEvent.click(/** @type {HTMLElement} */ ([...dialog.querySelectorAll("button")].find((k) => k.textContent === "Min privata yta")));
    await waitFor(() => expect(onSkapa).toHaveBeenCalledTimes(1));
    expect(onSkapa).toHaveBeenCalledWith({ grupp });
  });

  it("⛔ en rad utan ikon, utan onSkapa eller med okänd nyckel avvisas", () => {
    const skal = (/** @type {any} */ rader) => render(<OpsAppShell brand="Ops" nav={nav} activeHref="/" skapa={{ lage: "g", rader }}><p>x</p></OpsAppShell>);
    expect(() => skal([RAD({ ikon: "Hem" })])).toThrow(/skapa\.rader\[0\]\.ikon för "privat" ska vara ett React-element/);
    expect(() => skal([RAD({ onSkapa: undefined })])).toThrow(/skapa\.rader\[0\]\.onSkapa för "privat" ska vara en funktion/);
    expect(() => skal([RAD({ onValj: () => {} })])).toThrow(/okända nycklar: onValj/);
  });
});

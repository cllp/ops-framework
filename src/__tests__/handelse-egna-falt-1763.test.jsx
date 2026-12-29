import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OpsAppShell, useOppnaSkapa } from "../components/OpsAppShell.jsx";
import { byggGruppkalender, byggMinKalender } from "../lib/kalendrar.js";

/**
 * Appens eget fält i Ny händelse, och kalendern vald inifrån formuläret (cllp/lifehub.app#1763).
 *
 * Ordningen är Rubrik, appens fält, raden Kalender och Typ. Rubrik är appens eget fält, så raderna går att placera först när formuläret får dem.
 * ⛔ RÖTT UTAN ÄNDRINGEN: formuläret får varken `kalenderOchTyp` eller `valjKalender`, och raderna ritas ovanför formuläret.
 */

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

const G = "cps-ab";
const gk = (/** @type {string} */ id, extra = {}) => byggGruppkalender({ id, namn: { sv: id[0].toUpperCase() + id.slice(1) }, farg: 4, ikon: "kalender", groupId: G, ...extra });
const mk = (/** @type {string} */ id) => byggMinKalender({ id, namn: id[0].toUpperCase() + id.slice(1), farg: 2, ikon: "hjarta" });
const kalendrar = { gruppens: [gk("styrelse", { forvald: true }), gk("ekonomi"), gk("gammal", { arkiverad: true })], mina: [mk("privat")] };

/** @type {any[]} */
let mottaget = [];
const senast = () => mottaget[mottaget.length - 1];

/** @param {any} p */
function Form(p) {
  mottaget.push({ ...p });
  return (
    <form id={p.formId} aria-label="Händelseformulär">
      <input aria-label="Rubrik" />
      <div data-eget-falt="">Projekt</div>
      {p.kalenderOchTyp}
      <input aria-label="Datum" />
      {p.brytare}
      <div data-mer="">Mer inställningar</div>
    </form>
  );
}

function Knapp({ redigera }) {
  const oppna = useOppnaSkapa();
  return <button type="button" onClick={() => oppna("handelse", redigera ? { id: "h1" } : undefined)}>Öppna</button>;
}

/** @param {{ extra?: any, redigera?: boolean }} [a] */
async function oppnaPanelen({ extra = {}, redigera = false } = {}) {
  mottaget = [];
  const skapa = {
    lage: G,
    handelse: { form: Form, katalog: "handelsetyper", kalendrar, redigera: () => ({ laddar: false, finns: true, typ: "mote", kalenderId: "styrelse", kravSvar: false }), ...extra },
    kataloger: [{ id: "handelsetyper", kategorier: [{ id: "mote", namn: { sv: "Möte" }, ordning: 0 }] }],
  };
  render(
    <OpsAppShell brand="Ops" nav={[{ href: "/", label: "Start" }]} activeHref="/" grupper={{ lista: [{ id: G, namn: "CPS AB", roll: "agare" }], aktiv: G, onValj: () => {} }} skapa={skapa}>
      <Knapp redigera={redigera} />
    </OpsAppShell>,
  );
  await userEvent.setup().click(screen.getByRole("button", { name: "Öppna" }));
  const panel = await screen.findByRole("region", { name: /händelse/i });
  await waitFor(() => expect(within(panel).getByRole("form")).toBeTruthy());
  return panel;
}

/** Sant när `a` står före `b` i dokumentet. */
const fore = (/** @type {Element} */ a, /** @type {Element} */ b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
const kalenderraden = (/** @type {HTMLElement} */ panel) => within(panel).getAllByRole("button", { name: /^Kalender: / });

describe("egetFalt: appens eget fält efter Rubrik", () => {
  it("formuläret ritar raden Kalender och Typ där det vill: efter Rubrik och det egna fältet, och bara en gång", async () => {
    const panel = await oppnaPanelen({ extra: { egetFalt: true } });
    const form = within(panel).getByRole("form");
    const [rad, ...fler] = kalenderraden(panel);
    expect(fler).toEqual([]);
    const typ = within(panel).getByRole("combobox", { name: /^Typ/ });
    expect(form.contains(rad)).toBe(true);
    expect(form.contains(typ)).toBe(true);
    expect(within(panel).getAllByRole("combobox", { name: /^Typ/ })).toHaveLength(1);
    const egetFalt = /** @type {Element} */ (panel.querySelector("[data-eget-falt]"));
    expect(fore(within(panel).getByLabelText("Rubrik"), egetFalt)).toBe(true);
    expect(fore(egetFalt, rad)).toBe(true);
    expect(fore(rad, typ)).toBe(true);
    expect(fore(typ, within(panel).getByLabelText("Datum"))).toBe(true);
    // Raden öppnar fortfarande väljaren, och knappen skickar inte formuläret.
    expect(rad.getAttribute("type")).toBe("button");
  });

  it("utan den ritar skalet raderna ovanför formuläret, som förut", async () => {
    const panel = await oppnaPanelen();
    const form = within(panel).getByRole("form");
    const [rad] = kalenderraden(panel);
    expect(form.contains(rad)).toBe(false);
    expect(fore(rad, form)).toBe(true);
    expect(fore(within(panel).getByRole("combobox", { name: /^Typ/ }), form)).toBe(true);
    expect("kalenderOchTyp" in senast()).toBe(false);
    expect("valjKalender" in senast()).toBe(false);
  });
});

describe("valjKalender", () => {
  const valj = async (/** @type {string} */ id) => {
    const { act } = await import("react");
    let svar;
    act(() => {
      svar = senast().valjKalender(id);
    });
    return svar;
  };

  it("byter kalendern, också efter att personen valt en", async () => {
    const panel = await oppnaPanelen({ extra: { egetFalt: true } });
    const user = userEvent.setup();
    await user.click(kalenderraden(panel)[0]);
    await user.click(await screen.findByRole("button", { name: /Privat/ }));
    await waitFor(() => expect(senast().kalender).toEqual({ id: "privat", slag: "mina" }));
    expect(await valj("ekonomi")).toBe(true);
    expect(senast().kalender).toEqual({ id: "ekonomi", slag: "grupp" });
    expect(kalenderraden(panel)[0].textContent).toContain("Ekonomi");
  });

  it("en kalender som inte går att välja i väljaren går inte att välja den vägen", async () => {
    await oppnaPanelen({ extra: { egetFalt: true } });
    for (const id of ["gammal", "finns-inte", ""]) {
      expect(await valj(id), id).toBe(false);
      expect(senast().kalender).toEqual({ id: "styrelse", slag: "grupp" });
    }
  });

  it("när en händelse ändras går det att byta grupp kalender, men inte till en egen", async () => {
    await oppnaPanelen({ extra: { egetFalt: true }, redigera: true });
    expect(await valj("privat")).toBe(false);
    expect(senast().kalender).toEqual({ id: "styrelse", slag: "grupp" });
    expect(await valj("ekonomi")).toBe(true);
    expect(senast().kalender).toEqual({ id: "ekonomi", slag: "grupp" });
  });

  it("är samma funktion mellan ritningarna, så att den kan stå i en effekts beroenden", async () => {
    await oppnaPanelen({ extra: { egetFalt: true } });
    const forsta = senast().valjKalender;
    await valj("ekonomi");
    expect(senast().valjKalender).toBe(forsta);
  });
});

/** cllp/lifehub.app#1856: "Kräv svar" stod sist, under raden Mer inställningar, och lästes som en del av den. */
describe("egnaBrytare: formuläret placerar Kräv svar och Blockerar tillgänglighet", () => {
  const krav = (/** @type {HTMLElement} */ panel) => [...panel.querySelectorAll("[data-krav-svar]")];

  it("Kräv svar står där formuläret ritar den, en gång, och slår om värdet", async () => {
    const panel = await oppnaPanelen({ extra: { egetFalt: true, egnaBrytare: true } });
    const [rad, ...fler] = krav(panel);
    expect(fler).toEqual([]);
    expect(within(panel).getByRole("form").contains(rad)).toBe(true);
    expect(fore(rad, /** @type {Element} */ (panel.querySelector("[data-mer]")))).toBe(true);
    const fore1 = senast().kravSvar;
    await userEvent.setup().click(within(/** @type {HTMLElement} */ (rad)).getByRole("switch"));
    expect(senast().kravSvar).toBe(!fore1);
  });

  it("utan den står brytaren efter formuläret, som förut", async () => {
    const panel = await oppnaPanelen({ extra: { egetFalt: true } });
    const [rad] = krav(panel);
    expect(within(panel).getByRole("form").contains(rad)).toBe(false);
    expect(fore(within(panel).getByRole("form"), rad)).toBe(true);
    expect("brytare" in senast()).toBe(false);
  });

  it("i en av mina kalendrar är det Blockerar tillgänglighet som formuläret får", async () => {
    const panel = await oppnaPanelen({ extra: { egetFalt: true, egnaBrytare: true } });
    const { act } = await import("react");
    act(() => senast().valjKalender("privat"));
    await waitFor(() => expect(panel.querySelector("[data-blockerar]")).toBeTruthy());
    expect(within(panel).getByRole("form").contains(panel.querySelector("[data-blockerar]"))).toBe(true);
    expect(krav(panel)).toEqual([]);
  });
});

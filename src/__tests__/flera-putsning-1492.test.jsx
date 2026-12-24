import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { OpsMeddelanden } from "../components/OpsMeddelanden.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla, samtalsnotiser } from "../data/samtalskalla.js";

/**
 * Samtal med flera, putsningen mot skiss v1.1 (cllp/lifehub.app#1492): Sök och ⋮ Mer i rubrikraden, Döp om som ruta, det nya namnet direkt,
 * en länk innan listan laddats, notisens samtal, inget namnfält vid start och småsakerna i väljaren.
 */

const person = (/** @type {string} */ userId, /** @type {string} */ namn) => ({ userId, namn, typ: "person", status: "aktiv" });
const MEDLEMMAR = [
  person("anna", "Anna Ek"),
  person("bo", "Bo Lind"),
  person("cecilia", "Cecilia Berg"),
  person("david", "David Dahl"),
  person("erik", "Erik Eng"),
  person("fia", "Fia Fors"),
  person("gun", "Gun Gren"),
  { userId: "agent_1", namn: "Claude", typ: "agent", status: "aktiv", agentAv: "anna" },
];
const FASTA = { idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } };

/** @param {boolean} smal */
function matchMedia(smal) {
  vi.stubGlobal("matchMedia", (/** @type {string} */ q) => ({ matches: smal && q.includes("max-width"), media: q, addEventListener() {}, removeEventListener() {} }));
}
beforeEach(() => {
  vi.spyOn(window.navigator, "language", "get").mockReturnValue("sv-SE");
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

function Vy(/** @type {any} */ { kalla, start = null, nytt: nyttStart = false, skal = false, uid = "anna", medlemmar = MEDLEMMAR, ...p }) {
  const [valt, setValt] = useState(/** @type {string | null} */ (start));
  const [nytt, setNytt] = useState(nyttStart);
  const vy = (
    <OpsMeddelanden
      kalla={kalla}
      uid={uid}
      groupId="g"
      gruppNamn="Alfa"
      medlemmar={medlemmar}
      valt={valt}
      nytt={nytt}
      onValj={(/** @type {string | null} */ id, /** @type {any} */ val) => {
        setNytt(Boolean(val?.nytt));
        setValt(id);
      }}
      {...p}
    />
  );
  return skal ? (
    <OpsAppShell brand="LifeHub" fasta={FASTA} moduler={[]} activeHref="/idag">
      {vy}
    </OpsAppShell>
  ) : (
    vy
  );
}

const kallan = () => createSamtalskalla({ kalla: createMemorySource({}), flera: true, tyst: "tyst" });

/** @param {Record<string, any>} [val] */
async function medSamtal(val) {
  const samtal = /** @type {any} */ (kallan());
  const s = await samtal.oppnaFlera({ groupId: "g", uid: "anna", deltagare: ["bo", "cecilia"], ...val });
  await samtal.skicka(s.id, { text: "Hej", av: "bo" });
  return { samtal, s };
}
const huvud = () => waitFor(() => /** @type {HTMLElement} */ (document.querySelector('[data-ops-samtal="flera"] header') ?? (() => { throw new Error("ingen rubrikrad"); })()));
const knappar = (/** @type {HTMLElement} */ e) => within(e).getAllByRole("button").map((k) => k.getAttribute("aria-label"));

describe("rubrikraden i ett samtal med flera (#1492)", () => {
  it("⛔ dator: Sök och Mer, ingen penna, underraden är antalet deltagare", async () => {
    const { samtal, s } = await medSamtal();
    render(<Vy kalla={samtal} start={s.id} />);
    const h = await huvud();
    expect(knappar(h)).toEqual(["Sök i samtalet", "Mer"]);
    expect(within(h).getByText("3 deltagare")).toBeTruthy();
    const user = userEvent.setup();
    await user.click(within(h).getByRole("button", { name: "Mer" }));
    const meny = await screen.findByRole("menu");
    expect(within(meny).getAllByRole("menuitem").map((e) => e.textContent?.trim())).toEqual(["Döp om", "Tysta notiser", "Chattinfo"]);
  });

  it("⛔ telefon: skalets rad bär Sök och Mer, och Döp om nås", async () => {
    matchMedia(true);
    const { samtal, s } = await medSamtal();
    render(<Vy kalla={samtal} start={s.id} skal />);
    const rad = await waitFor(() => {
      const r = /** @type {HTMLElement | null} */ (document.querySelector("[data-ops-detaljrad]"));
      if (!r || !within(r).queryByRole("button", { name: "Mer" })) throw new Error("ingen Mer i raden");
      return r;
    });
    expect(within(rad).getByText("3 deltagare")).toBeTruthy();
    expect(within(rad).queryByRole("button", { name: "Chattinfo" })).toBeNull();
    const user = userEvent.setup();
    await user.click(within(rad).getByRole("button", { name: "Mer" }));
    await user.click(await screen.findByRole("menuitem", { name: "Döp om" }));
    expect(await screen.findByRole("dialog", { name: "Döp om samtalet" })).toBeTruthy();
  });

  it("⛔ rutan har Avbryt, Spara och hjälpraden, och det nya namnet står direkt i rubrik och lista", async () => {
    const { samtal, s } = await medSamtal();
    render(<Vy kalla={samtal} start={s.id} />);
    const user = userEvent.setup();
    await user.click(within(await huvud()).getByRole("button", { name: "Mer" }));
    await user.click(await screen.findByRole("menuitem", { name: "Döp om" }));
    const ruta = await screen.findByRole("dialog", { name: "Döp om samtalet" });
    expect(within(ruta).getByText("Alla i samtalet ser namnet. Lämna tomt så heter det som deltagarna.")).toBeTruthy();
    expect(within(ruta).getByRole("button", { name: "Avbryt" })).toBeTruthy();
    await user.type(within(ruta).getByRole("textbox", { name: "Samtalets namn" }), "Planen");
    await user.click(within(ruta).getByRole("button", { name: "Spara" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(screen.getByRole("heading", { name: "Planen" })).toBeTruthy());
    await waitFor(() => expect(within(/** @type {HTMLElement} */ (document.querySelector("[data-samtalslista]"))).getByText("Planen")).toBeTruthy());
  });

  it("⛔ en agent får inte döpa om: Mer har inte raden", async () => {
    const { samtal, s } = await medSamtal({ deltagare: ["bo", "agent_1"] });
    render(<Vy kalla={samtal} start={s.id} uid="agent_1" />);
    const user = userEvent.setup();
    await user.click(within(await huvud()).getByRole("button", { name: "Mer" }));
    const meny = await screen.findByRole("menu");
    expect(within(meny).queryByRole("menuitem", { name: "Döp om" })).toBeNull();
    expect(within(meny).getByRole("menuitem", { name: "Chattinfo" })).toBeTruthy();
  });
});

describe("ett samtal med flera ur en länk (#1492)", () => {
  it("⛔ innan listan svarat: egen laddningsrad, aldrig oppnaGrupp", async () => {
    const { samtal, s } = await medSamtal();
    const grupp = vi.fn(samtal.oppnaGrupp);
    /** @type {() => void} */
    let slapp = () => {};
    const vanta = new Promise((r) => (slapp = () => r(undefined)));
    const trog = { ...samtal, oppnaGrupp: grupp, oversikt: async (/** @type {any} */ f) => (await vanta, samtal.oversikt(f)), lista: async (/** @type {any} */ f) => (await vanta, samtal.lista(f)) };
    render(<Vy kalla={trog} start={s.id} />);
    expect(await screen.findByText("Öppnar samtalet…")).toBeTruthy();
    expect(screen.queryByText("Öppnar gruppchatten…")).toBeNull();
    expect(grupp).not.toHaveBeenCalled();
    slapp();
    await waitFor(() => expect(document.querySelector('[data-ops-samtal="flera"]')).not.toBeNull());
    expect(grupp).not.toHaveBeenCalled();
    expect((await samtal.lista({ groupId: "g", uid: "anna" })).map((/** @type {any} */ x) => x.slag)).toEqual(["flera"]);
  });

  it("⛔ en länk till ett samtal som inte finns säger det och skapar ingenting", async () => {
    const { samtal } = await medSamtal();
    const grupp = vi.fn(samtal.oppnaGrupp);
    render(<Vy kalla={{ ...samtal, oppnaGrupp: grupp }} start="g|flera|anna|david|erik" />);
    expect(await screen.findByText("Samtalet finns inte.")).toBeTruthy();
    expect(grupp).not.toHaveBeenCalled();
    expect(await samtal.lista({ groupId: "g", uid: "anna" })).toHaveLength(1);
  });
});

describe("att välja mottagare (#1492)", () => {
  it("⛔ inget namnfält, krysset säger vad det gör, och det sjunde trycket säger varför", async () => {
    render(<Vy kalla={kallan()} nytt />);
    const user = userEvent.setup();
    for (const n of ["Bo Lind", "Cecilia Berg", "David Dahl", "Erik Eng", "Fia Fors"]) await user.click(screen.getByRole("checkbox", { name: n }));
    expect(screen.queryByLabelText("Namn (valfritt)")).toBeNull();
    expect(screen.getByRole("button", { name: "Ta bort Bo Lind" })).toBeTruthy();
    expect(screen.queryByText("Högst sex i ett samtal.")).toBeNull();
    await user.click(screen.getByRole("checkbox", { name: "Gun Gren" }));
    expect(screen.getByRole("alert").textContent).toBe("Högst sex i ett samtal.");
    expect(screen.getByRole("checkbox", { name: "Gun Gren" })).toHaveAttribute("aria-checked", "false");
    await user.click(screen.getByRole("button", { name: "Ta bort Bo Lind" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("⛔ platstexten: namnen när de ryms, annars den vanliga, så att inget klipps", async () => {
    render(<Vy kalla={kallan()} nytt />);
    const user = userEvent.setup();
    const falt = () => screen.getByRole("textbox", { name: "Skriv ett meddelande" });
    await user.click(screen.getByRole("checkbox", { name: "Bo Lind" }));
    await user.click(screen.getByRole("checkbox", { name: "Claude" }));
    expect(falt()).toHaveAttribute("placeholder", "Skriv till Bo Lind och Claude");
    await user.click(screen.getByRole("checkbox", { name: "Cecilia Berg" }));
    expect(falt()).toHaveAttribute("placeholder", "Skriv ett meddelande");
  });

  it("⛔ engelska: and, inte och, och Remove", async () => {
    render(<Vy kalla={kallan()} nytt sprak="en" />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("checkbox", { name: "Bo Lind" }));
    await user.click(screen.getByRole("checkbox", { name: "Claude" }));
    expect(screen.getByRole("textbox", { name: "Write a message" })).toHaveAttribute("placeholder", "Write to Bo Lind and Claude");
    expect(screen.getByRole("button", { name: "Remove Claude" })).toBeTruthy();
  });
});

describe("notisen (#1492)", () => {
  it("⛔ titeln får samtalet, så att appen kan säga vilket", async () => {
    const { samtal, s } = await medSamtal({ rubrik: "Planen" });
    const n = await samtalsnotiser({ samtal, uid: "anna", namnFor: () => "Bo", titel: (namn, x) => `${namn} i ${x?.rubrik}` })({ groupId: "g" });
    expect(n.map((r) => r.titel)).toEqual(["Bo i Planen"]);
    expect(n[0].id.startsWith(s.id)).toBe(true);
  });
});
